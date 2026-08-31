#!/usr/bin/env node
/**
 * Verifies that every environment variable read by the source is documented in
 * the matching `.env.example`, and that no `.env.example` documents a variable
 * nothing reads.
 *
 * Configuration drift is invisible until it costs someone an afternoon: a new
 * `process.env.X` that nobody documents, or a stale key kept alive in an
 * example file long after the code stopped reading it. This check turns both
 * into a failing build.
 *
 * Run with `npm run check:env`.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

/** Recursively collect files under `dir` matching `extensions`. */
function walk(dir, extensions, acc = []) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return acc;
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      walk(rel, extensions, acc);
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      acc.push(rel);
    }
  }
  return acc;
}

/** Env var names referenced through `process.env` in the given directories. */
function readProcessEnvKeys(dirs) {
  const keys = new Set();
  const patterns = [/process\.env\.([A-Z][A-Z0-9_]*)/g, /process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]/g];
  for (const dir of dirs) {
    for (const file of walk(dir, ['.ts', '.js', '.mjs'])) {
      const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
      for (const pattern of patterns) {
        for (const match of source.matchAll(pattern)) keys.add(match[1]);
      }
    }
  }
  return keys;
}

/** Env var names referenced through Vite's `import.meta.env`. */
function readViteEnvKeys(dirs) {
  const keys = new Set();
  for (const dir of dirs) {
    for (const file of walk(dir, ['.ts', '.tsx'])) {
      const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
      for (const match of source.matchAll(/import\.meta\.env\.(VITE_[A-Z0-9_]*)/g)) {
        keys.add(match[1]);
      }
    }
  }
  return keys;
}

/** Keys declared (`KEY=`) in a dotenv-style file, ignoring comments. */
function readExampleKeys(file) {
  const abs = path.join(ROOT, file);
  if (!fs.existsSync(abs)) {
    throw new Error(`Missing required example file: ${file}`);
  }
  const keys = new Set();
  for (const line of fs.readFileSync(abs, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z][A-Z0-9_]*)\s*=/.exec(line);
    if (match) keys.add(match[1]);
  }
  return keys;
}

const sorted = (set) => [...set].sort();
const difference = (a, b) => new Set([...a].filter((k) => !b.has(k)));

const checks = [
  {
    label: 'backend',
    example: 'backend/.env.example',
    used: readProcessEnvKeys(['backend/src']),
  },
  {
    label: 'sdk examples',
    example: 'packages/sdk/.env.example',
    used: readProcessEnvKeys(['packages/sdk/src', 'packages/sdk/examples']),
  },
  {
    label: 'frontend',
    example: 'frontend/.env.example',
    used: readViteEnvKeys(['frontend/src']),
  },
];

const failures = [];

for (const { label, example, used } of checks) {
  const documented = readExampleKeys(example);
  const undocumented = difference(used, documented);
  const phantom = difference(documented, used);

  if (undocumented.size > 0) {
    failures.push(
      `${example} is missing ${undocumented.size} variable(s) read by the ${label} source:\n` +
        sorted(undocumented)
          .map((k) => `      - ${k}`)
          .join('\n'),
    );
  }
  if (phantom.size > 0) {
    failures.push(
      `${example} documents ${phantom.size} variable(s) that no ${label} source file reads:\n` +
        sorted(phantom)
          .map((k) => `      - ${k}`)
          .join('\n'),
    );
  }
}

// The root file is the monorepo-wide catalogue: it must be a superset of all three.
const rootDocumented = readExampleKeys('.env.example');
const allUsed = new Set(checks.flatMap(({ used }) => [...used]));
const missingFromRoot = difference(allUsed, rootDocumented);
if (missingFromRoot.size > 0) {
  failures.push(
    `.env.example (monorepo catalogue) is missing ${missingFromRoot.size} variable(s):\n` +
      sorted(missingFromRoot)
        .map((k) => `      - ${k}`)
        .join('\n'),
  );
}

if (failures.length > 0) {
  console.error('\n  Environment documentation is out of sync with the source:\n');
  for (const failure of failures) console.error(`    ✗ ${failure}\n`);
  console.error('  Update the example file(s) above, then re-run `npm run check:env`.\n');
  process.exit(1);
}

const total = allUsed.size;
console.log(`  ✓ Environment docs in sync — ${total} variables documented across 3 workspaces.`);
