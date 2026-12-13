# WorkWise AI progress

Status values: Not started, In progress, Implemented, Tested, Blocked. “Tested” means commands actually completed successfully.

| Milestone | Status | Evidence / remaining work |
| --- | --- | --- |
| Phase 1 repository audit | Implemented | Local checkout and public README inspected; see prior audit in chat. |
| Security foundation | Implemented | DTO signup/login, invitation-protected manager registration, minimum JWT secret checks, safe errors, password suppression, role guards. Tests added. |
| Deterministic recommendation and approval | Implemented | Exact skill coverage, active-task and estimated-effort capacity checks, deadline weekday horizon, exclusion explanations, locked approval, member completion. |
| Build and automated tests | Blocked | Maven download failed because `repo.maven.apache.org` DNS was unavailable; frontend lint/build commands are unavailable without installed dependencies. |
| Domain expansion and migrations | In progress | Flyway baseline plus additive/widening PostgreSQL migrations for task deadline/effort and weekly capacity. Projects, availability calendars, dependencies, persistent recommendation/assignment history, and manager feedback remain. |
| Semantic matching and optimization | Not started | Embedding service/evaluation and constraint optimizer. Current baseline intentionally does not call the LLM. |
| Reproducible AI evaluation | Tested | Python suite: 3 tests passed; fixed-seed report generated. Six author-labeled cases only; not Java API tested, random results are one seed, semantic/optimizer methods are not implemented. |
| Production CI, observability, deployment hardening | In progress | CI and Dependabot configuration added but not run; tracing, deployment verification, managed backups and recovery drills remain. |
| Portfolio docs and interview prep | In progress | README, API/system/deployment/evaluation notes, ADR, security and contribution docs added; no screenshots or measured benchmark to cite yet. |
