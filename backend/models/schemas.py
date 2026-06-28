"""Pydantic v2 request/response models for the mock interview API."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class EvaluateRequest(BaseModel):
    """Request body for POST /evaluate."""

    question_id: str
    question_text: str
    reference_answer: str
    candidate_response: str
    domain: str
    session_id: str
    uid: str


class ScoreBreakdown(BaseModel):
    """Per-question scoring result returned by the NLP service."""

    semantic_similarity: float = Field(ge=0.0, le=1.0)
    keyword_coverage: float = Field(ge=0.0, le=1.0)
    sentiment_score: float = Field(ge=0.0, le=1.0)
    grammar_score: float = Field(ge=0.0, le=1.0)
    overall_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    feedback_points: list[str]
    strengths: list[str]
    improvements: list[str]

    # Optional metadata stored when saving a session
    question_id: Optional[str] = None
    question_text: Optional[str] = None
    candidate_response: Optional[str] = None


class SessionResult(BaseModel):
    """Full session document persisted to PostgreSQL."""

    session_id: str
    uid: str
    domain: str
    timestamp: str  # ISO 8601
    question_scores: list[ScoreBreakdown]
    aggregate_score: float
    total_questions: int


class QuestionPublic(BaseModel):
    """Question data sent to the frontend (reference_answer stripped)."""

    id: str
    question: str
    domain: str
    difficulty: str
    type: str
    keywords: list[str] = []


class QuestionsResponse(BaseModel):
    questions: list[QuestionPublic]


class SessionsResponse(BaseModel):
    sessions: list[SessionResult]
    aggregate: dict


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool


class ErrorResponse(BaseModel):
    error: str
    detail: str
