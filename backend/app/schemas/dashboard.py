from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str
    database_connected: bool
    timestamp: datetime


class ScorePoint(BaseModel):
    label: str
    score: float
    interview_type: str
    company: str


class TopicMasteryItem(BaseModel):
    topic: str
    score: float
    sessions_count: int
    status: str


class DocumentItem(BaseModel):
    id: int
    title: str
    filename: str
    category: str
    file_type: str
    file_size_bytes: int
    status: str
    chunk_count: int
    word_count: int = 0
    char_count: int = 0
    error_message: str = ""
    is_demo: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentDetailItem(DocumentItem):
    extracted_text: str = ""


class DocumentUpdateRequest(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None


class DeleteDocumentResponse(BaseModel):
    deleted: bool
    id: int


class InterviewSessionItem(BaseModel):
    id: int
    title: str
    company: str
    role: str
    interview_type: str
    difficulty: str
    mode: str
    status: str
    question_count: int
    duration_minutes: int
    overall_score: float
    technical_accuracy: float
    communication: float
    completeness: float
    problem_solving: float
    relevance: float
    weak_topics: List[str]
    strong_topics: List[str]
    summary: str
    is_demo: bool
    created_at: datetime


class StudyPlanTaskItem(BaseModel):
    id: int
    day_number: int
    topic: str
    focus_area: str
    description: str
    priority: str
    estimated_minutes: int
    completed: bool
    is_demo: bool

    model_config = {"from_attributes": True}


class StudyPlanTaskUpdate(BaseModel):
    completed: bool


class DashboardKpis(BaseModel):
    total_interviews: int
    average_score: float
    score_improvement: float
    documents_indexed: int
    study_completion_rate: float
    weakest_subject: str


class DashboardStatsResponse(BaseModel):
    is_demo_data: bool
    kpis: DashboardKpis
    score_progression: List[ScorePoint]
    topic_mastery: List[TopicMasteryItem]
    recent_interviews: List[InterviewSessionItem]
    recent_documents: List[DocumentItem]
    study_plan_preview: List[StudyPlanTaskItem]
    rubric_averages: Dict[str, float]


class AnalyticsResponse(BaseModel):
    is_demo_data: bool
    total_interviews: int
    average_score: float
    best_score: float
    score_improvement: float
    score_progression: List[ScorePoint]
    topic_mastery: List[TopicMasteryItem]
    rubric_averages: Dict[str, float]
    weak_topics: List[str]
    strong_topics: List[str]


class SettingsPayload(BaseModel):
    settings: Dict[str, str]
