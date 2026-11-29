#!/usr/bin/env python3
"""Keep the Senior Dev and the Designer writing only where their role allows.

A PreToolUse hook registered in .claude/settings.json for Edit and Write. Exit
code 2 blocks the call and shows the message to the agent. It acts on
agent_type: a session started with `claude --agent <name>`, or that subagent.

- senior-dev: only .agents/work/. The Coder worker changes the code.
- designer: only the design repo and its worktrees (jlp-website-design*).
"""
import json
import os
import sys

ALLOWED_TEMP = ("/tmp/", "/private/tmp/", "/var/folders/", "/private/var/folders/")
PROJECTS = os.path.realpath(os.path.expanduser("~/Projects/personal"))

try:
    data = json.load(sys.stdin)
except Exception:
    sys.exit(0)

agent = data.get("agent_type")
if agent not in ("senior-dev", "designer"):
    sys.exit(0)

path = (data.get("tool_input") or {}).get("file_path") or ""
cwd = data.get("cwd") or os.getcwd()
root = os.environ.get("CLAUDE_PROJECT_DIR") or cwd
if not path:
    sys.exit(0)

full = os.path.realpath(path if os.path.isabs(path) else os.path.join(cwd, path))
if full.startswith(ALLOWED_TEMP):
    sys.exit(0)

if agent == "senior-dev":
    work = os.path.realpath(os.path.join(root, ".agents", "work")) + os.sep
    if full.startswith(work):
        sys.exit(0)
    message = (
        f"Blocked: the Senior Dev only writes in .agents/work/ (tried {path}). "
        "Implementation is done by the Coder worker. Write a task for it instead."
    )
else:
    design = os.path.join(PROJECTS, "jlp-website-design")
    if full.startswith(design + os.sep) or full.startswith(design + "-"):
        sys.exit(0)
    message = (
        f"Blocked: the Designer only writes in the design repo (tried {path}). "
        "Code changes are the Coder's, through the Senior Dev."
    )

print(message, file=sys.stderr)
sys.exit(2)
