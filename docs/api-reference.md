# API reference

Base URL defaults to `http://localhost:8080`. Protected routes require `Authorization: Bearer <JWT>`. Error bodies use `{"error":"..."}` for handled failures.

## Authentication

### `POST /auth/signup`

```json
{
  "username": "riley",
  "password": "use-a-long-random-password",
  "fullName": "Riley Chen",
  "designation": "Software Engineer",
  "skills": "Java, Spring Boot, PostgreSQL",
  "managerInviteToken": "optional-configured-invitation"
}
```

Password length is 8–72 UTF-8 bytes. Usernames are 3–50 characters. Role is never accepted from the body; a valid configured invitation is required for `TEAM_LEAD`. Response: 201 with a generic success message, 400 invalid body/invitation, or 409 duplicate username.

### `POST /auth/login`

Body: `{"username":"riley","password":"..."}`. Success returns a signed JWT as text. Unknown usernames and incorrect passwords return the same 401 response.

## Tasks

### `POST /api/tasks` (manager)

```json
{
  "title": "Add a health endpoint",
  "description": "Expose application liveness for the service monitor.",
  "priority": 4,
  "requiredSkills": "Java, Spring Boot",
  "estimatedHours": 4,
  "dueDate": "2026-12-20"
}
```

Response is 201 and includes the saved task ID and an explicit unassigned state. `dueDate` may be omitted or blank. Effort is a positive integer and priority is 1–5.

### `GET /api/tasks`

Managers receive all tasks. Members receive tasks assigned to their account. `User.password` is excluded from nested user serialization.

### `GET /api/tasks/{id}/recommendations` (manager)

Response shape:

```json
{
  "recommendations": [
    {
      "userId": 12,
      "username": "riley",
      "matchedSkills": ["java", "springboot"],
      "missingSkills": [],
      "activeTaskCount": 1,
      "activeEffortHours": 4.0,
      "availableEffortHours": 40.0,
      "skillMatchScore": 100,
      "semanticScore": 0.72,
      "reasons": ["All required skills match", "Currently assigned 1 active task(s)"]
    }
  ],
  "excluded": [],
  "maxActiveTasksPerEmployee": 5,
  "rankingMode": "sentence-transformers/all-MiniLM-L6-v2"
}
```

`skillMatchScore` is exact token coverage. `semanticScore` is a cosine relevance ranking signal, not a calibrated probability. When the embedding service is unavailable, `rankingMode` reports the fallback and candidates use deterministic ordering. Required tokens, task-count ceiling, and coarse effort capacity remain hard eligibility conditions.

### `GET /api/tasks/plan` (manager)

Returns a suggested batch plan for up to 100 unassigned tasks, optimized across candidates' remaining estimated hours and active-task capacity. Example shape: `{"assignments":[{"taskId":31,"taskTitle":"Add endpoint","userId":12,"username":"riley","estimatedHours":4,"score":0.72}],"unassignedTaskIds":[32],"optimizer":"ortools-cp-sat"}`. The optimizer name reports `deterministic-greedy-fallback` if the AI service is unavailable. This route does not save assignments; each suggestion must be approved separately, and the server rechecks eligibility.

### `POST /api/tasks/{id}/assignment` (manager)

Body: `{"userId":12}`. The server locks the task and employee rows, checks the latest eligibility, saves assignment and activity together, and returns 409 if the selection is stale/ineligible.

### `POST /api/tasks/{id}/completion` (assigned member)

No body. Only the assignee can complete an active task. Response contains the updated task state.

## Other routes

- `DELETE /api/tasks/{id}` (manager): deletes task and records activity; returns 204.
- `GET /api/tasks/stats` (manager): active, completed, overdue, total, and calculated completion rate.
- `GET /api/tasks/activities` (manager): latest ten events.
- `GET /api/users/me`: caller profile, without password hash.
- `GET /api/users/team` (manager): member profiles, without password hash.
- `PUT /api/users/profile`: updates name, designation, skills, weekly capacity, and preferences.
- `PUT /api/users/password`: takes `currentKey` and `newKey`; verifies current password and stores a new BCrypt hash.
