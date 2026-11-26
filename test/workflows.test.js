/*
 * Workflow guardrails.
 *
 * The Gitea Actions job container cannot resolve the runner's internal
 * address, and a release action that reaches the network by that address
 * fails with "Could not resolve host: server". Two runs of v1.5.0 were lost
 * to that before the address was pinned to the public instance. A third was
 * lost to a gt flag that does not exist.
 *
 * These are mechanical checks, so they live here rather than in a review
 * rule: a banned action, an address nothing may reach, a flag gt does not
 * know, and a workflow that is not parseable.
 *
 * Run with: npm test
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const REPO = path.join(__dirname, "..");
const WORKFLOW_DIR = path.join(REPO, ".github", "workflows");

/*
  The runner's own address for the Gitea instance. It resolves inside the
  runner container but not inside a job container, so no workflow may reach
  the network by it.
*/
const INTERNAL_ADDRESS = "http://server:3000";

// Actions that reach the network by that address. The release step uses gt
// instead, which talks to the public instance URL.
const BANNED_ACTIONS = ["softprops/action-gh-release"];

const workflowFiles = fs
  .readdirSync(WORKFLOW_DIR)
  .filter((f) => /\.ya?ml$/.test(f));

const readWorkflow = (name) =>
  fs.readFileSync(path.join(WORKFLOW_DIR, name), "utf8");

const hasCommand = (cmd) => {
  // Direct binary check (works in both bash and cmd.exe through node); skip
  // shell wrapping to avoid path divergence between the OS shell and bash.
  const r = spawnSync(cmd, ["--version"], { encoding: "utf8", timeout: 5000 });

  return r.status === 0;
};

test("workflow: syntax: expected workflow files present", () => {
  assert.ok(workflowFiles.length > 0, "no workflow files found");
  assert.ok(
    workflowFiles.includes("release.yml"),
    `expected release.yml in ${workflowFiles.join(", ")}`
  );
});

test("workflow: syntax: internal instance address never reached", () => {
  for (const file of workflowFiles) {
    const lines = readWorkflow(file).split("\n");

    for (const [i, raw] of lines.entries()) {
      const line = raw.trim();

      // A comment may name the address to explain it. A command may not
      // reach it.
      if (line.startsWith("#")) continue;

      if (!line.includes(INTERNAL_ADDRESS)) continue;
      // The one legitimate mention is the rewrite that maps it onto the
      // public URL. Anything else would try to reach it.
      assert.ok(
        line.includes("insteadOf"),
        `${file}:${i + 1} reaches ${INTERNAL_ADDRESS}, which does not resolve inside a job container. ` +
          "Use the public instance URL (https://gitea.derewonko.com) instead."
      );
    }
  }
});

test("workflow: syntax: no banned release action", () => {
  for (const file of workflowFiles) {
    const lines = readWorkflow(file).split("\n");

    for (const [i, raw] of lines.entries()) {
      const line = raw.trim();

      if (line.startsWith("#")) continue;

      for (const action of BANNED_ACTIONS) {
        assert.ok(
          !line.includes(action),
          `${file}:${i + 1} uses ${action}. Use "gt release create" against the public instance URL.`
        );
      }
    }
  }
});

test(
  "workflow: syntax: every gt command flag is valid",
  {
    skip: hasCommand("gt") ? false : "gt is not on PATH",
  },
  () => {
    // Ask gt itself which flags exist, so the check cannot drift from the
    // installed CLI. A subcommand gt does not know fails the check.
    const knownFlags = new Map();

    const flagsFor = (subcommand) => {
      if (knownFlags.has(subcommand)) return knownFlags.get(subcommand);

      const r = spawnSync("gt", [...subcommand.split(" "), "--help"], {
        encoding: "utf8",
      });

      const flags = r.status === 0 ? new Set() : null;

      if (flags) {
        for (const m of r.stdout.matchAll(/--([a-z][a-z0-9-]*)/g))
          flags.add(m[1]);
      }

      knownFlags.set(subcommand, flags);

      return flags;
    };

    for (const file of workflowFiles) {
      const content = readWorkflow(file);

      // Match "gt <subcommand> ... --flag" invocations inside run blocks.
      for (const line of content.split("\n")) {
        const m = line.match(/\bgt\s+((?:release|issue|auth)\s+[a-z]+)\b(.*)$/);

        if (!m) continue;
        const [, subcommand, tail] = m;
        const known = flagsFor(subcommand);
        assert.ok(
          known,
          `gt has no subcommand "${subcommand}" (checked in ${file})`
        );

        for (const flagMatch of tail.matchAll(/--([a-z][a-z0-9-]*)/g)) {
          assert.ok(
            known.has(flagMatch[1]),
            `${file}: "gt ${subcommand}" has no --${flagMatch[1]} flag. ` +
              `Known flags: ${[...known].sort().join(", ")}`
          );
        }
      }
    }
  }
);

