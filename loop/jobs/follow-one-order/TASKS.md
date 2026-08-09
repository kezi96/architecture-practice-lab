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

---

## Status — this run

1. **Inspect** — done. GOAL, CRITERIA, `copy.js`, `activity.js`, `activity.html`,
   `activity.css`, `metadata.json`, `estate-diagram.js`, `activity-kit.css`,
   `artefact-export.js`, `docs/interactive-learning-standard.md`.
2. **Deterministic QA first** — done, green before any change:
   `check-all.py` 12/12, `test-follow-one-order.py` 130/130,
   `test-estate-geometry.js` 244/244.
3. **Preserve what was approved** — no state added, removed or reordered; no
   copy rewritten; no `metadata.json` field touched; the interaction mechanic,
   the diagram, the feedback convention and the artefact are unchanged.
4. **Repair only verified failures** — one failure found and fixed.

   *APL-ACC-02 / APL-ACC-01.* `activity.js` set `button.disabled = true` on a
   rejected choice. A disabled element cannot hold focus, so the browser
   blurred the button the learner had just pressed and moved focus to `<body>`
   — the criterion's stated failure. On a question that deliberately stays
   open, that left a keyboard learner a page of tabbing away from the systems
   they had not tried. Now `aria-disabled="true"`, with a guard against a
   second press. Focus stays on the control they pressed and the next system
   is one Tab away. Existing CSS needed no change: the visual state is keyed on
   `[data-state]`, not `:disabled`.

   Added three regression checks under *A rejected choice keeps the learner's
   place* in `scripts/test-follow-one-order.py`, so the property cannot revert
   silently.

   Considered and deliberately not changed — recorded so the next run does not
   re-open them: APL-INT-01 against states one and five (both read-only by
   approved design; satisfying it literally would mean adding an interaction,
   which GOAL forbids); APL-INT-02 against `EstateDiagram.active()` and the
   resize handler, which redraw without re-tabulating but cannot make the two
   disagree, because the list is derived from `steps` and neither call touches
   `steps`; APL-PED-06 against the lead versus state one, which Layer A already
   asserts.
5. **Rebuild, then re-check** — done. `check-all.py --fix` regenerated
   `standalone.html` only; `index.html` links `activity.js` rather than
   inlining it, so it was already fresh. No other activity's generated output
   moved. `check-all.py` exits 0.
6. **Test what the deterministic checks cannot** — **not run.** This
   environment has no browser and no headless driver (no `chromium`, no
   `firefox`, no `playwright`, no `jsdom`), and installing one is outside the
   operating constraints. The behaviours were verified by reading the code
   paths instead; see the report. A human still needs to walk it in a browser
   before this loses `draft`.
