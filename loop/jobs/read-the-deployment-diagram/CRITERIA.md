# Review criteria — Read the deployment diagram

The fixed standard for the independent review of
`domains/runtime/activities/read-the-deployment-diagram/`.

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
completeness including `artefact`; and the `deployment-view` scenario check,
which proves node, connection and instance ids are unique, that every node has
a name and a recognised kind, that every `in` reference resolves, that no node
contains itself and no containment chain is a cycle, that no node declares two
parents, that only an environment is a root and software contains nothing,
that every connection endpoint resolves and is software at both ends — so
containment cannot be drawn as communication — that every instance resolves to
software and to a place that can hold it, that software is placed either
directly or through its instances, and that the declared `requireInstances` and
`requireNestingDepth` are satisfied.

The reviewer must not report a failure these already cover.

---

## Layer B — independent review criteria

### Pedagogy

**APL-PED-01 — The learning target is visible before the interaction**
*Fails if:* no objectives appear before the first meaningful manipulation, or
they list contents rather than what the learner will be able to do.

**APL-PED-02 — Nesting is taught before a diagram is read unaided**
How to read a nested boundary is established on a small case before the
learner is asked to interpret anything.

*Fails if:* the first screen is a dense diagram the learner must decode, or
containment is explained only in the recap.

**APL-PED-03 — A worked containment path is shown before one is asked for**
*Fails if:* the learner is asked where a component runs before the activity has
shown one component's containment path end to end.

**APL-PED-04 — Interpretation is worked before judgement is unsupported**
The reading of a connection and the reading of an instance count are each
demonstrated, with the explanation, before the learner is asked to interpret
one alone.

*Fails if:* the independent challenge covers a reading the activity has not
first performed.

**APL-PED-05 — Support reduces**
*Fails if:* the last interpretation task carries the same scaffolding as the
first, or a hint is present on the final challenge.

**APL-PED-06 — Feedback explains, and never merely labels**
*Fails if:* a response says only correct or incorrect, or restates the choice
without saying what in the diagram settles it.

**APL-PED-07 — The principle is named after it has been seen**
*Fails if:* a principle is stated before the learner has watched the thing it
describes.

### Technical accuracy

**APL-TEC-01 — Software and its runtime are distinct, and both are named**
Every deployed component and the thing running it are separately identified,
and the activity says which is which.

*Fails if:* software and host are used interchangeably, or a component is
described as though it were a machine, or a machine as though it were software.

**APL-TEC-02 — Containment is read correctly and in one direction**
*Fails if:* any copy or any visual implies that a component contains its host,
or that nesting means anything other than *runs inside*.

**APL-TEC-03 — Where a component runs is answerable from the diagram**
*Fails if:* a named component's containment path cannot be read off the
representation, or the activity asserts a location the diagram does not show.

**APL-TEC-04 — A connection joins deployed components, not boundaries**
*Fails if:* a connection is drawn or described between a component and the
box containing it, or the activity treats "inside" and "communicates with" as
the same relationship.

**APL-TEC-05 — One logical system, several deployed parts**
*Fails if:* the activity implies one system means one server, or that the parts
of a system must be deployed together.

**APL-TEC-06 — Logical component and running instance stay distinct**
*Fails if:* "instance" is used as a synonym for the component, or for a virtual
machine, or the activity implies every component must have separately modelled
instances.

**APL-TEC-07 — Multiple instances are not overclaimed**
Two depicted instances mean two depicted instances.

*Fails if:* any copy or any feedback states or implies that the count shows
high availability, automatic failover, load distribution, zone separation, or
resilience of any kind.

**APL-TEC-08 — What the diagram does not prove is taught explicitly**
The activity contains a task in which the learner separates what the diagram
supports from what it does not, and the unsupported statements are ones this
diagram genuinely cannot settle.

*Fails if:* there is no such task, or a statement marked unsupported is in fact
shown by the diagram, or one marked supported is not.

**APL-TEC-09 — The vocabulary is accurate and bounded**
deployment, runtime, host, server, virtual machine, container, process or
service, database, instance, environment.

*Fails if:* a container is described as a small virtual machine, or a virtual
machine as a container, or "database" is used without the activity being clear
whether it means the data, the service or the deployed component.

**APL-TEC-10 — The deferred subjects stay deferred**
Kubernetes, pods, clusters, availability zones, regions, autoscaling, load
balancers, subnets, routing, serverless, VM-versus-container as a design
choice, high availability, disaster recovery, orchestration, pipelines.

*Fails if:* the learner needs any of them to succeed, or the activity teaches
one rather than naming it once where accuracy demands.

**APL-TEC-11 — Reading, not designing**
*Fails if:* the learner is asked to choose, improve or judge a deployment, which
belongs to Activity 9.

**APL-TEC-12 — Vendor-neutral**
*Fails if:* the diagram or copy depends on one vendor's product names or
console concepts, or a product is named without its category.

**APL-TEC-13 — Nothing simulated is presented as measured**
*Fails if:* any number reads as a measurement, or `modelNotes` does not record
what is simplified.

### Interaction

