import hashlib
import secrets

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_session
from app.models.profile import ProfileRecord
from app.models.session import AnonymousSession
from app.schemas.session import SessionResponse


router = APIRouter(
    prefix="/api/sessions",
    tags=["Sessions"],
)


@router.post(
    "",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_session(db: Session = Depends(get_db)):
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    new_session = AnonymousSession(token_hash=token_hash)

    db.add(new_session)
    db.commit()

    return SessionResponse(session_token=token)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_current_session(
    response: Response,
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(ProfileRecord)
        .filter(ProfileRecord.session_id == current_session.id)
        .first()
    )

    if profile:
        db.delete(profile)

    db.delete(current_session)
    db.commit()

    response.status_code = status.HTTP_204_NO_CONTENT
    return response