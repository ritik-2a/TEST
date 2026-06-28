"""Auth router — register, login, logout, me."""

from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session as DBSession

from dependencies import get_current_user
from models.db_models import User
from services.auth_service import create_access_token, hash_password, verify_password
from services.database import get_db

logger = logging.getLogger(__name__)
router = APIRouter(tags=["auth"], prefix="/auth")


# ---------------------------------------------------------------------------
# Request / response schemas (auth-specific, kept local to this router)
# ---------------------------------------------------------------------------


class RegisterRequest(BaseModel):
    email: EmailStr
    name: str
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str
    name: str


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=201,
    summary="Register a new user account",
)
def register(body: RegisterRequest, db: DBSession = Depends(get_db)) -> TokenResponse:
    """
    Create a new user, hash the password, and return a JWT access token.

    Returns 400 if the email is already registered.
    """
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered.",
        )

    user = User(
        email=body.email,
        name=body.name,
        password_hash=hash_password(body.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    logger.info("New user registered: %s", user.email)

    token = create_access_token(str(user.id), user.email)
    return TokenResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        name=user.name,
    )


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Login and receive a JWT access token",
)
def login(body: LoginRequest, db: DBSession = Depends(get_db)) -> TokenResponse:
    """
    Verify email + password and return a JWT access token.

    Returns 401 if credentials are invalid.
    """
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    logger.info("User logged in: %s", user.email)
    token = create_access_token(str(user.id), user.email)
    return TokenResponse(
        access_token=token,
        user_id=str(user.id),
        email=user.email,
        name=user.name,
    )


@router.post(
    "/logout",
    summary="Logout (stateless — discard token on client)",
)
def logout() -> dict:
    """
    JWT auth is stateless; the server has no session to invalidate.
    The client must delete the stored token.
    """
    return {"message": "Logged out successfully. Discard your token on the client."}


@router.get(
    "/me",
    summary="Get the currently authenticated user",
)
def me(current_user: User = Depends(get_current_user)) -> dict:
    """Return the profile of the authenticated user."""
    return {
        "user_id": str(current_user.id),
        "email": current_user.email,
        "name": current_user.name,
        "created_at": current_user.created_at.isoformat(),
    }
