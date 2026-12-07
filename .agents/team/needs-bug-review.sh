#!/bin/sh
# Prints why this branch needs the Bug reviewer, one reason a line, or nothing.
# A changed .astro file that has a <script> counts as a changed script.
range=origin/main...HEAD

git diff --name-only "$range" -- src/worker.ts public/_headers astro.config.mjs src/libs/ |
  sed 's/^/risky file: /'
git diff --name-only --diff-filter=A "$range" -- src/components/blocks/ |
  sed 's/^/new block: /'
git diff --name-only --diff-filter=d "$range" -- '*.astro' |
  xargs grep -l '<script' /dev/null | sed 's/^/has a script: /'
lines=$(git diff --numstat "$range" | awk '{ n += $1 + $2 } END { print n + 0 }')
if [ "$lines" -gt 300 ]; then echo "$lines lines changed"; fi
