import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .database import Base, engine, get_db, SessionLocal
from .models import Topic, ContentAsset, Question, StudentMastery, AttemptLog
from .seed import run_seed, sync_video_urls
from .schemas import (
    TopicOut,
    NextLessonOut,
    ClipOut,
    StartTestRequest,
    StartTestOut,
    QuestionOut,
    SubmitAttemptRequest,
    SubmitAttemptOut,
    GateEvaluateRequest,
    GateEvaluateOut,
    RevisionDueItem,
)
from .generators import generate_fresh_questions
from .sal_engine import (
    detect_guess_and_error,
    update_bkt_mastery,
    update_student_rating,
    schedule_fsrs_next,
    evaluate_mastery_gate,
)

Base.metadata.create_all(bind=engine)


def _ensure_seeded():
    db = SessionLocal()
    try:
        if db.query(Topic).count() == 0:
            run_seed()
        else:
            sync_video_urls()
    finally:
        db.close()


_ensure_seeded()

app = FastAPI(
    title="AdaptScore: IBPS & SBI Prep API",
    version="0.2.0",
    description="Mastery-Gate Self-Adaptive Learning (SAL) backend for Indian Banking Prelims.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

VIDEOS_DIR = Path(__file__).resolve().parent.parent / "static" / "videos"
VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/videos", StaticFiles(directory=str(VIDEOS_DIR)), name="videos")


def _get_or_create_mastery(db: Session, user_id: str, topic_id: int) -> StudentMastery:
    record = (
        db.query(StudentMastery)
        .filter(StudentMastery.user_id == user_id, StudentMastery.topic_id == topic_id)
        .first()
    )
    if not record:
        record = StudentMastery(user_id=user_id, topic_id=topic_id)
        db.add(record)
        db.flush()
    return record


@app.get("/health")
def health():
    return {"status": "ok", "app": "AdaptScore", "stage": "step-1-sal-backend"}


@app.get("/topics", response_model=List[TopicOut])
def list_topics(db: Session = Depends(get_db)):
    return db.query(Topic).order_by(Topic.order_index.asc()).all()


@app.get("/lesson/next", response_model=NextLessonOut)
def get_next_lesson(
    user_id: str = Query(...),
    topic_id: int = Query(...),
    db: Session = Depends(get_db),
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    mastery = _get_or_create_mastery(db, user_id, topic_id)

    # Speed drill mode: skip video entirely
    if mastery.status == "speed_drill":
        return NextLessonOut(
            user_id=user_id,
            topic_id=topic.id,
            topic_name=topic.name,
            mode="speed_drill",
            teaching_pace="shortcut_fast",
            total_duration_sec=0,
            clips=[],
            note=f"Accuracy mastered! Skip the video and run a timed drill targeting <= {topic.target_sec_per_q}s per question.",
        )

    approved_assets = (
        db.query(ContentAsset)
        .filter(ContentAsset.topic_id == topic.id, ContentAsset.qa_status == "approved")
        .order_by(ContentAsset.clip_order.asc())
        .all()
    )

    # 1st visit -> stitched full lesson (all Level-2 clips back-to-back)
    if not mastery.has_seen_full_lesson:
        clips = [a for a in approved_assets if a.depth_level == 2] or approved_assets
        mastery.has_seen_full_lesson = True
        db.commit()
        return NextLessonOut(
            user_id=user_id,
            topic_id=topic.id,
            topic_name=topic.name,
            mode="full_lesson",
            teaching_pace="standard",
            total_duration_sec=sum(c.duration_sec for c in clips),
            clips=[
                ClipOut(
                    id=c.id,
                    depth_level=c.depth_level,
                    subconcept_tag=c.subconcept_tag,
                    clip_order=c.clip_order,
                    title=c.title,
                    duration_sec=c.duration_sec,
                    video_url=c.video_url,
                    explanation_text=c.explanation_text,
                )
                for c in clips
            ],
            note="First visit: full stitched lesson ready. Complete the instant 10-question mock right after.",
        )

    # 2nd+ visit -> ONLY targeted 90s-2m fix clip(s) for weak subconcepts
    weak_tags = mastery.last_weak_tags or []
    target_depth = 1 if mastery.fail_streak >= 2 else 2
    clips = [
        a for a in approved_assets
        if (not weak_tags or a.subconcept_tag in weak_tags) and a.depth_level == target_depth
    ]
    if not clips and weak_tags:
        clips = [a for a in approved_assets if a.subconcept_tag in weak_tags]
    if not clips:
        clips = approved_assets[:1]

    pace = "slow_micro" if target_depth == 1 else "standard"
    return NextLessonOut(
        user_id=user_id,
        topic_id=topic.id,
        topic_name=topic.name,
        mode="targeted_fix",
        teaching_pace=pace,
        total_duration_sec=sum(c.duration_sec for c in clips),
        clips=[
            ClipOut(
                id=c.id,
                depth_level=c.depth_level,
                subconcept_tag=c.subconcept_tag,
                clip_order=c.clip_order,
                title=c.title,
                duration_sec=c.duration_sec,
                video_url=c.video_url,
                explanation_text=c.explanation_text,
            )
            for c in clips
        ],
        note="Repeat visit: showing only the short targeted fix clip(s) for your missed sub-concepts.",
    )


@app.post("/test/start", response_model=StartTestOut)
def start_test(req: StartTestRequest, db: Session = Depends(get_db)):
    topic = db.query(Topic).filter(Topic.id == req.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    session_id = str(uuid.uuid4())

    # Prefer fresh randomized programmatic questions so students never memorize retakes
    fresh_data = generate_fresh_questions(topic.slug, req.count)
    selected_questions: List[Question] = []

    if fresh_data:
        for q in fresh_data:
            row = Question(
                topic_id=topic.id,
                subconcept_tag=q["subconcept_tag"],
                difficulty=q["difficulty"],
                prompt_text=q["prompt_text"],
                options_json=q["options"],
                correct_answer=q["correct_answer"],
                shortcut_steps=q["shortcut_steps"],
                template_params=q["template_params"],
                qa_status="approved",
            )
            db.add(row)
            selected_questions.append(row)
        db.commit()
    else:
        selected_questions = (
            db.query(Question)
            .filter(Question.topic_id == topic.id, Question.qa_status == "approved")
            .limit(req.count)
            .all()
        )
        if not selected_questions:
            raise HTTPException(
                status_code=400,
                detail="No approved questions seeded for this topic yet. Seed questions or add a generator.",
            )

    return StartTestOut(
        session_id=session_id,
        topic_id=topic.id,
        topic_name=topic.name,
        target_sec_per_q=topic.target_sec_per_q,
        questions=[
            QuestionOut(
                id=q.id,
                subconcept_tag=q.subconcept_tag,
                difficulty=q.difficulty,
                prompt_text=q.prompt_text,
                options=q.options_json,
            )
            for q in selected_questions
        ],
    )


@app.post("/attempt/submit", response_model=SubmitAttemptOut)
def submit_attempt(req: SubmitAttemptRequest, db: Session = Depends(get_db)):
    topic = db.query(Topic).filter(Topic.id == req.topic_id).first()
    question = db.query(Question).filter(Question.id == req.question_id).first()
    if not topic or not question:
        raise HTTPException(status_code=404, detail="Topic or question not found")

    is_correct = str(req.selected_answer).strip() == str(question.correct_answer).strip()
    guessed_flag, error_type = detect_guess_and_error(
        is_correct=is_correct,
        time_taken_sec=req.time_taken_sec,
        target_sec_per_q=topic.target_sec_per_q,
        difficulty=question.difficulty,
    )

    log = AttemptLog(
        user_id=req.user_id,
        topic_id=topic.id,
        question_id=question.id,
        session_id=req.session_id,
        subconcept_tag=question.subconcept_tag,
        selected_answer=req.selected_answer,
        is_correct=is_correct,
        time_taken_sec=req.time_taken_sec,
        guessed_flag=guessed_flag,
        error_type=error_type,
    )
    db.add(log)

    mastery = _get_or_create_mastery(db, req.user_id, topic.id)
    mastery.mastery_score = update_bkt_mastery(mastery.mastery_score, is_correct, guessed_flag)
    mastery.student_rating = update_student_rating(mastery.student_rating, question.difficulty, is_correct)
    mastery.attempts_count += 1
    db.commit()

    return SubmitAttemptOut(
        is_correct=is_correct,
        correct_answer=question.correct_answer,
        shortcut_steps=question.shortcut_steps,
        guessed_flag=guessed_flag,
        error_type=error_type,
        updated_mastery_score=mastery.mastery_score,
        updated_student_rating=mastery.student_rating,
    )


@app.post("/gate/evaluate", response_model=GateEvaluateOut)
def gate_evaluate(req: GateEvaluateRequest, db: Session = Depends(get_db)):
    topic = db.query(Topic).filter(Topic.id == req.topic_id).first()
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    logs = (
        db.query(AttemptLog)
        .filter(
            AttemptLog.user_id == req.user_id,
            AttemptLog.topic_id == req.topic_id,
            AttemptLog.session_id == req.session_id,
        )
        .all()
    )
    if not logs:
        raise HTTPException(status_code=400, detail="No attempts found for this session_id")

    total_q = len(logs)
    score = sum(1 for l in logs if l.is_correct)
    avg_sec = round(sum(l.time_taken_sec for l in logs) / total_q, 2)
    wrong_tags = [l.subconcept_tag for l in logs if not l.is_correct]

    mastery = _get_or_create_mastery(db, req.user_id, topic.id)
    outcome = evaluate_mastery_gate(
        score=score,
        total_questions=total_q,
        avg_sec_per_q=avg_sec,
        target_sec_per_q=topic.target_sec_per_q,
        fail_streak=mastery.fail_streak,
        wrong_subconcept_tags=wrong_tags,
        has_prerequisite=topic.prerequisite_topic_id is not None,
    )

    mastery.avg_sec_per_q = avg_sec
    mastery.fail_streak = outcome["new_fail_streak"]
    mastery.status = outcome["status"]
    mastery.last_weak_tags = outcome["weak_tags"]

    card_dict, due_at = schedule_fsrs_next(
        existing_card_json=mastery.fsrs_card_json,
        passed_fast=outcome["passed_fast"],
        score_ratio=score / total_q,
    )
    mastery.fsrs_card_json = card_dict
    mastery.fsrs_due_at = due_at
    db.commit()

    next_topic_id = None
    if outcome["decision"] == "unlock":
        next_topic = (
            db.query(Topic)
            .filter(Topic.order_index > topic.order_index)
            .order_by(Topic.order_index.asc())
            .first()
        )
        next_topic_id = next_topic.id if next_topic else None

    rollback_topic_id = topic.prerequisite_topic_id if outcome["decision"] == "rollback_prereq" else None

    return GateEvaluateOut(
        user_id=req.user_id,
        topic_id=topic.id,
        score=score,
        total_questions=total_q,
        avg_sec_per_q=avg_sec,
        target_sec_per_q=topic.target_sec_per_q,
        decision=outcome["decision"],
        next_topic_id=next_topic_id,
        rollback_topic_id=rollback_topic_id,
        weak_subconcept_tags=outcome["weak_tags"],
        fail_streak=mastery.fail_streak,
        mastery_score=mastery.mastery_score,
        fsrs_due_at=mastery.fsrs_due_at,
        message=outcome["message"],
    )


@app.get("/revision/due", response_model=List[RevisionDueItem])
def get_due_revisions(user_id: str = Query(...), db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    records = (
        db.query(StudentMastery, Topic)
        .join(Topic, StudentMastery.topic_id == Topic.id)
        .filter(
            StudentMastery.user_id == user_id,
            StudentMastery.fsrs_due_at.isnot(None),
            StudentMastery.fsrs_due_at <= now,
        )
        .all()
    )
    return [
        RevisionDueItem(
            topic_id=topic.id,
            topic_name=topic.name,
            mastery_score=m.mastery_score,
            fsrs_due_at=m.fsrs_due_at,
        )
        for m, topic in records
    ]
