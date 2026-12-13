#!/usr/bin/env python3
"""Reproducible policy simulation for synthetic allocation scenarios (stdlib only)."""

from __future__ import annotations

import argparse
import copy
import json
import math
import random
import re
import time
from pathlib import Path


def normalize(skill: str) -> str:
    return re.sub(r"[^a-z0-9+#.]", "", skill.strip().lower())


def is_eligible(employee: dict, task: dict, max_active: int, completed_task_ids: set[str] | None = None) -> bool:
    requested = {normalize(skill) for skill in task["requiredSkills"]}
    available = {normalize(skill) for skill in employee["skills"]}
    if not requested or not requested.issubset(available):
        return False
    if employee["activeTasks"] >= max_active:
        return False
    if not set(task.get("dependsOnTaskIds", [])).issubset(completed_task_ids or set()):
        return False
    horizon = task.get("dueInWorkingDays")
    horizon = 5 if horizon is None else max(0, horizon)
    default_day = employee["weeklyCapacityHours"] / 5
    overrides = {item["workingDay"]: item["hours"] for item in employee.get("availabilityOverrides", [])}
    capacity = sum(overrides.get(day, default_day) for day in range(1, horizon + 1))
    return employee["activeEffortHours"] + task["estimatedHours"] <= capacity


def ranked_candidates(employees: list[dict], task: dict, max_active: int, completed_task_ids: set[str] | None = None) -> list[dict]:
    eligible = [employee for employee in employees if is_eligible(employee, task, max_active, completed_task_ids)]
    return sorted(eligible, key=lambda employee: (
        employee["activeEffortHours"], employee["activeTasks"], employee["username"].casefold()
    ))


def dcg(ranked_ids: list[str], preferred_ids: list[str], k: int) -> float:
    if not preferred_ids:
        return 0.0
    # Authored preference order supplies graded relevance: 3 for first, 2 for second, 1 thereafter.
    relevance = {employee_id: max(1, 4 - position) for position, employee_id in enumerate(preferred_ids)}
    return sum((2 ** relevance.get(employee_id, 0) - 1) / math.log2(position + 2)
               for position, employee_id in enumerate(ranked_ids[:k]))


