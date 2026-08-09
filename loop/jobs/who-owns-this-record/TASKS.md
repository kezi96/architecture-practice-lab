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
