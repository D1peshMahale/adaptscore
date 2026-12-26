"""
AdaptScore SAL (Self-Adaptive Learning) Engine
- BKT (Bayesian Knowledge Tracing) mastery updates
- Elo-style student rating updates
- Guess detection & mistake tagging
- Score + Speed Mastery-Gate evaluation
- FSRS spaced repetition scheduling (py-fsrs)
"""
from collections import Counter
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

try:
    from fsrs import Scheduler, Card, Rating
    _FSRS_AVAILABLE = True
except ImportError:
    _FSRS_AVAILABLE = False

# Default BKT parameters (tunable later from real student logs)
P_LEARN = 0.22
P_SLIP = 0.12
P_GUESS = 0.25  # 4-option MCQ baseline


def detect_guess_and_error(
    is_correct: bool,
    time_taken_sec: float,
    target_sec_per_q: int,
    difficulty: float,
) -> Tuple[bool, Optional[str]]:
    """Flag fast lucky guesses and categorize mistakes."""
    # Suspiciously fast (< 4 sec on normal/hard items)
    min_credible_sec = 3.0 if difficulty < 0.4 else 5.0
    guessed_flag = is_correct and time_taken_sec < min_credible_sec

    error_type = None
    if not is_correct:
        if time_taken_sec > target_sec_per_q * 1.5:
            error_type = "timeout"
        elif time_taken_sec < target_sec_per_q * 0.6:
            error_type = "calculation"
        else:
            error_type = "concept"

    return guessed_flag, error_type


def update_bkt_mastery(
    prior_mastery: float,
    is_correct: bool,
    guessed_flag: bool = False,
) -> float:
    """Update P(Mastery) using standard Bayesian Knowledge Tracing."""
    p_l = max(0.01, min(0.99, prior_mastery))

    if is_correct:
        # Reduce mastery boost when the answer looks like a lucky guess
        effective_guess = 0.65 if guessed_flag else P_GUESS
        numerator = p_l * (1.0 - P_SLIP)
        denominator = numerator + (1.0 - p_l) * effective_guess
    else:
        numerator = p_l * P_SLIP
        denominator = numerator + (1.0 - p_l) * (1.0 - P_GUESS)

    posterior = numerator / denominator if denominator > 0 else p_l
    updated = posterior + (1.0 - posterior) * P_LEARN
    return round(max(0.01, min(0.99, updated)), 4)


def update_student_rating(
    student_rating: float,
    question_difficulty: float,
    is_correct: bool,
    k_factor: float = 0.08,
) -> float:
    """Simple Elo-style ability update for matching future question difficulty."""
    expected = 1.0 / (1.0 + 10.0 ** ((question_difficulty - student_rating) * 4.0))
    actual = 1.0 if is_correct else 0.0
    new_rating = student_rating + k_factor * (actual - expected)
    return round(max(0.10, min(0.99, new_rating)), 4)


def schedule_fsrs_next(
    existing_card_json: Optional[dict],
    passed_fast: bool,
    score_ratio: float,
) -> Tuple[Optional[dict], Optional[datetime]]:
    """Compute next spaced-repetition due date using open-source py-fsrs."""
    if not _FSRS_AVAILABLE:
        return existing_card_json, None

    scheduler = Scheduler()
    if existing_card_json:
        try:
            card = Card.from_dict(existing_card_json)
        except Exception:
            card = Card()
    else:
        card = Card()

    if passed_fast and score_ratio >= 0.9:
        rating = Rating.Easy
    elif passed_fast:
        rating = Rating.Good
    elif score_ratio >= 0.5:
        rating = Rating.Hard
    else:
        rating = Rating.Again

    updated_card, _review_log = scheduler.review_card(card, rating)
    due = updated_card.due
    if due and due.tzinfo is None:
        due = due.replace(tzinfo=timezone.utc)
    return updated_card.to_dict(), due


def evaluate_mastery_gate(
    score: int,
    total_questions: int,
    avg_sec_per_q: float,
    target_sec_per_q: int,
    fail_streak: int,
    wrong_subconcept_tags: List[str],
    has_prerequisite: bool,
) -> Dict:
    """
    Core AdaptScore Mastery-Gate decision rule (Banking Prelims: Score + Speed):
    - Score >= 80% AND avg_sec <= target -> unlock
    - Score >= 80% AND too slow          -> speed_drill (no video)
    - 3+ consecutive failures            -> frustration_breaker
    - Score 50%–79%                      -> remediate_clip (90s–2m fix clip)
    - Score < 50%                        -> rollback_prereq (if exists) else remediate_clip (Level 1)
    """
    ratio = score / total_questions if total_questions > 0 else 0.0
    weak_tags = [tag for tag, _ in Counter(wrong_subconcept_tags).most_common(2)]

    if ratio >= 0.8 and avg_sec_per_q <= target_sec_per_q:
        return {
            "decision": "unlock",
            "new_fail_streak": 0,
            "status": "mastered",
            "weak_tags": [],
            "passed_fast": True,
            "message": "Mastery unlocked! Great accuracy and exam-ready speed.",
        }

    if ratio >= 0.8 and avg_sec_per_q > target_sec_per_q:
        return {
            "decision": "speed_drill",
            "new_fail_streak": 0,
            "status": "speed_drill",
            "weak_tags": weak_tags,
            "passed_fast": False,
            "message": f"Concept mastered ({score}/{total_questions}), but average {avg_sec_per_q:.1f}s exceeds the {target_sec_per_q}s Prelims target. Take a timed speed drill (no video needed).",
        }

    new_streak = fail_streak + 1

    if new_streak >= 3:
        return {
            "decision": "frustration_breaker",
            "new_fail_streak": new_streak,
            "status": "learning",
            "weak_tags": weak_tags,
            "passed_fast": False,
            "message": "You have worked hard on this gate 3 times. Switch to a simpler prerequisite breakdown, open an AI Tutor hint, or flag & move on for now.",
        }

    if ratio >= 0.5:
        return {
            "decision": "remediate_clip",
            "new_fail_streak": new_streak,
            "status": "learning",
            "weak_tags": weak_tags,
            "passed_fast": False,
            "message": f"Score {score}/{total_questions}. Watch only the targeted 90s–2m fix clip(s) for: {', '.join(weak_tags) or 'missed concepts'}, then retake fresh questions.",
        }

    if has_prerequisite:
        return {
            "decision": "rollback_prereq",
            "new_fail_streak": new_streak,
            "status": "needs_prereq",
            "weak_tags": weak_tags,
            "passed_fast": False,
            "message": f"Score {score}/{total_questions}. Let's quickly reinforce the prerequisite foundation before retrying.",
        }

    return {
        "decision": "remediate_clip",
        "new_fail_streak": new_streak,
        "status": "learning",
        "weak_tags": weak_tags,
        "passed_fast": False,
        "message": f"Score {score}/{total_questions}. Switching to the Level-1 slow visual breakdown, then retake fresh questions.",
    }
