/*
 * Live end-to-end test for the --transcribe fallback path when captions are absent.
 *
 * Gated on git changes to skills/yt-transcript/ytt.js or
 * skills/yt-transcript/lib/transcribe.js (working tree vs HEAD, or HEAD~1..HEAD
 * for a just-committed change) so default offline npm test skips this file
 * with zero YouTube or Whisper calls.
 *
 * Run with: npm test
 */

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const REPO_ROOT = path.resolve(__dirname, "..");
const YTT = path.join(REPO_ROOT, "skills", "yt-transcript", "ytt.js");

const WATCHED_SCRIPTS = [
  "skills/yt-transcript/ytt.js",
  "skills/yt-transcript/lib/transcribe.js",
];

const VIDEO_URL = "https://www.youtube.com/watch?v=sQ9K9r2b5uI";
const VIDEO_ID = "sQ9K9r2b5uI";
const TEN_MIN_MS = 600_000;

// Compute watched transcript scripts with uncommitted or HEAD~1..HEAD changes.
function getChangedScripts() {
  const ranges = [
    ["diff", "--name-only", "HEAD", "--", ...WATCHED_SCRIPTS],
    ["diff", "--name-only", "HEAD~1..HEAD", "--", ...WATCHED_SCRIPTS],
  ];

  for (const args of ranges) {
    try {
      const res = spawnSync("git", args, {
        cwd: REPO_ROOT,
        encoding: "utf8",
      });

      if (res.error || res.status !== 0) continue;
      const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);

      if (lines.length > 0) return lines;
    } catch {
      return [];
    }
  }

  return [];
}

// Resolve history dir from the real user config, falling back to default path.
function resolveHistoryDir() {
  const configDir = path.join(os.homedir(), ".config", "yt-transcript");
  const configPath = path.join(configDir, "config.json");

  try {
    const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));

    if (cfg && cfg.storageDir) return String(cfg.storageDir);
  } catch {
    /* ignore: fall back to default history directory */
  }

  return path.join(configDir, "history");
}

// Find stored files for the target video id matching the given extension.
function findVideoFiles(historyDir, ext) {
  if (!fs.existsSync(historyDir)) return [];
  const re = new RegExp(`^subs-.*-${VIDEO_ID}\\.${ext}$`);

  return fs.readdirSync(historyDir).filter((f) => re.test(f));
}

const changedScripts = getChangedScripts();

const skipReason =
  changedScripts.length > 0
    ? false
    : "no changes to skills/yt-transcript/ytt.js or lib/transcribe.js";

test(
  "skill:yt-transcript: transcription: fallback path without captions",
  { skip: skipReason, timeout: TEN_MIN_MS },
  () => {
    const historyDir = resolveHistoryDir();

    for (const ext of ["md", "text", "m4a"]) {
      for (const f of findVideoFiles(historyDir, ext)) {
        fs.rmSync(path.join(historyDir, f), { force: true });
      }
    }

    const r = spawnSync(
      process.execPath,
      [YTT, "--transcribe", "--dump", VIDEO_URL],
      { encoding: "utf8", timeout: TEN_MIN_MS }
    );

    assert.equal(r.status, 0, `stderr: ${r.stderr}`);

    const stdout = r.stdout || "";
    assert.ok(
      stdout.length > 1000,
      `expected stdout > 1000 chars, got ${stdout.length}`
    );
    assert.doesNotMatch(stdout, /^\s+at /m, "stdout must not contain stack");

    const mdFiles = findVideoFiles(historyDir, "md");

    assert.equal(mdFiles.length, 1, `expected 1 .md file, got ${mdFiles}`);

    const mdContent = fs.readFileSync(
      path.join(historyDir, mdFiles[0]),
      "utf8"
    );

    assert.ok(mdContent.length > 0, "history .md file must be non-empty");
    assert.match(mdContent, /black jack/i);

    const indexPath = path.join(historyDir, "index.json");
    const index = JSON.parse(fs.readFileSync(indexPath, "utf8"));
    const entry = index.find((e) => e && e.id === VIDEO_ID);
    assert.ok(entry, `expected index.json entry for ${VIDEO_ID}`);
    assert.equal(entry.source, "transcribed");
    assert.equal(entry.vtt, undefined, "transcribed entry must not have vtt");

    const textFiles = findVideoFiles(historyDir, "text");
    assert.deepEqual(textFiles, []);
    const m4aFiles = findVideoFiles(historyDir, "m4a");
    assert.deepEqual(m4aFiles, []);
  }
);
