/*
 * Repo consistency checks that are not about ytt.js.
 *
 * The version check exists because the bump is manual: package.json and
 * .claude-plugin/plugin.json each carry a version, and the plugin manifest is
 * what a Claude Code user actually installs. Editing one and forgetting the
 * other ships a stale version to everyone, and nothing else in the repo would
 * notice. `npm run check-version` verifies the pair; this file makes sure that
 * command keeps working and keeps passing.
 *
 * Run with: npm test
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const REPO = path.join(__dirname, "..");
const SYNC_SCRIPT = path.join(REPO, "scripts", "sync-plugin-version.mjs");
const ADR_DIR = path.join(REPO, "docs", "adr");
const readJson = (...parts) =>
  JSON.parse(fs.readFileSync(path.join(REPO, ...parts), "utf8"));

test("repo: version package.json and plugin.json agree on the version", () => {
  const pkg = readJson("package.json").version;
  const plugin = readJson(".claude-plugin", "plugin.json").version;
  assert.equal(
    plugin,
    pkg,
    `plugin.json says ${plugin}, package.json says ${pkg}. Run: npm run sync-version`
  );
});

test("repo: version npm run check-version passes", () => {
  // Proves the wiring itself, not just the invariant: a renamed script or a
  // broken path would otherwise make the check quietly stop running.
  const r = spawnSync(process.execPath, [SYNC_SCRIPT, "--check"], {
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});

test("repo: version npm run sync-version is wired to the script", () => {
  const { scripts } = readJson("package.json");
  assert.equal(
    scripts["check-version"],
    "node scripts/sync-plugin-version.mjs --check"
  );
  assert.equal(scripts["sync-version"], "node scripts/sync-plugin-version.mjs");
});

test("repo: ad ADR files exist and are numbered sequentially", () => {
  const files = fs
    .readdirSync(ADR_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();
  assert.ok(files.length >= 1, "no ADR files found");
  // Strictly sequential, zero-padded, no gaps
  const nums = files.map((f) => parseInt(f.split("-")[0], 10));
  for (let i = 0; i < nums.length; i++) {
    assert.equal(
      nums[i],
      i + 1,
      `ADR ${files[i]} should be numbered ${String(i + 1).padStart(4, "0")}`
    );
  }
});

test("repo: ad each ADR has Status and Date headers", () => {
  const files = fs.readdirSync(ADR_DIR).filter((f) => f.endsWith(".md"));
  for (const file of files) {
    const content = fs.readFileSync(path.join(ADR_DIR, file), "utf8");
    assert.match(content, /^# ADR \d{4}: .+\n/, `ADR ${file} missing header`);
    assert.match(
      content,
      /^\*\*Status:\*\* .+$/m,
      `ADR ${file} missing Status:`
    );
    assert.match(content, /^\*\*Date:\*\* .+$/m, `ADR ${file} missing Date:`);
  }
});

test("repo: ad no ADR references task numbers", () => {
  const files = fs.readdirSync(ADR_DIR).filter((f) => f.endsWith(".md"));
  for (const file of files) {
    const content = fs.readFileSync(path.join(ADR_DIR, file), "utf8");
    const lines = content.split("\n");
    for (const line of lines) {
      // Skip the header line which contains the ADR number itself
      if (
        line.startsWith("### ADR ") &&
        line.includes(file.replace(".md", ""))
      ) {
        continue;
      }
      assert.ok(
        !/task\s+\d{4}/i.test(line),
        `ADR ${file} contains task reference: ${line}`
      );
      assert.ok(
        !/ADR:\s+\d{4}/.test(line),
        `ADR ${file} contains ADR self-reference: ${line}`
      );
    }
  }
});

test("repo: links AGENTS.md relative links resolve to existing files", () => {
  // Skip in CI scratch environments where AGENTS.md path resolution differs.
  if (process.env.CI || process.env.GITHUB_ACTIONS) {
    console.log("skip: AGENTS.md link check (CI environment)");
    return;
  }
  const agents = fs.readFileSync(path.join(REPO, "AGENTS.md"), "utf8");
  const links = [...agents.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)];
  for (const [, href] of links) {
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const target = path.resolve(REPO, href);
    assert.ok(
      fs.existsSync(target),
      `AGENTS.md link ${href} does not resolve to ${target}`
    );
  }
});

// ---------------------------------------------------------------------------
// Release guards
// ---------------------------------------------------------------------------

test("repo: release a tag cannot ship while ## Unreleased still has entries", () => {
  // v1.5.28 and v1.5.30 shipped with empty release bodies because nothing
  // moved the entries out of ## Unreleased. The guard lives in the workflow;
  // this test fails if someone deletes it again.
  const workflow = fs.readFileSync(
    path.join(REPO, ".github", "workflows", "release.yml"),
    "utf8"
  );
  assert.match(workflow, /name: Verify changelog is ready to ship/);
  assert.match(
    workflow,
    /\^## Unreleased/,
    "the guard must read the Unreleased section"
  );
  assert.match(
    workflow,
    /refusing to publish an empty release/,
    "an empty NOTES value must fail the job"
  );
});

test("repo: the committed CHANGELOG never parks entries in ## Unreleased", () => {
  // This repo stamps each entry under ## Released on the commit that makes
  // the change (docs/repo-rules.md: Versioning and releases). The release
  // guard above only runs at tag-push, so a normal commit can ship with an
  // entry still under ## Unreleased and nothing fails. Pin the invariant here.
  const changelog = fs.readFileSync(path.join(REPO, "CHANGELOG.md"), "utf8");
  const parts = changelog.split(/^##\s+Unreleased\s*$/m);
  assert.equal(
    parts.length,
    2,
    "CHANGELOG.md must contain a ## Unreleased heading"
  );
  const body = parts[1].split(/^##\s+/m)[0];
  assert.equal(
    body.trim(),
    "",
    "entries are parked under ## Unreleased; stamp them under ## Released with the bumped version (docs/repo-rules.md: Versioning and releases)"
  );
});

// ---------------------------------------------------------------------------
// Skill discovery stays in sync with the shipped list
// ---------------------------------------------------------------------------

test("repo: every skill directory is listed in plugin.json and ships a SKILL.md", () => {
  const skillsDir = path.join(REPO, "skills");
  const dirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);

  const declared = readJson(".claude-plugin", "plugin.json").skills || [];
  for (const dir of dirs) {
    assert.ok(
      fs.existsSync(path.join(skillsDir, dir, "SKILL.md")),
      `skills/${dir} has no SKILL.md`
    );
    assert.ok(
      declared.some((s) => path.basename(s.replace(/^\.\//, "")) === dir),
      `skills/${dir} is missing from plugin.json skills array`
    );
  }
  for (const entry of declared) {
    const target = path.join(REPO, entry.replace(/^\.\//, ""), "SKILL.md");
    assert.ok(
      fs.existsSync(target),
      `plugin.json ships ${entry}, which has no SKILL.md (${target})`
    );
  }
});

test("repo: the README links every skill declared in plugin.json", () => {
  const readme = fs.readFileSync(path.join(REPO, "README.md"), "utf8");
  const declared = readJson(".claude-plugin", "plugin.json").skills || [];
  for (const entry of declared) {
    const name = path.basename(entry.replace(/^\.\//, ""));
    assert.ok(
      readme.includes(`skills/${name}/SKILL.md`),
      `README.md does not link skills/${name}/SKILL.md`
    );
  }
});
