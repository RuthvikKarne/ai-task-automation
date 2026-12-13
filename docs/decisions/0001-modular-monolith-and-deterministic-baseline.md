# ADR 0001: Keep a modular monolith and make assignment deterministic first

- **Status:** Accepted
- **Date:** 2026-12-14

## Context

The repository already has a Spring Boot API, React client, PostgreSQL persistence, authentication, and task concepts. Its previous task creation path called an LLM and automatically assigned work based on a score that was labeled confidence. There was no evaluation evidence, approval workflow, or robust hard-constraint model.

## Decision

Keep the Spring Boot application as a modular monolith. Create tasks without assignment, generate deterministic eligible recommendations, and require a manager to approve. The current baseline uses explicit skill tokens and an active-task cap. The LLM is not part of the ranking path.

## Consequences

- Existing application structure and persistence are reused.
- Recommendation output is reproducible and inspectable without an API key.
- Current skill and capacity fields are coarse; availability calendars, proficiency, dependencies, and semantic equivalence remain future work.
- The local schema uses reviewed Flyway migrations and Hibernate validation.
- Optional embedding ranking and batch optimization were later added as a portfolio implementation. They remain experimental until evaluated with a real model and independently labeled scenarios; see ADR 0002.
