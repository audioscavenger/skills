#!/usr/bin/env node
/*
  Local development and release helper for this repository.

  create-release promotes `changelog/unreleased.md` into a versioned file, runs
  the check suite, bumps `package.json`, syncs the plugin manifest, and prints
  the commit/tag commands. If `unreleased.md` is missing or empty it first
  auto-drafts it from commits since the last `v*` tag (conventional-commit
  grouping) and exits so the maintainer can finalize the title and wording per
  the update-changelog skill before re-running.

  Usage:
    node scripts/dev.mjs create-release --version 1.5.35
    node scripts/dev.mjs create-release   (prompts for the version)
    node scripts/dev.mjs write-changelog  (draft unreleased.md only)
*/

import { spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs";
import readline from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const changelogDir = path.join(repoRoot, "changelog");
const unreleasedPath = path.join(changelogDir, "unreleased.md");

function run(command, args) {
  /*
    Windows resolves `npm` to `npm.cmd`, which Node cannot exec directly, so a
    shell is required there. `result.error` (for example ENOENT) must be
    checked before `status`, which is null when the spawn itself failed.
  */
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) {
    console.error(
      `Command failed: ${command} ${args.join(" ")}: ${result.error.message}`
    );
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`Command failed: ${command} ${args.join(" ")}`);
    process.exit(result.status || 1);
  }
}

function gitStdout(args) {
  return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" }).trim();
}

function lastReleaseTag() {
  try {
    return gitStdout(["describe", "--tags", "--match", "v*", "--abbrev=0"]);
  } catch {
    return gitStdout(["rev-list", "--max-parents", "0", "HEAD"]);
  }
}

function commitsSince(tag) {
  const out = gitStdout(["log", "--oneline", `${tag}..HEAD`]);

  return out ? out.split("\n").filter(Boolean) : [];
}

/*
  Map a conventional-commit type to a changelog group. Anything unrecognised
  (chore, docs, test, ci, build, style) lands in Misc; the update-changelog
  skill prunes non-user-visible bullets afterwards.
*/
function groupFor(type) {
  const t = type.toLowerCase();

  if (t === "feat" || t === "feature") return "New";

  if (t === "fix" || t === "bugfix") return "Fixes";

  if (t === "refactor" || t === "perf") return "Improvements";

  return "Misc";
}

/*
  Auto-draft unreleased.md from conventional commits since the last release
  tag. Returns true when a draft was written (the maintainer must finalize
  before release). Never overwrites a file that already has bullets.
*/
function draftUnreleasedIfNeeded() {
  if (fs.existsSync(unreleasedPath)) {
    const content = fs.readFileSync(unreleasedPath, "utf8");
    const body = content.split("---").slice(2).join("---");

    if (/^### [A-Z]/m.test(body) && /^[ \t]*- /m.test(body)) return false;
  }

  const tag = lastReleaseTag();
  const commits = commitsSince(tag);

  if (!commits.length) {
    console.log(`No untagged commits since ${tag}; nothing to draft.`);

    return false;
  }

  const groups = { New: [], Improvements: [], Fixes: [], Misc: [] };

  for (const line of commits) {
    // Release and merge commits carry no user-facing note.
    if (/^[0-9a-f]+\s+(?:release\b|Merge\b)/i.test(line)) continue;

    const match = line.match(
      /^[0-9a-f]+\s+(?:\(([^)]+)\)\s+)?([a-z]+)(?:\(([^)]+)\))?:\s+(.*)$/i
    );

    if (!match) {
      groups.Misc.push(`- ${line.replace(/^[0-9a-f]+\s+/, "")}`);
      continue;
    }

    const [, , type, , desc] = match;
    const bullet = desc.charAt(0).toUpperCase() + desc.slice(1);

    groups[groupFor(type)].push(`- ${bullet}`);
  }

  const blocks = Object.entries(groups)
    .filter(([, items]) => items.length)
    .map(([group, items]) => `### ${group}\n\n${items.join("\n")}\n`);

  if (!blocks.length) {
    console.log(`No user-facing commits since ${tag}; nothing to draft.`);

    return false;
  }

  const md = `---\ntitle:\n---\n\n## App\n\n${blocks.join("\n")}`;

  fs.mkdirSync(changelogDir, { recursive: true });
  fs.writeFileSync(unreleasedPath, md, "utf8");

  console.log(
    `Auto-drafted ${path.relative(repoRoot, unreleasedPath)} from commits since ${tag}.`
  );
  console.log(
    "STOP: finalize the title: line and bullet wording per the update-changelog skill,"
  );
  console.log("commit the file, then re-run create-release.");

  return true;
}

function parseArgs(argv) {
  const options = {
    action: argv[0] && !argv[0].startsWith("-") ? argv[0] : null,
  };

  for (let index = options.action ? 1 : 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--version") {
      options.version = argv[++index];
    } else if (arg === "-h" || arg === "--help") {
      options.help = true;
    }
  }

  return options;
}

function printHelp() {
  console.log(`Usage:
  node scripts/dev.mjs create-release --version <semver>
  node scripts/dev.mjs create-release
  node scripts/dev.mjs write-changelog
`);
}

async function promptVersion() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question("Enter release version: ", (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function createRelease(version) {
  if (!version) {
    version = await promptVersion();
  }

  if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
    console.error(
      "Invalid version format. Use semver, e.g. 1.5.35 or 1.5.35-beta.1"
    );
    process.exit(1);
  }

  // Draft first; if a draft was just written, stop so the maintainer can
  // finalize the title and wording before the release proceeds.
  if (draftUnreleasedIfNeeded()) process.exit(1);

  console.log(`Promoting changelog for v${version}...`);
  run("node", ["scripts/changelog/build.mjs", "--release", version]);

  console.log("Running checks...");
  run("npm", ["run", "check"]);

  console.log(`Bumping version to ${version}...`);
  run("node", ["scripts/bump-version.mjs", version]);

  // Only a repo with a plugin manifest has anything for sync-version to write.
  if (fs.existsSync(path.join(repoRoot, ".claude-plugin", "plugin.json"))) {
    run("npm", ["run", "sync-version"]);
  }

  console.log(`\nRelease v${version} prepared locally.`);
  console.log("Next steps:");
  console.log(
    "  git add package.json .claude-plugin/plugin.json CHANGELOG.md changelog/"
  );
  console.log(`  git commit -m "release v${version}"`);
  console.log(`  git tag v${version}`);
  console.log("  git push origin main " + `v${version}`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();

    return;
  }

  const action = options.action || "create-release";

  if (action === "write-changelog") {
    const wrote = draftUnreleasedIfNeeded();

    if (!wrote) {
      console.log(
        "changelog/unreleased.md already has bullets; nothing to draft."
      );
    }

    return;
  }

  if (action !== "create-release") {
    console.error(`Unknown action: ${action}`);
    process.exit(1);
  }

  await createRelease(options.version);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
