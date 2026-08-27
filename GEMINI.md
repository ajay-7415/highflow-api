# HighFlow Engineering Standards & AI Agent Rules

This document outlines mandatory coding, testing, and Git workflow rules for development on **HighFlow API**.

---

## ⚛️ 1. Atomic Commits Mandate (Strict)

Every Git commit must be **atomic**, **self-contained**, and **test-backed**:

1. **Single Responsibility**:
   * Each commit must perform exactly **one** logical task (one feature, one bug fix, or one configuration change).
   * **Never** bundle unrelated changes (e.g., mixing styling refactors, API endpoints, and README updates into one commit).

2. **Test Pairing (Ground Truth)**:
   * Every new feature or bug fix must include its corresponding spec file (`tests/unit/...` or `tests/integration/...`) **in the same commit**.
   * No commit may be landed without the test that pins its behavior.

3. **Green Build Guarantee**:
   * Every commit must compile, build, and pass all automated tests cleanly (`npm test` exit code 0).
   * Do not commit half-working or broken interim states to `main`.

---

## 📝 2. Conventional Commits Standard

All commit messages must follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```text
<type>(<scope>): <short imperative summary>

[optional body explaining rationale]
```

### Allowed Types & Scopes:
* `feat(backend|frontend|webhooks|queue)`: New capability or feature.
* `fix(backend|frontend|auth|ci)`: Bug fix or edge-case correction.
* `test(unit|integration|e2e)`: Adding or refining test suites.
* `refactor(domain|infrastructure|services)`: Code change that neither fixes a bug nor adds a feature.
* `docs(readme|swagger|architecture)`: Documentation updates only.
* `ci(workflows|dependabot|docker)`: CI/CD, GitHub Actions, or container pipeline changes.
* `chore(deps|release|config)`: Maintenance tasks, dependency bumps, or release version tagging.

---

## 🧪 3. Quality Assurance & Coverage Bar

* **Coverage Threshold**: Global statements, lines, and functions must maintain **$\ge 70\%$** test coverage at all times.
* **Pre-Commit Verification**:
  1. `npm test` — Ensure all unit & integration suites pass.
  2. `npm run lint` — Zero errors, zero warnings.
  3. `npm run build` — TypeScript compilation succeeds across workspaces.
  4. `npm audit --audit-level=high` — Zero high/critical vulnerabilities.

---

## 🏛️ 4. Architecture & Clean Code Guidelines

* **Clean Architecture**: Strictly maintain separation across layers:
  * `Domain`: Pure entities, repository interfaces, and domain ports (no framework dependencies).
  * `Application`: Use cases, orchestrators, and service implementations.
  * `Infrastructure`: Database repositories, HTTP adapters, circuit breakers, and queue workers.
  * `Presentation`: Controllers, validation middleware, and routes.
* **Resilience First**: Outbound HTTP requests must be wrapped with circuit breakers and timeouts. Background tasks must support graceful draining on `SIGTERM`.
