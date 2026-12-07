#!/bin/sh
# Runs the checks in the app container. Prints one line when all pass, or the
# end of the first failing check's output, so agents read only what matters.
cd "$(git rev-parse --show-toplevel)" || exit 1

if ! docker compose ps --status running --services 2>/dev/null | grep -qx app; then
  echo "The app container is not running. Start it with: rift up"
  exit 1
fi

for check in lint format:check check build; do
  if ! out=$(docker compose exec -T app bun run "$check" 2>&1); then
    echo "$check failed:"
    echo "$out" | tail -60
    exit 1
  fi
done
echo "All checks pass: lint, format:check, check, build (with test)."
