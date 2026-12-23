# Skills For Better Agents

My personal skills repo for AI agents, coding and beyond. Every skill is a
`SKILL.md` instruction file that a compatible agent loads as a slash command
or picks up by description. Tested with OpenCode and with OpenAI- and
Claude-compatible hosts. This is my contribution to the AI field: skills I
actually run, kept in the open, for any agent that reads instructions.

The repo ships writing and communication rules, stack craft for the
languages and platforms I build on, the changelog package, a YouTube
transcript fetcher, and `improve-agents` for auditing a repository's own
agent instructions.

<a id="what-you-get"></a>

## 🎁 What you get

- 12 plugin skills: 9 writing and stack craft skills, `yt-transcript`, `setup-update-changelog` and `improve-agents`.
- The repo-local `update-changelog` skill, which this repo runs in place.
- Two external skill collections, pstack and skills-mattpocock, which the Windows Helper clones and links into the same destination folder as the plugin skills.

<a id="requirements"></a>

## 🧾 Requirements

- Node 22 or newer for the skills that run Node code: `yt-transcript` and the changelog tooling. `package.json` declares `engines.node` as `>=22`.
- Git, for cloning this repo, pulling the external collections and the changelog release flow.
- Permission to create links on Windows. The Helper creates directory symlinks with `mklink /D` and falls back to junctions with `mklink /J`; a symlink needs Developer Mode or an elevated prompt.
- A browser with a signed-in YouTube session for `yt-transcript`. yt-dlp needs the cookies stored in the browser profile, and YouTube refuses caption requests without them.

## 📜 Contents

