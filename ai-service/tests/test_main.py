from fastapi.testclient import TestClient
import numpy as np

from app.main import app


client = TestClient(app)


def test_rank_uses_lexical_fallback_when_model_unavailable(monkeypatch):
    import app.main as service

    monkeypatch.setattr(service, "_model", lambda: (_ for _ in ()).throw(RuntimeError("offline")))
    result = client.post("/rank", json={"task": "Java Spring service", "candidates": [
        {"id": "a", "skills": ["Java", "Spring"]}, {"id": "b", "skills": ["Design"]}
    ]})
    assert result.status_code == 200
    assert result.json()["degraded"] is True
    assert result.json()["rankings"][0]["id"] == "a"


def test_rank_uses_embedding_cosine_scores_when_model_is_available(monkeypatch):
    import app.main as service

    class FakeModel:
        def encode(self, texts, normalize_embeddings):
            assert normalize_embeddings is True
            return np.array([[1.0, 0.0], [0.9, 0.1], [0.0, 1.0]])

    monkeypatch.setattr(service, "_model", lambda: FakeModel())
    result = client.post("/rank", json={"task": "Need a backend engineer", "candidates": [
        {"id": "a", "skills": ["Spring"]}, {"id": "b", "skills": ["Design"]}
    ]})
    assert result.status_code == 200
    assert result.json()["degraded"] is False
    assert result.json()["rankings"][0]["id"] == "a"


def test_optimizer_enforces_capacity_and_assigns_best_scored_candidate():
    result = client.post("/optimize", json={
        "tasks": [
            {"id": "t1", "estimated_hours": 4, "eligible_candidate_ids": ["a", "b"], "scores": {"a": 0.9, "b": 0.5}},
            {"id": "t2", "estimated_hours": 4, "eligible_candidate_ids": ["a"], "scores": {"a": 0.8}},
        ],
        "candidate_weekly_hours": {"a": 4, "b": 8}, "candidate_active_tasks": {"a": 1},
        "max_tasks_per_candidate": 2
    })
    assert result.status_code == 200
    assignments = result.json()["assignments"]
    assert assignments["t1"] == "b"
    assert assignments["t2"] == "a"


def test_optimizer_uses_priority_when_capacity_cannot_cover_every_task():
    result = client.post("/optimize", json={
        "tasks": [
            {"id": "low", "priority": 1, "estimated_hours": 4, "eligible_candidate_ids": ["a"], "scores": {"a": 1.0}},
            {"id": "high", "priority": 5, "estimated_hours": 4, "eligible_candidate_ids": ["a"], "scores": {"a": 0.0}},
        ],
        "candidate_weekly_hours": {"a": 4}, "max_tasks_per_candidate": 5
    })
    assert result.status_code == 200
    assert result.json()["assignments"] == {"high": "a"}
    assert result.json()["unassigned_task_ids"] == ["low"]
