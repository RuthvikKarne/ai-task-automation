# AI evaluation plan

## Current state

The production API applies deterministic hard eligibility first, then can call the self-hosted embedding service to rerank only eligible candidates. If that service or model is unavailable, ranking falls back to deterministic workload ordering. Managers can request a batch plan through the public API and dashboard; the backend calls the OR-Tools CP-SAT optimizer and uses a constrained greedy plan if the AI service is unavailable.

A dependency-free policy simulator compares random eligible selection with the deterministic policy using a small authored synthetic fixture. It mirrors the Java baseline in Python and does **not** invoke or test the Java API or AI service.

Run it with Python 3.11 or newer:

```powershell
python evaluation/run_baselines.py --output docs/evaluation/synthetic-baseline-report.json
```

## Synthetic policy simulation result

This is an actual run of the script against eight authored synthetic tasks with six preference-labeled scenarios and fixed seed `20261214`. The preference labels are illustrative author judgments, not expert labels or observed manager feedback.

| Metric | Random eligible | Deterministic rule |
| --- | ---: | ---: |
| Precision@1 against authored relevant set | 1.0000 | 1.0000 |
| Top-choice agreement@1 | 0.8333 | 1.0000 |
| Recall@3 | 1.0000 | 1.0000 |
| NDCG@3 against authored ordering | 0.9747 | 1.0000 |
| Hard-constraint violation rate | 0.0000 | 0.0000 |
| Assignment feasibility rate | 0.7500 | 0.7500 |
| Unassigned task rate | 0.2500 | 0.2500 |
| Final workload standard deviation (hours) | 8.1215 | 8.9260 |

The deterministic rule matched all six authored top choices in this fixture, but its final workload dispersion was worse than the single sampled random allocation. Two tasks were left unassigned because the fixture included one missing-skill case and one deadline-capacity case. These small synthetic results are not evidence of business impact or generalization.

The report also runs 100 fixed, sequential random seeds. Random top-choice agreement averaged 0.9150, with an empirical 2.5th–97.5th percentile range of 0.8333–1.0000; random final workload standard deviation averaged 8.5157 hours, range 8.1215–8.9260. These are seed-to-seed ranges over only six labeled scenarios, not population confidence intervals.

AI service tests exercise a mocked embedding model path, lexical fallback, and OR-Tools constraint behavior. The real Sentence Transformers model is not downloaded or benchmarked in CI; there is no measured inference latency or model-vs-baseline quality result.

The report also runs a generated 60-employee, 300-task workload stress fixture with projects, priorities, date-specific availability overrides, existing loads, deadlines, and prerequisite statuses. In the committed run, the deterministic Python policy assigned 55% of tasks with zero hard-constraint violations, left 45% unassigned, and completed its simulation in 92.702 ms on the local runner. This dataset has no preference labels and does not measure model quality, Java API latency, or optimizer performance.

## Planned reproducible comparison

Expand the current versioned labeled fixture with more independent labels and a documented rubric. Labels should be authored independently of the algorithms being compared and reviewed as synthetic ground truth only.

Compare these methods on identical scenarios:

1. **Implemented in the simulator:** random selection from hard-constraint eligible employees.
2. **Implemented in the simulator:** exact skill-match and workload baseline.
3. **Implemented, model quality evaluation planned:** semantic embedding ranking, constrained to the same eligible set.
4. **Implemented, comparative evaluation planned:** semantic ranking followed by constraint optimization for a batch of tasks.

## Metrics

- Precision@K, Recall@K, and NDCG@K for expert-labeled candidate relevance.
- Hard-constraint violation rate and assignment feasibility rate; violations should be zero by construction.
- Unassigned task rate and deadline-feasible assignment rate.
- Workload distribution, reported with a defined measure such as standard deviation and max/min load.
- Latency, optimizer execution time, model token usage, and cost per recommendation.
- Recommendation acceptance rate only after real manager decisions are collected with consent and enough observations.

## Required report contents

Record dataset version, seed, rubric, software/model versions, parameters, and raw per-scenario output. Include confidence intervals where sample size supports them, failure cases, and limitations. Synthetic metrics must be labeled synthetic and must not be presented as adoption or business outcomes.

## Evaluation gates

- Confirm all candidates meet hard constraints before calculating ranking metrics.
- Compare embeddings with exact matching on the same requirement labels; cosine similarity is a ranking signal, not a calibrated probability.
- Keep an LLM explanation model out of the assignment and evaluation label path.
- Require human review for real employee data; exclude protected characteristics.
- Add repeated random seeds and confidence intervals before drawing comparative conclusions. Execute Java API integration scenarios against the same fixture before describing the simulator as application performance.
