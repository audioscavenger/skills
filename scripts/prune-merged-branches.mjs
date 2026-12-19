#!/usr/bin/env node
/*
 * Prune local branches already merged into HEAD, after a merge.
 *
 *   node scripts/prune-merged-branches.mjs [--dry-run]
 *
 * Hooked from .husky/post-merge. Deletes with `git branch -d`, so an
 * unmerged branch survives. Skips the current branch, branches checked out in
 * any worktree, and the protected names main, master and develop. A prune
 * problem is reported on stderr and never fails a merge: the only non-zero
 * exit is an unknown CLI argument.
 */

import { spawnSync } from "node:child_process";

// Protected branch names that are never pruned.
const PROTECTED = new Set(["main", "master", "develop"]);

// Run git in the current directory; caller sets cwd.
function git(args) {
  return spawnSync("git", args, { encoding: "utf8" });
}

// Split git line output into trimmed non-empty entries.
function lines(stdout) {
  return stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

// Parse the CLI boundary: only --dry-run exists, anything else is an error.
function parseArgs(argv) {
  const unknown = argv.filter((arg) => arg !== "--dry-run");

  return { dryRun: argv.includes("--dry-run"), unknown };
}

function main() {
  const { dryRun, unknown } = parseArgs(process.argv.slice(2));

  if (unknown.length > 0) {
    console.error(`prune-merged-branches: unknown argument: ${unknown[0]}`);

    return 1;
  }

  const current = git(["rev-parse", "--abbrev-ref", "HEAD"]);

  if (current.status !== 0) {
    console.error("prune-merged-branches: not a git work tree, skipping");

    return 0;
  }

  const merged = git([
    "branch",
    "--merged",
    "HEAD",
    "--format=%(refname:short)",
  ]);

  if (merged.status !== 0) {
    console.error(`prune-merged-branches: ${merged.stderr.trim()}`);

    return 0;
  }

  const worktrees = git(["worktree", "list", "--porcelain"]);

  if (worktrees.status !== 0) {
    console.error("prune-merged-branches: cannot list worktrees, skipping");

    return 0;
  }

  const prefix = "branch refs/heads/";

  const checkedOut = new Set(
    lines(worktrees.stdout)
      .filter((line) => line.startsWith(prefix))
      .map((line) => line.slice(prefix.length))
  );

  const skip = new Set([current.stdout.trim(), ...PROTECTED, ...checkedOut]);

  const candidates = lines(merged.stdout).filter((name) => !skip.has(name));

  for (const name of candidates) {
    if (dryRun) {
      console.log(`prune-merged-branches: would delete ${name}`);
      continue;
    }

    const removed = git(["branch", "-d", name]);

    if (removed.status === 0) {
      console.log(`prune-merged-branches: deleted ${name}`);
    } else {
      console.error(
        `prune-merged-branches: kept ${name}: ${removed.stderr.trim()}`
      );
    }
  }

  return 0;
}

process.exit(main());
