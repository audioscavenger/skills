# Eric Derewonko Skills

A collection of agent skills (slash commands and behaviors) loaded by Claude Code. Skills are organized into buckets.

## Language

**Issue tracker**:
The tool that hosts a repo's issues: GitHub Issues, Linear, a local `.scratch/` markdown convention, or similar. Skills like `to-tickets`, `to-spec`, and `triage` read from and write to it.
_Avoid_: backlog manager, backlog backend, issue host

**Issue**:
A single tracked unit of work inside an **Issue tracker**: a bug, task, spec, or slice produced by `to-tickets`.
_Avoid_: ticket (use only when quoting external systems that call them tickets, or for a **Decision ticket**, see below)

**Decision ticket**:
A `wayfinder` unit: a child **Issue** of a `wayfinder:map` holding a *question* whose resolution is a decision, not a slice of a build to execute. The **decision** qualifier is what keeps it distinct from an implementation ticket; `wayfinder` introduces the term, then uses "ticket".

**Triage role**:
A canonical state-machine label applied to an **Issue** during triage (e.g. `needs-triage`, `ready-for-afk`). Each role maps to a real label string in the **Issue tracker** via `.agents/triage-labels.md`.

**Transcript**:
The plain-text rendering of a YouTube video's **Caption track**, produced by yt-transcript. It is never a transcription of audio: the words come from captions that already existed.
_Avoid_: transcription, speech-to-text, dictation

**Caption track**:
Timed text that already exists on YouTube for a video. yt-transcript takes the **Author captions** when the uploader supplied them, otherwise the **Auto-generated captions**, and never a machine-translated track.
_Avoid_: subtitles (implies translated), closed captions (unclear whether it means the track or the feature)

**Author captions**:
The caption track written by the person who uploaded the video. The most faithful text available, and the only track guaranteed to be the speaker's own words.
_Avoid_: manual subtitles, original transcript

**Auto-generated captions**:
The **Caption track** YouTube produced with speech recognition, used when no **Author captions** exist. Usable to quote, but machine-made enough to be attributed to YouTube rather than to the speaker.
_Avoid_: auto-transcript (collides with **Transcript**), CC (ambiguous between the track and the feature)

## Relationships

- An **Issue tracker** holds many **Issues**
- An **Issue** carries one **Triage role** at a time
- A **Decision ticket** is an **Issue** (a child of a `wayfinder:map`)
- A **Transcript** is rendered from exactly one **Caption track**
- A video's **Caption track** is its **Author captions**, or failing that its **Auto-generated captions**

## Flagged ambiguities

- "backlog" was previously used to mean both the *tool* hosting issues and the *body of work* inside it. Resolved: the tool is the **Issue tracker**; "backlog" is no longer used as a domain term.
- "backlog backend" / "backlog manager". Resolved: collapsed into **Issue tracker**.
- "transcript" was used as if the yt-transcript skill transcribed audio. Resolved: yt-transcript renders an existing **Caption track** and performs no speech recognition. See [.agents/tasks/adr/0007-captions-only-never-transcribe-audio.md](.agents/tasks/adr/0007-captions-only-never-transcribe-audio.md).
