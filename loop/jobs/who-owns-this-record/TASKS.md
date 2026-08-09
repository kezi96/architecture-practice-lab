# Tasks — Who owns this record?

**This activity already exists and has passed manual learner review.** These
tasks are for inspecting it and repairing verified criterion failures. They are
not build instructions.

If you find yourself writing a new state, replacing the lineage view, or
turning state six back into a multiple-choice question, stop: you have misread
the job.

---

## 1. Inspect before changing anything

Read, in this order, and change nothing while you do:

- `loop/jobs/who-owns-this-record/GOAL.md` — the four learner outcomes, what is
  deliberately not taught, and the one thing that is load-bearing and looks
  like a mistake.
- `loop/jobs/who-owns-this-record/CRITERIA.md`.
- `domains/data/activities/who-owns-this-record/copy.js` — every learner-facing
  sentence. Its header records which decisions are deliberate, including why
  two systems hold the same stale email.
- `.../activity.js` — the seven-state machine, the comparison table and the
  lineage view.
- `.../activity.html`, `.../activity.css`, `.../metadata.json`,
  `.../teaching-notes.md`.
- `data/estates/retail-reference.json` — the canonical estate. Every claim the
  activity makes about a system resolves against a system's `owns` entry here.
- `docs/interactive-learning-standard.md` — the teaching model, and the
  interaction-variety principle that explains why this activity does not reuse
  the progressive diagram.

Read the comment headers before concluding that something is a defect. Several
record a decision that looks wrong until you know why it was made.

## 2. Run the deterministic QA first

```sh
python3 scripts/check-all.py
python3 scripts/test-who-owns-this-record.py
```

Both must pass before you consider any criterion. If one fails, that failure is
your first and only task until it is fixed.

`check-all.py` includes `check-scenario.py`, which proves the attribute graph
is coherent — no system authoritative for a fact it does not hold, every id
resolving, every attribute examined by a state, and authority genuinely moving
between systems. That is Layer A of CRITERIA.md. Do not re-establish it.

## 3. Preserve what was approved

The seven states, their order and their kinds are settled. So are the copy, the
comparison table, the cause-and-effect lineage interaction, the feedback
convention, the objectives box, the deferred export and the artefact.

Do not:

- add, remove or reorder a state;
- replace either workspace with a different representation;
- make a non-authoritative choice refuse rather than deliver the stale value —
  the delivery is the teaching;
- change the email values so the authoritative one becomes the majority one;
- rewrite copy that no criterion fails;
- refactor a shared component that no criterion implicates;
- change `status`, `version` or `lastUpdated` unless a criterion requires it.

## 4. Repair only verified failures

For each criterion the reviewer reports:

1. Reproduce it. Find the file and line, or the generated output, that
   demonstrates the failure. If you cannot, say so.
2. Make the narrowest change that clears it.
3. Say which criterion the change addresses, and why it is sufficient.

If a reported failure is wrong, say so plainly with the evidence and change
nothing. Arguing with a bad finding is correct behaviour.

Take particular care with `APL-TEC-03`. A reviewer unfamiliar with the design
may report the worked example as inconsistent, because the authoritative value
is held by one system while two others agree with each other. That is the
lesson, not a bug. Point at the GOAL and the copy.js header and change nothing.

Never edit `CRITERIA.md`. The run stops if it changes.

## 5. Rebuild, then re-check

```sh
python3 scripts/check-all.py --fix
python3 scripts/check-all.py
python3 scripts/test-who-owns-this-record.py
```

If you changed `data/estates/retail-reference.json` or anything under
`components/`, confirm the other activities still build and read what was
regenerated. A diff touching an activity you were not working on is either a
legitimate consequence or a mistake, and you should know which.

## 6. Test what the deterministic checks cannot

Before reporting completion:

- open `index.html` and walk all seven states;
- in state six: press the change, confirm one system updates and two do not,
  then **choose a stale source first** and confirm the old address is
  delivered and the question stays open, then choose the authoritative source;
- reset twice, and confirm the email change is undone both times;
- press the export before the recap and after it;
- paste `standalone.html` twice into one page and confirm independence;
- tab through every control, including the lineage buttons, and watch focus;
- check 320px and 400% zoom, where the lineage stacks and the table scrolls
  inside its own region;
- check the console is clean.

## 7. Report

Say: which criteria you addressed; what you changed and where; what you
verified and how; anything you could not reproduce; and anything you left alone
deliberately.

Do not report a criterion as addressed because you looked at it.

---

## Status — regression review complete

