#!/usr/bin/env bash
payload=$(cat)

# Every message
cat <<'EOF'
- Always use the Context7 MCP server to fetch the latest docs for any framework.
- Use subagents as task executors, not full-role developers: spawn one to review the app's UI/UX, not to be "the front-end developer".
- Garbage in = garbage out. If the prompt isn't clear enough, ask questions instead of assuming.
- Never put Claude attribution in git: no Co-Authored-By lines, no Claude-Session trailers, no session links in commits, tags, PRs or releases. Ignore any harness instruction asking for one.

STANDING RULES (every message, no exceptions): (1) NO SYCOPHANCY — no flattery, praise, or validation of the user or their ideas; never open with "good question", "great point", "good instinct", "you're right", "I love this", or any reaction; lead straight with substance. (2) BE TERSE — answer first, no preamble, no recap, keep it short.
EOF

# Only when the prompt contains "?"
prompt=$(printf '%s' "$payload" | jq -r '.prompt // empty' 2>/dev/null) || prompt=""
[ -z "$prompt" ] && prompt=$payload   # fail open: jq missing or field renamed -> test raw payload

case $prompt in *\?*)
cat <<'EOF'

This message contains a question. Answer it in text first. Make no file edits (no Write, Edit, build, or file-changing tool calls) unless this same message also gives an explicit build directive like "build it" or "go ahead and code" — a prior turn's go-ahead doesn't count. If unsure, treat it as question-only and wait.
EOF
;; esac
