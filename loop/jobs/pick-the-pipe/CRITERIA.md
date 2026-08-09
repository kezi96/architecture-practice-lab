# Review criteria — Pick the pipe

The fixed standard for the independent review of
`domains/integration/activities/pick-the-pipe/`.

**This file is immutable during a run.** Its sha256 is recorded when the loop
starts and checked again after every builder stage and every review. If it
changes, the run stops as `CRITERIA_CHANGED` and nothing is committed.

Each criterion states what it requires and what observable result makes it
fail. The reviewer applies the stated falsification test, not its own taste,
and judges the implementation and the generated output — never a task marked
complete, and never the builder's account of its own work.

**This is a build job.** The activity did not exist when the run started, so a
failure means it is not built, or is built wrongly.

---

## Layer A — deterministic, and therefore not reviewed here

Established by `python3 scripts/check-all.py`, which must exit 0 before any
review runs: generated-file freshness; colour contrast in both themes; the
`COPY` convention lint; id-namespacing; internal link resolution; metadata
completeness including `artefact`; and the `pattern-fit` scenario check, which
proves every offered choice and every fitting pattern resolves, that each
requirement's fitting pattern is among its own choices, that ids are unique,
and — because this activity declares `minDistinctFits` and
`exerciseAllPatterns` — that at least three different mechanisms win and every
mechanism taught is also offered.

The reviewer must not report a failure these already cover.

---

## Layer B — independent review criteria

### Pedagogy

**APL-PED-01 — The learning target is visible before the interaction**
*Fails if:* no objectives appear before the first meaningful manipulation, or
they list contents rather than what the learner will be able to do.

**APL-PED-02 — Both axes are taught before they are applied**
Synchronous versus asynchronous, and push versus pull, are established before
the learner is asked to choose a mechanism unaided.

*Fails if:* a choice depends on an axis the activity has not yet explained, or
either axis is introduced only in the recap.

**APL-PED-03 — A worked example runs before any unsupported judgement**
The learner watches at least one interaction behave before being asked to
choose one.

*Fails if:* the first thing asked of them is a choice, or the worked example
states an outcome without showing it.

**APL-PED-04 — Support reduces**
*Fails if:* every choice carries the same scaffolding, or the independent
challenge arrives before any guided choice, or a hint names the mechanism
rather than the property of the requirement that selects it.

**APL-PED-05 — Feedback explains the technical mismatch**
A choice that does not fit is answered with what it would actually do and why
the requirement is not met.

*Fails if:* feedback reduces to "Incorrect — use a queue", awards a mark, or
rejects a choice without connecting it to a stated property of the
requirement.

**APL-PED-06 — The recap consolidates both axes and the mechanisms**
*Fails if:* either axis is missing, or a mechanism the activity taught is
absent, or the recap presents one mechanism as generally best.

### Technical accuracy

**APL-TEC-01 — Synchronous and asynchronous are stated accurately**
Synchronous means the initiator waits for the interaction to complete
sufficiently to continue; asynchronous means it does not need the receiving
work to complete in the same interaction.

*Fails if:* asynchronous is defined as "slow", "later" or "in the background"
without the property that actually distinguishes it, or the two are treated as
a speed difference.

**APL-TEC-02 — Push and pull are stated accurately, and are a separate axis**
Push is initiated by the system holding the information; pull by the system
that wants it. The activity keeps this distinct from sync versus async.

*Fails if:* push is equated with asynchronous, pull with synchronous, or the
two axes are collapsed into one.

**APL-TEC-03 — No false 2×2**
The activity does not claim every mechanism occupies exactly one cell of a
sync/async by push/pull grid.

*Fails if:* a mechanism is placed in a single box that misdescribes it, or the
activity presents the grid as complete, or it cannot accommodate polling being
pull-but-asynchronous or a file transfer being either pushed or pulled.

**APL-TEC-04 — REST and HTTP request-response**
Introduced as request, response, endpoint, with a payload example.

*Fails if:* it teaches REST maturity levels or API design, or presents HTTP
request-response as the default that other mechanisms deviate from.

**APL-TEC-05 — SOAP is treated as a category, not a relic**
A structured web-service approach with XML and a formal contract, still
present in established estates.

*Fails if:* it is described as "old REST", as obsolete, as something to be
replaced, or the learner must recognise XML syntax or WSDL detail to proceed.

**APL-TEC-06 — Webhook and polling are contrasted, and neither is condemned**
*Fails if:* polling is presented as inherently wrong rather than as a
trade-off of simplicity against delay and repeated traffic, or a webhook is
presented as strictly better, or the difference between them is asserted
rather than shown.

