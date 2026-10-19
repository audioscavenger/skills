# Captions only; this tool never transcribes audio

## Decision

Despite the name, `yt-transcript` does not transcribe anything: it downloads caption tracks that already exist on YouTube and converts them to plain text. It prefers the author's own captions, falls back to YouTube's auto-generated ones, and never uses a machine-translated track. Do not add speech-to-text, and do not describe the output as a transcription.

## Why

The alternative was a real speech-to-text model so that a video with no captions could still yield text; that was rejected because it would add a heavy dependency and a model download to a tool whose whole value is being quick and dependable, and because generated text looks authoritative while being a guess. A video whose creator disabled captions has no transcript, and saying so is the honest answer.

## Considered options

- **Bundling speech-to-text** (whisper and similar) as a fallback when no caption track exists. Rejected on dependency weight and on the fact that a fabricated transcript is worse than an admitted gap.
- **Accepting machine-translated tracks.** Rejected because they are the speaker's words rendered into a language the speaker did not use, which quietly changes the meaning of anything quoted from them.

## Consequences for an agent

There is a hard failure mode the tool will never paper over: no captions means no output. Callers must report that to the user rather than retrying with transcription, and `SKILL.md` says so explicitly. Never fabricate a transcript for a video that has no captions.
