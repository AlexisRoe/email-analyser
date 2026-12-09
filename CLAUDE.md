# CLAUDE.md

@AGENTS.md

## Claude Code notes

- Be extremely concise. Sacrifice grammar for concision. Long explanations belong in linked docs.
- `.claude/settings.json` denies secrets, `testdata/malicious/`, force-push, push to `main`, `--no-verify`; a PostToolUse hook formats edited files (Biome/rustfmt).
- Subfolder `CLAUDE.md` files import their `AGENTS.md`; read the linked `docs/agents/` guide before working in that area.