**APL-TEC-07 — Queue and message teach decoupling in time**
*Fails if:* a queue is presented merely as "slower", or the activity teaches
brokers, partitions, dead-letter queues or a named product rather than the
architectural property.

**APL-TEC-08 — Batch and file transfer are treated as legitimate**
*Fails if:* file or scheduled transfer is framed as primitive, legacy or
inferior, or the activity steers a bulk periodic requirement towards an API.

**APL-TEC-09 — Receiver unavailable, stated conditionally**
Synchronous: the caller cannot get the answer it needs now. Asynchronous: the
sender **may** continue **if** the messaging layer accepted the message, and
processing waits.

*Fails if:* the activity promises delivery, durability or eventual processing
that the scenario has not established, or says a message "will" be processed,
or implies asynchronous integration is failure-proof.

**APL-TEC-10 — No single best mechanism**
*Fails if:* one mechanism satisfies every requirement the activity poses, or
the copy names a generally correct choice, or the recap ranks them.

**APL-TEC-11 — Deferred subjects stay deferred**
*Fails if:* learner copy teaches Kafka, RabbitMQ, event sourcing, CQRS,
exactly-once delivery, idempotency, dead-letter queues, retry or backoff
design, API gateways, service mesh, schema registries, choreography versus
orchestration, authentication detail, or REST design detail. Naming one in
passing for accuracy is not teaching it.

### Interaction

**APL-INT-01 — The learner manipulates, and behaviour follows**
Choosing a mechanism changes what the representation does, not only what it
says.

*Fails if:* the only interaction is answering questions, or a choice produces
explanatory text with no change in the representation, or the behaviour shown
is the same whatever is chosen.

**APL-INT-02 — Push and pull are shown, not described**
The learner can run both and watch the difference — repeated checks finding
nothing, against a notification arriving when something happens.

*Fails if:* the contrast exists only in prose, or one of the two cannot be run.

**APL-INT-03 — Receiver-unavailable is observable**
The learner can see what happens to each mechanism when the far side is not
answering.

*Fails if:* the outage is described but never rendered, or every mechanism
behaves identically under it.

**APL-INT-04 — Nothing is revealed before the learner acts**
*Fails if:* the fitting mechanism, the outcome or the diagnosis is present in
the DOM or on screen before the learner chooses or runs anything.

**APL-INT-05 — Affordance honesty**
Every control that looks available is usable.

*Fails if:* any learner-facing control is rendered inert — a disabled input,
select, fieldset or button — so the only way to discover it is unavailable is
to press it; or the worked example's settings are dressed as the learner's own
controls; or the action that runs a demonstration does not say it is one.

**APL-INT-06 — The mechanic fits this concept and is not inherited**
*Fails if:* it reproduces the progressive estate diagram, the comparison table
and lineage view, or the staged request trace from the three existing
activities; or the representation could be removed without loss to
understanding; or the activity resolves into multiple-choice questions with a
picture beside them.

**APL-INT-07 — Deterministic reset**
*Fails if:* after reset any chosen mechanism, run outcome, revealed
explanation or answered question survives, or a second reset differs from the
first.

**APL-INT-08 — The end says it is the end**
*Fails if:* the control leading into the recap is indistinguishable from those
between teaching states, or the recap offers a further teaching control.

### Accessibility

**APL-ACC-01 — Operable, and never colour alone**
*Fails if:* any control cannot be reached or activated by keyboard, focus is
invisible or lost on a state change, or removing colour makes any state
ambiguous.

**APL-ACC-02 — The behaviour has a text equivalent, and holds together narrow**
What the representation shows is also available as text, and the activity is
usable at 320px and 400% zoom.

*Fails if:* the outcome of a run exists only as graphics or motion, or a
sequence is conveyed only by animation, or the layout clips, overlaps or
scrolls the page horizontally at narrow widths.

**APL-ACC-03 — Motion is not required to understand it**
*Fails if:* the difference between mechanisms can only be perceived by
watching an animation, or reduced motion leaves a state unreadable.

### Copy and output

**APL-OUT-01 — Plain language, undiminished technical content**
*Fails if:* a mechanism is reduced to a slogan — API fast, queue slow, file
old — or a term is renamed into something friendlier, or an analogy replaces
the technical statement.

**APL-OUT-02 — No fake score**
*Fails if:* anything counts, grades or tracks correctness across the activity.

**APL-OUT-03 — The export is secondary until completion**
*Fails if:* the export block carries the same weight during teaching as at the
end, or is removed rather than de-emphasised, or pressing it early fails to
explain why it is not ready.

**APL-OUT-04 — Truthful artefact, no invented state**
*Fails if:* the artefact reports a choice the learner did not make, reads an
input that does not exist, presents itself as an integration standard, or
omits that the requirements it records are from one fictional estate.
