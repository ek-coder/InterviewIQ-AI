from typing import Dict, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.models import Document, InterviewSession, StudyPlanTask, UserSetting
from app.schemas.dashboard import (
    AnalyticsResponse,
    DashboardKpis,
    DashboardStatsResponse,
    DocumentItem,
    InterviewSessionItem,
    ScorePoint,
    SettingsPayload,
    StudyPlanTaskItem,
    StudyPlanTaskUpdate,
    TopicMasteryItem,
)

router = APIRouter(tags=["Dashboard & Foundation"])


def _split_topics(raw: str) -> List[str]:
    return [item.strip() for item in raw.split(",") if item.strip()]


def _serialize_session(session: InterviewSession) -> InterviewSessionItem:
    return InterviewSessionItem(
        id=session.id,
        title=session.title,
        company=session.company,
        role=session.role,
        interview_type=session.interview_type,
        difficulty=session.difficulty,
        mode=session.mode,
        status=session.status,
        question_count=session.question_count,
        duration_minutes=session.duration_minutes,
        overall_score=session.overall_score,
        technical_accuracy=session.technical_accuracy,
        communication=session.communication,
        completeness=session.completeness,
        problem_solving=session.problem_solving,
        relevance=session.relevance,
        weak_topics=_split_topics(session.weak_topics),
        strong_topics=_split_topics(session.strong_topics),
        summary=session.summary,
        is_demo=session.is_demo,
        created_at=session.created_at,
    )


def _compute_topic_mastery(sessions: List[InterviewSession]) -> List[TopicMasteryItem]:
    if not sessions:
        return []

    by_type: Dict[str, List[float]] = {}
    for item in sessions:
        by_type.setdefault(item.interview_type, []).append(item.overall_score)

    mastery_items: List[TopicMasteryItem] = []
    for topic, scores in by_type.items():
        avg = round(sum(scores) / len(scores), 1)
        status = "Strong" if avg >= 82 else ("Improving" if avg >= 72 else "Needs Focus")
        mastery_items.append(
            TopicMasteryItem(
                topic=topic.replace(" Interview", ""),
                score=avg,
                sessions_count=len(scores),
                status=status,
            )
        )
    mastery_items.sort(key=lambda x: x.score, reverse=True)
    return mastery_items


def _compute_rubric_averages(sessions: List[InterviewSession]) -> Dict[str, float]:
    if not sessions:
        return {
            "technical_accuracy": 0.0,
            "communication": 0.0,
            "completeness": 0.0,
            "problem_solving": 0.0,
            "relevance": 0.0,
        }
    count = len(sessions)
    return {
        "technical_accuracy": round(sum(s.technical_accuracy for s in sessions) / count, 1),
        "communication": round(sum(s.communication for s in sessions) / count, 1),
        "completeness": round(sum(s.completeness for s in sessions) / count, 1),
        "problem_solving": round(sum(s.problem_solving for s in sessions) / count, 1),
        "relevance": round(sum(s.relevance for s in sessions) / count, 1),
    }


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)) -> DashboardStatsResponse:
    sessions_asc = db.query(InterviewSession).order_by(InterviewSession.created_at.asc()).all()
    sessions_desc = list(reversed(sessions_asc))
    documents = db.query(Document).order_by(Document.created_at.desc()).all()
    study_tasks = db.query(StudyPlanTask).order_by(StudyPlanTask.day_number.asc()).all()

    total_interviews = len(sessions_asc)
    avg_score = round(sum(s.overall_score for s in sessions_asc) / total_interviews, 1) if total_interviews else 0.0
    score_improvement = (
        round(sessions_asc[-1].overall_score - sessions_asc[0].overall_score, 1)
        if total_interviews >= 2
        else 0.0
    )

    completed_tasks = sum(1 for t in study_tasks if t.completed)
    study_completion = round((completed_tasks / len(study_tasks)) * 100, 1) if study_tasks else 0.0

    topic_mastery = _compute_topic_mastery(sessions_asc)
    weakest_subject = topic_mastery[-1].topic if topic_mastery else "N/A"

    score_progression = [
        ScorePoint(
            label=f"Session {idx + 1}",
            score=s.overall_score,
            interview_type=s.interview_type,
            company=s.company,
        )
        for idx, s in enumerate(sessions_asc)
    ]

    is_demo = any(s.is_demo for s in sessions_asc) or any(d.is_demo for d in documents)

    return DashboardStatsResponse(
        is_demo_data=is_demo,
        kpis=DashboardKpis(
            total_interviews=total_interviews,
            average_score=avg_score,
            score_improvement=score_improvement,
            documents_indexed=len(documents),
            study_completion_rate=study_completion,
            weakest_subject=weakest_subject,
        ),
        score_progression=score_progression,
        topic_mastery=topic_mastery,
        recent_interviews=[_serialize_session(s) for s in sessions_desc[:4]],
        recent_documents=[DocumentItem.model_validate(d) for d in documents[:5]],
        study_plan_preview=[StudyPlanTaskItem.model_validate(t) for t in study_tasks[:4]],
        rubric_averages=_compute_rubric_averages(sessions_asc),
    )


