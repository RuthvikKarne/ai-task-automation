# WorkWise AI progress

Status values: Not started, In progress, Implemented, Tested, Blocked. “Tested” means commands actually completed successfully.

| Milestone | Status | Evidence / remaining work |
| --- | --- | --- |
| Phase 1 repository audit | Implemented | Local checkout and public README inspected; see prior audit in chat. |
| Security foundation | Implemented | DTO signup/login, invitation-protected manager registration, minimum JWT secret checks, safe errors, password suppression, role guards. Tests added. |
| Deterministic recommendation and approval | Implemented | Exact skill coverage, active-task and estimated-effort capacity checks, deadline weekday horizon, exclusion explanations, locked approval, member completion. |
| Manager-in-the-loop planning | In progress | Managers can inspect candidates and approve a single assignment or a batch-plan suggestion; the server revalidates every approval. Persistent rejection feedback, override reason capture, and assignment history remain. |
| Build and automated tests | Tested | Maven: 14 passing; frontend lint/build and 2 interaction tests passing; Playwright member completion flow passing; AI service: 3 passing; policy simulator: 3 passing. |
| Domain expansion and migrations | In progress | Flyway baseline plus additive/widening PostgreSQL migrations for task deadline/effort and weekly capacity. Projects, availability calendars, dependencies, persistent recommendation/assignment history, and manager feedback remain. |
| Semantic matching and optimization | Implemented | Optional self-hosted embedding reranking is wired after Java hard filters; manager batch planner calls CP-SAT, with capacity-aware greedy fallback. Individual assignments still require manager approval and server revalidation. |
| Reproducible AI evaluation | In progress | Simulator reports 100-seed random baseline intervals; AI tests cover mocked embedding ranking and optimizer constraints; Java test covers constrained batch fallback. No downloaded embedding model, expert-labeled dataset, real-model quality/latency, or real outcomes have been evaluated. |
| Production CI, observability, deployment hardening | In progress | CI now includes backend, frontend unit/e2e, AI service, and synthetic evaluation jobs. Compose validates; no cloud target or production credentials are configured. Tracing, managed backups, recovery drills, and public deployment remain. |
| Portfolio docs and interview prep | In progress | README, API/system/deployment/evaluation notes, ADR, security and contribution docs added; no screenshots or measured benchmark to cite yet. |
