"use strict";

/*
 * End-to-end tests for the ytt.js CLI: what it reads, and what it leaves in
 * ~/.config/yt-transcript/config.json.
 *
 * The unit tests pin what the config layer produces in memory. These pin what
 * actually lands on disk after a real process runs, which is where every one of
 * these bugs was invisible: the in-memory value looked fine, the file was the
 * casualty.
 *
 * Each run gets a throwaway home, so the developer's real config.json is never
 * read or overwritten. PATH is emptied so the yt-dlp spawn fails fast and
 * deterministically instead of reaching the network.
 *
 * Run with: npm test
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const YTT = path.join(__dirname, "..", "skills", "yt-transcript", "ytt.js");
const CONFIG_REL = path.join(".config", "yt-transcript", "config.json");

// A plain watch URL: no "playlist" in it, so the playlist expansion stays out
// of the way and the only spawn is the one we expect to fail.
const URL = "https://www.youtube.com/watch?v=jNQXAC9IVRw";

function sandboxHome(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "ytt-home-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));

  return home;
}

/*
  Redirects everything the script resolves relative to a home: the config dir,
  the browser profile probes (which read APPDATA/LOCALAPPDATA on Windows and
  os.homedir() elsewhere), and os.tmpdir() for the batch file.
*/
function run(home, args, extraEnv = {}) {
  /*
    Neutralize managed download: the suite is offline, so force an explicit
    binary. Without this, a run with no --ytdlp-bin triggers ensureYtdlp's
    network fetch. PATH is emptied either way, so spawn fails fast.

    Deviation: this injects --ytdlp-bin yt-dlp, so the offline suite does not
    exercise the managed default path at all. That path is covered by live
    verification on the maintainer machine per #88 instead.
  */
  const runArgs = args.includes("--ytdlp-bin")
    ? args
    : [...args, "--ytdlp-bin", "yt-dlp"];

  // A hung child would hang the whole suite; bound each run.
  const RUN_TIMEOUT_MS = 60_000;

  return spawnSync(process.execPath, [YTT, ...runArgs], {
    encoding: "utf8",
    timeout: RUN_TIMEOUT_MS,
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      APPDATA: path.join(home, "AppData", "Roaming"),
      LOCALAPPDATA: path.join(home, "AppData", "Local"),
      TMP: home,
      TEMP: home,
      TMPDIR: home,
      PATH: "",
      ...extraEnv,
    },
  });
}

const configPath = (home) => path.join(home, CONFIG_REL);

const readConfig = (home) =>
  JSON.parse(fs.readFileSync(configPath(home), "utf8"));

const writeConfig = (home, cfg) => {
  fs.mkdirSync(path.dirname(configPath(home)), { recursive: true });
  fs.writeFileSync(
    configPath(home),
    JSON.stringify(cfg, null, 2) + "\n",
    "utf8"
  );
};

test("skill:yt-transcript: cli: a first run creates config.json with the defaults in it", (t) => {
  const home = sandboxHome(t);
  const r = run(home, [URL]);

  // yt-dlp is not on the emptied PATH, so the run fails here on purpose. What
  // matters is that it got far enough to create the config.
  assert.notEqual(r.status, 0);
  const cfg = readConfig(home);
  assert.equal(cfg.defaultBrowser, "firefox");
  assert.equal(cfg.defaultLang, null);
  assert.ok(
    cfg.storageDir.endsWith(path.join(".config", "yt-transcript", "history"))
  );
  assert.deepEqual(cfg.browsers, [{ name: "firefox", profile: null }]);
});

test("skill:yt-transcript: cli: a hand-added key survives a real run", (t) => {
  // Regression, end to end: the normalizer used to rebuild the config from a
  // fixed four-key object and write that over the file, deleting anything else.
  const home = sandboxHome(t);
  writeConfig(home, { defaultBrowser: "firefox", myOwnSetting: "keep me" });

  run(home, [URL]);

  const config = readConfig(home);
  assert.equal(config.myOwnSetting, "keep me");
});

