# Agent team

Five roles, one worktree per PR (see "Workflow" in `AGENTS.md`). These files
are the source of truth for each role. `.claude/agents/` only points at
them. To run a whole issue with one command, see `coordinator.md`.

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

1. Joan creates the worktree and starts the Senior Dev with a brief (a prompt,
   or a GitHub or Linear issue).
2. The Senior Dev writes `spec.md`. Joan answers its open questions.
3. The Coder implements: code, checks, commits, `handoff.md`.
4. The Senior Dev reviews and writes `review.md`. If changes are requested, the
   Coder fixes the findings. Repeat, at most 3 rounds, then Joan decides.
5. When the review is approved and the checks pass, the Senior Dev pushes the
   branch and opens a draft PR with `gh`.
6. The PR reviewer reads the PR cold and comments on GitHub. On a complex PR
   (see step 4 of `coordinator.md`), the Bug reviewer hunts for bugs too.
7. The Senior Dev triages each comment in `review.md` (accept or reject, with a
   reason). The Coder fixes the accepted ones. The Senior Dev pushes.
8. The PR reviewer reports that the PR is ready. Joan reviews and merges.

## Rules for every role

- `AGENTS.md` applies in full.
- Only Joan merges or closes a PR. Nobody uses `--no-verify`.
- Do not read or print `.env`.
- Stop and ask Joan when the design or the spec does not answer something.
  Do not guess.

## Models

Every agent, model and effort is listed in the "Settings" of `coordinator.md`.
Orca workers use those lines. Sessions started with `claude --agent <role>` read
`.claude/agents/<role>.md`, which must match. The model id comes from
`pi model`. The `commandcode/` ones use the Command Code GOAT subscription,
set up as a custom provider in the global Pi harness config.
