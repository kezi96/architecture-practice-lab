# Review criteria — Follow one order

The fixed standard for the independent review of
`domains/systems/activities/follow-one-order/`.

**This file is immutable during a run.** Its sha256 is recorded when the loop
starts and checked again after every builder stage and every review. If it
changes, the run stops as `CRITERIA_CHANGED` and nothing is committed. Neither
the builder nor the reviewer may edit it. Change it between runs, deliberately,
as a human.

Each criterion states what it requires and what observable result makes it
fail. The reviewer applies the stated falsification test, not its own taste. A
criterion is judged against the implementation and the generated output —
never against a task marked complete, and never against the builder's account
of its own work.

**This activity has passed manual learner review.** A criterion failure is a
claim that something observable is wrong, supported by a file and a line. It is
not an invitation to redesign, and "I would have done it differently" is not a
failure.

---

## Layer A — deterministic, and therefore not reviewed here

Established exactly by `python3 scripts/check-all.py`, which must exit 0 before
any review runs:

generated-file freshness (pages, catalogue, domain stylesheet, standalone
exports, embedded estates); colour contrast in both themes; the `COPY`
convention lint; the id-namespacing rules; scenario graph reachability;
internal link resolution; metadata completeness including `artefact`; and the
focused suites `scripts/test-follow-one-order.py` and
`scripts/test-estate-geometry.js`.

The reviewer must not report a failure these already cover, and must not
re-argue a check that passed.

---

## Layer B — independent review criteria

### Pedagogy

**APL-PED-01 — The learning target is stated before the interaction**
The learner can see what they are expected to be able to do before any
meaningful manipulation.

*Fails if:* no objectives are visible before the first interactive state, or
they are only discoverable after starting, or they describe the activity's
contents rather than what the learner will be able to do.

**APL-PED-02 — Concepts are introduced before they are needed**
Each term is established before the learner is asked to use it.

*Fails if:* a state requires the learner to apply a term the activity has not
yet defined, or asks a question whose answer depends on a concept introduced
later.

**APL-PED-03 — The first interface is demonstrated, not guessed**
The first instance of the core interaction is shown and explained rather than
requested.

*Fails if:* the first interface must be chosen, inferred or discovered by the
learner, or the first question arrives before any worked example.

**APL-PED-04 — Support reduces**
A later practice offers less scaffolding than an earlier equivalent one.

*Fails if:* both practice states carry the same support, or the later one
carries more, or the hint gives the answer rather than pointing at the concept
needed to find it.

**APL-PED-05 — Feedback explains the technical cause**
Feedback says what happened and why, in terms of responsibility in this estate.

*Fails if:* any feedback reduces to correct/incorrect, awards or deducts a
mark, says "wrong" or "well done", or explains a rejected choice without
naming the responsibility that makes it the wrong source.

**APL-PED-06 — Minimum sufficient explanation, without accidental repetition**
The copy says each thing once. The learner always knows what they are looking
at, what to do, and why it matters.

*Fails if:* the page lead and the opening state restate the same setup, a
concept established in one state is re-explained in a later one without
adding anything, or a state's prose could lose a sentence without losing
meaning.

**APL-PED-07 — The recap consolidates the four terms**
The final state restates system, responsibility, interface and dependency.

*Fails if:* any of the four is missing from the recap, or the recap introduces
a fifth concept, or it is reduced to a summary of what happened rather than
what the terms mean.

### Technical boundary

**APL-TEC-01 — Ownership is scoped to this estate**
Every claim about what a system does is explicitly a claim about this estate.

*Fails if:* any learner-facing sentence states or implies that a product
category is generally responsible for something, or a responsibility claim
appears without an "in this estate" scoping anywhere in the activity.

**APL-TEC-02 — Warehouse software does not physically move goods**
The warehouse management system is described as a system handling data about
fulfilment, not as a thing that dispatches parcels.

*Fails if:* learner-facing copy says the warehouse management system sends,
ships, packs or delivers goods.

**APL-TEC-03 — The unavailability consequence is architectural**
What stops when the payment provider does not answer is explained as an
interface not being reached, not as a rule about what is permitted.

*Fails if:* the consequence is explained by a business rule, policy or
permission, or any of "unpaid", "not allowed", "policy" or "must not ship"
appears in learner copy, or the consequence is stated as a universal law
rather than scoped to this trace.

**APL-TEC-04 — Later concepts are not taught here**
The activity teaches four terms and does not reach into subjects that belong
to later activities.

*Fails if:* learner copy teaches CRM or ERP behaviour, OAuth or identity,
queues, microservices, containers or Kubernetes, integration topology,
eventual consistency, or resilience patterns. Naming a system's category in
passing is not teaching it.

**APL-TEC-05 — Push and pull remain deferred**
The direction of initiative is the integration activity's subject.

*Fails if:* "push", "pull" or "polling" appears in learner-facing copy, in any
sense relating to how systems communicate.

