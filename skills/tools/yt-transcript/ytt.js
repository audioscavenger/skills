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

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const TMP = os.tmpdir();
const CONFIG_DIR = path.join(os.homedir(), '.config', 'yt-transcript');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');
const DEFAULT_STORAGE = path.join(CONFIG_DIR, 'history');

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
// cfg is whatever was read from config.json. detect is injectable so tests need
// no real browser profile.
//
// This does hit the filesystem, but only to record a profile path the user can
// read back; resolveSettings re-detects for any profile it cannot find.
function normalizeConfig(cfg, detect = detectBrowserProfile) {
  const raw = (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) ? cfg : {};

  const defaultBrowser = raw.defaultBrowser || 'firefox';
  // Defaults are materialized rather than left null, so config.json always
  // spells out every setting and the user can edit it like any other skill.
  const storageDir = raw.storageDir || DEFAULT_STORAGE;
  // null means "the video's own language": see CAPTION_POLICY.
  const defaultLang = raw.defaultLang || null;

  // A hand-edited array can hold junk; drop nameless entries rather than crash
  // on them, so --scan-browsers can still repair the file.
  const browsers = (Array.isArray(raw.browsers) ? raw.browsers : [])
    .filter((b) => b && typeof b.name === 'string' && b.name);
  if (!browsers.some((b) => b.name === defaultBrowser)) {
    browsers.push({ name: defaultBrowser, profile: detect(defaultBrowser) });
  }

  // Spreading raw first keeps keys we do not own, so hand edits and any option a
  // later version adds survive the write-back instead of being deleted.
  return { ...raw, defaultBrowser, browsers, storageDir, defaultLang };
}

function loadConfig() {
  let cfg = {};
  if (fs.existsSync(CONFIG_FILE)) {
    try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch (e) { cfg = {}; }
  }
  const norm = normalizeConfig(cfg);
  // Written on every run, including the first, which is what creates the file
  // with the defaults in it. Safe precisely because normalizeConfig preserves
  // keys it does not own.
  try {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(norm, null, 2) + '\n', 'utf8');
  } catch (e) { /* ignore: a read-only home must not break a transcript run */ }
  return norm;
}

// ---------------------------------------------------------------------------
// Settings resolution
// ---------------------------------------------------------------------------
// Tiers 1-3 of the precedence table in the file header. Pure, and takes the
// detector as an argument, so the documented order is pinned by tests instead
// of by whoever happens to be running the tool that day.
function resolveSettings(opts, cfg, detect = detectBrowserProfile) {
  const storageDir = opts.outputDir || cfg.storageDir || DEFAULT_STORAGE;

  const browser = opts.browser || cfg.defaultBrowser || 'firefox';
  const entry = (cfg.browsers || []).find((b) => b && b.name === browser);
  // Tier 1 --profile, then the config entry, then detection.
  const profile = opts.profile || (entry && entry.profile) || detect(browser);

  return {
    storageDir,
    // null means "the video decides": author captions if offered, else auto.
    lang: opts.lang || cfg.defaultLang || null,
    nodeRuntime: 'node:' + (opts.nodePath || process.execPath),
    cookieArg: profile ? `${browser}:${profile}` : browser,
  };
}

// ---------------------------------------------------------------------------
// Browser profile detection
// ---------------------------------------------------------------------------
// These read APPDATA / LOCALAPPDATA, and that is deliberate: they are not
// settings, they are how Windows reports where the user's profile folders
// live. Windows lets those be relocated, so deriving them from os.homedir()
// would guess wrong on the machines that moved them. No other source exists.
function detectFirefoxProfile() {
  let ffDir;
  if (process.platform === 'win32') ffDir = path.join(process.env.APPDATA || '', 'Mozilla', 'Firefox');
  else if (process.platform === 'darwin') ffDir = path.join(os.homedir(), 'Library', 'Application Support', 'Firefox');
  else ffDir = path.join(os.homedir(), '.mozilla', 'firefox');

  const iniPath = path.join(ffDir, 'profiles.ini');
  if (!fs.existsSync(iniPath)) return null;

  const lines = fs.readFileSync(iniPath, 'utf8').split(/\r?\n/);
  let curPath = null, curDefault = false, inInstall = false;
  let relPath = null;
  const commit = () => {
    if (inInstall && !relPath && curPath) relPath = curPath;
    if (!inInstall && curDefault && !relPath && curPath) { relPath = curPath; curDefault = false; }
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('[')) {
      commit();
      curPath = null; curDefault = false;
      inInstall = line.toLowerCase().startsWith('[install');
    } else {
      const idx = line.indexOf('=');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key.toLowerCase() === 'path') curPath = val;
        if (key.toLowerCase() === 'default') {
          if (val === '1') curDefault = true;
          if (val.includes('/') || val.includes('\\')) relPath = val;
        }
      }
    }
  }
  commit();
  if (!relPath && curPath && curDefault) relPath = curPath;
  if (!relPath) return null;

  const candidate = path.isAbsolute(relPath) ? relPath : path.join(ffDir, relPath);
  return fs.existsSync(candidate) ? candidate : null;
}

