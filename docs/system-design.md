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

1. Manager registers with an invitation, creates an unassigned task with required skill tokens, effort, priority, and optional deadline, reviews eligible/excluded employees, and approves an assignment.
2. Member registers a skill profile, views only assigned tasks, updates profile/capacity, and marks a task complete.
3. Manager checks task counts and activity records. Recommendation acceptance/rejection feedback is not yet recorded as structured data.

### Non-functional targets (proposed, not measured)

- Deterministic output for identical database state, task, configuration, and clock date.
- Zero hard-constraint violations in automated recommendation and approval tests.
- No assignment is committed before a manager approval request.
- Member task reads and completion must remain scoped to the authenticated account.
- Target recommendation latency: under 1 second for a team of 100 employees on a documented local benchmark. No result is available yet.
- Core recommendation path does not require external model inference or inference spend.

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

### Not implemented yet

Projects, organizations, tenant isolation, availability calendars and per-task scheduling, skill proficiency, dependencies, persisted recommendation snapshots, manager rejection/override feedback, assignment history, notification workflows, and AI evaluation dashboard.

## Business rules and constraints

- Required skills are parsed as comma/semicolon separated text, trimmed, lowercased, and normalized to alphanumeric/`+`/`#`/`.` characters.
- Skill matching is exact after normalization. It does not infer equivalence such as Java ↔ Spring Boot.
- A candidate must have every requested skill and fewer than `assignment.max-active-tasks-per-employee` active tasks. Default limit: 5.
- The baseline also checks active estimated hours plus the requested task hours against the employee's self-reported weekly capacity across weekdays through the deadline (or one week when no deadline is set). Existing active effort is conservatively counted in full; holidays and calendar slots are not modeled.
- Ranking is deterministic: skill coverage descending, active estimated hours ascending, active task count ascending, username case-insensitive ascending. Capacity is a feasibility constraint, not a ranking reward. Current eligible candidates all have full skill coverage, so workload decides ties.
- The numeric skill coverage score is a percentage of explicitly matching requested tokens. It is not a likelihood of completion.
- Approval is rejected if the task is already assigned, the employee is missing, or current constraints no longer allow the choice.
- Task priority is stored but not yet used to rank candidates. The due-date and effort check is a coarse feasibility estimate, not a calendar schedule or deadline guarantee.

## API contract summary

| Route | Request | Response / errors |
| --- | --- | --- |
| `POST /auth/signup` | `username`, `password`, optional `skills`, `fullName`, `designation`, optional `managerInviteToken` | 201 message; 400 invalid input/invite; 409 duplicate username |
| `POST /auth/login` | `username`, `password` | JWT text; same 401 message for unknown username and bad password |
| `POST /api/tasks` | `title`, optional `description`, `priority` 1–5, `requiredSkills`, `estimatedHours` >= 1, optional ISO `dueDate` | 201 task with unassigned status |
| `GET /api/tasks/{id}/recommendations` | none | `recommendations[]`, `excluded[]`, `maxActiveTasksPerEmployee` |
| `POST /api/tasks/{id}/assignment` | `userId` | Assigned task response; 409 if current constraints reject choice |
| `POST /api/tasks/{id}/completion` | none | Completed task response; member may complete only their own active task |

Spring validation errors use a generic 400 body. Missing records and access errors use their HTTP status and a safe message. Unexpected exceptions return a generic 500 message.

## Sequence: reviewed task allocation

```mermaid
sequenceDiagram
  actor Manager
  participant UI as React UI
  participant API as Spring API
  participant Rank as Deterministic recommender
  participant DB as PostgreSQL
  Manager->>UI: Create task with skills and effort
  UI->>API: POST /api/tasks
  API->>DB: Store task unassigned
  API-->>UI: Task created; no assignee
  Manager->>UI: Request recommendations
  UI->>API: GET /api/tasks/{id}/recommendations
  API->>Rank: Check skill coverage and current load
  Rank->>DB: Read users and active assignment counts
  Rank-->>API: Ranked eligible set and exclusions
  API-->>UI: Explanations
  Manager->>UI: Approve selected employee
  UI->>API: POST /api/tasks/{id}/assignment
  API->>DB: Lock task and employee; recheck eligibility; assign and record activity
  API-->>UI: Assigned task
```

## Current failure and recovery behavior

- If no eligible employee exists, recommendations return an empty list and exclusion reasons. The manager can adjust requirements or workload outside the system, then request a fresh list.
- If assignment constraints change before approval, the API returns conflict and the UI refreshes recommendations.
- There is no external LLM call in this flow. An OpenAI provider outage cannot stop core assignment behavior.
- Database failures roll back the service transaction. Retry/idempotency keys are not yet implemented; clients should not blindly retry a non-idempotent approval after an ambiguous network timeout.
- Concurrent approvals lock the task and candidate employee, then re-evaluate capacity before save. Integration verification remains pending.

## Security and privacy

- Passwords use BCrypt; API request/response DTOs separate authentication data from JPA entities. `User.password` is suppressed from entity serialization.
- Signup defaults to `TEAM_MEMBER`. Manager role requires `MANAGER_INVITE_TOKEN`; keep this secret private and rotate it after use. This shared-token mechanism is a bootstrap convenience, not a complete enterprise invitation system.
- Task create/delete, recommendation, approval, stats, and activity routes require `TEAM_LEAD`. Team-member task reads are restricted to their own assignments, and completion checks ownership.
- JWT signing secret must contain at least 32 UTF-8 bytes; no fallback key is embedded. Use a secret manager for deployed environments.
- Skills, username, and workload are not sent to OpenAI by the recommendation flow. Legacy OpenAI code remains but is currently unused.
- No protected characteristics are modeled in the ranking algorithm.
- Organization-level tenant isolation, rate limits, security audit events beyond the basic activity feed, and dependency scanning remain unimplemented.

## Data model and transaction boundaries

Current ERD is in the README. Flyway creates the schema for new databases and baselines an existing non-empty schema at version 1 before applying the additive/widening V2 and weekly-capacity V3 migrations. Back up existing data before first migration. Hibernate validates rather than modifies the schema. Assignment and completion run transactionally with row locks; task and activity persistence should commit together.

Recommended next domain entities: Organization, EmployeeSkill with proficiency and evidence, Project, TaskSkill, TaskDependency, EmployeeAvailability, AssignmentRecommendation snapshot, TaskAssignment, AssignmentFeedback, EvaluationRun, ModelVersion, AuditLog. Introduce tenant keys and constraints before multi-organization use.

## Scalability and cost

The present ranking reads team members and one grouped active-task-count query; work is roughly linear in team size and required skills. PostgreSQL is the only service required by this version. Since recommendation requests currently make no model inference calls, model inference cost is zero for this code path. Infrastructure costs depend on hosting and are not estimated without a target provider and usage assumptions.

For larger teams, add pagination, organization-scoped queries, normalized skills, indexes, recommendation snapshots, and a measured optimization boundary. Redis, pgvector, a Python service, and distributed tracing should be added only after workload or quality evidence supports them.
