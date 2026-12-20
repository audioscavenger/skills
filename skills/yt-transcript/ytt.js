#!/usr/bin/env node
"use strict";

/*
 * ytt.js - fetch a YouTube video's transcript (captions -> plain text).
 *
 * Cross-platform (Windows / macOS / Linux). Requires: node. yt-dlp is
 * managed (downloaded and self-updated by this script) unless configured.
 * busybox is NOT needed here; helper.sh uses it, but only when
 * linking this repo's skills on Windows.
 *
 * WHAT THIS TOOL DOES NOT DO: by default, it does not transcribe audio.
 * It downloads captions that already exist on YouTube and converts them to text.
 * Use --transcribe to opt in to local audio transcription via Faster-Whisper-XXL.
 *
 * Settings resolve by the same precedence, highest first:
 *   1. command line   --browser, --profile, --lang, --output-dir, --node,
 *                      --ytdlp-bin
 *   2. config file    ~/.config/yt-transcript/config.json
 *   3. built-in default  firefox, ~/.config/yt-transcript/history, managed yt-dlp
 *
 * There are no environment variables. If a setting matters, it lives in the
 * config file, which is created with the defaults on first run and is meant to
 * be read and edited by hand like any other skill's config.
 *
 * Examples (canonical test video):
 *   Windows:  node ytt.js --dump "https://www.youtube.com/watch?v=jNQXAC9IVRw"
 *   macOS:    node ytt.js --dump "https://www.youtube.com/watch?v=jNQXAC9IVRw"
 *   Linux:    node ytt.js --dump "https://www.youtube.com/watch?v=jNQXAC9IVRw"
 */

const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

// Re-export transcribe module APIs
const transcribe = require("./lib/transcribe.js");

/*
  ---------------------------------------------------------------------------
  Constants
  ---------------------------------------------------------------------------
*/
const TMP = os.tmpdir();
const CONFIG_DIR = path.join(os.homedir(), ".config", "yt-transcript");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");
const DEFAULT_STORAGE = path.join(CONFIG_DIR, "history");

/*
  KNOWN_MODELS: the Faster-Whisper-XXL models a config may name in
  transcriber.model. The single source for the default written into config.json
  (normalizeConfig) and for the fallback used when a config has no transcriber
  (resolveSettings), so the two can never disagree. Read-only: consumers get
  the same array.
*/
const KNOWN_MODELS = Object.freeze([
  "tiny",
  "tiny.en",
  "base",
  "base.en",
  "small",
  "small.en",
  "medium",
  "medium.en",
  "large-v1",
  "large-v2",
  "large-v3",
  "large-v3-turbo",
  "distil-large-v2",
  "distil-large-v3",
  "distil-medium.en",
  "distil-small.en",
]);

/*
  ---------------------------------------------------------------------------
  Config
  ---------------------------------------------------------------------------
*/
function normalizeConfig(cfg, detect = detectBrowserProfile) {
  const isPlainObject = (v) =>
    v !== null && Object.prototype.toString.call(v) === "[object Object]";

  const raw = isPlainObject(cfg) ? cfg : {};

  const defaultBrowser = raw.defaultBrowser || "firefox";
  const storageDir = raw.storageDir || DEFAULT_STORAGE;
  const defaultLang = raw.defaultLang || null;

  /*
    Absence is defined once, here: only a valid non-empty string counts as a
    configured binary. Anything else means "no override", so the key is
    omitted entirely and no persisted default ever masquerades as one.
  */
  const ytdlpBin =
    typeof raw.ytdlpBin === "string" && raw.ytdlpBin.length > 0
      ? raw.ytdlpBin
      : undefined;

  const browsers = (Array.isArray(raw.browsers) ? raw.browsers : []).filter(
    (b) => b && b.name
  );

  if (!browsers.some((b) => b.name === defaultBrowser)) {
    browsers.push({ name: defaultBrowser, profile: detect(defaultBrowser) });
  }

  // transcriber object with 6 properties
  const rawTranscriber = isPlainObject(raw.transcriber) ? raw.transcriber : {};

  const transcriber = {
    whisper: rawTranscriber.whisper
      ? String(rawTranscriber.whisper)
      : "Faster-Whisper-XXL",
    ffmpegBin: rawTranscriber.ffmpegBin
      ? String(rawTranscriber.ffmpegBin)
      : null,
    whisperBin: rawTranscriber.whisperBin
      ? String(rawTranscriber.whisperBin)
      : null,
    model: rawTranscriber.model
      ? String(rawTranscriber.model)
      : "large-v3-turbo",
    keepMediaFiles:
      rawTranscriber.keepMediaFiles === true ||
      rawTranscriber.keepMediaFiles === false
        ? rawTranscriber.keepMediaFiles
        : false,
    knownModels:
      Array.isArray(rawTranscriber.knownModels) &&
      rawTranscriber.knownModels.length === KNOWN_MODELS.length
        ? rawTranscriber.knownModels
        : KNOWN_MODELS,
  };

  const norm = {
    ...raw,
    defaultBrowser,
    browsers,
    storageDir,
    defaultLang,
    transcriber,
  };

  // An absent key stays absent; only a configured binary is materialized.
  if (ytdlpBin) norm.ytdlpBin = ytdlpBin;

  return norm;
}

function loadConfig() {
  let cfg = {};

  if (fs.existsSync(CONFIG_FILE)) {
    try {
      cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
    } catch {
      cfg = {};
    }
  }

  const norm = normalizeConfig(cfg);

  try {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(norm, null, 2) + "\n", "utf8");
  } catch {
    /* ignore: a read-only home must not break a transcript run */
  }

  return norm;
}

/*
  ---------------------------------------------------------------------------
  Settings resolution
  ---------------------------------------------------------------------------
*/
function resolveSettings(opts, cfg, detect = detectBrowserProfile) {
  const storageDir = opts.outputDir || cfg.storageDir || DEFAULT_STORAGE;

  const browser = opts.browser || cfg.defaultBrowser || "firefox";
  const entry = (cfg.browsers || []).find((b) => b && b.name === browser);
  const profile = opts.profile || (entry && entry.profile) || detect(browser);

  // pass through transcriber settings; without a transcriber in the config,
  // fall back to the same defaults normalizeConfig would have written
  const baseTranscriber = cfg.transcriber || {
    whisper: "Faster-Whisper-XXL",
    ffmpegBin: null,
    whisperBin: null,
    model: "large-v3-turbo",
    keepMediaFiles: false,
    knownModels: KNOWN_MODELS,
  };

  // CLI --model overrides config transcriber.model
  const transcriber = {
    ...baseTranscriber,
    model: opts.model || baseTranscriber.model,
  };

  return {
    storageDir,
    lang: opts.lang || cfg.defaultLang || null,
    nodeRuntime: "node:" + (opts.nodePath || process.execPath),
    cookieArg: profile ? `${browser}:${profile}` : browser,
    transcribe: opts.transcribe || false,
    ytdlpBin: opts.ytdlpBin || cfg.ytdlpBin,
    transcriber,
  };
}

