from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models.models import Document, InterviewSession, StudyPlanTask, UserSetting

DEMO_DOCUMENT_TEXTS = {
    "Resume_AI_Developer_2026.pdf": (
        "Alex Chen — AI & Full-Stack Developer\n"
        "Skills: Python, FastAPI, React, Tailwind CSS, LangChain, ChromaDB, scikit-learn, PostgreSQL, Docker.\n\n"
        "Projects:\n"
        "1. AutismAI: Built an early-screening tabular ML pipeline comparing Random Forest, XGBoost, and SVM. "
        "Achieved 0.91 ROC-AUC using stratified 5-fold cross-validation and GridSearchCV hyperparameter tuning.\n"
        "2. R-Mail: Smart email triage assistant using semantic search embeddings, FastAPI background workers, and React."
    ),
    "TechNova_AI_Developer_JD.pdf": (
        "Role: AI Developer — TechNova Labs\n"
        "Responsibilities:\n"
        "- Design and ship Retrieval-Augmented Generation (RAG) workflows with citation grounding.\n"
        "- Build FastAPI microservices and clean React interfaces.\n"
        "- Evaluate ML models with precision, recall, F1, and latency benchmarks."
    ),
    "AutismAI_Project_Architecture.docx": (
        "AutismAI Screening Architecture\n"
        "Dataset preprocessing: Missing value imputation, one-hot encoding for categorical behavioral markers.\n"
        "Model selection rationale: Chose Random Forest over RBF-kernel SVM for non-linear feature interactions, "
        "interpretability via feature importances, and lower sensitivity to feature scaling."
    ),
    "R_Mail_System_Design.md": (
        "R-Mail Smart Email Client Architecture\n"
        "Uses FastAPI REST endpoints, asynchronous IMAP sync, SQLite metadata cache, and vector embeddings for "
        "priority inbox clustering and fast semantic thread lookup."
    ),
    "DBMS_SQL_Interview_Notes.txt": (
        "SQL & DBMS Revision Notes\n"
        "- INNER JOIN returns matching rows from both tables; LEFT JOIN preserves all left-table rows.\n"
        "- Composite B-Tree indexes follow leftmost prefix matching.\n"
        "- Window functions (ROW_NUMBER, RANK, DENSE_RANK) compute aggregates without collapsing rows."
    ),
}


