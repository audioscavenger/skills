#!/usr/bin/env node
// Local development and release helper for this repository.
//
// Only the release flow is retained here. It promotes `changelog/unreleased.md`
// into a versioned file, runs the full check suite, bumps `package.json`, syncs
// the plugin manifest, and prints the commit/tag commands.
//
// Usage:
//   node scripts/dev.mjs create-release --version 1.5.35
//   node scripts/dev.mjs create-release   (prompts for the version)

import { spawnSync } from "node:child_process";
import readline from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

function run(command, args) {
  const result = spawnSync(command, args, { cwd: repoRoot, stdio: "inherit" });

  if (result.status !== 0) {
    console.error(`Command failed: ${command} ${args.join(" ")}`);
    process.exit(result.status || 1);
  }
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

  console.log(`Promoting changelog for v${version}...`);
  run("node", ["scripts/changelog/build.mjs", "--release", version]);

  console.log("Running checks...");
  run("npm", ["run", "check"]);

  console.log(`Bumping version to ${version}...`);
  run("node", ["scripts/bump-version.mjs", version]);
  run("npm", ["run", "sync-version"]);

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
