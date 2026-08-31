## What and why

<!-- What problem does this solve? The diff shows what changed; explain why
     this approach. Link the issue: Closes #123 -->

## Type of change

- [ ] `fix` — bug fix
- [ ] `feat` — new functionality
- [ ] `refactor` — behaviour unchanged
- [ ] `perf` — performance
- [ ] `docs` / `test` / `ci` / `build` / `chore`
- [ ] Breaking change

## How I verified this

<!-- Be specific. "Tests pass" is not verification — which tests, covering
     which case, and how would they have failed before the fix? -->

- [ ] `npm run verify` passes on a clean clone
- [ ] Added or updated tests that fail without this change
- [ ] Tests still run fully offline — no credentials, accounts or network

## Checklist

- [ ] Commits are focused and individually reviewable (~150 lines of diff each)
- [ ] Tests ship in the same commit as the code they cover
- [ ] New `process.env` variables are documented in the matching `.env.example`
- [ ] Dependency changes include regenerated lockfiles (`npm run check:lockfiles`)
- [ ] `CHANGELOG.md` updated under `## [Unreleased]` if user-visible