test("workflow: release: release created with gt", () => {
  const content = readWorkflow("release.yml");
  assert.match(
    content,
    /gt\s+release\s+create/,
    "release.yml must create the release with gt"
  );
  assert.match(content, /--no-input/, "gt must use --no-input");
});

test("workflow: release: tag checked against package.json", () => {
  const content = readWorkflow("release.yml");
  assert.match(
    content,
    /GITHUB_REF_NAME/,
    "release.yml must compare the tag with the version"
  );
  assert.match(
    content,
    /package\.json/,
    "release.yml must read the version from package.json"
  );
});

test(
  "workflow: syntax: all YAML files valid",
  {
    skip: hasCommand("yq") ? false : "yq is not on PATH",
  },
  () => {
    // yq parses and re-emits; a parse error exits non-zero.
    for (const file of workflowFiles) {
      const r = spawnSync("yq", ["eval", ".", path.join(WORKFLOW_DIR, file)], {
        encoding: "utf8",
      });

      assert.equal(
        r.status,
        0,
        `${file} is not valid YAML: ${(r.stderr || "").trim()}`
      );
    }
  }
);

test("every workflow starts with a Preflight step", () => {
  for (const file of workflowFiles) {
    const lines = readWorkflow(file).split("\n");
    const idx = lines.findIndex((l) => /^\s*-\s*name:\s*Preflight\s*$/.test(l));
    assert.ok(idx !== -1, `${file}: missing a "Preflight" step`);
  }
});

test("workflows that checkout rewrite the git address and preflight first", () => {
  for (const file of workflowFiles) {
    const content = readWorkflow(file);

    if (!content.includes("actions/checkout")) continue;
    const lines = content.split("\n");

    const preflightIdx = lines.findIndex((l) =>
      /^\s*-\s*name:\s*Preflight\s*$/.test(l)
    );

    const rewriteIdx = lines.findIndex((l) => /insteadOf/.test(l));

    const checkoutIdx = lines.findIndex((l) =>
      l.includes("uses: actions/checkout")
    );

    assert.ok(
      preflightIdx !== -1,
      `${file}: checkout present but no Preflight step`
    );
    assert.ok(
      rewriteIdx !== -1,
      `${file}: checkout present but no git address rewrite`
    );
    assert.ok(
      preflightIdx < checkoutIdx,
      `${file}: Preflight must precede Checkout`
    );
    assert.ok(
      rewriteIdx < checkoutIdx,
      `${file}: git rewrite must precede Checkout`
    );
  }
});

const activeLines = (content) =>
  content
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");

test("workflow: release: v-tag push is the publication trigger", () => {
  const release = readWorkflow("release.yml");

  assert.match(
    release,
    /on:\s*\n\s+push:\s*\n\s+tags:\s*\n\s+- "v\*"/,
    "release.yml must run only on v* tag pushes"
  );

  for (const file of workflowFiles) {
    if (file === "release.yml") continue;

    assert.ok(
      !activeLines(readWorkflow(file)).includes("tags:"),
      `${file} must not publish on a tag`
    );
  }
});

test("workflow: release: release.yml is the only publisher under ADR 0005", () => {
  const adr = fs.readFileSync(
    path.join(REPO, "docs", "adr", "0005-release-anchor-and-publishing.md"),
    "utf8"
  );

  assert.match(
    adr,
    /The workflow is the only publisher/,
    "ADR 0005 must keep the workflow as the only publisher"
  );

  const publisher =
    /gt\s+release\s+create|softprops\/action-gh-release|\bgh\s+release\b/g;

  for (const file of workflowFiles) {
    const calls = activeLines(readWorkflow(file)).match(publisher) || [];

    if (file === "release.yml") {
      assert.deepEqual(
        calls,
        ["gt release create"],
        "release.yml must create the Gitea release with gt"
      );
    } else {
      assert.deepEqual(calls, [], `${file} must not create a release`);
    }
  }
});

test("workflow: release: Gitea public instance anchors the release path", () => {
  const content = readWorkflow("release.yml");

  assert.match(
    content,
    /curl -sSf -o \/dev\/null https:\/\/gitea\.derewonko\.com\/api\/v1\/version/,
    "preflight must reach the public Gitea instance"
  );
  assert.match(
    content,
    /GITEA_INSTANCE_URL: https:\/\/gitea\.derewonko\.com/,
    "gt must target the public Gitea instance"
  );
  assert.match(
    content,
    /gt auth login[^\n]*--host https:\/\/gitea\.derewonko\.com/,
    "gt login must target the public Gitea instance"
  );
  assert.match(
    content,
    /gt release create --no-input --repo audioscavenger\/skills/,
    "the release must be created on the public Gitea repo"
  );
  assert.ok(
    !content.includes("github.com"),
    "no GitHub URL may publish a release"
  );
});
