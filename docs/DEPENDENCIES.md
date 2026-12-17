# Dependency Inventory

A per-workspace catalogue of every **direct** dependency this monorepo declares,
why each one is here, and the policy for keeping them current. Transitive
packages are not listed individually — they are pinned exhaustively in the
lockfiles and audited in CI (see [Audit status](#audit-status)).

This file is checked in CI. `npm run check:deps` fails the build if a workspace
declares a direct dependency that is not documented here, so the inventory
cannot silently drift from the manifests.

## How to reproduce every number here

```bash
npm ci                                   # install from the committed lockfiles
npm ls --workspace backend --depth=0     # direct dependencies of one workspace
npm ls --workspace frontend --depth=0
npm ls --workspace packages/sdk --depth=0
npm outdated                             # drift against the registry (see snapshot below)
npm run check:lockfiles                  # resolved-package counts, printed per lockfile
npm audit --audit-level=high             # vulnerability gate (CI runs this per workspace)
```

## At a glance

| Workspace | Package | Runtime deps | Dev deps | Resolved packages in its lockfile |
| :--- | :--- | ---: | ---: | ---: |
| `/` (root) | `highflow-root` (private orchestrator) | 0 | 1 | 663 — `package-lock.json` (the whole hoisted tree) |
| `/backend` | `highflow-backend` (Express API) | 15 | 19 | 578 — `backend/package-lock.json` |
| `/frontend` | `highflow-frontend` (React + Vite dashboard) | 3 | 7 | 72 — `frontend/package-lock.json` |
| `/packages/sdk` | `@highflow/sdk` (published client) | **0** | 9 | 377 — `packages/sdk/package-lock.json` |

Each workspace keeps a **standalone lockfile** in addition to its entry in the
root lockfile, because the Docker images and the published SDK build from a
single workspace directory. `npm run check:lockfiles` proves every copy still
agrees with its `package.json`.

The published `@highflow/sdk` has **zero runtime dependencies** — it ships only a
`dependencies`-free `package.json`, so a consumer installs nothing transitive.
Its 377-package lockfile is entirely `devDependencies` for building and testing
the package in isolation.

---

## `/` — root workspace orchestrator

Private (`"private": true`), never published. Holds only the tool that runs the
other workspaces' dev servers together.

### Dev dependencies

| Package | Range | Role |
| :--- | :--- | :--- |
| `concurrently` | `^9.1.2` | Runs `npm run dev:backend` and `npm run dev:frontend` in one terminal (`npm run dev`). |

---

## `/backend` — `highflow-backend`

Production Express service. Runtime dependencies are kept deliberately small. The
default persistence layer is in-memory behind ports; `pg` is present for the
opt-in Postgres adapters, which are wired only when `DATABASE_URL` is set.

### Runtime dependencies

| Package | Range | Role |
| :--- | :--- | :--- |
| `express` | `^5.2.1` | HTTP framework for the REST API and webhook receiver. |
| `helmet` | `^8.3.0` | Security response headers. |
| `cors` | `^2.8.6` | CORS allowlist enforcement. |
| `express-rate-limit` | `^8.6.2` | Per-window request throttling. |
| `zod` | `^4.4.3` | Schema validation at every route and webhook boundary. |
| `tsyringe` | `^4.10.0` | Dependency-injection container that wires ports to adapters. |
| `reflect-metadata` | `^0.2.2` | Decorator metadata runtime that `tsyringe` requires. |
| `jsonwebtoken` | `^9.0.3` | Signs and verifies access / refresh JWTs. |
| `pg` | `^8.23.0` | PostgreSQL driver behind `PgSqlClient`; used only by the opt-in Postgres repository adapters. |
| `bcryptjs` | `^3.0.3` | Password hashing for the auth module. |
| `uuid` | `^14.0.2` | Identifiers for events, API keys, DLQ entries. |
| `pino` | `^10.3.1` | Structured JSON logger. |
| `pino-pretty` | `^13.1.3` | Human-readable log formatting in development. |
| `dotenv` | `^17.4.2` | Loads `backend/.env` when the service runs (never in tests). |
| `swagger-jsdoc` | `6.2.8` | Builds the OpenAPI 3.0 spec from JSDoc annotations. Pinned (not `^6.3.0`): 6.3.0 pulls `glob` 11 with two moderate advisories and no patched release; 6.2.8 is the version `npm audit` recommends. |
| `swagger-ui-express` | `^5.0.1` | Serves the interactive Swagger UI at `/api/v1/docs`. |

### Dev dependencies

| Package | Range | Role |
| :--- | :--- | :--- |
| `typescript` | `^5.7.2` | Compiler for the build and `tsc --noEmit` typecheck. |
| `tsx` | `^4.19.2` | Runs TypeScript directly for `npm run dev` and the seed script. |
| `jest` | `^29.7.0` | Test runner. |
| `ts-jest` | `^29.2.5` | TypeScript transform for Jest. |
| `supertest` | `^7.0.0` | Drives the real Express app over HTTP in integration tests. |
| `pg-mem` | `^3.0.14` | In-memory PostgreSQL engine; the Postgres adapters' contract tests run their real SQL against it, offline. |
| `eslint` | `^9.18.0` | Linter. |
| `@eslint/js` | `^9.18.0` | ESLint's recommended rule set. |
| `typescript-eslint` | `^8.20.0` | TypeScript rules and parser for ESLint. |
| `prettier` | `^3.4.2` | Formatter (`npm run format`). |
| `@types/node` | `^22.10.2` | Node type definitions, pinned to the runtime line (see policy). |
| `@types/pg` | `^8.23.1` | Type definitions for `pg`. |
| `@types/express` | `^5.0.0` | — |
| `@types/cors` | `^2.8.17` | — |
| `@types/bcryptjs` | `^2.4.6` | — |
| `@types/jsonwebtoken` | `^9.0.7` | — |
| `@types/uuid` | `^10.0.0` | — |
| `@types/jest` | `^29.5.14` | — |
| `@types/supertest` | `^6.0.2` | — |
| `@types/swagger-jsdoc` | `^6.0.4` | — |
| `@types/swagger-ui-express` | `^4.1.7` | — |

---

## `/frontend` — `highflow-frontend`

React 19 + Vite dashboard. A thin client: three runtime dependencies, no state
manager, no data-fetching library, no UI kit.

### Runtime dependencies

| Package | Range | Role |
| :--- | :--- | :--- |
| `react` | `^19.2.8` | UI runtime. |
| `react-dom` | `^19.2.8` | DOM renderer. |
| `lucide-react` | `^1.34.0` | Icon set. |

### Dev dependencies

| Package | Range | Role |
| :--- | :--- | :--- |
| `vite` | `^8.4.2` | Dev server and production bundler. |
| `@vitejs/plugin-react` | `^6.1.0` | React fast-refresh and JSX transform for Vite. |
| `typescript` | `~6.0.2` | Compiler for `tsc -b` and the typecheck. |
| `oxlint` | `^1.79.0` | Linter (`npm run lint:frontend`). |
| `@types/react` | `^19.2.18` | — |
| `@types/react-dom` | `^19.2.4` | — |
| `@types/node` | `^24.13.3` | Node types for `vite.config.ts`. |

---

## `/packages/sdk` — `@highflow/sdk`

The published client. **No `dependencies` field** — every runtime need (HTTP,
HMAC, SSE parsing) is implemented against Web Platform APIs so the package works
unchanged on Node 18+, edge runtimes and browsers.

### Dev dependencies

| Package | Range | Role |
| :--- | :--- | :--- |
| `typescript` | `^5.7.2` | Emits the dual CJS (`tsconfig.json`) and ESM (`tsconfig.esm.json`) builds. |
| `jest` | `^29.7.0` | Test runner. |
| `ts-jest` | `^29.2.5` | TypeScript transform for Jest. |
| `rimraf` | `^6.0.1` | Cross-platform `dist/` clean. |
| `eslint` | `^9.18.0` | Linter. |
| `@eslint/js` | `^9.18.0` | ESLint's recommended rule set. |
| `typescript-eslint` | `^8.20.0` | TypeScript rules and parser for ESLint. |
| `@types/jest` | `^29.5.14` | — |
| `@types/node` | `^22.10.2` | — |

---

## Update policy

[Dependabot](../.github/dependabot.yml) opens grouped pull requests **every
Monday** against all five manifests, so no workspace can silently fall behind:

| Dependabot entry | Directory | Grouping |
| :--- | :--- | :--- |
| npm — root | `/` | minor + patch grouped |
| npm — backend | `/backend` | dev and production grouped separately |
| npm — frontend | `/frontend` | dev and production grouped separately |
| npm — sdk | `/packages/sdk` | dev grouped |
| GitHub Actions | `/` | all grouped |
| Docker | `/backend`, `/frontend` | base-image bumps |

Major bumps are **left ungrouped** and arrive as individual PRs, because each one
needs a changelog read before it lands. The ones currently held back, and why,
are listed below.

## `npm outdated` snapshot — 2026-08-31

Run `npm outdated` to refresh. "Wanted" is the newest release the committed
ranges already allow; the next `npm install` picks these up with no manifest
change:

| Package | Current | Wanted | Latest | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `zod` | 4.4.3 | 4.5.4 | 4.5.4 | In range; rolls forward on next install. |
| `express-rate-limit` | 8.6.2 | 8.7.0 | 8.7.0 | In range. |
| `tsx` | 4.23.12 | 4.23.13 | 4.23.13 | In range. |
| `lucide-react` | 1.34.0 | 1.37.0 | 1.37.0 | In range. |
| `@vitejs/plugin-react` | 6.1.0 | 6.1.1 | 6.1.1 | In range. |

### Held-back majors — deliberate, tracked by Dependabot

> Enforced by [`scripts/check-deps-fresh.js`](../scripts/check-deps-fresh.js),
> run weekly by
> [`.github/workflows/dependency-freshness.yml`](../.github/workflows/dependency-freshness.yml):
> any direct dependency more than one major behind latest **fails that job**
> unless its name is in the script's `HELD_BACK` set. Every package in the
> table below must be in that set, and vice versa.

| Package | Current → Latest | Why it is held |
| :--- | :--- | :--- |
| `eslint`, `@eslint/js` | 9 → 10 | ESLint 10 removes the last `.eslintrc` fallbacks and changes rule defaults; needs the flat-config setup re-verified across all three lint targets (ESLint for backend + SDK, Oxlint for frontend). |
| `jest`, `@types/jest` | 29 → 30 | Jest 30 changes `expect` internals and the default test environment; adopt once the pinned `ts-jest` 29 line confirms compatibility or `ts-jest` 30 ships. |
| `typescript` | 5.9 → 7.0 | TypeScript 7 is the native (Go) compiler port with behavioural and API differences; wait for `typescript-eslint` and `ts-jest` to publish releases that support it. Frontend already tracks the 6.0 line for its React 19 toolchain. |
| `@types/node` | 22 → 26 (frontend 24 → 26) | Pinned to the Node line CI and the Docker images actually run (20 / 22), so the type surface matches the runtime rather than advertising APIs that are not present in production. |
| `@types/supertest` | 6 → 7 | Must move together with `supertest` itself; batched. |
| `concurrently` | 9 → 10 | Dev-only orchestration helper with no functional gap; batched with the next tooling sweep. |

## Audit status

`npm audit --audit-level=high` reports **0 vulnerabilities** against the root
lockfile and each of the three standalone workspace lockfiles as of the snapshot
date. CI enforces this on every push via the `dependency-audit` matrix job in
[`.github/workflows/ci.yml`](../.github/workflows/ci.yml), which audits each
workspace from a copy taken **outside** the monorepo tree — the only way to see
exactly what a workspace's Docker image or published artefact installs, rather
than the hoisted root tree.
