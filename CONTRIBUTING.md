# Contributing to HighFlow API

Thanks for working on HighFlow. This document covers the two things that are
easy to get wrong in a monorepo like this one: what a change has to satisfy
before it lands, and what a good commit looks like.

## Getting set up

Requires **Node.js 20 or 22** and npm 10+.

```bash
git clone https://github.com/Front-devs/highflow-api.git
cd highflow-api
npm ci
npm run verify
```

`npm run verify` needs no configuration — no `.env`, no accounts, no
credentials, no network. If it passes on a clean clone, your environment is
correct and every command in the README will work.

## The definition of done

A change is ready to review when `npm run verify` passes. That single command
runs, in order:

| Step | Command | What it protects |
| :--- | :--- | :--- |
| Env docs | `npm run check:env` | Every variable the source reads is documented in the matching `.env.example`, and nothing documented is unread |
| Lockfiles | `npm run check:lockfiles` | All four lockfiles still agree with their `package.json` |
| Dependency docs | `npm run check:deps` | `docs/DEPENDENCIES.md` lists every direct dependency each workspace declares, and nothing it no longer uses |
| Types | `npm run typecheck` | `tsc --noEmit` over backend, frontend and SDK — **including tests**, which the build configs exclude |
| Lint | `npm run lint` | ESLint (backend, SDK) and Oxlint (frontend) |
| Build | `npm run build` | SDK, backend and frontend all compile |
| Tests | `npm test` | All 221 tests across 46 suites |

CI runs exactly these steps, in this order, on Node 20 and 22. There is no
CI-only gate, so a green local run means a green pipeline.

### Tests must stay offline

The suite runs with no external accounts, credentials or network access, and
that is enforced rather than assumed. `backend/tests/setup.ts` installs a guard
that throws `OfflineNetworkViolationError` on any request to a non-loopback
host. If you are integrating a new third-party service:

1. Declare a **port** — an interface in `backend/src/domain/ports`.
2. Write the real adapter in `backend/src/infrastructure/adapters`, and a mock
   alongside it.
3. Bind the mock in `backend/src/config/container.ts`. Tests get the mock; the
   production entry point is where a real adapter gets swapped in.
4. Test the real adapter against a stubbed `global.fetch`, the way
   `backend/tests/unit/infrastructure/http-adapters.spec.ts` does.

Never reach for a live endpoint, a recorded fixture that needs refreshing, or a
`skip` guarded by an environment variable. A test that only runs when someone
has credentials is a test that does not run.

### New configuration

Adding a `process.env.SOMETHING` means adding it to the matching
`.env.example`, marked `[required]` or `[optional]` with its default.
`npm run check:env` fails the build otherwise — including when you *remove* a
variable and leave it documented.

### Changing dependencies

Run `npm install` at the repository root. If you changed a workspace's
dependencies, regenerate that workspace's standalone lockfile too — the Docker
images and the published SDK build from those, not from the root lockfile:

```bash
cp -r packages/sdk /tmp/sdk-lock && cd /tmp/sdk-lock
rm -rf node_modules dist && npm install --package-lock-only
cp package-lock.json "$OLDPWD/packages/sdk/package-lock.json"
```

`npm run check:lockfiles` verifies the result.

If you added or removed a **direct** dependency, add or remove its line in
[`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md) in the same commit —
`npm run check:deps` fails the build otherwise.

### Keeping dependencies current

Three mechanisms, in increasing time horizon:

| Mechanism | Cadence | What it does |
| :--- | :--- | :--- |
| [Dependabot](../.github/dependabot.yml) | Weekly (Mon) | Grouped minor/patch PRs, individual major PRs, across all five manifests plus GitHub Actions and Docker base images. |
| `dependency-audit` job in [`ci.yml`](../.github/workflows/ci.yml) | Every push / PR | `npm audit --audit-level=high` against the root and each workspace lockfile separately. A high or critical advisory fails the build. |
| [`dependency-freshness.yml`](../.github/workflows/dependency-freshness.yml) | Weekly (Mon) | `npm outdated` across every workspace, written to the job summary. **Fails** if a direct dependency is more than one major version behind latest and is not on the held-back list. |

The held-back list lives in two places that must agree: the "Held-back majors"
table in [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md) (with the reason), and
`HELD_BACK` in [`scripts/check-deps-fresh.js`](../scripts/check-deps-fresh.js)
(what the workflow enforces). When you adopt a held-back major or add a new
one, update both in the same commit. Run the check locally against a captured
report:

```bash
npm outdated --json --workspaces --include-workspace-root > outdated.json || true
npm run check:fresh -- outdated.json
```

Last full local audit: `npm ci && npm audit` at the root and per workspace —
**0 vulnerabilities** at any severity (2026-09-01).

## Commits

**Keep commits small, focused and individually reviewable.** Aim for **under
~150 lines of diff**. This is not bureaucracy: a reviewer who can hold the whole
change in their head catches bugs that a 2,000-line commit hides, and `git
bisect` is only useful when commits are small enough to isolate a regression.

- **One concern per commit.** A refactor and a behaviour change belong in
  separate commits, even in the same pull request. If the commit message needs
  the word "and", it is probably two commits.
- **Ship tests with the code they cover**, in the same commit. A feature commit
  with no test, followed later by a "add tests" commit, means the feature was
  unverified at every point in between — and `git log` shows it.
- **Never mix generated output with hand-written code.** Lockfile regeneration,
  formatting sweeps and dependency bumps each get their own commit.
- **Write messages that explain why.** The diff already says what changed. The
  message should say what problem it solves, and why this approach — that is the
  part nobody can reconstruct in six months.

### Conventional commits

```
<type>(<scope>): <imperative summary under ~72 chars>

<body: the problem, and why this approach. Wrap at 72.>

<footer: Closes #123>
```

Types: `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`.
Scopes follow the layout: `backend`, `frontend`, `sdk`, `ci`, `docs`, `deps`, or
an architectural layer such as `domain` or `queue`.

Good:

```
fix(queue): stop retry backoff overflowing on the fifth attempt

QUEUE_BACKOFF_FACTOR_MS was shifted left by the attempt count, so attempt 5
produced a 32s delay and attempt 12 exceeded setTimeout's 32-bit ceiling and
fired immediately — turning the DLQ path into a hot loop. Clamp the computed
delay to QUEUE_MAX_BACKOFF_MS and cover both boundaries in the worker spec.
```

Avoid: `update stuff`, `fixes`, `wip`, or one commit touching forty files
across three workspaces.

## Pull requests

- Branch from `main`: `git checkout -b fix/queue-backoff-overflow`.
- Keep the PR to a single reviewable concern. Two unrelated fixes are two PRs.
- Fill in the pull request template — especially how you verified the change.
- Update `CHANGELOG.md` under `## [Unreleased]` for anything user-visible.

## Architecture

The backend follows clean/hexagonal architecture. Dependencies point inward:

```
presentation/  →  application/  →  domain/  ←  infrastructure/
   routes,          services,       entities,     adapters,
   controllers,     DTOs            ports,        repositories,
   middleware                       repo ifaces   queue
```

`domain/` imports nothing from the other layers. `infrastructure/` implements
interfaces that `domain/` declares — which is what lets the entire suite run
against in-memory and mock implementations with no configuration at all.
