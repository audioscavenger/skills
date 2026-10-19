# Skills For Wannabe Engineers

[![skills.sh](https://skills.sh/audioscavenger/skills)](https://skills.sh/audioscavenger/skills)

My agent skills that I use every day to do wannabe engineering - not vibe coding.

## Installation

Clone the repo and link the skills into your agent's skill directories:

```bash
git clone https://gitea.derewonko.com/audioscavenger/skills.git
cd skills
bash scripts/link-skills.sh
```

That symlinks every skill in `skills/` into `~/.claude/skills` and
`~/.agents/skills` (via busybox `ln` on Windows). Re-run it after adding or
renaming a skill, and `git pull` in the clone keeps installed skills current.

## Skills

- [yt-transcript](skills/tools/yt-transcript/SKILL.md): fetch a YouTube
  video's transcript from the captions that already exist on it. It does not
  transcribe audio. See [SKILL.md](skills/tools/yt-transcript/SKILL.md).