/*
  ---------------------------------------------------------------------------
  Browser profile detection
  ---------------------------------------------------------------------------
*/
function detectFirefoxProfile() {
  let ffDir;

  if (process.platform === "win32")
    ffDir = path.join(process.env.APPDATA || "", "Mozilla", "Firefox");
  else if (process.platform === "darwin")
    ffDir = path.join(
      os.homedir(),
      "Library",
      "Application Support",
      "Firefox"
    );
  else ffDir = path.join(os.homedir(), ".mozilla", "firefox");

  const iniPath = path.join(ffDir, "profiles.ini");

  if (!fs.existsSync(iniPath)) return null;

  const lines = fs.readFileSync(iniPath, "utf8").split(/\r?\n/);

  let curPath = null,
    curDefault = false,
    inInstall = false;

  let relPath = null;

  const commit = () => {
    if (inInstall && !relPath && curPath) relPath = curPath;

    if (!inInstall && curDefault && !relPath && curPath) {
      relPath = curPath;
      curDefault = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (line.startsWith("[")) {
      commit();
      curPath = null;
      curDefault = false;
      inInstall = line.toLowerCase().startsWith("[install");
    } else {
      const idx = line.indexOf("=");

      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();

        if (key.toLowerCase() === "path") curPath = val;

        if (key.toLowerCase() === "default") {
          if (val === "1") curDefault = true;

          if (val.includes("/") || val.includes("\\")) relPath = val;
        }
      }
    }
  }

  commit();

  if (!relPath && curPath && curDefault) relPath = curPath;

  if (!relPath) return null;

  const candidate = path.isAbsolute(relPath)
    ? relPath
    : path.join(ffDir, relPath);

  return fs.existsSync(candidate) ? candidate : null;
}

function detectChromiumProfile(baseDir) {
  if (!baseDir || !fs.existsSync(baseDir)) return null;
  let profileName = "Default";
  const localState = path.join(baseDir, "Local State");

  if (fs.existsSync(localState)) {
    try {
      const ls = JSON.parse(fs.readFileSync(localState, "utf8"));
      const info = ls && ls.profile && ls.profile.info_cache;
      const lastUsed = ls && ls.profile && ls.profile.last_used;

      if (lastUsed && info && info[lastUsed]) profileName = lastUsed;
      else if (info) {
        const keys = Object.keys(info);

        if (keys.length) profileName = keys[0];
      }
    } catch {
      /* ignore */
    }
  }

  const profPath = path.join(baseDir, profileName);

  if (fs.existsSync(profPath)) return profPath;
  const def = path.join(baseDir, "Default");

  return fs.existsSync(def) ? def : null;
}

function chromiumBaseDir(browser) {
  const home = os.homedir();

  const bases = {
    chrome:
      process.platform === "win32"
        ? path.join(
            process.env.LOCALAPPDATA || "",
            "Google",
            "Chrome",
            "User Data"
          )
        : process.platform === "darwin"
          ? path.join(
              home,
              "Library",
              "Application Support",
              "Google",
              "Chrome"
            )
          : path.join(home, ".config", "google-chrome"),
    chromium:
      process.platform === "win32"
        ? path.join(process.env.LOCALAPPDATA || "", "Chromium", "User Data")
        : process.platform === "darwin"
          ? path.join(home, "Library", "Application Support", "Chromium")
          : path.join(home, ".config", "chromium"),
    edge:
      process.platform === "win32"
        ? path.join(
            process.env.LOCALAPPDATA || "",
            "Microsoft",
            "Edge",
            "User Data"
          )
        : process.platform === "darwin"
          ? path.join(home, "Library", "Application Support", "Microsoft Edge")
          : path.join(home, ".config", "microsoft-edge"),
  };

  return bases[browser] || null;
}

function detectBrowserProfile(browser) {
  const name = (browser || "").toLowerCase();

  if (name === "firefox") return detectFirefoxProfile();

  if (["chrome", "chromium", "edge"].includes(name)) {
    return detectChromiumProfile(chromiumBaseDir(name));
  }

  return null;
}

function scanBrowsers() {
  const found = [];

  for (const name of ["firefox", "chrome", "chromium", "edge"]) {
    const prof = detectBrowserProfile(name);

    if (prof) found.push({ name, profile: prof });
  }

  return found;
}

