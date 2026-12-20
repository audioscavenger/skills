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
const { execFileSync, spawnSync } = require("node:child_process");
const YAML = require("yaml");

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

/*
  ---------------------------------------------------------------------------
  Release guards
  ---------------------------------------------------------------------------
*/

test("repo: release prep runs the changelog check locally", () => {
  const rules = fs.readFileSync(
    path.join(REPO, "docs", "repo-rules.md"),
    "utf8"
  );

  const workflows = path.join(REPO, ".github", "workflows");

  assert.equal(
    fs.existsSync(workflows),
    false,
    "this repo has no Actions workflows"
  );
  assert.match(rules, /npm run changelog:check/);
  assert.match(rules, /npm run check/);
  assert.ok(
    fs.existsSync(path.join(REPO, "scripts", "changelog", "release-notes.mjs")),
    "release-notes.mjs must exist"
  );
});

test("repo: committed changelog outputs are up to date", () => {
  const r = spawnSync(
    process.execPath,
    [path.join(REPO, "scripts", "changelog", "build.mjs"), "--check"],
    {
      encoding: "utf8",
    }
  );

  assert.equal(r.status, 0, r.stderr || r.stdout);
});

/*
  ---------------------------------------------------------------------------
  Skill discovery stays in sync with the shipped list
  ---------------------------------------------------------------------------
*/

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
      fs.existsSync(path.join(skillsDir, dir, "agents", "openai.yaml")),
      `skills/${dir} has no agents/openai.yaml`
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

test("repo: every SKILL.md lists the four core frontmatter fields first in order", () => {
  const skillsDir = path.join(REPO, "skills");

  const dirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);

  const core = ["name", "description", "license", "compatibility"];

  for (const dir of dirs) {
    const content = fs.readFileSync(
      path.join(skillsDir, dir, "SKILL.md"),
      "utf8"
    );

    const match = content.match(/^---\n([\s\S]*?)\n---/);
    assert.ok(match, `skills/${dir}/SKILL.md has no frontmatter`);

    const keys = match[1]
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => line.split(":")[0].trim());

    assert.ok(
      keys.length >= core.length,
      `skills/${dir}/SKILL.md has fewer than ${core.length} frontmatter fields`
    );

    for (let i = 0; i < core.length; i++) {
      assert.equal(
        keys[i],
        core[i],
        `skills/${dir}/SKILL.md frontmatter field ${i + 1} is ${keys[i]}, expected ${core[i]}`
      );
    }

    // Values for the two fixed fields
    const fm = match[1];
    assert.match(
      fm,
      /^license:\s*MIT\s*$/m,
      `skills/${dir}/SKILL.md license must be MIT`
    );
    assert.match(
      fm,
      /^compatibility:\s*opencode\s*$/m,
      `skills/${dir}/SKILL.md compatibility must be opencode`
    );
  }
});

test("repo: setup verification checks every installed helper script exists", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "setup-update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(
    skill,
    /confirm every installed helper script exists at its target path/,
    "SKILL.md verification must require an existence check for every installed helper"
  );

  for (const helper of [
    "scripts/changelog/build.mjs",
    "scripts/changelog/lib.mjs",
    "scripts/changelog/release-notes.mjs",
    "scripts/changelog/lib.test.mjs",
    "scripts/bump-version.mjs",
    "scripts/dev.mjs",
    "scripts/sync-plugin-version.mjs",
  ]) {
    assert.ok(
      skill.includes(`- \`${helper}\``),
      `SKILL.md verification must list ${helper} as an installed helper`
    );
  }

  assert.match(
    skill,
    /A missing installed helper script is a failed setup/,
    "SKILL.md verification must fail when an installed helper is missing"
  );
  assert.match(
    skill,
    /Report the missing path and stop/,
    "SKILL.md verification must report the missing helper and stop"
  );
});

