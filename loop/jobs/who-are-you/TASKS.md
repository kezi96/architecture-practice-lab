# Tasks — Who are you, and who says so?

Implementation units for `domains/identity/activities/who-are-you/`.

These are units of work, not a design. Where a unit says *decide*, decide —
do not wait to be told, and record what you decided and why in the file it
belongs to.

---

## 1. Read before building

- `docs/interactive-learning-standard.md` in full. It is the standard, and the
  sections on concrete technical language, nutshell definitions, defined terms
  on screen, explain once, and rhetorical questions are the ones this activity
  is most likely to breach.
- `LEARNER_COPY_STYLE.md`.
- `docs/accessibility.md`.
- `docs/authoring-an-activity.md`.
- The four finished activities, for conventions and for the quality bar. Read
  `pick-the-pipe/copy.js` top to bottom: it is the closest calibration for
  language, key terms and recap, and its header records the mistakes it was
  corrected out of.
- `data/estates/retail-reference.json`, especially `sys-idp`.

## 2. Choose the representation

Decide how an identity flow is drawn so that *where a decision happens* is
visible rather than asserted. Three parties and a protected action; evidence
that moves; application state that changes.

Write the decision into the header of `activity.html` — what shape the concept
has, what representation that implies, and what you rejected. The four
finished activities all do this and it is how the reviewer judges whether the
mechanic was chosen or inherited.

Constraints: no ES modules; ES5 in the activity; no framework; works over
`file://`; works at 320px; honours `prefers-reduced-motion`; the moving parts
are `aria-hidden` only if an equivalent in reading order carries everything
they show.

## 3. Declare the scenario

`metadata.json` declares `scenario.type: "identity-flow"`, added to shared
validation in commit `d19543c` specifically so this build would not have to
invent one. Model the flow as actors, ordered steps and outcomes:

- `act-` ids with a `name`, one per party;
- `step-` ids in flow order, each with the `actor` performing it, a `to` where
  something moves between parties, and a `kind`;
- `out-` ids declaring `stopsAt` (a step id, or `null` for a flow that runs to
  the end) and `result` (`allowed` or `denied`);
- states declaring which outcome they expect.

Read the docstring of `check_identity_flow` in `scripts/check-scenario.py`
before writing the data. Note the one rule it enforces and the one it refuses
to: a flow that stops part-way cannot report `allowed`, and getting past the
step that authenticates implies nothing at all about being allowed anything.

**Declare the opt-in constraints this activity's argument depends on.** At
minimum `requireKinds` covering the authentication and the authorisation
steps, so that the two decisions cannot silently collapse into one. Consider
`requireDistinctStops` if the activity's point is that a flow can stop in more
than one place. Do not declare an opt-in you do not need.

If you change `scripts/check-scenario.py` or `scripts/test-checks.py` during
this run, say so plainly here: that is a change to shared validation, and the
reviewer is scoped to see it.

## 4. Build the states

The shape is in `GOAL.md`. Per state, decide what the learner does, what
changes as a result, and the one thing the explanation adds that the flow did
not already show.

Hold the line the calibration work established: the visual **shows**, the
status and any transcript **carry the state and stand as the text
equivalent**, and the explanation **names the principle**. Never all three
saying the same thing.

Specific content this activity has to get right:

- The three terms are distinguished on one concrete case before any flow runs.
- The first sign-in the learner sees **succeeds**, and is watched rather than
  predicted.
- Signed in, then refused a protected action — with authentication visibly
  successful in both the allowed and the refused case. That contrast is the
  activity's centre.
- A sign-in that fails at the identity provider, stopping **before** the
  application has an identity at all.
- Only then, diagnosis: given an incident, is this authentication or
  authorisation? Support reduces across these.
- Where sign-in should live: every application holding its own staff passwords
  against applications relying on the organisation's identity provider. Show
  the advantages in this estate — one authentication authority, applications
  not each managing the same password, sign-in policy applied in one place.
  Do not present central identity as universally mandatory.

## 5. Terminology

Use `components/term-tip.js`. A term listed in a visible key-terms block on a
screen must not also carry a tooltip on that screen — the component takes the
already-visible keys and renders those as plain bold. Nothing a learner must
do may live only in a definition.

Decide which terms are introduced on which state. Do not put all eight on one
screen.

## 6. Recap and retrieval

A compact reference the learner can read at the end: the terms, and the flow
in order. Decide the layout from what identity needs — do not copy Pick the
pipe's two-column recap because it exists.

A short retrieval check only if it adds something beyond the recap. If you
build one: four or five questions, one at a time, immediate one-sentence
technical feedback, **no score, no total, no badge**, and the fitting answer
must not always be the first option. Author the distribution; never shuffle at
runtime.

## 7. Artefact

Decide what is worth taking away, register it with
`components/artefact-export.js`, and make it read only the learner's own work.
It must refuse before the activity is finished and say what is missing.

## 8. Tests

- `scripts/test-who-are-you.py` — the teaching and technical decisions, read
  from source. Model it on `scripts/test-pick-the-pipe.py`, including its
  guards against sentences the activity must never contain.
- `scripts/test-who-are-you-run.js` — a headless run of the real behaviour.
  Walk the whole state machine and prove no state is a dead end, that the
  progress count is truthful, that reset is deterministic twice, that two
  copies on one page stay independent, and that nothing about an outcome is
  in the document before the learner acts.
- Register the Python suite in `scripts/check-all.py`.
- Use `scripts/browser-smoke.py` for what only an engine can answer. It
  supports `--click`, `--width` and `--no-overflow`; a 320px run after
  something has moved is the check that caught a real defect last time.

Deterministic tests carry mechanical properties. Judgement belongs to
`CRITERIA.md` — do not try to automate taste.

## 9. Security accuracy

The activity must never state or imply:

- that authentication proves a party absolutely is who they claim to be;
- that a token is an encrypted password, or a password replacement;
- that a token automatically carries permissions;
- that the identity provider decides what each application allows;
- that a successful sign-in means access should be granted;
- that single sign-on means one password is sent to every application.

Write the ones you are most likely to slip into as an explicit list in the
header of `copy.js`, the way `pick-the-pipe/copy.js` records its six.

## 10. Before reporting complete

Open it over `file://`. Walk every state. Test reset twice, the artefact in
both states, keyboard-only operation, 320px and 400% zoom, reduced motion, and
paste `standalone.html` twice into one page. Check the console. Run
`python3 scripts/check-all.py` and report the result.

## Outstanding

- Keyboard-only and screen-reader passes are a human job. The browser smoke
  layer sees the cascade; it does not see a reader.