/*
  ---------------------------------------------------------------------------
  URL handling
  ---------------------------------------------------------------------------
*/
function collectUrls(argv) {
  const urls = [];

  for (const a of argv) {
    if (fs.existsSync(a) && (a.endsWith(".txt") || a.endsWith(".url"))) {
      if (a.endsWith(".txt")) {
        for (const l of fs.readFileSync(a, "utf8").split(/\r?\n/)) {
          const t = l.trim();

          if (/^https?:\/\//i.test(t)) urls.push(t);
        }
      } else {
        for (const l of fs.readFileSync(a, "utf8").split(/\r?\n/)) {
          const m = l.match(/^URL=(.+)$/i);

          if (m) urls.push(m[1].trim());
        }
      }
    } else {
      urls.push(a);
    }
  }

  return urls;
}

function videoIdFromUrl(u) {
  let m = u.match(/[?&]v=([^&]+)/);

  if (m) return m[1];
  m = u.match(/youtu\.be\/([^?]+)/);

  if (m) return m[1];
  m = u.match(/\/shorts\/([^?]+)/);

  if (m) return m[1];
  m = u.match(/\/embed\/([^?]+)/);

  if (m) return m[1];

  return null;
}

/*
  idFromFileName: the video id a stored file belongs to, under the slug scheme
  (subs-<slug>-<id>.vtt) or the legacy one (subs.<id>.vtt), including the bare
  internal name captions are adopted under (subs-<id>.vtt). A real id is
  always exactly 11 URL-safe characters, so a lang-only legacy name such as
  subs.en.vtt yields null instead of the language code.
*/
function idFromFileName(f) {
  let m = f.match(/^subs-.*-([A-Za-z0-9_-]{11})\.vtt$/);

  if (m) return m[1];
  m = f.match(/^subs-([A-Za-z0-9_-]{11})\.vtt$/);

  if (m) return m[1];
  m = f.match(/^subs\.([A-Za-z0-9_-]{11})\.vtt$/);

  if (m) return m[1];

  return null;
}

// selectVttFiles: the stored subtitles of the videos this run was asked for,
// so a run never rewrites another video's transcript or index entry.
function selectVttFiles(fileNames, requestedIds) {
  const requested = new Set(requestedIds);

  return fileNames.filter((f) => requested.has(idFromFileName(f)));
}

/*
  yt-dlp spawns its own Node process with --permission for challenge solving.
  Any --import/--require carried in NODE_OPTIONS (e.g. OpenChamber's
  path-normalization patch) then makes that child fail to read its module and
  aborts solving, so strip NODE_OPTIONS from the environment we hand to yt-dlp.
  Returns a copy of process.env without NODE_OPTIONS.
*/
function ytDlpEnv() {
  const env = { ...process.env };
  delete env.NODE_OPTIONS;

  return env;
}

/*
  ytDlpCommand: resolve the configured yt-dlp binary into a command plus the
  args that must precede the caller's args. A .js entry point (e.g. a git
  checkout's yt-dlp) is run with this same Node runtime instead of relying on
  a shell wrapper being on PATH.
*/
function ytDlpCommand(ytdlpBin, args) {
  if (/\.js$/i.test(ytdlpBin)) {
    return {
      command: process.execPath,
      args: [ytdlpBin, ...args],
    };
  }

  return { command: ytdlpBin, args };
}

// Keep the executable beside config.json even when history moves elsewhere.
const YTDLP_ASSET =
  process.platform === "win32"
    ? "yt-dlp.exe"
    : process.platform === "darwin"
      ? "yt-dlp_macos"
      : "yt-dlp_linux";

const YTDLP_URL =
  "https://github.com/yt-dlp/yt-dlp/releases/latest/download/" + YTDLP_ASSET;

const YTDLP_TIMEOUT_MS = 120000;

/*
  Audio downloads run once per video and a long video over a slow link can
  legitimately take many minutes, so the per-video download gets a longer
  bound than the metadata/probe calls.
*/
const AUDIO_DOWNLOAD_TIMEOUT_MS = 600000;

// Probes one candidate binary with --version. Anything but a clean exit
// means it cannot be trusted as an installed copy.
function probeYtdlp(candidate) {
  try {
    const probe = spawnSync(candidate, ["--version"], {
      stdio: "ignore",
      timeout: YTDLP_TIMEOUT_MS,
    });

    return !probe.error && probe.status === 0;
  } catch {
    return false;
  }
}

/*
  A configured command belongs to the caller. Only probe and update our copy.
  Resolves both halves of the decision together: the executable to use and
  whether it is the managed copy, so callers cannot derive one from the other.
*/
async function ensureYtdlp(override) {
  if (override) return { ytdlpBin: override, managed: false };

  const bin = path.join(CONFIG_DIR, YTDLP_ASSET);

  // Keep the .exe suffix on Windows so the temp can be probed before promotion.
  const tmp =
    bin + ".tmp-" + process.pid + (process.platform === "win32" ? ".exe" : "");

  /*
    Capture the corrupt file's identity before any replacement. A failed
    download may later delete it only if it is still the same file, so a
    replacement installed by a concurrent process is never removed.
  */
  let destStat = null;

  // Update checks are best effort. Keep using the installed copy.
  const updateYtdlp = () => {
    try {
      spawnSync(bin, ["-U"], { stdio: "ignore", timeout: YTDLP_TIMEOUT_MS });
    } catch {
      // Update checks are best effort. Keep using the installed copy.
    }
  };

  if (fs.existsSync(bin) && probeYtdlp(bin)) {
    updateYtdlp();

    return { ytdlpBin: bin, managed: true };
  }

  try {
    destStat = fs.statSync(bin);
  } catch {
    destStat = null;
  }

  try {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });

    const response = await fetch(YTDLP_URL, {
      signal: AbortSignal.timeout(YTDLP_TIMEOUT_MS),
    });

    if (!response.ok) throw new Error("HTTP " + response.status);
    fs.writeFileSync(tmp, new Uint8Array(await response.arrayBuffer()));

    if (process.platform !== "win32") fs.chmodSync(tmp, 0o755);

    // Validate the downloaded temp before promoting it over the destination.
    if (!probeYtdlp(tmp)) {
      throw new Error("downloaded yt-dlp did not pass --version probe");
    }

    fs.renameSync(tmp, bin);
  } catch (cause) {
    try {
      fs.rmSync(tmp, { force: true });
    } catch {
      // Temp cleanup is best effort; the failure below still has to surface.
    }

    // Another process may have installed its own complete download first.
    if (probeYtdlp(bin)) {
      updateYtdlp();

      return { ytdlpBin: bin, managed: true };
    }

    // Only the file we captured may be removed, and only if it is still the
    // same file. A removal failure must not mask the download failure.
    if (destStat) {
      try {
        const current = fs.statSync(bin);

        if (
          current.ino === destStat.ino &&
          current.mtimeMs === destStat.mtimeMs &&
          current.size === destStat.size
        ) {
          try {
            fs.rmSync(bin, { force: true });
          } catch {
            // Removal failure must not bypass the recovery/error path.
          }
        }
      } catch {
        // The file is already gone; nothing to remove.
      }
    }

    throw new Error("Could not install " + bin + " from " + YTDLP_URL, {
      cause,
    });
  }

  updateYtdlp();

  return { ytdlpBin: bin, managed: true };
}

function expandPlaylist(url, nodeRuntime, cookieArg, ytdlpBin) {
  if (!/playlist/i.test(url)) return [url];

  const run = ytDlpCommand(ytdlpBin, [
    "--quiet",
    "-x",
    "--flat-playlist",
    "--print",
    "webpage_url",
    "--js-runtimes",
    nodeRuntime,
    "--cookies-from-browser",
    cookieArg,
    url,
  ]);

  const r = spawnSync(run.command, run.args, {
    encoding: "utf8",
    env: ytDlpEnv(),
  });

  if (r.status !== 0 || !r.stdout) return [url];
  const out = r.stdout.trim().split(/\r?\n/).filter(Boolean);

  return out.length ? out : [url];
}

/*
  ---------------------------------------------------------------------------
  VTT -> transcript
  ---------------------------------------------------------------------------
*/
function vttToTranscript(vtt) {
  const out = [];

  for (const raw of vtt.split(/\r?\n/)) {
    let line = raw;

    if (/^\d{2}:\d{2}/.test(line)) continue;

    if (/^WEBVTT/i.test(line)) continue;

    if (/^Kind:/i.test(line)) continue;

    if (/^Language:/i.test(line)) continue;
    line = line.replace(/<[^>]*>/g, "");
    line = line.trim();

    if (!line) continue;
    line = line.replace(/\s+/g, " ");

    if (out.length && out[out.length - 1].toLowerCase() === line.toLowerCase())
      continue;
    out.push(line);
  }

  let text = "";

  for (const l of out) {
    text += l + " ";

    if (/[.!?]\s*$/.test(l)) text += "\n";
  }

  return text.trim() + "\n";
}

/*
  ---------------------------------------------------------------------------
  Slug + frontmatter helpers
  ---------------------------------------------------------------------------
  slugify: render a video Title as a filesystem/terminal-friendly Slug.
*/
function slugify(title) {
  let s = String(title || "").toLowerCase();
  s = s.replace(/[^a-z0-9]+/g, "-");
  s = s.replace(/^-+|-+$/g, "");
  s = s.replace(/-+/g, "-");

  if (!s) return "video";

  if (s.length > 64) {
    const cut = s.slice(0, 64);
    const lastHyphen = cut.lastIndexOf("-");
    s = lastHyphen > 0 ? cut.slice(0, lastHyphen) : cut;
    s = s.replace(/-+$/g, "");
  }

  if (!s) return "video";

  return s;
}

// firstParagraph: first paragraph of text, whitespace-collapsed and capped.
function firstParagraph(text, cap) {
  cap = cap || 300;
  let t = String(text || "").trim();
  const nl = t.indexOf("\n\n");

  if (nl >= 0) t = t.slice(0, nl);
  else {
    const single = t.indexOf("\n");

    if (single >= 0) t = t.slice(0, single);
  }

  t = t.replace(/\s+/g, " ").trim();

  if (t.length > cap) t = t.slice(0, cap).trim();

  return t;
}

// yamlString: quote a value for YAML frontmatter.
function yamlString(v) {
  return JSON.stringify(String(v == null ? "" : v));
}