function detectChromiumProfile(baseDir) {
  if (!baseDir || !fs.existsSync(baseDir)) return null;
  let profileName = 'Default';
  const localState = path.join(baseDir, 'Local State');
  if (fs.existsSync(localState)) {
    try {
      const ls = JSON.parse(fs.readFileSync(localState, 'utf8'));
      const info = ls && ls.profile && ls.profile.info_cache;
      const lastUsed = ls && ls.profile && ls.profile.last_used;
      if (lastUsed && info && info[lastUsed]) profileName = lastUsed;
      else if (info) {
        const keys = Object.keys(info);
        if (keys.length) profileName = keys[0];
      }
    } catch (e) { /* ignore */ }
  }
  const profPath = path.join(baseDir, profileName);
  if (fs.existsSync(profPath)) return profPath;
  const def = path.join(baseDir, 'Default');
  return fs.existsSync(def) ? def : null;
}

function chromiumBaseDir(browser) {
  const home = os.homedir();
  const bases = {
    chrome: process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'User Data')
      : process.platform === 'darwin'
        ? path.join(home, 'Library', 'Application Support', 'Google', 'Chrome')
        : path.join(home, '.config', 'google-chrome'),
    chromium: process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA || '', 'Chromium', 'User Data')
      : process.platform === 'darwin'
        ? path.join(home, 'Library', 'Application Support', 'Chromium')
        : path.join(home, '.config', 'chromium'),
    edge: process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Edge', 'User Data')
      : process.platform === 'darwin'
        ? path.join(home, 'Library', 'Application Support', 'Microsoft Edge')
        : path.join(home, '.config', 'microsoft-edge'),
  };
  return bases[browser] || null;
}

function detectBrowserProfile(browser) {
  const name = (browser || '').toLowerCase();
  if (name === 'firefox') return detectFirefoxProfile();
  if (['chrome', 'chromium', 'edge'].includes(name)) {
    return detectChromiumProfile(chromiumBaseDir(name));
  }
  return null;
}

function scanBrowsers() {
  const found = [];
  for (const name of ['firefox', 'chrome', 'chromium', 'edge']) {
    const prof = detectBrowserProfile(name);
    if (prof) found.push({ name, profile: prof });
  }
  return found;
}

