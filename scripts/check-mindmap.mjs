#!/usr/bin/env node
// MINDMAP.md drift detector.
//
// Fails (exit 1) when a top-level module exists in the repo but is not
// mentioned in MINDMAP.md. "Top-level module" = first-level children of
// apps/, packages/, server/internal/, server/pkg/, and migration files
// under server/migrations/.
//
// Invoked by `make check-mindmap` which `make check` calls. See
// MINDMAP.md §10.4 for the contract, and CLAUDE.md / AGENTS.md for the
// read-before-code / update-after-code workflow this enforces.

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const mindmapPath = join(repoRoot, "MINDMAP.md");

if (!existsSync(mindmapPath)) {
  console.error("check-mindmap: MINDMAP.md is missing at repo root.");
  process.exit(1);
}

const mindmap = readFileSync(mindmapPath, "utf8");

const scanRoots = [
  { path: "apps",             kind: "dir"  },
  { path: "packages",         kind: "dir"  },
  { path: "server/internal",  kind: "dir"  },
  { path: "server/pkg",       kind: "dir"  },
];

// Names that are too generic / test-scaffolding to require a dedicated
// mention. Keep this list tiny — prefer updating MINDMAP.md over adding
// exemptions.
const exemptions = new Set([
  "tsconfig",
  "eslint-config",
]);

const missing = [];

for (const root of scanRoots) {
  const abs = join(repoRoot, root.path);
  if (!existsSync(abs)) continue;
  let entries;
  try {
    entries = readdirSync(abs);
  } catch {
    continue;
  }
  for (const name of entries) {
    if (name.startsWith(".")) continue;
    const entryAbs = join(abs, name);
    let st;
    try { st = statSync(entryAbs); } catch { continue; }
    if (!st.isDirectory()) continue;
    if (exemptions.has(name)) continue;

    // Match as a slash-bounded path token or as a bare backtick identifier.
    const needles = [
      new RegExp(`(^|[\\s/\`])${escapeRegex(name)}([/\\s\`]|$)`, "m"),
    ];
    if (!needles.some((re) => re.test(mindmap))) {
      missing.push(`${root.path}/${name}`);
    }
  }
}

// Spot-check migrations: the most recent migration must be referenced.
const migDir = join(repoRoot, "server/migrations");
if (existsSync(migDir)) {
  const migs = readdirSync(migDir)
    .filter((n) => /^\d{3}_.+\.up\.sql$/.test(n))
    .sort();
  const latest = migs[migs.length - 1];
  if (latest) {
    const prefix = latest.slice(0, 3);
    if (!mindmap.includes(prefix)) {
      missing.push(`server/migrations/${latest} (latest migration number ${prefix} is not mentioned)`);
    }
  }
}

if (missing.length > 0) {
  console.error("MINDMAP.md drift detected — the following modules exist but are not referenced:");
  for (const m of missing) console.error(`  - ${m}`);
  console.error("");
  console.error("Fix: open MINDMAP.md, add each module to the matching section (see §2 or §11), and append a §13 handoff entry.");
  console.error("Policy: read before code, update after ship. See CLAUDE.md / AGENTS.md for the full rule.");
  process.exit(1);
}

console.log(`check-mindmap: OK (${mindmap.length} bytes, no drift across ${scanRoots.length} roots).`);

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
