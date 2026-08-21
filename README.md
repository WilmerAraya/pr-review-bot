# PR Review Bot

A GitHub App that automatically reviews Pull Requests using AI (Claude, DeepSeek, or Gemini — swappable at runtime) and posts the result as a PR comment. Includes a dashboard with the full review history.

> Este proyecto también está documentado en [Español](README.es.md).

> 🤖 This project was built with the assistance of [Claude Code](https://claude.com/claude-code) (Anthropic) — the code, the architecture, and this README were put together in collaboration with the AI, not just the code the bot ends up reviewing.

![Dashboard](docs/screenshots/dashboard.png)

## How it works

```
GitHub (webhook) ──▶ api (Express)
                        │ verifies HMAC signature (X-Hub-Signature-256)
                        │ enqueues the job
                        ▼
                    Redis (BullMQ)
                        │
                        ▼
                    worker ──▶ GitHub API (fetches the PR diff)
                        │
                        ▼
                    AI (Claude / DeepSeek / Gemini)
                        │
                        ▼
                    GitHub API (posts/edits the comment)
                        │
                        ▼
                    PostgreSQL (review log)
                        ▲
                        │
                    api ──▶ dashboard (React)
```

- **api**: receives the GitHub webhook, verifies the signature, and only enqueues — responds in milliseconds. Also exposes `GET /api/reviews` for the dashboard.
- **worker**: consumes the queue, fetches the PR diff, calls the configured AI provider, posts the comment, and logs every attempt to Postgres.
- **dashboard**: table of the review history (filterable by status, with a detail view for each entry).

### Swappable architecture (Clean Architecture / Ports & Adapters)

The worker doesn't depend on a specific AI provider — it depends on an interface (`PRReviewer`). Switching models means adding a file, not rewriting logic:

```
apps/worker/src/review/
  PRReviewer.ts              ← the contract (port)
  reviewer.ts                ← factory: picks the adapter based on REVIEW_PROVIDER
  adapters/
    ClaudeReviewer.ts        ← @anthropic-ai/sdk
    DeepSeekReviewer.ts      ← same SDK, Anthropic-compatible proxy
    GeminiReviewer.ts        ← OpenAI SDK (Gemini is compatible with that format)
```

All three adapters were tested end-to-end against their real APIs.

## Screenshots

| Review table                                 | Detail modal                                     |
| -------------------------------------------- | ------------------------------------------------ |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Detail](docs/screenshots/dashboard-detail.png) |

Comment posted by the bot on a real PR:

![GitHub comment](docs/screenshots/github-comment.png)

## Stack

- Node.js 20 + strict TypeScript, npm workspaces monorepo
- Express (webhooks + dashboard API)
- BullMQ + Redis (async queue)
- `@octokit/app` (GitHub App auth: JWT + installation tokens)
- `@anthropic-ai/sdk` / OpenAI SDK (Claude, DeepSeek, Gemini)
- PostgreSQL (review log) with hand-written migrations (no ORM)
- React 19 + Vite 8 + Tailwind CSS 4 + shadcn/ui (dashboard, with light/dark mode and Spanish/English i18n via react-i18next)
- Docker Compose (full stack, local)

## Running it

### 1. Requirements

- Docker + Docker Compose
- Your own GitHub App (see below) with its private key
- At least one AI provider API key: Anthropic, DeepSeek, or Gemini

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in `.env` with:

- `GITHUB_APP_ID`, `GITHUB_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET` (from your GitHub App — see below)
- The API key for whichever AI provider you want to use, and `REVIEW_PROVIDER` set to its name (`claude`, `deepseek`, or `gemini`)

See the full commented list of variables in [`.env.example`](.env.example).

### 3. Start everything

```bash
docker compose up --build
```

This brings up 5 services:

| Service     | Port | What it is                          |
| ----------- | ---- | ----------------------------------- |
| `api`       | 3000 | Express: webhooks + dashboard API   |
| `worker`    | —    | consumes the queue, no exposed port |
| `dashboard` | 5173 | React (Vite dev server)             |
| `redis`     | 6379 | BullMQ queue                        |
| `postgres`  | 5432 | review log                          |

Open `http://localhost:5173` for the dashboard.

### 4. Create your GitHub App

The app needs to exist on GitHub in order to receive real webhooks:

