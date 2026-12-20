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
A `wayfinder` unit: a child **Issue** of a `wayfinder:map` holding a _question_ whose resolution is a decision, not a slice of a build to execute. The **decision** qualifier is what keeps it distinct from an implementation ticket; `wayfinder` introduces the term, then uses "ticket".

**Triage role**:
A canonical state-machine label applied to an **Issue** during triage (e.g. `needs-triage`, `ready-for-afk`). Each role maps to a real label string in the **Issue tracker** via `docs/agents/triage-labels.md`.

**Release**:
The versioned artifact the maintainer publishes via Gitea MCP from a v-tagged commit: the tag's number agrees with the version in `package.json`, the plugin manifest is synced, and the releases page presents that version. Cutting a release is an act on the repo's own releases page; it is not a version bump in an ordinary commit, and it is not listing a skill on an external channel. When the maintainer says "release" and "push" together, in either order, the phrase is one instruction for the whole sequence: finish the local work, merge into `main`, cut the release, push `main` and the tag, publish via MCP `release_write`, and clean up this work's merged branches and worktrees.
_Avoid_: publication, shipping a version, publishing (a release is cut, not published to a surface)

**Release name**:
`v` plus the version, used as the name of a **Release** on Gitea (for example `v1.6.4`). A descriptive sentence is never used as the name.
_Avoid_: descriptive title, changelog title

**Release headline**:
The one-line title of a release, kept in the `title` front matter of a versioned changelog file (two to six words). It becomes the first plain paragraph of the **Release notes**; the generated index maps each version to its headline.
_Avoid_: release title used as the **Release name**

**Release notes**:
The body published for a **Release**: the **Release headline** as the first plain paragraph, followed by the New, Improvements, Fixes, and Misc groups.
_Avoid_: changelog body without the headline

**Publishing surface**:
An external channel where a skill can be installed or discovered without cloning the repo: a marketplace listing, a skills.sh entry, a blog page. Adding a skill to one is the act of publishing, and every such surface is deferred until the owner's GitHub decision lands; as of 1.5.0 the repo has no live publishing surface.
_Avoid_: release (a release is an artifact inside the repo, not a channel), distribution

**Transcript**:
The plain-text rendering of a YouTube video's **Caption track**, produced by yt-transcript. It is never a transcription of audio: the words come from captions that already existed.
_Avoid_: transcription, speech-to-text, dictation

**Transcription**:
The plain-text rendering of a YouTube video's audio via speech-to-text, produced by yt-transcript only when the `--transcribe` flag is explicitly provided. Distinct from **Transcript**, which is caption-derived.
_Avoid_: transcript (reserved for caption-derived output), auto-transcript

**Sample transcription**:
A video whose creator disabled captions, used to verify the audio transcription path end to end. The only route is `--transcribe` (Faster-Whisper-XXL local speech-to-text).
_Avoid_: none (standalone term; do not confuse with **Transcript**)

**Caption track**:
Timed text that already exists on YouTube for a video. yt-transcript takes the **Author captions** when the uploader supplied them, otherwise the **Auto-generated captions**, and never a machine-translated track.
_Avoid_: subtitles (implies translated), closed captions (unclear whether it means the track or the feature)

**Author captions**:
The caption track written by the person who uploaded the video. The most faithful text available, and the only track guaranteed to be the speaker's own words.
_Avoid_: manual subtitles, original transcript

**Auto-generated captions**:
The **Caption track** YouTube produced with speech recognition, used when no **Author captions** exist. Usable to quote, but machine-made enough to be attributed to YouTube rather than to the speaker.
_Avoid_: auto-transcript (collides with **Transcript**), CC (ambiguous between the track or the feature)

**Title**:
The full, unmodified title of a YouTube video as reported by YouTube. Carried verbatim in a transcript file's frontmatter and in `index.json`; never used directly in filenames (the **Slug** is).

**Slug**:
The filesystem- and terminal-friendly rendering of a video **Title**: lowercased, runs of non-alphanumeric characters collapsed to a single hyphen, trimmed, capped at 64 characters at a word boundary, falling back to `video` when nothing survives. Used in transcript filenames (`subs-<slug>-<id>...`). The full **Title** is kept verbatim in frontmatter and `index.json`.
_Avoid_: title (the title is the original; the slug is its sanitized form)

**Managed binary**:
The copy of yt-dlp that yt-transcript installs and keeps current for the user. Users who choose their own copy maintain it themselves.
_Avoid_: bundled binary, vendored yt-dlp

**Helper**:
The single Windows entry point at this repository's root that installs skills, wires a repository and keeps third-party skill links current.

**Destination**:
The one global skills directory this machine's **Helper** links skills into, chosen once at first launch and then owned by the user.
_Avoid_: global folder, target dir

**Sync target**:
A repository the **Helper** wires. It receives pointers and agent files, never a copy of a skill.
_Avoid_: managed repo, install target

**Machine file**:
The uncommitted batch fragment that holds this machine's **Destination**, repository roots and clone paths. It is written once on first launch and never rewritten.
_Avoid_: config, settings file

**Installer**:
The **Helper**'s menu action that lists every skill in this repository with an installed yes/no column and links or unlinks one by row number.
_Avoid_: linker, syncer

## Relationships

- An **Issue tracker** holds many **Issues**
- An **Issue** carries one **Triage role** at a time
- A **Decision ticket** is an **Issue** (a child of a `wayfinder:map`)
- A **Transcript** is rendered from exactly one **Caption track**
- A **Transcription** is rendered from audio via speech-to-text when `--transcribe` is used
- A video's **Caption track** is its **Author captions**, or failing that its **Auto-generated captions**
- A **Release** is cut from a v-tagged commit and presented on the releases page
- A **Publishing surface** is external to the repo; a **Release** is not

## Flagged ambiguities

- "backlog" was previously used to mean both the _tool_ hosting issues and the _body of work_ inside it. Resolved: the tool is the **Issue tracker**; "backlog" is no longer used as a domain term.
- "backlog backend" / "backlog manager". Resolved: collapsed into **Issue tracker**.
- "transcript" was used as if the yt-transcript skill transcribed audio. Resolved: yt-transcript renders an existing **Caption track** and performs no speech recognition by default. The `--transcribe` flag (ADR 0007) enables opt-in transcription, producing a **Transcription** distinct from a **Transcript**. See [docs/adr/0002-captions-only-never-transcribe-audio.md](docs/adr/0002-captions-only-never-transcribe-audio.md) (superseded) and [docs/adr/0007-yt-transcribe-transcribe-opt-in.md](docs/adr/0007-yt-transcribe-transcribe-opt-in.md).
- "publish" was used for three different acts: posting a document to the **Issue tracker**, cutting a **Release**, and adding a skill to a **Publishing surface**. Resolved: in this repo's vocabulary "publishing" names the third act only; a release is cut from a tag, and posting a document is a tracker act, not a domain term.