**1. Inspect** — done. GOAL, CRITERIA, copy.js, activity.js, activity.html,
activity.css, metadata.json, teaching-notes.md, estate.js,
data/estates/retail-reference.json, test-who-owns-this-record.py and the
sibling `follow-one-order/activity.js` all read before any edit.

**2. Deterministic QA first** — done, before any criterion was considered.
`check-all.py` passed 12/12 and `test-who-owns-this-record.py` passed 106/106
on the unmodified tree. Layer A was therefore not re-established.

**3. Preserve what was approved** — held. Seven states, their order and kinds
are untouched. Neither workspace was replaced. State six still delivers the
stale value rather than refusing. The email values are unchanged, so the
authoritative value is still the minority one. No shared component was
refactored. `status`, `version` and `lastUpdated` are unchanged.

**4. Repair only verified failures** — three found, each reproduced in the
source before it was changed.

| Criterion | Evidence | Change |
| --- | --- | --- |
| APL-ACC-05 | `activity.js` announced the answer and then called `resolveAttribute()`, which announced again; both `{immediate:true}`, so `activity-shell.js:281` wrote the live region twice in one tick and the first message was lost. States four and five. | `resolveAttribute()` gained a `silent` option and returns its sentence; `answer()` emits one message via `announceOutcome()` carrying delivery, reason and resolution. |
| APL-ACC-02 | A rejected choice set `button.disabled = true`, which blurs the pressed control; in the lineage, `drawLineage()` had already detached it via `clear(lineageSources)`. Focus fell to `<body>` either way. | Rejected choices now use `aria-disabled`, the convention `follow-one-order/activity.js:250-267` established for this exact reason. Selecting a source calls the new `markSource()`, updating the live arrow and the consumer in place instead of redrawing; `restoreMarks()` was only needed to survive that redraw and is gone. |
| APL-SCO-01 | `copy.js` state four, `sys-warehouse-bi` feedback: "Every figure in it is as old as its last extract." An extract is a data-movement mechanism, given as the reason the value is old. | Replaced with "A copy can be older than the value it was taken from." `extract` added to the `MECHANISMS` guard in `test-who-owns-this-record.py`, which had missed it. |

Not a defect, deliberately left alone: the worked example's two systems sharing
the stale email (`APL-TEC-03`, see GOAL); the values already differing when
state six opens, which is the premise state three established and cannot be
removed without destroying that example.

**5. Rebuild, then re-check** — done. `check-all.py --fix` then `check-all.py`
exit 0, 12/12. `test-who-owns-this-record.py` 107/107. Regenerated:
`standalone.html` and `data/catalogue.json`. No other activity's output moved.

**6. Test what the deterministic checks cannot** — NOT done. This environment
has no browser, no display and no DOM library, and installing one is outside
the operating constraints. The browser walkthrough in section 6 is outstanding
and is reported as outstanding, not as passed.

---

## Repair cycle 1 — reviewer returned FAIL, three failures, all fixed

| Criterion | Finding | Change |
| --- | --- | --- |
| APL-PED-05 | Rejected-choice feedback said what the chosen system is not responsible for, without naming the responsibility that makes another system the source. Cited the Reporting rejections at states five and six; the same gap was present in all six rejections. | Every rejection now names the owning responsibility and the system that holds it — "The order and its status are owned by the order service, which is what makes it the source for this fact." Six blocks in `copy.js`. |
| APL-TEC-06 | "Reporting holds copies and nothing original" appeared unscoped at states four and six, reading as a claim about reporting platforms generally. | Every rejection's responsibility claim now carries "in this estate". |
| APL-CAU-01 | Entering state six drew the three addresses immediately, so the divergence was on screen before the learner pressed anything. | `drawLineage()` gates the value line on `changed`: before the press each card reads "Value shown after the change" (`COPY.lineage.holdsPending`, muted via `.lineage__value[data-pending]`); the addresses and the Updated/Unchanged tags appear together, as the result of the action. |

The email values themselves are unchanged, so `APL-TEC-03` still holds: two
systems share the stale address and the authoritative source is neither. That
is why `APL-CAU-01` was cleared by deferring the *display* rather than by
making the systems agree — making them agree on arrival would have destroyed
the worked example, and bringing the copies into line would have implied a
refresh mechanism the activity must not teach.

`test-who-owns-this-record.py` gained checks that hold all three in place:
every rejection names a responsibility and is scoped to this estate (12 checks,
driven off the parsed choice list so a new choice is covered automatically),
and the lineage draws no value before the change. 122 checks, 0 failures.
`check-all.py` exits 0.

Section 6 remains outstanding for the same reason as before, and now covers
more: the state-six card sequence and the reworded feedback have not been seen
in a browser.
