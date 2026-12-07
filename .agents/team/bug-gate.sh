#!/bin/sh
# Prints Jev's probability (0 to 1) that the branch could break the site for a
# visitor, or nothing if the call fails. Usage: bug-gate.sh [git diff range]
range=${1:-origin/main...HEAD}
# Claude Code's shell may not load the profile that sets the key.
[ -n "$CMD_API_KEY" ] || CMD_API_KEY=$(zsh -ic 'printf %s "$CMD_API_KEY"' 2>/dev/null)
[ -n "$CMD_API_KEY" ] || exit 0
# Lockfiles are long and say nothing about behaviour; the cap keeps the request
# under Jev's 64K-token limit.
diff=$(git diff "$range" -- . ':!bun.lock' | head -c 60000)
[ -n "$diff" ] || exit 0
jq -n --arg s "$diff" '{model:"typesafe/jev",state:$s,questions:{bug:{type:"noul",
  instructions:"Could this code change break behaviour for a visitor of the website: logic, accessibility, keyboard and focus, print, reduced motion, either language, or JavaScript off?",
  criteria:{"true":"It changes runtime behaviour, markup, styles or content a visitor relies on, in a way that could plausibly break",
            "false":"Only docs, agent instructions, comments, formatting, tests or tooling, or no plausible visitor-facing failure"}}}}' |
  curl -sf --max-time 30 https://api.commandcode.ai/provider/v1/systemone \
    -H "Authorization: Bearer $CMD_API_KEY" -H 'Content-Type: application/json' -d @- |
  jq -r '.answers.bug.noul // empty' 2>/dev/null
exit 0
