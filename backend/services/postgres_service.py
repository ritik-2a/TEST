"""PostgreSQL database operations — replaces firestore_service.py."""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session as DBSession

from models.db_models import InterviewSession, QuestionScore
from models.schemas import ScoreBreakdown, SessionResult

logger = logging.getLogger(__name__)


def _parse_uuid(val: str) -> uuid.UUID:
    try:
        return uuid.UUID(val)
    except (ValueError, AttributeError):
        return uuid.uuid4()


def save_session(session: SessionResult, db: DBSession) -> bool:
    """
    Persist a full session + per-question scores to PostgreSQL.

    Args:
        session: The completed SessionResult from the frontend.
        db:      SQLAlchemy session (injected).

    Returns:
        True on success, False on failure.
    """
    try:
        ts = (
            datetime.fromisoformat(session.timestamp)
            if session.timestamp
            else datetime.now(timezone.utc)
        )

        db_session = InterviewSession(
            id=_parse_uuid(session.session_id),
            user_id=_parse_uuid(session.uid),
            domain=session.domain,
            timestamp=ts,
            aggregate_score=session.aggregate_score,
            total_questions=session.total_questions,
        )
        db.add(db_session)
        db.flush()  # assign id before adding children

        for qs in session.question_scores:
            db.add(
                QuestionScore(
                    session_id=db_session.id,
                    question_id=getattr(qs, "question_id", None),
                    question_text=getattr(qs, "question_text", None),
                    candidate_response=getattr(qs, "candidate_response", None),
                    semantic_similarity=qs.semantic_similarity,
                    keyword_coverage=qs.keyword_coverage,
                    sentiment_score=qs.sentiment_score,
                    grammar_score=qs.grammar_score,
                    overall_score=qs.overall_score,
                    feedback_points=qs.feedback_points,
                    strengths=qs.strengths,
                    improvements=qs.improvements,
                )
            )

        db.commit()
        logger.info("Session %s saved to PostgreSQL.", db_session.id)
        return True

    except Exception:
        db.rollback()
        logger.exception("Failed to save session to PostgreSQL.")
        return False


def get_sessions_for_user(
    user_id: str, db: DBSession, limit: int = 10
) -> list[SessionResult]:
    """
    Retrieve the most recent sessions for a user, newest first.

    Args:
        user_id: UUID string of the user.
        db:      SQLAlchemy session.
        limit:   Max sessions to return.

    Returns:
        List of SessionResult objects, empty list on failure.
    """
    try:
        rows = (
            db.query(InterviewSession)
            .filter(InterviewSession.user_id == uuid.UUID(user_id))
            .order_by(InterviewSession.timestamp.desc())
            .limit(limit)
            .all()
        )

        results: list[SessionResult] = []
        for s in rows:
            question_scores = [
                ScoreBreakdown(
                    semantic_similarity=qs.semantic_similarity,
                    keyword_coverage=qs.keyword_coverage,
                    sentiment_score=qs.sentiment_score,
                    grammar_score=qs.grammar_score,
                    overall_score=qs.overall_score,
                    feedback_points=qs.feedback_points or [],
                    strengths=qs.strengths or [],
                    improvements=qs.improvements or [],
                )
                for qs in s.question_scores
            ]
            results.append(
                SessionResult(
                    session_id=str(s.id),
                    uid=str(s.user_id),
                    domain=s.domain,
                    timestamp=s.timestamp.isoformat(),
                    question_scores=question_scores,
                    aggregate_score=s.aggregate_score,
                    total_questions=s.total_questions,
                )
            )
        return results

    except Exception:
        logger.exception("Failed to retrieve sessions for user %s.", user_id)
        return []


def get_user_aggregate(user_id: str, db: DBSession) -> dict:
    """
    Compute aggregate stats for a user from their session history.

    Returns:
        Dict with avg_score, total_sessions, best_domain.
    """
    try:
        sessions = (
            db.query(InterviewSession)
            .filter(InterviewSession.user_id == uuid.UUID(user_id))
            .all()
        )

        if not sessions:
            return {"avg_score": 0.0, "total_sessions": 0, "best_domain": None}

        total = len(sessions)
        avg_score = round(sum(s.aggregate_score for s in sessions) / total, 4)

        domain_scores: dict[str, list[float]] = {}
        for s in sessions:
            domain_scores.setdefault(s.domain, []).append(s.aggregate_score)

        best_domain = max(
            domain_scores,
            key=lambda d: sum(domain_scores[d]) / len(domain_scores[d]),
        )

        return {"avg_score": avg_score, "total_sessions": total, "best_domain": best_domain}

    except Exception:
        logger.exception("Failed to compute aggregate for user %s.", user_id)
        return {"avg_score": 0.0, "total_sessions": 0, "best_domain": None}
