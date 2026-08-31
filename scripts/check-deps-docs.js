#!/usr/bin/env node
/**
 * Verifies that docs/DEPENDENCIES.md still lists every direct dependency each
 * workspace declares, and that its inventory tables name nothing a workspace no
 * longer depends on.
 *
 * A hand-written dependency inventory is only worth committing if it stays
 * honest. A new package added to a workspace's package.json without a line in
 * the doc, or a stale entry left behind after a package was dropped, both turn
 * this check red — the same way `check:env` guards the `.env.example` files and
 * `check:lockfiles` guards the lockfiles.
 *
 * Pure file comparison: no network, no install. Run with `npm run check:deps`.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DOC = 'docs/DEPENDENCIES.md';

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

/** A string that could be an npm package name (scoped or plain). */
const PACKAGE_NAME = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/;

/** Every direct dependency name declared by a manifest. */
function declaredDeps(pkg) {
  return new Set([
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ]);
}

// Each workspace, and the heading that opens its section in the doc.
const WORKSPACES = [
  { label: 'root', manifest: 'package.json', heading: '## `/` — root workspace orchestrator' },
  { label: 'backend', manifest: 'backend/package.json', heading: '## `/backend`' },
  { label: 'frontend', manifest: 'frontend/package.json', heading: '## `/frontend`' },
  { label: 'sdk', manifest: 'packages/sdk/package.json', heading: '## `/packages/sdk`' },
];

const docPath = path.join(ROOT, DOC);
if (!fs.existsSync(docPath)) {
  console.error(`\n  ${DOC} is missing — the dependency inventory must be committed.\n`);
  process.exit(1);
}
const doc = fs.readFileSync(docPath, 'utf8');

/** The slice of the doc from one workspace heading to the next `## ` heading. */
function sectionFor(heading) {
  const lines = doc.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith(heading));
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith('## ')) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end);
}

const failures = [];
const notes = [];

for (const { label, manifest, heading } of WORKSPACES) {
  const section = sectionFor(heading);
  if (!section) {
    failures.push(`${DOC} has no section headed "${heading}" for the ${label} workspace.`);
    continue;
  }

  const declared = declaredDeps(readJson(manifest));

  // Every backticked token anywhere in the section — the "documented" set.
  const documented = new Set();
  for (const match of section.join('\n').matchAll(/`([^`\n]+)`/g)) {
    if (PACKAGE_NAME.test(match[1])) documented.add(match[1]);
  }

  // The first backticked token of each inventory table row — the "listed" set.
  const listed = new Set();
  for (const line of section) {
    if (!line.startsWith('|')) continue;
    const firstCell = line.split('|')[1] || '';
    const token = (firstCell.match(/`([^`]+)`/) || [])[1];
    if (token && PACKAGE_NAME.test(token)) listed.add(token);
  }

  for (const name of declared) {
    if (!documented.has(name)) {
      failures.push(`${DOC} → ${label}: "${name}" is declared in ${manifest} but not documented.`);
    }
  }
  for (const name of listed) {
    if (!declared.has(name)) {
      failures.push(
        `${DOC} → ${label}: lists "${name}" in a table, but ${manifest} no longer declares it.`,
      );
    }
  }

  notes.push(`${label.padEnd(9)} ${declared.size} direct deps documented`);
}

if (failures.length > 0) {
  console.error('\n  Dependency inventory is out of sync with the manifests:\n');
  for (const failure of failures) console.error(`    ✗ ${failure}`);
  console.error(`\n  Update ${DOC} to match, then re-run \`npm run check:deps\`.\n`);
  process.exit(1);
}

console.log(`  ✓ ${DOC} in sync with every workspace manifest.`);
for (const note of notes) console.log(`    ${note}`);