// buildTranscriptMd: render a transcript as Markdown with YAML frontmatter.
function buildTranscriptMd(opts) {
  opts = opts || {};
  const lines = ["---"];
  lines.push("slug: " + yamlString(opts.slug));
  lines.push("url: " + yamlString(opts.url || ""));
  lines.push("author: " + yamlString(opts.author || ""));
  lines.push("lang: " + (opts.lang ? yamlString(opts.lang) : "null"));
  lines.push("description: " + yamlString(opts.description || ""));

  if (opts.source) lines.push("source: " + yamlString(opts.source));
  lines.push("---");
  lines.push("");
  lines.push(opts.transcript || "");

  return lines.join("\n");
}

// fetchMetadata: fetch title + description + author for URLs via yt-dlp info.json.
function fetchMetadata(urls, nodeRuntime, cookieArg, ytdlpBin) {
  const result = new Map();

  if (!urls || !urls.length) return result;
  const tmpDir = path.join(TMP, "ytt-meta-" + process.pid);

  try {
    fs.mkdirSync(tmpDir, { recursive: true });
  } catch {
    return result;
  }

  const playlistFile = path.join(tmpDir, "urls.txt");

  try {
    fs.writeFileSync(playlistFile, urls.join("\n") + "\n");
  } catch {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }

    return result;
  }

  const args = [
    "--quiet",
    "--skip-download",
    "--no-playlist",
    "--write-info-json",
    "-o",
    path.join(tmpDir, "%(id)s"),
    "--js-runtimes",
    nodeRuntime,
    "--cookies-from-browser",
    cookieArg,
    "--batch-file",
    playlistFile,
  ];

  const run = ytDlpCommand(ytdlpBin, args);
  spawnSync(run.command, run.args, { encoding: "utf8", env: ytDlpEnv() });

  try {
    for (const f of fs.readdirSync(tmpDir)) {
      if (!f.endsWith(".info.json")) continue;
      const id = f.replace(/\.info\.json$/, "");

      try {
        const data = JSON.parse(fs.readFileSync(path.join(tmpDir, f), "utf8"));
        result.set(id, {
          title: data.title || data.fulltitle || "",
          description: data.description || "",
          author: data.uploader || data.channel || "",
        });
      } catch {
        /* ignore parse errors */
      }
    }
  } catch {
    /* ignore */
  }

  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    /* ignore */
  }

  return result;
}

/*
  ---------------------------------------------------------------------------
  yt-dlp arguments for caption capture
  ---------------------------------------------------------------------------
*/
function buildYtdlpArgs({
  outputDir,
  playlistFile,
  cookieArg,
  nodeRuntime,
  lang,
  verbose,
}) {
  const args = [
    ...(verbose ? [] : ["--quiet"]),
    "--no-write-comments",
    "--ignore-no-formats-error",
    "--no-playlist",
    "--no-write-thumbnail",
    "--skip-download",
    "--write-subs",
    "--write-auto-subs",
    "--extractor-args",
    "youtube:skip=translated_subs",
    "-o",
    path.join(outputDir, "subs.%(id)s"),
    "--js-runtimes",
    nodeRuntime,
    "--cookies-from-browser",
    cookieArg,
  ];

  if (lang) args.push("--sub-langs", lang);
  args.push("--batch-file", playlistFile);

  return args;
}

/*
  ---------------------------------------------------------------------------
  CLI
  ---------------------------------------------------------------------------
*/
function usage() {
  const name = path.basename(process.argv[1] || "ytt.js");
  console.log(`${name} [options] <"URL" | url_list.txt | shortcut.url>`);
  console.log("          --dump            also dump transcript to stdout");
  console.log(
    "          --force           reprocess even when cached and index is complete"
  );
  console.log(
    "          --transcribe      force audio transcription with Faster-Whisper-XXL (bypasses caption capture)"
  );
  console.log(
    "          --model <name>    whisper model; one of: " +
      KNOWN_MODELS.join(", ")
  );
  console.log(
    "          --browser <name>  use browser cookies; firefox (default)"
  );
  console.log(
    "          --profile <path>  browser profile path if not default"
  );
  console.log(
    "          --lang <code>     subtitle language code (e.g. fr, de); null = video language"
  );
  console.log("          --output-dir <dir>  where to store subs/transcripts");
  console.log(
    "          --scan-browsers   auto-detect installed browsers, write config.json"
  );
  console.log(
    "          --node <path>     use node at path for yt-dlp js runtime"
  );
  console.log(
    "          --ytdlp-bin <path>  yt-dlp executable to use (default: managed binary)"
  );
  console.log("          -V | --verbose    disable quiet mode");
  console.log("          --help            show this help");
  process.exit(99);
}

function parseArgs(argv) {
  const opts = {
    dump: false,
    force: false,
    verbose: false,
    browser: null,
    profile: null,
    lang: null,
    nodePath: null,
    ytdlpBin: null,
    outputDir: null,
    scanBrowsers: false,
    transcribe: false,
    model: null,
    urls: [],
    usage: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];

    /*
      Every flag that takes a value reads it from the next token. Missing or
      empty values, and any other dash-leading token this parser does not
      know, are rejected here, before loadConfig can write or download.
    */
    const takeValue = (flag) => {
      const value = argv[i + 1];

      if (value === undefined || value === "" || value.startsWith("-")) {
        throw new Error(`Missing value for ${flag}`);
      }

      i += 1;

      return value;
    };

    if (a === "-h" || a === "--help") opts.usage = true;
    else if (a === "-V" || a === "--verbose") opts.verbose = true;
    else if (a === "--dump") opts.dump = true;
    else if (a === "--force") opts.force = true;
    else if (a === "--browser") opts.browser = takeValue(a);
    else if (a === "--profile") opts.profile = takeValue(a);
    else if (a === "--lang") opts.lang = takeValue(a);
    else if (a === "--node") opts.nodePath = takeValue(a);
    else if (a === "--ytdlp-bin") opts.ytdlpBin = takeValue(a);
    else if (a === "--output-dir" || a === "--out" || a === "--storage")
      opts.outputDir = takeValue(a);
    else if (
      a === "--scan-browsers" ||
      a === "--auto-discover" ||
      a === "--list-browsers"
    )
      opts.scanBrowsers = true;
    else if (a === "--transcribe") opts.transcribe = true;
    else if (a === "--model") {
      const m = takeValue(a);

      if (!KNOWN_MODELS.includes(m)) {
        throw new Error(
          `Invalid model: "${m}". Allowed: ${KNOWN_MODELS.join(", ")}`
        );
      }

      opts.model = m;
    } else if (a === "--subs") {
      /* default, ignored */
    } else if (a.length > 1 && a.startsWith("-")) {
      throw new Error(`Unknown option: ${a}`);
    } else opts.urls.push(a);
  }

  return opts;
}

/*
  ---------------------------------------------------------------------------
  yt-dlp failure reporting
  ---------------------------------------------------------------------------
*/

// lastLines: the tail of a captured stream, so a long yt-dlp log does not
// bury the line that actually explains the failure.
function lastLines(text, count) {
  const lines = String(text || "")
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim());

  return lines.slice(-count).join("\n");
}

