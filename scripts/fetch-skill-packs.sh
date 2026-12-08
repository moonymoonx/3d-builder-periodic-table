#!/usr/bin/env bash
# Fetch skill packs listed in the CENTRAL registry (github.com/moonymoonx/skill-registry,
# file skill-packs.txt) into .agents/skills/ (git-ignored), so Gemini CLI and Antigravity
# get them without committing skills to the repo.
# Add a pack once in the registry and every repo picks it up at the next session start.
#
# Optional per-repo overrides: a file  skill-packs.local.txt  in the repo root (same format).
# Safe to run again (does nothing when nothing changed), pinned, and fail-soft (never blocks a session).
#
# Environment overrides (for testing):
#   SKILL_REGISTRY_FILE=/path/to/skill-packs.txt   use a local manifest instead of downloading
#   SKILL_REGISTRY_REPO=owner/repo                 default moonymoonx/skill-registry

set -u
REGISTRY="${SKILL_REGISTRY_REPO:-moonymoonx/skill-registry}"
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" || exit 0
STATE=".agents/.skill-packs-state"          # cache dir (git-ignored)
STAMP="$STATE/stamp"                 # hash of the manifest that was installed
mkdir -p "$STATE" .agents/skills

log() { echo "skill-packs: $*"; }

# ---------- 1. get the central manifest ----------
CENTRAL="$STATE/central.txt"
got=0
if [ -n "${SKILL_REGISTRY_FILE:-}" ]; then
  cp "$SKILL_REGISTRY_FILE" "$CENTRAL.new" 2>/dev/null && got=1
elif command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  gh api -H "Accept: application/vnd.github.raw" "repos/$REGISTRY/contents/skill-packs.txt" > "$CENTRAL.new" 2>/dev/null && got=1
fi
if [ "$got" = 0 ]; then   # fall back to git (uses the machine's git credentials)
  timeout 60 git -c credential.helper= -c credential.helper='!gh auth git-credential' \
    clone -q --depth 1 "https://github.com/$REGISTRY.git" "$STATE/registry" >/dev/null 2>&1 \
    && cp "$STATE/registry/skill-packs.txt" "$CENTRAL.new" && got=1
  rm -rf "$STATE/registry"
fi
if [ "$got" = 1 ] && grep -q '|' "$CENTRAL.new"; then
  mv "$CENTRAL.new" "$CENTRAL"
elif [ -f "$CENTRAL" ]; then
  log "could not read $REGISTRY (offline or no access); using the last downloaded list"
else
  log "could not read $REGISTRY and no cached list; nothing to do"
  rm -f "$CENTRAL.new"; exit 0
fi
rm -f "$CENTRAL.new"

# ---------- 2. merge with optional per-repo list (local lines win by name) ----------
EFFECTIVE="$STATE/effective.txt"
python3 - "$CENTRAL" skill-packs.local.txt > "$EFFECTIVE" <<'PY'
import sys, os
def parse(path):
    out = {}
    if not os.path.exists(path): return out
    for line in open(path, encoding="utf-8"):
        s = line.strip()
        if not s or s.startswith("#") or "|" not in s: continue
        cols = [c.strip() for c in s.split("|")]
        cols += [""] * (5 - len(cols))
        name, source, commit, agents, enabled = cols[:5]
        if not name or not source: continue
        out[name] = (name, source, commit, agents.lower(), (enabled or "yes").lower())
    return out
packs = parse(sys.argv[1])
packs.update(parse(sys.argv[2]))          # local file overrides / adds
for p in packs.values():
    print("|".join(p))
PY

# ---------- 3. hash: skip everything if unchanged ----------
HASH=$(cat "$EFFECTIVE" | sha256sum | cut -d' ' -f1)
if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$HASH" ] && [ -n "$(ls -A .agents/skills 2>/dev/null)" ]; then
  log "up to date ($(wc -l < "$EFFECTIVE") packs in list)"; exit 0
fi

command -v npx >/dev/null 2>&1 || { log "npx (Node.js) not found; cannot fetch skill packs"; exit 0; }
export CI=1