test("repo: sync-version is guarded when the target has no plugin manifest", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "setup-update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(
    skill,
    /Copy `assets\/scripts\/sync-plugin-version\.mjs` only when the target has a plugin manifest/,
    "SKILL.md must gate copying sync-plugin-version.mjs on the plugin manifest"
  );
  assert.match(
    skill,
    /do not add `sync-version` or `check-version` in step 3/,
    "SKILL.md must omit npm sync scripts when the target has no plugin manifest"
  );
  assert.match(
    skill,
    /present only when the target has a plugin manifest/,
    "SKILL.md Done when must reflect the sync-version guard"
  );

  const manual = fs.readFileSync(
    path.join(REPO, "docs", "install-changelog-package.md"),
    "utf8"
  );

  assert.match(
    manual,
    /Keep `sync-version` and `check-version` if the target uses a plugin manifest/,
    "manual install guide must guard the npm sync scripts"
  );
});

test("repo: update-changelog trigger table names the release phrases", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(skill, /## Gate\n/, "SKILL.md needs a gate section");
  assert.match(skill, /^\| Message asks for .+\| Branch\s+\|$/m);

  for (const phrase of [
    "bump X and ship",
    "push and release",
    "push and ship",
  ]) {
    assert.ok(
      skill.includes(`\`${phrase}\``),
      `SKILL.md trigger table misses ${phrase}`
    );
  }
});

test("repo: update-changelog resolves versions from git history", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(
    skill,
    /`bump X and ship` names version X/,
    "an explicit release phrase must name its version"
  );
  assert.match(
    skill,
    /the omitted version defaults to the count of non-merge commits since the last `v\*` tag added to that tag's patch number/,
    "an omitted release version must default to the commit count since the last v* tag"
  );
  assert.match(
    skill,
    /Last tag `v1\.6\.4` plus 5 non-merge commits gives computed default `1\.6\.9`/,
    "the computed default must show patch plus commit count"
  );
  assert.match(
    skill,
    /An explicit `--version` overrides that default for a minor, major, or corrective release/,
    "an explicit version must override the computed default"
  );
  assert.match(
    skill,
    /A named version must be at least the computed default and greater than the current `package\.json` version/,
    "a named version must clear the computed default and the current version"
  );
  assert.match(
    skill,
    /A named version lower than the computed default, equal to or backward from the current version, or malformed is rejected/,
    "lower, backward, and malformed named versions must be rejected"
  );
  assert.match(
    skill,
    /Report both the named version and the computed default, then stop/,
    "a rejected named version must report both versions"
  );
  assert.match(
    skill,
    /When a request names two versions, reject it unless they match; report both named versions and stop/,
    "named versions must agree and disagreement must report both"
  );
  assert.match(
    skill,
    /if the computed default is not greater than the current `package\.json` version, stop and ask for an explicit `--version`/,
    "a stale computed default must ask for an explicit version"
  );
  assert.match(
    skill,
    /Git history is the version ledger; no separate counter file exists/,
    "git history must be named as the ledger"
  );
  assert.ok(
    !skill.includes("defaults to a patch bump from `package.json`"),
    "no stale patch-from-package default"
  );
  assert.ok(
    !skill.includes("one strict forward semantic version step"),
    "no stale strict one-step rule"
  );
});