/*
  reportCaptionFailure: say why no captions were adopted. The generic "no
  captions" line is reserved for a clean run that produced no vtt; anything
  else (non-zero exit, or files that could not be attributed) must not claim
  the video has no captions.
*/
function reportCaptionFailure({
  status,
  stderr,
  verbose,
  filesProduced,
  managed,
}) {
  const tail = lastLines(stderr, 15);

  if (tail && !verbose) console.error(tail);

  if (
    /n challenge solving failed|Requested format is not available|The page needs to be reloaded/.test(
      String(stderr || "")
    )
  ) {
    console.error(
      managed
        ? "The managed yt-dlp could not extract captions. Check the error above."
        : "The installed yt-dlp is out of date. Run `yt-dlp -U` to fix this."
    );
  }

  if (status !== 0) {
    console.error("yt-dlp failed with exit code " + (status || 1) + ".");
  } else if (filesProduced) {
    console.error(
      "Subtitles were downloaded but could not be matched to a requested video."
    );
  } else {
    console.error("No subtitles downloaded (video may have no captions).");
  }
}

/*
  adoptCaptionFiles: move the vtt files a run just downloaded out of its
  private run directory into the shared history dir, under the legacy internal
  name subs-<id>.vtt the rename and conversion code below expects. The id is
  taken from the filename when it carries a real 11-character id; a lang-only
  name (subs.en.vtt, the shape an outdated yt-dlp writes) carries none, so it
  is adopted only when exactly one video id was requested. With several, this
  exits with an error listing the files rather than guessing which video they
  belong to. Returns { adopted, files }: the adopted file names and every vtt
  the run produced, so a caller reports honestly even when adoption yields
  nothing. The run directory is removed by the caller either way.
*/
function adoptCaptionFiles(runDir, outputDir, requestedIds) {
  const requested = new Set(requestedIds);

  let files = [];

  try {
    files = fs
      .readdirSync(runDir)
      .filter((f) => f.toLowerCase().endsWith(".vtt"));
  } catch {
    return { adopted: [], files: [] };
  }

  if (files.length === 0) return { adopted: [], files: [] };

  const adopted = [];

  for (const f of files) {
    const id = idFromFileName(f) || idFromDownloadName(f);

    if (id) {
      if (!requested.has(id)) continue;

      const target = "subs-" + id + ".vtt";
      moveVtt(runDir, f, outputDir, target);
      adopted.push(target);
      continue;
    }

    if (requested.size !== 1) {
      console.error(
        "Downloaded captions have no video id in their name and more than " +
          "one video was requested, so they cannot be attributed:\n" +
          files.map((name) => "  " + name).join("\n")
      );

      // Leave nothing behind: the caller's cleanup runs only when this
      // function returns.
      try {
        fs.rmSync(runDir, { recursive: true, force: true });
      } catch {
        /* ignore */
      }

      process.exit(1);
    }

    const target = "subs-" + Array.from(requested)[0] + ".vtt";
    moveVtt(runDir, f, outputDir, target);
    adopted.push(target);
  }

  return { adopted, files };
}

/*
  idFromDownloadName: the id inside the raw name yt-dlp writes, which keeps
  the language segment (subs.<id>.<lang>.vtt). idFromFileName only sees the
  stored forms, so the language segment would hide the id from it.
*/
function idFromDownloadName(f) {
  const m = f.match(/^subs\.([A-Za-z0-9_-]{11})\.[^.]+\.vtt$/);

  return m ? m[1] : null;
}

// moveVtt: move one caption file into the history dir, leaving an existing
// file of the same name untouched.
function moveVtt(fromDir, name, toDir, targetName) {
  const dest = path.join(toDir, targetName);

  if (fs.existsSync(dest)) return;

  const src = path.join(fromDir, name);

  try {
    fs.renameSync(src, dest);
  } catch {
    /*
      rename fails across volumes (EXDEV): the run directory can sit on a
      different drive than the history dir (TEMP on E:, history under the
      user profile), so fall back to copy plus unlink.
    */
    try {
      fs.copyFileSync(src, dest);
      fs.unlinkSync(src);
    } catch {
      /* ignore: a file that cannot be moved is simply not adopted */
    }
  }
}

