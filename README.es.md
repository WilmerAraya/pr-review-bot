# PR Review Bot

GitHub App que revisa Pull Requests automáticamente usando IA (Claude, DeepSeek o Gemini, intercambiables en runtime) y postea el resultado como comentario en el PR. Incluye un dashboard con el historial completo de reviews.

> This project is also documented in [English](README.md).

> 🤖 Este proyecto fue construido con la asistencia de [Claude Code](https://claude.com/claude-code) (Anthropic) — el código, la arquitectura y este mismo README se armaron en colaboración con la IA, no solo el código que el bot termina revisando.

![Dashboard](docs/screenshots/dashboard.png)

## Cómo funciona

```
GitHub (webhook) ──▶ api (Express)
                        │ valida firma HMAC (X-Hub-Signature-256)
                        │ encola el job
                        ▼
                    Redis (BullMQ)
                        │
                        ▼
                    worker ──▶ GitHub API (trae el diff del PR)
                        │
                        ▼
                    IA (Claude / DeepSeek / Gemini)
                        │
                        ▼
                    GitHub API (postea/edita el comentario)
                        │
                        ▼
                    PostgreSQL (log de la review)
                        ▲
                        │
                    api ──▶ dashboard (React)
```

- **api**: recibe el webhook de GitHub, valida la firma, y solo encola — responde en milisegundos. También expone `GET /api/reviews` para el dashboard.
- **worker**: consume la cola, trae el diff del PR, llama a la IA configurada, postea el comentario, y guarda un log de cada intento en Postgres.
- **dashboard**: tabla con el historial de reviews (filtrable por estado, con el detalle de cada una).

### Arquitectura intercambiable (Clean Architecture / Ports & Adapters)

El worker no depende de un proveedor de IA específico — depende de una interfaz (`PRReviewer`). Cambiar de modelo es agregar un archivo, no reescribir lógica:

```
apps/worker/src/review/
  PRReviewer.ts              ← el contrato (port)
  reviewer.ts                ← factory: elige el adapter según REVIEW_PROVIDER
  adapters/
    ClaudeReviewer.ts        ← @anthropic-ai/sdk
    DeepSeekReviewer.ts      ← mismo SDK, proxy compatible con Anthropic
    GeminiReviewer.ts        ← SDK de OpenAI (Gemini es compatible con ese formato)
```

Los tres adapters fueron probados end-to-end contra sus APIs reales.

## Capturas

| Tabla de reviews | Detalle en modal |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Detalle](docs/screenshots/dashboard-detail.png) |

Comentario posteado por el bot en un PR real:

![Comentario en GitHub](docs/screenshots/github-comment.png)

## Stack

- Node.js 20 + TypeScript estricto, monorepo con npm workspaces
- Express (webhooks + API del dashboard)
- BullMQ + Redis (cola async)
- `@octokit/app` (auth de GitHub App: JWT + installation tokens)
- `@anthropic-ai/sdk` / SDK de OpenAI (Claude, DeepSeek, Gemini)
- PostgreSQL (log de reviews) con migraciones propias (sin ORM)
- React 19 + Vite 8 + Tailwind CSS 4 + shadcn/ui (dashboard, con modo claro/oscuro e i18n español/inglés vía react-i18next)
- Docker Compose (todo el stack local)

## Cómo correrlo

### 1. Requisitos

- Docker + Docker Compose
- Una GitHub App propia (ver más abajo) con su private key
- Al menos una API key de IA: Anthropic, DeepSeek o Gemini

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Completá `.env` con:
- `GITHUB_APP_ID`, `GITHUB_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET` (de tu GitHub App — ver abajo)
- La API key del proveedor de IA que quieras usar, y `REVIEW_PROVIDER` con ese nombre (`claude`, `deepseek` o `gemini`)

Ver la lista completa de variables comentada en [`.env.example`](.env.example).

### 3. Levantar todo

```bash
docker compose up --build
```

Esto levanta 5 servicios:

| Servicio | Puerto | Qué es |
|---|---|---|
| `api` | 3000 | Express: webhooks + API del dashboard |
| `worker` | — | consume la cola, no expone puerto |
| `dashboard` | 5173 | React (Vite dev server) |
| `redis` | 6379 | cola BullMQ |
| `postgres` | 5432 | log de reviews |

Abrí `http://localhost:5173` para el dashboard.

### 4. Crear tu GitHub App

La app tiene que existir en GitHub para poder recibir webhooks reales:

1. GitHub → Settings → Developer settings → **GitHub Apps** → **New GitHub App**
2. Webhook activo, apuntando a `https://<tu-túnel-o-dominio>/webhooks/github` (en desarrollo local necesitás un túnel — `ngrok`, `smee.io`, o el forwarding de puertos de VS Code)
3. Generá un webhook secret → `GITHUB_WEBHOOK_SECRET`
4. Permisos: `Pull requests: Read & write`, `Contents: Read-only`, `Issues: Read-only`
5. Eventos: `Pull request`, `Issue comment`
6. Generá una private key (`.pem`) → pasala a `GITHUB_PRIVATE_KEY` en una sola línea, con los saltos de línea reemplazados por `\n` literales
7. Instalá la App en un repo de prueba

