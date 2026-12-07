# Agent team

Five roles, one worktree per PR (see "Workflow" in `AGENTS.md`). These files
are the source of truth for each role. `.claude/agents/` only points at
them, except `spec-reviewer`, a short read-only helper of the Senior Dev.

| Role         | Harness                  | Start with                  | Job                    |
| ------------ | ------------------------ | --------------------------- | ---------------------- |
| Senior Dev   | Claude Code              | `claude --agent senior-dev` | Spec, review, draft PR |
| Coder        | Pi, a Command Code model | started by the Senior Dev   | Implement and commit   |
| PR reviewer  | Claude Code              | started by the Senior Dev   | Cold review of the PR  |
| Bug reviewer | Pi, a Command Code model | started by the Senior Dev   | Bug hunt, complex PRs  |
| Designer     | Claude Code              | `claude --agent designer`   | Penpot and design docs |

Opening the PR is part of the Senior Dev role. The Senior Dev also does any web
research. On request, it also plans the backlog with the `backlog` skill: it proposes a
list of GitHub issues and creates them only after Joan approves the list. Neither
has a separate agent.

The Designer is the only role that changes the Penpot file. Joan starts it for a
design change, which it makes in Penpot and then in the design repo, through a
draft PR there. The Senior Dev starts it as a subagent to ask what the design
says, and then it changes nothing.

## Work files

The roles hand work to each other through files in `.agents/work/`. They are
git-ignored and live in one worktree only:

- `spec.md`: written by the Senior Dev, read by the Coder.
- `handoff.md`: written by the Coder when it stops, read by the Senior Dev.
- `review.md`: written by the Senior Dev, read by the Coder.

Templates are in `.agents/templates/`. Anything that should outlive the PR (a
rule, a convention, a decision) goes into `AGENTS.md` or the design repo, in
the same PR as the code. The Senior Dev asks the Coder for the `AGENTS.md`
change as a review finding and lists it in the PR body for Joan. It never edits
`AGENTS.md` itself. Design repo changes go to Joan, who starts the Designer.

## Flow

`coordinator.md` is the flow. Joan approves the spec and merges the PR; the
Senior Dev runs everything between. To review any PR alone, start
`claude --agent pr-reviewer` with its number.

## Rules for every role

- `AGENTS.md` applies in full. Claude and Pi load it on their own: do not read
  it again.
- Only Joan merges or closes a PR. Nobody uses `--no-verify`.
- Do not read or print `.env`.
- Stop and ask Joan when the design or the spec does not answer something.
  Do not guess.

The role hook and the tool lists in `.claude/agents/` hold only in
`claude --agent` sessions, and `.claude/settings.json` only in Claude. The Pi
roles (Coder, Bug reviewer) keep their limits by instruction.

## Models

Orca workers and the subagents (Designer lookup, spec review) use the "Settings"
of `coordinator.md`. A session Joan starts with `claude --agent <role>` uses
`.claude/agents/<role>.md` instead; keep the PR reviewer, which runs both ways,
the same in both. Pi model ids come from `pi model`. The `commandcode/` ones use
the Command Code GOAT subscription, set up as a custom provider in the global Pi
harness config. `bug-gate.sh` calls Jev with `CMD_API_KEY` from the shell profile.
