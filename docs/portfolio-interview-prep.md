# Portfolio and interview notes

## Short project description

WorkWise AI is a workforce allocation prototype. It combines a secure Spring Boot task workflow, hard skill and capacity eligibility rules, optional self-hosted semantic ranking, and a CP-SAT batch planner. Managers review and approve every assignment; a deterministic path remains available when inference is unavailable.

## Resume bullets grounded in the current code

- Built a Spring Boot and React workforce allocation workflow with JWT authentication, role-based routes, Flyway schema migrations, and manager-approved task assignments.
- Implemented deterministic candidate eligibility for exact skill coverage, active-task limits, estimated effort, weekly capacity, and deadline horizons, with exclusion explanations and approval-time revalidation.
- Added an optional self-hosted Sentence Transformers service and OR-Tools CP-SAT batch planner behind deterministic fallbacks, keeping hard eligibility checks in the Java API.
- Added JUnit/Mockito, Pytest, React Testing Library, and Playwright coverage, plus CI workflows and a reproducible synthetic policy report.

These bullets describe implementation, not measured business impact or model quality.

## Two-minute explanation

Teams often allocate work through informal conversations and rough workload estimates. WorkWise AI gives a manager a reviewable shortlist and batch plan while keeping the final decision with the manager. The Spring service first filters candidates against exact required skills, active-task limits, and estimated available hours. If the private embedding service is available, it ranks only those eligible candidates by task/profile text similarity; otherwise the system stays deterministic. For batches, OR-Tools chooses assignments under the provided capacity and task-count constraints. The UI presents suggestions and each approval goes through the normal locked eligibility check again, so a stale plan cannot silently assign work. The current project is an MVP: it has test coverage and synthetic policy comparisons, but no real employee labels, production model evaluation, deployment, or adoption evidence.

## System-design discussion points

- Why hard constraints live in Java and embeddings are only a ranking signal.
- Why the AI service is self-hosted, optional, and allowed to fail without blocking task assignment.
- How the CP-SAT objective prioritizes assignment count, then task priority and score while enforcing hours and active-task limits.
- Why planning output is advisory and every single approval revalidates under database locks.
- What the current capacity model misses: calendars, part-time schedules, holidays, task dependencies, and proficiency.
- Why the six authored preference labels and 100 random seeds are synthetic evidence only.

## Interview questions to prepare

1. How would you collect a consented, privacy-preserving dataset to evaluate skill matching?
2. How would you model availability windows and task dependencies in CP-SAT?
3. How would you prevent concurrent managers from over-allocating the same employee?
4. What evaluation would justify semantic ranking over exact matching?
5. How would you monitor model version changes, fallback rate, latency, and manager overrides?
6. How would you add organization-level tenant isolation without leaking user or task data?

No measured latency, inference cost, user adoption, or recommendation lift is claimed. The current report is limited to authored synthetic policy data.
