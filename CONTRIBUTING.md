# Contributing

Thanks for helping improve WorkWise AI.

## Local checks

- Backend: from `backend`, run `bash ./mvnw test` (Windows PowerShell: `./mvnw.cmd test`).
- Frontend: from `Frontend/jobautomation`, run `npm ci`, `npm run lint`, and `npm run build`.
- Do not commit secrets, real employee data, generated evaluation outputs without their source dataset, or build artifacts.
- Add tests for changes to recommendation constraints, authorization, persistence, and user-visible flows.
- Keep synthetic results clearly labeled and reproducible. Never describe model scores as completion probabilities without calibration evidence.

## Pull requests

Describe the business behavior changed, list data/schema effects, include test output, and note remaining limitations. Database changes must use additive, reviewed Flyway migrations and include a safe upgrade path for existing records.
