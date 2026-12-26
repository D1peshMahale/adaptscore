from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    section = Column(String(40), nullable=False)  # "Quant" | "Reasoning"
    order_index = Column(Integer, nullable=False, default=1)
    prerequisite_topic_id = Column(Integer, ForeignKey("topics.id"), nullable=True)
    target_sec_per_q = Column(Integer, nullable=False, default=45)
    description = Column(Text, nullable=True)

    content_assets = relationship("ContentAsset", back_populates="topic", cascade="all, delete-orphan")
    questions = relationship("Question", back_populates="topic", cascade="all, delete-orphan")


class ContentAsset(Base):
    """Modular 90s-2m micro-clips. Stitched together on 1st visit; played individually on remediation."""
    __tablename__ = "content_assets"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False, index=True)
    depth_level = Column(Integer, nullable=False, default=2)  # 1=Beginner, 2=Standard, 3=Speed Pro
    subconcept_tag = Column(String(80), nullable=False, index=True)
    clip_order = Column(Integer, nullable=False, default=1)
    title = Column(String(150), nullable=False)
    duration_sec = Column(Integer, nullable=False, default=90)
    video_url = Column(String(300), nullable=True)
    explanation_text = Column(Text, nullable=False)
    qa_status = Column(String(20), nullable=False, default="draft")  # "draft" | "approved" | "rejected"

    topic = relationship("Topic", back_populates="content_assets")


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False, index=True)
    subconcept_tag = Column(String(80), nullable=False, index=True)
    difficulty = Column(Float, nullable=False, default=0.5)  # 0.1 easy -> 1.0 hard
    prompt_text = Column(Text, nullable=False)
    options_json = Column(JSON, nullable=False)  # list[str] of 4 options
    correct_answer = Column(String(120), nullable=False)
    shortcut_steps = Column(Text, nullable=False)
    template_params = Column(JSON, nullable=True)
    qa_status = Column(String(20), nullable=False, default="approved")
    created_at = Column(DateTime(timezone=True), default=utcnow)

    topic = relationship("Topic", back_populates="questions")


class StudentMastery(Base):
    __tablename__ = "student_mastery"
    __table_args__ = (UniqueConstraint("user_id", "topic_id", name="uq_user_topic"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(80), nullable=False, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False, index=True)
    mastery_score = Column(Float, nullable=False, default=0.25)  # BKT P(Mastery) 0.0 - 1.0
    student_rating = Column(Float, nullable=False, default=0.45)  # Elo-like skill 0.0 - 1.0
    avg_sec_per_q = Column(Float, nullable=False, default=0.0)
    attempts_count = Column(Integer, nullable=False, default=0)
    fail_streak = Column(Integer, nullable=False, default=0)
    has_seen_full_lesson = Column(Boolean, nullable=False, default=False)
    last_weak_tags = Column(JSON, nullable=False, default=list)
    fsrs_card_json = Column(JSON, nullable=True)
    fsrs_due_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(30), nullable=False, default="learning")  # learning | speed_drill | mastered | needs_prereq
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class AttemptLog(Base):
    __tablename__ = "attempt_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(80), nullable=False, index=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False, index=True)
    session_id = Column(String(80), nullable=True, index=True)
    subconcept_tag = Column(String(80), nullable=False, index=True)
    selected_answer = Column(String(120), nullable=False)
    is_correct = Column(Boolean, nullable=False)
    time_taken_sec = Column(Float, nullable=False)
    guessed_flag = Column(Boolean, nullable=False, default=False)
    error_type = Column(String(30), nullable=True)  # concept | calculation | timeout | None
    created_at = Column(DateTime(timezone=True), default=utcnow)