## Reglas del proyecto

- Nunca hardcodear secrets — siempre `process.env`
- Todo webhook se valida con `X-Hub-Signature-256` antes de procesarse (HMAC-SHA256 + comparación segura contra timing attacks)
- Jobs idempotentes por `{owner}/{repo}#{pr_number}` — un PR reenviado no duplica trabajo
- Antes de postear un comentario, se verifica si el bot ya comentó antes en ese PR (edita en vez de duplicar)
- Reintentos con backoff exponencial en BullMQ

## Estructura del monorepo

```
apps/
  api/         Express: webhooks + API REST del dashboard
  worker/      BullMQ worker: procesa reviews de forma asíncrona
  dashboard/   React + Vite: historial de reviews
packages/
  shared/      Tipos compartidos entre api y worker (contrato de la cola)
  db/          Pool de Postgres, migraciones, y repository de reviews
```

## Estado del proyecto

Desarrollado en 5 días, cada uno con su propio commit, en pair-programming con Claude Code: planificando cada día, revisando cada decisión de arquitectura, y probando todo end-to-end contra servicios reales (GitHub, Anthropic, DeepSeek, Gemini) antes de darlo por terminado.

1. **GitHub App auth** — validación de firma de webhook, JWT + installation tokens
2. **Cola y worker** — BullMQ con idempotencia y reintentos, arquitectura clean (port/adapter/factory)
3. **Integración con IA** — tres proveedores intercambiables (Claude/DeepSeek/Gemini), traer diff, postear comentario
4. **Dashboard + PostgreSQL** — log de reviews, API REST, frontend
5. **Documentación** — este README (el deploy a un servicio pago quedó fuera de alcance a propósito; correr local + Docker Compose cubre el objetivo de mostrar el proyecto funcionando)

## Roadmap

Ideas para seguir, todavía no implementadas:

- **Personalización del bot por repo desde el dashboard** — hoy el prompt que usa la IA es fijo e igual para todos los repos (`apps/worker/src/review/prompt.ts`). La idea es permitir que cada repo tenga su propia configuración: instrucciones custom (convenciones del equipo, qué reportar o ignorar, contexto de negocio), y opcionalmente su propio proveedor/modelo. Encajaría como una tabla `repo_configs` (owner/repo, instrucciones, proveedor, activado/desactivado) que el worker consulta antes de armar el prompt — el `PRReviewer` (port) no cambia, solo se enriquece el input antes de llegar a él, igual que ya separamos "quién revisa" de "cómo se revisa".
- **Login con GitHub + pantalla de repos** — requisito del punto anterior: en cuanto el dashboard deja de ser de solo lectura, hace falta saber quién tiene permiso de editar la config de qué repo. Se resolvería con OAuth de GitHub (la sección "Identifying and authorizing users" de la GitHub App, que hoy queda sin usar a propósito) — GitHub ya es la fuente de verdad de permisos, no hace falta un sistema de usuarios propio. El dashboard sumaría una pantalla de "tus repos" (via la installation del usuario logueado) como entrada a la config de cada uno.
- **Soporte para GitLab** — el mismo patrón de ports & adapters que ya se usa para los proveedores de IA aplica un nivel más arriba, a la plataforma de control de versiones en sí. Hoy `apps/worker/src/github/` y el manejo de webhooks en `apps/api` son específicos de GitHub: auth de GitHub App (JWT + installation tokens), verificación HMAC con `X-Hub-Signature-256`, y la forma de la API REST de GitHub para diffs y comentarios. Agregar GitLab implicaría introducir un port `ScmProvider` (validar webhook, traer el diff del merge request, postear/editar comentario — el equivalente de lo que hace `PRReviewer` pero para el merge request) con un adapter `GitHubProvider` que envuelva lo que ya existe y un adapter `GitLabProvider` nuevo debajo (la auth de webhooks de GitLab es un header con token estático en vez de HMAC, y los merge requests no son pull requests a nivel de API, pero ambos colapsan a la misma forma normalizada una vez que pasan por el adapter). El `api` elegiría el adapter según los headers del webhook (`X-GitHub-Event` vs `X-Gitlab-Event`); el payload de la cola y el use case del worker no necesitarían saber qué plataforma disparó el evento.
- **Por qué se dejaron afuera de la v1**: los tres se descartaron a propósito para esta versión. El login + config por repo agrega complejidad real de auth — sesiones, OAuth de GitHub, chequeos de permisos — antes de haber validado el loop central (webhook → review con IA → comentario) de punta a punta; el soporte de GitLab es pura amplitud sin agregar profundidad nueva, mejor sumarlo una vez que el camino de GitHub tenga uso real del cual aprender. Priorizar un pipeline funcionando, de una sola plataforma, de solo lectura, fue la apuesta de mayor prioridad — el resto vale la pena construirlo cuando haya algo real que generalizar.
