# WorkWise AI progress

Status values: Not started, In progress, Implemented, Tested, Blocked. “Tested” means commands actually completed successfully.

| Milestone | Status | Evidence / remaining work |
| --- | --- | --- |
| Phase 1 repository audit | Implemented | Local checkout and public README inspected; see prior audit in chat. |
| Security foundation | Implemented | DTO signup/login, invitation-protected manager registration, minimum JWT secret checks, safe errors, password suppression, role guards. Tests added. |
| Deterministic recommendation and approval | Implemented | Exact skill coverage, active-task and estimated-effort capacity checks, deadline weekday horizon, exclusion explanations, locked approval, member completion. |
| Manager-in-the-loop planning | Implemented | Managers can approve/override eligible suggestions, record rejection reasons, and review append-only assignment history; approvals revalidate hard constraints. |
| Build and automated tests | In progress | Rerun after V4/V5 data model and UI changes before marking tested. |
| Domain expansion and migrations | In progress | Flyway V4/V5 add task dependencies, decision history, and per-day availability overrides. Projects, proficiency, holidays/time slots, and organization tenancy remain. |
| Semantic matching and optimization | Implemented | Optional self-hosted embedding reranking is wired after Java hard filters; manager batch planner calls CP-SAT, with capacity-aware greedy fallback. Individual assignments still require manager approval and server revalidation. |
| Reproducible AI evaluation | In progress | Simulator reports 100-seed random baseline intervals plus a 60-employee/300-task unlabeled stress scenario; AI tests cover mocked embedding ranking and optimizer constraints. No downloaded model, expert-labeled dataset, or real outcomes have been evaluated. |
| Production CI, observability, deployment hardening | In progress | CI now includes backend, frontend unit/e2e, AI service, and synthetic evaluation jobs. Compose validates; no cloud target or production credentials are configured. Tracing, managed backups, recovery drills, and public deployment remain. |
| Portfolio docs and interview prep | In progress | README, API/system/deployment/evaluation notes, ADR, security and contribution docs added; no screenshots or measured benchmark to cite yet. |
