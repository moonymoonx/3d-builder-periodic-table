#!/usr/bin/env bash
# Fetch the pstack and Impeccable skill packs into .agents/skills/ (git-ignored),
# so agents that read .agents/skills/ (Gemini CLI, Antigravity, Jules) get them
# without the skills being committed to the repo.
# Safe to run again: if the pinned versions are already present it does nothing.
# Pinned commits (change them here to update both packs):
PSTACK_REF="f9979ee91521d0aaeadf7354f0b15c08f8a231fe"     # backnotprop/pstack (mirror of cursor/plugins pstack)
IMPECCABLE_REF="9d90628c5105fdfc38c059bdd6c383c104bc5958" # pbakaus/impeccable

set -u
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" || exit 0
STAMP=".agents/.skill-packs-stamp"
WANT="$PSTACK_REF $IMPECCABLE_REF"
if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$WANT" ] && [ -d .agents/skills/impeccable ]; then
  echo "skill packs already fetched (pinned versions)"; exit 0
fi
command -v npx >/dev/null 2>&1 || { echo "npx (Node.js) not found; cannot fetch skill packs" >&2; exit 0; }
export CI=1
run() { npx -y skills add "$1" --skill '*' --agent antigravity gemini-cli -y --copy </dev/null >/dev/null 2>&1; }
ok=1
run "https://github.com/backnotprop/pstack/tree/$PSTACK_REF" || ok=0
run "https://github.com/pbakaus/impeccable/tree/$IMPECCABLE_REF" || ok=0
if [ "$ok" = 1 ]; then
  mkdir -p .agents && printf '%s' "$WANT" > "$STAMP"
  echo "skill packs fetched: $(ls .agents/skills | wc -l) skills in .agents/skills/"
else
  echo "skill pack fetch failed (offline?); continuing without them" >&2
fi
exit 0
