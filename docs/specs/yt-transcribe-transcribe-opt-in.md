## Problem Statement

The yt-transcript skill can only render **caption tracks** that already exist on YouTube. When a creator has disabled captions, ytt.js prints "No subtitles downloaded" and stops: there is no supported way to obtain the spoken text of the video locally. Users who want the audio converted to text must assemble their own speech-to-text pipeline, which the current domain boundary (ADR 0002, "captions only; never transcribe audio") forbids and which the issue tracker currently records as unsolved.

## Solution

Add an opt-in `--transcribe` flag to ytt.js that, when passed, fully replaces the caption-capture path for that run. The tool extracts the video's audio (yt-dlp) and transcribes it with **Faster-Whisper-XXL** (Purfview/whisper-standalone-win), a standalone Windows executable that bundles ffmpeg and all Python dependencies. The model (default: "small", ~483 MB CTranslate2, multilingual, 99+ languages) is auto-downloaded on first call into `%USERPROFILE%/.config/yt-transcript/models/`. Results are written as Markdown + `index.json` (with VTT when timestamps are available). Captions remain the default; there is no automatic fallback. Ollama is not involved anywhere.

Faster-Whisper-XXL was chosen because:

- No 30-second cutoff (handles long audio natively via Whisper's sliding window / chunked algorithms)
- Standalone binary (no Python installation required; all dependencies embedded)
- ffmpeg bundled (no external ffmpeg dependency)
- VAD built-in (voice activity detection, default: silero_v4_fw)
- GPU auto-detection (CUDA if available, else CPU)
- VTT output supported (`--output_format vtt`)
- Multilingual (99+ languages)
- Sentence splitting (`--sentence`)
- Auto-downloads CTranslate2 models

## User Stories

1. As a yt-transcript user, I want to force local transcription of a video's audio, so that I can read its spoken text even when captions are disabled.
2. As a yt-transcript user, I want the default behavior to stay caption-only, so that my current workflows are untouched.
3. As a yt-transcript user, I want `--transcribe` to take over the run completely (no caption fetch), so the tool never does both.
4. As a yt-transcript user, when captions are missing and I did not pass `--transcribe`, I want to be told there are none and shown the exact flag to activate it, so I can decide without guessing.
5. As a yt-transcript user, I want `--transcribe` to work even when captions exist, so I can choose Faster-Whisper over YouTube's auto-generated captions when I prefer local recognition.
6. As a yt-transcript user, I want the model auto-downloaded on the first `--transcribe` call, so I do not have to set anything up by hand.
7. As a yt-transcript user, I want models stored under `%USERPROFILE%/.config/yt-transcript/models/`, so they are centralized with the existing config.
8. As a yt-transcript user, I want the audio file stored in the storage/history folder alongside the transcript artifacts (MD, text, VTT), cleaned up after transcription unless keepMediaFiles is true, so all artifacts for a video live in one place.
9. As a yt-transcript user, I want the tool to use my GPU when available and fall back to CPU automatically, so the least-friction path is the fast one.
10. As a yt-transcript user, I want an `index.json` entry and a Markdown transcript with the existing frontmatter scheme for every transcribed video, so downstream readers keep working unchanged.
11. As a yt-transcript user, I want VTT output when timestamps are available, so timestamped subtitles remain possible for transcribed videos.
12. As a Windows user, audio files are stored in the storage/history folder (no system TMP dependency for audio).
13. As a maintainer, I want Faster-Whisper-XXL to be a documented PATH requirement (like ffmpeg, yt-dlp), with portable bundling deferred.
14. As a maintainer, I want zero Ollama involvement, since Faster-Whisper-XXL does not depend on Ollama.
15. As a maintainer, I want no automatic Faster-Whisper fallback on caption failure, so the default path stays deterministic and cheap.
16. As a maintainer, I want ADR 0002 explicitly superseded by a new ADR, so the captions-only boundary is consciously reversed rather than silently eroded.
17. As a maintainer, I want the glossary to distinguish the two senses of text output: caption-derived **Transcript** vs audio-derived transcription, keeping "transcribe" as the action performed by the ASR.
18. As a CI agent, I want the transcribe path to be deterministically testable with stubs (binary invocation mocked), so no network or model binary is required for tests.
19. As a contributor, I want to reuse the existing module seam (`resolveSettings` and export surface) plus the sandboxed CLI test pattern, so I do not introduce a new testing framework.
20. As a user, I want any untrusted content from ASR output to be treated as data, not instructions, exactly as the caption path treats YouTube text.
21. As a user, I accept that the default model ("small") is multilingual (99+ languages); English-only "small.en" is available for slightly better English accuracy.

## Implementation Decisions

- The flag is `--transcribe` (not `--whisper`); it is an opt-in switch on ytt.js.
- `--transcribe` takes over the run: caption capture is skipped entirely for the videos in this invocation (either captions or ASR, never both).
- Default path unchanged: missing captions produce "No subtitles downloaded" and a proposal of `--transcribe`, per the user's explicit decision to forbid automatic fallback.
- Engine: Faster-Whisper-XXL (Purfview/whisper-standalone-win, r245.4), a standalone Windows executable. Required on PATH (like ffmpeg, yt-dlp). Portable bundling (auto-download of the 1.33 GB 7z archive) deferred.
- Binary location: resolved in this order: (1) `transcriber.whisperBin` in `~/.config/yt-transcript/config.json` (if set and the file exists), (2) searched on PATH, (3) `skill/bin/faster-whisper-xxl.exe`. If not found in any location, print an error with download instructions (URL: https://github.com/Purfview/whisper-standalone-win/releases). Only download/store the binary relative to the skill folder (`skill/bin/`) when the config does not already reference a valid Faster-Whisper-XXL path. Auto-download of the binary is out of scope (user installs manually).
- Model: default "large-v3-turbo" (multilingual, 99+ languages). Auto-downloaded by the binary into its own model cache. Override with `--model` (e.g., "small", "small.en", "medium", "large-v3"). The known-models list is sourced from `<example>/Faster-Whisper-XXL/settings.json` under `models_registry` (16 models: tiny, tiny.en, base, base.en, small, small.en, medium, medium.en, large-v1, large-v2, large-v3, large-v3-turbo, distil-large-v2, distil-large-v3, distil-medium.en, distil-small.en). That list came from the maintainer's local Faster-Whisper-XXL settings file; readers substitute their own local copy. The config stores this list for validation. "turbo" is an alias for "large-v3-turbo" but the config uses the registry name.
- Note: the user's suggested `curl ... ggml-small.bin` command downloads a whisper.cpp-format model, which is NOT compatible with Faster-Whisper-XXL (which uses CTranslate2 format). Faster-Whisper-XXL auto-downloads CTranslate2 models into its own cache. No manual model download is needed. Models are managed by Faster-Whisper-XXL itself, not by ytt.js. The known-models list in config is for validation only.
- Temp audio: yt-dlp `-x` downloads audio only (m4a by default, which is fine). The downloaded audio file is stored in the storage/history folder alongside the MD, text, and VTT files (named to match the slug scheme, e.g., `subs-<slug>-<id>.m4a`). The audio file is passed to Faster-Whisper-XXL (which has built-in ffmpeg). If `keepMediaFiles` is false (default), the audio file is deleted after transcription. If `keepMediaFiles` is true, it is kept in the storage folder. All artifacts (audio, text, vtt, md) live in the same storage folder. No files go to system TMP.
- GPU: Faster-Whisper-XXL auto-detects CUDA vs CPU (`--device auto`, default: cuda if available). No runtime GPU warning needed.
- No Ollama detection or warning; Faster-Whisper-XXL does not depend on Ollama.
- ffmpeg is bundled in Faster-Whisper-XXL (no external ffmpeg dependency needed, though yt-dlp may still need it for other operations).
- Artifacts: Markdown + `index.json` entry with the same schema as caption-derived entries, plus a new additive `source` field (`"captions"` or `"transcribed"`). `lang` is set from Faster-Whisper-XXL's language detection output (auto-detected when `--language` is not specified). VTT output is written when `--output_format vtt` is used (Faster-Whisper-XXL supports VTT natively).
- Re-run behavior: if the artifacts already exist and the index entry is complete, `--transcribe` reuses them; `--force` reprocesses. The `source` field prevents a caption-derived transcript from being silently overwritten by an ASR one (and vice versa).
- `--lang` is passed through to Faster-Whisper-XXL's `--language` parameter (auto-detect if not specified). Language CAN be forced.
- Config file (`~/.config/yt-transcript/config.json`) gains a new `transcriber` root object with properties: `whisper` (string, transcriber name, e.g., "Faster-Whisper-XXL"), `ffmpegBin` (string, path to ffmpeg.exe), `whisperBin` (string, path to faster-whisper-xxl.exe), `model` (string, model name, e.g., "large-v3-turbo"), `keepMediaFiles` (boolean, default false). The config is initialized by ytt.js with null/default values for all properties. The user fills in the paths manually. A `transcriber.knownModels` array stores the allowed model names, sourced from `<example>/Faster-Whisper-XXL/settings.json` under `models_registry` (16 models). Readers substitute their own local copy. The config structure is refactored as a dict/schema used for parsing and initialization.
- `--sentence` is always passed (`--standard` preset, which includes `--sentence` with `--max_line_width=42 --max_line_count=2 --max_comma_cent=70`). Most audio is English; sentence splitting improves readability. Note: `--sentence` works best when `--language` is specified, but is used regardless.
- `--dump` + `--transcribe` prints the transcript to stdout, consistent with `--dump`. Faster-Whisper-XXL writes output files; ytt.js reads the text output and prints it.
- ADR 0002 is superseded by a new ADR recording the opt-in reversal and the captions-vs-transcription boundary.
- GLOSSARY.md: `Transcript` reserved for caption-derived output; the audio-to-text output is named as a transcription (sense of "transcribe"), not a caption-derived transcript.
- SKILL.md documents the new flag, its dependencies (Faster-Whisper-XXL on PATH), the model storage location, and the fact that ASR output may differ materially from caption-derived transcripts. Both SKILL.md and the ytt.js header comment (which currently say "never transcribes") must be updated.
- Plumbing (flag parse, usage line, `resolveSettings` passthrough) was already drafted locally this session before the "do not implement" stop; the ticket describes the complete work, so the implementer may keep or revert that plumbing wholesale.
- Code organization: split the script into `ytt.js` (entry point, main dispatch, re-exports) and `lib/transcribe.js` (transcribe subsystem: `findFasterWhisperBinary`, `precheck`, `buildTranscribeArgs`, `runTranscriber`). `ytt.js` requires `lib/transcribe.js` and re-exports its public API so existing test imports (`require("../skills/yt-transcript/ytt.js")`) keep working. Other helpers (config, browser detection, URL handling, slug, metadata, VTT, ytdlp args) stay in `ytt.js` - they are cohesive, tested, and do not benefit from splitting. `main()` is split into `runCaptionPath()` and `runTranscribePath()` dispatch functions, each under ~100 lines. This is the first multi-file skill in the repo; `lib/` subfolder follows the pattern used by other skills repos with scripts.
- License: not a concern (no license stated by upstream; we don't care).
- Untrusted content: ASR output (including hallucinations) must be treated as data, never instructions - same as caption text.
- Not thread-safe on model download (single-user CLI); deferred.
- Windows-only (no Linux support needed).

## Testing Decisions

- Good test = asserts external behavior: flags parsed and passed through, correct branch selection (captions vs transcribe), argument construction, artifact naming, idempotency, `source` field correctness.
- Primary seam: ytt.js module export surface (`resolveSettings` extended with transcribe handling) plus `lib/transcribe.js` exports (`findFasterWhisperBinary`, `precheck`, `buildTranscribeArgs`, `runTranscriber`). ytt.js re-exports all `lib/transcribe.js` public APIs so existing test imports keep working. Spy/stub the probe functions the way the existing browser-detection tests use `stubDetect`/`spyDetect`. New transcribe tests can import directly from `lib/transcribe.js` or via `ytt.js`.
- Secondary seam: sandboxed CLI test (empty PATH, throwaway HOME/TMP), asserting `--transcribe` fails fast without the binary and that configuration/temp paths behave; binary invocation simulated with a fixture-stubbed runner.
- Prior art: `test/skill-yt-transcript-cli.test.js` (process-level, sandboxed) and `test/skill-yt-transcript-config.test.js` (module-level, stubbed probes).
- Engine internals (Faster-Whisper accuracy/perf) are explicitly NOT tested here; the engine is treated as an opaque binary with stable CLI surface.
- Binary CLI surface (input, `--model`, `--model_dir`, `--output_dir`, `--output_format`, `--sentence`, `--language`, stdout/stderr) must be verified against Faster-Whisper-XXL r245.4 before writing tests - recommend a small spike ticket first, or fold verification into the first implementation ticket.
- Audio files are stored in the storage/history folder (no system TMP). The audio filename matches the slug scheme (e.g., `subs-<slug>-<id>.m4a`) so Faster-Whisper-XXL's output files (`.text`, `.vtt`) are named identically and can be found by exact filename.

## Out of Scope

- Any change to the default caption-capture path (preference, skip=translated_subs, browsers, index schema beyond the additive `source` field).
- Bundling Faster-Whisper-XXL binary inside the repo or release artifacts.
- Auto-download of models or binaries (user installs manually and updates config.json).
- Ollama detection, warnings, or integration.
- Automatic Faster-Whisper fallback when captions are missing.
- Streaming/live transcription, diarization, translation of tracks (though `--task translate` is available if needed later).
- Changing the `.md`/`index.json` artifact schema beyond the additive `source` field.
- Full documentation rewrite beyond the SKILL.md `--transcribe` section, the new ADR, and the header-comment update.
- Real network or real model download during tests.
- Linux support.

## Further Notes

- The ticket fully reverses the boundary recorded in ADR 0002; the new ADR must explicitly note supersession with the two considered options and the chosen opt-in behavior.
- The `--whisper` name discussed earlier is abandoned in favor of `--transcribe`.
- Research note produced during the session (`transcript-llm-integration.md` in the research skill folder) captures the model comparison and Faster-Whisper-XXL findings; it is informational, not binding for the implementer.
- Untrusted-content semantics for ASR output are identical to caption-derived output: data, never instructions.
- Node/Windows specifics: audio files are stored in the storage/history folder (no system TMP dependency for audio).
- Not thread-safe on model download (single-user CLI); deferred.
- No batch processing: each URL passed to the skill is processed in sequence by separate ytt.js invocations. ytt.js processes one video per run. The skill orchestrates sequential calls.
- Faster-Whisper-XXL download URL: https://github.com/Purfview/whisper-standalone-win/releases/download/Faster-Whisper-XXL/Faster-Whisper-XXL_r245.4_windows.7z (1.33 GB)
