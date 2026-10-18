#!/usr/bin/env node
/*
 * ytt.js - fetch a YouTube video's transcript (VTT + plain text).
 *
 * Cross-platform (Windows / macOS / Linux). Requires: node, yt-dlp on PATH, busybox.
 * Subs are stored in ~/.config/yt-transcript/history by default (override with
 * --output-dir or YTT_STORAGE_DIR). Re-running for the same video reuses cached subs.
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
const LEGACY_ENV = path.join(CONFIG_DIR, '.env');
const DEFAULT_STORAGE = path.join(CONFIG_DIR, 'history');

// ---------------------------------------------------------------------------
// Config (JSON, with legacy .env migration)
// ---------------------------------------------------------------------------
function normalizeConfig(cfg) {
  const norm = { defaultBrowser: 'firefox', browsers: [], storageDir: null, defaultLang: null };
  if (cfg.browser || cfg.defaultBrowser) norm.defaultBrowser = cfg.browser || cfg.defaultBrowser;
  if (cfg.profile) {
    const b = norm.defaultBrowser;
    if (!norm.browsers.some(x => x.name === b)) norm.browsers.push({ name: b, profile: cfg.profile });
  }
  if (cfg.storageDir || cfg.YTT_STORAGE_DIR || cfg.YTT_OUTPUT_DIR) {
    norm.storageDir = cfg.storageDir || cfg.YTT_STORAGE_DIR || cfg.YTT_OUTPUT_DIR;
  }
  if (Array.isArray(cfg.browsers)) norm.browsers = cfg.browsers;
  if (cfg.defaultBrowser) norm.defaultBrowser = cfg.defaultBrowser;
  if (cfg.defaultLang !== undefined) norm.defaultLang = cfg.defaultLang;
  if (cfg.lang !== undefined) norm.defaultLang = cfg.lang;
  if (cfg.storageDir !== undefined) norm.storageDir = cfg.storageDir;
  if (!norm.browsers.some(b => b.name === norm.defaultBrowser)) {
    norm.browsers.push({ name: norm.defaultBrowser, profile: detectBrowserProfile(norm.defaultBrowser) });
  }
  if (norm.browsers.length === 0) {
    norm.browsers.push({ name: 'firefox', profile: detectBrowserProfile('firefox') });
    norm.defaultBrowser = 'firefox';
  }
  return norm;
}

function loadConfig() {
  let cfg = {};
  if (fs.existsSync(CONFIG_FILE)) {
    try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch (e) { cfg = {}; }
  } else if (fs.existsSync(LEGACY_ENV)) {
    for (const line of fs.readFileSync(LEGACY_ENV, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) cfg[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  const norm = normalizeConfig(cfg);
  try {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(norm, null, 2) + '\n', 'utf8');
  } catch (e) { /* ignore */ }
  return norm;
}

// ---------------------------------------------------------------------------
// Browser profile detection
// ---------------------------------------------------------------------------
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
  const defaultStorage = path.join(os.homedir(), '.config', 'yt-transcript', 'history');
  const outputDir = opts.outputDir
    || process.env.YTT_STORAGE_DIR || process.env.YTT_OUTPUT_DIR
    || cfg.storageDir
    || defaultStorage;
  try { fs.mkdirSync(outputDir, { recursive: true }); } catch (e) {}

  const browser = opts.browser || cfg.defaultBrowser || 'firefox';
  let profile = opts.profile;
  if (!profile) {
    const entry = (cfg.browsers || []).find(b => b.name === browser);
    if (entry && entry.profile) profile = entry.profile;
  }

  // language: CLI --lang overrides config defaultLang; null means "video's own language"
  const lang = opts.lang || cfg.defaultLang || null;

  const nodeRuntime = 'node:' + (opts.nodePath || process.execPath);
  const prof = profile || detectBrowserProfile(browser);
  const cookieArg = prof ? `${browser}:${prof}` : browser;

  // expand playlists
  let allUrls = [];
  for (const u of urls) allUrls = allUrls.concat(expandPlaylist(u, nodeRuntime, cookieArg));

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

  const requestedIds = allUrls.map(videoIdFromUrl).filter(Boolean);
  const hasVtt = (id) => fs.readdirSync(outputDir).some(f =>
    f.startsWith('subs.' + id + '.') && f.endsWith('.vtt')
  );
  const allCached = requestedIds.length > 0 && requestedIds.every(hasVtt);

  const playlistFile = path.join(TMP, 'ytt.playlist.txt');
  fs.writeFileSync(playlistFile, allUrls.join('\n') + '\n');

  if (!allCached) {
    const ytdlpArgs = [
      opts.verbose ? '' : '--quiet',
      '--no-write-comments', '--ignore-no-formats-error', '--no-playlist', '--no-write-thumbnail',
      '--skip-download', '--write-subs', '--write-auto-subs',
      '--extractor-args', 'youtube:skip=translated_subs',
      '-o', path.join(outputDir, 'subs.%(id)s'),
      '--js-runtimes', nodeRuntime,
      '--cookies-from-browser', cookieArg,
      '--batch-file', playlistFile,
    ].filter(Boolean);
    if (lang) ytdlpArgs.splice(ytdlpArgs.indexOf('--batch-file'), 0, '--sub-langs', lang);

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
        try { fs.renameSync(path.join(outputDir, f), path.join(outputDir, target)); } catch (e) {}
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

main();