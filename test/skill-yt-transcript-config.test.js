/*
 * Unit tests for ytt.js's settings and caption-policy layers.
 *
 * These exist because every bug this file had was the same shape: the tool
 * wrote a wrong value into ~/.config/yt-transcript/config.json and nothing
 * complained until a user's setting silently vanished. Asserting on the shape
 * of the normalized object, and on idempotency, pins that class of bug down.
 *
 * Run with: npm test
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const ytt = require("../skills/yt-transcript/ytt.js");

const {
  normalizeConfig,
  resolveSettings,
  buildYtdlpArgs,
  idFromFileName,
  selectVttFiles,
} = ytt;

// Stand-in for the filesystem probe. Names are recognisable in assertions, and
// passing it in keeps these tests off the real machine's browser profiles.
const stubDetect = (name) => `DETECTED:${name}`;

// Records which browsers detection was asked about, so a test can assert that
// detection did NOT run when an answer was already configured.
function spyDetect() {
  const asked = [];

  const detect = (name) => {
    asked.push(name);

    return `DETECTED:${name}`;
  };

  detect.asked = asked;

  return detect;
}

// The path a first run writes into config.json.
const DEFAULT_HISTORY = path.join(".config", "yt-transcript", "history");
const endsWithHistory = (p) => p.endsWith(DEFAULT_HISTORY);

const cli = (over = {}) => ({
  browser: null,
  profile: null,
  lang: null,
  outputDir: null,
  nodePath: null,
  ...over,
});

/*
  ---------------------------------------------------------------------------
  normalizeConfig: defaults are created, not left blank
  ---------------------------------------------------------------------------
*/

test("skill:yt-transcript: config: an absent config is created with every default spelled out", () => {
  const cfg = normalizeConfig(undefined, stubDetect);
  assert.equal(cfg.defaultBrowser, "firefox");
  assert.equal(cfg.defaultLang, null);
  assert.ok(
    endsWithHistory(cfg.storageDir),
    `expected the default history dir, got ${cfg.storageDir}`
  );
  assert.deepEqual(cfg.browsers, [
    { name: "firefox", profile: "DETECTED:firefox" },
  ]);
});

test("skill:yt-transcript: config: defaults are materialized rather than stored as null", () => {
  // config.json is meant to be read and edited by hand, so a first run fills in
  // the real storage path instead of leaving the user to guess the default.
  const cfg = normalizeConfig(
    {
      defaultBrowser: "firefox",
      browsers: [],
      storageDir: null,
      defaultLang: null,
    },
    stubDetect
  );

  assert.ok(endsWithHistory(cfg.storageDir));
});

test("skill:yt-transcript: config: a user-edited value is never overwritten by a default", () => {
  const cfg = normalizeConfig(
    { storageDir: "D:/mine", defaultLang: "de" },
    stubDetect
  );

  assert.equal(cfg.storageDir, "D:/mine");
  assert.equal(cfg.defaultLang, "de");
});

test("skill:yt-transcript: config: the default browser always has an entry, with a detected profile", () => {
  const cfg = normalizeConfig(
    {
      defaultBrowser: "edge",
      browsers: [{ name: "firefox", profile: "F:/y" }],
    },
    stubDetect
  );

  assert.deepEqual(cfg.browsers, [
    { name: "firefox", profile: "F:/y" },
    { name: "edge", profile: "DETECTED:edge" },
  ]);
});

test("skill:yt-transcript: config: detection fills in a profile only for the default browser", () => {
  const detect = spyDetect();
  normalizeConfig({ defaultBrowser: "edge" }, detect);
  assert.deepEqual(detect.asked, ["edge"]);
});

test("skill:yt-transcript: config: keys the tool does not own survive the write-back", () => {
  // Regression: the normalizer used to rebuild the config from a fixed
  // four-key object and write that over the file, deleting anything else.
  const cfg = normalizeConfig(
    { myOwnSetting: "keep me", timeoutSeconds: 30 },
    stubDetect
  );

  assert.equal(cfg.myOwnSetting, "keep me");
  assert.equal(cfg.timeoutSeconds, 30);
});

test("skill:yt-transcript: config: normalizing an already-normalized config changes nothing", () => {
  // The property that keeps the write-back from oscillating between runs.
  const samples = [
    {},
    { defaultBrowser: "chrome", defaultLang: "fr" },
    { storageDir: "D:/mine" },
    { myOwnSetting: "keep me" },
    { browsers: [{ name: "firefox", profile: "F:/y" }] },
    { browsers: [{ name: "edge", profile: "E:/x" }] },
  ];

  for (const sample of samples) {
    const once = normalizeConfig(sample, stubDetect);
    assert.deepEqual(
      normalizeConfig(once, stubDetect),
      once,
      `not idempotent for ${JSON.stringify(sample)}`
    );
  }
});

