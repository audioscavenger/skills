"use strict";

/*
 * Regression tests for the caption-adoption path in ytt.js.
 *
 * The bug these pin down: yt-dlp downloads the captions, ytt.js then fails to
 * adopt them into the history dir and reports that the video has no captions.
 * The download is the part that used to be invisible, because a run whose
 * stderr says "video may have no captions" looks identical to a video that
 * genuinely has none.
 *
 * No network here: a stub yt-dlp written into each run's throwaway home plays
 * yt-dlp for the two invocations ytt.js makes. ytt.js runs a --ytdlp-bin value
 * ending in .js through this same Node runtime, so the stub is a .js file
 * reached by --ytdlp-bin, never a real binary.
 *
 * Each run gets a throwaway home, so the developer's real config.json and
 * history are never touched. PATH is emptied as in the CLI tests: the stub is
 * spawned by absolute path, and nothing on the machine can leak in.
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

// The history dir a first run creates, relative to the sandbox home.
const HISTORY_REL = path.join(".config", "yt-transcript", "history");

// One untouched watch URL per video: no "playlist" in it, so playlist
// expansion stays out of the way and every spawn is the one we expect.
const URL_A = "https://www.youtube.com/watch?v=jNQXAC9IVRw";
const URL_B = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const ID_A = "jNQXAC9IVRw";
const ID_B = "dQw4w9WgXcQ";

// What the stub's info.json carries, so a transcript can be named by slug.
const STUB_TITLE = "The Captions Work";
const STUB_SLUG = "the-captions-work";
const STUB_LINE = "These captions really exist.";

/*
  A stand-in for yt-dlp. Behaviour is driven by the flags ytt.js passes and by
  the STUB_* environment variables the test sets, so the same file covers every
  case:

  --write-info-json : metadata fetch. Reads the batch file's URLs and writes
                      <id>.info.json into the -o directory for each.
  --write-subs      : caption fetch. Writes a .vtt into the -o directory, in
                      the shape STUB_MODE names:
                        lang-only : subs.<lang>.vtt, what an outdated yt-dlp
                                    produced (no video id in the name)
                        with-id   : subs.<id>.<lang>.vtt, the current shape
                        empty     : nothing, and yt-dlp exits clean
                      STUB_LANGS lists one language per URL in batch order, so a
                      multi-video run leaves one distinctly named file behind.

  STUB_STDERR makes the run fail the way an out-of-date yt-dlp does, printing
  that text to stderr and exiting non-zero.
*/
const STUB_YTDLP = `"use strict";

const fs = require("fs");
const path = require("path");

const VTT = [
  "WEBVTT",
  "Kind: captions",
  "Language: en",
  "",
  "00:00:00.000 --> 00:00:02.000",
  "Hello and welcome.",
  "",
  "00:00:02.000 --> 00:00:04.000",
  "${STUB_LINE}",
  "",
].join("\\n");

const args = process.argv.slice(2);

const valueOf = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
};

// ytt.js passes "-o <dir>/<template>", so the directory is the template's
// parent, exactly as yt-dlp reads it.
const outTemplate = valueOf("-o");
const outDir = outTemplate ? path.dirname(outTemplate) : null;
const batchFile = valueOf("--batch-file");

const batchUrls = () => {
  if (!batchFile) return [];
  return fs
    .readFileSync(batchFile, "utf8")
    .split(/\\r?\\n/)
    .map((l) => l.trim())
    .filter(Boolean);
};

// A fixed 11-character id per URL, the way videoIdFromUrl in ytt.js reads it.
const idFromUrl = (u) => {
  let m = u.match(/[?&]v=([^&]+)/);
  if (m) return m[1];
  m = u.match(/youtu\\.be\\/([^?]+)/);
  return m ? m[1] : null;
};

if (process.env.STUB_STDERR) {
  process.stderr.write(process.env.STUB_STDERR + "\\n");
  process.exit(1);
}

if (args.includes("--write-info-json")) {
  for (const url of batchUrls()) {
    const id = idFromUrl(url);
    fs.writeFileSync(
      path.join(outDir, id + ".info.json"),
      JSON.stringify(
        {
          id: id,
          title: "${STUB_TITLE}",
          description: "A video whose captions yt-dlp can fetch.",
          uploader: "Captions Channel",
        },
        null,
        2
      ) + "\\n"
    );
  }
  process.exit(0);
}

if (args.includes("--write-subs")) {
  if (process.env.STUB_MODE === "empty") process.exit(0);

  const langs = (process.env.STUB_LANGS || "en")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  batchUrls().forEach((url, i) => {
    const id = idFromUrl(url);
    const lang = langs[i] || "en";
    const name =
      process.env.STUB_MODE === "with-id"
        ? "subs." + id + "." + lang + ".vtt"
        : "subs." + lang + ".vtt";
    fs.writeFileSync(path.join(outDir, name), VTT);
  });

  process.exit(0);
}

process.exit(0);
`;

