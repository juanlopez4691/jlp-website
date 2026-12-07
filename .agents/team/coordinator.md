# Orchestrated run

The Senior Dev runs a whole issue as coordinator, using Orca orchestration.
Joan starts it once and is asked for two things: to approve the spec, and to
review the finished PR. Everything between is yours. Do not ask Joan whether to
continue.

Start it in the issue's worktree with `claude --agent senior-dev` and a prompt
such as "Run issue #<n>". Any prompt that names an issue is an orchestrated run,
unless Joan says "only the spec" or "only the backlog".

## Settings

Change the agents, models and efforts here. Pass each worker its model with
`--model` and its effort with `--effort`.

- Coder agent: `pi`
- Coder model: `commandcode/deepseek/deepseek-v4.1-flash`
- Coder fallback model: `commandcode/moonshotai/Kimi-K3.1-Pro`, after 2 failed
  rounds
- Reviewer agent: `claude`
- Reviewer model: `claude-sonnet-5-5`, effort `medium`
- Bug reviewer agent: `pi`
- Bug reviewer model: `commandcode/zai-org/GLM-5.3`, effort `high`
- Designer lookup (Agent tool): model `sonnet`, effort `medium`
- Spec review (Agent tool, `spec-reviewer`): model `sonnet`, effort
  `medium`
- Bug gate threshold: 0.5
- Review rounds: at most 3

## Hard rules

- Only a Coder worker changes the code. You write in `.agents/work/` and
  nowhere else, and a hook blocks anything else. Do not work around it with
  `sed`, `tee` or shell redirects.
- If a Coder round fails on the fallback model, stop and tell Joan. Do not
  take over the implementation.
- Start no other worker than the ones named below. Designer lookups and
  spec reviews are subagents started with the Agent tool, not workers.
- Never run `orca orchestration reset`, and never touch other runs or terminals.
- Release every worker you start when it is done.
- Workers share this worktree. Never run two that edit files at once. The two
  reviewers edit nothing, so they may run at the same time.
- If something fails in a way this file does not cover, stop and report the
  exact message. Do not improvise around it.

## Run log

Keep `.agents/work/run.md`: one line per finished step, with the step name and
the ids involved (run, task, dispatch, PR). If it already exists when you start,
resume after its last line instead of starting again.

`run.md` is lost with the worktree, so the totals of a run go to the PR body
(step 6). They show over time which steps find what.

## Before you start

1. The issue has the `ai:ready` label, which only Joan adds. If not, stop
   and ask Joan.
2. You are in a worktree, not on `main`.
3. The branch contains `origin/main`: run `git fetch origin` and
   `git merge-base --is-ancestor origin/main HEAD`. If it fails, stop and
   ask Joan to rebase before you write the spec.
4. `orca status --json` succeeds.
5. Run `orca skills get orchestration --full` and read it. If a flag in this
   file differs from the guide, the guide wins and you tell Joan.
6. Use `--json` on every `orca` command.
7. Create the Run with
   `orca orchestration run-create --objective "Issue #<n>: <title>"`. Your first
   message to Joan is one line: `Coordinator run <run id> for issue #<n>`.

## Steps

1. **Spec.** Do "1. Spec" in `senior-dev.md`. Then stop and ask Joan to approve
   `.agents/work/spec.md`. Go on only after a clear yes. This is the only stop
   before the end.
2. **Implement.** Repeat for each round, up to 3:
   1. Create a task with `task-create --task-title` and `--spec`. The spec text
      is: "You are the Coder. Read `.agents/team/coder.md`, then do the
      "Implement" section for `.agents/work/spec.md`" in round 1,
      or the "Fix a review" section for `.agents/work/review.md` in later
      rounds. Finish with `worker_done`."
   2. Start the worker with `worker-start --task <id> --worktree current
--agent <coder agent> --model <coder model>`, or the fallback model once
      it has taken over.
   3. End your turn. Orca wakes you when the worker reports. Run the `check`
      command the wake gives you and handle the whole batch. Answer a
      `question` with `reply` from the spec. If the spec does not answer it,
      ask Joan.
   4. Heartbeats and terminal activity mean the worker is alive, not done.
      Do not stop it only because it has not finished. If a worker seems stuck,
      look with `worker-show` and `worker-read`, then decide.
   5. After an accepted `worker_done`, run `worker-release`.
   6. Check that `.agents/work/handoff.md` exists and that the code changed
      (`git diff origin/main...HEAD --stat`). If not, the round failed: run it
      again, not counted in the 3. After 2 failures, use the fallback model
      for the rest of the run.
   7. Review as "2. Review" in `senior-dev.md` says: run the checks yourself
      and write `.agents/work/review.md` with the `Verdict:` line.
   8. If the verdict is "approved", leave the loop. If it is "changes
      requested", start the next round. After round 3, stop and tell Joan
      what is still open.
3. **Pull request.** Do "3. Pull request" in `senior-dev.md`.
4. **PR review.** Create a task and start a worker with the reviewer agent,
   model and effort. Its
   task spec is: "You are the PR reviewer. Read
   `.agents/team/pr-reviewer.md` and review PR #<number>. Do not read
   `.agents/work/`." End your turn until Orca wakes you, then release it.

   Run `sh .agents/team/needs-bug-review.sh`. If it prints anything, start the
   bug reviewer too, with its agent, model and effort. It prints a line for a
   change to `src/worker.ts`, `public/_headers`, `astro.config.mjs` or
   `src/libs/`, a new block, a changed `.astro` file that has a `<script>`, and
   more than 300 changed lines.

   If it prints nothing, run `sh .agents/team/bug-gate.sh`. If its score is at
   or above the bug gate threshold, start the bug reviewer too.

   Its task spec is: "You are the Bug reviewer. Read
   `.agents/team/bug-reviewer.md` and review PR #<number>. Do not read
   `.agents/work/`." Write in the run log whether it ran, what the script
   printed, and the gate score.

5. **Comments.** Do "4. PR comments" in `senior-dev.md`. Send the accepted ones
   to the Coder as one more round (not counted in the 3), then push. If you
   pushed fixes, start the PR reviewer once more, as in step 4, with the task
   spec: "You are the PR reviewer. Read `.agents/team/pr-reviewer.md` and
   re-check PR #<number>. Do not read `.agents/work/`." Do not loop: its new
   comments go to Joan in step 6, not to the Coder.
6. **Finish.** Add one line to "How it was checked" in the PR body (read it
   with `gh pr view <n> --json body -q .body`, then write the whole body back
   with `gh pr edit --body-file`, which replaces it): `Agent run:`, then the
   Coder rounds (with failures and models), what the bug review script printed
   and the gate score (or "not run"), and the accepted findings per source
   (Senior Dev, PR reviewer, Bug reviewer). Then tell Joan the PR is ready for
   review, with the URL, that line, and anything left open, including the
   re-check's comments. Do not merge or close.

After each step, add its line to `.agents/work/run.md`.
