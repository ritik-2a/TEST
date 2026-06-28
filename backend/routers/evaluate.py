"""Evaluate router — POST /evaluate."""

from __future__ import annotations

import json
import logging
import time
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException

from dependencies import get_current_user
from models.db_models import User
from models.schemas import EvaluateRequest, ScoreBreakdown
from services import nlp_service

logger = logging.getLogger(__name__)
router = APIRouter(tags=["evaluate"])

_QUESTIONS_PATH = Path(__file__).parent.parent / "data" / "questions.json"

try:
    with _QUESTIONS_PATH.open(encoding="utf-8") as _f:
        _QUESTION_BANK: dict[str, list[dict]] = json.load(_f)
except Exception:
    logger.exception("evaluate router: failed to load question bank.")
    _QUESTION_BANK = {}

_QUESTION_LOOKUP: dict[str, dict] = {
    q["id"]: q
    for domain_questions in _QUESTION_BANK.values()
    for q in domain_questions
}


@router.post(
    "/evaluate",
    response_model=ScoreBreakdown,
    summary="Score a candidate's response",
)
def evaluate_response(
    body: EvaluateRequest,
    current_user: User = Depends(get_current_user),
) -> ScoreBreakdown:
    """
    Evaluate a candidate's response against the reference answer.

    - Verifies JWT token.
    - Confirms token user matches request uid.
    - Runs NLP scoring pipeline.
    - Returns ScoreBreakdown (frontend batches saves via POST /sessions).
    """
    start = time.perf_counter()

    if str(current_user.id) != body.uid:
        raise HTTPException(
            status_code=401,
            detail="Token user does not match request uid.",
        )

    question = _QUESTION_LOOKUP.get(body.question_id)
    if question is None:
        raise HTTPException(
            status_code=404,
            detail=f"Question '{body.question_id}' not found in question bank.",
        )

    reference_answer: str = question["reference_answer"]
    keywords: list[str] = question.get("keywords", [])

    score = nlp_service.score_response(
        question_text=body.question_text,
        reference_answer=reference_answer,
        candidate_response=body.candidate_response,
        keywords=keywords,
    )

    elapsed = round((time.perf_counter() - start) * 1000, 1)
    logger.info(
        "evaluate | uid=%s session=%s question=%s overall=%.3f elapsed=%dms",
        body.uid,
        body.session_id,
        body.question_id,
        score.overall_score if score.overall_score is not None else -1,
        elapsed,
    )

    return score
