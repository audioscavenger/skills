# Improve yt-transcript and publish it as a tool

Status: done. Repo: E:\Gitea\skills, remote origin = gitea.derewonko.com/audioscavenger/skills. yt-transcript promoted to tools/; plugin now ships one skill.

## Context

yt-transcript is the sole skill in the repo and stays in in-progress/ (beta, public on purpose, feedback wanted). It is not promoted, so the plugin ships zero skills. Promoting it requires improving it first and deciding where it lands (tools/ or engineering/). The skill currently wraps a local `ytt.cmd` (yt-dlp based) that reads browser cookies from a Firefox profile.

## Goal

Improve yt-transcript and publish it as a promoted tool, so the plugin ships at least one skill. Prefer a Node-based implementation over the shell wrapper where feasible.

## Tasks

- [x] Review yt-transcript SKILL.md for robustness (triggering, description accuracy, invocation rules). (description updated to trigger on any YouTube URL; Testing section added)
- [x] Review the ytt.cmd tool for robustness (trimmed to transcript-only; removed --lang so it uses the video's own language (original or auto CC); smoke-tested on jNQXAC9IVRw).
- [x] Make output storage dir parametrable (--output-dir/--out/--storage, or storageDir in ~/.config/yt-transcript/config.json) defaulting to ~/.config/yt-transcript/history; reuse cached subs for repeated video.
- [x] Detect user profile path for Chrome/Chromium/Edge on Windows (via `Local State` JSON, fallback `Default`). macOS/Linux paths added.
- [x] Verify yt-dlp compatibility with profile path for Chromium and Edge (`--cookies-from-browser chromium:<path>`, `edge:<path>`); both work.
- [x] Update ytt.js with Chrome/Chromium/Edge detection + mechanic (browser selection via config `browser` or `--browser`). Added `--scan-browsers`/`--auto-discover`/`--list-browsers` to rebuild config.json.
- [x] Convert ytt.cmd (Windows batch) to a Node.js script (ytt.js), preserving CLI and behavior, so the skill works cross-platform. Removed ytt.cmd after verification (smoke-tested on jNQXAC9IVRw).
- [x] Add/maintain comments in ytt.js (explain each function's purpose and the yt-dlp invocation) per writing-for-agents maintainability guidance. (one-line purpose comment above each function)
- [x] Add `--lang` parameter + `defaultLang` entry in config.json (null by default, 2-char string optional). Adds optional `--sub-langs "${defaultLang}"` to ytdlpArgs when defaultLang is not null. Updated usage, SKILL.md.

## Implementation plan (from grilling)

Decided answers (Q1-Q4):
- Q1 CLI contract: keep --dump, --browser, --profile, --lang, --node, -V/--verbose, --help; drop --subs (always transcript). Output VTT/TXT to ~/.config/yt-transcript/history (parametrable via --output-dir/--out/--storage or the config file's storageDir). `--lang` overrides config `defaultLang` (null = video language).
- Q2 Browser profile: auto-detect Firefox profile on Windows/macOS/Linux; --profile overrides.
- Q3 Node/yt-dlp: process.execPath for Node; yt-dlp from PATH via spawn; drop ffmpeg detection (subs don't need it).
- Q4 Fallback: replace batch entirely with JS; remove ytt.cmd once JS verified; update SKILL.md to invoke the JS script.
- [x] Decide target bucket: tools/ (tool-like, not flow-specific). tools/ already has a README describing it.
- [x] Move/promote from in-progress/ to tools/ and update bucket READMEs (tools/README.md, in-progress/README.md).
- [x] Add entry to top-level README.md (Tools section, Model-invoked).
- [x] Add entry to .claude-plugin/plugin.json skills array (./skills/tools/yt-transcript).
- [x] Create docs page under docs/tools/yt-transcript.md (4 sections).
- [x] Update ask-matt router: not needed (global router does not reference yt-transcript).
- [x] Bump version (package.json + plugin.json -> 1.4.0) and push.

## Implementation phases (yt-dlp / Node)

Finding (web search 2026-10): yt-dlp is NOT available as a pure Node module. It is a Python executable. npm only offers wrappers that download/manage the binary: `ytdlp-nodejs` (TypeScript, auto-downloads yt-dlp) and `@distube/yt-dlp` (downloads binary, env-controlled). `yt-dlp-wrap` is deprecated. So a Node rewrite still depends on the yt-dlp binary, but a wrapper can manage fetching/updating it.

1. [x] Checked: yt-dlp is not a pure npm module; only binary-managing wrappers exist (ytdlp-nodejs, @distube/yt-dlp). Decision: convert to a Node.js wrapper (ytt.js / ytt.mjs). Rationale: the tool already requires Node.js (yt-dlp needs a JS runtime for YouTube), so Node adds no new dependency; a JS script is simpler and cross-platform (Windows/macOS/Linux) vs the batch file, which only runs on Windows. Keep yt-dlp as an external binary on PATH (no npm wrapper needed).
2. If adopting a wrapper: add it to package.json (prod dep) and document install; decide whether to keep shipping ytt.cmd as fallback.
3. Plan a phase to extract the necessary logic from ytt.cmd and translate it to JavaScript (Node), keeping the same idea: pull cookies from the user's browser, auto-detect node (runtime) and ffmpeg, download VTT + plain-text transcript, print transcript to stdout. Use the chosen wrapper to invoke yt-dlp.
4. [x] Config file is JSON (config.json) under ~/.config/yt-transcript/, with keys defaultBrowser, browsers, storageDir, defaultLang. Most skills in the ecosystem take settings from environment variables; JSON was chosen (native Node parser, no dependency, matches the user's preference), and it is the only settings source (ADR-0001). Browser switching via the `browsers` array and `defaultBrowser`.

## Claude validation (optional / non-breaking)

- Claude Code CLI is not installed on this machine and will not be in the near future. Do not require `claude plugin validate`. Any Claude-specific step (plugin manifest validation, marketplace listing) must be optional and must not block promoting or using the skill. Keep manifests valid by construction (hand-check JSON) instead of relying on the CLI.

## Notes

- Reconsider promoting only when ready (carried from cleanup plan).
- Plugin ships zero skills while yt-transcript stays in in-progress.
- Depends on: publishing endpoint decision (0002) only if docs pages are to be published.