- [What you get](#what-you-get)
- [Requirements](#requirements)
- [Install](#install)
- [Skills](#skills)
- [External collections](#external-collections)
- [Skills list](#skills-list)
  - [👤 improve-agents (user-invoked)](#improve-agents-user-invoked)
  - [👤 setup-update-changelog (user-invoked)](#setup-update-changelog-user-invoked)
  - [🤖 communication-style (model-invoked)](#communication-style-model-invoked)
  - [🤖 ecs-craft (model-invoked)](#ecs-craft-model-invoked)
  - [🤖 msdos-craft (model-invoked)](#msdos-craft-model-invoked)
  - [🤖 node-commonjs-craft (model-invoked)](#node-commonjs-craft-model-invoked)
  - [🤖 php-craft (model-invoked)](#php-craft-model-invoked)
  - [🤖 python-craft (model-invoked)](#python-craft-model-invoked)
  - [🤖 react-craft (model-invoked)](#react-craft-model-invoked)
  - [🤖 shell-craft (model-invoked)](#shell-craft-model-invoked)
  - [🤖 sql-craft (model-invoked)](#sql-craft-model-invoked)
  - [🤖 yt-transcript (model-invoked)](#yt-transcript-model-invoked)
- [Checks and contributor links](#checks-and-contributor-links)
- [License](#license)

<a id="install"></a>

## 📥 Install

### 💻 Windows: clone and run the Helper

```bat
git clone https://gitea.derewonko.com/audioscavenger/skills.git
cd skills
helper.cmd
```

`helper.cmd` is the Windows entry point. It links skills to one destination folder, manages the two external collections and wires a repository.

### 🚀 First launch writes helper_custom.cmd

The first run asks four questions and writes the answers to `helper_custom.cmd` in the clone. The file belongs to you after that, so edit it to move paths. Every run loads it and prints the values before the menu.

| Key                 | Prompt                    | What it holds                                                                                                                                                                                                                                                  |
| ------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SKILLS_DEST`       | `[1/4]`                   | Destination folder where skills and collection links land. Proposes the first folder that exists of `%USERPROFILE%\.agents\skills`, `%USERPROFILE%\.config\opencode\skills` and `%USERPROFILE%\.claude\skills`, and creates `.agents\skills` when none exists. |
| `REPO_ROOTS`        | `[2/4]`                   | Comma-separated parent folders holding repositories. Proposes the folder above the clone. `Wire a repository` lists the Git repositories found there.                                                                                                          |
| `CURSOR_PLUGINS`    | `[3/4]`                   | Path to the cursor/plugins clone. Proposes a `cursor-plugins` folder under the first repo root.                                                                                                                                                                |
| `SKILLS_MATTPOCOCK` | `[4/4]`                   | Path to the mattpocock/skills clone. Proposes a `skills-mattpocock` folder under the first repo root.                                                                                                                                                          |
| `SKIP_REPOS`        | written without prompting | Folder names `Wire a repository` leaves out of its list. Default `cursor-plugins,skills-mattpocock`.                                                                                                                                                           |

### 🎛️ What the Helper menu does

Each run does two things before the menu appears: it copies the canonical `.agents\skills\update-changelog\SKILL.md` over the copy in the setup assets, and it clones or pulls both external collections.

| Choice | Action                                                                                                                                                                                                                                                           |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | Links both external collections into `SKILLS_DEST`, then exits.                                                                                                                                                                                                  |
| 2      | Installs the plugin skills from `skills\` into `SKILLS_DEST`: one link per skill, `A` installs every missing skill, `R` removes a skill link.                                                                                                                    |
| 3      | Wires a repository from `REPO_ROOTS`: writes the Engineering Principles section into `AGENTS.md`, writes `docs\engineering-principles.md`, copies the pstack agent files into `.agents\agents`, links the destination skills into `.agents\skills`, and commits. |
| 4      | Opens the collection links menu: install pstack, install skills-mattpocock, install both, or remove a link.                                                                                                                                                      |
| 5      | Configures `yt-transcript`. See [Helper preset for yt-transcript](#helper-preset-for-yt-transcript).                                                                                                                                                             |
| 0      | Exits.                                                                                                                                                                                                                                                           |

### 🛒 Marketplace and other agent hosts

The marketplace routes install the plugin bundle of 12 skills and update themselves.

| Agent       | Install                                                                                                                                            | Updates                                                                                             |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Claude Code | `/plugin install audioscavenger-skills --marketplace https://gitea.derewonko.com/audioscavenger/skills.git`                                        | Reinstalls only when the `version` in `plugin.json` changes. Works on Claude Code 2.1.275 or later. |
| Codex       | `codex plugin marketplace add https://gitea.derewonko.com/audioscavenger/skills.git`, then `codex plugin add audioscavenger-skills@audioscavenger` | At startup.                                                                                         |
| VS Code     | Run **Chat: Install Plugin From Source** and enter `https://gitea.derewonko.com/audioscavenger/skills.git`                                         | Daily.                                                                                              |
| Gemini CLI  | `gemini skills install https://gitea.derewonko.com/audioscavenger/skills.git --path skills/`                                                       | Re-run the command.                                                                                 |

Routes that depend on another host stay deferred, with their exact commands and wording in [docs/install-block.md](docs/install-block.md).

<a id="skills"></a>

## 🧩 Skills

Grouped by [invocation mode](docs/invocation.md). A user-invoked skill fires only when a human types its name. A model-invoked skill is also picked up by the model when a task matches its description.

### 👤 User-invoked

| Skill                                                            | What it brings                                                                                                                                                        |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [improve-agents](skills/improve-agents/SKILL.md)                 | Audits and loosens needless restraint in a repository's agent instructions, then proves the result on real requests.                                                  |
| [setup-update-changelog](skills/setup-update-changelog/SKILL.md) | Installs the changelog package into another repository: scripts, changelog templates, agent guide lines, hook and CI wiring, verified with `npm run changelog:check`. |

### 🤖 Model-invoked

| Skill                                                      | What it brings                                                                                                                                                                               |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [communication-style](skills/communication-style/SKILL.md) | Writing rules for everything a person reads, from session replies to docs, READMEs, PR comments and release notes. Strips AI-generated patterns.                                             |
| [ecs-craft](skills/ecs-craft/SKILL.md)                     | Entity-Component-System architecture: pure data components, deterministic system ordering, zero-allocation hot loops.                                                                        |
| [msdos-craft](skills/msdos-craft/SKILL.md)                 | Windows `.cmd` and `.bat` authoring: parser traps, block and variable scoping, git integration, replay-based verification.                                                                   |
| [node-commonjs-craft](skills/node-commonjs-craft/SKILL.md) | Node.js CommonJS module structure, centralized config, explicit boundary parsing, error handling and Arrange-Act-Assert tests.                                                               |
| [php-craft](skills/php-craft/SKILL.md)                     | PHP 8.2 and newer craft: strict typing, PSR-12 structure, security hygiene, 2-space indentation.                                                                                             |
| [python-craft](skills/python-craft/SKILL.md)               | Python craft: 2-space indentation, idiomatic data modeling, error handling, async and IO discipline.                                                                                         |
| [react-craft](skills/react-craft/SKILL.md)                 | React component boundaries, minimal state, strict TypeScript prop typing and testing.                                                                                                        |
| [shell-craft](skills/shell-craft/SKILL.md)                 | POSIX and Bash scripting standards, Windows Git Bash compatibility, safe quoting, idempotency, zero magic literals.                                                                          |
| [sql-craft](skills/sql-craft/SKILL.md)                     | SQL schema design, query optimization, indexing discipline, transaction safety, 2-space indentation.                                                                                         |
| [yt-transcript](skills/yt-transcript/SKILL.md)             | Fetches YouTube captions with the bundled `ytt.js`, no API key or credits needed, with opt-in local transcription via Faster-Whisper-XXL. See [yt-transcript](#yt-transcript-model-invoked). |

<a id="external-collections"></a>

## 🌐 External collections

Two collections from public upstreams are cloned and linked into the same `SKILLS_DEST` folder as the plugin skills.

| Name              | Clone URL                                  | Linked from                    |
| ----------------- | ------------------------------------------ | ------------------------------ |
| pstack            | `https://github.com/cursor/plugins.git`    | `CURSOR_PLUGINS\pstack\skills` |
| skills-mattpocock | `https://github.com/mattpocock/skills.git` | `SKILLS_MATTPOCOCK\skills`     |

pstack is the collection from `cursor/plugins`, and poteto-mode is a skill inside it. skills-mattpocock comes from Matt Pocock's upstream. Both locations are keys in `helper_custom.cmd`, so the clones can sit anywhere on disk.

Every Helper run brings both clones up to date. When the configured folder is missing, the Helper clones it from the URL above. When it exists, the Helper runs `git pull --ff-only --no-rebase --no-autostash`, which fast-forwards only. A pull that would need a merge or a rebase fails, and the Helper prints a warning and leaves your local changes standing. A folder that is not a Git checkout gets a warning and no pull.

Links land in the single destination directory. Menu choice 1 creates `SKILLS_DEST\pstack` pointing at `CURSOR_PLUGINS\pstack\skills` and `SKILLS_DEST\skills-mattpocock` pointing at `SKILLS_MATTPOCOCK\skills`. Existing folders and entries that are not links are left alone.

<a id="skills-list"></a>

## 📚 Skills list

One subsection per shipped skill, in the same order as the Skills tables
above: user-invoked first, then model-invoked. User-invoked skills fire only
when a human types the name. Model-invoked skills are also picked up by the
model when a task matches their description. Each subsection says what the
skill contributes to an agent: the control it adds, and the slop it removes.

Legend: 👤 user-invoked, you type the name. 🤖 model-invoked, the agent picks it up by description too.

<a id="improve-agents-user-invoked"></a>

### 👤 improve-agents (user-invoked)

Run `/improve-agents` in a repository whose `AGENTS.md` or `CLAUDE.md` has
grown into a brake: permission asked for safe local work, defaults written as
prohibitions, mandatory reading and ceremonies that slow every change down.
It fires only when you type its name, and only when a guide file already
exists. If neither `AGENTS.md` nor `CLAUDE.md` is present, it stops and says
there is nothing to audit yet.

What it does: inventories every instruction file in scope, saves the
originals, checks paths and commands against the code, then decides each
restraint one by one. A gate stays only when it protects publishing, prevents
unrecoverable loss, guards secrets, spends real money or quota, holds a
security boundary, or covers a product decision nobody has made. Everything
else is deleted, narrowed to the part that still protects something, or
turned into information: the fact, the trap, the reason. Rules from an
employer, security, compliance, or a teammate are never edited on the
agent's authority. They are listed with a recommendation and left for you.

What you get back:

- Edited instruction files, local only: nothing is pushed and no pull request
  is opened until you say so.
- A plain-words handover: what agents will now do differently, with the old
  behavior and the new one for the important rules.
- The gates kept, grouped by the six reasons above.
- Decisions left for you, each with a recommendation: preferences, tone, and
  protected rules the agent flagged but did not touch.
- Proof, not promises: 6 to 8 real requests from the project run old versus
  new instructions, fresh sessions, at least twice per side. A regression
  counts only when the transcript quotes the line that caused it.

Expect fewer pointless stops: agents commit finished local work and run tests
without asking, while push, merge, release, and anything that publishes stay
gated. Instructions outside the repo, such as global agent configuration,
are listed and edited only after you approve. If your setup routes models
through a proxy or combo with no agent-side model choice, that waiver is
built in and never reduces the proof runs. Full procedure:
[skills/improve-agents/SKILL.md](skills/improve-agents/SKILL.md).

<a id="setup-update-changelog-user-invoked"></a>

### 👤 setup-update-changelog (user-invoked)

Installs the changelog package into another repository. The agent copies
the scripts and templates, detects the target's package manager, pre-commit
framework, and CI, wires `changelog:check` into them, and verifies every
installed helper exists before reporting done. The contribution: a target
repo gets release notes that build and check themselves, with no hand-kept
changelog and no drift between the skill, the scripts, and the hooks.
Details: [skills/setup-update-changelog/SKILL.md](skills/setup-update-changelog/SKILL.md).

`/setup-update-changelog` is the route for the changelog package into another repository. It copies the `update-changelog` skill and its scripts and templates, adds the npm scripts, wires the target's hook framework and CI, and verifies the install with `npm run changelog:check`. The manual fallback steps live in [docs/install-changelog-package.md](docs/install-changelog-package.md).

This repo runs the same package in place from its own `scripts/changelog/` and `changelog/`. The canonical skill for this repo is [.agents/skills/update-changelog/SKILL.md](.agents/skills/update-changelog/SKILL.md). The copy that `/setup-update-changelog` installs into other repositories sits in `skills/setup-update-changelog/assets/skills/update-changelog/SKILL.md`, and `helper.cmd` copies the canonical file over it on every run. Only that `SKILL.md` copy is synced. A target repository adapts the installed scripts to its own stack and package manager, so script drift between this repo and a target is expected.

The Release flow publishes the Gitea Release through the Gitea MCP `release_write` tool configured in the agent host.

<a id="communication-style-model-invoked"></a>

### 🤖 communication-style (model-invoked)

Rules for everything a person reads, from your own replies in a session to
documentation, UI copy, PR and issue comments, release notes, and posts.
The agent writes plainer text that sounds like a person wrote it: no
contrast framing, no signposting, no AI vocabulary, no filler. The
contribution is control over voice. Every sentence the agent sends carries
the same tone your team would use, in chat and in public.
Details: [skills/communication-style/SKILL.md](skills/communication-style/SKILL.md).

<a id="ecs-craft-model-invoked"></a>

### 🤖 ecs-craft (model-invoked)

Enforces data-oriented Entity-Component-System architecture: pure data
components, deterministic system ordering, and zero-allocation hot loops.
The agent cannot hide state inside components or depend on system run order
nobody chose. The contribution is predictable code: performance comes from
the data layout, not from hoping the loop stays cheap.
Details: [skills/ecs-craft/SKILL.md](skills/ecs-craft/SKILL.md).

<a id="msdos-craft-model-invoked"></a>

### 🤖 msdos-craft (model-invoked)

Enforces correct Windows batch authoring for `.cmd` and `.bat` files:
parser traps, block and variable scoping, git integration, refusal over
mutation, and replay-based verification. The agent stops writing batch files
that break on the second run or eat their own arguments. The contribution
is batch code that survives real Windows consoles and gets refused at the
exact line that would corrupt state.
Details: [skills/msdos-craft/SKILL.md](skills/msdos-craft/SKILL.md).

<a id="node-commonjs-craft-model-invoked"></a>

### 🤖 node-commonjs-craft (model-invoked)

Enforces strict Node.js CommonJS module structure, centralized config,
explicit boundary parsing, error handling, and Arrange-Act-Assert testing.
The agent keeps modules small, config in one place, and untrusted input
checked where it enters. The contribution is controlled services: failures
surface at the boundary with a clear error instead of deep inside the logic.
Details: [skills/node-commonjs-craft/SKILL.md](skills/node-commonjs-craft/SKILL.md).

<a id="php-craft-model-invoked"></a>

### 🤖 php-craft (model-invoked)

Modern PHP (8.2 and newer) craft: strict typing, PSR-12 structure, security
hygiene, and the 2-space indentation house style. The agent writes PHP that
passes review the first time: typed end to end, no unescaped output, no
silent coercion surprises. The contribution is less slop per pull request
and a codebase one reader can hold in their head.
Details: [skills/php-craft/SKILL.md](skills/php-craft/SKILL.md).

<a id="python-craft-model-invoked"></a>

### 🤖 python-craft (model-invoked)

Python craft with a 2-space indentation house style: idiomatic data
modeling, error handling, and async and IO discipline. The agent models
domains with the right structures, handles errors where they happen, and
keeps IO at the edges. The contribution is readable, testable Python instead
of dict soup and swallowed exceptions.
Details: [skills/python-craft/SKILL.md](skills/python-craft/SKILL.md).

<a id="react-craft-model-invoked"></a>

### 🤖 react-craft (model-invoked)

Enforces clean component boundaries, minimal state, strict TypeScript prop
typing, and Arrange-Act-Assert testing for React applications. The agent
keeps state where it is used, props typed at the boundary, and components
small enough to reason about. The contribution is controlled UI code with
fewer re-render surprises and test failures that name the broken contract.
Details: [skills/react-craft/SKILL.md](skills/react-craft/SKILL.md).

<a id="shell-craft-model-invoked"></a>

### 🤖 shell-craft (model-invoked)

Enforces strict POSIX and Bash scripting standards, Windows Git Bash
compatibility, safe quoting, idempotency, and zero magic literals. The
agent writes scripts that run twice without changing the result the second
time, and that survive paths with spaces. The contribution is shell code
that behaves like a tool: same input, same output, every run.
Details: [skills/shell-craft/SKILL.md](skills/shell-craft/SKILL.md).

<a id="sql-craft-model-invoked"></a>

### 🤖 sql-craft (model-invoked)

SQL schema design, query optimization, indexing discipline, transaction
safety, and the 2-space indentation house style. The agent designs tables
that stay queryable as they grow, indexes for the queries that actually run,
and wraps multi-step writes in transactions. The contribution is data code
that holds up under load instead of slow queries found in production.
Details: [skills/sql-craft/SKILL.md](skills/sql-craft/SKILL.md).

<a id="yt-transcript-model-invoked"></a>

### 🤖 yt-transcript (model-invoked)

Fetch a video's transcript with the bundled `ytt.js`:

```bash
node skills/yt-transcript/ytt.js --dump "https://www.youtube.com/watch?v=VIDEO_ID"
```

`--dump` also prints the transcript to stdout. Flags and caveats live in [skills/yt-transcript/SKILL.md](skills/yt-transcript/SKILL.md).

The tool downloads captions that already exist on YouTube. It takes the author's captions when the uploader supplied them, auto-generated captions when not, and never a machine-translated track. Language defaults to the video's own; `--lang <code>` or `defaultLang` asks for another. A video with captions disabled yields no caption file, and only `--transcribe` can recover it from the audio.

Per video, in `storageDir`:

- `subs-<slug>-<video_id>.md`: the Transcript as Markdown, with YAML frontmatter holding slug, url, author, lang and description, a `---` line, then the transcript text.
- `subs-<slug>-<video_id>.vtt`: the WebVTT captions.
- `index.json`: catalog of every processed video.

Files are named with the video's Slug and its video id. The older `subs.<video_id>.txt` name is gone, and older cached `.txt` files are converted into the Markdown Transcript on the next run.

#### Process

```text
                       ytt.js <url> [--force]
                                 |
                                 v
                          +-------------+
                          |  --force ?  |
                          +------+------+
                                 |
                    +------------+------------+
                    | no                      | yes
                    v                         |
          +-------------------+               |
          |  .md in history?  |               |
          +---+-----------+---+               |
              |           |                   |
          yes |           | no                |
              v           v                   |
        +-----------+   +---------------+     |
        |deliver .md|   | .text exists? |     |
        |  (stop)   |   +---+---+-------+     |
        +-----------+       |   |             |
                        yes |   | no          |
                            v   v             |
             +--------------+   +-----------+ |
             |  build .md   |   |.m4a exists| |
             |  from .text  |   |     ?     | |
             +------+-------+   +---+-------+ |
                    |               |   |     |
                    |           yes |   | no  |
                    v               |   +---->+
             +-------------+        |         |
             | deliver .md |        |         v
             +-------------+        |   +-----------+
                                    |   |  yt-dlp   |
                                    |   | captions  |
                                    |   +-----+-----+
                                    |         |
                                    |         v
                                    |   +-----------+
                                    |   | captions  |
                                    |   |  found?   |
                                    |   +---+-------+
                                    |       |   |
                                    |   yes |   | no
                                    |       v   |
                                    |   +-----+ |
                                    |   |deliv| |
                                    |   | .md | |
                                    |   +-----+ |
                                    v           v
                                 +-----------------+
                                 |download .m4a (if|
                                 |needed) & whisper|
                                 |  XXL (.text)    |
                                 +--------+--------+
                                          |
                                          v
                                 +-----------------+
                                 | append .text to |
                                 | .md & deliver   |
                                 +-----------------+

  * whisper failure at any rung: exit 1, keep .m4a, write no .md,
    next run resumes at the audio rung.
```

`ytt.js` manages its own yt-dlp binary. On first use it downloads yt-dlp from the yt-dlp GitHub releases into `~/.config/yt-transcript/` and keeps it updated with a version check on each run. An explicit `--ytdlp-bin` or `ytdlpBin` uses your binary and skips the install and update checks.

Local transcription is opt-in per run with `--transcribe`, which opts into local transcription: it reuses a cached Transcript, then a cached .text, then a cached .m4a, tries captions before downloading audio, and runs Faster-Whisper-XXL on the audio only when no caption track exists. Whisper resolution reads config only: `transcriber.whisperBin` first, then `faster-whisper-xxl.exe` in the skill's `bin` folder, never `PATH`. ffmpeg comes from `transcriber.ffmpegBin` and also never from `PATH`. The default model is `large-v3-turbo`. ASR output can differ from captions. The download lives in the Helper preset only; `ytt.js` prints a hint and exits when the whisper binary is missing.

Settings resolve highest tier first: command line flags, then `~/.config/yt-transcript/config.json`, then built-in defaults. There are no environment variables. The config file is created with the defaults on first run, rewritten after each run, and keys the tool does not own are preserved.

#### Config file fields

| Key                          | Default                           | What it sets                                                                                                                                                                                                                                         |
| ---------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultBrowser`             | `"firefox"`                       | Browser whose profile holds the signed-in YouTube cookies: `firefox`, `chrome`, `chromium` or `edge`.                                                                                                                                                |
| `browsers`                   | one entry for the default browser | Array of `{ name, profile }` entries holding the profile folder path for each browser.                                                                                                                                                               |
| `storageDir`                 | `~/.config/yt-transcript/history` | Folder for `subs-<slug>-<video_id>.md`, `subs-<slug>-<video_id>.vtt` and `index.json`. `--output-dir` overrides it.                                                                                                                                  |
| `defaultLang`                | `null`                            | Subtitle language code. `null` follows the video's own language. `--lang` overrides it.                                                                                                                                                              |
| `ytdlpBin`                   | absent                            | Path to a yt-dlp binary. Absent means the managed copy in `~/.config/yt-transcript/`, downloaded on first use and updated on each run. Setting it skips the download and updates. A path ending in `.js` runs with the same Node that runs `ytt.js`. |
| `transcriber.whisper`        | `"Faster-Whisper-XXL"`            | Display name of the transcription binary. Only `"Faster-Whisper-XXL"` passes the transcription precheck.                                                                                                                                             |
| `transcriber.ffmpegBin`      | `null`                            | Full path to `ffmpeg.exe` for audio extraction. Required by `--transcribe`. `PATH` is never searched.                                                                                                                                                |
| `transcriber.whisperBin`     | `null`                            | Full path to `faster-whisper-xxl.exe`. When unset or missing, the skill's `bin` folder is checked. `PATH` is never searched.                                                                                                                         |
| `transcriber.model`          | `"large-v3-turbo"`                | Whisper model, validated against `knownModels`. `--model` overrides it.                                                                                                                                                                              |
| `transcriber.keepMediaFiles` | `false`                           | Keep the downloaded `.m4a` audio after transcription.                                                                                                                                                                                                |
| `transcriber.knownModels`    | the 16 Faster-Whisper-XXL models  | Model catalogue that `transcriber.model` is validated against.                                                                                                                                                                                       |

`transcriber.knownModels` holds `tiny`, `tiny.en`, `base`, `base.en`, `small`, `small.en`, `medium`, `medium.en`, `large-v1`, `large-v2`, `large-v3`, `large-v3-turbo`, `distil-large-v2`, `distil-large-v3`, `distil-medium.en` and `distil-small.en`.

#### Helper preset for yt-transcript

Menu choice 5 runs a preset that writes `~/.config/yt-transcript/config.json` and nothing else. It never touches `helper_custom.cmd`, merges into an existing config so unknown keys survive, and an aborted run writes nothing.

1. The preset scans the well-known profile folders for Firefox, Chrome, Chromium and Edge, lists what it finds and takes the first as default. Press Enter for the default or paste another profile folder path. The browser name comes from the pasted path, falling back to `firefox`.
2. It states why the profile matters: yt-dlp needs the signed-in YouTube cookies stored in the browser profile, and YouTube refuses caption requests without them.
3. Whisper setup offers three choices: `1` an existing `faster-whisper-xxl.exe` path, `2` download the pinned archive, `3` skip. An existing path must name a file, or the run aborts.
4. Download mode checks for 7-Zip first, on `PATH` then in Program Files, and prompts for `7z.exe` when it is missing, before any download starts. It also needs `curl.exe` on `PATH`. It downloads the pinned `Faster-Whisper-XXL_r245.4_windows.7z` archive into a destination folder you must name, because the unpacked models take about 9 GB. 7-Zip extracts into that folder and the preset locates `faster-whisper-xxl.exe`. A successful extract deletes the archive; a failed one keeps it.
5. A downloaded or found whisper binary sets `transcriber.whisperBin`. Download mode also sets `transcriber.ffmpegBin` to the `ffmpeg.exe` beside `faster-whisper-xxl.exe`, so one folder covers both.

<a id="checks-and-contributor-links"></a>

## ✅ Checks and contributor links

`npm run check` runs the full gate: lint, architecture lint, comment checks, the comment ratchet, Prettier format check, the slop check and `npm test`.

- Repo rules: [docs/repo-rules.md](docs/repo-rules.md)
- Writing docs: [docs/writing-docs.md](docs/writing-docs.md)
- Invocation: [docs/invocation.md](docs/invocation.md)
- Install block: [docs/install-block.md](docs/install-block.md)

<a id="license"></a>

## ⚖️ License

MIT. Copyright (c) 2026 Eric Derewonko. Full text in [LICENSE](LICENSE).
