# AGENTS.md

Project rules and operational constraints for coding agents working in this repository.

## Runtime & Environment Constraints

- **Target OS & Runtime**: Ubuntu/Debian Linux with Node.js 22 (npm workspaces), local PostgreSQL, local Redis, and pre-installed system Chrome/Chromium.
- **Strictly Offline**: No external network calls at runtime, no external CDNs, fonts, or telemetry. All UI apps and tests must run fully offline.
- **No Docker**: Do not introduce Dockerfiles, `docker-compose.yml`, or container-dependent test harnesses. Services run directly against local PostgreSQL and Redis installations.
- **No GPU**: Headless browser runs and image processing must work on CPU-only Linux machines (pass GPU-free flags where appropriate).
- **Pure-JS Packages Only**: Avoid npm packages with native C++ bindings or `node-gyp` build steps (e.g., no `sharp`, `canvas`, `better-sqlite3`, `re2`). Stick to pure JavaScript/TypeScript packages such as `fastify`, `pg`, `ioredis`, `zod`, `pngjs`, `pixelmatch`, `react`, `vite`, `vitest`, `jsdom`, and `@playwright/test`.
- **Playwright Browser Policy**: Always install dependencies with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` and never download Playwright-managed browsers. Playwright is configured in `playwright.config.ts` to use system Chrome (`channel: "chrome"` with Linux binary fallbacks `/usr/bin/google-chrome` and `/usr/bin/chromium`).

## Monorepo Conventions

- Keep shared domain types and Zod schemas in `packages/shared` (`@dom-replay/shared`) as the single source of truth.
- Build `@dom-replay/shared` before downstream packages (`npm run build` enforces workspace order).
- Maintain strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) extending `tsconfig.base.json`.
- Keep `packages/demo-app` deterministic (no random data, no wall-clock jitter on initial render, no external assets) so visual regression tests remain reproducible.
- Run `npm run build` and `npm test` after every change before finishing.
