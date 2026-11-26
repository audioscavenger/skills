#!/usr/bin/env node
/*
 * Check a Gitea MCP release_read payload against the recorded Release evidence.
 * The payload arrives as a JSON file argument or on stdin. Any name, headline,
 * body, or bullet drift exits 1 so a future correction can compare before and
 * after state instead of trusting a remembered body.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const FIXTURE_PATH = path.join(
  ROOT,
  "test",
  "fixtures",
  "published-releases.json"
);

const INDEX_PATH = path.join(ROOT, "changelog", "index.json");

// Accept the raw release_read array or a wrapper with a releases array.
function payloadReleases(argument) {
  const text = argument
    ? fs.readFileSync(path.resolve(argument), "utf8")
    : fs.readFileSync(0, "utf8");

  const parsed = JSON.parse(text);

  const releases = Array.isArray(parsed) ? parsed : parsed.releases;

  if (!Array.isArray(releases)) {
    throw new Error("payload must be a Gitea release_read array");
  }

  return releases;
}

// Published bullets are the lines under the group headings in a Release body.
function bulletsFromBody(body) {
  return body
    .split("\n")
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2));
}

// Compare one live release with its fixture entry and the generated index.
function verifyRelease(live, expected, index) {
  const errors = [];
  const tag = expected.tag;
  const firstParagraph = live.body.split("\n\n")[0];
  const afterHeadline = live.body.slice(firstParagraph.length);
  const indexEntry = index.find((entry) => entry.version === expected.version);
  const bullets = bulletsFromBody(live.body);

  if (
    live.title !== expected.name ||
    expected.name !== `v${expected.version}`
  ) {
    errors.push(
      `${tag}: name drift, published ${JSON.stringify(live.title)}, recorded ${JSON.stringify(expected.name)}`
    );
  }

  if (live.tag_name !== tag) {
    errors.push(
      `${tag}: tag drift, published ${JSON.stringify(live.tag_name)}, recorded ${JSON.stringify(tag)}`
    );
  }

  if (!indexEntry || indexEntry.title !== expected.headline) {
    errors.push(`${tag}: headline drift against changelog/index.json`);
  }

  if (firstParagraph !== expected.headline) {
    errors.push(`${tag}: headline drift in published body`);
  }

  if (!afterHeadline.startsWith("\n\n### ")) {
    errors.push(`${tag}: body does not open with the headline before a group`);
  }

  if (live.body !== expected.body) {
    errors.push(`${tag}: body drift`);
  }

  if (JSON.stringify(bullets) !== JSON.stringify(expected.bullets)) {
    errors.push(
      `${tag}: bullet drift, published ${bullets.length}, recorded ${expected.bullets.length}`
    );
  }

  return {
    errors,
    line: `${expected.name}: name, headline, body, ${bullets.length} bullets`,
  };
}

function main() {
  const releases = payloadReleases(process.argv[2]);
  const fixture = JSON.parse(fs.readFileSync(FIXTURE_PATH, "utf8"));
  const index = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  const byTag = new Map(releases.map((release) => [release.tag_name, release]));
  const errors = [];
  const passed = [];

  for (const expected of fixture.releases) {
    const live = byTag.get(expected.tag);

    if (!live) {
      errors.push(`${expected.tag}: release missing from Gitea MCP payload`);
      continue;
    }

    const result = verifyRelease(live, expected, index);

    errors.push(...result.errors);

    if (result.errors.length === 0) {
      passed.push(result.line);
    }
  }

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(`FAIL ${error}`);
    }

    process.exitCode = 1;

    return;
  }

  for (const line of passed) {
    console.log(`OK ${line}`);
  }

  console.log(
    `PASS ${passed.length} releases verified against test/fixtures/published-releases.json`
  );
}

main();
