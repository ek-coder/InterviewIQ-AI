# InterviewIQ AI

Your personalized AI-powered mock interview coach built with Agentic RAG, FastAPI, SQLite, ChromaDB, and React + Tailwind CSS.

## Day 1: Foundation & Dashboard (`feature/foundation`)

### Implemented in Day 1
- **Backend (FastAPI + SQLite + SQLAlchemy)**:
  - Environment configuration via `pydantic-settings`
  - SQLite database connection and SQLAlchemy ORM models (`Document`, `InterviewSession`, `StudyPlanTask`, `UserSetting`)
  - Demo data seeding for clearly labelled Day 1 dashboard previews
  - CORS middleware & modular API router (`/api/health`, `/api/dashboard/stats`, `/api/settings`)
- **Frontend (React + Vite + Tailwind CSS)**:
  - Responsive dark SaaS shell with accessible collapsible sidebar, keyboard-friendly navigation, and mobile drawer
  - Centralized API service layer with health status indicator
  - All 7 core pages wired via React Router:
    - **Dashboard** (KPI metrics, score progression chart via Recharts, topic mastery, recent interviews, quick start)
    - **Knowledge Base** (Document upload & management preview ready for Day 2)
    - **Create Interview** (Role, company, mode, difficulty, and document context selector ready for Day 4)
    - **Interview History** (Past sessions, scores, and transcripts preview)
    - **Analytics** (Score trends, strengths/weaknesses, topic breakdown)
    - **Study Planner** (Interactive 7-day personalized prep roadmap)
    - **Settings** (Backend connection health, model & audio preferences)

### Quick Start

#### 1. Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

#### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