/*
  ---------------------------------------------------------------------------
  normalizeConfig: hostile input
  ---------------------------------------------------------------------------
*/

test("skill:yt-transcript: config: a malformed config object does not throw", () => {
  for (const bad of [null, undefined, "a string", 42, [1, 2, 3]]) {
    assert.equal(normalizeConfig(bad, stubDetect).defaultBrowser, "firefox");
  }
});

test("skill:yt-transcript: config: nameless entries in the browsers array are dropped, not fatal", () => {
  const cfg = normalizeConfig(
    {
      browsers: [
        null,
        { profile: "no-name" },
        { name: "edge", profile: "E:/x" },
      ],
    },
    stubDetect
  );

  assert.deepEqual(cfg.browsers, [
    { name: "edge", profile: "E:/x" },
    { name: "firefox", profile: "DETECTED:firefox" },
  ]);
});

/*
  ---------------------------------------------------------------------------
  resolveSettings: command line > config file > default
  ---------------------------------------------------------------------------
*/

const cfg = () => ({
  defaultBrowser: "firefox",
  browsers: [
    { name: "firefox", profile: "F:/cfg" },
    { name: "chrome", profile: "C:/cfg" },
  ],
  storageDir: "D:/cfg",
  defaultLang: null,
});

test("skill:yt-transcript: config: storage dir command line beats config beats default", () => {
  assert.equal(
    resolveSettings(cli({ outputDir: "D:/cli" }), cfg(), stubDetect).storageDir,
    "D:/cli"
  );
  assert.equal(resolveSettings(cli(), cfg(), stubDetect).storageDir, "D:/cfg");
  assert.ok(
    endsWithHistory(
      resolveSettings(cli(), { storageDir: null }, stubDetect).storageDir
    )
  );
});

test("skill:yt-transcript: config: browser and profile command line beats config entry beats detection", () => {
  assert.equal(
    resolveSettings(cli(), cfg(), stubDetect).cookieArg,
    "firefox:F:/cfg"
  );
  assert.equal(
    resolveSettings(cli({ browser: "chrome" }), cfg(), stubDetect).cookieArg,
    "chrome:C:/cfg"
  );
  assert.equal(
    resolveSettings(cli({ profile: "C:/cli" }), cfg(), stubDetect).cookieArg,
    "firefox:C:/cli"
  );
  assert.equal(
    resolveSettings(cli({ browser: "safari" }), cfg(), stubDetect).cookieArg,
    "safari:DETECTED:safari"
  );
});

test("skill:yt-transcript: config: an undetectable browser falls back to a bare cookie source", () => {
  // safari has no entry in cfg(), so this reaches the detector, which finds
  // nothing; the cookie source then degrades to the bare browser name.
  const none = () => null;
  assert.equal(
    resolveSettings(cli({ browser: "safari" }), cfg(), none).cookieArg,
    "safari"
  );
});

test("skill:yt-transcript: config: lang null means the video decides, and only an explicit request overrides", () => {
  assert.equal(resolveSettings(cli(), cfg(), stubDetect).lang, null);
  const german = { ...cfg(), defaultLang: "de" };
  assert.equal(resolveSettings(cli(), german, stubDetect).lang, "de");
  assert.equal(
    resolveSettings(cli({ lang: "fr" }), german, stubDetect).lang,
    "fr"
  );
});

test("skill:yt-transcript: config: node runtime is passed through as a yt-dlp argument", () => {
  assert.match(resolveSettings(cli(), cfg(), stubDetect).nodeRuntime, /^node:/);
  assert.equal(
    resolveSettings(cli({ nodePath: "C:/node.exe" }), cfg(), stubDetect)
      .nodeRuntime,
    "node:C:/node.exe"
  );
});

/*
  ---------------------------------------------------------------------------
  buildYtdlpArgs: the caption policy
  ---------------------------------------------------------------------------
*/

const argsFor = (over = {}) =>
  buildYtdlpArgs({
    outputDir: "D:/out",
    playlistFile: "D:/out/list.txt",
    cookieArg: "firefox:F:/p",
    nodeRuntime: "node:/usr/bin/node",
    lang: null,
    verbose: false,
    ...over,
  });

