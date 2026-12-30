import hashlib
from datetime import datetime, timezone

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.session import AnonymousSession


def get_current_session(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> AnonymousSession:

    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session token required.",
        )

    scheme, separator, token = authorization.partition(" ")

    if not separator or scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header.",
        )

    token_hash = hashlib.sha256(token.strip().encode()).hexdigest()

    current_session = (
        db.query(AnonymousSession)
        .filter(AnonymousSession.token_hash == token_hash)
        .first()
    )

    if current_session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session not found. Create a new session.",
        )

    current_session.last_seen_at = datetime.now(timezone.utc)
    db.commit()

    return current_session