test("repo: git history is the version ledger with no per-commit bumps", () => {
  const rules = fs.readFileSync(
    path.join(REPO, "docs", "repo-rules.md"),
    "utf8"
  );

  assert.match(rules, /Git history is the version ledger/);
  assert.match(rules, /no separate counter file\s+exists/);
  assert.match(rules, /Ordinary commits never change\s+`package\.json`/);
  assert.match(
    rules,
    /Last tag `v1\.6\.4` plus 5\s+non-merge commits gives `1\.6\.9`/
  );
  assert.match(
    rules,
    /An ordinary commit\*\* changes code or docs and never changes the version/
  );
  assert.ok(
    !/every ordinary commit\*\* bumps the patch digit/i.test(rules),
    "no per-commit patch bump may remain"
  );
  assert.ok(!rules.includes("bumps the patch digit"));

  for (const file of [
    "scripts/dev.mjs",
    "skills/setup-update-changelog/assets/scripts/dev.mjs",
  ]) {
    const source = fs.readFileSync(path.join(REPO, file), "utf8");

    assert.match(
      source,
      /function computedVersion\(\)/,
      `${file} needs a helper`
    );
    assert.match(
      source,
      /"describe", "--tags", "--match", "v\*"/,
      `${file} must read the last v* tag`
    );
    assert.match(
      source,
      /"rev-list", "--count", "--no-merges", `\$\{tag\}\.\.HEAD`/,
      `${file} must count non-merge commits since the tag`
    );
    assert.match(
      source,
      /const version = named\[0\] \|\| computed/,
      `${file} must default to the computed version`
    );
    assert.ok(!source.includes("promptVersion"), `${file} must not prompt`);
  }
});

test("repo: update-changelog confirms tag push and keeps both branches", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(
    skill,
    /ask for confirmation before pushing/,
    "the push needs explicit confirmation"
  );
  assert.match(
    skill,
    /Do not push before the maintainer confirms/,
    "no push before confirmation"
  );
  assert.match(skill, /## Write-only branch/);
  assert.match(skill, /Write `changelog\/unreleased\.md` and nothing else\./);
  assert.match(skill, /## Release branch/);
  assert.match(
    skill,
    /One branch covers promote, check, bump, sync, commit, tag, and the confirmed push of `main` and the tag\./,
    "release branch must cover the full release path"
  );
});

test("repo: release trigger phrases are recorded in the decision docs", () => {
  const doc = fs.readFileSync(
    path.join(REPO, "docs", "wiki", "2026-11-26-decisions.md"),
    "utf8"
  );

  for (const phrase of [
    "bump X and ship",
    "push and release",
    "push and ship",
  ]) {
    const hasPhrase = doc.includes(`\`${phrase}\``);
    assert.ok(hasPhrase, `decision docs miss ${phrase}`);
  }

  assert.match(doc, /promote, check, bump, sync, commit, tag, and push tag/);
});

test("repo: changelog test copies enforce the same release contract", () => {
  const working = fs.readFileSync(
    path.join(REPO, "scripts", "changelog", "lib.test.mjs"),
    "utf8"
  );

  const asset = fs.readFileSync(
    path.join(
      REPO,
      "skills",
      "setup-update-changelog",
      "assets",
      "scripts",
      "changelog",
      "lib.test.mjs"
    ),
    "utf8"
  );

  assert.equal(
    asset,
    working,
    "setup asset changelog tests must match the working copy"
  );

  // The fixture carries a headline duplicate and a distinct bullet in both copies.
  for (const source of [working, asset]) {
    assert.match(source, /renderReleaseName\(/);
    assert.match(source, /renderReleaseNotes\(/);
    assert.match(source, /split\("\\n\\n"\)\[0\]/);
    assert.match(source, /Object\.fromEntries\(/);

    const hasCommentContract = source.includes(
      "- Comments everywhere\n- **Comments:**"
    );

    assert.ok(hasCommentContract);
    assert.ok(
      source.includes('notes.includes("- Comments everywhere\\n"), false')
    );
  }
});

test("repo: setup verification fails on a stale sync-version install", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "setup-update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(
    skill,
    /a copied sync script or a `sync-version` or `check-version` entry is a failed setup/,
    "SKILL.md must fail when sync helpers survive a manifest-free install"
  );
  assert.match(
    skill,
    /Report the offending path or script name and stop/,
    "SKILL.md must report the stale sync install and stop"
  );

  const manual = fs.readFileSync(
    path.join(REPO, "docs", "install-changelog-package.md"),
    "utf8"
  );

  assert.match(
    manual,
    /A copied sync script or sync npm script is a failed setup/,
    "manual install guide must fail on a stale sync install"
  );
});

test("repo: update-changelog gate maps every trigger to its branch", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    "utf8"
  );

  const gate = skill.split("## Gate\n")[1].split("## Write-only branch")[0];

  assert.match(
    gate,
    /\| Update the changelog, draft notes, or write notes \| Write-only branch \|/,
    "write requests must map to the write-only branch"
  );

  for (const phrase of [
    "bump X and ship",
    "push and release",
    "push and ship",
  ]) {
    const row = gate.split("\n").find((line) => line.includes(`\`${phrase}\``));

    assert.ok(
      row && /Release branch/.test(row),
      `${phrase} must map to the Release branch`
    );
  }

  assert.match(
    skill,
    /Anything outside the table gets no file changes, no commit, no tag, and no Release\./,
    "a request outside the table must change nothing"
  );
});