test("skill:yt-transcript: cli: a user-edited storage dir is respected, not reset to the default", (t) => {
  const home = sandboxHome(t);
  const mine = path.join(home, "my-subs");
  writeConfig(home, {
    defaultBrowser: "firefox",
    storageDir: mine,
    defaultLang: null,
  });

  run(home, [URL]);

  const config = readConfig(home);
  assert.equal(config.storageDir, mine);
  assert.ok(
    fs.existsSync(mine),
    "the configured dir should be the one created"
  );
});

test("skill:yt-transcript: cli: environment variables are ignored", (t) => {
  // These settings used to be readable as YTT_STORAGE_DIR / YTT_OUTPUT_DIR.
  // There are none now, so setting them must change nothing at all.
  const home = sandboxHome(t);
  const sentinel = path.join(home, "from-env");
  writeConfig(home, {
    defaultBrowser: "firefox",
    storageDir: null,
    defaultLang: null,
  });

  run(home, [URL], { YTT_STORAGE_DIR: sentinel, YTT_OUTPUT_DIR: sentinel });

  assert.ok(
    !fs.existsSync(sentinel),
    "an env var must not redirect the storage dir"
  );
  assert.ok(
    fs.existsSync(path.join(home, ".config", "yt-transcript", "history")),
    "the config default is where subs belong"
  );
});

test("skill:yt-transcript: cli: running twice leaves the config byte-identical", (t) => {
  const home = sandboxHome(t);
  writeConfig(home, {
    defaultBrowser: "firefox",
    defaultLang: "de",
    myOwnSetting: "keep me",
  });

  run(home, [URL]);
  const first = fs.readFileSync(configPath(home), "utf8");
  run(home, [URL]);
  const second = fs.readFileSync(configPath(home), "utf8");

  assert.equal(second, first);
});

test("skill:yt-transcript: cli: a corrupt config.json is rebuilt rather than crashing the run", (t) => {
  const home = sandboxHome(t);
  fs.mkdirSync(path.dirname(configPath(home)), { recursive: true });
  fs.writeFileSync(configPath(home), "{ not json at all", "utf8");

  const r = run(home, [URL]);

  const config = readConfig(home);
  assert.equal(config.defaultBrowser, "firefox");
  assert.doesNotMatch(r.stderr, /is not a function|of undefined/);
});

test("skill:yt-transcript: cli: --scan-browsers reports no browsers in an empty sandbox and still writes config", (t) => {
  const home = sandboxHome(t);

  const r = run(home, ["--scan-browsers"]);

  assert.equal(r.status, 0);
  assert.match(r.stdout, /Detected browsers:/);
  const config = readConfig(home);
  assert.equal(config.defaultBrowser, "firefox");
});

test("skill:yt-transcript: cli: --transcribe fails loudly when the storage dir cannot be created", (t) => {
  /*
    Regression: the transcribe path used to swallow this and carry on, so
    every later write failed with no word about the real cause. A directory
    under a regular file cannot be created on any platform.
  */
  const home = sandboxHome(t);
  const blocker = path.join(home, "blocker");
  const outputDir = path.join(blocker, "sub");
  fs.writeFileSync(blocker, "", "utf8");

  const r = run(home, ["--transcribe", "--output-dir", outputDir, URL]);

  assert.notEqual(r.status, 0);
  assert.ok(
    r.stderr.includes(outputDir),
    `the failing path should be named, got: ${r.stderr}`
  );
  assert.doesNotMatch(
    r.stderr,
    /Faster-Whisper-XXL/,
    "the run must stop at the mkdir, not reach the transcriber precheck"
  );
  assert.doesNotMatch(r.stderr, /^\s+at /m, "report a message, not a stack");
});

test("skill:yt-transcript: cli: --transcribe flag is parsed correctly", (t) => {
  const home = sandboxHome(t);
  const r = run(home, ["--transcribe", URL]);

  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Faster-Whisper-XXL/);
});

test("skill:yt-transcript: cli: branch selection between captions and transcribe", (t) => {
  const home = sandboxHome(t);
  const r1 = run(home, [URL]);
  const r2 = run(home, ["--transcribe", URL]);

  assert.notEqual(r1.status, 0);
  assert.notEqual(r2.status, 0);
  assert.doesNotMatch(r1.stderr, /Faster-Whisper-XXL/);
  assert.match(r2.stderr, /Faster-Whisper-XXL/);
});
