#!/usr/bin/env node
// Self-test for scripts/check-mindmap.mjs.
//
// Runs two scenarios:
//   1. Happy path — current repo state must pass (exit 0).
//   2. Negative path — creating a bogus module that is not in MINDMAP.md
//      must cause a failure (exit 1). Cleans up after itself.
//
// Keep this script dependency-free so it runs anywhere Node is available.

import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const detector = join(__dirname, "check-mindmap.mjs");

let failures = 0;

function run(label, expectedCode) {
  const res = spawnSync(process.execPath, [detector], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const ok = res.status === expectedCode;
  const symbol = ok ? "PASS" : "FAIL";
  console.log(`${symbol}  ${label}  (expected ${expectedCode}, got ${res.status})`);
  if (!ok) {
    failures++;
    console.log("--- stdout ---\n" + res.stdout);
    console.log("--- stderr ---\n" + res.stderr);
  }
  return res;
}

// 1. Happy path.
run("happy path: current repo passes", 0);

// 2. Negative path: fabricate a module under packages/ that MINDMAP.md
//    does not mention, verify the detector flags it, then clean up.
const bogusName = "__mindmap_drift_test_" + process.pid + "__";
const bogusPath = join(repoRoot, "packages", bogusName);

try {
  mkdirSync(bogusPath, { recursive: true });
  const res = run("negative path: bogus module is flagged", 1);
  if (res.status === 1 && !res.stderr.includes(bogusName)) {
    failures++;
    console.log(`FAIL  negative path: expected stderr to name ${bogusName}`);
    console.log("--- stderr ---\n" + res.stderr);
  }
} finally {
  if (existsSync(bogusPath)) rmSync(bogusPath, { recursive: true, force: true });
}

// 3. Regression: after cleanup, happy path must pass again.
run("post-cleanup: repo still passes", 0);

if (failures > 0) {
  console.error(`\ncheck-mindmap.test: ${failures} assertion(s) failed.`);
  process.exit(1);
}
console.log("\ncheck-mindmap.test: all assertions passed.");
