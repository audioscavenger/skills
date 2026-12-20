/*
 * Post-merge hook: a merged local branch is pruned after a merge, and the
 * branches that must survive do. Runs against throwaway git repos so the
 * real branch list is never touched.
 *
 * Run with: npm test
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const REPO = path.join(__dirname, "..");
const HOOK = path.join(REPO, ".husky", "post-merge");
const SCRIPT = path.join(REPO, "scripts", "prune-merged-branches.mjs");

const git = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8" });

const mustGit = (cwd, args) => {
  const r = git(cwd, args);

  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);

  return r.stdout;
};

// Build a throwaway repo: main, a fast-forward merged branch, an unmerged
// branch, and a branch checked out in a linked worktree.
function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "prune-merged-"));
  const repo = path.join(root, "repo");
  const worktree = path.join(root, "linked");

  fs.mkdirSync(repo);
  mustGit(repo, ["init", "-b", "main"]);
  mustGit(repo, ["config", "user.email", "test@example.com"]);
  mustGit(repo, ["config", "user.name", "Test"]);
  fs.writeFileSync(path.join(repo, "file.txt"), "one\n");
  mustGit(repo, ["add", "file.txt"]);
  mustGit(repo, ["commit", "-m", "init"]);

  mustGit(repo, ["checkout", "-b", "merged-ff"]);
  fs.writeFileSync(path.join(repo, "file.txt"), "two\n");
  mustGit(repo, ["commit", "-am", "merged work"]);
  mustGit(repo, ["checkout", "main"]);
  mustGit(repo, ["merge", "--ff-only", "merged-ff"]);

  mustGit(repo, ["branch", "in-worktree"]);
  mustGit(repo, ["worktree", "add", worktree, "in-worktree"]);

  mustGit(repo, ["checkout", "-b", "unmerged"]);
  fs.writeFileSync(path.join(repo, "other.txt"), "three\n");
  mustGit(repo, ["add", "other.txt"]);
  mustGit(repo, ["commit", "-m", "unmerged work"]);
  mustGit(repo, ["checkout", "main"]);

  return { root, repo, worktree };
}

const cleanup = (root) => fs.rmSync(root, { recursive: true, force: true });

const branches = (repo) =>
  mustGit(repo, ["branch", "--format=%(refname:short)"])
    .split(/\r?\n/)
    .filter(Boolean)
    .sort();

test("hook: post-merge prunes merged branches and keeps unmerged, worktree and current", () => {
  const fixture = makeFixture();

  try {
    // The real hook file, run with the throwaway repo as cwd.
    const hook = spawnSync("sh", [HOOK], {
      cwd: fixture.repo,
      encoding: "utf8",
    });

    assert.equal(hook.status, 0, hook.stderr || hook.stdout);

    const after = branches(fixture.repo);

    assert.deepEqual(after, ["in-worktree", "main", "unmerged"]);
  } finally {
    cleanup(fixture.root);
  }
});

test("hook: prune script --dry-run deletes nothing", () => {
  const fixture = makeFixture();

  try {
    const run = spawnSync(process.execPath, [SCRIPT, "--dry-run"], {
      cwd: fixture.repo,
      encoding: "utf8",
    });

    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /would delete merged-ff/);

    const after = branches(fixture.repo);

    assert.deepEqual(after, ["in-worktree", "main", "merged-ff", "unmerged"]);
  } finally {
    cleanup(fixture.root);
  }
});

test("hook: post-merge exits 0 outside a git work tree", () => {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), "prune-plain-"));

  try {
    const hook = spawnSync("sh", [HOOK], { cwd: plain, encoding: "utf8" });

    assert.equal(hook.status, 0, hook.stderr || hook.stdout);
  } finally {
    cleanup(plain);
  }
});

test("hook: .husky/post-merge is tracked executable", () => {
  const hookExists = fs.existsSync(HOOK);
  assert.ok(hookExists, ".husky/post-merge must exist");

  const source = fs.readFileSync(HOOK, "utf8");

  assert.match(source, /^#!\/bin\/sh\n/);

  const listed = mustGit(REPO, ["ls-files", "-s", ".husky/post-merge"]);

  assert.match(listed, /^100755 /, "git must track the hook as executable");

  if (process.platform !== "win32") {
    assert.ok(
      (fs.statSync(HOOK).mode & 0o111) !== 0,
      "the hook needs an executable bit on disk"
    );
  }
});
