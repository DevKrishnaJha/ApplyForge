
import json
import re
from collections.abc import Mapping
from typing import Any

from fastapi import HTTPException

from app.services.interview_engine import groq_json


MAX_INSIGHTS = 6
MAX_EVIDENCE_PER_INSIGHT = 3
MAX_SOURCE_LENGTH = 4000

# Limits for the actual AI request.
MAX_ANALYSIS_SOURCES = 14
MAX_ANALYSIS_SOURCE_LENGTH = 1200
MAX_ANALYSIS_TOTAL_CHARS = 10000
MAX_INTERVIEW_SOURCES = 6

VALID_CONFIDENCE = {"emerging", "moderate", "strong"}

# These are alternative names for essentially the same skill.
# Keep this list conservative to avoid merging genuinely different skills.
SKILL_ALIASES = {
    "problem solving": "problem solving",
    "problem-solving": "problem solving",
    "troubleshooting": "problem solving",
    "root cause analysis": "problem solving",
    "debugging": "problem solving",

    "web development": "web development",
    "full stack development": "web development",
    "full-stack development": "web development",

    "rapid learning": "rapid learning",
    "learning agility": "rapid learning",
    "learning new technologies": "rapid learning",

    "time management": "time management",
    "project management": "project management",
}


def normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def normalize_skill(value: str) -> str:
    normalized = normalize_text(value).lower()
    normalized = re.sub(r"[^\w\s-]", "", normalized)

    return SKILL_ALIASES.get(normalized, normalized)


def safe_string(value: Any) -> str:
    if isinstance(value, str):
        return value.strip()

    return ""


def get_source_group(source: dict[str, str]) -> str:
    """
    Identifies the underlying independent evidence source.

    Multiple fields from one project count as one source.
    Different interview answers count as separate examples.
    """

    source_type = source["source_type"]
    source_id = source["source_id"]

    if source_type in {"project", "experience", "education"}:
        parts = source_id.split(":", 2)

        if len(parts) >= 2:
            return f"{source_type}:{parts[1]}"

    if source_type in {"profile", "achievement"}:
        return source_type

    return f"{source_type}:{source_id}"


def add_source(
    sources: list[dict[str, str]],
    source_type: str,
    source_id: str,
    text: Any,
    context: Any = "",
) -> None:
    """
    Adds one coherent source field.

    Each field remains separate so an AI-generated excerpt cannot
    accidentally combine a project's description with its technologies
    or outcome.
    """

    clean_text = safe_string(text)

    if not clean_text:
        return

    sources.append({
        "source_type": source_type,
        "source_id": source_id[:100],
        "text": clean_text[:MAX_SOURCE_LENGTH],
        "context": safe_string(context)[:500],
    })


