# ADR 0002: Captions only; this tool never transcribes audio

**Status:** Superseded
**Date:** 2026-10-19
**Superseded by:** ADR 0007 (yt-transcript --transcribe opt-in flag)

## Context

`yt-transcript` is named after transcripts, and the obvious feature to add
would be speech-to-text for videos that have no captions.

## Decision

The tool does not transcribe anything: it downloads caption tracks that
already exist on YouTube and converts them to plain text. It prefers the
author's own captions, falls back to YouTube's auto-generated ones, and never
uses a machine-translated track. Do not add speech-to-text, and do not
describe the output as a transcription.

## Consequences

There is a hard failure mode the tool will never paper over: no captions means
no output. Callers must report that to the user rather than retrying with
transcription, and `SKILL.md` says so explicitly. Never fabricate a transcript
for a video that has no captions.

## Considered options

- **Bundling speech-to-text** (whisper and similar) as a fallback when no
  caption track exists. Rejected because it would add a heavy dependency and a
  model download to a tool whose whole value is being quick and dependable, and
  because generated text looks authoritative while being a guess.
- **Accepting machine-translated tracks.** Rejected because they are the
  speaker's words rendered into a language the speaker did not use, which
  quietly changes the meaning of anything quoted from them.

## Supersession note

This ADR is superseded by ADR 0007, which introduces an opt-in `--transcribe`
flag for audio transcription. The default behavior (caption tracks only) remains
unchanged. See ADR 0007 for the current decision.
