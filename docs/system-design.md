# System design and current product requirements

## Business problem and users

Small and mid-sized engineering teams often distribute work using informal chat, manager memory, and a rough count of assigned tasks. That makes skill coverage and workload trade-offs hard to explain. WorkWise AI is intended to help engineering managers and project leads review candidate assignments with clear constraints and explanations. It should support, not replace, manager decisions.

Current user roles are managers (create tasks, inspect recommendations, approve assignments, review activity) and team members (maintain a skill profile, view assigned tasks, mark work complete). Agencies and resource planning teams are future target users, not validated customers.

### Personas

- **Engineering manager:** wants an explainable shortlist, current workload and exclusion reasons before approving work.
- **Project lead:** needs to account for required skills, effort estimates, deadlines, and priorities across a delivery team.
- **Team member:** wants a private view of assigned work and a way to complete tasks while keeping their skill profile and capacity current.
- **Resource planner:** needs team-level capacity and outcome reporting; only a basic member directory and task count view exist today.

### Primary journeys

1. Manager registers with an invitation, creates unassigned tasks with required skill tokens, effort, priority, and optional deadline, inspects eligible/excluded employees or generates a batch plan, and approves assignments individually.
2. Member registers a skill profile, views only assigned tasks, updates profile/capacity, and marks a task complete.
3. Manager checks task counts and activity records, records a rejection reason, or reviews per-task decision history.

### Non-functional targets (proposed, not measured)

- Deterministic output for identical database state, task, configuration, and clock date.
- Zero hard-constraint violations in automated recommendation and approval tests.
- No assignment is committed before a manager approval request.
- Member task reads and completion must remain scoped to the authenticated account.
- Target recommendation latency: under 1 second for a team of 100 employees on a documented local benchmark. No result is available yet.
- Core recommendation path does not require an external model provider; self-hosted inference is optional and can fall back to local ranking rules.

Business success measures should later include manager acceptance rate, time to assign, deadline feasibility, and workload balance, collected only with consent and a defined evaluation period. There is no customer or adoption data today.

## Functional requirements

### Implemented in the current MVP

1. Register a member profile with skills; manager registration requires the configured invitation token.
2. Create an unassigned task with title, required skill tokens, priority, estimated hours, and optional due date.
3. List ranked eligible team members. All required skills must match; members at the configured active-task limit are excluded.
4. Explain matching and workload for candidates and explain missing skills/capacity for exclusions.
5. Revalidate before manager approval and serialize updates for the task and employee rows.
6. Show a member only their assigned work and allow that member to complete it.
7. Record task creation, approval, completion, and deletion in the activity feed.
8. Generate a batch plan for unassigned tasks using CP-SAT when available, with a constrained greedy fallback. Suggestions remain uncommitted until individually approved.

### Not implemented yet

Projects, organizations, tenant isolation, skill proficiency, persisted recommendation snapshots, notification workflows, and AI evaluation dashboard.

## Business rules and constraints

- Required skills are parsed as comma/semicolon separated text, trimmed, lowercased, and normalized to alphanumeric/`+`/`#`/`.` characters.
- Skill matching is exact after normalization for hard eligibility. Semantic text ranking can reorder only this eligible set; it cannot make a missing required skill eligible.
- A candidate must have every requested skill and fewer than `assignment.max-active-tasks-per-employee` active tasks. Default limit: 5.
- The baseline also checks active estimated hours plus the requested task hours against the employee's self-reported weekly capacity across weekdays through the deadline (or one week when no deadline is set). Existing active effort is conservatively counted in full; holidays and calendar slots are not modeled.
- Employees may set date-specific weekday availability overrides for the next 90 days. Unlisted dates use weekly capacity divided across five weekdays; weekends, holidays, time slots, and time zones are not modeled.
- Tasks may depend on existing tasks. A dependent task is excluded until every prerequisite is `COMPLETED`; prerequisite tasks with dependents cannot be deleted.
- Ranking uses cosine relevance when the self-hosted embedding service is available, then active estimated hours and task count. When unavailable, it is deterministic by exact skill coverage, workload, and username. Capacity is a hard feasibility constraint. Similarity is not a probability.
- The numeric skill coverage score is a percentage of explicitly matching requested tokens. It is not a likelihood of completion.
- Approval is rejected if the task is already assigned, the employee is missing, or current constraints no longer allow the choice.
- Batch optimization lexicographically prioritizes the number of assignments, then task priority, then candidate similarity. It enforces hours, active-task count, dependencies through Java-generated eligible sets, and availability-derived capacity. Deadline capacity is conservatively reduced to the shortest relevant horizon for each candidate. Workload balance is not yet an optimizer objective. The due-date and effort check is a coarse feasibility estimate, not a calendar schedule or deadline guarantee.

## API contract summary

