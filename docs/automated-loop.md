# The automated build and review loop

Claude Code builds. The repository's own checks run. Codex reviews the result
independently. Claude repairs what the review found. That repeats until the
review passes or the loop stops and asks for you.

The two models never see each other's conversation. They communicate through
files under `loop/jobs/<activity-slug>/`, so you can read the whole exchange
afterwards.

## Starting it

```sh
herdr                        # start the Herdr session
```

Then, **in a Herdr pane**, from the repository root:

```sh
APL_JOB=<activity-slug> bash loop/run-loop.sh
```

Every run names the activity it is building. `APL_JOB` selects a directory
under `loop/jobs/`, and that job supplies the goal, the tasks and the review
standard. Run it without `APL_JOB` and it lists the jobs that exist.

The loop refuses to start outside Herdr, because it drives Herdr panes. It
also refuses to start if `codex` is not logged in — fix that with
`codex login --device-auth`.

To check everything is ready without starting any agent:

```sh
APL_JOB=<activity-slug> APL_DRY_RUN=1 bash loop/run-loop.sh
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
APL_SCOPE="components/x.js"  # extra paths, on top of the job's scope.txt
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

One directory per activity, under `loop/jobs/<activity-slug>/`:

| What | Where |
| --- | --- |
| What the build is for | `loop/jobs/<slug>/GOAL.md` |
| Implementation units | `loop/jobs/<slug>/TASKS.md` |
| The review standard | `loop/jobs/<slug>/CRITERIA.md` |
| Paths the reviewer must see | `loop/jobs/<slug>/scope.txt` (optional) |
| The review, readable | `loop/jobs/<slug>/REVIEW.md` |
| The review, machine-readable | `loop/jobs/<slug>/REVIEW.json` |
| Starting point for a new standard | `loop/criteria-template.md` |
| Audit trail | `loop/.run/audit.jsonl` |
| QA logs, reviewer logs, prompts | `loop/.run/` |

Each activity keeps its own criteria and its own last review permanently, so
building a new activity never overwrites the standard an earlier one was judged
against. Starting a new activity means creating a new job directory with a
`GOAL.md`, a `TASKS.md` and a self-contained `CRITERIA.md`.

`REVIEW.md` is generated from `REVIEW.json`. Do not edit it — edit nothing and
re-run instead. `loop/.run/` is scratch and is not committed.

## What PASS means

Every criterion in the job's `CRITERIA.md` passed an independent review, and
`python3 scripts/check-all.py` exited 0 immediately before committing. The
loop then makes **one** local commit. It never pushes.

PASS does not mean the activity has been used by a human. Open it, click it,
and read it before you believe it.

### The browser smoke layer

`scripts/browser-smoke.py` loads a generated `index.html` in a browser that is
**already installed** — under WSL, the Windows Edge or Chrome you use anyway —
and reports what actually rendered:

```sh
python3 scripts/browser-smoke.py domains/<d>/activities/<slug>/index.html \
    --visible '[data-hook="scenario"]' \
    --hidden  '[data-hook="send"]' \
    --forbid  'select[disabled]'