test("repo: update-changelog keeps commit and tag local until confirmation, then pushes main and the tag", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(
    skill,
    /The commit and tag stay local until the maintainer confirms/,
    "commit and tag must stay local until confirmation"
  );
  assert.match(
    skill,
    /Name the exact tag `v<version>` and say that the push publishes the Gitea Release/,
    "confirmation must name the tag and the public Release"
  );
  assert.match(
    skill,
    /Do not push before the maintainer confirms\./,
    "no push may happen before confirmation"
  );
  assert.ok(
    skill.includes("git push origin main v<version>"),
    "the confirmed push must send main and the tag"
  );
  assert.match(
    skill,
    /The confirmed push is `main` plus the tag; a tag-only push happens only when the maintainer explicitly says tag-only\./,
    "a tag-only push requires the maintainer to say so"
  );
});

test("repo: update-changelog publishes through Gitea MCP after local prep", () => {
  const skill = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    "utf8"
  );

  const adr = fs.readFileSync(
    path.join(REPO, "docs", "adr", "0005-release-anchor-and-publishing.md"),
    "utf8"
  );

  assert.match(
    skill,
    /publish the release via Gitea MCP `release_write`/,
    "the skill must publish through Gitea MCP"
  );
  assert.ok(
    !skill.includes(".github/workflows/release.yml"),
    "the skill must not name a release workflow"
  );
  assert.match(
    adr,
    /\*\*Status:\*\* Superseded/,
    "ADR 0005 must record that the workflow publisher was superseded"
  );
});

test("repo: release helper prints a tag-only push in both copies", () => {
  const copies = [
    "scripts/dev.mjs",
    "skills/setup-update-changelog/assets/scripts/dev.mjs",
  ];

  for (const file of copies) {
    const source = fs.readFileSync(path.join(REPO, file), "utf8");

    assert.ok(
      source.includes("git push origin v${version}"),
      `${file} must print a tag-only push`
    );
    assert.ok(
      !source.includes("git push origin main"),
      `${file} must not print a main branch push`
    );
  }
});

/*
  ---------------------------------------------------------------------------
  Settled review scope
  ---------------------------------------------------------------------------
*/

