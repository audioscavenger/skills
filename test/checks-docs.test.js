"use strict";

/*
 * Checks docs drift guard.
 *
 * The Checks section of docs/repo-rules.md names the commands the repo gate
 * runs. It once drifted to ESLint and eslint.config.js, which no longer exist.
 * This test reads that section and fails when a named command is missing from
 * package.json scripts (or a referenced node script file is missing).
 *
 * Run with: npm test
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const REPO = path.join(__dirname, "..");
const DOCS_FILE = path.join(REPO, "docs", "repo-rules.md");
const PACKAGE_FILE = path.join(REPO, "package.json");

/*
  Returns the text between the "## Checks" heading and the next "## " heading.
*/
const checksSection = (docs) => {
  const start = docs.search(/^## Checks\s*$/m);

  assert.notEqual(start, -1, 'docs/repo-rules.md has no "## Checks" section');

  const rest = docs.slice(start + "## Checks".length);
  const next = rest.search(/^## /m);
  const section = next === -1 ? rest : rest.slice(0, next);

  return section;
};

const section = checksSection(fs.readFileSync(DOCS_FILE, "utf8"));
const pkg = JSON.parse(fs.readFileSync(PACKAGE_FILE, "utf8"));
const scripts = pkg.scripts || {};

// Every `npm run <name>` token in the section.
const npmRunNames = [...section.matchAll(/`npm run ([a-z][a-z0-9:-]*)`/g)].map(
  (m) => m[1]
);

// `npm test` is the one bare npm invocation in the gate.
const hasNpmTest = /`npm test`/.test(section);

// `node <path>` invocations in the section.
const nodePaths = [...section.matchAll(/`node ([^`\s]+)`/g)].map((m) => m[1]);

// `npx <bin>` invocations in the section (dev dependency binaries).
const npxBins = [...section.matchAll(/`npx ([^`\s]+)`/g)].map((m) => m[1]);

test("checks docs: section names at least one npm run command", () => {
  const names = npmRunNames;

  assert.ok(
    names.length > 0,
    "Checks section names no `npm run <name>` command"
  );
});

test("checks docs: every named npm run command exists in package.json", () => {
  const names = npmRunNames;

  for (const name of names) {
    const exists = Object.hasOwn(scripts, name);

    assert.ok(
      exists,
      `docs/repo-rules.md Checks names "npm run ${name}" but package.json has no such script`
    );
  }
});

test("checks docs: npm test exists when named", () => {
  if (!hasNpmTest) return;

  const exists = Object.hasOwn(scripts, "test");

  assert.ok(
    exists,
    "docs/repo-rules.md Checks names `npm test` but package.json has no test script"
  );
});

test("checks docs: every named node script file exists", () => {
  const paths = nodePaths;

  for (const rel of paths) {
    const full = path.join(REPO, rel);
    const exists = fs.existsSync(full);

    assert.ok(
      exists,
      `docs/repo-rules.md Checks names \`node ${rel}\` but that file does not exist`
    );
  }
});

test("checks docs: every named npx binary is a devDependency", () => {
  const bins = npxBins;
  const devDeps = pkg.devDependencies || {};

  for (const bin of bins) {
    const exists = Object.hasOwn(devDeps, bin);

    assert.ok(
      exists,
      `docs/repo-rules.md Checks names \`npx ${bin}\` but it is not in devDependencies`
    );
  }
});

test("checks docs: every command in the check gate is documented", () => {
  // Guard the opposite direction: a new script added to `check` must show up
  // in the Checks table, so the two cannot drift silently.
  const check = scripts.check || "";

  const gateNames = [...check.matchAll(/npm run ([a-z][a-z0-9:-]*)/g)].map(
    (m) => m[1]
  );

  for (const name of gateNames) {
    const documented = npmRunNames.includes(name);

    assert.ok(
      documented,
      `package.json check runs "${name}" but the Checks section does not name it`
    );
  }

  if (/\bnpm test\b/.test(check)) {
    assert.ok(
      hasNpmTest,
      "package.json check runs `npm test` but the Checks section does not name it"
    );
  }
});