@router.get("/documents", response_model=List[DocumentItem])
def list_documents(
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> List[DocumentItem]:
    query = db.query(Document)
    if category and category != "All":
        query = query.filter(Document.category == category)
    docs = query.order_by(Document.created_at.desc()).all()
    return [DocumentItem.model_validate(d) for d in docs]


@router.get("/interviews", response_model=List[InterviewSessionItem])
def list_interviews(
    interview_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> List[InterviewSessionItem]:
    query = db.query(InterviewSession)
    if interview_type and interview_type != "All":
        query = query.filter(InterviewSession.interview_type == interview_type)
    sessions = query.order_by(InterviewSession.created_at.desc()).all()
    return [_serialize_session(s) for s in sessions]


@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(db: Session = Depends(get_db)) -> AnalyticsResponse:
    sessions_asc = db.query(InterviewSession).order_by(InterviewSession.created_at.asc()).all()
    total = len(sessions_asc)
    avg_score = round(sum(s.overall_score for s in sessions_asc) / total, 1) if total else 0.0
    best_score = max((s.overall_score for s in sessions_asc), default=0.0)
    improvement = (
        round(sessions_asc[-1].overall_score - sessions_asc[0].overall_score, 1)
        if total >= 2
        else 0.0
    )

    weak_set: List[str] = []
    strong_set: List[str] = []
    for s in sessions_asc:
        for topic in _split_topics(s.weak_topics):
            if topic not in weak_set:
                weak_set.append(topic)
        for topic in _split_topics(s.strong_topics):
            if topic not in strong_set:
                strong_set.append(topic)

    return AnalyticsResponse(
        is_demo_data=any(s.is_demo for s in sessions_asc),
        total_interviews=total,
        average_score=avg_score,
        best_score=best_score,
        score_improvement=improvement,
        score_progression=[
            ScorePoint(
                label=f"Session {idx + 1}",
                score=s.overall_score,
                interview_type=s.interview_type,
                company=s.company,
            )
            for idx, s in enumerate(sessions_asc)
        ],
        topic_mastery=_compute_topic_mastery(sessions_asc),
        rubric_averages=_compute_rubric_averages(sessions_asc),
        weak_topics=weak_set[:6],
        strong_topics=strong_set[:6],
    )


@router.get("/study-plan", response_model=List[StudyPlanTaskItem])
def get_study_plan(db: Session = Depends(get_db)) -> List[StudyPlanTaskItem]:
    tasks = db.query(StudyPlanTask).order_by(StudyPlanTask.day_number.asc()).all()
    return [StudyPlanTaskItem.model_validate(t) for t in tasks]


@router.patch("/study-plan/{task_id}", response_model=StudyPlanTaskItem)
def toggle_study_task(
    task_id: int,
    payload: StudyPlanTaskUpdate,
    db: Session = Depends(get_db),
) -> StudyPlanTaskItem:
    task = db.query(StudyPlanTask).filter(StudyPlanTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Study task not found")
    task.completed = payload.completed
    db.commit()
    db.refresh(task)
    return StudyPlanTaskItem.model_validate(task)


@router.get("/settings", response_model=SettingsPayload)
def get_settings(db: Session = Depends(get_db)) -> SettingsPayload:
    rows = db.query(UserSetting).all()
    return SettingsPayload(settings={row.key: row.value for row in rows})


@router.put("/settings", response_model=SettingsPayload)
def update_settings(payload: SettingsPayload, db: Session = Depends(get_db)) -> SettingsPayload:
    for key, value in payload.settings.items():
        existing = db.query(UserSetting).filter(UserSetting.key == key).first()
        if existing:
            existing.value = str(value)
        else:
            db.add(UserSetting(key=key, value=str(value)))
    db.commit()
    rows = db.query(UserSetting).all()
    return SettingsPayload(settings={row.key: row.value for row in rows})
