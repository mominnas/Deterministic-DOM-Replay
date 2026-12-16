# Deterministic DOM Replay & Visual Regression Workbench

A self-hosted, offline-first session recorder and visual regression workbench inspired by rrweb and Chromatic, built with TypeScript, Node.js 22, PostgreSQL, Redis, React, and Playwright.

## Architecture Overview

This monorepo uses npm workspaces under `packages/*`:

| Package | Name | Role |
| --- | --- | --- |
| `packages/shared` | `@dom-replay/shared` | Shared TypeScript contracts and Zod schemas (`DomNodeSnapshot`, `MutationEvent`, `RecordedSession`, `CheckpointMarker`, `VisualDiffReport`) |
| `packages/server` | `@dom-replay/server` | Fastify API server, PostgreSQL migrations & pool (`pg`), Redis client (`ioredis`), health endpoint, and API route stubs |
| `packages/recorder` | `@dom-replay/recorder` | Browser DOM recorder interface stub (`DomRecorder`) and deterministic node-ID registry |
| `packages/web` | `@dom-replay/web` | React + Vite Workbench UI shell with Sessions, Replay Viewer, and Visual Diffs tabs plus live `/health` status |
| `packages/demo-app` | `@dom-replay/demo-app` | Self-contained, deterministic React + Vite task board & metrics dashboard used as the offline recording target |

### Data Flow (Target Architecture)

```text
[demo-app + @dom-replay/recorder]
        │  JSONB event chunks + checkpoints
        ▼
[@dom-replay/server (Fastify)] ──► PostgreSQL (sessions, chunks, checkpoints, diff_jobs)
        │                      └──► Redis (diff job queue / status pub-sub)
        ▼
[@dom-replay/web (Workbench UI)] ◄── Sandbox Replay & Pixel Diff Artifacts (pngjs + pixelmatch)
```

## Offline Linux Setup (Ubuntu / Debian)

This project runs natively on Linux with **no Docker**, **no GPU**, and **no external network calls**.

### 1. Prerequisites

- Node.js 22+ and npm
- PostgreSQL 15+
- Redis 7+
- System Chrome (`/usr/bin/google-chrome`) or Chromium (`/usr/bin/chromium`)

### 2. Start Local PostgreSQL and Redis

```bash
# Start local services
sudo systemctl start postgresql redis-server

# Create the local database (default user/password matches DATABASE_URL default)
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'postgres';"
sudo -u postgres createdb dom_replay
```

Default environment variables (override via `.env` or shell environment):

- `DATABASE_URL=postgres://postgres:postgres@localhost:5432/dom_replay`
- `REDIS_URL=redis://127.0.0.1:6379`
- `PORT=4000`
- `HOST=127.0.0.1`

### 3. Install, Migrate, Build, and Test

```bash
# Install dependencies without downloading Playwright browsers
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install

# Apply PostgreSQL migrations (idempotent)
npm run db:migrate

# Build all workspace packages
npm run build

# Run unit tests (Vitest + JSDOM)
npm test

# Run local Playwright smoke test against system Chrome
npm run test:e2e
```

### 4. Local Development

Run all services together:

```bash
npm run dev
```

Or run individual workspaces:

- API Server: `npm run dev:server` (`http://127.0.0.1:4000`)
- Workbench UI: `npm run dev:web` (`http://127.0.0.1:5173`)
- Synthetic Demo App: `npm run dev:demo` (`http://127.0.0.1:5174`)

## Milestone Roadmap

- **Milestone 0 (Current — Foundation)**: Monorepo scaffolding, Zod contracts, PostgreSQL schema + migration runner, Redis & PG health checks, recorder interface stub, Workbench UI shell, deterministic demo app, and Vitest + Playwright smoke tests.
- **Milestone 1 — DOM Mutation Recorder & Ingestion**: Full DOM snapshot serializer, `MutationObserver` + scroll/viewport capture, batched chunk ingestion (`POST /api/sessions`), and checkpoint marking.
- **Milestone 2 — Deterministic Sandboxed Replay**: Isolated `<iframe>` DOM reconstruction, event timeline scrubber, playback speed controls, and checkpoint jump navigation in `@dom-replay/web`.
- **Milestone 3 — Headless Visual Diff Engine**: Redis-backed diff worker rendering baseline vs. candidate checkpoints in system Chrome, computing pixel diffs with `pngjs` + `pixelmatch`, and storing diff artifacts.
- **Milestone 4 — Visual Regression Review Workflow**: Side-by-side / overlay / slider diff inspector, threshold gating, and build comparison summaries.

## License

MIT — see [LICENSE](./LICENSE).
