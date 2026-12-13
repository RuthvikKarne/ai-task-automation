"""Self-hosted semantic ranking and batch assignment optimizer."""

from __future__ import annotations

import os
import re
from functools import lru_cache
from typing import Annotated

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="WorkWise assignment intelligence", version="1.0.0")
TOKEN = re.compile(r"[a-z0-9+#.]+", re.I)


class Candidate(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    skills: list[str] = Field(max_length=50)
    context: str = Field(default="", max_length=1000)


class RankRequest(BaseModel):
    task: str = Field(min_length=1, max_length=2000)
    candidates: list[Candidate] = Field(max_length=200)


class RankedCandidate(BaseModel):
    id: str
    score: float


class RankResponse(BaseModel):
    model: str
    degraded: bool
    rankings: list[RankedCandidate]


class PlanTask(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    priority: int = Field(default=3, ge=1, le=5)
    estimated_hours: int = Field(ge=1, le=1000)
    eligible_candidate_ids: list[str] = Field(max_length=200)
    scores: dict[str, float] = Field(default_factory=dict)


class PlanRequest(BaseModel):
    tasks: list[PlanTask] = Field(min_length=1, max_length=200)
    candidate_weekly_hours: dict[str, int]
    candidate_committed_hours: dict[str, int] = Field(default_factory=dict)
    candidate_active_tasks: dict[str, int] = Field(default_factory=dict)
    max_tasks_per_candidate: int = Field(default=5, ge=1, le=100)
    time_limit_seconds: int = Field(default=3, ge=1, le=30)


class PlanResponse(BaseModel):
    assignments: dict[str, str]
    unassigned_task_ids: list[str]
    objective_score: float
    solver: str


@lru_cache(maxsize=1)
def _model():
    if os.getenv("MODEL_DOWNLOAD_ENABLED", "true").lower() != "true":
        raise RuntimeError("Model loading disabled")
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"))


def _lexical_score(task: str, candidate: Candidate) -> float:
    wanted = set(TOKEN.findall(task.lower()))
    available = set(TOKEN.findall(" ".join(candidate.skills + [candidate.context]).lower()))
    return len(wanted & available) / len(wanted) if wanted else 0.0


@app.get("/health")
def health():
    loaded = _model.cache_info().currsize > 0
    model_name = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
    return {"status": "ok", "model": model_name if loaded else "not-loaded", "degraded": not loaded}


@app.post("/rank", response_model=RankResponse)
def rank(request: RankRequest):
    if not request.candidates:
        return RankResponse(model="none", degraded=False, rankings=[])
    try:
        model = _model()
        texts = [request.task] + ["Skills: " + ", ".join(c.skills) + ". " + c.context for c in request.candidates]
        vectors = model.encode(texts, normalize_embeddings=True)
        rankings = [RankedCandidate(id=c.id, score=float(vectors[0] @ vectors[i + 1]))
                    for i, c in enumerate(request.candidates)]
        rankings.sort(key=lambda item: (-item.score, item.id))
        return RankResponse(model=os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"),
                            degraded=False, rankings=rankings)
    except Exception:
        rankings = [RankedCandidate(id=c.id, score=_lexical_score(request.task, c)) for c in request.candidates]
        rankings.sort(key=lambda item: (-item.score, item.id))
        return RankResponse(model="lexical-fallback", degraded=True, rankings=rankings)


@app.post("/optimize", response_model=PlanResponse)
def optimize(request: PlanRequest):
    try:
        from ortools.sat.python import cp_model

        model = cp_model.CpModel()
        decision: dict[tuple[int, str], cp_model.IntVar] = {}
        for index, task in enumerate(request.tasks):
            for candidate_id in task.eligible_candidate_ids:
                if candidate_id not in request.candidate_weekly_hours:
                    continue
                decision[index, candidate_id] = model.NewBoolVar(f"x_{index}_{candidate_id}")
            vars_for_task = [decision[index, candidate_id] for candidate_id in task.eligible_candidate_ids
                             if (index, candidate_id) in decision]
            if vars_for_task:
                model.Add(sum(vars_for_task) <= 1)
        for candidate_id in request.candidate_weekly_hours:
            assigned = [decision[i, candidate_id] for i, task in enumerate(request.tasks)
                        if (i, candidate_id) in decision]
            if assigned:
                effort = sum(request.tasks[i].estimated_hours * decision[i, candidate_id]
                             for i in range(len(request.tasks)) if (i, candidate_id) in decision)
                model.Add(effort + request.candidate_committed_hours.get(candidate_id, 0)
                          <= request.candidate_weekly_hours[candidate_id])
                model.Add(sum(assigned) + request.candidate_active_tasks.get(candidate_id, 0)
                          <= request.max_tasks_per_candidate)
        # The assignment-count reward exceeds the maximum aggregate priority/score bonus for 100 tasks.
        model.Maximize(sum((5_200_001 + task.priority * 10_000
                            + int(max(0, min(1000, round(task.scores.get(candidate_id, 0) * 1000)))))
                           * decision[i, candidate_id]
                           for i, task in enumerate(request.tasks) for candidate_id in task.eligible_candidate_ids
                           if (i, candidate_id) in decision))
        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = request.time_limit_seconds
        status = solver.Solve(model)
        if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            return PlanResponse(assignments={}, unassigned_task_ids=[t.id for t in request.tasks],
                                objective_score=0.0, solver="ortools-cp-sat")
        assignments = {task.id: candidate_id for i, task in enumerate(request.tasks)
                       for candidate_id in task.eligible_candidate_ids
                       if (i, candidate_id) in decision and solver.Value(decision[i, candidate_id])}
        preference_score = sum(task.scores.get(candidate_id, 0.0)
                               for task in request.tasks
                               if (candidate_id := assignments.get(task.id)) is not None)
        return PlanResponse(assignments=assignments,
                            unassigned_task_ids=[t.id for t in request.tasks if t.id not in assignments],
                            objective_score=float(preference_score),
                            solver="ortools-cp-sat")
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="OR-Tools is not installed") from exc
