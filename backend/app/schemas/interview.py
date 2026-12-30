
from pydantic import BaseModel, ConfigDict, Field


class InterviewCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    role: str = Field(min_length=2, max_length=200)
    company: str = Field(default="", max_length=200)
    description: str = Field(min_length=20, max_length=12000)
    question_limit: int = Field(default=6, ge=3, le=10)


class InterviewAnswer(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    answer: str = Field(min_length=2, max_length=1500)
