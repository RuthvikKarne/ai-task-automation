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