| Route | Request | Response / errors |
| --- | --- | --- |
| `POST /auth/signup` | `username`, `password`, optional `skills`, `fullName`, `designation`, optional `managerInviteToken` | 201 message; 400 invalid input/invite; 409 duplicate username |
| `POST /auth/login` | `username`, `password` | JWT text; same 401 message for unknown username and bad password |
| `POST /api/tasks` | `title`, optional `description`, `priority` 1–5, `requiredSkills`, `estimatedHours` >= 1, optional ISO `dueDate` | 201 task with unassigned status |
| `GET /api/tasks/{id}/recommendations` | none | `recommendations[]`, `excluded[]`, `maxActiveTasksPerEmployee` |
| `GET /api/tasks/plan` | none | Proposed batch assignments and IDs left unassigned; does not persist decisions |
| `POST /api/tasks/{id}/recommendation-feedback` | `userId`, `reason` | Persist manager rejection for an eligible candidate |
| `GET /api/tasks/{id}/history` | none | Up to 100 assignment decision events |
| `POST /api/tasks/{id}/assignment` | `userId` | Assigned task response; 409 if current constraints reject choice |
| `POST /api/tasks/{id}/completion` | none | Completed task response; member may complete only their own active task |

Spring validation errors use a generic 400 body. Missing records and access errors use their HTTP status and a safe message. Unexpected exceptions return a generic 500 message.

## Sequence: reviewed task allocation

```mermaid
sequenceDiagram
  actor Manager
  participant UI as React UI
  participant API as Spring API
  participant Rank as Eligibility and semantic ranker
  participant Optimizer as Optional CP-SAT planner
  participant DB as PostgreSQL
  Manager->>UI: Create task with skills and effort
  UI->>API: POST /api/tasks
  API->>DB: Store task unassigned
  API-->>UI: Task created; no assignee
  Manager->>UI: Request recommendations
  UI->>API: GET /api/tasks/{id}/recommendations
  API->>Rank: Check hard constraints and rank eligible users
  Rank->>DB: Read users and active assignment counts
  Rank-->>API: Ranked eligible set and exclusions
  API-->>UI: Explanations
  Manager->>UI: Approve selected employee
  UI->>API: POST /api/tasks/{id}/assignment
  API->>DB: Lock task and employee; recheck eligibility; assign and record activity
  API-->>UI: Assigned task
```

For a batch plan, the manager UI calls `GET /api/tasks/plan`. Spring builds hard-eligible sets, the private AI service optimizes task count, priority, fit, hours, and active-task limits, then the UI presents an uncommitted proposal. Every approval still passes the locked single-task eligibility check.

## Current failure and recovery behavior

- If no eligible employee exists, recommendations return an empty list and exclusion reasons. The manager can adjust requirements or workload outside the system, then request a fresh list.
- If assignment constraints change before approval, the API returns conflict and the UI refreshes recommendations.
- The embedding service is optional. A timeout, unavailable service, or model loading error falls back to deterministic ranking and greedy planning. No external LLM is called.
- Database failures roll back the service transaction. Retry/idempotency keys are not yet implemented; clients should not blindly retry a non-idempotent approval after an ambiguous network timeout.
- Concurrent approvals lock the task and candidate employee, then re-evaluate capacity before save. Integration verification remains pending.

## Security and privacy

- Passwords use BCrypt; API request/response DTOs separate authentication data from JPA entities. `User.password` is suppressed from entity serialization.
- Signup defaults to `TEAM_MEMBER`. Manager role requires `MANAGER_INVITE_TOKEN`; keep this secret private and rotate it after use. This shared-token mechanism is a bootstrap convenience, not a complete enterprise invitation system.
- Task create/delete, recommendation, approval, stats, and activity routes require `TEAM_LEAD`. Team-member task reads are restricted to their own assignments, and completion checks ownership.
- JWT signing secret must contain at least 32 UTF-8 bytes; no fallback key is embedded. Use a secret manager for deployed environments.
- The self-hosted embedding service receives task text and candidate skill tokens; it does not receive usernames, names, or designations. No employee data is sent to OpenAI by this flow.
- No protected characteristics are modeled in the ranking algorithm.
- Organization-level tenant isolation, rate limits, security audit events beyond the basic activity feed, and dependency scanning remain unimplemented.

## Data model and transaction boundaries

Current ERD is in the README. Flyway creates the schema for new databases and baselines an existing non-empty schema at version 1 before applying additive/widening V2, weekly-capacity V3, assignment-history/dependency V4, and daily-availability V5 migrations. Back up existing data before first migration. Hibernate validates rather than modifies the schema. Assignment, history, and activity changes commit together; task and employee rows are locked during assignment.

Recommended next domain entities: Organization, EmployeeSkill with proficiency and evidence, Project, AssignmentRecommendation snapshot, EvaluationRun, ModelVersion, and a separate security audit log. Introduce tenant keys and constraints before multi-organization use.

## Scalability and cost

The deterministic eligibility pass reads team members and one grouped active-task-count query. Semantic requests make one batch embedding call for eligible candidates; the model is self-hosted in Compose. The optimizer considers at most 100 unassigned tasks per plan. PostgreSQL and the Spring API are required; the AI service is optional. Infrastructure costs depend on hosting, model, and usage, and are not estimated without a target provider and usage assumptions.

For larger teams, add pagination, organization-scoped queries, normalized skills, indexes, recommendation snapshots, and a measured optimization boundary. Redis, pgvector, a Python service, and distributed tracing should be added only after workload or quality evidence supports them.
