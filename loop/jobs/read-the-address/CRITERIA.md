# Review criteria — Read the address

The fixed standard for the independent review of
`domains/runtime/activities/read-the-address/`.

**This file is immutable during a run.** Its sha256 is recorded when the loop
starts and checked again after every builder stage and every review. If it
changes, the run stops as `CRITERIA_CHANGED` and nothing is committed. Neither
the builder nor the reviewer may edit it.

Each criterion states what it requires and what observable result makes it
fail. The reviewer applies the stated falsification test, not its own taste,
and judges the implementation and the generated output — never a task marked
complete, and never the builder's account of its own work.

**This is a build job.** The activity did not exist when the run started, so a
failure means it is not built, or is built wrongly. Judge the work, not the
effort.

---

## Layer A — deterministic, and therefore not reviewed here

Established exactly by `python3 scripts/check-all.py`, which must exit 0 before
any review runs: generated-file freshness; colour contrast in both themes; the
`COPY` convention lint; the id-namespacing rules; scenario-graph integrity;
internal link resolution; metadata completeness including `artefact`.

The reviewer must not report a failure these already cover.

---

## Layer B — independent review criteria

### Pedagogy

**APL-PED-01 — The learning target is visible before the interaction**
The learner can see what they will be able to do before any meaningful
manipulation.

*Fails if:* no objectives appear before the first interactive state, or they
list the activity's contents rather than what the learner will be able to do,
or they are longer than the opening they sit beside.

**APL-PED-02 — A successful request is demonstrated before any diagnosis**
The learner watches one request succeed through every stage, with a concise
fact revealed at each, before being asked to diagnose anything.

*Fails if:* the first trace the learner sees is a failing one, or the first
thing asked of them is a diagnosis, or the successful trace runs without
explaining what each stage did.

**APL-PED-03 — Each stage is explained before it must be used**
A stage's purpose is established before the learner is asked to place a failure
at it.

*Fails if:* a diagnostic question depends on a layer the activity has not yet
explained.

**APL-PED-04 — Support reduces**
Guided diagnosis comes before independent diagnosis, and the later work offers
less scaffolding.

*Fails if:* every diagnostic step carries the same support, or the independent
challenge arrives before any guided one, or a hint names the layer rather than
pointing at the symptom that identifies it.

**APL-PED-05 — Feedback explains the symptom, not the score**
Feedback says what the evidence shows and why it places the failure where it
does.

*Fails if:* feedback reduces to "Correct: DNS", awards or deducts a mark, says
"wrong" or "well done", or names the right layer without connecting it to the
symptom the learner was shown.

**APL-PED-06 — The recap consolidates the five stages and the heuristic**
The closing state restates what each stage is for, and the rule: start with the
first stage that failed.

*Fails if:* a stage is missing from the recap, or the heuristic is absent, or
the recap claims this replaces detailed diagnosis.

### Technical accuracy

**APL-TEC-01 — DNS resolves a name; it does not connect**
DNS is described as resolving a hostname to address information.

*Fails if:* any learner-facing sentence says or implies that DNS connects,
routes, reaches or contacts the server, or that DNS failure means the server is
down.

**APL-TEC-02 — Finding the destination differs from reaching the service**
A DNS failure and a connection or port failure are distinguishable, and the
trace reaches further in the second case than the first.

*Fails if:* the two are presented as the same kind of problem, or the activity
does not show a connect-stage failure that is separate from a DNS failure, or a
port failure is explained as the name not resolving.

**APL-TEC-03 — TLS is more than encryption**
TLS is described as establishing a protected connection **and** authenticating
the server by means of a certificate.

*Fails if:* TLS is defined only as encryption, or the certificate's role in
identifying the server is absent, or a certificate failure is explained without
reference to what the certificate was supposed to establish.

**APL-TEC-04 — A status code is evidence of earlier success**
The activity makes explicit that receiving an HTTP status means DNS resolved, a
connection was made, TLS completed where used, and the server answered in HTTP.

*Fails if:* that inference is absent, or any copy suggests a 404 or 500 might be
a network or DNS problem, or an HTTP status is shown at a point in the trace
where HTTP has not been reached.

**APL-TEC-05 — The model is diagnostic, not a claim about reality**
The activity says that real failures do not always fall cleanly into one layer.