1. GitHub → Settings → Developer settings → **GitHub Apps** → **New GitHub App**
2. Active webhook, pointing to `https://<your-tunnel-or-domain>/webhooks/github` (in local development you need a tunnel — `ngrok`, `smee.io`, or VS Code's port forwarding)
3. Generate a webhook secret → `GITHUB_WEBHOOK_SECRET`
4. Permissions: `Pull requests: Read & write`, `Contents: Read-only`, `Issues: Read-only`
5. Events: `Pull request`, `Issue comment`
6. Generate a private key (`.pem`) → put it in `GITHUB_PRIVATE_KEY` on a single line, with newlines replaced by literal `\n`
7. Install the App on a test repo

## Project rules

- Never hardcode secrets — always `process.env`
- Every webhook is verified with `X-Hub-Signature-256` before being processed (HMAC-SHA256 + timing-safe comparison)
- Jobs are idempotent, keyed by `{owner}/{repo}#{pr_number}` — a re-delivered webhook doesn't duplicate work
- Before posting a comment, the bot checks whether it already commented on that PR (edits instead of duplicating)
- Exponential backoff retries in BullMQ

## Monorepo structure

```
apps/
  api/         Express: webhooks + dashboard REST API
  worker/      BullMQ worker: processes reviews asynchronously
  dashboard/   React + Vite: review history
packages/
  shared/      Types shared between api and worker (the queue contract)
  db/          Postgres pool, migrations, and the reviews repository
```

## Project status

Built over 5 days, each with its own commit, pair-programming with Claude Code: planning each day, reviewing every architecture decision, and testing everything end-to-end against real services (GitHub, Anthropic, DeepSeek, Gemini) before calling it done.

1. **GitHub App auth** — webhook signature verification, JWT + installation tokens
2. **Queue and worker** — BullMQ with idempotency and retries, clean architecture (port/adapter/factory)
3. **AI integration** — three swappable providers (Claude/DeepSeek/Gemini), diff fetching, comment posting
4. **Dashboard + PostgreSQL** — review log, REST API, frontend
5. **Documentation** — this README (deploying to a paid service was deliberately left out of scope; running locally with Docker Compose covers the goal of showing the project working end-to-end)

## Roadmap

Ideas for later, not implemented yet:

- **Per-repo bot customization from the dashboard** — right now the prompt the AI uses is fixed and identical across every repo (`apps/worker/src/review/prompt.ts`). The idea is to let each repo carry its own configuration: custom instructions (team conventions, what to flag or ignore, business context), and optionally its own provider/model. This would fit as a `repo_configs` table (owner/repo, instructions, provider, enabled) that the worker looks up before building the prompt — the `PRReviewer` port doesn't change; the input just gets enriched before it reaches it, the same separation already used between "who reviews" and "how it reviews."
- **GitHub login + a repos screen** — a prerequisite for the item above: the moment the dashboard stops being read-only, something has to know who's allowed to edit which repo's config. GitHub OAuth solves this (the GitHub App's "Identifying and authorizing users" section, deliberately left unused today) — GitHub is already the source of truth for permissions, so there's no need for a separate user system. The dashboard would gain a "your repos" screen (via the logged-in user's installations) as the entry point into each repo's config.
- **GitLab support** — the same ports & adapters pattern already used for the AI providers applies one layer up, to the source-control platform itself. Today `apps/worker/src/github/` and the webhook handling in `apps/api` are GitHub-specific: GitHub App auth (JWT + installation tokens), `X-Hub-Signature-256` HMAC verification, and the GitHub REST API shape for diffs and comments. Adding GitLab means introducing a `ScmProvider` port (verify webhook, fetch merge-request diff, post/edit comment — the merge-request equivalent of `PRReviewer`'s job) with a `GitHubProvider` adapter wrapping what already exists and a new `GitLabProvider` adapter underneath it (GitLab's webhook auth is a static token header rather than HMAC, and merge requests aren't pull requests API-wise, but both collapse to the same normalized shape once past the adapter). The `api` would pick the adapter per request from the webhook headers (`X-GitHub-Event` vs `X-Gitlab-Event`); the queue payload and the worker's use case wouldn't need to know which platform triggered them.
- **Why these were left out of v1**: all three were deliberately cut for this version. Auth (login + per-repo config) adds real complexity — sessions, GitHub OAuth, permission checks — before the core loop (webhook → AI review → comment) had even been validated end-to-end; GitLab support is pure breadth with no new depth, better added once the GitHub path has real usage to learn from. Shipping a working, single-platform, read-only pipeline first was the higher-priority bet — the rest is worth building once there's something real to generalize from.