test("skill:yt-transcript: config: captions are requested, media never", () => {
  // The line between "fetches what the author wrote down" and "a video
  // downloader": --skip-download must stay, and no audio flag may appear.
  const args = argsFor();
  assert.ok(args.includes("--skip-download"));

  for (const audioFlag of ["-x", "--extract-audio", "--write-info-json"]) {
    assert.ok(
      !args.includes(audioFlag),
      `${audioFlag} would pull media, not captions`
    );
  }
});

test("skill:yt-transcript: config: the captions from author are preferred over auto-generated ones", () => {
  const args = argsFor();
  assert.ok(args.includes("--write-subs"), "author captions must be requested");
  assert.ok(
    args.includes("--write-auto-subs"),
    "auto-generated must remain the fallback"
  );
  assert.ok(
    args.indexOf("--write-subs") < args.indexOf("--write-auto-subs"),
    "the manual track has to be requested first"
  );
});

test("skill:yt-transcript: config: machine-translated tracks are excluded", () => {
  assert.ok(argsFor().includes("youtube:skip=translated_subs"));
});

test("skill:yt-transcript: config: no language is forced unless one was asked for", () => {
  // Omitting --sub-langs is what lets YouTube serve the video's own track.
  assert.ok(!argsFor().includes("--sub-langs"));
  assert.ok(!argsFor({ lang: null }).includes("--sub-langs"));
});

test("skill:yt-transcript: config: an explicit language preference is passed to yt-dlp", () => {
  const args = argsFor({ lang: "de" });
  assert.equal(args[args.indexOf("--sub-langs") + 1], "de");
});

test("skill:yt-transcript: config: the batch file is the last argument, whatever the language", () => {
  for (const lang of [null, "de"]) {
    const args = argsFor({ lang });
    assert.equal(args[args.length - 2], "--batch-file");
    assert.equal(args[args.length - 1], "D:/out/list.txt");
  }
});

test("skill:yt-transcript: config: quiet by default, chatty under --verbose", () => {
  assert.ok(argsFor().includes("--quiet"));
  assert.ok(!argsFor({ verbose: true }).includes("--quiet"));
});

/*
  ---------------------------------------------------------------------------
  selectVttFiles: a run only touches the requested videos
  ---------------------------------------------------------------------------
*/

test("skill:yt-transcript: config: a run selects only the vtt of the requested video", () => {
  /*
    Regression: the conversion loop used to iterate over EVERY subtitle file in
    the storage dir, so adding one new video re-wrote every other entry's .md
    and index.json, and for any whose metadata had once failed to fetch, left
    them blank. The selection must be scoped to the ids this run was asked for.
  */
  const files = [
    "subs-mattpocock-skills-M6mYodf0dJM.vtt",
    "subs-wayfinder-F3lL98Pj90o.vtt",
    "subs.OLDID123456.vtt",
    "subs-mattpocock-skills-M6mYodf0dJM.md",
    "index.json",
  ];

  assert.deepEqual(selectVttFiles(files, ["M6mYodf0dJM"]), [
    "subs-mattpocock-skills-M6mYodf0dJM.vtt",
  ]);
});

test("skill:yt-transcript: config: selecting for several requested ids keeps exactly those", () => {
  const files = [
    "subs-mattpocock-skills-M6mYodf0dJM.vtt",
    "subs-wayfinder-F3lL98Pj90o.vtt",
    "subs-other-AAAAAAAAAAA.vtt",
  ];

  assert.deepEqual(selectVttFiles(files, ["F3lL98Pj90o", "M6mYodf0dJM"]), [
    "subs-mattpocock-skills-M6mYodf0dJM.vtt",
    "subs-wayfinder-F3lL98Pj90o.vtt",
  ]);
});

test("skill:yt-transcript: config: nothing is selected when no requested id is present", () => {
  const files = ["subs-mattpocock-skills-M6mYodf0dJM.vtt"];
  assert.deepEqual(selectVttFiles(files, ["ZZZZZZZZZZZ"]), []);
});

test("skill:yt-transcript: config: idFromFileName reads both the slug and the legacy scheme", () => {
  assert.equal(
    idFromFileName("subs-mattpocock-skills-M6mYodf0dJM.vtt"),
    "M6mYodf0dJM"
  );
  assert.equal(idFromFileName("subs.OLDID123456.vtt"), "OLDID123456");
  assert.equal(idFromFileName("subs-mattpocock-skills-M6mYodf0dJM.md"), null);
});
