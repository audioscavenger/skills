## What it does

Fetches a YouTube video's transcript (spoken text) locally using a bundled Node.js wrapper (`ytt.js`) around `yt-dlp`. No API key, no credits, no network service beyond YouTube itself. The transcript is written to `~/.config/yt-transcript/history/` as both a raw VTT file and a plain-text file, and can be printed to stdout.

The defining constraint: language comes from the video. If an original (manual) transcript exists it is used; otherwise the auto-generated (CC) captions are used. There is no `--lang` option; the video decides.

## When to reach for it

Type `/yt-transcript`, or the agent reaches for it automatically when a task fits. Reach for this whenever a YouTube URL appears in any task - implementing, refactoring, fixing, debugging, explaining, or reproducing something shown in the video - even when you never ask for a transcript; the spoken content is often the spec or the missing context. Also reach for it when you want to summarize, quote, or analyze a YouTube video by what was said.

## Prerequisites

Repo-specific tooling: `node`, `yt-dlp` (on PATH), and `busybox` must be installed. Browser cookies come from a Firefox profile (auto-detected on Windows/macOS/Linux; override with `--profile`). If cookies/auth fail, no captions are fetched.

## How it runs

```bash
node ytt.js --dump "https://www.youtube.com/watch?v=VIDEO_ID"
```

- `--dump` also prints the transcript to stdout.
- `--output-dir <dir>` (alias `--out`/`--storage`) overrides where subs/transcripts are stored (default: `~/.config/yt-transcript/history`).
- `--browser <name>` selects the cookie source (default `firefox`); `--profile <path>` overrides the profile path.
- `--node <path>` points at a node binary for yt-dlp's JS runtime (defaults to the running node).

Re-running for the same video reuses cached subs (no re-download). Playlists are expanded to their videos.

## Common questions

**The video has no captions.** Some videos have captions disabled or unavailable; no `.txt` is produced. Report that to the user instead of fabricating text.

**It fails with an auth/cookie error.** yt-dlp needs browser cookies; check that Firefox is installed with a profile and that you are logged in where required. Override the profile with `--profile`.

**The transcript is in the wrong language.** There is no language option; the transcript is whatever the video offers (original or auto CC). If a manual transcript exists in another language, yt-dlp prefers it based on availability.

**Where do the files go?** Default `~/.config/yt-transcript/history/subs.<video_id>.<lang>.vtt` and `.txt`. Override with `--output-dir` or `YTT_STORAGE_DIR`.

## It's working if

- A VTT and a plain-text transcript are written for the video.
- With `--dump`, the transcript is printed to stdout.
- Re-running the same URL does not re-invoke yt-dlp (cached).