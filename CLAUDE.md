# PR Review Bot

GitHub App that automatically reviews PRs using AI (Claude, DeepSeek, or Gemini — swappable via config).

## Monorepo structure

- `apps/api/` — Express server: receives GitHub webhooks and serves the dashboard API
- `apps/worker/` — BullMQ worker: processes reviews asynchronously
- `apps/dashboard/` — React frontend: displays review history
- `packages/shared/` — TypeScript types shared between api and worker (the queue job contract)
- `packages/db/` — Postgres pool, hand-written migrations, and the reviews repository

## Stack

- Node.js 20 + strict TypeScript
- Express (API and webhooks)
- BullMQ + Redis (async queue)
- `@octokit/app` (GitHub App auth: JWT + installation tokens)
- `@anthropic-ai/sdk` / OpenAI SDK (Claude, DeepSeek, Gemini — see `apps/worker/src/review/`)
- PostgreSQL (review logs), migrations applied by the api on startup, no ORM
- React 19 + Vite 8 + Tailwind CSS 4 + shadcn/ui (dashboard), react-i18next (ES/EN)
- Docker Compose (the only deployment target — see "Decisions made" below)

## Running the project

```bash
docker compose up --build   # brings up all 5 services
docker compose up api       # just the api
docker compose logs -f worker  # worker logs
```

## Project rules

- NEVER hardcode secrets — always `process.env`
- Every webhook is verified with `X-Hub-Signature-256` before being processed
- Jobs are idempotent — unique key: `{owner}/{repo}#{pr_number}`
- Before posting a comment, check whether the bot already commented on that PR (edit instead of duplicating)
- Exponential backoff retries in BullMQ

## Environment variables

See `.env.example` for the full, commented list.

## Available skills

- `next-step` — continue with the next step of the development plan below (`.claude/skills/next-step/`)

## Development plan

### Day 1 — GitHub App auth

Create the GitHub App on GitHub, configure webhooks, implement
`X-Hub-Signature-256` signature verification, JWT + installation token auth.

### Day 2 — Queue and worker

Set up BullMQ, implement the worker that consumes jobs,
retry handling and idempotency.

### Day 3 — AI integration

Build the prompt from the PR diff, connect to the AI provider's API,
post the comment back on GitHub. Ended up supporting three
swappable providers (Claude, DeepSeek, Gemini) behind one interface
(`PRReviewer`) instead of just Claude — see `apps/worker/src/review/`.

### Day 4 — Dashboard + PostgreSQL

Database schema for logs, Express API, React frontend.

### Day 5 — Documentation

Originally planned as a Railway deploy; descoped in favor of thorough
documentation (README with architecture, setup, and screenshots) —
see "Decisions made" below for why.

## Decisions made

- Monorepo with npm workspaces
- Separate processes: api and worker as independent services
- Docker Compose for local development
- **No paid production deployment.** A Railway deploy was scoped for Day 5 but
  cut deliberately: this is a portfolio/learning project, not a service with
  real users, so paying to keep it always-on wasn't worth it. Running the full
  stack locally via Docker Compose, documented with a proper README and
  screenshots, meets the actual goal — showing the project working end-to-end.
- Strict TypeScript across all apps
- Clean Architecture (ports & adapters) for the AI review step: the worker
  depends on the `PRReviewer` interface, never on a concrete provider —
  adding a new AI provider means adding one adapter file, not touching the
  use case
