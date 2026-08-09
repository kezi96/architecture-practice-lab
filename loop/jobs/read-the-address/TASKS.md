# Tasks — Read the address

**Status: built.** Working memory for the build is at the end of this file.

**This activity does not exist yet.** Build it.

This is the first activity built through the loop rather than by hand. The two
that came before it — `follow-one-order` and `who-owns-this-record` — were
built manually and reviewed here as regressions, and they are the calibration
for what good looks like. Read them. Do not copy them.

---

## 1. Read before building

- `loop/jobs/read-the-address/GOAL.md` — outcomes, the five layers, the
  diagnostic shortcut, and what is deferred.
- `loop/jobs/read-the-address/CRITERIA.md` — the standard you are judged
  against.
- `docs/interactive-learning-standard.md` — the Guided Technical
  Apprenticeship, signalling, **interaction variety**, and **clear language is
  not the same thing as basic content**. Both of those last two are criteria
  here.
- `LEARNER_COPY_STYLE.md` and `CLAUDE.md`.
- `docs/authoring-an-activity.md` — the mechanics of a new activity folder.

Then read the two calibrated activities, for the conventions rather than the
mechanic:

- `domains/systems/activities/follow-one-order/` — the state machine, the
  `COPY` convention, the objectives box, the cue-then-reason feedback, the
  three-way marking of an answered control, the deferred export, `Finish`.
- `domains/data/activities/who-owns-this-record/` — the same conventions
  carried by a completely different representation, which is the point.

**Take the conventions. Leave the mechanics.** Reusing the estate diagram or
the comparison table fails `APL-INT-05`.

## 2. Decide the representation first

Before writing copy, decide how a staged request will be shown, and be able to
say why that representation makes a staged failure easier to see than prose
would. A request journey with inspectable stages is the strong direction; if
you choose something else, the reasoning belongs in a comment at the top of the
activity's JavaScript.

Work out early how a stage shows **not reached** as distinct from **failed**.
That distinction is `APL-INT-03` and it is easier to design in than to retrofit.

## 3. Build the folder

```
domains/runtime/activities/read-the-address/
├── activity.html      contents of <main> only
├── activity.css       activity-specific styling only
├── activity.js        behaviour
├── copy.js            every learner-facing sentence
├── metadata.json      the canonical record
└── teaching-notes.md  instructor material
```

`domains/runtime/` exists but has no `activities/` directory yet. This is the
first activity in that domain.

`index.html` and `standalone.html` are generated. Never hand-edit them.

`metadata.json` needs every field `CLAUDE.md` lists, `status: "draft"`, and a
`scenario.type`. The existing types are `question-evidence`, `hop-graph`,
`attribute-authority` and `none`. A staged request trace is not any of the
first three, and `none` exists for activities with no traversable structure —
declaring it here to avoid writing a checker fails `APL-OUT-04`. Adding a type
means a checker in `scripts/check-scenario.py`, an entry in
`SCENARIO_TYPES` in `scripts/aplbuild.py`, and self-tests in
`scripts/test-checks.py`; `attribute-authority` was added the same way and is
the pattern to follow.

## 4. Get the technical content right

The five specific errors that are easy to write and hard to spot afterwards,
each of which has a criterion:

- "DNS connects you to the server." It resolves a name to address information.
- "TLS encrypts the traffic." It establishes a protected connection **and**
  authenticates the server using a certificate.
- Showing an HTTP status for a failure that never reached HTTP.
- Presenting the layers as how networks always behave, rather than as a
  diagnostic aid.
- Explaining a port or connectivity failure as the name not resolving.

The diagnostic shortcut is the most valuable thing in the activity: an HTTP
status is evidence that everything before HTTP already worked. Make it
explicit.

## 5. Write the copy in `copy.js`

Every learner-facing sentence goes in `COPY`, enforced by `check-copy.py`. Put
a header at the top recording the decisions that are deliberate, as both
calibrated activities do — a later reviewer will otherwise read a considered
choice as a defect.

Plain sentences, eleven technical terms, none of them softened. This activity
should read as easily as the first two and contain considerably more.

