"""SQLAlchemy ORM models for the mock interview system."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from services.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    sessions = relationship(
        "InterviewSession",
        back_populates="user",
        cascade="all, delete-orphan",
    )


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    domain = Column(String(100), nullable=False)
    timestamp = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    aggregate_score = Column(Float, nullable=False)
    total_questions = Column(Integer, nullable=False)

    user = relationship("User", back_populates="sessions")
    question_scores = relationship(
        "QuestionScore",
        back_populates="session",
        cascade="all, delete-orphan",
    )


class QuestionScore(Base):
    __tablename__ = "question_scores"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(
        UUID(as_uuid=True),
        ForeignKey("interview_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question_id = Column(String(100))
    question_text = Column(Text)
    candidate_response = Column(Text)
    semantic_similarity = Column(Float, nullable=False)
    keyword_coverage = Column(Float, nullable=False)
    sentiment_score = Column(Float, nullable=False)
    grammar_score = Column(Float, nullable=False)
    overall_score = Column(Float)
    feedback_points = Column(JSON, default=list)
    strengths = Column(JSON, default=list)
    improvements = Column(JSON, default=list)

    session = relationship("InterviewSession", back_populates="question_scores")