### Interaction

**APL-INT-01 — Learner actions produce visible change**
Every action the activity asks for changes something the learner can see.

*Fails if:* any action produces only a change of text in the panel, or a state
advances with no observable effect on the workspace.

**APL-INT-02 — Diagram and trace stay synchronised**
The picture and the visible trace list always describe the same thing.

*Fails if:* any code path updates one without the other, or a sequence of
actions leaves them disagreeing.

**APL-INT-03 — Connectors do not cross node text**
No connector passes through a node rectangle or its labels, at any column
count.

*Fails if:* a connector segment intersects a node's bounds at any supported
width, including a connector between systems that are not adjacent in the
layout.

**APL-INT-04 — Arrowheads are attached and directional**
Every arrowhead sits on the end of the connector it belongs to and points
along that connector's final segment.

*Fails if:* an arrowhead is detached from its line, or points in a direction
the final segment does not travel, or the line terminates somewhere other than
the destination perimeter.

**APL-INT-05 — Correct and incorrect are distinguishable**
A choice that fits and a choice that does not are told apart visually and in
words.

*Fails if:* both render identically, or the distinction exists only in the
prose, or a tone value is used that the stylesheet does not define.

**APL-INT-06 — Colour is never the only signal**
Every state carrying meaning is also carried by text, shape or position.

*Fails if:* removing colour makes any state ambiguous — including the current
system, an answered choice, and the feedback tone.

**APL-INT-07 — Reset is deterministic**
Reset returns the activity to its initial state, twice in a row.

*Fails if:* after reset any system remains in the diagram, any state pointer is
not at the first state, any answered flag survives, or a second reset behaves
differently from the first.

**APL-INT-08 — The last instructional action says Finish**
The control that leads from the last teaching state into the recap says Finish,
not Continue.

*Fails if:* it says Continue, or the recap offers a further teaching control,
or the label implies more teaching follows.

### Accessibility and UX

**APL-ACC-01 — Keyboard operable**
Every control can be reached and used from the keyboard.

*Fails if:* any interactive element is unreachable by tab, cannot be activated
by keyboard, or traps focus.

**APL-ACC-02 — Focus is visible and deliberate**
Focus is always visible, and moves to the new content when a state changes.

*Fails if:* any focusable element has no visible focus indicator, or a state
change leaves focus on a removed element or on `<body>`.

**APL-ACC-03 — Narrow widths stay readable**
The activity is usable at 320px and at 400% zoom.

*Fails if:* content is clipped, the page scrolls horizontally as a whole, text
overlaps, or the diagram becomes unreadable rather than reflowing.

**APL-ACC-04 — The diagram has a visible text equivalent**
The information in the SVG is also available as visible text, not only to
assistive technology.

*Fails if:* the trace list is hidden at any width, or it carries less than the
diagram does, or the two can disagree.

**APL-ACC-05 — Two instances stay independent**
Two copies of the standalone export on one page do not interfere.

*Fails if:* interacting with one changes the other, or either looks up an
element by id, or per-instance state is held anywhere but on the instance root.

**APL-ACC-06 — Reduced motion and forced colours are honoured**
The activity remains usable and legible under both.

*Fails if:* motion is unconditional, or any state distinction disappears under
forced colours because it rested on a colour the mode replaces.

### Copy and output

**APL-OUT-01 — Clear technical language**
Plain, precise, British English. Short sentences. No decoration.

*Fails if:* copy uses metaphor in place of a technical statement, introduces a
synonym for a term already defined, or reaches for a longer word without a
reason.

**APL-OUT-02 — No mystery interaction**
The learner always knows what a control will do before pressing it.

*Fails if:* any control's effect cannot be predicted from its label and the
surrounding copy.

**APL-OUT-03 — Not an interactive textbook, and no fake score**
The activity teaches by manipulation, and never pretends to measure.

*Fails if:* a state is prose with a Continue button and no manipulation, or
anything counts, scores, grades or tracks correctness across states.

**APL-OUT-04 — The export is secondary until completion**
The artefact does not compete with the teaching before the recap.

*Fails if:* the export block carries the same visual weight during teaching as
at the end, or it is removed entirely rather than de-emphasised, or pressing it
early fails to explain why it is not ready.

**APL-OUT-05 — The artefact invents no learner state**
The exported note records only what the activity actually established.

*Fails if:* the artefact contains a value the learner never saw, reads an input
that does not exist, or reports a judgement the learner did not make.

**APL-OUT-06 — The artefact does not overclaim**
It says what it is: one trace through one fictional estate.

*Fails if:* it presents itself as a complete architecture document, or omits
the statement that another organisation may divide the same work differently.

**APL-OUT-07 — The activity export carries no learner state**
The copied activity HTML is the activity, not a snapshot of a session.

*Fails if:* the exported copy contains any value the learner produced, or
starts anywhere but the first state.
