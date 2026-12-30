from pydantic import BaseModel, ConfigDict, Field


class EducationEntry(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(max_length=100)
    institution: str = Field(default="", max_length=200)
    qualification: str = Field(default="", max_length=150)
    field: str = Field(default="", max_length=150)
    location: str = Field(default="", max_length=150)
    startDate: str = Field(default="", max_length=50)
    endDate: str = Field(default="", max_length=50)
    current: bool = False
    details: str = Field(default="", max_length=3000)


class ProjectEntry(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(max_length=100)
    name: str = Field(default="", max_length=200)
    role: str = Field(default="", max_length=150)
    description: str = Field(default="", max_length=4000)
    technologies: str = Field(default="", max_length=500)
    outcome: str = Field(default="", max_length=2000)
    link: str = Field(default="", max_length=500)


class ExperienceEntry(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(max_length=100)
    organization: str = Field(default="", max_length=200)
    role: str = Field(default="", max_length=150)
    location: str = Field(default="", max_length=150)
    startDate: str = Field(default="", max_length=50)
    endDate: str = Field(default="", max_length=50)
    current: bool = False
    description: str = Field(default="", max_length=4000)


class ProfileData(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    fullName: str = Field(default="", max_length=150)
    email: str = Field(default="", max_length=254)
    phone: str = Field(default="", max_length=40)
    location: str = Field(default="", max_length=150)
    headline: str = Field(default="", max_length=200)
    summary: str = Field(default="", max_length=3000)
    linkedin: str = Field(default="", max_length=500)
    github: str = Field(default="", max_length=500)
    portfolio: str = Field(default="", max_length=500)

    education: list[EducationEntry] = Field(default_factory=list)
    projects: list[ProjectEntry] = Field(default_factory=list)
    experience: list[ExperienceEntry] = Field(default_factory=list)

    skills: str = Field(default="", max_length=3000)
    achievements: str = Field(default="", max_length=3000)