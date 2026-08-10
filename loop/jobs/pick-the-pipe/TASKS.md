# Tasks — Pick the pipe

**This activity does not exist yet.** Build it.

If you find yourself reproducing a growing architecture diagram, a comparison
table, or a staged request trace, stop: those are the three activities that
already exist, and `APL-INT-06` fails on any of them.

---

## 1. Read before building

- `loop/jobs/pick-the-pipe/GOAL.md` — outcomes, the two axes, the six
  mechanisms, what conditional language is required around outages, and what
  is deferred.
- `loop/jobs/pick-the-pipe/CRITERIA.md`.
- `docs/interactive-learning-standard.md` — the Guided Technical
  Apprenticeship, **affordance honesty**, **interaction variety**, and **clear
  language is not the same thing as basic content**. All three are criteria.
- `docs/authoring-an-activity.md`, `LEARNER_COPY_STYLE.md`, `CLAUDE.md`.
- `data/estates/retail-reference.json` — the mechanisms are already facts of
  this estate. Ground the activity in them.

Then the three finished activities, **for conventions only**: the `COPY`
object, the objectives box, cue-then-reason feedback, the three-way marking of
an answered control, the deferred export, `Finish`.

## 2. Decide the representation first

Before any copy, decide how a channel between two systems will be shown, and
be able to say why it makes the difference between mechanisms visible. Write
the reasoning at the top of `activity.js`.

Two things to design in rather than retrofit:

- **Behaviour, not labels.** A learner must be able to run polling and watch
  it find nothing twice before finding something, and run a webhook and watch
  a notification arrive when the change happens. `APL-INT-02` is about
  watching, not reading.
- **Affordance honesty from the start.** Work out which controls exist at each
  stage. Nothing is ever a disabled form control — hide it, or show the value
  as read-only text. `read-the-address` got this wrong, passed review, and a
  human found it immediately.

## 3. Build the folder

```
domains/integration/activities/pick-the-pipe/
├── activity.html      contents of <main> only
├── activity.css       activity-specific styling only
├── activity.js        behaviour
├── copy.js            every learner-facing sentence
├── metadata.json      the canonical record
└── teaching-notes.md  instructor material
```

`domains/integration/` exists as a domain page. `index.html` and
`standalone.html` are generated — never hand-edit them.

**The scenario infrastructure is already built.** Declare
`scenario.type: "pattern-fit"` and use its schema: patterns with `pat-` ids
and a `name`, requirements with `req-` ids carrying `choices` and `fits`.
Declare `minDistinctFits: 3` and `exerciseAllPatterns: true` — this activity's
argument is that there is no single best mechanism, and those two hold it to
that. You do not need to write a checker; `scripts/check-scenario.py` already
has one, and `scripts/test-checks.py` already tests it.

## 4. Get the technical content right

The statements that are easy to write and wrong, each with a criterion:

- "Asynchronous means slower." It means the initiator does not need the
  receiving work to finish in the same interaction.
- Push equated with async, pull with sync. They are separate axes.
- A tidy 2×2 with every mechanism in exactly one cell. Polling is pull and
  usually asynchronous to the business process; a file may be pushed or
  pulled.
- "SOAP is old REST." It is a structured web-service approach with a formal
  contract, and it is in production in real estates.
- "The message is safe." Only if the scenario has established a messaging
  layer that accepted it. Use *may* and *if*.
- Steering a bulk overnight requirement towards an API because APIs feel
  modern.

## 5. Write the copy in `copy.js`

All of it, enforced by `check-copy.py`. Put a header at the top recording the
decisions that are deliberate — every previous activity has one, and every
reviewer has needed it.

## 6. Build and check

```sh
python3 scripts/check-all.py --fix
python3 scripts/check-all.py
```

Write `scripts/test-pick-the-pipe.py` on the model of the three existing
suites, and register it in `scripts/check-all.py`. Put the mechanically
checkable requirements there rather than leaving them to the reviewer: the
absence of the deferred subjects, the conditional language around outages, the
two axes being separately defined, and that no mechanism satisfies every
requirement.

