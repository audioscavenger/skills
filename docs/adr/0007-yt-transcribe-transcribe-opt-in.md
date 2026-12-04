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

When `--transcribe` is provided, it takes over the run completely: the tool transcribes
audio via speech-to-text and never downloads caption tracks. The two modes are mutually
exclusive - captions and transcription never mix, and there is no fallback from one to
the other.

## Consequences

- Default behavior unchanged - existing scripts and workflows see no difference
- Opt-in transcription works for any video, with or without captions, and produces
  speech-to-text output directly from audio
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
- Output provenance becomes ambiguous in the default path
- Adds transcription dependencies to every invocation

### Option 2: Opt-in `--transcribe` flag (chosen)

Transcription only when explicitly requested via `--transcribe`, as a complete
takeover of the run.
**Chosen** because:

- Preserves default behavior exactly - zero surprise for existing users
- Explicit opt-in makes provenance intentional and visible
- Transcription dependencies lazy-loaded only when flag present
- Mutually exclusive modes keep output provenance unambiguous by construction

## References

- ADR 0002: Captions only; this tool never transcribes audio (superseded)
- GLOSSARY.md: Transcript, Transcription, Caption track entries