// ---------------------------------------------------------------------------
// URL handling
// ---------------------------------------------------------------------------
function collectUrls(argv) {
  const urls = [];
  for (const a of argv) {
    if (fs.existsSync(a) && (a.endsWith('.txt') || a.endsWith('.url'))) {
      if (a.endsWith('.txt')) {
        for (const l of fs.readFileSync(a, 'utf8').split(/\r?\n/)) {
          const t = l.trim();
          if (/^https?:\/\//i.test(t)) urls.push(t);
        }
      } else {
        for (const l of fs.readFileSync(a, 'utf8').split(/\r?\n/)) {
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

function expandPlaylist(url, nodeRuntime, cookieArg) {
  if (!/playlist/i.test(url)) return [url];
  const r = spawnSync('yt-dlp', ['--quiet', '-x', '--flat-playlist', '--print', 'webpage_url',
    '--js-runtimes', nodeRuntime, '--cookies-from-browser', cookieArg, url], { encoding: 'utf8' });
  if (r.status !== 0 || !r.stdout) return [url];
  const out = r.stdout.trim().split(/\r?\n/).filter(Boolean);
  return out.length ? out : [url];
}

// ---------------------------------------------------------------------------
// VTT -> transcript
// ---------------------------------------------------------------------------
function vttToTranscript(vtt) {
  const out = [];
  for (const raw of vtt.split(/\r?\n/)) {
    let line = raw;
    if (/^\d{2}:\d{2}/.test(line)) continue;
    if (/^WEBVTT/i.test(line)) continue;
    if (/^Kind:/i.test(line)) continue;
    if (/^Language:/i.test(line)) continue;
    line = line.replace(/<[^>]*>/g, '');
    line = line.trim();
    if (!line) continue;
    line = line.replace(/\s+/g, ' ');
    if (out.length && out[out.length - 1].toLowerCase() === line.toLowerCase()) continue;
    out.push(line);
  }
  let text = '';
  for (const l of out) {
    text += l + ' ';
    if (/[.!?]\s*$/.test(l)) text += '\n';
  }
  return text.trim() + '\n';
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
// Caption retrieval
// ---------------------------------------------------------------------------
// CAPTION_POLICY is the reason this script exists, so it is written down rather
// than implied by a flag:
//
//   1. The author's own captions, when the uploader supplied them. These are
//      the most faithful text available and the only track guaranteed to be the
//      speaker's own words.
//   2. Otherwise YouTube's auto-generated captions. Good enough to quote, and
//      recognizably machine-made, which is worth knowing before you cite it.
//   3. Never a machine-translated track. Those are somebody's words rendered
//      into a language the speaker did not use, so they are excluded rather
//      than silently preferred.
//
// This tool does not transcribe audio. There is no speech recognition here: a
// video whose creator disabled captions has no transcript, and the correct
// answer is to say so rather than invent text. The "transcript" this produces is
// therefore always a caption track, converted to plain text.
//
// Language: null (the default) means "whatever the video is in", which is the
// author's language. A specific code is only requested when the caller asked
// for one on the command line or saved a preference in config.json.
function buildYtdlpArgs({ outputDir, playlistFile, cookieArg, nodeRuntime, lang, verbose }) {
  const args = [
    ...(verbose ? [] : ['--quiet']),
    '--no-write-comments', '--ignore-no-formats-error', '--no-playlist', '--no-write-thumbnail',
    // Captions only, never media: --skip-download is what keeps this from
    // becoming a video downloader.
    '--skip-download',
    // Order matters as documentation: yt-dlp prefers a manual track when both
    // are requested, so --write-subs before --write-auto-subs is the expression
    // of "author captions first, auto-generated as the fallback".
    '--write-subs', '--write-auto-subs',
    '--extractor-args', 'youtube:skip=translated_subs',
    '-o', path.join(outputDir, 'subs.%(id)s'),
    '--js-runtimes', nodeRuntime,
    '--cookies-from-browser', cookieArg,
  ];
  // Only sent when a language was actually asked for; omitting it is what lets
  // YouTube choose the video's own track.
  if (lang) args.push('--sub-langs', lang);
  args.push('--batch-file', playlistFile);
  return args;
}

// ---------------------------------------------------------------------------
function usage() {
  const name = path.basename(process.argv[1] || 'ytt.js');
  console.log(`${name} [options] <"URL" | url_list.txt | shortcut.url>`);
  console.log('          --dump            also dump transcript to stdout');
  console.log('          --browser <name>  use browser cookies; firefox (default)');
  console.log('          --profile <path>  browser profile path if not default');
  console.log('          --lang <code>     subtitle language code (e.g. fr, de); null = video language');
  console.log('          --output-dir <dir>  where to store subs/transcripts');
  console.log('          --scan-browsers   auto-detect installed browsers, write config.json');
  console.log('          --node <path>     use node at path for yt-dlp js runtime');
  console.log('          -V | --verbose    disable quiet mode');
  console.log('          --help            show this help');
  process.exit(99);
}

function parseArgs(argv) {
  const opts = {
    dump: false, verbose: false, browser: null, profile: null, lang: null,
    nodePath: null, outputDir: null, scanBrowsers: false, urls: [], usage: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.usage = true;
    else if (a === '-V' || a === '--verbose') opts.verbose = true;
    else if (a === '--dump') opts.dump = true;
    else if (a === '--browser') opts.browser = argv[++i];
    else if (a === '--profile') opts.profile = argv[++i];
    else if (a === '--lang') opts.lang = argv[++i];
    else if (a === '--node') opts.nodePath = argv[++i];
    else if (a === '--output-dir' || a === '--out' || a === '--storage') opts.outputDir = argv[++i];
    else if (a === '--scan-browsers' || a === '--auto-discover' || a === '--list-browsers') opts.scanBrowsers = true;
    else if (a === '--subs') { /* default, ignored */ }
    else opts.urls.push(a);
  }
  return opts;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.usage || opts.urls.length === 0 && !opts.scanBrowsers) usage();

  if (opts.scanBrowsers) {
    const found = scanBrowsers();
    const cfg = loadConfig();
    cfg.browsers = found;
    if (!found.some(b => b.name === cfg.defaultBrowser)) {
      cfg.defaultBrowser = found.length ? found[0].name : 'firefox';
    }
    try {
      fs.mkdirSync(CONFIG_DIR, { recursive: true });
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
    } catch (e) { console.error('Failed to write config:', e.message); }
    console.log('Detected browsers:');
    if (found.length === 0) console.log('  (none)');
    for (const b of found) console.log(`  - ${b.name}: ${b.profile}`);
    console.log('Default browser:', cfg.defaultBrowser);
    console.log('Config written to', CONFIG_FILE);
    process.exit(0);
  }

  const urls = collectUrls(opts.urls);
  if (urls.length === 0) { console.error('No URLs found.'); process.exit(1); }

  const cfg = loadConfig();
  const { storageDir: outputDir, lang, nodeRuntime, cookieArg } = resolveSettings(opts, cfg);
  try { fs.mkdirSync(outputDir, { recursive: true }); } catch (e) { /* ignore */ }

  // expand playlists
  let allUrls = [];
  for (const u of urls) allUrls = allUrls.concat(expandPlaylist(u, nodeRuntime, cookieArg));

  const requestedIds = allUrls.map(videoIdFromUrl).filter(Boolean);
  const hasVtt = (id) => fs.readdirSync(outputDir).some(f =>
    f.startsWith('subs.' + id + '.') && f.endsWith('.vtt')
  );
  const allCached = requestedIds.length > 0 && requestedIds.every(hasVtt);

  const playlistFile = path.join(TMP, 'ytt.playlist.txt');
  fs.writeFileSync(playlistFile, allUrls.join('\n') + '\n');

  if (!allCached) {
    const ytdlpArgs = buildYtdlpArgs({
      outputDir, playlistFile, cookieArg, nodeRuntime, lang, verbose: opts.verbose,
    });

    const proc = spawnSync('yt-dlp', ytdlpArgs, { stdio: opts.verbose ? 'inherit' : 'pipe', encoding: 'utf8' });
    if (proc.status !== 0) {
      console.error('yt-dlp failed:', (proc.stderr || '').trim());
      process.exit(proc.status || 1);
    }
  }

  // normalize vtt filenames: strip the language segment (subs.<id>.<lang>.vtt -> subs.<id>.vtt)
  for (const f of fs.readdirSync(outputDir)) {
    const m = f.match(/^subs\.(.+)\.[^.]+\.vtt$/);
    if (m) {
      const target = 'subs.' + m[1] + '.vtt';
      if (f !== target && !fs.existsSync(path.join(outputDir, target))) {
        try { fs.renameSync(path.join(outputDir, f), path.join(outputDir, target)); } catch (e) { /* ignore */ }
      }
    }
  }

  // convert each vtt
  const vtts = fs.readdirSync(outputDir).filter(f => /^subs\..+\.vtt$/.test(f));
  if (vtts.length === 0) {
    console.error('No subtitles downloaded (video may have no captions).');
    process.exit(0);
  }
  for (const vttName of vtts) {
    const vttPath = path.join(outputDir, vttName);
    const id = vttName.replace(/^subs\./, '').replace(/\.vtt$/, '');
    const txtName = 'subs.' + id + '.txt';
    const txtPath = path.join(outputDir, txtName);
    const vtt = fs.readFileSync(vttPath, 'utf8');
    const transcript = vttToTranscript(vtt);
    fs.writeFileSync(txtPath, transcript);
    if (opts.dump && requestedIds.includes(id)) process.stdout.write(transcript);
  }
}

// The CLI runs only when this file is the entry point; requiring it (tests)
// must not kick off a download. Exported: the settings and caption-policy
// layers are where the rules worth pinning down live.
if (require.main === module) main();

module.exports = { normalizeConfig, resolveSettings, buildYtdlpArgs };
