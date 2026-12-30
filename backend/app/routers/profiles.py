
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_session
from app.models.profile import ProfileRecord
from app.models.session import AnonymousSession
from app.schemas.profile import ProfileData
from app.services.resume_extractor import (
    MAX_FILE_SIZE,
    extract_document_text,
    extract_profile_with_ai,
)


router = APIRouter(
    prefix="/api/profile",
    tags=["Profile"],
)


@router.get("", response_model=ProfileData)
def get_profile(
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(ProfileRecord)
        .filter(ProfileRecord.session_id == current_session.id)
        .first()
    )

    if profile is None:
        return ProfileData()

    return ProfileData.model_validate(profile.data)


@router.put("", response_model=ProfileData)
def save_profile(
    profile_data: ProfileData,
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    profile = (
        db.query(ProfileRecord)
        .filter(ProfileRecord.session_id == current_session.id)
        .first()
    )

    data = profile_data.model_dump(mode="json")

    if profile is None:
        profile = ProfileRecord(
            session_id=current_session.id,
            data=data,
        )
        db.add(profile)
    else:
        profile.data = data

    db.commit()
    db.refresh(profile)

    return ProfileData.model_validate(profile.data)


@router.post("/import")
async def import_resume(
    file: UploadFile = File(...),
    consent_to_ai_processing: bool = Form(...),
    current_session: AnonymousSession = Depends(get_current_session),
):
    if not consent_to_ai_processing:
        raise HTTPException(
            status_code=400,
            detail="Consent is required to process your resume using AI.",
        )

    filename = file.filename or ""

    if not filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(
            status_code=415,
            detail="Only PDF and DOCX files are supported.",
        )

    content = await file.read(MAX_FILE_SIZE + 1)
    await file.close()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="The maximum resume file size is 5 MB.",
        )

    document_text = extract_document_text(filename, content)

    extracted_profile = await extract_profile_with_ai(document_text)

    return {
        "profile": extracted_profile.model_dump(mode="json"),
        "warnings": [
            "Review all extracted information before saving.",
            "Some formatting or details may not have been extracted correctly.",
            "Your original uploaded file is not stored by ApplyForge.",
        ],
    }