*Fails if:* the caveat is absent, or the layering is presented as how networks
always behave, or the recap implies that placing a failure at a layer completes
the diagnosis.

**APL-TEC-06 — Deferred subjects stay deferred**
*Fails if:* learner copy teaches subnetting, routing tables, NAT, load-balancer
algorithms, proxies, private endpoints, firewall-rule design, OAuth or OIDC,
certificate authorities in depth, mTLS, TCP internals, IPv4 versus IPv6, or
Kubernetes networking. Naming one in passing is not teaching it.

### Interaction

**APL-INT-01 — The learner alters something and the trace responds**
The learner can change a property of the request or its destination and see how
far the trace then gets.

*Fails if:* the only interaction is answering questions, or a change produces
explanatory text without changing the trace, or the outcome is fixed regardless
of what was altered.

**APL-INT-02 — Stages progress visibly and can be inspected**
Each stage's progress is shown as it happens, and the learner can find out what
happened at a stage rather than only whether it passed.

*Fails if:* the journey is a decorative animation with no inspectable detail, or
the result appears with no visible progression, or a stage's evidence is only
available after the whole trace completes.

**APL-INT-03 — Three distinct stage states, and not-reached is one of them**
Success, failure and not-reached are each distinguishable, and stages after a
failure read as not reached rather than as failures.

*Fails if:* stages after a failure are shown as failed, blank, or identical to
untried ones, or the three states cannot be told apart without colour.

**APL-INT-04 — Nothing is revealed before the learner acts**
The outcome of a request is not discoverable before it is sent.

*Fails if:* the answer, the failing stage or the diagnosis is present in the DOM
or on screen before the learner sends the request or makes the choice.

**APL-INT-05 — The mechanic fits this concept and is not inherited**
The representation is chosen because it makes a staged request easier to see.

*Fails if:* it reproduces the progressive estate diagram from `follow-one-order`
or the comparison-table-and-lineage mechanic from `who-owns-this-record`, or the
visualisation could be removed without loss to understanding, or the activity
resolves into a run of multiple-choice questions with a picture beside them.

**APL-INT-06 — Deterministic reset**
Reset returns everything to the start, twice in a row.

*Fails if:* after reset any trace, stage state, altered property or answered
question survives, or a second reset differs from the first.

**APL-INT-07 — The end says it is the end**
The control leading into the recap says the sequence is over.

*Fails if:* it is indistinguishable from the controls between teaching states,
or the recap offers a further teaching control.

### Accessibility

**APL-ACC-01 — Operable, and never colour alone**
Every control is keyboard operable with visible focus, and every state that
carries meaning is also carried by text or shape.

*Fails if:* any control cannot be reached or activated by keyboard, focus is
invisible or lost on a state change, or removing colour makes a stage's state
ambiguous.

**APL-ACC-02 — The journey has a text equivalent, and holds together narrow**
The trace's information is available as text, and the activity is usable at
320px and at 400% zoom.

*Fails if:* the stage results exist only as graphics, or a stage's state is
announced to nobody, or the layout clips, overlaps or scrolls the page
horizontally at narrow widths.

### Copy and output

**APL-OUT-01 — Plain language, undiminished technical content**
Short, precise, British English, carrying eleven technical terms without
softening them.

*Fails if:* a term is renamed into something friendlier, replaced by an analogy
a practitioner would not recognise, or dropped to keep the reading easy; or the
prose reaches for length where a short sentence would do.

**APL-OUT-02 — No fake score**
*Fails if:* anything counts, grades or tracks correctness across the activity.

**APL-OUT-03 — Truthful export, no invented state**
The artefact records what the activity established and nothing else, and the
activity export carries no learner state.

*Fails if:* the artefact reports a value the learner never saw, reads an input
that does not exist, claims to be a complete diagnostic procedure, or omits that
it describes a simplified model; or `standalone.html` contains learner state.

**APL-OUT-04 — The structure is declared and checked, not opted out of**
The activity's interactive structure is verified by something, rather than
declaring `scenario.type: "none"` to avoid it.

*Fails if:* `none` is declared while the activity has a traversable structure a
checker could verify, or the declared type does not match what the activity
actually contains.
