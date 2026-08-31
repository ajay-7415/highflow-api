#!/usr/bin/env node
/**
 * Verifies that every package-lock.json in the repository still agrees with the
 * package.json it locks.
 *
 * This monorepo keeps four lockfiles. The root one is what `npm ci` installs
 * from. Each workspace also keeps a standalone lockfile, because the Docker
 * images build from a single workspace directory and need a reproducible
 * install without the rest of the tree. That redundancy is deliberate, but it
 * only pays off if the copies stay honest — a workspace whose lockfile has
 * drifted installs different code in CI than it does in its container, and a
 * Dependabot PR that bumps a package.json without the matching lockfile is
 * exactly how that happens.
 *
 * The check is pure file comparison: no network, no install, runs in
 * milliseconds. Run with `npm run check:lockfiles`.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const WORKSPACES = ['backend', 'frontend', 'packages/sdk'];

const failures = [];
const notes = [];

/** Compare the declared ranges in a package.json against a lockfile entry. */
function compare(label, pkg, lockEntry, lockFile) {
  if (!lockEntry) {
    failures.push(`${lockFile} has no entry for "${label}" — run \`npm install\` to regenerate it.`);
    return;
  }

  const declared = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const locked = { ...(lockEntry.dependencies || {}), ...(lockEntry.devDependencies || {}) };

  for (const [name, range] of Object.entries(declared)) {
    if (!(name in locked)) {
      failures.push(`${lockFile} → "${label}" is missing "${name}@${range}" declared in package.json.`);
    } else if (locked[name] !== range) {
      failures.push(
        `${lockFile} → "${label}" locks "${name}@${locked[name]}" but package.json declares "${range}".`,
      );
    }
  }

  for (const name of Object.keys(locked)) {
    if (!(name in declared)) {
      failures.push(`${lockFile} → "${label}" locks "${name}", which package.json no longer declares.`);
    }
  }
}

// --------------------------------------------------------------------------
// Root lockfile: covers the root manifest and every workspace manifest.
// --------------------------------------------------------------------------
const rootPkg = readJson('package.json');
const rootLock = readJson('package-lock.json');

if ((rootLock.lockfileVersion ?? 0) < 3) {
  failures.push(`package-lock.json uses lockfileVersion ${rootLock.lockfileVersion}; version 3+ is required.`);
}

compare('<root>', rootPkg, rootLock.packages?.[''], 'package-lock.json');

for (const ws of WORKSPACES) {
  compare(ws, readJson(`${ws}/package.json`), rootLock.packages?.[ws], 'package-lock.json');
}

// Every declared workspace must actually appear in the root lockfile.
for (const ws of rootPkg.workspaces || []) {
  if (!rootLock.packages?.[ws]) {
    failures.push(`package-lock.json does not contain workspace "${ws}" declared in package.json.`);
  }
}

// --------------------------------------------------------------------------
// Standalone workspace lockfiles (used by the per-workspace Docker builds).
// --------------------------------------------------------------------------
for (const ws of WORKSPACES) {
  const lockPath = `${ws}/package-lock.json`;
  if (!exists(lockPath)) {
    failures.push(`${lockPath} is missing — every workspace must ship a standalone lockfile.`);
    continue;
  }
  const lock = readJson(lockPath);
  if ((lock.lockfileVersion ?? 0) < 3) {
    failures.push(`${lockPath} uses lockfileVersion ${lock.lockfileVersion}; version 3+ is required.`);
  }
  compare('<root>', readJson(`${ws}/package.json`), lock.packages?.[''], lockPath);
  notes.push(`${lockPath} (${Object.keys(lock.packages || {}).length} resolved packages)`);
}

// --------------------------------------------------------------------------
// Report
// --------------------------------------------------------------------------
if (failures.length > 0) {
  console.error('\n  Lockfiles are out of sync with their manifests:\n');
  for (const failure of failures) console.error(`    ✗ ${failure}`);
  console.error(
    '\n  Fix: run `npm install` at the repository root, then regenerate the\n' +
      '  affected workspace lockfile with `npm install --package-lock-only`\n' +
      '  from a copy of that workspace. Re-run `npm run check:lockfiles`.\n',
  );
  process.exit(1);
}

const rootCount = Object.keys(rootLock.packages || {}).length;
console.log(`  ✓ Lockfiles in sync — package-lock.json (${rootCount} resolved packages)`);
for (const note of notes) console.log(`                        ${note}`);
