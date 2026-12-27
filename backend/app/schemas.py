
from typing import List, Optional
from pydantic import BaseModel, Field


# ==========================================
# RESUME ANALYSIS SCHEMAS
# ==========================================

class SkillMatch(BaseModel):
    name: str
    status: str = Field(
        description="matched, partial, or missing"
    )
    importance: str = Field(
        description="high, medium, or low"
    )


class Suggestion(BaseModel):
    area: str
    issue: str
    recommendation: str


class AnalysisResult(BaseModel):
    candidate_name: str = "Not identified"
    contact_email: str = "Not identified"

    professional_summary: str = ""

    detected_skills: List[str] = Field(default_factory=list)
    education: List[str] = Field(default_factory=list)
    experience_summary: List[str] = Field(default_factory=list)

    strengths: List[str] = Field(default_factory=list)
    improvements: List[str] = Field(default_factory=list)

    job_match_score: int = Field(default=0, ge=0, le=100)
    score_explanation: str = ""

    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    skill_matches: List[SkillMatch] = Field(default_factory=list)

    suggestions: List[Suggestion] = Field(default_factory=list)

    keyword_coverage: int = Field(default=0, ge=0, le=100)
    formatting_feedback: List[str] = Field(default_factory=list)

    disclaimer: str = (
        "This is an AI-generated resume evaluation, "
        "not a hiring decision."
    )


# ==========================================
# AI RESUME IMPROVEMENT
# ==========================================

class ResumeImprovementRequest(BaseModel):
    resume_text: str = Field(min_length=50)
    target_role: str = ""
    job_description: str = ""


class ResumeImprovementResult(BaseModel):
    improved_summary: str
    improved_experience: List[str] = Field(default_factory=list)
    improved_skills: List[str] = Field(default_factory=list)
    keyword_recommendations: List[str] = Field(default_factory=list)
    improvement_notes: List[str] = Field(default_factory=list)


# ==========================================
# INTERVIEW PREPARATION
# ==========================================

class InterviewRequest(BaseModel):
    target_role: str = Field(min_length=2)
    resume_text: str = Field(min_length=50)
    job_description: str = ""


class InterviewQuestion(BaseModel):
    question: str
    category: str
    difficulty: str
    sample_answer: str


class InterviewResult(BaseModel):
    target_role: str
    questions: List[InterviewQuestion] = Field(default_factory=list)


# ==========================================
# ANALYSIS COMPARISON
# ==========================================

class AnalysisComparison(BaseModel):
    first_analysis_id: int
    second_analysis_id: int
