# ADR 0008: yt-transcript manages its own yt-dlp binary

**Status:** Accepted
**Date:** 2026-12-19

## Context

`yt-transcript` depended on a yt-dlp copy found on `PATH`. When that copy aged,
YouTube extractor changes broke fetches mid-task, and the caller had to find
and update the binary by hand. The same skill therefore behaved differently
on every machine.

## Decision

`yt-transcript` keeps a **Managed binary** in `~/.config/yt-transcript/`,
beside `config.json`, independent of `storageDir` and any output directory.
It is not kept in a skill `bin/` directory and is never tracked by git. On
each real run the tool downloads the binary if it is missing, replaces a
copy that fails its version probe, and then runs the binary's own
self-update (`-U`) before the first fetch. Update failures never block a
run: the on-disk binary is used as-is. An explicitly configured binary
(`--ytdlp-bin` or `ytdlpBin` in config.json) wins and skips all managed
handling. There is no fallback to a `PATH` copy.

## Consequences

- A fresh machine works on first call, and every machine uses the same
  managed copy.
- A corrupt or truncated download is detected by the version probe and
  replaced rather than surfacing as a confusing fetch error.
- Help, bad arguments, and explicit-override runs skip managed downloads
  and update checks.
- A failed update check during a network outage still fetches with the
  existing binary; only a missing binary with a failed download is a hard
  failure.
- Deleting the config directory deletes the managed binary with it; the
  next run downloads it again.

## Considered options

- **Leave yt-dlp on `PATH`.** The previous behaviour. Rejected because
  extractor breakage is discovered mid-task and the fix falls to the
  caller.
- **Bundle yt-dlp in the skill tree.** Rejected: self-updates belong with personal
  runtime state. Keeping them in the source tree would require a git ignore rule.
- **Only download when missing, without updating.** Rejected: a current
  binary is the whole point; the same YouTube-side breakage would return.

## References

- GLOSSARY.md: Managed binary
- ADR 0001: Settings live in config.json only; there are no environment variables
