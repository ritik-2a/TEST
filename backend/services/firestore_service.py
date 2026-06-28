"""
Firestore service — all database read/write operations.

All functions wrap calls in try/except to prevent Firestore errors from
crashing the API. Errors are logged with full tracebacks.
"""

from __future__ import annotations

import json
import logging
import os
from typing import Any, Optional

import firebase_admin
from firebase_admin import credentials, firestore
from google.cloud.firestore_v1 import DocumentSnapshot

from models.schemas import SessionResult

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Firebase initialisation — done once at module import
# ---------------------------------------------------------------------------

_firebase_app: Optional[firebase_admin.App] = None
_db: Optional[Any] = None


def _init_firebase() -> None:
    """Initialise Firebase Admin SDK from FIREBASE_CREDENTIALS_JSON env var."""
    global _firebase_app, _db

    if _firebase_app is not None:
        return  # already initialised

    creds_json = os.getenv("FIREBASE_CREDENTIALS_JSON")
    if not creds_json:
        raise RuntimeError("FIREBASE_CREDENTIALS_JSON environment variable is not set.")

    creds_dict = json.loads(creds_json)
    cred = credentials.Certificate(creds_dict)
    _firebase_app = firebase_admin.initialize_app(cred)
    _db = firestore.client()
    logger.info("Firebase Admin SDK initialised successfully.")


def get_db():
    """Return the Firestore client, initialising Firebase if necessary."""
    if _db is None:
        _init_firebase()
    return _db


# ---------------------------------------------------------------------------
# Session operations
# ---------------------------------------------------------------------------


def save_session(session: SessionResult) -> bool:
    """
    Persist a full session document to Firestore at sessions/{session_id}.

    Args:
        session: The completed SessionResult to save.

    Returns:
        True on success, False on failure.
    """
    try:
        db = get_db()
        doc_ref = db.collection("sessions").document(session.session_id)
        doc_ref.set(session.model_dump())
        logger.info("Session %s saved to Firestore.", session.session_id)
        return True
    except Exception:
        logger.exception("Failed to save session %s to Firestore.", session.session_id)
        return False


def get_sessions_for_user(uid: str, limit: int = 10) -> list[dict]:
    """
    Retrieve the most recent sessions for a given user, ordered by timestamp desc.

    Args:
        uid: Firebase user ID.
        limit: Maximum number of sessions to return (default 10).

    Returns:
        List of session dicts, or empty list on failure.
    """
    try:
        db = get_db()
        query = (
            db.collection("sessions")
            .where("uid", "==", uid)
            .order_by("timestamp", direction=firestore.Query.DESCENDING)
            .limit(limit)
        )
        docs: list[DocumentSnapshot] = list(query.stream())
        return [doc.to_dict() for doc in docs if doc.exists]
    except Exception:
        logger.exception("Failed to retrieve sessions for user %s.", uid)
        return []


# ---------------------------------------------------------------------------
# User aggregate stats
# ---------------------------------------------------------------------------


def update_user_stats(session: SessionResult) -> bool:
    """
    Update the aggregate stats document for a user at users/{uid}/stats.

    Maintains:
    - total_sessions (int)
    - avg_score (float, rolling average)
    - domain_breakdown (dict mapping domain → list of scores)

    Args:
        session: The completed SessionResult.

    Returns:
        True on success, False on failure.
    """
    try:
        db = get_db()
        stats_ref = db.collection("users").document(session.uid).collection("stats").document("aggregate")
        doc = stats_ref.get()

        if doc.exists:
            existing: dict = doc.to_dict()
        else:
            existing = {"total_sessions": 0, "avg_score": 0.0, "domain_breakdown": {}}

        total = existing.get("total_sessions", 0)
        current_avg = existing.get("avg_score", 0.0)
        domain_breakdown: dict = existing.get("domain_breakdown", {})

        # Rolling average
        new_total = total + 1
        new_avg = round((current_avg * total + session.aggregate_score) / new_total, 4)

        # Domain breakdown: store list of scores per domain
        domain_scores: list[float] = domain_breakdown.get(session.domain, [])
        domain_scores.append(session.aggregate_score)
        domain_breakdown[session.domain] = domain_scores

        stats_ref.set(
            {
                "total_sessions": new_total,
                "avg_score": new_avg,
                "domain_breakdown": domain_breakdown,
            }
        )
        logger.info("Updated stats for user %s (total sessions: %d).", session.uid, new_total)
        return True
    except Exception:
        logger.exception("Failed to update stats for user %s.", session.uid)
        return False


def get_user_aggregate(uid: str) -> dict:
    """
    Retrieve aggregate stats for a user including best-performing domain.

    Args:
        uid: Firebase user ID.

    Returns:
        Dict with avg_score, total_sessions, and best_domain. Empty dict on failure.
    """
    try:
        db = get_db()
        stats_ref = db.collection("users").document(uid).collection("stats").document("aggregate")
        doc = stats_ref.get()

        if not doc.exists:
            return {"avg_score": 0.0, "total_sessions": 0, "best_domain": None}

        data: dict = doc.to_dict()
        domain_breakdown: dict = data.get("domain_breakdown", {})

        best_domain: Optional[str] = None
        if domain_breakdown:
            best_domain = max(
                domain_breakdown,
                key=lambda d: sum(domain_breakdown[d]) / len(domain_breakdown[d]),
            )

        return {
            "avg_score": data.get("avg_score", 0.0),
            "total_sessions": data.get("total_sessions", 0),
            "best_domain": best_domain,
        }
    except Exception:
        logger.exception("Failed to retrieve aggregate stats for user %s.", uid)
        return {"avg_score": 0.0, "total_sessions": 0, "best_domain": None}
