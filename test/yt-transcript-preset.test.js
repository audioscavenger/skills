"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const ytt = require("../skills/yt-transcript/ytt.js");

const REPO = path.join(__dirname, "..");
const PRESET = path.join(REPO, "scripts", "helper", "yt-transcript.cmd");
const COMMON = path.join(REPO, "lib", "helper", "common.cmd");
const SET_COLORS = path.join(REPO, "lib", "helper", "setColors.cmd");
const CRLF = "\r\n";
const IS_WINDOWS = process.platform === "win32";

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yt-preset-"));

  const env = {
    ...process.env,
    USERPROFILE: path.join(root, "home"),
    APPDATA: path.join(root, "appdata"),
    LOCALAPPDATA: path.join(root, "local"),
  };

  fs.mkdirSync(env.USERPROFILE, { recursive: true });
  fs.mkdirSync(env.APPDATA, { recursive: true });
  fs.mkdirSync(env.LOCALAPPDATA, { recursive: true });

  const scriptPath = path.join(root, "scripts", "helper", "yt-transcript.cmd");
  fs.mkdirSync(path.dirname(scriptPath), { recursive: true });
  fs.copyFileSync(PRESET, scriptPath);

  const helperDir = path.join(root, "lib", "helper");
  fs.mkdirSync(helperDir, { recursive: true });
  fs.copyFileSync(COMMON, path.join(helperDir, path.basename(COMMON)));
  fs.copyFileSync(SET_COLORS, path.join(helperDir, path.basename(SET_COLORS)));

  return { root, env, scriptPath };
}

function runPreset(sandbox, lines) {
  const answersFile = path.join(sandbox.root, "answers.txt");
  const answers = lines.map((line) => `${line}${CRLF}`).join("");

  fs.writeFileSync(answersFile, answers);

  return spawnSync("cmd.exe", ["/c", `${sandbox.scriptPath} < answers.txt`], {
    cwd: sandbox.root,
    env: sandbox.env,
    encoding: "utf8",
  });
}

function configPath(sandbox) {
  return path.join(
    sandbox.env.USERPROFILE,
    ".config",
    "yt-transcript",
    "config.json"
  );
}

function readConfig(sandbox) {
  return JSON.parse(fs.readFileSync(configPath(sandbox), "utf8"));
}

