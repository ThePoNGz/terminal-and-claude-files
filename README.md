# my claude code settings (and hooks)

The repo is the Claude Code config directory (`~/.claude`), so there is nothing to
copy or symlink. A whitelist `.gitignore` keeps transcripts, auto-memory and
credentials out of the repo.

## What is in here

- `CLAUDE.md` — global instructions, read once at session start.
- `settings.json` — model, effort level, plugins, theme, the `UserPromptSubmit`
  hook registration, and `CLAUDE_CODE_PLUGIN_DIRS`, which loads the mod below.
- `hooks/pre-prompt.sh` — injects the standing rules at the tail of context on every
  message, so they stay recent instead of drifting to the top of a long session.
  A second block is appended only when the prompt contains a `?`.
- `mods/session-tweaks/` — a Claude Code mod. Under the prompt it shows the model,
  effort, context tokens, session and weekly usage bars with reset times, and the
  current folder. It sets the session color to orange at start.


This shit written by claude too lmao Im lazy
