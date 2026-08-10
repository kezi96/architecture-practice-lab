# Tasks — Who are you, and who says so?

Implementation units for `domains/identity/activities/who-are-you/`.

These are units of work, not a design. Where a unit says *decide*, decide —
do not wait to be told, and record what you decided and why in the file it
belongs to.

**Status: all units complete.** `python3 scripts/check-all.py` exits 0 with 15
checks, including the new `test-who-are-you.py`. Files created:

```
domains/identity/activities/who-are-you/
├── activity.html      ← authored (header records the representation decision)
├── activity.css       ← authored
├── activity.js        ← authored
├── copy.js            ← authored (header records the six wrong sentences)
├── metadata.json      ← authored
├── teaching-notes.md  ← authored
├── index.html         GENERATED
└── standalone.html    GENERATED
scripts/test-who-are-you.py       ← authored, registered in check-all.py
scripts/test-who-are-you-run.js   ← authored
```

`scripts/check-all.py` gained one line: the new Python suite. Nothing else
outside the activity folder was changed.

---

## Repair cycle 1 — the four findings, and what changed

**APL-INT-05, answered controls disabled rather than absent.** Every
`disabled = true` is gone, and so is every `aria-disabled`. A classification
that has been answered keeps its mark and stays pressable, so pressing it again
re-reads its reason; only the first correct press settles the state, records the
diagnosis or offers the route onward. The quick check does the same, and reading
why another option does not fit is the useful half of retrieval practice.
The run control in flight is marked `data-running` and no longer dimmed:
`runFlow()` already ignored the press, the live region already said "Running.",
and the attribute is now only for the cursor.

**APL-LAN-02, terms on the opening state before anything defines them.** Three
changes, one rule. The two party cards in play lost every technical word —
"with one staff account" and "No session." are gone. The on-screen objectives
now state the capability rather than the vocabulary, which removes
*authentication* and *authorisation* from a block that is visible from the first
moment and is a better objective anyway. And the identity provider's card, whose
heading *is* one of the eight terms, is no longer on the board until state
three, which is the state that defines it — and which is also the state where
the expenses application turns out not to be able to answer the first question
itself, so the third column arriving there is the point being made rather than a
workaround. `metadata.json`, the teaching notes and both file headers say so.

**APL-LAN-03 and APL-LAN-05, state two saying the same thing twice and then
three times.** The revealed rows now put the three words on the concrete case
and name which is which; the key-terms block under the workspace is the only
place they are defined; and the feedback afterwards no longer restates them one
abstraction higher. It adds the one structural thing neither of the other two
says — the third question cannot be answered until the first has been — and
sends the learner into the flow.

Two things came out of the repair that were not in the findings. The panel body
on state two now names the three words instead of opening with "these three",
which had no antecedent. And `[data-activity] [hidden]` was losing to
`[data-activity] .party` at equal specificity, so a party card hidden by
attribute went on being drawn; the attribute is now repeated to take the rule to
(0,3,0). The DOM tests could not see that — the cascade is exactly what they do
not run — and `scripts/browser-smoke.py` caught it.

Both suites were extended rather than relaxed: 141 headless assertions and 295
Python ones, including a source-level check that none of the eight terms appears
in anything on screen before the state that defines it, and a rendered check of
the same thing in a real engine.

## Repair cycle 2 — the one finding

**APL-LAN-04, a compressed rhetorical fragment as a title.** State eight was
called "And this one", which means nothing on its own: a title that works only
if you have just read the one before it is leaning on conversation, and a
learner coming back to the screen after a break gets nothing from it. It is now
"A second ticket, and the run that matches it" — the incident and the task, both
named. The body no longer opens by repeating "A second ticket" and points at the
ticket on the screen instead.

The Python suite now extracts all ten titles and holds every one of them to the
same rule: no title may open with a conjunction that refers back, and none may
be shorter than three words. That is mechanical rather than a matter of taste,
which is the only kind of guard worth adding here.

## Repair cycle 3 — the one finding

**APL-INT-05, the Run control doing nothing while a flow fills in.** `runFlow()`
returned early on `running`, so for the two and a half seconds a staggered run
takes, a visible control had no effect. It is now live throughout: a press while
the board is still drawing starts the flow again from the top, with whatever the
settings say at that moment. That is what "Run the flow" already promised, so
the label needed no change, and `stopClock()` cancels the one outstanding timer
so the interrupted chain cannot resume underneath the new one.

The guard was hiding a real defect as well as breaking the criterion: change a
setting halfway through a run, press Run, and the press was swallowed while the
board went on to finish drawing the *previous* settings' result. That is now
impossible.

The `running` flag, the `data-running` attribute and its `cursor: progress` rule
are all gone, because nothing needs them once presses are not ignored — the
board filling in row by row is the signal that a run is under way, and the live
region says "Running." as well.

