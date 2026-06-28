"""Questions router — GET /questions."""

from __future__ import annotations

import json
import logging
import random
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from models.schemas import QuestionsResponse, QuestionPublic

logger = logging.getLogger(__name__)
router = APIRouter(tags=["questions"])

# Load question bank once at module import time.
_QUESTIONS_PATH = Path(__file__).parent.parent / "data" / "questions.json"

try:
    with _QUESTIONS_PATH.open(encoding="utf-8") as _f:
        _QUESTION_BANK: dict[str, list[dict]] = json.load(_f)
    logger.info("Question bank loaded: %d domains.", len(_QUESTION_BANK))
except Exception:
    logger.exception("Failed to load question bank from %s.", _QUESTIONS_PATH)
    _QUESTION_BANK = {}


@router.get("/questions", response_model=QuestionsResponse, summary="Fetch interview questions")
async def get_questions(
    domain: str = Query(..., description="Question domain (e.g. software_engineering)"),
    difficulty: Optional[str] = Query(None, description="Filter by difficulty: easy | medium | hard"),
    limit: int = Query(5, ge=1, le=20, description="Number of questions to return"),
) -> QuestionsResponse:
    """
    Return a shuffled subset of questions for the given domain and difficulty.

    The `reference_answer` field is intentionally stripped from the response
    so candidates cannot see it during the session.
    """
    if domain not in _QUESTION_BANK:
        raise HTTPException(
            status_code=404,
            detail=f"Domain '{domain}' not found. Available: {list(_QUESTION_BANK.keys())}",
        )

    questions: list[dict] = _QUESTION_BANK[domain]

    if difficulty:
        questions = [q for q in questions if q.get("difficulty") == difficulty]

    if not questions:
        raise HTTPException(
            status_code=404,
            detail=f"No questions found for domain='{domain}' difficulty='{difficulty}'.",
        )

    random.shuffle(questions)
    selected = questions[:limit]

    public_questions = [
        QuestionPublic(
            id=q["id"],
            question=q["question"],
            domain=domain,
            difficulty=q["difficulty"],
            type=q["type"],
            keywords=q.get("keywords", []),
        )
        for q in selected
    ]

    return QuestionsResponse(questions=public_questions)
