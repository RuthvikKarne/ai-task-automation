import json
import unittest
from pathlib import Path

from run_baselines import evaluate, is_eligible
from generate_stress_scenarios import generate


class BaselineEvaluationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        dataset_path = Path(__file__).with_name("synthetic_scenarios.json")
        cls.dataset = json.loads(dataset_path.read_text(encoding="utf-8"))

    def test_hard_skill_and_capacity_constraints_exclude_candidates(self):
        task = {"requiredSkills": ["Java", "Spring Boot"], "estimatedHours": 8, "dueInWorkingDays": 2}
        employees = {employee["id"]: employee for employee in self.dataset["employees"]}

        self.assertFalse(is_eligible(employees["u2"], task, self.dataset["maxActiveTasksPerEmployee"]))
        self.assertFalse(is_eligible(employees["u7"], task, self.dataset["maxActiveTasksPerEmployee"]))
        self.assertTrue(is_eligible(employees["u1"], task, self.dataset["maxActiveTasksPerEmployee"]))

    def test_random_baseline_is_reproducible_for_fixed_seed(self):
        first = evaluate(self.dataset, "random_eligible")
        second = evaluate(self.dataset, "random_eligible")
        self.assertEqual(first["assignments"], second["assignments"])

    def test_both_methods_obey_constraints_and_report_impossible_scenarios(self):
        random_result = evaluate(self.dataset, "random_eligible")
        deterministic_result = evaluate(self.dataset, "deterministic_rule")

        self.assertEqual(0.0, random_result["hardConstraintViolationRate"])
        self.assertEqual(0.0, deterministic_result["hardConstraintViolationRate"])
        self.assertEqual(0.25, deterministic_result["unassignedTaskRate"])
        self.assertIsNone(deterministic_result["assignments"]["t7"])
        self.assertIsNone(deterministic_result["assignments"]["t8"])

    def test_prerequisite_and_daily_availability_are_hard_constraints(self):
        employee = {"id": "u", "username": "worker", "skills": ["Java"], "activeTasks": 0,
                    "activeEffortHours": 0, "weeklyCapacityHours": 40}
        dependent = {"requiredSkills": ["Java"], "estimatedHours": 2, "dueInWorkingDays": 2,
                     "dependsOnTaskIds": ["prerequisite"]}
        self.assertFalse(is_eligible(employee, dependent, 5))
        self.assertTrue(is_eligible(employee, dependent, 5, {"prerequisite"}))
        unavailable = {**employee, "availabilityOverrides": [{"workingDay": 1, "hours": 0}, {"workingDay": 2, "hours": 0}]}
        self.assertFalse(is_eligible(unavailable, {**dependent, "dependsOnTaskIds": []}, 5))

    def test_stress_fixture_is_reproducible_and_never_violates_constraints(self):
        first = generate(seed=919, employee_count=12, task_count=40)
        second = generate(seed=919, employee_count=12, task_count=40)
        self.assertEqual(first, second)
        result = evaluate(first, "deterministic_rule")
        self.assertEqual(0.0, result["hardConstraintViolationRate"])
        self.assertEqual(40, result["scenarioCount"])


if __name__ == "__main__":
    unittest.main()
