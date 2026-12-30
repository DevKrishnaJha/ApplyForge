from pydantic import BaseModel


class SessionResponse(BaseModel):
    session_token: str
    token_type: str = "bearer"