/*
  ---------------------------------------------------------------------------
  Caption path (existing behavior)
  ---------------------------------------------------------------------------
*/
function runCaptionPath(opts, settings) {
  const {
    storageDir: outputDir,
    lang,
    nodeRuntime,
    cookieArg,
    transcribe: _unused,
    transcriber: _unused2,
    ytdlpBin,
  } = settings;

  const urls = collectUrls(opts.urls);

  if (urls.length === 0) {
    console.error("No URLs found.");
    process.exit(1);
  }

  try {
    fs.mkdirSync(outputDir, { recursive: true });
  } catch {
    /* ignore */
  }

  // expand playlists
  let allUrls = [];

  for (const u of urls)
    allUrls = allUrls.concat(
      expandPlaylist(u, nodeRuntime, cookieArg, ytdlpBin)
    );

  const requestedIds = allUrls.map(videoIdFromUrl).filter(Boolean);

  const hasVtt = (id) =>
    fs.readdirSync(outputDir).some((f) => {
      if (!f.endsWith(".vtt")) return false;

      return idFromFileName(f) === id;
    });

  // load existing index
  const indexPath = path.join(outputDir, "index.json");
  let indexEntries = [];

  try {
    if (fs.existsSync(indexPath)) {
      const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8"));

      if (Array.isArray(parsed)) indexEntries = parsed;
    }
  } catch {
    indexEntries = [];
  }

  const indexById = new Map(
    indexEntries.map((e) => [e && e.id, e]).filter((e) => e[0])
  );

  // an index entry is "complete" when all pulled fields are present.
  const indexComplete = (id) => {
    const e = indexById.get(id);

    if (!e) return false;

    if (!e.title || !e.author || !e.url || !e.slug || !e.file) return false;

    if (e.description === undefined) return false;

    if (e.lang === undefined) return false;

    return true;
  };

  // guard: if index has transcribed entry, require --force to re-caption
  const needProcess = (id) => {
    const e = indexById.get(id);

    if (e && e.source === "transcribed" && !opts.force) return false;

    return opts.force || !hasVtt(id) || !indexComplete(id);
  };

  const anyNeed = requestedIds.some(needProcess) || opts.force;

  // Collect metadata only when at least one video needs processing.
  let metadataMap = new Map();

  if (anyNeed) {
    metadataMap = fetchMetadata(allUrls, nodeRuntime, cookieArg, ytdlpBin);
  }

  const playlistFile = path.join(TMP, "ytt.playlist.txt");
  fs.writeFileSync(playlistFile, allUrls.join("\n") + "\n");

  const allCached = requestedIds.length > 0 && requestedIds.every(hasVtt);

  if (anyNeed && !allCached) {
    // A fresh directory per run: a pid alone can be reused, and anything a
    // crashed run left behind must never be adopted as this run's captions.
    const captionRunDir = path.join(
      TMP,
      "ytt-captions-" + process.pid + "-" + Date.now()
    );

    fs.rmSync(captionRunDir, { recursive: true, force: true });
    fs.mkdirSync(captionRunDir, { recursive: true });

    const ytdlpArgs = buildYtdlpArgs({
      outputDir: captionRunDir,
      playlistFile,
      cookieArg,
      nodeRuntime,
      lang,
      verbose: opts.verbose,
    });

    const run = ytDlpCommand(ytdlpBin, ytdlpArgs);

    const proc = spawnSync(run.command, run.args, {
      // --verbose streams yt-dlp's output live; piping it silently for a
      // captured tail would take that away from the flag's only user.
      stdio: opts.verbose ? "inherit" : "pipe",
      encoding: "utf8",
      env: ytDlpEnv(),
    });

    const { adopted, files } = adoptCaptionFiles(
      captionRunDir,
      outputDir,
      requestedIds
    );

    const produced = files.length > 0;

    try {
      fs.rmSync(captionRunDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }

    if (proc.status !== 0) {
      reportCaptionFailure({
        managed: settings.managed,
        status: proc.status,
        stderr: proc.stderr,
        verbose: opts.verbose,
        filesProduced: false,
      });

      process.exit(proc.status || 1);
    }

    if (adopted.length === 0) {
      reportCaptionFailure({
        managed: settings.managed,
        status: proc.status,
        stderr: proc.stderr,
        verbose: opts.verbose,
        filesProduced: produced,
      });

      if (!opts.transcribe) {
        console.error(
          "Tip: run with --transcribe to use Faster-Whisper-XXL for local transcription."
        );
      }

      // Captions that downloaded but were not adopted are a defect, not an
      // answer: exit non-zero so a caller cannot mistake it for "no captions".
      process.exit(produced ? 1 : 0);
    }
  }

  if (anyNeed) {
    // normalize vtt filenames: strip the language segment.
    // Legacy scheme: subs.<id>.<lang>.vtt -> subs.<id>.vtt
    for (const f of fs.readdirSync(outputDir)) {
      const m = f.match(/^subs\.([^.]+)\.[^.]+\.vtt$/);

      if (m) {
        const target = "subs." + m[1] + ".vtt";

        if (f !== target && !fs.existsSync(path.join(outputDir, target))) {
          try {
            fs.renameSync(
              path.join(outputDir, f),
              path.join(outputDir, target)
            );
          } catch {
            /* ignore */
          }
        }
      }
    }

    // New scheme: subs-<slug>-<id>.<lang>.vtt -> subs-<slug>-<id>.vtt
    for (const f of fs.readdirSync(outputDir)) {
      const m = f.match(/^subs-(.+)-([A-Za-z0-9_-]{11})\.[^.]+\.vtt$/);

      if (m) {
        const target = "subs-" + m[1] + "-" + m[2] + ".vtt";

        if (f !== target && !fs.existsSync(path.join(outputDir, target))) {
          try {
            fs.renameSync(
              path.join(outputDir, f),
              path.join(outputDir, target)
            );
          } catch {
            /* ignore */
          }
        }
      }
    }

    // convert each vtt
    const vtts = selectVttFiles(fs.readdirSync(outputDir), requestedIds);

    if (vtts.length === 0) {
      console.error("No subtitles downloaded (video may have no captions).");

      if (!opts.transcribe) {
        console.error(
          "Tip: run with --transcribe to use Faster-Whisper-XXL for local transcription."
        );
      }

      process.exit(0);
    }

    for (const vttName of vtts) {
      const vttPath = path.join(outputDir, vttName);

      let id = idFromFileName(vttName);

      if (!id) continue;

      let title = "";
      let description = "";
      let author = "";
      const meta = metadataMap.get(id);

      if (meta) {
        title = meta.title || "";
        description = meta.description || "";
        author = meta.author || "";
      }

      if (!title && indexById.has(id) && indexById.get(id).title)
        title = indexById.get(id).title;

      if (!description && indexById.has(id) && indexById.get(id).description)
        description = indexById.get(id).description;

      if (!author && indexById.has(id) && indexById.get(id).author)
        author = indexById.get(id).author;
      description = firstParagraph(description, 300);

      let slug = "video";
      const slugMatch = vttName.match(/^subs-(.+)-[A-Za-z0-9_-]{11}\.vtt$/);

      if (slugMatch && !title) slug = slugMatch[1];

      if (title) slug = slugify(title);

      const targetVttName = "subs-" + slug + "-" + id + ".vtt";
      const targetVttPath = path.join(outputDir, targetVttName);

      if (vttName !== targetVttName && !fs.existsSync(targetVttPath)) {
        try {
          fs.renameSync(vttPath, targetVttPath);
        } catch {
          /* ignore */
        }
      }

      const finalVttPath = fs.existsSync(targetVttPath)
        ? targetVttPath
        : vttPath;

      const vtt = fs.readFileSync(finalVttPath, "utf8");
      const transcript = vttToTranscript(vtt);

      const url =
        (indexById.get(id) && indexById.get(id).url) ||
        allUrls.find((u) => videoIdFromUrl(u) === id) ||
        "";

      const langForFile =
        lang || (indexById.get(id) && indexById.get(id).lang) || null;

      const mdName = "subs-" + slug + "-" + id + ".md";
      const mdPath = path.join(outputDir, mdName);

      const mdContent = buildTranscriptMd({
        slug,
        url,
        author,
        lang: langForFile,
        description,
        transcript,
        source: "captions",
      });

      fs.writeFileSync(mdPath, mdContent);

      const existing = indexById.get(id) || {};

      const entry = {
        id,
        slug,
        title: title || existing.title || "",
        author: author || existing.author || "",
        description: description || existing.description || "",
        url: url || existing.url || "",
        lang: langForFile,
        file: mdName,
        vtt: targetVttName,
        source: "captions",
      };

      indexById.set(id, entry);

      if (opts.dump && requestedIds.includes(id))
        process.stdout.write(transcript);
    }

    // write index.json
    const finalEntries = requestedIds.length
      ? requestedIds.map((id) => indexById.get(id)).filter(Boolean)
      : Array.from(indexById.values());

    for (const e of indexById.values()) {
      if (!finalEntries.includes(e)) finalEntries.push(e);
    }

    try {
      fs.writeFileSync(
        path.join(outputDir, "index.json"),
        JSON.stringify(finalEntries, null, 2) + "\n",
        "utf8"
      );
    } catch {
      /* ignore */
    }
  } else {
    // fully cached and index complete: no YouTube request, no rewrite. --dump reads transcript.
    if (opts.dump) {
      for (const id of requestedIds) {
        let mdPath = null;

        try {
          const f = fs
            .readdirSync(outputDir)
            .find((x) =>
              new RegExp(
                "subs-.*-" +
                  id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
                  "\\.md$"
              ).test(x)
            );

          if (f) mdPath = path.join(outputDir, f);
        } catch {
          /* ignore */
        }

        if (mdPath && fs.existsSync(mdPath)) {
          const content = fs.readFileSync(mdPath, "utf8");
          const parts = content.split(/^---$/m);

          const transcript =
            parts.length >= 3 ? parts.slice(2).join("---").trim() + "\n" : "";

          process.stdout.write(transcript);
        }
      }
    }
  }
}

/*
  ---------------------------------------------------------------------------
  Transcribe path (--transcribe)
  ---------------------------------------------------------------------------
*/
async function runTranscribePath(opts, settings) {
  const { storageDir: outputDir, transcriber, lang, ytdlpBin } = settings;

  const urls = collectUrls(opts.urls);

  if (urls.length === 0) {
    console.error("No URLs found.");
    process.exit(1);
  }

  fs.mkdirSync(outputDir, { recursive: true });

  // expand playlists
  let allUrls = [];

  for (const u of urls)
    allUrls = allUrls.concat(
      expandPlaylist(u, settings.nodeRuntime, settings.cookieArg, ytdlpBin)
    );

  const requestedIds = allUrls.map(videoIdFromUrl).filter(Boolean);

  const findArtifact = (id, ext) => {
    const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^subs-(.+)-${escapedId}\\.${ext}$`);
    const match = fs.readdirSync(outputDir).find((f) => re.test(f));

    return match ? path.join(outputDir, match) : null;
  };

  const hasTranscript = (id) => Boolean(findArtifact(id, "md"));

  // slugFromArtifact: recover the slug a cached `<file>` carries, so rungs 2-3
  // keep the original name when metadata (the usual slug source) is unavailable.
  const slugFromArtifact = (filePath, id) => {
    if (!filePath) return null;

    const base = path.basename(filePath);

    const m = base.match(
      new RegExp(
        "^subs-(.+)-" + id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\.[^.]+$"
      )
    );

    return m ? m[1] : null;
  };

  const dumpMdFile = (mdPath) => {
    if (!opts.dump || !mdPath || !fs.existsSync(mdPath)) return;
    const content = fs.readFileSync(mdPath, "utf8");
    const parts = content.split(/^---$/m);

    const transcript =
      parts.length >= 3 ? parts.slice(2).join("---").trim() + "\n" : "";

    process.stdout.write(transcript);
  };

  // load existing index. A damaged one is rebuilt from scratch, so the user
  // is told why their earlier entries are about to disappear from it.
  const indexPath = path.join(outputDir, "index.json");
  let indexEntries = [];

  try {
    if (fs.existsSync(indexPath)) {
      const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8"));

      if (Array.isArray(parsed)) indexEntries = parsed;
    }
  } catch (err) {
    console.error(`Warning: ignoring unreadable ${indexPath}: ${err.message}`);
  }

  const indexById = new Map(
    indexEntries.map((e) => [e && e.id, e]).filter((e) => e[0])
  );

  // Rung 1: .md in history short-circuits unless --force is set.
  const needProcess = (id) => opts.force || !hasTranscript(id);

  const anyNeed = requestedIds.some(needProcess);

  // Collect metadata only when at least one video needs processing.
  let metadataMap = new Map();

  if (anyNeed) {
    metadataMap = fetchMetadata(
      allUrls,
      settings.nodeRuntime,
      settings.cookieArg,
      ytdlpBin
    );
  }

  const allTextOnly =
    !opts.force &&
    requestedIds
      .filter(needProcess)
      .every((id) => Boolean(findArtifact(id, "text")));

  if (anyNeed) {
    // Precheck only when at least one video may reach whisper (rungs 3-4 or --force).
    let binaryPath = null;

    if (!allTextOnly) {
      const precheckResult = transcribe.precheck(settings);

      if (precheckResult instanceof Error) {
        console.error(precheckResult.message);
        process.exit(1);
      }

      binaryPath = transcribe.findFasterWhisperBinary(settings);

      if (binaryPath instanceof Error) {
        console.error(binaryPath.message);
        process.exit(1);
      }
    }

    // For each URL, walk the ladder: .md -> .text -> .m4a -> captions -> audio+whisper
    for (const u of allUrls) {
      const id = videoIdFromUrl(u);

      if (!id) continue;

      if (!needProcess(id)) {
        console.log(`Already transcribed: ${id}`);
        dumpMdFile(findArtifact(id, "md"));
        continue;
      }

      // Rung 2 / 3 sources: cached intermediates the ladder can reuse
      const existingTextPath = !opts.force ? findArtifact(id, "text") : null;
      let existingAudioPath = !opts.force ? findArtifact(id, "m4a") : null;

      // Compute slug from metadata (fetched earlier), falling back to the
      // slug already carried by a cached .text/.m4a filename.
      const meta = metadataMap.get(id) || {};
      const title = meta.title || "";

      const cachedSlug =
        slugFromArtifact(existingTextPath, id) ||
        slugFromArtifact(existingAudioPath, id);

      const slug = title ? slugify(title) : cachedSlug || `video-${id}`;
      const description = firstParagraph(meta.description || "", 300);
      const author = meta.author || "";

      // Rung 2: .text intermediate exists -> build .md, deliver, delete .text
      if (existingTextPath) {
        const transcript = fs.readFileSync(existingTextPath, "utf8");
        const langForFile = lang || (indexById.get(id) || {}).lang || "auto";
        const mdName = `subs-${slug}-${id}.md`;
        const mdPath = path.join(outputDir, mdName);

        const mdContent = buildTranscriptMd({
          slug,
          url: u,
          author,
          lang: langForFile,
          description,
          transcript,
          source: "transcribed",
        });

        fs.writeFileSync(mdPath, mdContent);

        try {
          fs.unlinkSync(existingTextPath);
        } catch (err) {
          console.error(
            `Warning: could not delete ${existingTextPath}: ${err.message}`
          );
        }

        indexById.set(id, {
          id,
          slug,
          title,
          author,
          description,
          url: u,
          lang: langForFile,
          file: mdName,
          source: "transcribed",
        });

        if (opts.dump) process.stdout.write(transcript);
        continue;
      }

      // Rung 3: .m4a exists -> transcribe existing audio without yt-dlp download
      let audioPath = existingAudioPath;

      if (!audioPath) {
        // Rung 4a: try yt-dlp captions first; only fall back to audio if none found
        const captionRunDir = path.join(
          TMP,
          `ytt-captions-${process.pid}-${Date.now()}`
        );

        fs.rmSync(captionRunDir, { recursive: true, force: true });
        fs.mkdirSync(captionRunDir, { recursive: true });

        const playlistFile = path.join(captionRunDir, "list.txt");
        fs.writeFileSync(playlistFile, u + "\n");

        const captionArgs = buildYtdlpArgs({
          outputDir: captionRunDir,
          playlistFile,
          cookieArg: settings.cookieArg,
          nodeRuntime: settings.nodeRuntime,
          lang,
          verbose: opts.verbose,
        });

        const captionRun = ytDlpCommand(ytdlpBin, captionArgs);

        const captionProc = spawnSync(captionRun.command, captionRun.args, {
          stdio: opts.verbose ? "inherit" : "pipe",
          encoding: "utf8",
          env: ytDlpEnv(),
        });

        const { adopted, files } = adoptCaptionFiles(captionRunDir, outputDir, [
          id,
        ]);

        try {
          fs.rmSync(captionRunDir, { recursive: true, force: true });
        } catch (err) {
          console.error(
            `Warning: could not clean up ${captionRunDir}: ${err.message}`
          );
        }

        // A non-zero yt-dlp exit is an error, not "no captions": report it the
        // way the caption path does and stop, instead of downloading audio.
        if (captionProc.status !== 0) {
          reportCaptionFailure({
            managed: settings.managed,
            status: captionProc.status,
            stderr: captionProc.stderr,
            verbose: opts.verbose,
            filesProduced: files.length > 0,
          });
          process.exit(captionProc.status || 1);
        }

        if (adopted.length > 0) {
          const vttName = adopted[0];
          const vttPath = path.join(outputDir, vttName);
          const targetVttName = `subs-${slug}-${id}.vtt`;
          const targetVttPath = path.join(outputDir, targetVttName);

          if (vttName !== targetVttName) {
            fs.renameSync(vttPath, targetVttPath);
          }

          const finalVttPath = fs.existsSync(targetVttPath)
            ? targetVttPath
            : vttPath;

          const vtt = fs.readFileSync(finalVttPath, "utf8");
          const transcript = vttToTranscript(vtt);
          const langForFile = lang || null;
          const mdName = `subs-${slug}-${id}.md`;
          const mdPath = path.join(outputDir, mdName);

          const mdContent = buildTranscriptMd({
            slug,
            url: u,
            author,
            lang: langForFile,
            description,
            transcript,
            source: "captions",
          });

          fs.writeFileSync(mdPath, mdContent);

          indexById.set(id, {
            id,
            slug,
            title,
            author,
            description,
            url: u,
            lang: langForFile,
            file: mdName,
            vtt: targetVttName,
            source: "captions",
          });

          if (opts.dump) process.stdout.write(transcript);
          continue;
        }

        // Rung 4b: no captions found -> download audio .m4a
        const audioFileName = `subs-${slug}-${id}.m4a`;
        audioPath = path.join(outputDir, audioFileName);

        const run = ytDlpCommand(ytdlpBin, [
          ...(opts.verbose ? [] : ["--quiet"]),
          "-x",
          "--audio-format",
          "m4a",
          "-o",
          audioPath,
          "--js-runtimes",
          settings.nodeRuntime,
          "--cookies-from-browser",
          settings.cookieArg,
          u,
        ]);

        const proc = spawnSync(run.command, run.args, {
          stdio: opts.verbose ? "inherit" : "pipe",
          encoding: "utf8",
          env: ytDlpEnv(),
          timeout: AUDIO_DOWNLOAD_TIMEOUT_MS,
        });

        if (proc.status !== 0) {
          console.error(`yt-dlp failed for ${u}:`, (proc.stderr || "").trim());
          process.exit(proc.status || 1);
        }

        if (!fs.existsSync(audioPath)) {
          console.error(`Audio file not found: ${audioPath}`);
          process.exit(1);
        }
      }

      // Transcribe
      const model = transcriber.model || "large-v3-turbo";

      const argObj = transcribe.buildTranscribeArgs(
        audioPath,
        outputDir,
        model,
        settings,
        settings.lang
      );

      let result;

      try {
        result = await transcribe.runTranscriber(binaryPath, argObj);
      } catch (err) {
        console.error(`Transcription failed: ${err.message}`);
        process.exit(1);
      }

      // Use transcript text from runTranscriber (already read from .text file)
      const transcript = result.text;

      const url = u;
      const langForFile = lang || result.lang || "auto";

      // Write MD
      const mdName = `subs-${slug}-${id}.md`;
      const mdPath = path.join(outputDir, mdName);

      const mdContent = buildTranscriptMd({
        slug,
        url,
        author,
        lang: langForFile,
        description,
        transcript,
        source: "transcribed",
      });

      fs.writeFileSync(mdPath, mdContent);

      // Remove intermediate .text file after writing .md
      if (result.txtPath && fs.existsSync(result.txtPath)) {
        try {
          fs.unlinkSync(result.txtPath);
        } catch (err) {
          console.error(
            `Warning: could not delete ${result.txtPath}: ${err.message}`
          );
        }
      }

      // Remove only this run's audio file when keepMediaFiles is false
      if (!transcriber.keepMediaFiles && fs.existsSync(audioPath)) {
        try {
          fs.unlinkSync(audioPath);
        } catch (err) {
          console.error(
            `Warning: could not delete ${audioPath}: ${err.message}`
          );
        }
      }

      // Update index
      const entry = {
        id,
        slug,
        title: meta.title || "",
        author: meta.author || "",
        description: firstParagraph(meta.description || "", 300),
        url,
        lang: langForFile,
        file: `subs-${slug}-${id}.md`,
        source: "transcribed",
      };

      indexById.set(id, entry);

      if (opts.dump) process.stdout.write(transcript);
    }

    // Write index.json
    const finalEntries = requestedIds
      .map((id) => indexById.get(id))
      .filter(Boolean);

    for (const e of indexById.values()) {
      if (!finalEntries.includes(e)) finalEntries.push(e);
    }

    try {
      fs.writeFileSync(indexPath, JSON.stringify(finalEntries, null, 2) + "\n");
    } catch (err) {
      // Without the index the next run sees every video as missing and
      // transcribes it all again, so this must not pass silently.
      throw new Error(`Could not write ${indexPath}: ${err.message}`, {
        cause: err,
      });
    }
  } else {
    // fully cached: --dump reads transcript
    if (opts.dump) {
      for (const id of requestedIds) {
        dumpMdFile(findArtifact(id, "md"));
      }
    }
  }
}

/*
  ---------------------------------------------------------------------------
  Main
  ---------------------------------------------------------------------------
*/
async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.usage || (opts.urls.length === 0 && !opts.scanBrowsers)) usage();

  if (opts.scanBrowsers) {
    const found = scanBrowsers();
    const cfg = loadConfig();
    cfg.browsers = found;

    if (!found.some((b) => b.name === cfg.defaultBrowser)) {
      cfg.defaultBrowser = found.length ? found[0].name : "firefox";
    }

    try {
      fs.mkdirSync(CONFIG_DIR, { recursive: true });
      fs.writeFileSync(
        CONFIG_FILE,
        JSON.stringify(cfg, null, 2) + "\n",
        "utf8"
      );
    } catch (e) {
      console.error("Failed to write config:", e.message);
    }

    console.log("Detected browsers:");

    if (found.length === 0) console.log("  (none)");

    for (const b of found) console.log(`  - ${b.name}: ${b.profile}`);
    console.log("Default browser:", cfg.defaultBrowser);
    console.log("Config written to", CONFIG_FILE);
    process.exit(0);
  }

  const urls = collectUrls(opts.urls);

  if (urls.length === 0) {
    console.error("No URLs found.");
    process.exit(1);
  }

  const cfg = loadConfig();

  const settings = resolveSettings(opts, cfg);

  fs.mkdirSync(settings.storageDir, { recursive: true });

  const resolved = await ensureYtdlp(settings.ytdlpBin);
  settings.ytdlpBin = resolved.ytdlpBin;
  settings.managed = resolved.managed;

  if (settings.transcribe) {
    await runTranscribePath(opts, settings);
  } else {
    runCaptionPath(opts, settings);
  }
}

/*
  The CLI runs only when this file is the entry point; requiring it (tests)
  must not kick off a download. Exported: the settings and caption-policy
  layers are where the rules worth pinning down live.

  A failure that reaches here is reported the way the rest of the CLI reports
  one, as a line on stderr and a non-zero exit, not as a stack trace. The
  cause is printed too: it carries the filesystem's own reason (EACCES, ...).
*/
if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);

    if (err.cause) console.error("Caused by:", err.cause.message);
    process.exit(1);
  });
}

module.exports = {
  KNOWN_MODELS,
  normalizeConfig,
  resolveSettings,
  buildYtdlpArgs,
  slugify,
  firstParagraph,
  buildTranscriptMd,
  vttToTranscript,
  fetchMetadata,
  ytDlpEnv,
  idFromFileName,
  selectVttFiles,
  parseArgs,
  // transcribe module re-exports
  findFasterWhisperBinary: transcribe.findFasterWhisperBinary,
  precheck: transcribe.precheck,
  buildTranscribeArgs: transcribe.buildTranscribeArgs,
  runTranscriber: transcribe.runTranscriber,
};
