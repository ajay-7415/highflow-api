#!/usr/bin/env node
/**
 * Fails when a direct dependency has fallen **more than one major version**
 * behind its latest release, unless that package is on the held-back allowlist
 * below — the same list documented in docs/DEPENDENCIES.md, kept here so the
 * policy is enforced and not just written down.
 *
 * Input is the JSON that `npm outdated --json` prints. `npm outdated` exits
 * non-zero whenever anything is outdated, so the workflow captures its output
 * with `|| true` and hands the file to this script:
 *
 *   npm outdated --json > outdated.json || true
 *   node scripts/check-deps-fresh.js outdated.json
 *
 * Run weekly by .github/workflows/dependency-freshness.yml, which also writes
 * the table to the job summary. Not part of `npm run verify`: it needs the
 * registry, and `verify` stays offline.
 */

'use strict';

const fs = require('fs');

/**
 * Majors deliberately not adopted yet. Each entry must also appear, with its
 * reason, in the "Held-back majors" table of docs/DEPENDENCIES.md.
 */
const HELD_BACK = new Set([
  'eslint',
  '@eslint/js',
  'jest',
  '@types/jest',
  'typescript',
  '@types/node',
  '@types/supertest',
  'concurrently',
]);

const majorOf = (version) => {
  const match = /(\d+)/.exec(String(version ?? ''));
  return match ? Number(match[1]) : null;
};

const file = process.argv[2];
if (!file) {
  console.error('usage: node scripts/check-deps-fresh.js <npm-outdated-json-file>');
  process.exit(2);
}

let report = {};
try {
  const raw = fs.readFileSync(file, 'utf8').trim();
  report = raw ? JSON.parse(raw) : {};
} catch (err) {
  console.error(`Could not read or parse ${file}: ${err.message}`);
  process.exit(2);
}

/** `npm outdated --json` maps a name to an object, or to an array of them. */
const rows = [];
for (const [name, value] of Object.entries(report)) {
  for (const entry of Array.isArray(value) ? value : [value]) {
    const currentMajor = majorOf(entry.current);
    const latestMajor = majorOf(entry.latest);
    if (currentMajor === null || latestMajor === null) continue;

    const behind = latestMajor - currentMajor;
    rows.push({
      name,
      location: entry.dependent || entry.workspace || 'root',
      current: entry.current,
      latest: entry.latest,
      behind,
      stale: behind >= 2,
      held: HELD_BACK.has(name),
    });
  }
}

rows.sort((a, b) => b.behind - a.behind || a.name.localeCompare(b.name));

const violations = rows.filter((r) => r.stale && !r.held);
const trackedStale = rows.filter((r) => r.stale && r.held);

const lines = [];
lines.push('## Dependency freshness');
lines.push('');
if (rows.length === 0) {
  lines.push('Every direct dependency is within one major version of latest.');
} else {
  lines.push('| Package | Where | Current | Latest | Majors behind | Status |');
  lines.push('| :--- | :--- | :--- | :--- | ---: | :--- |');
  for (const r of rows) {
    const status = !r.stale ? 'ok' : r.held ? 'held back (tracked)' : '**needs attention**';
    lines.push(
      `| \`${r.name}\` | ${r.location} | ${r.current} | ${r.latest} | ${r.behind} | ${status} |`,
    );
  }
}
lines.push('');
lines.push(
  violations.length === 0
    ? `No un-tracked dependency is more than one major behind (${trackedStale.length} held-back major(s) tracked in docs/DEPENDENCIES.md).`
    : `${violations.length} dependency(ies) are more than one major behind and are not on the held-back list.`,
);

const summary = lines.join('\n') + '\n';
process.stdout.write(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
}

if (violations.length > 0) {
  console.error(
    '\nAdd each of these to the held-back list in docs/DEPENDENCIES.md (with a reason)\n' +
      'and to HELD_BACK in this script, or bring the dependency forward:\n' +
      violations.map((v) => `  - ${v.name} (${v.location}): ${v.current} → ${v.latest}`).join('\n') +
      '\n',
  );
  process.exit(1);
}

console.log('\n  ✓ Dependency freshness within policy.');