def collect_evidence_sources(
    profile: dict[str, Any],
    interviews: list[dict[str, Any]],
) -> list[dict[str, str]]:

    sources: list[dict[str, str]] = []

    # Profile fields are separate sources.
    add_source(
        sources,
        "profile",
        "profile:headline",
        profile.get("headline"),
        "Profile headline",
    )

    add_source(
        sources,
        "profile",
        "profile:summary",
        profile.get("summary"),
        "Profile summary",
    )

    skills = profile.get("skills", [])

    if isinstance(skills, str):
        skills = [skills]

    if isinstance(skills, list):
        for index, skill in enumerate(skills):
            add_source(
                sources,
                "profile",
                f"profile:skill:{index}",
                skill,
                "Listed skill",
            )

    achievements = profile.get("achievements", [])

    if isinstance(achievements, str):
        achievements = [achievements]

    if isinstance(achievements, list):
        for index, achievement in enumerate(achievements):
            add_source(
                sources,
                "achievement",
                f"profile:achievement:{index}",
                achievement,
                "Profile achievement",
            )

    # Projects: one source per field.
    projects = profile.get("projects", [])

    if isinstance(projects, list):
        for index, project in enumerate(projects):
            if not isinstance(project, Mapping):
                continue

            project_id = str(project.get("id") or index)
            project_name = safe_string(project.get("name"))

            fields = [
                ("name", "Project name"),
                ("role", "Project role"),
                ("description", "Project description"),
                ("technologies", "Technologies used"),
                ("outcome", "Project outcome"),
            ]

            for field_name, label in fields:
                add_source(
                    sources,
                    "project",
                    f"project:{project_id}:{field_name}",
                    project.get(field_name),
                    f"{project_name or 'Project'} / {label}",
                )

    # Experience: one source per field.
    experiences = profile.get("experience", [])

    if isinstance(experiences, list):
        for index, experience in enumerate(experiences):
            if not isinstance(experience, Mapping):
                continue

            experience_id = str(experience.get("id") or index)
            organization = safe_string(
                experience.get("organization")
            )

            fields = [
                ("organization", "Organization"),
                ("role", "Role"),
                ("description", "Responsibilities and actions"),
            ]

            for field_name, label in fields:
                add_source(
                    sources,
                    "experience",
                    f"experience:{experience_id}:{field_name}",
                    experience.get(field_name),
                    f"{organization or 'Experience'} / {label}",
                )

    # Education: keep institution, qualification and details separate.
    education_records = profile.get("education", [])

    if isinstance(education_records, list):
        for index, education in enumerate(education_records):
            if not isinstance(education, Mapping):
                continue

            education_id = str(education.get("id") or index)
            institution = safe_string(
                education.get("institution")
            )

            fields = [
                ("institution", "Institution"),
                ("qualification", "Qualification"),
                ("field", "Field of study"),
                ("details", "Education details"),
            ]

            for field_name, label in fields:
                add_source(
                    sources,
                    "education",
                    f"education:{education_id}:{field_name}",
                    education.get(field_name),
                    f"{institution or 'Education'} / {label}",
                )

    # Interview answers: the answer is evidence; the question is context.
    for interview in interviews:
        if not isinstance(interview, Mapping):
            continue

        if interview.get("status") != "completed":
            continue

        interview_id = interview.get("id")
        interview_data = interview.get("data", {})

        if not isinstance(interview_data, Mapping):
            continue

        answers = interview_data.get("answers", [])

        if not isinstance(answers, list):
            continue

        for index, answer_record in enumerate(answers):
            if not isinstance(answer_record, Mapping):
                continue

            answer = safe_string(answer_record.get("answer"))
            question = safe_string(answer_record.get("question"))

            if not answer:
                continue

            add_source(
                sources,
                "interview_answer",
                f"interview:{interview_id}:answer:{index}",
                answer,
                question,
            )

    return sources

def prepare_insight_sources(
    sources: list[dict[str, str]],
) -> list[dict[str, str]]:
    """
    Selects the most useful evidence sources while keeping
    the request within a predictable character budget.

    Source IDs and excerpts remain unchanged apart from truncating
    the end of an oversized source.
    """

    priorities = {
        "interview_answer": 0,
        "project": 1,
        "experience": 2,
        "achievement": 3,
        "profile": 4,
    }

    selected = []
    total_chars = 0
    interview_count = 0

    # Fields that can demonstrate actual actions or outcomes.
    eligible_sources = []

    for source in sources:
        source_type = source["source_type"]
        source_id = source["source_id"]

        if source_type == "interview_answer":
            eligible_sources.append(source)

        elif source_type == "project":
            if source_id.endswith((":description", ":outcome", ":role")):
                eligible_sources.append(source)

        elif source_type == "experience":
            if source_id.endswith(":description"):
                eligible_sources.append(source)

        elif source_type == "achievement":
            eligible_sources.append(source)

        elif source_type == "profile":
            if source_id == "profile:summary":
                eligible_sources.append(source)

    # Prioritise direct examples over general profile information.
    eligible_sources.sort(
        key=lambda source: priorities.get(source["source_type"], 99)
    )

    for source in eligible_sources:
        if len(selected) >= MAX_ANALYSIS_SOURCES:
            break

        if (
            source["source_type"] == "interview_answer"
            and interview_count >= MAX_INTERVIEW_SOURCES
        ):
            continue

        clean_text = source["text"][:MAX_ANALYSIS_SOURCE_LENGTH]

        remaining_chars = MAX_ANALYSIS_TOTAL_CHARS - total_chars

        if remaining_chars < 100:
            break

        clean_text = clean_text[:remaining_chars]

        if len(clean_text.strip()) < 20:
            continue

        selected.append({
            **source,
            "text": clean_text,
        })

        total_chars += len(clean_text)

        if source["source_type"] == "interview_answer":
            interview_count += 1

    return selected

