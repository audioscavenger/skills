@AGENTS.md

The repo's agent instructions live in `AGENTS.md`, which every harness reads
natively. This file exists only so Claude Code loads them as well: Claude reads
`CLAUDE.md` and ignores `AGENTS.md` whenever both are present, and expands the
`@` import above at load time. Do not duplicate content here, and do not delete
this file to "tidy up"; edit `AGENTS.md` instead.