def seed_demo_data(db: Session) -> None:
    """Seed clearly labelled demo data for foundation & Day 2 preview when database is empty."""
    has_sessions = db.query(InterviewSession).first() is not None
    existing_docs = db.query(Document).all()
    has_tasks = db.query(StudyPlanTask).first() is not None
    has_settings = db.query(UserSetting).first() is not None

    now = datetime.now(timezone.utc)

    if not existing_docs:
        demo_specs = [
            (
                "Software & AI Developer Resume (2026)",
                "Resume_AI_Developer_2026.pdf",
                "Resume",
                "PDF",
                284600,
                18,
                5,
            ),
            (
                "AI Developer Role — TechNova Labs",
                "TechNova_AI_Developer_JD.pdf",
                "Job Description",
                "PDF",
                142300,
                11,
                4,
            ),
            (
                "AutismAI — ML Screening Pipeline Docs",
                "AutismAI_Project_Architecture.docx",
                "Project",
                "DOCX",
                518900,
                26,
                3,
            ),
            (
                "R-Mail — Smart Email Client Architecture",
                "R_Mail_System_Design.md",
                "Project",
                "TXT",
                94200,
                14,
                2,
            ),
            (
                "SQL Joins, Indexing & DBMS Revision Notes",
                "DBMS_SQL_Interview_Notes.txt",
                "Technical Notes",
                "TXT",
                68400,
                16,
                1,
            ),
        ]
        demo_docs = []
        for title, filename, category, file_type, size_bytes, chunks, days_ago in demo_specs:
            text = DEMO_DOCUMENT_TEXTS.get(filename, "")
            demo_docs.append(
                Document(
                    title=title,
                    filename=filename,
                    stored_filename="",
                    category=category,
                    file_type=file_type,
                    file_size_bytes=size_bytes,
                    status="indexed",
                    chunk_count=chunks,
                    word_count=len(text.split()),
                    char_count=len(text),
                    extracted_text=text,
                    error_message="",
                    is_demo=True,
                    created_at=now - timedelta(days=days_ago),
                )
            )
        db.add_all(demo_docs)
    else:
        # Backfill Day 2 text fields on existing Day 1 demo rows if needed
        for doc in existing_docs:
            if doc.is_demo and not doc.extracted_text and doc.filename in DEMO_DOCUMENT_TEXTS:
                sample_text = DEMO_DOCUMENT_TEXTS[doc.filename]
                doc.extracted_text = sample_text
                doc.word_count = len(sample_text.split())
                doc.char_count = len(sample_text)

    if not has_sessions:
        demo_sessions = [
            InterviewSession(
                title="Python & DBMS Screening Round",
                company="FinStack Systems",
                role="Backend Engineer Intern",
                interview_type="Technical Interview",
                difficulty="Beginner",
                mode="Text",
                status="completed",
                question_count=6,
                duration_minutes=18,
                overall_score=68.0,
                technical_accuracy=66.0,
                communication=74.0,
                completeness=65.0,
                problem_solving=70.0,
                relevance=67.0,
                weak_topics="SQL Joins,Query Optimization",
                strong_topics="Python Data Structures,REST Basics",
                summary="Good grasp of Python core syntax; needs sharper explanations on LEFT vs INNER JOIN cardinality and B-tree indexes.",
                is_demo=True,
                created_at=now - timedelta(days=6),
                completed_at=now - timedelta(days=6, minutes=-18),
            ),
            InterviewSession(
                title="Resume Deep-Dive & Core CS",
                company="CloudPulse AI",
                role="Junior ML Engineer",
                interview_type="Resume-Based Interview",
                difficulty="Intermediate",
                mode="Text",
                status="completed",
                question_count=7,
                duration_minutes=22,
                overall_score=74.0,
                technical_accuracy=75.0,
                communication=76.0,
                completeness=71.0,
                problem_solving=74.0,
                relevance=75.0,
                weak_topics="Cross-Validation,Feature Scaling",
                strong_topics="FastAPI,Git Workflow",
                summary="Clearly explained API endpoints and project motivation; follow-up on stratified K-fold validation was slightly incomplete.",
                is_demo=True,
                created_at=now - timedelta(days=4),
                completed_at=now - timedelta(days=4, minutes=-22),
            ),
            InterviewSession(
                title="AutismAI Project Defense",
                company="TechNova Labs",
                role="AI Developer",
                interview_type="Project Defense",
                difficulty="Intermediate",
                mode="Text",
                status="completed",
                question_count=6,
                duration_minutes=24,
                overall_score=79.0,
                technical_accuracy=82.0,
                communication=77.0,
                completeness=76.0,
                problem_solving=81.0,
                relevance=80.0,
                weak_topics="Hyperparameter Tuning,ROC-AUC Tradeoffs",
                strong_topics="Random Forest vs SVM,Model Pipeline",
                summary="Strong justification for choosing Random Forest over SVM on tabular screening data; expand on GridSearchCV ranges.",
                is_demo=True,
                created_at=now - timedelta(days=3),
                completed_at=now - timedelta(days=3, minutes=-24),
            ),
            InterviewSession(
                title="Behavioral & Leadership Alignment",
                company="Vertex Digital",
                role="Software Engineer",
                interview_type="HR Interview",
                difficulty="Intermediate",
                mode="Voice",
                status="completed",
                question_count=5,
                duration_minutes=16,
                overall_score=82.0,
                technical_accuracy=79.0,
                communication=87.0,
                completeness=80.0,
                problem_solving=82.0,
                relevance=83.0,
                weak_topics="Concise STAR Metrics",
                strong_topics="Conflict Resolution,Team Ownership",
                summary="Confident delivery and clear STAR storytelling; quantify latency or accuracy improvements upfront.",
                is_demo=True,
                created_at=now - timedelta(days=2),
                completed_at=now - timedelta(days=2, minutes=-16),
            ),
            InterviewSession(
                title="RAG & LLM Systems Full Mock",
                company="TechNova Labs",
                role="AI Developer",
                interview_type="AI/ML Interview",
                difficulty="Advanced",
                mode="Text",
                status="completed",
                question_count=8,
                duration_minutes=29,
                overall_score=86.0,
                technical_accuracy=88.0,
                communication=84.0,
                completeness=83.0,
                problem_solving=89.0,
                relevance=86.0,
                weak_topics="Hybrid Reranking",
                strong_topics="Vector Embeddings,ChromaDB,Prompt Grounding",
                summary="Excellent explanation of chunk overlap, cosine similarity, and hallucination mitigation using cited retrieval.",
                is_demo=True,
                created_at=now - timedelta(days=1),
                completed_at=now - timedelta(days=1, minutes=-29),
            ),
        ]
        db.add_all(demo_sessions)

    if not has_tasks:
        demo_tasks = [
            StudyPlanTask(
                day_number=1,
                topic="Python Fundamentals & Complexity",
                focus_area="Core Programming",
                description="Review generators, decorators, GIL concurrency nuances, and Big-O tradeoffs for hash maps.",
                priority="Medium",
                estimated_minutes=40,
                completed=True,
                is_demo=True,
            ),
            StudyPlanTask(
                day_number=2,
                topic="OOP Design & SOLID Principles",
                focus_area="Software Design",
                description="Practice composition vs inheritance and clean interface design for modular services.",
                priority="Medium",
                estimated_minutes=45,
                completed=True,
                is_demo=True,
            ),
            StudyPlanTask(
                day_number=3,
                topic="SQL Joins, Window Functions & Indexing",
                focus_area="DBMS & SQL",
                description="Target identified weakness from FinStack screening: drill INNER/LEFT/SELF joins and composite indexes.",
                priority="High",
                estimated_minutes=60,
                completed=False,
                is_demo=True,
            ),
            StudyPlanTask(
                day_number=4,
                topic="RAG Chunking, Embeddings & Reranking",
                focus_area="GenAI & LLMs",
                description="Compare dense vs BM25 hybrid search and cross-encoder reranking latency tradeoffs.",
                priority="High",
                estimated_minutes=50,
                completed=False,
                is_demo=True,
            ),
            StudyPlanTask(
                day_number=5,
                topic="AutismAI & R-Mail Project Defense",
                focus_area="Project Architecture",
                description="Prepare crisp 2-minute architecture pitches, hyperparameter choices, and failure-mode mitigations.",
                priority="High",
                estimated_minutes=55,
                completed=False,
                is_demo=True,
            ),
            StudyPlanTask(
                day_number=6,
                topic="STAR Behavioral Stories with Metrics",
                focus_area="HR & Communication",
                description="Refine 4 behavioral stories highlighting measurable impact, tradeoffs, and collaboration.",
                priority="Medium",
                estimated_minutes=35,
                completed=False,
                is_demo=True,
            ),
            StudyPlanTask(
                day_number=7,
                topic="Full AI Developer Mock Interview",
                focus_area="Capstone Simulation",
                description="Complete a 30-minute adaptive mock interview combining TechNova JD, Resume, and AutismAI docs.",
                priority="High",
                estimated_minutes=45,
                completed=False,
                is_demo=True,
            ),
        ]
        db.add_all(demo_tasks)

    if not has_settings:
        default_settings = [
            UserSetting(key="candidate_name", value="Alex Chen"),
            UserSetting(key="target_role", value="AI Developer"),
            UserSetting(key="llm_provider", value="gemini"),
            UserSetting(key="gemini_model", value="gemini-2.5-flash"),
            UserSetting(key="ollama_model", value="llama3.1:8b"),
            UserSetting(key="default_difficulty", value="Intermediate"),
            UserSetting(key="voice_mode_enabled", value="true"),
            UserSetting(key="stt_engine", value="faster-whisper"),
            UserSetting(key="tts_engine", value="piper"),
        ]
        db.add_all(default_settings)

    db.commit()
