# Security policy

This repository is an early portfolio project and is not advertised as production-ready.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting or security advisory feature for this repository. Do not include employee or credential data in a report. For urgent account or secret exposure, revoke the affected token/credential first, then report the issue privately.

## Deployment guidance

- Never use a checked-in or example secret as a deployed secret.
- Generate a random JWT secret of at least 32 UTF-8 bytes and store it in a secret manager.
- Treat the manager invitation as a credential; share only with intended managers and rotate it after use.
- Use synthetic employee profiles in demos and evaluation.
- Restrict database, actuator, and API network access to the application.
