# Local deployment and operations

## Docker Compose

1. Install Docker Desktop with Compose support.
2. Copy `.env.example` to `.env`.
3. Set `POSTGRES_PASSWORD` and create a random `JWT_SECRET` with at least 32 UTF-8 bytes. Set `MANAGER_INVITE_TOKEN` if manager registration is needed.
4. Run `docker compose up --build` from the repository root.
5. Open `http://localhost:3000`; backend health is at `http://localhost:8080/actuator/health`. The self-hosted AI service is internal to Compose and is not published to the host.
6. Stop with `docker compose down`. The named PostgreSQL volume remains. `docker compose down -v` removes local database data; do not use it when you need to keep data.

The Compose file uses local container images and publishes the database, API, and frontend ports to the host. Do not expose this configuration directly to the public internet. Set separate production credentials, TLS, a managed PostgreSQL service, firewall rules, and secret-manager integration before deployment.

## Database migration

Flyway V1 creates the schema for a fresh database. If it detects an existing non-empty schema without Flyway history, baseline-on-migrate records the existing schema at version 1, then V2 adds task effort/deadline columns, widens text columns, and fills missing user roles with `TEAM_MEMBER`. Back up the database before first migration and inspect the target schema. Hibernate is configured to validate, not silently mutate it.

## Health, logging, and recovery

Actuator health is public and detailed health payloads are hidden. Other actuator routes require authentication. The app uses ordinary application logs; distributed tracing and structured JSON logging are not configured yet.

For a local backup, use `pg_dump` against the running PostgreSQL container and store the dump outside the repo. Restore into a separate database first and verify application startup before replacing any environment. Automated backup retention and restore drills are not implemented.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `POSTGRES_DB` | No | Compose database name; local default `taskflow_db` |
| `POSTGRES_USER` | No | Compose database account; local default `postgres` |
| `POSTGRES_PASSWORD` | Yes for Compose | Database password |
| `JWT_SECRET` | Yes | HMAC signing secret, minimum 32 UTF-8 bytes |
| `JWT_EXPIRATION_MS` | No | JWT duration; default 24 hours |
| `MANAGER_INVITE_TOKEN` | No | Shared invitation required to register a manager |
| `OPENAI_API_KEY` | No | Legacy OpenAI client configuration; not used by current assignment flow |
| `ASSIGNMENT_MAX_ACTIVE_TASKS` | No | Active task ceiling per employee; default 5 |
| `EMBEDDING_MODEL` | No | Hugging Face Sentence Transformers model for self-hosted text ranking |
| `MODEL_DOWNLOAD_ENABLED` | No | Allow first-use model download; default `true`; set `false` to force lexical fallback |
| `SEMANTIC_SERVICE_URL` | Internal | Backend-to-AI service URL; Compose sets this to `http://ai-service:8090` |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | For local backend | JDBC connection settings |
| `VITE_API_URL` | For separate frontend host | API origin compiled into frontend bundle |

The frontend API URL is a build-time Vite variable. Rebuild the frontend image after changing it.

## External deployment status

No cloud account, deployment target, DNS name, or production secrets are configured in this checkout. Local deployment is prepared through Compose, but a public deployment and production smoke test require a selected hosting provider and credentials. Do not treat the local setup as an internet-ready deployment.
