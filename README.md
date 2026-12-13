# WorkWise AI

WorkWise AI is an early workforce allocation application. A manager creates a task, reviews deterministic employee recommendations, and approves an assignment. Team members see only their own tasks and can mark them complete.

This repository is under active development. The current implementation is a **portfolio MVP in progress**, not a production-ready workforce planning platform. Java enforces exact normalized required-skill tokens, estimated task effort, self-reported weekly capacity, deadline weekdays, and a configurable active-task limit. An optional self-hosted embedding service reranks only that eligible set and falls back to deterministic rules when unavailable. Managers can generate a batch plan with CP-SAT optimization or a capacity-aware greedy fallback, then approve each assignment individually.

## What works in the current code

- Spring Boot REST backend and React/Vite dashboard.
- Password hashing, JWT authentication, member and manager roles.
- Manager invitations through a configured secret; public signup cannot choose a role.
- Task creation with required skills, priority, estimated hours, and optional due date.
- Task prerequisite IDs, daily employee availability overrides, and dependency-aware eligibility checks.
- Deterministic ranked recommendation endpoint with skill, effort, deadline capacity, and workload explanations, plus exclusion reasons.
- Optional self-hosted sentence embedding reranking of hard-eligible candidates; model scores are ranking signals, not calibrated probabilities.
- Manager-triggered batch plan API and dashboard for unassigned tasks, with OR-Tools CP-SAT optimization, a capacity-aware greedy fallback, and per-assignment manager approval.
- Manager approval of an eligible recommendation; server rechecks eligibility and locks the task and employee rows.
- Persistent assignment decisions, manager rejection reasons, overrides with reason capture through the API, and per-task history.
- Members see their assigned tasks and can mark them complete.
- Activity records for task creation, assignment, completion, and deletion.
- PostgreSQL configuration and a local Docker Compose setup.

The legacy OpenAI key is not used. Embeddings run in the self-hosted AI service; the backend sends task text and candidate skill tokens without usernames, names, or designations. Hard eligibility remains in Java, and manager approval is still required. Embedding scores are not probabilities.

## Architecture

```mermaid
flowchart LR
  Browser[React and Vite] -->|JWT REST| API[Spring Boot modular monolith]
  API --> Auth[Spring Security and JWT]
  API --> Domain[Task and recommendation services]
  Domain --> DB[(PostgreSQL)]
  Domain --> Baseline[Hard eligibility and workload checks]
  Domain -->|Optional text only| AI[Self-hosted embeddings]
  AI -->|Scores for eligible candidates| Domain
  AI --> Planner[OR-Tools batch optimizer]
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

The small synthetic policy simulation and its limitations are described in [docs/ai-evaluation.md](docs/ai-evaluation.md); it is not a Java API or real-world benchmark. See [portfolio and interview notes](docs/portfolio-interview-prep.md) for factual project talking points and limitations.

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

Task creation body: `title`, `description`, integer `priority` from 1–5, comma/semicolon separated `requiredSkills`, `estimatedHours`, optional ISO `dueDate` (`YYYY-MM-DD`), and optional `dependencyIds` of existing prerequisite tasks.

### Internal AI service

The Compose-only service listens on port 8090 inside the Docker network. `POST /rank` embeds task and candidate text and returns cosine scores, using lexical overlap if model loading fails. `POST /optimize` uses OR-Tools CP-SAT to maximize assignments and preference scores under the provided eligible candidate sets, hours, and task-count limits. Managers request a plan through `GET /api/tasks/plan`; recommendations remain suggestions and still require approval through the task assignment route. The embedding model downloads on first use; set `MODEL_DOWNLOAD_ENABLED=false` to disable downloads and use the fallback.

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
- Active-task count and estimated effort are coarse capacity signals, not a calendar schedule. Priority affects batch-plan selection, not per-candidate recommendation ranking.
- Task dependencies, projects, organizations/tenant isolation, recommendation persistence, rejection/override feedback, and evaluation runs are not implemented.
- CI is configured but has not been executed here. There is no frontend test suite, deployment target, or screenshot/demo artifact. The available synthetic policy report is small and does not evaluate the Java API or an AI model.
- Manager invitation is a shared bootstrap secret; production should use a proper administrator provisioning and invitation flow.

Do not interpret the synthetic or manually entered profile data as workforce performance evidence. No benchmark or adoption claims are made.