Proving it needed a genuine mid-run moment, which immediate timers cannot
produce, so `makeInstance` gained a `manualTimers` option: timers queue instead
of firing, `clearTimeout` really removes them, and the suite can hold the
activity part-drawn and press something. The new test starts the run this state
is waiting for, changes a setting, presses Run again, and checks that the
restarted run is the one judged — if the interrupted chain had resumed, the step
would have completed. Confirmed in Edge too: three rows drawn, press, back to
one row, and the board ends on the new settings' result with the step still
open.

## Human-approved revision, after the review passed

The review recorded in `REVIEW.json` passed with no failures. A revision landed
after it, in commit `4d616b8`, and the units below are written to describe what
is in the tree now rather than what was there at the review:

- **Step four had no visible route onward.** It had a Continue control; the
  board was eight full-width rows tall for one run and the control was nine
  hundred pixels beneath it. A state waiting for a particular run now derives
  the fewest control moves that reach it from the model, so an off-target run
  is answered with a control and a value.
- **The board turned through ninety degrees** — a lane per party, a column per
  stage. Unit 2 is rewritten accordingly.
- **The worked example slowed down**, and gained step-through and replay.
- **The copy that had drifted abstract was rewritten** to named actor, concrete
  action, clear consequence.

Scope of that revision: the activity, its two focused suites, and the generated
catalogue and standalone output that follow. No shared component, no other
activity, no other script. Status stays `draft`; version is `0.2.0`.

---

## 1. Read before building

**Done.** `docs/interactive-learning-standard.md`, `LEARNER_COPY_STYLE.md`,
`docs/accessibility.md`, `docs/authoring-an-activity.md`, the four finished
activities (`pick-the-pipe/copy.js` and `read-the-address/*` in full),
`scripts/check-scenario.py`, `scripts/check-copy.py`, the shared components,
and `data/estates/retail-reference.json` including `sys-idp`.

## 2. Choose the representation

**Done. A horizontal swimlane.** One LANE per party — Maya Patel, the expenses
application, the identity provider — and one COLUMN per stage of the flow,
filling in left to right as it runs. A stage card sits in the lane of the party
performing it; what that stage sends is drawn as a labelled chip in the lane of
the party that RECEIVED it, in the same column. A stage where somebody DECIDES
something sends nothing and carries the question it answers instead.

The reasoning, and the four representations rejected with the reason for each,
are in the header of `activity.html`; the shorter form is in the header of
`activity.js`. In one line: the lesson is that two questions are answered in
two different places, so the representation has to have places, and a check in
a lane answers "who decided this?" without a sentence claiming it. It also
makes state nine a picture rather than a paragraph — check the password
locally and the identity provider's lane has nothing in it at all. And Maya's
credential going straight to the identity provider, skipping the application's
lane between them, is a fact about the geometry rather than a claim in prose.

It was oriented the other way at first — a column per party, a row per step —
and one run was eight full-width rows tall, which put state four's Continue
control nine hundred pixels below the board. Turning the board through ninety
degrees costs nothing in meaning and makes one run about three hundred pixels
tall, so a whole state fits one laptop screen.

Constraints met: no ES modules, ES5, no framework, `file://`, 320px,
`prefers-reduced-motion` (the stagger becomes one instant update). Nothing is
`aria-hidden` except the direction arrow, whose meaning is carried by the words
naming both parties beside it.

## 3. Declare the scenario

**Done.** `metadata.json` declares `scenario.type: "identity-flow"`. `COPY`
carries three `act-` actors, an eight-step main flow plus a seven-step local
variant, and five `out-` outcomes.

Opt-ins declared in `SCENARIO_RULES`, each because the argument depends on it:

- `requireKinds: ["authentication", "authorisation"]` — the two decisions are
  separate steps performed by different parties, and the activity would still
  build if they ever collapsed into one.
- `requireDistinctStops: 3` — "denied" is two different failures plus a flow
  that runs to the end; a flow that can only end one way cannot show that.
- `outcomesInStepOrder: true` — `COPY.outcomes` is declared in flow order and
  `outcomeNow()` takes the first whose conditions all hold, so that order IS
  the precedence: break the sign-in and the authorisation step is never
  reached, whatever else is set.

The rule the checker enforces is respected: the only outcome reporting access
allowed is the one that stops nowhere. The rule it refuses to enforce is used
deliberately — `out-denied` gets past authentication and is still denied.

**Neither `scripts/check-scenario.py` nor `scripts/test-checks.py` was
changed.** No shared validation was touched by this build.

## 4. Build the states

**Done. Ten, learner-paced.**

| # | What happens | Kind |
| --- | --- | --- |
| 1 | Two questions, three parties, nothing run | read only |
| 2 | The one question split into three, on one concrete case | worked |
| 3 | One sign-in that works, end to end | worked, watched |
| 4 | The same sign-in, and the approval refused | guided, hint |
| 5 | One group added at the identity provider; the same action allowed | guided, hint |
| 6 | The old password; the flow stops at the identity provider | guided, no hint |
| 7 | A service desk ticket: which question failed? | guided, hint |
| 8 | A second ticket, no hint, then produce it | independent |
| 9 | The same errand with the application checking the password | guided |
| 10 | The flow in order, the eight words, a quick check | recap |