const skillDirs = () =>
  fs
    .readdirSync(path.join(REPO, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

const frontmatterOf = (file) => {
  const content = fs.readFileSync(file, "utf8");
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  assert.ok(match, `${file} has no frontmatter`);

  return match[1];
};

const frontmatterKeys = (frontmatter) =>
  frontmatter
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split(":")[0].trim());

test("repo: every SKILL.md frontmatter parses as YAML", () => {
  const invalid = [];

  for (const dir of skillDirs()) {
    const relativePath = `skills/${dir}/SKILL.md`;

    const frontmatter = frontmatterOf(
      path.join(REPO, "skills", dir, "SKILL.md")
    );

    try {
      YAML.parse(frontmatter);
    } catch {
      invalid.push(relativePath);
    }
  }

  assert.deepEqual(invalid, [], "SKILL.md frontmatter must parse as YAML");
});

test("repo: every SKILL.md keeps invocation fields after the core fields", () => {
  const core = ["name", "description", "license", "compatibility"];
  const invocation = ["disable-model-invocation"];

  for (const dir of skillDirs()) {
    const keys = frontmatterKeys(
      frontmatterOf(path.join(REPO, "skills", dir, "SKILL.md"))
    );

    assert.deepEqual(
      keys.slice(0, core.length),
      core,
      `skills/${dir}/SKILL.md core frontmatter order changed`
    );

    for (const key of keys.slice(core.length)) {
      assert.ok(
        invocation.includes(key),
        `skills/${dir}/SKILL.md has non-invocation field ${key} after the core fields`
      );
    }
  }
});

test("repo: invocation metadata agrees between SKILL.md and openai.yaml", () => {
  const expected = {
    "communication-style": false,
    "setup-update-changelog": true,
    "update-changelog": true,
    "yt-transcript": false,
  };

  for (const dir of skillDirs()) {
    const frontmatter = frontmatterOf(
      path.join(REPO, "skills", dir, "SKILL.md")
    );

    const yaml = fs.readFileSync(
      path.join(REPO, "skills", dir, "agents", "openai.yaml"),
      "utf8"
    );

    const disabled = /^disable-model-invocation:\s*true\s*$/m.test(frontmatter);

    const implicit = yaml.match(
      /^\s*allow_implicit_invocation:\s*(true|false)\s*$/m
    );

    const allowImplicit = implicit ? implicit[1] : "true";

    assert.equal(
      disabled,
      allowImplicit === "false",
      `${dir} disagrees on invocation mode: SKILL.md disabled=${disabled}, openai.yaml allow=${allowImplicit}`
    );
  }

  for (const [dir, userOnly] of Object.entries(expected)) {
    const frontmatter = frontmatterOf(
      path.join(REPO, "skills", dir, "SKILL.md")
    );

    assert.equal(
      /^disable-model-invocation:\s*true\s*$/m.test(frontmatter),
      userOnly,
      `${dir} must keep its agreed invocation mode`
    );

    if (dir === "yt-transcript" || dir === "communication-style") {
      assert.ok(
        !/^author:/m.test(frontmatter),
        `${dir} frontmatter must not restore author`
      );
      assert.match(
        frontmatter,
        /^compatibility:\s*opencode\s*$/m,
        `${dir} frontmatter must keep compatibility: opencode`
      );
    }
  }
});

test("repo: update-changelog keeps Release cutting in its declaration", () => {
  const file = path.join(REPO, "skills", "update-changelog", "SKILL.md");
  const frontmatter = frontmatterOf(file);

  assert.deepEqual(
    frontmatterKeys(frontmatter),
    [
      "name",
      "description",
      "license",
      "compatibility",
      "disable-model-invocation",
    ],
    "update-changelog frontmatter must keep four core fields then invocation"
  );
  assert.match(
    frontmatter,
    /^description: .*cut a Gitea Release.*$/m,
    "update-changelog description must name Release cutting"
  );
  assert.match(
    frontmatter,
    /^disable-model-invocation:\s*true\s*$/m,
    "update-changelog must stay user-invoked in SKILL.md"
  );

  const yaml = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "agents", "openai.yaml"),
    "utf8"
  );

  assert.match(
    yaml,
    /^\s*allow_implicit_invocation:\s*false\s*$/m,
    "update-changelog must stay user-invoked in openai.yaml"
  );
});

test("repo: glossary keeps Release terms with no YouTube references", () => {
  const glossary = fs.readFileSync(path.join(REPO, "GLOSSARY.md"), "utf8");

  for (const term of ["Release name", "Release headline", "Release notes"]) {
    const entry = glossary.match(
      new RegExp(
        `^\\*\\*${term}\\*\\*:\\n([\\s\\S]*?)(?=\\n\\*\\*|\\n## |$)`,
        "m"
      )
    );

    assert.ok(entry, `GLOSSARY.md has no ${term} entry`);
    assert.ok(entry[1].trim(), `${term} entry must have a definition`);
    assert.ok(
      !/\byoutube\b/i.test(entry[1]),
      `${term} entry must not mention YouTube`
    );
  }
});

