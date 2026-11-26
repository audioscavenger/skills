#!/usr/bin/env node
// Copies package.json's version into .claude-plugin/plugin.json.
//
// package.json is the source of truth; the plugin manifest is what a Claude
// Code user actually installs, so a stale number there ships the wrong version.
//
//   npm run sync-version   apply (package.json -> plugin.json)
//   npm run check-version  verify only; exits 1 if the two disagree
//
// check-version is also run by `npm test`, so the two files cannot drift
// unnoticed: a version bump without a matching manifest edit fails the suite.
// It is deliberately not wired to `npm version`, which is an npm lifecycle hook
// and would fire at the wrong moment; bump package.json by hand, then sync.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const pluginPath = join(repo, ".claude-plugin", "plugin.json");

if (!existsSync(pluginPath)) {
  console.log("No plugin manifest found; skipping sync-version.");
  process.exit(0);
}

const { version } = JSON.parse(
  readFileSync(join(repo, "package.json"), "utf8")
);

const source = readFileSync(pluginPath, "utf8");
const plugin = JSON.parse(source);

if (plugin.version === version) {
  console.log(`plugin.json version is ${version} (already in sync)`);
  process.exit(0);
}

if (process.argv.includes("--check")) {
  console.error(
    `plugin.json version is ${plugin.version}, package.json is ${version}. Run \`node scripts/sync-plugin-version.mjs\`.`
  );
  process.exit(1);
}

// Rewrite only the version line, to keep the key order and the formatting.
const updated = source.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);

if (JSON.parse(updated).version !== version) {
  console.error(`Could not find a version field to replace in ${pluginPath}.`);
  process.exit(1);
}

writeFileSync(pluginPath, updated);

console.log(`plugin.json version ${plugin.version} -> ${version}`);