def evaluate(dataset: dict, strategy: str, seed: int | None = None) -> dict:
    employees = copy.deepcopy(dataset["employees"])
    rng = random.Random(dataset["seed"] if seed is None else seed)
    assigned = []
    violations = 0
    labeled_count = 0
    top1_relevant = 0
    top_choice_matches = 0
    recall_at3_sum = 0.0
    ndcg_sum = 0.0
    completed_task_ids = set(dataset.get("completedTaskIds", []))

    for task in dataset["tasks"]:
        ranked = ranked_candidates(employees, task, dataset["maxActiveTasksPerEmployee"], completed_task_ids)
        if strategy == "random_eligible":
            rng.shuffle(ranked)
        eligible_ids = [employee["id"] for employee in ranked]
        if strategy == "random_eligible":
            selected = ranked[0] if ranked else None
        else:
            selected = ranked[0] if ranked else None

        preferred = task["preferredEmployeeIds"]
        if preferred:
            labeled_count += 1
            preferred_set = set(preferred)
            top1_relevant += int(bool(eligible_ids[:1] and eligible_ids[0] in preferred_set))
            top_choice_matches += int(selected is not None and selected["id"] == preferred[0])
            recall_at3_sum += len(set(eligible_ids[:3]) & preferred_set) / len(preferred_set)
            ideal_ids = preferred[:3]
            ideal = dcg(ideal_ids, preferred, 3)
            ndcg_sum += dcg(eligible_ids, preferred, 3) / ideal if ideal else 0.0

        if selected is None:
            assigned.append(None)
            continue
        if not is_eligible(selected, task, dataset["maxActiveTasksPerEmployee"], completed_task_ids):
            violations += 1
        selected["activeTasks"] += 1
        selected["activeEffortHours"] += task["estimatedHours"]
        assigned.append(selected["id"])

    final_hours = [employee["activeEffortHours"] for employee in employees]
    average = sum(final_hours) / len(final_hours) if final_hours else 0.0
    workload_stddev = math.sqrt(sum((value - average) ** 2 for value in final_hours) / len(final_hours)) if final_hours else 0.0
    total = len(dataset["tasks"])
    return {
        "method": strategy,
        "scenarioCount": total,
        "labeledScenarioCount": labeled_count,
        "precisionAt1AgainstAuthoredPreferences": round(top1_relevant / labeled_count, 4) if labeled_count else None,
        "topChoiceAgreementAt1": round(top_choice_matches / labeled_count, 4) if labeled_count else None,
        "recallAt3AgainstAuthoredPreferences": round(recall_at3_sum / labeled_count, 4) if labeled_count else None,
        "ndcgAt3AgainstAuthoredPreferences": round(ndcg_sum / labeled_count, 4) if labeled_count else None,
        "hardConstraintViolationRate": round(violations / total, 4) if total else 0.0,
        "assignmentFeasibilityRate": round(sum(item is not None for item in assigned) / total, 4) if total else 0.0,
        "unassignedTaskRate": round(sum(item is None for item in assigned) / total, 4) if total else 0.0,
        "finalWorkloadStdDevHoursIncludingInitialLoad": round(workload_stddev, 4),
        "assignments": dict(zip((task["id"] for task in dataset["tasks"]), assigned)),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=Path(__file__).with_name("synthetic_scenarios.json"))
    parser.add_argument("--output", type=Path)
    parser.add_argument("--repetitions", type=int, default=100)
    args = parser.parse_args()
    if args.repetitions < 1 or args.repetitions > 10000:
        parser.error("--repetitions must be between 1 and 10000")
    dataset = json.loads(args.data.read_text(encoding="utf-8"))
    stress_path = Path(__file__).with_name("generated_stress_scenarios.json")
    stress = json.loads(stress_path.read_text(encoding="utf-8")) if stress_path.exists() else None
    stress_result = None
    stress_elapsed_ms = None
    if stress:
        start = time.perf_counter()
        stress_result = evaluate(stress, "deterministic_rule")
        stress_elapsed_ms = round((time.perf_counter() - start) * 1000, 3)
        stress_result.pop("assignments", None)
    random_trials = [evaluate(dataset, "random_eligible", dataset["seed"] + offset)
                     for offset in range(args.repetitions)]
    metrics = ["precisionAt1AgainstAuthoredPreferences", "topChoiceAgreementAt1",
               "recallAt3AgainstAuthoredPreferences", "ndcgAt3AgainstAuthoredPreferences",
               "assignmentFeasibilityRate", "finalWorkloadStdDevHoursIncludingInitialLoad"]
    random_summary = {}
    for metric in metrics:
        values = sorted(result[metric] for result in random_trials if result[metric] is not None)
        if not values:
            random_summary[metric] = None
            continue
        random_summary[metric] = {
            "mean": round(sum(values) / len(values), 4),
            "empirical95PercentInterval": [values[int((len(values) - 1) * 0.025)],
                                            values[int((len(values) - 1) * 0.975)]],
            "repetitions": len(values),
        }
    report = {
        "evaluationType": "synthetic policy simulation; not a Java API or production benchmark",
        "datasetVersion": dataset["datasetVersion"],
        "seed": dataset["seed"],
        "randomBaselineRepeatedSeedSummary": random_summary,
        "syntheticStressScenario": {
            "datasetVersion": stress["datasetVersion"],
            "seed": stress["seed"],
            "employeeCount": len(stress["employees"]),
            "taskCount": len(stress["tasks"]),
            "evaluationRuntimeMs": stress_elapsed_ms,
            "result": stress_result,
            "notLabeledForCandidateQuality": True,
        } if stress else None,
        "methods": [evaluate(dataset, "random_eligible"), evaluate(dataset, "deterministic_rule")],
        "limitations": [
            "All employee and task data are authored synthetic examples.",
            "Preference labels are illustrative author judgments, not expert or observed manager feedback.",
            "The script mirrors the current policy in Python and does not invoke or verify the Java implementation.",
            "No embeddings, LLM ranking, optimizer, latency, inference cost, or real business outcome is evaluated."
        ]
    }
    rendered = json.dumps(report, indent=2) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered, encoding="utf-8")
    print(rendered, end="")


if __name__ == "__main__":
    main()
