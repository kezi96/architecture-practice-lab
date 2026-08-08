# The automated build and review loop

Claude Code builds. The repository's own checks run. Codex reviews the result
independently. Claude repairs what the review found. That repeats until the
review passes or the loop stops and asks for you.

The two models never see each other's conversation. They communicate through
files in the repository root, so you can read the whole exchange afterwards.

## Starting it

```sh
herdr                        # start the Herdr session
```

Then, **in a Herdr pane**, from the repository root:

```sh
bash loop/run-loop.sh
```

The loop refuses to start outside Herdr, because it drives Herdr panes. It
also refuses to start if `codex` is not logged in — fix that with
`codex login --device-auth`.

To check everything is ready without starting any agent:

```sh
APL_DRY_RUN=1 bash loop/run-loop.sh
```

To check the orchestrator itself still behaves — every terminal state, the
review contract, the guards — run its regression tests. They use a throwaway
repository and stub agents, so nothing starts and no tokens are spent:

```sh
bash loop/selftest.sh
```

Useful knobs, all optional:

```sh
APL_MAX_CYCLES=3             # repair cycles before stopping (default 5)
APL_QA_REPAIR_ATTEMPTS=2     # QA repair attempts per cycle (default 2)
APL_SCOPE="components/x.js"  # extra paths the reviewer must look at
```

## Watching it

The loop creates one workspace, labelled `apl-loop`, with two panes:

- **builder** — Claude Code, running for the whole run so it keeps context
- **reviewer / QA** — `check-all.py`, then a fresh Codex process each cycle

Attach with `herdr` and watch. From outside, read a pane directly:

```sh
herdr pane read <pane-id> --source recent-unwrapped --lines 200
```

The loop prints its workspace and pane IDs when it starts, and again whenever
it stops for you.

## Where things are

| What | Where |
| --- | --- |
| What the build is for | `GOAL.md` |
| Implementation units | `TASKS.md` |
| The review standard | `CRITERIA.md` |
| The review, readable | `REVIEW.md` |
| The review, machine-readable | `REVIEW.json` |
| Audit trail | `loop/.run/audit.jsonl` |
| QA logs, reviewer logs, prompts | `loop/.run/` |

`REVIEW.md` is generated from `REVIEW.json`. Do not edit it — edit nothing and
re-run instead. `loop/.run/` is scratch and is not committed.

## What PASS means

Every criterion in `CRITERIA.md` passed an independent review, and
`python3 scripts/check-all.py` exited 0 immediately before committing. The
loop then makes **one** local commit. It never pushes.

PASS does not mean the activity has been used by a human. Open it, click it,
and read it before you believe it.

## When it stops for you

Any state other than PASS leaves the working tree exactly as it is, commits
nothing, and prints the pane IDs.

| State | What happened | What to do |
| --- | --- | --- |
| `MAX_LOOPS_REACHED` | Cycles ran out without a PASS | Read `REVIEW.md`. Decide whether the criteria or the approach is wrong |
| `NO_PROGRESS` | The same failures survived repeated repairs | The builder cannot fix this by itself. Read `REVIEW.md` and intervene |
| `BUILDER_BLOCKED` | Claude is waiting for a human, or settled in an unrecognised state | Attach to the builder pane and look |
| `REVIEWER_BLOCKED` | Codex failed, timed out, or returned something that is not a valid review | Read `loop/.run/review-*.log` and `loop/.run/validate-*.txt` |
| `QA_FAILURE_UNRESOLVED` | `check-all.py` still fails after its repair attempts | Read the QA log named in the message |
| `CRITERIA_CHANGED` | `CRITERIA.md` changed mid-run | Nothing may weaken the standard during a run. Check `git diff CRITERIA.md` |
| `REVIEWER_MUTATED_IMPLEMENTATION` | The reviewer changed something it may not | Should be impossible — the reviewer is sandboxed read-only. Treat as a bug and inspect `git status` |
| `HERDR_AGENT_ERROR` | Herdr could not start or drive an agent | Check `herdr status` and the pane |

Nothing is silently repaired and nothing is rolled back, so the evidence is
still there when you look.

## Resuming after you intervene

There is no resume. Fix what you found, then run `bash loop/run-loop.sh`
again — it re-reads the control files, re-hashes `CRITERIA.md` and starts a
fresh run from the current working tree. Your changes are the starting point.

If a previous run left a workspace behind, close it first:

```sh
herdr workspace list
herdr workspace close <workspace-id>
```

`REVIEW.md` and `REVIEW.json` from the previous run are overwritten by the
next review. Copy them elsewhere first if you want to keep them.

## About the builder's permissions

The automated builder runs as `claude --dangerously-skip-permissions`, so it
does not stop to ask about routine actions in an unattended run. **This applies
only to the Claude Code instance Herdr starts inside this loop.** Your normal
interactive Claude Code configuration is untouched, and nothing in this
repository changes it.

On first use, Claude Code shows a one-time consent dialog for that mode. Herdr
reports the agent as idle while the dialog is up, so the loop detects it by
pane content and answers it before sending any work.

The builder is constrained by instruction rather than by sandbox: repository
only, no pushes, no `sudo`, no package installs, no edits to
`../open-psychology-interactives`, no edits to `CRITERIA.md`, and stop when
blocked. The reviewer, by contrast, is constrained structurally — it runs in
Codex's read-only sandbox and physically cannot write to the repository. The
loop also compares repository state either side of each review as a backstop.
