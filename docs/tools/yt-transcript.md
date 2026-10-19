## What it does

Fetches a YouTube video's transcript (spoken text) locally using a bundled Node.js wrapper (`ytt.js`) around `yt-dlp`. No API key, no credits, no network service beyond YouTube itself. The transcript is written to `~/.config/yt-transcript/history/` as both a raw VTT file and a plain-text file, and can be printed to stdout.

It does not transcribe audio. There is no speech recognition here: the tool downloads captions that already exist on YouTube and converts them to text. In order, it takes the author's own captions when the uploader supplied them, otherwise YouTube's auto-generated captions, and never a machine-translated track. A video with captions disabled has no transcript, and that is worth reporting rather than filling in.

Language defaults to whatever the video is in, which is the author's language. `--lang <code>` (or `defaultLang` in the config file) asks for a specific subtitle language instead.

## When to reach for it

Type `/yt-transcript`, or the agent reaches for it automatically when a task fits. Reach for this whenever a YouTube URL appears in any task - implementing, refactoring, fixing, debugging, explaining, or reproducing something shown in the video - even when you never ask for a transcript; the spoken content is often the spec or the missing context. Also reach for it when you want to summarize, quote, or analyze a YouTube video by what was said.

## Prerequisites

`node` and `yt-dlp` (on PATH) must be installed. Browser cookies come from a Firefox profile (auto-detected on Windows/macOS/Linux; override with `--profile`). If cookies/auth fail, no captions are fetched. `busybox` is not a dependency of this tool; the repo's `scripts/link-skills.sh` uses it, but only when linking skills on Windows.

## How it runs

```bash
node ytt.js --dump "https://www.youtube.com/watch?v=VIDEO_ID"
```

- `--dump` also prints the transcript to stdout.
- `--output-dir <dir>` (alias `--out`/`--storage`) overrides where subs/transcripts are stored (default: `~/.config/yt-transcript/history`).
- `--browser <name>` selects the cookie source (default `firefox`); `--profile <path>` overrides the profile path.
- `--lang <code>` forces a subtitle language (e.g. `fr`, `de`); the default is whatever the video offers.
- `--node <path>` points at a node binary for yt-dlp's JS runtime (defaults to the running node).

## Settings precedence

Every setting resolves by the same order, highest tier first: command line, then `~/.config/yt-transcript/config.json`, then the built-in default. There are no environment variables. The config file is created with the defaults on the first run and is meant to be read and edited by hand; keys the tool does not own are preserved when it rewrites the file. See `skills/tools/yt-transcript/SKILL.md` for the config keys.

Re-running for the same video reuses cached subs (no re-download). Playlists are expanded to their videos.

## Common questions

**The video has no captions.** Some videos have captions disabled or unavailable; no `.txt` is produced. This tool does not fall back to transcribing audio. Report that to the user instead of fabricating text.

**It fails with an auth/cookie error.** yt-dlp needs browser cookies; check that a supported browser is installed with a profile and that you are logged in where required. Override the profile with `--profile`.

**The transcript is in the wrong language.** The default is whatever the video offers (author captions or auto-generated). Re-run with `--lang <code>` to ask for a specific subtitle language.

**Where do the files go?** Default `~/.config/yt-transcript/history/subs.<video_id>.<lang>.vtt` and `.txt`. Override with `--output-dir`, or persist it as `storageDir` in `~/.config/yt-transcript/config.json`.

## It's working if

- A VTT and a plain-text transcript are written for the video.
- With `--dump`, the transcript is printed to stdout.
- Re-running the same URL does not re-invoke yt-dlp (cached).