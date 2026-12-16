# Deployment

## Vercel frontend + Render API

Deploy the frontend on Vercel from this monorepo using
`Frontend/jobautomation` as the Root Directory. Vercel will detect Vite; set
`VITE_API_URL` to the deployed Render API origin (for example,
`https://workwise-api.onrender.com`) and deploy.

The root `render.yaml` provisions the Spring Boot API and a PostgreSQL database.
Create the Render Blueprint from this repository. Set `FRONTEND_ORIGIN` to the
exact Vercel production origin (for example, `https://workwise-ai.vercel.app`);
do not use a wildcard. Set `MANAGER_INVITE_TOKEN` to a long private value in
Render's environment settings. Never put either secret in Vercel, the frontend
bundle, or a public README. Render generates the JWT secret and injects the
database credentials. The optional AI service is omitted, so assignment uses
the deterministic fallback.

Render's free PostgreSQL plan is temporary and expires after 30 days; the free
web service may sleep while idle. This deployment is suitable for a short-lived
portfolio preview, not durable production data. Upgrade the database before
relying on stored data.

## Demo access and data

The application currently has a shared global workspace and no tenant isolation.
A public manager invite would let anyone who obtains it create manager accounts
and alter the same task data. Keep manager registration private. Do not publish
a shared manager invitation or credentials. Ordinary visitors can register as
team members, but they will not see a populated manager demo unless sample data
and a safe read-only demo mode are added.

For local Compose setup, migrations, health checks, and configuration details,
see the root `docker-compose.yml` and `.env.example`.


## Uptime and operational reliability

The hourly GitHub Actions check in `.github/workflows/uptime.yml` calls the API health endpoint and retries to allow for a Render cold start. A failed check appears as a failed Actions run; no email or chat notification destination is configured. On Render Free, this scheduled request may wake the service and the service can still sleep again after inactivity.

The frontend task-list request has a 65-second limit and shows a retryable message when the API is unreachable or too slow. That allows the roughly one-minute Free service cold start but keeps the interface from spinning forever.

## Database durability and backups

Render documents that Free web services spin down after 15 minutes without inbound traffic and take about a minute to start again. Free Render Postgres expires 30 days after creation. These limits make the current setup suitable for a preview, not dependable production storage. Upgrade to a durable database plan before relying on user records or task data.

Before production use:

1. Enable the database provider's encrypted automated backups and retention policy.
2. Keep an encrypted backup in a private storage account separate from the app account.
3. Rehearse restore into a non-production database and record the recovery steps.
4. Before a manual export, obtain the database connection string privately and use `pg_dump --format=custom --no-owner --no-acl "$DATABASE_URL" > workwise.dump`.
5. Encrypt the dump before moving it to private storage; never commit it, attach it to a public GitHub Actions artifact, or put credentials in the repo.
6. Remove temporary local dump files after the encrypted copy is verified.

No backup destination or database secret is configured in this repository, so automated database export remains disabled. Choose a private backup provider and configure its credentials in a protected environment before enabling automation.
