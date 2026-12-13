import json
import unittest
from pathlib import Path

from run_baselines import evaluate, is_eligible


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


if __name__ == "__main__":
    unittest.main()
