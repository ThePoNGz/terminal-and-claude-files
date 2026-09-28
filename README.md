# my claude code settings (and hooks)

The repo is the Claude Code config directory (`~/.claude`), so there is nothing to
copy or symlink. A whitelist `.gitignore` keeps transcripts, auto-memory and
credentials out of the repo.

## What is in here

- `CLAUDE.md` — global instructions, read once at session start.
- `settings.json` — model, effort level, plugins, theme, and the `UserPromptSubmit`
  hook registration.
- `hooks/pre-prompt.sh` — injects the standing rules at the tail of context on every
  message, so they stay recent instead of drifting to the top of a long session.
  A second block is appended only when the prompt contains a `?`.


This shit written by claude too lmao Im lazy
