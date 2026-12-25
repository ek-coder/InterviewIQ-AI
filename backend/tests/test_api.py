import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_health_endpoint(client: TestClient):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["database_connected"] is True
    assert data["app_name"] == "InterviewIQ AI"


def test_dashboard_stats_endpoint(client: TestClient):
    response = client.get("/api/dashboard/stats")
    assert response.status_code == 200
    data = response.json()
    assert data["is_demo_data"] is True
    assert data["kpis"]["total_interviews"] >= 5
    assert data["kpis"]["documents_indexed"] >= 5
    assert len(data["score_progression"]) >= 5
    assert len(data["recent_interviews"]) >= 1


def test_documents_and_interviews_endpoints(client: TestClient):
    docs_res = client.get("/api/documents")
    assert docs_res.status_code == 200
    assert len(docs_res.json()) >= 5

    interviews_res = client.get("/api/interviews")
    assert interviews_res.status_code == 200
    assert len(interviews_res.json()) >= 5


def test_study_plan_toggle_and_settings(client: TestClient):
    plan_res = client.get("/api/study-plan")
    assert plan_res.status_code == 200
    tasks = plan_res.json()
    assert len(tasks) == 7

    first_task = tasks[0]
    toggled = not first_task["completed"]
    patch_res = client.patch(f"/api/study-plan/{first_task['id']}", json={"completed": toggled})
    assert patch_res.status_code == 200
    assert patch_res.json()["completed"] is toggled

    # Restore original value
    client.patch(f"/api/study-plan/{first_task['id']}", json={"completed": first_task["completed"]})

    settings_res = client.get("/api/settings")
    assert settings_res.status_code == 200
    assert "llm_provider" in settings_res.json()["settings"]
