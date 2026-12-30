from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_session
from app.models.interview import InterviewRecord
from app.models.profile import ProfileRecord
from app.models.session import AnonymousSession
from app.schemas.interview import InterviewAnswer, InterviewCreate
from app.services.interview_engine import (
    evaluate_answer,
    generate_final_feedback,
    generate_opening_question,
)


router = APIRouter(
    prefix="/api/interviews",
    tags=["Interviews"],
)


def get_owned_interview(
    interview_id: int,
    current_session: AnonymousSession,
    db: Session,
) -> InterviewRecord:

    interview = (
        db.query(InterviewRecord)
        .filter(
            InterviewRecord.id == interview_id,
            InterviewRecord.session_id == current_session.id,
        )
        .first()
    )

    if interview is None:
        raise HTTPException(
            status_code=404,
            detail="Interview not found.",
        )

    return interview


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_interview(
    request: InterviewCreate,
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
            detail="Create or import your profile before starting an interview.",
        )

    profile = profile_record.data

    has_profile_content = any(
        [
            profile.get("summary"),
            profile.get("headline"),
            profile.get("skills"),
            profile.get("education"),
            profile.get("projects"),
            profile.get("experience"),
        ]
    )

    if not has_profile_content:
        raise HTTPException(
            status_code=400,
            detail="Your profile is empty. Add some experience before starting.",
        )

    opportunity = {
        "role": request.role,
        "company": request.company,
        "description": request.description,
    }

    first_question = await generate_opening_question(
        profile,
        opportunity,
    )

    interview_data = {
        "opportunity": opportunity,
        "question_limit": request.question_limit,
        "question_number": 1,
        "current_question": first_question,
        "follow_up_used": False,
        "awaiting_follow_up": False,
        "answers": [],
        "feedback": None,
    }

    interview = InterviewRecord(
        session_id=current_session.id,
        status="in_progress",
        data=interview_data,
    )

    db.add(interview)
    db.commit()
    db.refresh(interview)

    return {
        "id": interview.id,
        "status": interview.status,
        "question": first_question,
        "question_number": 1,
        "question_limit": request.question_limit,
    }


@router.get("/{interview_id}")
def get_interview(
    interview_id: int,
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(
        interview_id,
        current_session,
        db,
    )

    return {
        "id": interview.id,
        "status": interview.status,
        **interview.data,
    }


@router.post("/{interview_id}/answer")
async def submit_answer(
    interview_id: int,
    request: InterviewAnswer,
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(
        interview_id,
        current_session,
        db,
    )

    if interview.status != "in_progress":
        raise HTTPException(
            status_code=409,
            detail="This interview is no longer accepting answers.",
        )

    answer = request.answer.strip()

    if not answer:
        raise HTTPException(
            status_code=422,
            detail="Please enter an answer before submitting.",
        )

    data = dict(interview.data)

    current_question = data.get("current_question", "").strip()

    if not current_question:
        raise HTTPException(
            status_code=409,
            detail="There is no active interview question.",
        )

    question_number = data["question_number"]
    question_limit = data["question_limit"]

    is_follow_up = data.get("awaiting_follow_up", False)

    allow_follow_up = (
        not is_follow_up
        and not data.get("follow_up_used", False)
    )

    is_last_question = question_number >= question_limit

    profile_record = (
        db.query(ProfileRecord)
        .filter(ProfileRecord.session_id == current_session.id)
        .first()
    )

    if profile_record is None:
        raise HTTPException(
            status_code=400,
            detail="Your profile could not be found.",
        )

    result = await evaluate_answer(
        profile=profile_record.data,
        interview_data=data,
        question=current_question,
        answer=answer,
        allow_follow_up=allow_follow_up,
        is_last_question=is_last_question,
    )

    answer_record = {
        "question_number": question_number,
        "question_type": "follow_up" if is_follow_up else "main",
        "question": current_question,
        "answer": answer,
        "evaluation": result["evaluation"],
    }

    data["answers"] = [
        *data.get("answers", []),
        answer_record,
    ]

    decision = result["decision"]
    next_question = result["next_question"]

    if decision == "follow_up" and allow_follow_up and next_question:
        data["follow_up_used"] = True
        data["awaiting_follow_up"] = True
        data["current_question"] = next_question

        response_type = "follow_up"
        completed_questions = False

    else:
        data["awaiting_follow_up"] = False
        data["follow_up_used"] = False

        if is_last_question:
            data["current_question"] = ""
            interview.status = "ready_to_complete"

            response_type = "complete"
            completed_questions = True

        else:
            if not next_question:
                raise HTTPException(
                    status_code=502,
                    detail="The AI could not generate the next interview question. Please try again.",
                )

            data["question_number"] = question_number + 1
            data["current_question"] = next_question

            response_type = "next_question"
            completed_questions = False

    interview.data = data

    db.commit()
    db.refresh(interview)

    return {
        "type": response_type,
        "evaluation": result["evaluation"],
        "question": data["current_question"],
        "question_number": data["question_number"],
        "question_limit": data["question_limit"],
        "is_complete": completed_questions,
    }


@router.post("/{interview_id}/complete")
async def complete_interview(
    interview_id: int,
    current_session: AnonymousSession = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    interview = get_owned_interview(
        interview_id,
        current_session,
        db,
    )

    if interview.status == "completed":
        return {
            "id": interview.id,
            "status": interview.status,
            "feedback": interview.data.get("feedback"),
        }

    if interview.status != "ready_to_complete":
        raise HTTPException(
            status_code=409,
            detail="Answer all interview questions before requesting feedback.",
        )

    data = dict(interview.data)

    feedback = await generate_final_feedback(data)

    data["feedback"] = feedback
    interview.data = data
    interview.status = "completed"

    db.commit()
    db.refresh(interview)

    return {
        "id": interview.id,
        "status": interview.status,
        "feedback": feedback,
    }