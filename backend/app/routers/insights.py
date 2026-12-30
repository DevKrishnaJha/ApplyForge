
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_session
from app.models.insight import InsightRecord
from app.models.interview import InterviewRecord
from app.models.profile import ProfileRecord
from app.models.session import AnonymousSession
from app.schemas.insight import (
    InsightCorrection,
    InsightResponse,
    InsightStatusUpdate,
)
from app.services.insight_engine import generate_insights


router = APIRouter(
    prefix="/api/insights",
    tags=["Hidden Insights"],
)


def get_owned_insight(
    insight_id: int,
    current_session: AnonymousSession,
    db: Session,
) -> InsightRecord:
    insight = (
        db.query(InsightRecord)
        .filter(
            InsightRecord.id == insight_id,
            InsightRecord.session_id == current_session.id,
        )
        .first()
    )

    if insight is None:
        raise HTTPException(
            status_code=404,
            detail="Insight not found.",
        )

    return insight


@router.get("", response_model=list[InsightResponse])
def get_insights(
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    return (
        db.query(InsightRecord)
        .filter(InsightRecord.session_id == current_session.id)
        .order_by(InsightRecord.created_at.desc())
        .all()
    )


@router.post("/generate", response_model=list[InsightResponse])
async def create_insights(
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    profile_record = (
        db.query(ProfileRecord)
        .filter(ProfileRecord.session_id == current_session.id)
        .first()
    )

    if profile_record is None:
        raise HTTPException(
            status_code=400,
            detail="Create or import your profile before generating insights.",
        )

    interviews = (
        db.query(InterviewRecord)
        .filter(
            InterviewRecord.session_id == current_session.id,
            InterviewRecord.status == "completed",
        )
        .all()
    )

    interview_sources = [
        {
            "id": interview.id,
            "status": interview.status,
            "data": interview.data,
        }
        for interview in interviews
    ]

    generated = await generate_insights(
        profile=profile_record.data,
        interviews=interview_sources,
    )

    existing_insights = (
        db.query(InsightRecord)
        .filter(InsightRecord.session_id == current_session.id)
        .all()
    )

    existing_by_skill = {
        insight.skill.strip().lower(): insight
        for insight in existing_insights
    }

    for item in generated:
        skill_key = item["skill"].strip().lower()
        existing = existing_by_skill.get(skill_key)

        if existing is not None:
            # Never overwrite a user's confirmed or rejected decision.
            if existing.status != "potential":
                continue

            existing.description = item["description"]
            existing.evidence = item["evidence"]
            existing.confidence = item["confidence"]
            existing.suggested_improvement = item[
                "suggested_improvement"
            ]

        else:
            new_insight = InsightRecord(
                session_id=current_session.id,
                skill=item["skill"],
                description=item["description"],
                evidence=item["evidence"],
                confidence=item["confidence"],
                status="potential",
                suggested_improvement=item["suggested_improvement"],
            )

            db.add(new_insight)

    db.commit()

    return (
        db.query(InsightRecord)
        .filter(InsightRecord.session_id == current_session.id)
        .order_by(InsightRecord.created_at.desc())
        .all()
    )


@router.patch(
    "/{insight_id}/status",
    response_model=InsightResponse,
)
def update_insight_status(
    insight_id: int,
    request: InsightStatusUpdate,
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    insight = get_owned_insight(
        insight_id,
        current_session,
        db,
    )

    insight.status = request.status

    db.commit()
    db.refresh(insight)

    return insight


@router.patch(
    "/{insight_id}/correction",
    response_model=InsightResponse,
)
def correct_insight(
    insight_id: int,
    request: InsightCorrection,
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    insight = get_owned_insight(
        insight_id,
        current_session,
        db,
    )

    insight.description = request.corrected_description

    db.commit()
    db.refresh(insight)

    return insight
