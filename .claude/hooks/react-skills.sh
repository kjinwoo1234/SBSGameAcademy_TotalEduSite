#!/usr/bin/env bash
# PreToolUse(Edit|Write): 세션에서 web/ 프론트 파일을 처음 고칠 때 한 번 막고 리액트 스킬을 먼저 읽게 한다.
input=$(cat)
path=$(printf '%s' "$input" | grep -o '"file_path"[[:space:]]*:[[:space:]]*"[^"]*"' | head -1 | sed 's/.*"\([^"]*\)"$/\1/' | tr '\\' '/')
case "$path" in
  */web/*.jsx|*/web/*.js|*/web/*.tsx|*/web/*.ts|*/web/*.css) ;;
  *) exit 0 ;;
esac
sid=$(printf '%s' "$input" | grep -o '"session_id"[[:space:]]*:[[:space:]]*"[^"]*"' | head -1 | sed 's/.*"\([^"]*\)"$/\1/')
state="$(dirname "$0")/.state"
mkdir -p "$state"
marker="$state/${sid:-nosession}"
[ -f "$marker" ] && exit 0
touch "$marker"
# 스킬은 이 레포 옆 JinwooClaudeRules 클론에 있다. 없는 PC에서는 막지 않는다.
root=$(cd "$(dirname "$0")/../.." && { pwd -W 2>/dev/null || pwd; })
skills="$(dirname "$root")/JinwooClaudeRules/plugins/ecc/skills"
[ -d "$skills" ] || exit 0
reason="web/ 수정 전에 리액트 스킬을 먼저 Read로 읽고 따르세요: $skills/react-patterns/SKILL.md, $skills/react-performance/SKILL.md, $skills/react-testing/SKILL.md, $skills/frontend-a11y/SKILL.md . 읽은 뒤 같은 수정을 다시 시도하면 이번 세션에서는 더 막지 않습니다."
printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"%s"}}\n' "$reason"