def is_specific_evidence(excerpts: list[str]) -> bool:
    """
    A lightweight check for whether evidence contains an identifiable
    action rather than only a general claim.

    This is not a substitute for AI analysis. It prevents obviously
    vague statements from receiving moderate or strong confidence.
    """

    action_patterns = [
        r"\b(built|developed|created|implemented|designed)\b",
        r"\b(investigated|debugged|fixed|resolved|tested)\b",
        r"\b(analyzed|evaluated|compared|identified)\b",
        r"\b(organized|planned|coordinated|delivered)\b",
        r"\b(integrated|connected|configured|deployed)\b",
        r"\b(researched|documented|improved|optimized)\b",
        r"\b(led|managed|collaborated|presented)\b",
        r"\b(broke down|prioritized|adapted|learned)\b",
    ]

    for excerpt in excerpts:
        if len(normalize_text(excerpt)) < 35:
            continue

        if any(
            re.search(pattern, excerpt, re.IGNORECASE)
            for pattern in action_patterns
        ):
            return True

    return False


def calibrate_confidence(
    requested_confidence: str,
    evidence: list[dict[str, str]],
    source_lookup: dict[tuple[str, str], dict[str, str]],
) -> str:
    """
    Confidence can be downgraded, never upgraded.

    Strong requires multiple independent source groups.
    A single source cannot establish a recurring pattern.
    """

    if requested_confidence not in VALID_CONFIDENCE:
        return "emerging"

    source_groups = set()
    excerpts = []

    for item in evidence:
        source = source_lookup.get(
            (item["source_type"], item["source_id"])
        )

        if source is None:
            continue

        source_groups.add(get_source_group(source))
        excerpts.append(item["excerpt"])

    independent_sources = len(source_groups)
    specific = is_specific_evidence(excerpts)

    if requested_confidence == "strong":
        if independent_sources >= 2 and len(excerpts) >= 2:
            return "strong"

        if specific:
            return "moderate"

        return "emerging"

    if requested_confidence == "moderate":
        if specific:
            return "moderate"

        return "emerging"

    return "emerging"


