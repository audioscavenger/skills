# ADR 0007: yt-transcript --transcribe opt-in flag supersedes ADR 0002

**Status:** Accepted
**Date:** 2026-11-26
**Supersedes:** ADR 0002 (Captions only; this tool never transcribes audio)

## Context

ADR 0002 established that `yt-transcript` would never transcribe audio - it only downloads
existing caption tracks from YouTube and converts them to plain text. This was a deliberate
constraint to keep the tool fast, dependency-free, and honest about its output provenance.

Since then, users have requested an opt-in transcription capability for videos that lack
captions entirely. The tool's name (`yt-transcript`) and the common expectation that
"transcript" implies speech-to-text create recurring confusion.

## Decision

Add a `--transcribe` flag to `yt-transcript` that enables audio transcription as an
explicit opt-in. The default behavior remains unchanged: download caption tracks only,
fail when no captions exist.

When `--transcribe` is provided:

- If caption tracks exist, prefer them (same as default behavior)
- If no caption tracks exist, fall back to speech-to-text transcription
- Output is clearly labeled in frontmatter as `source: transcription` vs `source: captions`
- The term "transcript" in output filenames and CLI help continues to mean
  caption-derived output; transcription output uses distinct labeling

## Consequences

- Default behavior unchanged - existing scripts and workflows see no difference
- Opt-in transcription available for videos without captions
- Output provenance is explicit in frontmatter (`source` field)
- No heavy dependency added to default path; transcription dependencies loaded only
  when `--transcribe` is used
- GLOSSARY.md updated: "Transcript" remains caption-derived; "Transcription" added
  as a valid term for the `--transcribe` path

## Considered options

### Option 1: Auto-fallback transcription (no flag)

When no captions exist, automatically transcribe audio without user action.
**Rejected** because:

- Violates principle of least surprise: a tool named for transcripts would
  silently produce speech-to-text output
- No provenance signal in default output - callers cannot distinguish caption
  vs transcription without parsing frontmatter
- Adds transcription dependencies to every invocation

### Option 2: Opt-in `--transcribe` flag (chosen)

Transcription only when explicitly requested via `--transcribe`.
**Chosen** because:

- Preserves default behavior exactly - zero surprise for existing users
- Explicit opt-in makes provenance intentional and visible
- Transcription dependencies lazy-loaded only when flag present
- Frontmatter `source` field makes output type programmatically inspectable

## References

- ADR 0002: Captions only; this tool never transcribes audio (superseded)
- GLOSSARY.md: Transcript, Transcription, Caption track entries