**APL-INT-01 — The deployment view is the representation, not an illustration**
Containment, location and connection are readable from the thing on screen.

*Fails if:* the diagram is decorative and the teaching happens entirely in
prose beside it, or nesting is conveyed only by a sentence.

**APL-INT-02 — Selection shows the containment path**
*Fails if:* selecting a component does not show what contains it, all the way
out, or the path is asserted in text the diagram does not corroborate.

**APL-INT-03 — Tracing a connection shows both ends and where each is deployed**
*Fails if:* a traced connection identifies its endpoints without saying where
either endpoint runs.

**APL-INT-04 — The mechanic was chosen, not inherited**
*Fails if:* it is the growing estate diagram, the comparison table, the request
trace, the integration workbench or the identity-flow swimlane in new clothes,
or the header records no reason for the representation.

**APL-INT-05 — No answer leakage**
*Fails if:* any interpretation the learner is about to be asked for is present
in the document — visible, hidden, or in an attribute — before they act.

**APL-INT-06 — Affordance honesty**
*Fails if:* any control is disabled rather than absent, or a diagram element
looks selectable and is not, or a control is on screen during a state where it
does nothing, or a setting the learner cannot see still changes what is shown.

**APL-INT-07 — Worked examples look like worked examples**
*Fails if:* highlighting performed by the activity is presented as though the
learner had selected it.

**APL-INT-08 — No state is a dead end, and progress is truthful**
*Fails if:* completing a state exposes no route onward, or the progress
indicator counts something other than the states a learner passes through, or a
state can be reached from which no available action completes it.

**APL-INT-09 — Deterministic reset**
*Fails if:* reset leaves any selection, highlight, path, answer or revealed
text behind, or two resets do not produce the same page.

**APL-INT-10 — Each layer says its own thing**
The diagram SHOWS the relationship; the status line IDENTIFIES the selected
object or path; the explanation NAMES the principle.

*Fails if:* the same containment is stated three times, or the explanation is a
second narration of what the diagram just showed.

### Language

**APL-LAN-01 — Named actor, concrete action, clear consequence**
*Fails if:* copy says *the workload is hosted within the compute boundary* where
*the Order Service runs inside the Application VM* is available; or uses *this
one*, *the other side*, *that layer* where a name exists; or narrates the
lesson's structure instead of saying what the systems are.

**APL-LAN-02 — Concrete over interpretive**
*Fails if:* copy says *the service exhibits horizontal scale* where *the diagram
shows two Order Service instances* is both shorter and true.

**APL-LAN-03 — Unfamiliar terms are defined where they are first needed**
deployment, runtime, host, server, virtual machine, container, process or
service, database, instance, environment.

*Fails if:* any is used before it is defined, or a definition is longer than two
plain sentences, or the real term is replaced with something friendlier.

**APL-LAN-04 — A definition is never the only place something is said**
*Fails if:* anything a learner must do to complete a state exists only in a
tooltip, or a term's definition is on screen twice at once.

**APL-LAN-05 — No rhetorical padding**
*Fails if:* the copy asks a question the learner is not expected to answer, or
uses *The key is…*, *What matters is…*, *And notice…*, an unasked-for contrast,
or a compressed rhetorical fragment where a statement would be clearer.

**APL-LAN-06 — Explained once**
*Fails if:* a point is made and then restated one abstraction higher in the next
sentence, or the same idea is explained on two consecutive states without new
content.

**APL-LAN-07 — Clear language, undiminished technical content**
*Fails if:* a term is reduced to a slogan, or an analogy replaces the technical
statement, or the activity lowers its depth to stay readable.

### Accessibility

**APL-ACC-01 — Operable and legible without a pointer or colour**
*Fails if:* selecting a component, tracing a connection or peeling a layer needs
a drag, a hover or a pointer; or the software-versus-runtime distinction is
carried by colour alone; or a selected object, a containment path or a
connection is distinguishable only by colour.

**APL-ACC-02 — Containment and connections have a text equivalent in reading
order**
*Fails if:* the diagram's structure is available only as shapes, or the text
equivalent omits what contains what, or a screen-reader user cannot learn where
a component runs.

**APL-ACC-03 — Reduced motion, and narrow screens**
*Fails if:* motion is required to understand structure, or reduced motion loses
a stage of the reading; or the learner must pan an oversized canvas blindly at
320px, or anything scrolls the page sideways at any width.

### Copy and output

**APL-OUT-01 — Compact, useful recap**
*Fails if:* the recap re-teaches, or does not separate how to read the diagram
from what not to assume from it.

**APL-OUT-02 — No fake score**
*Fails if:* anything counts, grades or congratulates.

**APL-OUT-03 — A retrieval check, if present, is varied and deterministic**
*Fails if:* the fitting answer sits in the same position throughout, or the
order is shuffled at runtime, or a score is reported.

**APL-OUT-04 — The export is secondary until completion**
*Fails if:* the artefact is offered as ready before the activity is worked
through, or its not-ready state says nothing useful.

**APL-OUT-05 — Truthful artefact, no invented state**
*Fails if:* the exported note reports a reading the learner did not make, or
omits what it is a simplification of.
