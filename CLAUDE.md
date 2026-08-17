# PR Review Bot

GitHub App que revisa PRs automáticamente usando Claude AI.

## Estructura del monorepo

- `apps/api/` — Express server: recibe webhooks de GitHub y sirve la API del dashboard
- `apps/worker/` — BullMQ worker: procesa reviews de forma asíncrona
- `apps/dashboard/` — React frontend: visualiza historial de reviews
- `packages/shared/` — Tipos TypeScript compartidos entre apps

## Stack

- Node.js 20 + TypeScript
- Express (API y webhooks)
- BullMQ + Redis (cola async)
- @octokit/app (GitHub App auth con JWT + installation tokens)
- @anthropic-ai/sdk (Claude API)
- PostgreSQL (logs de reviews)
- Docker Compose (desarrollo local)
- Railway (producción — un servicio por app)

## Levantar el proyecto

```bash
docker compose up        # levanta todo
docker compose up api    # solo el api
docker compose logs -f worker  # logs del worker
```

## Reglas del proyecto

- NUNCA hardcodear secrets — siempre process.env
- Todo webhook se valida con X-Hub-Signature-256 antes de procesarse
- Jobs idempotentes — clave única: {owner}/{repo}#{pr_number}
- Antes de postear comentario verificar que el bot no comentó antes
- Reintentos con backoff exponencial en BullMQ

## Variables de entorno

Ver `.env.example` para la lista completa.

## Skills disponibles

- `/review-arch` — revisa decisiones de arquitectura

## Plan de desarrollo

### Día 1 — GitHub App auth

Crear la GitHub App en GitHub, configurar webhooks, implementar
validación de firma X-Hub-Signature-256, auth con JWT + installation tokens.

### Día 2 — Cola y worker

Levantar BullMQ, implementar worker que consume jobs,
manejo de reintentos y idempotencia.

### Día 3 — Integración Claude

Armar prompt con el diff del PR, conectar API de Claude,
postear comentario de vuelta en GitHub.

### Día 4 — Dashboard + PostgreSQL

Schema de base de datos para logs, Express API,
frontend básico en React.

### Día 5 — Deploy Railway

Configurar 3 servicios, variables de entorno, URL pública para webhook.

## Decisiones tomadas

- Monorepo con npm workspaces
- Procesos separados: api y worker como servicios independientes
- Docker Compose para desarrollo local
- Railway para producción
- TypeScript estricto en todas las apps
