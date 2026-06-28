"""
FastAPI application entrypoint for the AI Mock Interview backend.

Start command (Render.com):
    uvicorn main:app --host 0.0.0.0 --port $PORT

Build command (Render.com):
    pip install -r requirements.txt && python -m spacy download en_core_web_sm
"""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

load_dotenv()

# ---------------------------------------------------------------------------
# Logging setup
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%dT%H:%M:%S",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Lifespan: initialise DB tables + pre-load NLP models
# ---------------------------------------------------------------------------


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialise database and pre-warm NLP models before serving requests."""
    # --- PostgreSQL table creation ---
    logger.info("Initialising PostgreSQL schema...")
    try:
        from services.database import init_db

        init_db()
    except Exception:
        logger.exception("PostgreSQL init failed — check DATABASE_URL.")

    # --- NLP model pre-load ---
    logger.info("Pre-loading NLP models...")
    try:
        from services import nlp_service  # noqa: F401
        from routers.health import mark_models_loaded

        mark_models_loaded()
        logger.info("NLP models loaded successfully.")
    except Exception:
        logger.exception("NLP model pre-load failed — first request will be slow.")

    yield

    logger.info("Shutting down.")


# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------

app = FastAPI(
    title="AI Mock Interview API",
    description="""
## AI-Powered Mock Interview Backend

REST API that powers the mock interview platform.

### Features
- **Auth** — register / login / logout with JWT bearer tokens
- **Questions** — fetch questions by domain & difficulty (reference answers never exposed)
- **Evaluate** — NLP-based multi-dimensional scoring of candidate responses
- **Sessions** — persist and retrieve full interview session history in PostgreSQL
- **Health** — keep-alive ping for Render free-tier

### Scoring Dimensions
| Dimension | Weight | Method |
|---|---|---|
| Semantic similarity | 40% | sentence-transformers cosine similarity |
| Keyword coverage | 30% | spaCy token matching |
| Sentiment | 15% | TextBlob polarity normalised to 0–1 |
| Grammar | 15% | spaCy heuristic / language_tool_python |

### Authentication
Protected endpoints require a **JWT access token** in the `Authorization: Bearer <token>` header.
Obtain a token via `POST /auth/login` or `POST /auth/register`.

### Domains
`software_engineering` · `behavioral` · `data_science` · `hr`
    """,
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    contact={
        "name": "AI Mock Interview",
        "url": "http://localhost:3000",
    },
    license_info={"name": "MIT"},
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

_raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000")
allowed_origins = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Global exception handler — structured error responses
# ---------------------------------------------------------------------------


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error", "detail": str(exc)},
    )


# ---------------------------------------------------------------------------
# Router registration
# ---------------------------------------------------------------------------

from routers import auth, health, questions, evaluate, sessions  # noqa: E402

app.include_router(auth.router, prefix="")
app.include_router(health.router, prefix="")
app.include_router(questions.router, prefix="")
app.include_router(evaluate.router, prefix="")
app.include_router(sessions.router, prefix="")

app.openapi_tags = [
    {"name": "auth", "description": "Register, login, logout, and get current user."},
    {"name": "health", "description": "Keep-alive ping — no auth required."},
    {"name": "questions", "description": "Fetch interview questions. Reference answers are stripped."},
    {"name": "evaluate", "description": "Score a candidate response using the NLP pipeline. Requires JWT auth."},
    {"name": "sessions", "description": "Save and retrieve interview sessions. Requires JWT auth."},
]

logger.info("All routers registered. CORS origins: %s", allowed_origins)