test("repo: wiki decision record stays as history", () => {
  const index = fs.readFileSync(
    path.join(REPO, "docs", "wiki", "index.md"),
    "utf8"
  );

  const record = fs.readFileSync(
    path.join(REPO, "docs", "wiki", "2026-11-26-decisions.md"),
    "utf8"
  );

  assert.match(
    index,
    /\[2026-11-26 decisions: issues #61 through #67\]\(2026-11-26-decisions\.md\)/,
    "wiki index must keep the 2026-11-26 decision record"
  );
  assert.match(record, /SKILL\.md frontmatter/);
  assert.match(record, /non-blocking hint/);
  assert.match(record, /Glossary vocabulary/);
  assert.match(record, /Published release corrections/);
});

test("repo: no ADR is added beyond the settled review scope plus the 0007 and 0008 ADRs", () => {
  const EXPECTED_ADRS = [
    "0001-config-json-only-no-environment-variables.md",
    "0002-captions-only-never-transcribe-audio.md",
    "0003-restructure-repo-for-solo-engineering.md",
    "0004-project-meta-structure.md",
    "0005-release-anchor-and-publishing.md",
    "0006-runner-image-migration.md",
    "0007-yt-transcribe-transcribe-opt-in.md",
    "0008-yt-transcript-managed-ytdlp-binary.md",
  ];

  const files = fs
    .readdirSync(ADR_DIR)
    .filter((file) => file.endsWith(".md"))
    .sort();

  assert.deepEqual(
    files,
    EXPECTED_ADRS,
    "only the yt-transcribe opt-in ADR (0007) and the managed-binary ADR (0008) may be added beyond the settled review scope"
  );

  const adr = fs.readFileSync(
    path.join(ADR_DIR, "0005-release-anchor-and-publishing.md"),
    "utf8"
  );

  assert.match(
    adr,
    /\*\*Status:\*\* Superseded/,
    "ADR 0005 must record that the workflow publisher was superseded"
  );
  assert.equal(
    adr.includes("The workflow is the only publisher"),
    false,
    "ADR 0005 must no longer name the workflow as the only publisher"
  );

  for (const phrase of [
    "Gitea is the public anchor for now",
    "Publishing is deferred behind the GitHub decision",
    "The vocabulary is pinned",
  ]) {
    assert.ok(
      adr.includes(phrase),
      `ADR 0005 must remain authoritative on: ${phrase}`
    );
  }
});

test("repo: no GitHub release path replaces the Gitea release", () => {
  const sources = [
    path.join(REPO, "scripts", "dev.mjs"),
    path.join(REPO, "scripts", "changelog", "release-notes.mjs"),
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    path.join(
      REPO,
      "skills",
      "setup-update-changelog",
      "assets",
      "scripts",
      "dev.mjs"
    ),
  ];

  const stripComments = (text) =>
    text
      .split("\n")
      .filter((line) => !/^\s*(#|\/\/)/.test(line))
      .join("\n");

  for (const file of sources) {
    const code = stripComments(fs.readFileSync(file, "utf8"));

    for (const pattern of [
      /\bgh\s+release\b/i,
      /softprops\/action-gh-release/i,
      /api\.github\.com/i,
      /github\.com\/[^/"'\s]+\/[^/"'\s]+\/releases/i,
    ]) {
      assert.ok(
        !pattern.test(code),
        `${path.relative(REPO, file)} contains a GitHub release path`
      );
    }
  }

  const skill = fs.readFileSync(
    path.join(REPO, "skills", "update-changelog", "SKILL.md"),
    "utf8"
  );

  assert.match(skill, /Gitea MCP `release_write`/);
  assert.ok(
    /git push origin main v<version>/.test(skill),
    "the release skill pushes main together with the tag"
  );
});

test("repo: legacy cmd files stay deleted", () => {
  for (const file of ["gitget.cmd", "gitpush.cmd"]) {
    assert.ok(
      !fs.existsSync(path.join(REPO, file)),
      `${file} must stay deleted`
    );

    const tracked = spawnSync("git", ["ls-files", "--", file], {
      cwd: REPO,
      encoding: "utf8",
    });

    assert.equal(tracked.status, 0, tracked.stderr);
    const trackedNames = tracked.stdout.trim();
    assert.equal(trackedNames, "", `${file} must stay untracked`);
  }
});

/*
  ---------------------------------------------------------------------------
  Dead scripts / docs guard
  ---------------------------------------------------------------------------
*/
test("repo: no references to retired scripts or docs", () => {
  const RETIRED = ["scripts/link-skills.sh", "docs/agent-process.md"];
  const EXCLUDED_DIRS = ["node_modules", "changelog"];
  const EXTENSIONS = [".md", ".js", ".mjs", ".sh", ".cmd", ".json", ".yaml"];
  const offenders = [];

  const walk = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const full = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        const rel = path.relative(REPO, full);

        if (EXCLUDED_DIRS.includes(entry.name)) continue;

        if (rel.startsWith(path.join("docs", "adr"))) continue;

        walk(full);
      } else if (
        EXTENSIONS.includes(path.extname(entry.name)) &&
        entry.name !== "CHANGELOG.md" &&
        full !== __filename
      ) {
        const content = fs.readFileSync(full, "utf8");

        for (const needle of RETIRED) {
          if (content.includes(needle)) {
            offenders.push(`${path.relative(REPO, full)} contains ${needle}`);
          }
        }
      }
    }
  };

  walk(REPO);
  assert.deepEqual(offenders, [], `offenders: ${offenders.join("; ")}`);
});

test("repo: changelog lib.test.mjs copies stay byte-identical", () => {
  const workingPath = path.join(REPO, "scripts", "changelog", "lib.test.mjs");

  const assetPath = path.join(
    REPO,
    "skills",
    "setup-update-changelog",
    "assets",
    "scripts",
    "changelog",
    "lib.test.mjs"
  );

  // Compare encoded bytes so invalid UTF-8 cannot mask a difference.
  assert.equal(
    fs.readFileSync(assetPath).toString("base64"),
    fs.readFileSync(workingPath).toString("base64"),
    "skills/setup-update-changelog/assets/scripts/changelog/lib.test.mjs must be byte-identical to scripts/changelog/lib.test.mjs"
  );
});

test("repo: batch files live only under scripts/helper, lib/helper, or the root helper.cmd", () => {
  const isAllowed = (rel) =>
    rel === "helper.cmd" ||
    rel.startsWith("scripts/helper/") ||
    rel.startsWith("lib/helper/");

  // Include new scripts while skipping ignored machine files like helper_custom.cmd.
  const GIT_TIMEOUT_MS = 10_000;

  const cmdFiles = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.cmd"],
    { cwd: REPO, encoding: "utf8", timeout: GIT_TIMEOUT_MS }
  )
    .split(/\r?\n/)
    .filter(Boolean);

  const offenders = cmdFiles.filter((rel) => !isAllowed(rel));

  assert.deepEqual(
    offenders,
    [],
    `cmd files outside the helper folders: ${offenders.join(", ")}`
  );
});

test("repo: the machine file stays ignored and untracked", () => {
  const ignore = spawnSync("git", ["check-ignore", "-q", "helper_custom.cmd"], {
    cwd: REPO,
  });

  assert.equal(ignore.status, 0, "helper_custom.cmd must be gitignored");

  const tracked = spawnSync("git", ["ls-files", "--", "helper_custom.cmd"], {
    cwd: REPO,
    encoding: "utf8",
  });

  const trackedName = tracked.stdout.trim();
  assert.equal(trackedName, "", "helper_custom.cmd must stay untracked");
});