## 6. Build and check

```sh
python3 scripts/check-all.py --fix
python3 scripts/check-all.py
```

Write a focused test suite, `scripts/test-read-the-address.py`, on the model of
the two existing ones, and register it in `scripts/check-all.py`. It should
hold the teaching decisions that would otherwise erode: the worked trace before
diagnosis, the three stage states, the absence of the deferred subjects, and
the technical statements above.

A test that passes the moment you write it is worth checking. Change the thing
it guards and confirm it fails.

## 7. Test what the checks cannot

If a browser is available: walk every state, send a request at each failure
condition, reset twice, press the export before and after completion, paste
`standalone.html` twice into one page, tab through every control, and check
320px and 400% zoom.

**If no browser is available, say so and report the browser walkthrough as
outstanding.** Do not report it as passed. Both calibrated activities were
built in environments without one and said so; that is the expected answer, not
a failure.

## 8. Report

Which criteria you addressed and how; the representation you chose and why;
what you verified and by what means; what remains outstanding.

Do not report a criterion as addressed because you thought about it.

---

## Working memory — what was built

**1. Read before building** — done. `GOAL.md`, `CRITERIA.md`,
`docs/interactive-learning-standard.md`, `LEARNER_COPY_STYLE.md`, `CLAUDE.md`,
`docs/authoring-an-activity.md`, and both calibrated activities in full
(`follow-one-order`, `who-owns-this-record`).

**2. The representation** — done. A **request trace**: an address in labelled
segments, six settings that decide what happens to it, and five ordered stage
rows that fill in as the request runs. Chosen because a request passing through
fixed stages and stopping at the first failure is a *list*, and because a list
row can say **Not reached** in words — which a picture would have to say in a
shade. Neither the estate diagram nor the comparison table is reused. The
reasoning is recorded at the top of `activity.js` and `activity.html`.

Stage states: `Succeeded` / `Failed` / `Not reached`, plus `Not sent yet`
before any request and `Waiting` while one is in flight. Not-reached is also
drawn as an unfilled row with a dashed rule, so the three are distinguishable
with no colour at all.

**3. The folder** — done.
`domains/runtime/activities/read-the-address/` with `activity.html`,
`activity.css`, `activity.js`, `copy.js`, `metadata.json`,
`teaching-notes.md`. `index.html` and `standalone.html` are generated.

A new scenario type, `request-trace`, was added rather than declaring `none`:
`SCENARIO_TYPES` in `scripts/aplbuild.py`, `check_request_trace` in
`scripts/check-scenario.py`, and eleven self-tests in `scripts/test-checks.py`.
It proves every stage can be made to fail, every state expects a stage that
exists, every choice names a stage that exists, and the conditions are declared
in stage order — which matters because that order *is* the precedence the
activity applies.

**4. Technical content** — done. DNS resolves and contacts nothing; a port
failure is never explained as a name failure; TLS is a protected connection
**and** a certificate checked against the hostname; no status code appears in
any trace that did not reach HTTP; the principle "a status code is evidence" is
its own block; the recap says the model is diagnostic and says where it breaks.
The application stage fails **under a 200**, deliberately — see the header of
`copy.js`.

**5. The copy** — done, all of it in `COPY`, with a header recording the
deliberate decisions: ten states and why, eleven terms, the five sentences that
are easy to write and wrong, and what must not be taught.

**6. Build and check** — `python3 scripts/check-all.py` exits 0.
`scripts/test-read-the-address.py` (156 checks) is registered in
`check-all.py`; it drives `scripts/test-read-the-address-run.js` (105 checks),
which runs the real `copy.js` and `activity.js` against a small DOM and proves
behaviour the source cannot show. Five guards were verified by breaking the
thing they guard and confirming the failure.

**7. Browser walkthrough — OUTSTANDING.** No browser is available in this
environment. The headless run covers the state walk, all six failure
conditions, two faults at once, off-target requests, the challenge, the
artefact in both states, reset twice and two independent copies. It cannot
cover rendering: 320px, 400% zoom, real focus rings, the staggered animation
as seen, or a screen reader.