function writeConfig(sandbox, value) {
  const file = configPath(sandbox);

  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

if (!IS_WINDOWS) {
  test("yt-transcript preset tests skipped on non-win32 platform", () => {
    assert.ok(true);
  });
} else {
  test("yt-transcript preset lists profiles, defaults first, and writes a config yt-transcript accepts", () => {
    const sandbox = makeSandbox();

    const firefoxProfile = path.join(
      sandbox.env.APPDATA,
      "Mozilla",
      "Firefox",
      "Profiles",
      "aaa.default"
    );

    const chromeProfile = path.join(
      sandbox.env.LOCALAPPDATA,
      "Google",
      "Chrome",
      "User Data",
      "Default"
    );

    const edgeProfile = path.join(
      sandbox.env.LOCALAPPDATA,
      "Microsoft",
      "Edge",
      "User Data",
      "Profile 1"
    );

    fs.mkdirSync(firefoxProfile, { recursive: true });
    fs.mkdirSync(chromeProfile, { recursive: true });
    fs.mkdirSync(edgeProfile, { recursive: true });

    try {
      const runRes = runPreset(sandbox, ["", "3"]);
      const config = readConfig(sandbox);
      const normalized = ytt.normalizeConfig(config, () => null);

      assert.equal(runRes.status, 0, runRes.stderr || runRes.stdout);
      assert.match(runRes.stdout, /firefox: .*aaa\.default/);
      assert.match(runRes.stdout, /chrome: .*User Data\\Default/);
      assert.match(runRes.stdout, /edge: .*Profile 1/);
      assert.match(runRes.stdout, /YouTube refuses caption requests/);
      assert.equal(config.defaultBrowser, "firefox");
      assert.deepEqual(config.browsers, [
        { name: "firefox", profile: firefoxProfile },
      ]);
      assert.equal(config.transcriber, undefined);
      assert.equal(normalized.defaultBrowser, "firefox");
      assert.equal(normalized.browsers.length, 1);
    } finally {
      fs.rmSync(sandbox.root, { recursive: true, force: true });
    }
  });

  test("yt-transcript preset accepts a pasted profile path and an existing whisper executable", () => {
    const sandbox = makeSandbox();

    const chromeBase = path.join(
      sandbox.env.LOCALAPPDATA,
      "Google",
      "Chrome",
      "User Data"
    );

    const pastedProfile = path.join(chromeBase, "Profile 7");
    const whisperExe = path.join(sandbox.root, "faster-whisper-xxl.exe");
    const edgeEntry = { name: "edge", profile: "C:\\Data\\Edge\\Default" };

    fs.mkdirSync(pastedProfile, { recursive: true });
    fs.writeFileSync(whisperExe, "");
    writeConfig(sandbox, {
      keepMe: "yes",
      browsers: [edgeEntry],
      transcriber: {
        model: "small",
        ffmpegBin: "C:\\tools\\ffmpeg.exe",
        whisperBin: null,
      },
    });

    try {
      const runRes = runPreset(sandbox, [pastedProfile, "1", whisperExe]);
      const config = readConfig(sandbox);

      assert.equal(runRes.status, 0, runRes.stderr || runRes.stdout);
      assert.equal(config.keepMe, "yes");
      assert.equal(config.defaultBrowser, "chrome");
      assert.deepEqual(config.browsers, [
        edgeEntry,
        { name: "chrome", profile: pastedProfile },
      ]);
      assert.equal(config.transcriber.model, "small");
      assert.equal(config.transcriber.ffmpegBin, "C:\\tools\\ffmpeg.exe");
      assert.equal(config.transcriber.whisperBin, whisperExe);
    } finally {
      fs.rmSync(sandbox.root, { recursive: true, force: true });
    }
  });

  test("yt-transcript preset skip leaves existing transcriber fields untouched", () => {
    const sandbox = makeSandbox();

    const firefoxProfile = path.join(
      sandbox.env.APPDATA,
      "Mozilla",
      "Firefox",
      "Profiles",
      "default.release"
    );

    const existingTranscriber = {
      whisper: "Faster-Whisper-XXL",
      ffmpegBin: "C:\\ffmpeg\\ffmpeg.exe",
      whisperBin: "C:\\whisper\\faster-whisper-xxl.exe",
      model: "medium",
      keepMediaFiles: true,
    };

    fs.mkdirSync(firefoxProfile, { recursive: true });
    writeConfig(sandbox, {
      customKey: { nested: 1 },
      transcriber: existingTranscriber,
    });

    try {
      const runRes = runPreset(sandbox, ["", "3"]);
      const config = readConfig(sandbox);

      assert.equal(runRes.status, 0, runRes.stderr || runRes.stdout);
      assert.deepEqual(config.transcriber, existingTranscriber);
      assert.deepEqual(config.customKey, { nested: 1 });
      assert.equal(config.defaultBrowser, "firefox");
    } finally {
      fs.rmSync(sandbox.root, { recursive: true, force: true });
    }
  });

  test("yt-transcript preset download mode aborts without a destination folder", () => {
    const sandbox = makeSandbox();

    const firefoxProfile = path.join(
      sandbox.env.APPDATA,
      "Mozilla",
      "Firefox",
      "Profiles",
      "default.release"
    );

    fs.mkdirSync(firefoxProfile, { recursive: true });

    try {
      const runRes = runPreset(sandbox, ["", "2", ""]);

      assert.notEqual(runRes.status, 0);
      const configExists = fs.existsSync(configPath(sandbox));
      assert.equal(configExists, false);
      assert.match(runRes.stdout, /download was not started/);
      assert.match(runRes.stdout, /No config written/);
    } finally {
      fs.rmSync(sandbox.root, { recursive: true, force: true });
    }
  });
}