```

Nothing is installed to make this work. No Playwright, no Chromium download,
no Selenium. It skips with a `SKIP` line when no browser is present, so the
deterministic build never gains a dependency it cannot satisfy.

It exists because string and DOM-shaped tests cannot see the cascade. *Read
the address* hid a control with the `hidden` attribute while `.button` gave it
`display: inline-flex`; any author `display` beats the user-agent `[hidden]`
rule, so the control was still on screen and every test passed. The four
things worth asserting with it:

- something hidden by attribute is actually not rendered;
- something expected to be absent is absent;
- the page's JavaScript ran at all — if it did not, every assertion fails
  together, which is the signature;
- no learner-facing control is offered inert.

**Where an activity gates controls by stage, its focused suite should include
this check.** *Read the address* does; it is three seconds and it catches a
class of defect nothing else here can.

**It does not replace anything.** One load, a wait, and a read — there are no
clicks. Behaviour still belongs in the activity's headless JavaScript suite,
and judgement still belongs to a person.

### Automated PASS is not human acceptance

This is a rule, not a caution, and it was learned the hard way.

*Read the address* passed a full build and review with zero findings and
opened with a row of dropdowns the learner could not move. The pedagogy was
right — a worked example before diagnosis — but the interface said "configure
me" and then refused. The first human to open it thought it was broken.

Neither the builder nor the reviewer could have caught it. Both read source,
and in the source it looks correct and even considerate: the controls carry a
note explaining when they open. It is only wrong when you are the person
sitting in front of it, and no criterion said so, because nobody had thought
to write one until a human met it.

So, until further notice:

**Every NEW interaction pattern gets a real-browser spot check before we
build on it.** Not every activity — a fifth activity reusing a mechanic that
has already been walked does not need it again. But the first time a pattern
appears, somebody opens it in a browser and uses it.

An **established** pattern can lean on automated review heavily — a fifth
activity reusing a mechanic that has already been walked does not need walking
again. A **new** pattern gets a person in front of it once, before we build on
it. That is the whole rule; it is not a mandatory manual QA cycle for every
activity.

The loop is still worth running. It removes most of the work and it catches
things a human reading quickly will not. It cannot tell you how a page feels
to arrive at, and it will keep passing anything the criteria did not think to
forbid. When a spot check does find something, the fix goes in twice: into the
activity, and into the criteria or the standard, so the next build cannot
repeat it.

## What a run costs, and what we are not doing about it yet

Coarse stage timings, from `loop/.run/audit.jsonl`:

| Run | Total | Initial builder | Repairs | Review | Cycles |
| --- | --- | --- | --- | --- | --- |
| follow-one-order (regression) | 9.3 min | 7.4 | 0 | 1.1 | 1 |
| who-owns-this-record (regression) | 18.9 min | 8.8 | 8.3 | 2.1 | 2 |
| read-the-address (**greenfield**) | 41.8 min | **39.6** | 0 | 1.3 | 1 |

The greenfield builder is 95% of its run. Everything else is noise:
orchestration was under a minute in total, deterministic QA was seconds, and
the independent review of **25 criteria took 80 seconds**.

Two conclusions follow, and one does not.

**Criteria count is not a cost.** At 80 seconds a criterion is close to free,
and the affordance defect got through because no criterion covered it, not
because there were too many. Do not trim a criteria list to make a run faster.
Keep mechanically checkable requirements in deterministic tests where they
belong, and judgement in `CRITERIA.md`, but do not chase a number.

**Splitting the builder into two jobs is an open question, not a decision.**
The obvious candidate is separating the activity from its test suite — the two
test files were 1,152 of 4,394 hand-written lines, written last, when context
is largest. It might halve the longest phase. It might also just move the
time. **One greenfield run is one data point, and we are not restructuring the
loop on it.**

So: collect the same coarse timings for **the next two greenfield builds**.
They are already recorded — `stage=builder-start` to `stage=builder cycle=0`
is the initial build, `duration_s` on each `review` record is the review, and
the gap between consecutive `builder` records is a repair. With three runs we
can see whether 40 minutes is what greenfield costs or what this one cost.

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
| `CRITERIA_CHANGED` | The job's `CRITERIA.md` changed mid-run | Nothing may weaken the standard during a run. Check `git diff loop/jobs/<slug>/CRITERIA.md` |
| `REVIEWER_MUTATED_IMPLEMENTATION` | The reviewer changed something it may not | Should be impossible — the reviewer is sandboxed read-only. Treat as a bug and inspect `git status` |
| `HERDR_AGENT_ERROR` | Herdr could not start or drive an agent | Check `herdr status` and the pane |

Nothing is silently repaired and nothing is rolled back, so the evidence is
still there when you look.

## Resuming after you intervene

There is no resume. Fix what you found, then run the loop
again — it re-reads the control files, re-hashes `CRITERIA.md` and starts a
fresh run from the current working tree. Your changes are the starting point.

If a previous run left a workspace behind, close it first:

```sh
herdr workspace list
herdr workspace close <workspace-id>
```

A job's `REVIEW.md` and `REVIEW.json` are overwritten by the next review **of
that job**. Other jobs are untouched.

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
`../open-psychology-interactives`, no edits to the criteria file, and stop when
blocked. The reviewer, by contrast, is constrained structurally — it runs in
Codex's read-only sandbox and physically cannot write to the repository. The
loop also compares repository state either side of each review as a backstop.
