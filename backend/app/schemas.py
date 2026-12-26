from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class TopicOut(BaseModel):
    id: int
    slug: str
    name: str
    section: str
    order_index: int
    prerequisite_topic_id: Optional[int] = None
    target_sec_per_q: int
    description: Optional[str] = None

    class Config:
        from_attributes = True


class ClipOut(BaseModel):
    id: int
    depth_level: int
    subconcept_tag: str
    clip_order: int
    title: str
    duration_sec: int
    video_url: Optional[str] = None
    explanation_text: str


class NextLessonOut(BaseModel):
    user_id: str
    topic_id: int
    topic_name: str
    mode: str  # "full_lesson" | "targeted_fix" | "speed_drill"
    teaching_pace: str  # "slow_micro" | "standard" | "shortcut_fast"
    total_duration_sec: int
    clips: List[ClipOut]
    note: str


class StartTestRequest(BaseModel):
    user_id: str
    topic_id: int
    count: int = Field(default=10, ge=3, le=20)


class QuestionOut(BaseModel):
    id: int
    subconcept_tag: str
    difficulty: float
    prompt_text: str
    options: List[str]


class StartTestOut(BaseModel):
    session_id: str
    topic_id: int
    topic_name: str
    target_sec_per_q: int
    questions: List[QuestionOut]


class SubmitAttemptRequest(BaseModel):
    user_id: str
    topic_id: int
    question_id: int
    session_id: str
    selected_answer: str
    time_taken_sec: float = Field(ge=0.1, le=1800.0)


class SubmitAttemptOut(BaseModel):
    is_correct: bool
    correct_answer: str
    shortcut_steps: str
    guessed_flag: bool
    error_type: Optional[str] = None
    updated_mastery_score: float
    updated_student_rating: float


class GateEvaluateRequest(BaseModel):
    user_id: str
    topic_id: int
    session_id: str


class GateEvaluateOut(BaseModel):
    user_id: str
    topic_id: int
    score: int
    total_questions: int
    avg_sec_per_q: float
    target_sec_per_q: int
    decision: str  # unlock | speed_drill | remediate_clip | rollback_prereq | frustration_breaker
    next_topic_id: Optional[int] = None
    rollback_topic_id: Optional[int] = None
    weak_subconcept_tags: List[str]
    fail_streak: int
    mastery_score: float
    fsrs_due_at: Optional[datetime] = None
    message: str


class RevisionDueItem(BaseModel):
    topic_id: int
    topic_name: str
    mastery_score: float
    fsrs_due_at: datetime
