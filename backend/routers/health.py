"""Health check router — GET /health."""

from __future__ import annotations

from fastapi import APIRouter

from models.schemas import HealthResponse

router = APIRouter(tags=["health"])

# Maintained as a module-level flag; set to True after startup completes.
_model_loaded: bool = False


def mark_models_loaded() -> None:
    """Called from main.py startup handler once NLP models are confirmed ready."""
    global _model_loaded
    _model_loaded = True


@router.get("/health", response_model=HealthResponse, summary="Keep-alive ping")
async def health_check() -> HealthResponse:
    """
    Return service health status.

    Called by the frontend every 14 minutes to prevent Render free-tier cold starts.
    No authentication required.
    """
    return HealthResponse(status="ok", model_loaded=_model_loaded)