async def generate_insights(
    profile: dict[str, Any],
    interviews: list[dict[str, Any]],
) -> list[dict[str, Any]]:

    sources = collect_evidence_sources(profile, interviews)
    sources = prepare_insight_sources(sources)


    if not sources:
        return []

    system_prompt = """
You are the evidence analysis engine for ApplyForge.

Identify demonstrated practical and professional skills using
only the supplied profile fields and completed interview answers.

Your goal is accuracy, not generating a large number of insights.

EVIDENCE RULES:

1. Identify skills through specific actions, decisions, reasoning,
   responsibilities or outcomes.

2. A listed skill is not proof of demonstrated ability.

3. Never invent experience, achievements, actions or outcomes.

4. Do not infer personality, intelligence, mental health,
   personal worth or overall employability.

5. Every insight must have at least one exact, continuous excerpt
   copied from one supplied source.

6. Every evidence item must use the exact source_type and source_id
   supplied in the input.

7. Never combine text from different sources into one excerpt.

8. Never join separate fields into one excerpt.

9. An interview question is context, not evidence. Use the answer
   itself as evidence.

10. A generic statement about someone's approach is weaker than
    an actual example describing what they did and what happened.

11. Prefer evidence that identifies:
    - The situation or problem.
    - The person's actual action or decision.
    - The result, if one is supplied.

12. Do not claim a result unless the source explicitly supports it.

13. Do not generate several differently named insights that
    describe the same underlying behaviour.

14. Do not create separate insights merely because one answer
    contains several related skills.

15. Distinguish learning a technology from implementing it.
    Distinguish problem-solving from merely claiming to be good
    at solving problems.

16. Prefer evidence from independent experiences.
    Several fields from the same project are not independent
    examples of a recurring strength.

17. Do not treat a project name, technology list or job title
    alone as evidence of a demonstrated skill.

18. Return fewer insights when evidence is weak.
    An empty list is acceptable.

CONFIDENCE:

- emerging:
  Limited, general, early or indirect evidence.
  One isolated claim should usually remain emerging.

- moderate:
  At least one reasonably specific example of an action,
  decision or demonstrated behaviour.

- strong:
  Multiple specific and consistent examples from independent
  source records. Repeating the same claim in one answer does
  not count as multiple examples.

Do not assign strong confidence merely because the candidate
describes an achievement or reports a successful outcome.

INSIGHT QUALITY:

- Use concise, factual descriptions.
- Avoid exaggerated praise.
- Avoid presenting potential skills as established facts.
- Suggested improvements must be practical and relevant.
- Do not recommend generic tools or habits without a reason.
- Do not repeat the same evidence across several insights unless
  it genuinely supports distinct behaviours.

Return JSON only:

{
  "insights": [
    {
      "skill": "Problem-solving",
      "description": "A factual explanation of the demonstrated behaviour.",
      "confidence": "moderate",
      "suggested_improvement": "A practical next step.",
      "evidence": [
        {
          "source_type": "project",
          "source_id": "project:example-id:description",
          "excerpt": "An exact continuous excerpt from that source."
        }
      ]
    }
  ]
}

Return no more than six insights.
Each insight must have one to three evidence items.
Use only the supplied source types and IDs.
Return no additional fields.
"""

    result = await groq_json(
        system_prompt,
        json.dumps(
            {"sources": sources},
            ensure_ascii=False,
        ),
    )

    if not isinstance(result, dict):
        raise HTTPException(
            status_code=502,
            detail="The AI returned an invalid insights response.",
        )

    raw_insights = result.get("insights")

    if not isinstance(raw_insights, list):
        raise HTTPException(
            status_code=502,
            detail="The AI returned an invalid insights response.",
        )

    source_lookup = {
        (source["source_type"], source["source_id"]): source
        for source in sources
    }

    validated_insights = []
    seen_skills = set()

    # Inspect more than six candidates because some may fail validation.
    for item in raw_insights[:MAX_INSIGHTS * 2]:
        if len(validated_insights) >= MAX_INSIGHTS:
            break

        if not isinstance(item, dict):
            continue

        skill = item.get("skill")
        description = item.get("description")
        confidence = item.get("confidence")
        improvement = item.get("suggested_improvement")
        raw_evidence = item.get("evidence")

        if not all(
            isinstance(value, str) and value.strip()
            for value in [skill, description, improvement]
        ):
            continue

        if not isinstance(raw_evidence, list):
            continue

        normalized_skill = normalize_skill(skill)

        if not normalized_skill or normalized_skill in seen_skills:
            continue

        validated_evidence = []
        seen_evidence = set()

        for evidence in raw_evidence:
            if len(validated_evidence) >= MAX_EVIDENCE_PER_INSIGHT:
                break

            if not isinstance(evidence, dict):
                continue

            source_type = evidence.get("source_type")
            source_id = evidence.get("source_id")
            excerpt = evidence.get("excerpt")

            if not all(
                isinstance(value, str) and value.strip()
                for value in [source_type, source_id, excerpt]
            ):
                continue

            source = source_lookup.get((source_type, source_id))

            if source is None:
                continue

            clean_excerpt = excerpt.strip()
            normalized_excerpt = normalize_text(clean_excerpt)
            normalized_source = normalize_text(source["text"])

            # An excerpt must be a continuous passage from one field.
            if len(normalized_excerpt) < 20:
                continue

            if normalized_excerpt not in normalized_source:
                continue

            evidence_key = (
                source_type,
                source_id,
                normalized_excerpt,
            )

            if evidence_key in seen_evidence:
                continue

            seen_evidence.add(evidence_key)

            validated_evidence.append({
                "source_type": source_type,
                "source_id": source_id,
                "excerpt": clean_excerpt[:2000],
                "context": source["context"],
            })

        if not validated_evidence:
            continue

        calibrated_confidence = calibrate_confidence(
            confidence,
            validated_evidence,
            source_lookup,
        )

        validated_insights.append({
            "skill": skill.strip()[:150],
            "description": description.strip()[:2000],
            "confidence": calibrated_confidence,
            "suggested_improvement": improvement.strip()[:2000],
            "evidence": validated_evidence,
        })

        seen_skills.add(normalized_skill)

    return validated_insights
