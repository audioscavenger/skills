---
title: Transcripts that fetch themselves
---

## App

### New

- **yt-transcript:** the skill now downloads and keeps its own yt-dlp copy current on every run, so transcript fetches work on a fresh machine with nothing installed on PATH.
- **yt-transcript:** transcription of videos without captions follows a resumable ladder written in the README: an existing transcript is returned as-is, then a half-finished transcription resumes instead of starting over.
- **yt-transcript:** transcription output is sentence-formatted text inside the delivered transcript, with the downloaded audio removed after delivery by default.

### Fixes

- **yt-transcript:** an outdated yt-dlp no longer surfaces as a mysterious fetch failure, because the update check runs before the fetch and a failed check falls back to the copy on disk.
- **yt-transcript:** a transcription that fails mid-run keeps its audio file, so fixing the cause lets the next run resume instead of downloading again.

### Misc

- Testing: a gated live transcription test proves the captions-disabled path on the maintainer machine, and skips itself when the script is unchanged.
- Docs: sample test videos and the phrase "sample transcription" are documented in one place.
