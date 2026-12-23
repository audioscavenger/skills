# yt-transcript caption adoption (2026-12-13)

## Context

On 2026-12-13, `ytt.js` reported "No subtitles downloaded (video may have no captions)." for a YouTube video that had 65 minutes of auto-generated captions. The run had in fact downloaded 618 KB of them.

Two causes, both real:

- The installed `yt-dlp` was 2026.08.19, more than 90 days old. It failed the YouTube JS challenge (`[jsc:node] Error solving n challenge ... a.addOnDisposeCallback is not a function`), fell back to a degraded client, and wrote the captions as `subs.en.vtt` with the video id missing from the filename, straight into the shared history dir. Updating to 2026.12.12 made the same `-o subs.%(id)s` template write `subs.MN9dGgmLyso.en.vtt`, so the id loss was the extractor, not the template.
- `idFromFileName` matched `^subs\.([^.]+)\.vtt$` and returned `en` as the video id. `selectVttFiles` then filtered the fresh file out against the requested id and the run printed the no-captions message, which is why a successful download looked like a video without captions. A lang-only name in the shared history dir would also have let two videos collide on one file.

## Decision (2026-12-13, commit `527f41f`)

- Video ids must be exactly 11 characters in every stored-filename pattern, so a language code can never be read as an id.
- yt-dlp writes into a per-run directory under `TMP`, named with pid and timestamp and cleared before use. Files are adopted into the history dir as `subs-<id>.vtt` and the existing rename and conversion code handles the rest.
- Adoption falls back to `copyFileSync` plus `unlinkSync` when `renameSync` throws, because `TMP` and the history dir sit on different volumes; rename across volumes raises `EXDEV` and the swallowed error would have deleted the captions with the run directory.
- A lang-only name is attributed only when exactly one video was requested. Several videos exit non-zero and name the files rather than guessing.
- Failure reporting prints the yt-dlp stderr tail. The no-captions message is reserved for a clean run that produced no file; downloaded-but-unattributed exits 1. The managed yt-dlp binary (downloaded and self-updated in the config dir, no PATH fallback) is recorded in [ADR 0008](../adr/0008-yt-transcript-managed-ytdlp-binary.md).
- `--ytdlp-bin` and the `ytdlpBin` config key route every yt-dlp spawn, and a `.js` value runs through the current Node runtime. This is what makes the caption path testable: the suite had emptied `PATH` so yt-dlp never ran, which is why the regression shipped.

## Verification (2026-12-13, commit `527f41f`)

- `test/skill-yt-transcript-captions.test.js` adds five cases over a stub yt-dlp: lang-only adoption, id-carrying adoption, two videos with lang-only names failing loudly, a clean empty run, and a stale yt-dlp reported as out of date.
- `node --test test/`: 99 of 101 pass. The two failures are pre-existing on `main` and unrelated: `skills/msdos-craft` is missing from `plugin.json` and its `SKILL.md` frontmatter does not parse as YAML.
- Prettier and the anti-slop warnings are clean for the touched files. `format:check` still fails on `AGENTS.md`, also pre-existing on `main` (verified against `HEAD`).
- Real runs after the change: the Poteto interview (`MN9dGgmLyso`) produced `subs-live-poteto-creator-of-pstack-on-shipping-1-000-s-of-pr-s-a-MN9dGgmLyso.md` plus an index entry, and the French short (`JvaLkI9VbVc`) ran through the cross-volume adoption path twice, including `--force`.

## Open

- The cross-volume `copyFileSync` fallback has no automated test: the suite points `TMP` at the sandbox home, so rename never crosses a volume there. It is covered only by the real runs above.
