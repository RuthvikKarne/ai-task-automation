# AI evaluation plan

## Current state

The production API currently uses a deterministic exact-skill baseline. A dependency-free policy simulator compares random eligible selection with the deterministic policy using a small authored synthetic fixture. It mirrors the policy in Python and does **not** invoke or test the Java API.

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

The deterministic rule matched all six authored top choices in this fixture, but its final workload dispersion was worse than the single sampled random allocation. Two tasks were left unassigned because the fixture included one missing-skill case and one deadline-capacity case. These small synthetic results are not evidence of business impact or generalization. The random baseline is one seeded draw, not an average over repeated trials.

## Planned reproducible comparison

Expand the current versioned synthetic scenarios with more independent labels and a documented rubric. Each scenario should include employee skills, active task load, capacity, task requirements, due dates, estimated hours, and dependencies. Labels should be authored independently of the algorithms being compared and reviewed as synthetic ground truth only.

Compare these methods on identical scenarios:

1. **Implemented in the simulator:** random selection from hard-constraint eligible employees.
2. **Implemented in the simulator:** exact skill-match and workload baseline.
3. **Planned:** semantic embedding ranking, constrained to the same eligible set.
4. **Planned:** semantic ranking followed by constraint optimization for a batch of tasks.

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
