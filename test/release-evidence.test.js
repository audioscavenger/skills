/*
 * Durable evidence checks for the five corrected Gitea Releases.
 *
 * The fixture holds published bodies read through Gitea MCP, plus the local
 * changelog bullets at recording time. The verifier is exercised with a
 * simulated MCP payload so the check stays offline, and drift cases prove a
 * future name, headline, or bullet change stops the verification.
 *
 * Run with: npm test
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const REPO = path.join(__dirname, "..");

const FIXTURE_PATH = path.join(
  REPO,
  "test",
  "fixtures",
  "published-releases.json"
);

const VERIFIER = path.join(REPO, "scripts", "verify-release-evidence.mjs");

const fixture = JSON.parse(fs.readFileSync(FIXTURE_PATH, "utf8"));

const index = JSON.parse(
  fs.readFileSync(path.join(REPO, "changelog", "index.json"), "utf8")
);

// Build the shape returned by a Gitea MCP release_read list call.
function mcpPayload() {
  return fixture.releases.map((release) => ({
    tag_name: release.tag,
    title: release.name,
    body: release.body,
  }));
}

function runVerifier(payload) {
  return spawnSync(process.execPath, [VERIFIER], {
    cwd: REPO,
    encoding: "utf8",
    input: JSON.stringify(payload),
  });
}

test("evidence: fixture records five releases and local changelog drift", () => {
  assert.equal(fixture.releases.length, 5);
  assert.equal(fixture.headlineSource, "changelog/index.json");

  for (const release of fixture.releases) {
    assert.equal(release.name, `v${release.version}`);
    assert.equal(release.tag, release.name);

    assert.ok(
      release.body.startsWith(`${release.headline}\n\n### `),
      `${release.tag} body must open with the headline before a group`
    );

    assert.deepEqual(
      release.bullets,
      release.body
        .split("\n")
        .filter((line) => line.startsWith("- "))
        .map((line) => line.slice(2))
    );

    const entry = index.find((item) => item.version === release.version);

    assert.ok(entry, `changelog/index.json has no ${release.version}`);
    assert.equal(entry.title, release.headline);
    assert.equal(release.localIndexAtRecording.title, release.headline);

    const published = release.bullets;

    const local = release.localIndexAtRecording.bullets.map(
      (item) => item.text
    );

    assert.notDeepEqual(
      published,
      local,
      `${release.tag} must record local changelog drift`
    );
  }
});

test("evidence: verifier accepts a Gitea MCP payload matching the fixture", () => {
  const result = runVerifier(mcpPayload());

  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /OK v1\.6\.4: name, headline, body, 2 bullets/);
  assert.match(result.stdout, /OK v1\.5\.33: name, headline, body, 2 bullets/);
  assert.match(
    result.stdout,
    /PASS 5 releases verified against test\/fixtures\/published-releases\.json/
  );
});

test("evidence: verifier rejects name, headline, and bullet drift", () => {
  const target = fixture.releases[0];

  const cases = [
    {
      field: "name",
      change: (release) => {
        release.title = "Wrong name";
      },
      message: /name drift/,
    },
    {
      field: "headline",
      change: (release) => {
        release.body = release.body.replace(target.headline, "Wrong headline");
      },
      message: /headline drift in published body/,
    },
    {
      field: "bullet",
      change: (release) => {
        release.body = release.body.replace(
          `- ${target.bullets[0]}`,
          "- Wrong bullet."
        );
      },
      message: /bullet drift/,
    },
  ];

  for (const item of cases) {
    const payload = mcpPayload();

    item.change(payload[0]);

    const result = runVerifier(payload);

    assert.equal(
      result.status,
      1,
      `${item.field} drift must fail: ${result.stdout} ${result.stderr}`
    );
    assert.match(
      result.stdout + result.stderr,
      item.message,
      `${item.field} drift needs a named failure`
    );
  }
});
