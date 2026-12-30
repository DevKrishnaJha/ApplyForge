from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


InsightConfidence = Literal["emerging", "moderate", "strong"]

InsightStatus = Literal["potential", "confirmed", "rejected"]

EvidenceSource = Literal[
    "profile",
    "project",
    "experience",
    "education",
    "achievement",
    "interview_answer",
]


class InsightEvidence(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    source_type: EvidenceSource
    source_id: str = Field(default="", max_length=100)
    excerpt: str = Field(min_length=1, max_length=2000)
    context: str = Field(default="", max_length=500)


class InsightResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    skill: str
    description: str
    evidence: list[InsightEvidence]
    confidence: InsightConfidence
    status: InsightStatus
    suggested_improvement: str
    created_at: datetime
    updated_at: datetime


class InsightStatusUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    status: InsightStatus


class InsightCorrection(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    corrected_description: str = Field(
        min_length=5,
        max_length=2000,
    )