"""Sessions router — POST /sessions and GET /sessions/{uid}."""

from __future__ import annotations

import logging
import time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session as DBSession

from dependencies import get_current_user
from models.db_models import User
from models.schemas import SessionResult, SessionsResponse
from services.database import get_db
from services import postgres_service

logger = logging.getLogger(__name__)
router = APIRouter(tags=["sessions"])


@router.post(
    "/sessions",
    status_code=201,
    summary="Save a completed interview session",
)
def save_session(
    body: SessionResult,
    db: DBSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    """
    Persist a full session and its per-question scores to PostgreSQL.

    - Verifies JWT token.
    - Ensures the token's user matches the session uid.
    """
    start = time.perf_counter()

    if str(current_user.id) != body.uid:
        raise HTTPException(
            status_code=401,
            detail="Token user does not match session uid.",
        )

    saved = postgres_service.save_session(body, db)
    if not saved:
        raise HTTPException(
            status_code=500,
            detail="Failed to save session. Please retry.",
        )

    elapsed = round((time.perf_counter() - start) * 1000, 1)
    logger.info(
        "sessions POST | uid=%s session=%s domain=%s score=%.3f elapsed=%dms",
        body.uid,
        body.session_id,
        body.domain,
        body.aggregate_score,
        elapsed,
    )

    return {"status": "saved", "session_id": body.session_id}


@router.get(
    "/sessions/{uid}",
    response_model=SessionsResponse,
    summary="Retrieve past sessions for a user",
)
def get_sessions(
    uid: str,
    db: DBSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SessionsResponse:
    """
    Return the last 10 sessions for a user plus their aggregate stats.

    - Verifies JWT token matches uid in path.
    """
    start = time.perf_counter()

    if str(current_user.id) != uid:
        raise HTTPException(
            status_code=401,
            detail="Token user does not match requested uid.",
        )

    sessions = postgres_service.get_sessions_for_user(uid, db, limit=10)
    aggregate = postgres_service.get_user_aggregate(uid, db)

    elapsed = round((time.perf_counter() - start) * 1000, 1)
    logger.info(
        "sessions GET | uid=%s returned=%d elapsed=%dms",
        uid,
        len(sessions),
        elapsed,
    )

    return SessionsResponse(sessions=sessions, aggregate=aggregate)