# ---------- 4. install each enabled pack that lists gemini or antigravity ----------
# managed.tsv remembers which skill folder came from which pack (pack name <TAB> folder)
MANAGED="$STATE/managed.tsv"; touch "$MANAGED"
NEWMANAGED="$STATE/managed.new"; : > "$NEWMANAGED"
ok=1
while IFS='|' read -r name source commit agents enabled; do
  [ -z "$name" ] && continue
  case "$enabled" in no|false|off|0) continue;; esac
  case ",${agents// /}," in *",gemini,"*|*",antigravity,"*|",,") ;; *) continue;; esac
  owner=$(echo "$source" | cut -d/ -f1); repo=$(echo "$source" | cut -d/ -f2)
  sub=$(echo "$source" | cut -s -d/ -f3-)
  url="https://github.com/$owner/$repo"
  [ -n "$commit" ] && url="$url/tree/$commit"
  [ -n "$sub" ] && url="$url/$sub"
  before=$(ls .agents/skills | sort)
  if timeout 240 npx -y skills add "$url" --skill '*' --agent antigravity gemini-cli -y --copy </dev/null >/dev/null 2>&1; then
    after=$(ls .agents/skills | sort)
    { comm -13 <(echo "$before") <(echo "$after"); awk -F'\t' -v p="$name" '$1==p{print $2}' "$MANAGED"; } \
      | sort -u | sed '/^$/d' | sed "s/^/$name\t/" >> "$NEWMANAGED"
  else
    ok=0; log "could not fetch pack '$name' from $url"
    awk -F'\t' -v p="$name" '$1==p' "$MANAGED" >> "$NEWMANAGED"   # keep old record
  fi
done < "$EFFECTIVE"

# ---------- 5. remove skill folders this script installed earlier whose pack is no longer listed/enabled ----------
if [ "$ok" = 1 ]; then
  cut -f2 "$MANAGED" | sort -u > "$STATE/old.txt"
  cut -f2 "$NEWMANAGED" | sort -u > "$STATE/new.txt"
  for s in $(comm -23 "$STATE/old.txt" "$STATE/new.txt"); do
    [ -n "$s" ] && rm -rf ".agents/skills/$s" && log "removed '$s' (no longer in the list)"
  done
fi
sort -u "$NEWMANAGED" -o "$MANAGED.tmp" && mv "$MANAGED.tmp" "$MANAGED"; rm -f "$NEWMANAGED"
if [ "$ok" = 1 ]; then
  printf '%s' "$HASH" > "$STAMP"
  log "fetched: $(ls .agents/skills | wc -l) skills in .agents/skills/"
else
  rm -f "$STAMP"   # retry next session
  log "some packs failed; will retry next session"
fi
# ---------- 6. Claude Code: link the same skill folders into .claude/skills/ (git-ignored) ----------
# Claude Code reads project skills from .claude/skills/ and follows symlinked folders.
# Only link skills that are not already provided by an enabled Claude plugin (pstack, impeccable),
# so nothing shows up twice. Disable with SKILL_PACKS_CLAUDE_LINKS=0.
if [ "${SKILL_PACKS_CLAUDE_LINKS:-1}" = 1 ]; then
  mkdir -p .claude/skills
  CL="$STATE/claude-links.txt"; touch "$CL"; : > "$STATE/claude-links.new"
  while IFS='|' read -r name source commit agents enabled; do
    [ -z "$name" ] && continue
    case "$enabled" in no|false|off|0) continue;; esac
    case ",${agents// /}," in *",claude,"*|",,") ;; *) continue;; esac
    case "$name" in pstack|impeccable) continue;; esac     # already installed as Claude plugins
    for s in $(awk -F'\t' -v p="$name" '$1==p{print $2}' "$MANAGED"); do
      if [ ! -e ".claude/skills/$s" ] || [ -L ".claude/skills/$s" ]; then
        ln -sfn "../../.agents/skills/$s" ".claude/skills/$s" && echo "$s" >> "$STATE/claude-links.new"
      fi
    done
  done < "$EFFECTIVE"
  for s in $(comm -23 <(sort -u "$CL") <(sort -u "$STATE/claude-links.new")); do
    [ -L ".claude/skills/$s" ] && rm -f ".claude/skills/$s"
  done
  mv "$STATE/claude-links.new" "$CL"
fi

exit 0
