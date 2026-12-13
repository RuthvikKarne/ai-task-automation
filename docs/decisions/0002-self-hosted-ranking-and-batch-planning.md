# ADR 0002: Keep semantic ranking optional and constrain batch plans

- **Status:** Accepted
- **Date:** 2026-12-14

## Context

The deterministic Java recommender is reproducible and protects required skills, workload limits, and estimated effort. The portfolio vision also needs a real embedding and optimization path. There are no expert-labeled employee scenarios or adoption outcomes to validate model quality.

## Decision

- Run Sentence Transformers and OR-Tools in a private FastAPI container on the Compose network.
- Keep Java as the authority for hard eligibility. Embeddings rerank only candidates who pass those checks.
- Use a deterministic ranking and capacity-aware greedy plan when the AI service is missing, slow, or unable to load its model.
- Let CP-SAT suggest a batch plan with assignment-count, priority, similarity, hours, and active-task-count terms/constraints. Suggestions are never committed automatically; each manager approval rechecks current constraints under row locks.
- Do not call an external LLM or send usernames, names, or designations to the embedding service.

## Consequences

- The embedding container is heavier and downloads its model on first use unless downloads are disabled.
- Cosine scores are ranking signals, not calibrated probabilities.
- Model quality, inference latency, and business benefit are not yet measured. The current synthetic policy simulator does not evaluate the actual model or solver.
- Availability calendars, task dependencies, workload-balance objectives, persistent feedback, and richer assignment history remain outside the current implementation.
