#!/usr/bin/env node
/*
 * ytt.js - fetch a YouTube video's transcript (captions -> plain text).
 *
 * Cross-platform (Windows / macOS / Linux). Requires: node and yt-dlp on PATH.
 * busybox is NOT needed here; scripts/link-skills.sh uses it, but only when
 * linking this repo's skills on Windows.
 *
 * WHAT THIS TOOL DOES NOT DO: it does not transcribe audio. There is no speech
 * recognition here and none is planned. It downloads captions that already
 * exist on YouTube and converts them to text. See CAPTION_POLICY below.
 *
 * Settings resolve by the same precedence, highest first:
 *   1. command line   --browser, --profile, --lang, --output-dir, --node
 *   2. config file    ~/.config/yt-transcript/config.json
 *   3. built-in default  firefox, ~/.config/yt-transcript/history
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
  ---------------------------------------------------------------------------
  Config
  ---------------------------------------------------------------------------
*/
function normalizeConfig(cfg, detect = detectBrowserProfile) {
  const raw = cfg && typeof cfg === "object" && !Array.isArray(cfg) ? cfg : {};

  const defaultBrowser = raw.defaultBrowser || "firefox";
  const storageDir = raw.storageDir || DEFAULT_STORAGE;
  const defaultLang = raw.defaultLang || null;

  const browsers = (Array.isArray(raw.browsers) ? raw.browsers : []).filter(
    (b) => b && typeof b.name === "string" && b.name
  );

  if (!browsers.some((b) => b.name === defaultBrowser)) {
    browsers.push({ name: defaultBrowser, profile: detect(defaultBrowser) });
  }

  // transcriber object with 6 properties
  const KNOWN_MODELS = [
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
  ];

  const rawTranscriber =
    raw.transcriber &&
    typeof raw.transcriber === "object" &&
    !Array.isArray(raw.transcriber)
      ? raw.transcriber
      : {};

  const transcriber = {
    whisper:
      typeof rawTranscriber.whisper === "string" && rawTranscriber.whisper
        ? rawTranscriber.whisper
        : "Faster-Whisper-XXL",
    ffmpegBin:
      typeof rawTranscriber.ffmpegBin === "string"
        ? rawTranscriber.ffmpegBin
        : null,
    whisperBin:
      typeof rawTranscriber.whisperBin === "string"
        ? rawTranscriber.whisperBin
        : null,
    model:
      typeof rawTranscriber.model === "string" && rawTranscriber.model
        ? rawTranscriber.model
        : "large-v3-turbo",
    keepMediaFiles:
      typeof rawTranscriber.keepMediaFiles === "boolean"
        ? rawTranscriber.keepMediaFiles
        : false,
    knownModels:
      Array.isArray(rawTranscriber.knownModels) &&
      rawTranscriber.knownModels.length === KNOWN_MODELS.length
        ? rawTranscriber.knownModels
        : KNOWN_MODELS,
  };

  return {
    ...raw,
    defaultBrowser,
    browsers,
    storageDir,
    defaultLang,
    transcriber,
  };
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

  // pass through transcriber settings
  const transcriber = cfg.transcriber || {
    whisper: "Faster-Whisper-XXL",
    ffmpegBin: null,
    whisperBin: null,
    model: "large-v3-turbo",
    keepMediaFiles: false,
    knownModels: [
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
    ],
  };

  return {
    storageDir,
    lang: opts.lang || cfg.defaultLang || null,
    nodeRuntime: "node:" + (opts.nodePath || process.execPath),
    cookieArg: profile ? `${browser}:${profile}` : browser,
    transcribe: opts.transcribe || false,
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

// idFromFileName: the video id a stored file belongs to, under the slug scheme
// (subs-<slug>-<id>.vtt) or the legacy one (subs.<id>.vtt).
function idFromFileName(f) {
  let m = f.match(/^subs-.*-([A-Za-z0-9_-]{11})\.vtt$/);

  if (m) return m[1];
  m = f.match(/^subs\.([^.]+)\.vtt$/);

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

function expandPlaylist(url, nodeRuntime, cookieArg) {
  if (!/playlist/i.test(url)) return [url];

  const r = spawnSync(
    "yt-dlp",
    [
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
    ],
    { encoding: "utf8", env: ytDlpEnv() }
  );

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
  lines.push("---");
  lines.push("");
  lines.push(opts.transcript || "");

  return lines.join("\n");
}

// fetchMetadata: fetch title + description + author for URLs via yt-dlp info.json.
function fetchMetadata(urls, nodeRuntime, cookieArg) {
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

  spawnSync("yt-dlp", args, { encoding: "utf8", env: ytDlpEnv() });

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
  CLI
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

function usage() {
  const name = path.basename(process.argv[1] || "ytt.js");
  console.log(`${name} [options] <"URL" | url_list.txt | shortcut.url>`);
  console.log("          --dump            also dump transcript to stdout");
  console.log(
    "          --force           reprocess even when cached and index is complete"
  );
  console.log(
    "          --transcribe      force audio transcription with SenseVoice-Small (bypasses caption capture)"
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
    outputDir: null,
    scanBrowsers: false,
    transcribe: false,
    urls: [],
    usage: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];

    if (a === "-h" || a === "--help") opts.usage = true;
    else if (a === "-V" || a === "--verbose") opts.verbose = true;
    else if (a === "--dump") opts.dump = true;
    else if (a === "--force") opts.force = true;
    else if (a === "--browser") opts.browser = argv[++i];
    else if (a === "--profile") opts.profile = argv[++i];
    else if (a === "--lang") opts.lang = argv[++i];
    else if (a === "--node") opts.nodePath = argv[++i];
    else if (a === "--output-dir" || a === "--out" || a === "--storage")
      opts.outputDir = argv[++i];
    else if (
      a === "--scan-browsers" ||
      a === "--auto-discover" ||
      a === "--list-browsers"
    )
      opts.scanBrowsers = true;
    else if (a === "--transcribe") opts.transcribe = true;
    else if (a === "--subs") {
      /* default, ignored */
    } else opts.urls.push(a);
  }

  return opts;
}

/*
  ---------------------------------------------------------------------------
  Main
  ---------------------------------------------------------------------------
*/
function main() {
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

  const {
    storageDir: outputDir,
    lang,
    nodeRuntime,
    cookieArg,
  } = resolveSettings(opts, cfg);

  try {
    fs.mkdirSync(outputDir, { recursive: true });
  } catch {
    /* ignore */
  }

  // expand playlists
  let allUrls = [];

  for (const u of urls)
    allUrls = allUrls.concat(expandPlaylist(u, nodeRuntime, cookieArg));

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

  const needProcess = (id) => opts.force || !hasVtt(id) || !indexComplete(id);
  const anyNeed = requestedIds.some(needProcess) || opts.force;

  // Collect metadata only when at least one video needs processing.
  let metadataMap = new Map();

  if (anyNeed) {
    metadataMap = fetchMetadata(allUrls, nodeRuntime, cookieArg);
  }

  const playlistFile = path.join(TMP, "ytt.playlist.txt");
  fs.writeFileSync(playlistFile, allUrls.join("\n") + "\n");

  const allCached = requestedIds.length > 0 && requestedIds.every(hasVtt);

  if (anyNeed && !allCached) {
    const ytdlpArgs = buildYtdlpArgs({
      outputDir,
      playlistFile,
      cookieArg,
      nodeRuntime,
      lang,
      verbose: opts.verbose,
    });

    const proc = spawnSync("yt-dlp", ytdlpArgs, {
      stdio: opts.verbose ? "inherit" : "pipe",
      encoding: "utf8",
      env: ytDlpEnv(),
    });

    if (proc.status !== 0) {
      console.error("yt-dlp failed:", (proc.stderr || "").trim());
      process.exit(proc.status || 1);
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
        indexPath,
        JSON.stringify(finalEntries, null, 2) + "\n",
        "utf8"
      );
    } catch {
      /* ignore */
    }
  } else {
    // fully cached and index complete: no network, no rewrite. --dump reads transcript.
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
  The CLI runs only when this file is the entry point; requiring it (tests)
  must not kick off a download. Exported: the settings and caption-policy
  layers are where the rules worth pinning down live.
*/
if (require.main === module) main();

module.exports = {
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
};
