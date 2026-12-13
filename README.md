# WorkWise AI

WorkWise AI is an early workforce allocation application. A manager creates a task, reviews deterministic employee recommendations, and approves an assignment. Team members see only their own tasks and can mark them complete.

This repository is under active development. The current implementation is a **portfolio MVP in progress**, not a production-ready workforce planning platform. Its recommendation baseline uses exact, normalized skill tokens, estimated task effort, self-reported weekly capacity, deadline weekdays, and a configurable active-task limit. It does not yet use embeddings, an optimizer, full availability calendars, task dependencies, or learned feedback.

## What works in the current code

- Spring Boot REST backend and React/Vite dashboard.
- Password hashing, JWT authentication, member and manager roles.
- Manager invitations through a configured secret; public signup cannot choose a role.
- Task creation with required skills, priority, estimated hours, and optional due date.
- Deterministic ranked recommendation endpoint with skill, effort, deadline capacity, and workload explanations, plus exclusion reasons.
- Manager approval of an eligible recommendation; server rechecks eligibility and locks the task and employee rows.
- Members see their assigned tasks and can mark them complete.
- Activity records for task creation, assignment, completion, and deletion.
- PostgreSQL configuration and a local Docker Compose setup.

The OpenAI integration remains in the source but is not used to rank or assign employees. Recommendation scores describe exact skill coverage; they are not probabilities.

## Architecture

```mermaid
flowchart LR
  Browser[React and Vite] -->|JWT REST| API[Spring Boot modular monolith]
  API --> Auth[Spring Security and JWT]
  API --> Domain[Task and recommendation services]
  Domain --> DB[(PostgreSQL)]
  Domain --> Baseline[Deterministic skill and workload baseline]
  API --> Audit[Activity records]
```

Current data model:

```mermaid
erDiagram
  USER ||--o{ TASK : assigned_to
  TASK ||--o{ ACTIVITY : records
  USER {
    bigint id PK
    string username UK
    string password_hash
    string role
    string skills
    int current_tasks
    int weekly_capacity_hours
  }
  TASK {
    bigint id PK
    string title
    string required_skills
    int priority
    int estimated_hours
    date due_date
    string status
    bigint assigned_user_id FK
  }
  ACTIVITY {
    bigint id PK
    string actor
    string action
    string subject
    datetime timestamp
  }
```

See [docs/system-design.md](docs/system-design.md) for requirements, API contracts, failure handling, and known domain gaps. Decisions are recorded under [docs/decisions](docs/decisions/).

The small synthetic policy simulation and its limitations are described in [docs/ai-evaluation.md](docs/ai-evaluation.md); it is not a Java API or real-world benchmark.

## Run locally

Requirements: Java 21, Node.js/npm, and PostgreSQL 16 or Docker Compose. Dependency downloads require network access on the first run.

1. Copy `.env.example` to `.env` and set non-empty `JWT_SECRET` (at least 32 random UTF-8 bytes), `POSTGRES_PASSWORD`, and `MANAGER_INVITE_TOKEN`. Generate random values with a secure password manager or `openssl rand -base64 48`.
2. Start the stack with `docker compose up --build`.
3. Open [http://localhost:3000](http://localhost:3000). Register team members with skill names separated by commas. Enter the configured invitation only for a manager account.

For separate development servers, start PostgreSQL, set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and optionally `MANAGER_INVITE_TOKEN`, then run `backend\mvnw.cmd spring-boot:run` from `backend`. In `Frontend/jobautomation`, run `npm ci` followed by `npm run dev`; set `VITE_API_URL` if the API is not at `http://localhost:8080`.

Flyway applies versioned PostgreSQL migrations. For a pre-existing non-empty database with no Flyway history, `baseline-on-migrate` marks the existing schema as version 1 and applies additive/widening V2 and V3 migrations. Back up an existing database before the first migration. Hibernate validates the schema instead of changing it automatically. H2 is used only by the isolated context test.

## API overview

All `/api/**` routes require a valid bearer token.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | Create member account; manager invite may grant manager role |
| POST | `/auth/login` | Public | Return JWT |
| POST | `/api/tasks` | Manager | Create an unassigned task |
| GET | `/api/tasks` | Authenticated | Managers see all; members see their assignments |
| GET | `/api/tasks/{id}/recommendations` | Manager | Return ranked eligible candidates and exclusions |
| POST | `/api/tasks/{id}/assignment` | Manager | Approve assignment with `{"userId": 123}` |
| POST | `/api/tasks/{id}/completion` | Assigned member | Mark own active task complete |
| DELETE | `/api/tasks/{id}` | Manager | Delete task |
| GET | `/api/tasks/stats` | Manager | Actual task counts and completion rate |
| GET | `/api/tasks/activities` | Manager | Recent activity records |

Task creation body: `title`, `description`, integer `priority` from 1–5, comma/semicolon separated `requiredSkills`, `estimatedHours`, optional ISO `dueDate` (`YYYY-MM-DD`).

## Verify

```powershell
cd backend
.\mvnw.cmd test
cd ..\Frontend\jobautomation
npm ci
npm run lint
npm run build
cd ..\..
python -m unittest discover -s evaluation -p 'test_*.py' -v
python evaluation/run_baselines.py --output docs/evaluation/synthetic-baseline-report.json
```

Security and assignment tests have been added, but could not be run in the current environment: the Maven wrapper download was blocked by unavailable DNS, and frontend dependencies are not installed. See [PROGRESS.md](PROGRESS.md) for the current status.

## Limitations and next work

- Skills are a single text field with exact normalized token matching; no proficiency, semantic equivalence, or embedding evaluation exists.
- Active-task count and estimated effort are coarse capacity signals, not a calendar schedule. Priority is captured but not yet used by the ranking baseline.
- Task dependencies, projects, organizations/tenant isolation, recommendation persistence, rejection/override feedback, and evaluation runs are not implemented.
- CI is configured but has not been executed here. There is no frontend test suite, deployment target, or screenshot/demo artifact. The available synthetic policy report is small and does not evaluate the Java API or an AI model.
- Manager invitation is a shared bootstrap secret; production should use a proper administrator provisioning and invitation flow.

Do not interpret the synthetic or manually entered profile data as workforce performance evidence. No benchmark or adoption claims are made.