The three layers are kept apart: the board SHOWS the sequence, the party cards
CARRY the state and change with every run, and the panel NAMES the principle.
No two of them say the same thing.

The run controls are Run the flow, which becomes Replay the flow once a run has
finished and nothing has been changed since, and Step through, which becomes
Next stage once a run is part-drawn and is absent only when the board already
shows every stage. Pressing Run mid-draw restarts from the top with whatever
the settings say at that moment.

No run state can be reached from which there is no route onward. A state
declares the outcome it is waiting for, and `neededChanges()` searches the
whole setting space for a run that satisfies it and reports the fewest control
moves that get there — so the answer to an off-target run always names a
control and a value rather than telling the learner to try again.

Specific content, all in place: the three terms are distinguished before any
flow; the first sign-in succeeds and is watched; state four refuses an action
with authentication visibly successful, and state five makes the same action
succeed by changing one fact at the identity provider — which is what stops
"the identity provider decides what you may do" surviving the activity; state
six stops before the application has an identity at all; the diagnoses come
only after both kinds have been demonstrated with their explanation; and state
nine names the simpler arrangement's advantages before naming why it is the
poorer trade *in this estate*.

## 5. Terminology

**Done. Eight terms, four and four.** identity, account, authentication and
authorisation are defined in the visible key-terms block on state two;
identity provider, credential, token and session on state three. No other
state carries the block. A term listed there is rendered in the panel as plain
bold by `components/term-tip.js`, so no definition is ever on screen twice;
on later states the same word keeps the hover-focus-tap reminder. Nothing a
learner must do lives in a definition, and the Python suite asserts that no
definition contains an instruction.

## 6. Recap and retrieval

**Done.** The recap is a numbered flow in order — the party for every step,
with the two decisions marked — followed by the eight words. Not Pick the
pipe's two-column layout: what identity needs at the end is the ORDER and who
owns each step, so the recap is the map.

A quick check was worth building because it can test the boundaries the states
did not put to the learner directly: a refusal after a successful sign-in, what
a token carries, who owns the rule, and single sign-on. Four questions, one at
a time, one-sentence technical feedback on every option, no score, no total, no
badge. The fitting answer sits at position 2, 3, 1, 2 — authored, never
shuffled, and both suites assert it.

## 7. Artefact

**Done.** *A trust boundary and access map for one sign-in.* Two lines of
framing — which party answers each question — and then only the learner's own
work: every run they actually produced with where it stopped and which party
stopped it, both tickets with the classification they settled on, and their own
answers to the same two questions about an application they work on. An
outcome never produced is not in it; a field left blank is left out. It refuses
before the recap and says what is missing.

## 8. Tests

**Done.**

- `scripts/test-who-are-you.py` — 318 assertions over the teaching and
  technical decisions, including the sentences this activity must never
  contain: authentication as proof, a token as an encrypted password or as a
  carrier of permissions, the identity provider deciding what an application
  allows, signing in as access, a session as what authorises, and single
  sign-on as one password everywhere. Two of those phrases appear exactly once
  each, in the quick check, where the activity refutes them; the suite asserts
  the count and the refutation beside it.
- `scripts/test-who-are-you-run.js` — 211 assertions from a headless run:
  every state walked, the column each decision lands in, both stop shapes, no
  outcome anywhere in the document before the learner acts, the progress count,
  reset twice, two copies independent, and the artefact's truthfulness.
- Registered in `scripts/check-all.py`.
- `scripts/browser-smoke.py` runs twice: the opening state in a real engine,
  and a narrow run after four presses with `--no-overflow`.

## 9. Security accuracy

**Done.** The six sentences are written out in the header of `copy.js`, with
the reason each is false and where the activity refutes it, plus a seventh
about the session.

## 10. Before reporting complete

**Done.** Opened over `file://` in a real engine and walked end to end at
1400px and at the engine's narrow floor: every state reached, the progress
count truthful, no horizontal overflow at any point, and no console errors or
warnings. `standalone.html` pasted twice into one page: ids namespaced per
copy, every `label[for]` resolving inside its own copy, and driving one copy
leaving the other untouched. Reset tested twice, and the artefact in both its
not-ready and ready states. `python3 scripts/check-all.py` exits 0.

## Outstanding

- Keyboard-only and screen-reader passes are a human job. The browser smoke
  layer sees the cascade; it does not see a reader.
- 320px exactly is a human check. The headless window floors at about 500 CSS
  px, so the automated narrow run exercises the same single-column regime the
  board enters below 52rem rather than 320 itself.
- The staggered draw means the automated narrow run measures the board with
  its first rows drawn rather than all eight. The full eight-row board was
  measured by hand in the same engine, at 1400px and at the floor, with no
  overflow.
