#!/usr/bin/env node
/**
 * Fails when a direct dependency has fallen **more than one major version**
 * behind its latest release, unless that package is on the held-back allowlist
 * below — the same list documented in docs/DEPENDENCIES.md, kept here so the
 * policy is enforced and not just written down.
 *
 * Input is the JSON that `npm outdated --json` prints. `npm outdated` exits
 * with status 1 when it finds outdated packages, so the workflow captures its
 * output and exit status for this script to validate:
 *
 *   status=0
 *   npm outdated --json > outdated.json || status=$?
 *   node scripts/check-deps-fresh.js outdated.json "$status"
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

const [file, npmStatus] = process.argv.slice(2);
if (!file) {
  console.error('usage: node scripts/check-deps-fresh.js <npm-outdated-json-file> [npm-exit-status]');
  process.exit(2);
}

if (npmStatus !== undefined && npmStatus !== '0' && npmStatus !== '1') {
  console.error(`npm outdated failed with exit status ${npmStatus}.`);
  process.exit(2);
}

let report;
try {
  report = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    throw new Error('expected an object keyed by package name');
  }
} catch (err) {
  console.error(`Could not read or parse ${file}: ${err.message}`);
  process.exit(2);
}

if (typeof report.error?.code === 'string') {
  console.error(`npm outdated failed: ${report.error.code}`);
  if (report.error.summary) console.error(report.error.summary);
  process.exit(2);
}

const packages = Object.entries(report);
if (npmStatus === '1' && packages.length === 0) {
  console.error('npm outdated exited with status 1 without reporting any outdated packages.');
  process.exit(2);
}

/** `npm outdated --json` maps a name to an object, or to an array of them. */
const rows = [];
for (const [name, value] of packages) {
  const entries = Array.isArray(value) ? value : [value];
  if (!entries.length || entries.some((entry) => majorOf(entry?.latest) === null)) {
    console.error(`Invalid npm outdated record for ${name}: latest version is missing or invalid.`);
    process.exit(2);
  }

  for (const entry of entries) {
    const currentMajor = majorOf(entry.current);
    if (currentMajor === null) continue;

    const behind = majorOf(entry.latest) - currentMajor;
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
