# Tasks — Follow one order

**This activity already exists and has passed manual learner review.** These
tasks are for inspecting it and repairing verified criterion failures. They are
not build instructions, and nothing here asks you to create the activity.

If you find yourself writing a new state, a new interaction or a new copy
block, stop: you have misread the job.

---

## 1. Inspect before changing anything

Read, in this order, and change nothing while you do:

- `loop/jobs/follow-one-order/GOAL.md` — the four learner outcomes.
- `loop/jobs/follow-one-order/CRITERIA.md` — the standard you will be judged
  against.
- `domains/systems/activities/follow-one-order/copy.js` — every learner-facing
  sentence, and a header explaining which decisions are deliberate.
- `.../activity.js` — the eight-state machine. Its header says why each state
  is the kind it is.
- `.../activity.html`, `.../activity.css`, `.../metadata.json`,
  `.../teaching-notes.md`.
- `components/estate-diagram.js` — the progressive diagram and its routing.
- `docs/interactive-learning-standard.md` — the teaching model.

The comment headers are not decoration. Several record a decision that looks
wrong until you know why it was made. Read them before concluding that
something is a defect.

## 2. Run the deterministic QA first

```sh
python3 scripts/check-all.py
python3 scripts/test-follow-one-order.py
node scripts/test-estate-geometry.js
```

All three must pass before you consider any criterion. If one fails, that
failure is your first and only task until it is fixed — a red build makes every
review judgement unreliable.

These cover Layer A of CRITERIA.md. Do not spend effort re-establishing
anything they already prove.

## 3. Preserve what was approved

The eight states, their order and their kinds are settled. So are the copy, the
feedback convention, the signal markers, the diagram, the objectives box, the
deferred export and the artefact.

Do not:

- add, remove or reorder a state;
- rewrite copy that no criterion fails;
- change the interaction mechanic;
- refactor a shared component that no criterion implicates;
- adjust spacing, wording or naming on taste;
- change `status`, `version` or `lastUpdated` in `metadata.json` unless a
  criterion failure requires it.

## 4. Repair only verified failures

For each criterion the reviewer reports:

1. Reproduce it. Find the file and line, or the generated output, that
   demonstrates the failure. If you cannot, say so — a criterion you cannot
   reproduce is not repaired by changing something plausible nearby.
2. Make the narrowest change that clears it.
3. Say which criterion the change addresses, and why that change is sufficient.

If a reported failure is wrong — the criterion is already met, or the evidence
does not support the claim — say so plainly with the evidence, and change
nothing. Arguing with a bad finding is correct behaviour. Implementing a
change you believe is wrong, to make a review pass, is not.

Never edit `CRITERIA.md`. The run stops if it changes.

## 5. Rebuild, then re-check

Any change to an activity or a shared component makes generated files stale.

```sh
python3 scripts/check-all.py --fix
python3 scripts/check-all.py
python3 scripts/test-follow-one-order.py
node scripts/test-estate-geometry.js
```

If you changed a shared component, confirm the other activities still build:
`check-all.py` covers this, but read what it regenerated. A diff touching an
activity you were not working on is either a legitimate consequence of a shared
change or a mistake, and you should know which.

## 6. Test what the deterministic checks cannot

Before reporting completion:

- open `index.html` and walk all eight states;
- test both choice states, including a rejected choice, and check the question
  stays open;
- reset twice and confirm the activity returns to state one both times;
- press the export before the recap and after it;
- paste `standalone.html` twice into one page and confirm independence;
- tab through every control and watch the focus ring;
- check 320px and 400% zoom;
- check the console is clean.

## 7. Report

Say: which criteria you addressed; what you changed and where; what you
verified and how; anything you could not reproduce; and anything you left
alone deliberately.

Do not report a criterion as addressed because you looked at it.
