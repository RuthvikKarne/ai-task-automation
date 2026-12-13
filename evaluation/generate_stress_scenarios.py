#!/usr/bin/env python3
"""Generate deterministic, unlabeled workload stress scenarios for policy checks."""

import json
import random
from pathlib import Path


def generate(seed: int = 20261214, employee_count: int = 60, task_count: int = 300) -> dict:
    rng = random.Random(seed)
    skill_pool = ["Java", "Spring Boot", "Python", "PostgreSQL", "React", "TypeScript",
                  "SQL", "QA Automation", "AWS", "Docker", "FastAPI", "Node.js"]
    employees = []
    for index in range(employee_count):
        skills = rng.sample(skill_pool, rng.randint(2, 6))
        overrides = []
        for working_day in range(1, 11):
            if rng.random() < 0.12:
                overrides.append({"workingDay": working_day, "hours": rng.choice([0, 2, 4, 6])})
        employees.append({
            "id": f"e{index + 1}", "username": f"employee{index + 1}", "skills": skills,
            "activeTasks": rng.randint(0, 3), "activeEffortHours": rng.randint(0, 18),
            "weeklyCapacityHours": rng.choice([20, 24, 32, 40]), "availabilityOverrides": overrides,
        })
    completed = [f"done-{number}" for number in range(1, 31)]
    tasks = []
    for index in range(task_count):
        required = rng.sample(skill_pool, rng.randint(1, 3))
        depends = []
        if rng.random() < 0.15:
            depends.append(rng.choice(completed))
        if rng.random() < 0.08:
            depends.append(f"blocked-{rng.randint(1, 10)}")
        tasks.append({
            "id": f"stress-{index + 1}", "projectId": f"project-{rng.randint(1, 8)}",
            "requiredSkills": required, "estimatedHours": rng.randint(1, 16),
            "priority": rng.randint(1, 5), "dueInWorkingDays": rng.randint(1, 15),
            "dependsOnTaskIds": depends, "preferredEmployeeIds": [],
        })
    return {
        "datasetVersion": "stress-1.0", "datasetType": "generated synthetic workload stress; no quality labels",
        "seed": seed, "maxActiveTasksPerEmployee": 5, "completedTaskIds": completed,
        "employees": employees, "tasks": tasks,
    }


if __name__ == "__main__":
    path = Path(__file__).with_name("generated_stress_scenarios.json")
    path.write_text(json.dumps(generate(), indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {path}")