Where behaviour matters — and it does here — drive the real `copy.js` and
`activity.js` against a small DOM, as `scripts/test-read-the-address-run.js`
does. Assert that running polling and running a webhook produce different
sequences, and that an unavailable receiver produces different outcomes per
mechanism.

**Add a browser smoke check.** This activity gates controls by stage, so
`scripts/browser-smoke.py` applies — see `docs/automated-loop.md`. It catches
what string and DOM tests cannot: a control hidden by attribute that an author
`display` rule still renders.

A test that passes the moment you write it is worth checking. Break the thing
it guards and confirm it fails.

## 7. Test what the checks cannot

If a browser is available: walk every state, run each mechanism, run the
outage, reset twice, press the export before and after completion, paste
`standalone.html` twice into one page, tab through every control, and check
320px and 400% zoom.

**If no browser is available, say so and report the walkthrough as
outstanding.** Do not report it as passed. All three previous builders were in
that position and said so; that is the expected answer.

## 8. Report

Which criteria you addressed and how; the representation you chose and why;
what you verified and by what means; what remains outstanding.

Do not report a criterion as addressed because you thought about it.

---

## Status — complete

| Task | State | Where |
| --- | --- | --- |
| 1. Read before building | done | GOAL, CRITERIA, the standard, the copy standard, `docs/authoring-an-activity.md`, `data/estates/retail-reference.json`, and all three finished activities |
| 2. Decide the representation first | done | the reasoning is at the top of `activity.js` and repeated in the markup header |
| 3. Build the folder | done | `domains/integration/activities/pick-the-pipe/` — six authored files, two generated |
| 4. Get the technical content right | done | the six easy-and-wrong statements are listed in the header of `copy.js` and each has a test |
| 5. Write the copy in `copy.js` | done | every learner-facing sentence, with a header recording the deliberate decisions |
| 6. Build and check | done | `scripts/test-pick-the-pipe.py` (249 assertions) and `scripts/test-pick-the-pipe-run.js` (139), registered in `check-all.py`; browser smoke included; five mutations confirmed the guards fire |
| 7. Test what the checks cannot | done | driven in a real browser: every state, every mechanism, the outage, reset twice, the export early and late, two copies on one page, and 320px. Keyboard and screen reader remain outstanding |
| 8. Report | done | in the builder's reply |

### The representation

An **exchange board with a time axis**. The system that holds the information
is always the left lane and the system that wants it is always the right, so
the direction of the first arrow *is* the push/pull axis. A separate column
reports what the system that started can do at the end of each tick — Waiting,
or Carrying on — so sync/async is a second, independent thing to watch. The
middle lane appears only for the two mechanisms that put something between the
systems, and the file-transfer run pushes into it and pulls out of it, which
refutes a tidy grid without any prose.

### Re-verification after the refinement commit

`af80711` refined the activity *after* the review that passed it, so that
commit had not itself been checked against the criteria. This round did that:

- `check-all.py --fix` then `check-all.py` — 14 of 14, exit 0, nothing
  regenerated stale and the working tree unchanged by the rebuild.
- The `pattern-fit` graph resolves and both opt-in constraints are live:
  `minDistinctFits: 3` and `exerciseAllPatterns: true` are declared in
  `copy.js` and enforced by `check-scenario.py`.
- The suites were confirmed non-vacuous by three fresh mutations, each
  reverted: redefining asynchronous as "slower" (caught by the string suite),
  dropping one of polling's four checks (caught by the headless run, 4
  assertions), and rendering the advance button `disabled` (caught by both the
  markup guard and the affordance guard).
- No answer, fit or diagnosis is present in `activity.html` before the learner
  acts; the recap's retrieval check carries no score, total or tally.

### Outstanding

- Keyboard-only operation and a screen-reader pass. The browser walkthrough
  was script-driven, so it exercised the DOM and the cascade but not the
  focus order as a person experiences it, and not any assistive technology.
- A second browser engine. Only Chromium (Edge) is installed here.
