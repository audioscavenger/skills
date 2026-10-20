# Skills For Wannabe Engineers

My agent skills that I use every day to do wannabe engineering - not vibe coding.

## Installation

Every route below works against the public Gitea repo today. Pick the one for your agent.

### Claude Code

```
/plugin install audioscavenger-skills --marketplace https://gitea.derewonko.com/audioscavenger/skills.git
```

One step on Claude Code 2.1.275 or later. Reinstalls only when the `version`
in `plugin.json` changes.

### Codex

```bash
codex plugin marketplace add https://gitea.derewonko.com/audioscavenger/skills.git
codex plugin add audioscavenger-skills@audioscavenger
```

Updates itself at startup.

### VS Code

Run **Chat: Install Plugin From Source** and enter:

```
https://gitea.derewonko.com/audioscavenger/skills.git
```

It updates daily.

### Gemini CLI

```bash
gemini skills install https://gitea.derewonko.com/audioscavenger/skills.git --path skills/tools
```

Re-run the command to update.

### Every other agent: clone and link

```bash
git clone https://gitea.derewonko.com/audioscavenger/skills.git
cd skills
bash scripts/link-skills.sh
```

That symlinks every skill in `skills/` into `~/.claude/skills` and
`~/.agents/skills`. Re-run it after adding or renaming a skill, and
`git pull` in the clone keeps installed skills current.

Routes that depend on another host (skills.sh, the owner/repo install forms,
the Copilot owner/repo route) are deferred until there is a GitHub mirror.
Their exact commands live in [.agents/install-block.md](.agents/install-block.md),
each marked deferred with the GitHub-mirror decision as the prerequisite.

## Skills

- [yt-transcript](skills/tools/yt-transcript/SKILL.md): fetch a YouTube
  video's transcript from the captions that already exist on it. It does not
  transcribe audio. See [SKILL.md](skills/tools/yt-transcript/SKILL.md).