/*
  Redirects everything the script resolves relative to a home: the config dir,
  the browser profile probes, and os.tmpdir(), which is where the per-run
  caption directory and the batch file live. The home doubles as that temp
  root, so a leftover run directory is visible right next to the history.
*/
function run(home, stub, args, extraEnv = {}) {
  return spawnSync(process.execPath, [YTT, "--ytdlp-bin", stub, ...args], {
    encoding: "utf8",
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

// A home that holds the config, the history and the stub yt-dlp.
function sandbox(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "ytt-home-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));

  const stub = path.join(home, "fake-yt-dlp.js");
  fs.writeFileSync(stub, STUB_YTDLP, "utf8");

  return { home, stub, history: path.join(home, HISTORY_REL) };
}

const historyEntries = (history) => fs.readdirSync(history);

const readIndex = (history) =>
  JSON.parse(fs.readFileSync(path.join(history, "index.json"), "utf8"));

const leftoverRunDirs = (home) =>
  fs.readdirSync(home).filter((f) => f.startsWith("ytt-captions-"));

/*
  ---------------------------------------------------------------------------
  Caption files without a video id: the outdated yt-dlp shape
  ---------------------------------------------------------------------------
*/

test("skill:yt-transcript: captions: lang-only caption files are adopted, renamed and converted", (t) => {
  /*
    Regression: yt-dlp wrote subs.en.vtt, the run failed to adopt it, and the
    CLI told the user the video may have no captions. A lang-only name carries
    no id, so it is attributable only because exactly one video was requested.
  */
  const { home, stub, history } = sandbox(t);

  const r = run(home, stub, [URL_A], { STUB_MODE: "lang-only" });

  assert.equal(r.status, 0, `stderr: ${r.stderr}`);
  const entries = historyEntries(history);
  const mdName = `subs-${STUB_SLUG}-${ID_A}.md`;
  const mdPath = path.join(history, mdName);
  const transcriptExists = fs.existsSync(mdPath);
  assert.ok(transcriptExists, `expected ${mdName} in ${entries.join(", ")}`);
  const transcript = fs.readFileSync(mdPath, "utf8");
  assert.ok(
    transcript.includes(STUB_LINE),
    "the transcript should carry the caption text"
  );

  const index = readIndex(history);
  assert.equal(index.length, 1);
  assert.equal(index[0].id, ID_A);
  assert.equal(index[0].file, mdName);
  assert.equal(index[0].source, "captions");

  // The raw download name is a run artifact: nothing lang-shaped may survive
  // in the history dir, nor anything a later run would mistake for a caption.
  const leftoverRaw = entries.filter((f) => /^subs\.[a-z]{2}\.vtt$/.test(f));
  assert.deepEqual(
    leftoverRaw,
    [],
    `leftover raw caption file in ${entries.join(", ")}`
  );
  const leftover = leftoverRunDirs(home);
  assert.deepEqual(leftover, []);
});

test("skill:yt-transcript: captions: caption names that carry the video id are adopted too", (t) => {
  // The shape a current yt-dlp produces: the id sits in the file name, so
  // adoption must read it out rather than lean on the one-video escape hatch.
  const { home, stub, history } = sandbox(t);

  const r = run(home, stub, [URL_A], { STUB_MODE: "with-id" });

  assert.equal(r.status, 0, `stderr: ${r.stderr}`);
  const mdName = `subs-${STUB_SLUG}-${ID_A}.md`;
  const mdPath = path.join(history, mdName);
  const transcriptExists = fs.existsSync(mdPath);
  assert.ok(transcriptExists);
  const transcript = fs.readFileSync(mdPath, "utf8");
  const hasStubLine = transcript.includes(STUB_LINE);
  assert.ok(hasStubLine);

  const index = readIndex(history);
  assert.equal(index.length, 1);
  assert.equal(index[0].id, ID_A);
  assert.equal(index[0].vtt, `subs-${STUB_SLUG}-${ID_A}.vtt`);

  const entries = historyEntries(history);
  const leftoverRaw = entries.filter((f) => /^subs\.[a-z]{2}\.vtt$/.test(f));
  assert.deepEqual(leftoverRaw, []);
  const leftover = leftoverRunDirs(home);
  assert.deepEqual(leftover, []);
});

/*
  ---------------------------------------------------------------------------
  Captions that downloaded but cannot be attributed
  ---------------------------------------------------------------------------
*/

test("skill:yt-transcript: captions: two videos, two lang-only names: it fails loudly and writes nothing", (t) => {
  /*
    Regression: the run used to guess which video the captions belonged to (or
    silently drop them), then either way reported that the videos may have no
    captions. Captions that downloaded and could not be matched to a requested
    video are a defect: name the files, exit non-zero, leave the history dir as
    it was.
  */
  const { home, stub, history } = sandbox(t);

  const r = run(home, stub, [URL_A, URL_B], {
    STUB_MODE: "lang-only",
    STUB_LANGS: "en,de",
  });

  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /cannot be attributed/);
  assert.match(r.stderr, /more than one video was requested/);

  for (const offending of ["subs.en.vtt", "subs.de.vtt"]) {
    assert.ok(
      r.stderr.includes(offending),
      `the offending file ${offending} should be named, got: ${r.stderr}`
    );
  }

  assert.ok(
    !r.stderr.includes("may have no captions"),
    "a download that cannot be matched must not be reported as no captions"
  );

  // Nothing was adopted, so the history dir is exactly as the run found it: no
  // transcript, no index entry, for either of the requested videos.
  const entries = historyEntries(history);
  assert.deepEqual(entries, []);

  for (const id of [ID_A, ID_B]) {
    assert.ok(
      !entries.some((f) => f.includes(id)),
      `no file for ${id} should have been written`
    );
  }

  const leftover = leftoverRunDirs(home);
  assert.deepEqual(leftover, [], "the run dir must be cleaned up");
});

/*
  ---------------------------------------------------------------------------
  Nothing downloaded: the only message allowed to mention no captions
  ---------------------------------------------------------------------------
*/

test("skill:yt-transcript: captions: a clean run that produced nothing is the only no-captions report", (t) => {
  // yt-dlp exits 0 and writes no vtt: the video may genuinely have no
  // captions, so the run reports that and exits 0 like any other answer.
  const { home, stub, history } = sandbox(t);

  const r = run(home, stub, [URL_A], { STUB_MODE: "empty" });

  assert.equal(r.status, 0, `stderr: ${r.stderr}`);
  assert.match(
    r.stderr,
    /No subtitles downloaded \(video may have no captions\)\./
  );
  const entries = historyEntries(history);
  assert.deepEqual(entries, []);
  const leftover = leftoverRunDirs(home);
  assert.deepEqual(leftover, []);
});

test("skill:yt-transcript: captions: a stale yt-dlp is reported as out of date, never as no captions", (t) => {
  /*
    The same empty result as the case above, but caused by an out-of-date
    yt-dlp that could not solve YouTube's challenge. Nothing was produced, so
    nothing was downloaded: claiming the video may have no captions would send
    the user off to transcribe a video that has captions all along.
  */
  const { home, stub, history } = sandbox(t);

  const r = run(home, stub, [URL_A], {
    STUB_MODE: "empty",
    STUB_STDERR: `ERROR: [youtube] ${ID_A}: n challenge solving failed`,
  });

  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /n challenge solving failed/);
  assert.match(
    r.stderr,
    /The installed yt-dlp is out of date\. Run `yt-dlp -U` to fix this\./
  );
  assert.match(r.stderr, /yt-dlp failed with exit code/);

  assert.ok(
    !/may have no captions/.test(r.stderr),
    `an out-of-date yt-dlp is not evidence of no captions, got: ${r.stderr}`
  );

  const entries = historyEntries(history);
  assert.deepEqual(entries, []);
  const leftover = leftoverRunDirs(home);
  assert.deepEqual(leftover, []);
});
