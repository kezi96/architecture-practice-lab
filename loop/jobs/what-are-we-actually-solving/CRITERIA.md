# Review criteria — Prototype 1, Discovery Interrogator

The fixed standard for the independent review of the activity
`domains/discovery/activities/what-are-we-actually-solving/`.

**This file is immutable during a run.** Its sha256 is recorded when the loop
starts and checked again after every builder stage and every review. If it
changes, the run stops as `CRITERIA_CHANGED` and nothing is committed. Neither
the builder nor the reviewer may edit it. Change it between runs, deliberately,
as a human.

Each criterion states what it requires and what observable result makes it
fail. The reviewer applies the stated falsification test, not its own taste.
A criterion is judged against the implementation and the generated output —
never against a task marked complete, and never against the builder's account
of its own work.

---

## Layer A — deterministic, and therefore not reviewed here

These are established exactly by `python3 scripts/check-all.py`, which must
exit 0 before any review runs. They are recorded here so the reviewer knows
they are settled and does not spend judgement on them:

generated-file freshness (pages, catalogue, domain stylesheet, standalone
exports); colour contrast in both themes; the `COPY` convention lint; scenario
graph reachability and evidence use; internal link resolution; metadata
completeness including `artefact`.

The reviewer must not report a failure that these checks already cover, and
must not re-argue a check that passed.

---

## Layer B — independent review criteria

### Pedagogy

**APL-PED-01 — Commitment precedes the reveal**
The learner commits to an initial judgement before the main discovery evidence
is exposed.

*Fails if:* the main evidence or the reframed problem interpretation is
reachable in the DOM or visible on screen before the learner commits, or the
commitment has no effect on what follows.

**APL-PED-02 — Discovery changes the representation**
Discovery materially changes the representation of the architecture problem
rather than merely revealing explanatory text.

*Fails if:* the final problem frame is substantially present at the start, or
learner investigation does not alter it, or the change is confined to prose
appearing rather than the modelled problem changing.

**APL-PED-03 — Inquiry, not a disguised quiz**
Discovery questions represent architectural inquiry rather than a multiple-choice
knowledge test. Questions differ meaningfully in discovery value, and at least
some later evidence or questions depend on what was discovered earlier.

*Fails if:* questions have right and wrong answers scored as knowledge; or all
questions yield interchangeable value; or no evidence or question is
conditional on a prior discovery.

**APL-PED-04 — Proposed solutions are treated as evidence-dependent**
Microservices and Kubernetes are treated as a proposed response whose
defensibility depends on the evidence, not as inherently right or wrong.

*Fails if:* copy or feedback states or implies that the proposal is simply
wrong, or that a particular architecture is correct, independently of what the
learner discovered.

**APL-PED-05 — No manufactured score**
The activity produces no discovery-quality, architecture-quality or otherwise
fake-objective score.

*Fails if:* any numeric or graded assessment of the learner's discovery or
architecture is computed and displayed, including percentages, marks out of
ten, or star ratings. Counts of evidence gathered are not scores; a rating of
the learner's judgement is.

### Interaction

**APL-INT-01 — Action produces visible consequence**
Learner actions produce visible, meaningful state changes in the evidence
and/or the problem frame.

*Fails if:* an action produces no observable change, or only a message saying
something changed without the state changing.

**APL-INT-02 — The frame is derived, not sequenced**
The problem frame is causally derived from accumulated evidence and
classifications rather than advancing through a fixed slideshow.

*Fails if:* the frame advances on a step counter or fixed order independent of
which evidence was gathered, or two materially different discovery paths
produce an identical frame at the same point.

**APL-INT-03 — "Why did this change?" explains a real transition**
It explains a genuine state transition caused by discovery.

*Fails if:* it returns static prose, or text unrelated to the transition that
actually occurred, or is present when no transition has occurred.

**APL-INT-04 — Deterministic reset, separated own-work state**
Reset deterministically restores the fictional case, and own-work input has
appropriately separate clearing behaviour.

*Fails if:* reset leaves fictional state behind or produces a different result
on a second reset; or reset silently destroys the learner's own professional
input; or clearing own work also resets the fictional case without saying so.

### Support and copy

**APL-SUP-01 — Help directs attention**
"Need a hand?" directs attention without supplying classifications, selecting
questions or revealing the conclusion.

*Fails if:* it names which evidence is a constraint, requirement or
assumption; or names the question to ask next; or states the reframed problem.

**APL-SUP-02 — Key terms earns its place**
"Key terms" contains only terminology genuinely required by the activity, and
teaches necessary technical vocabulary plainly, once.

*Fails if:* it defines terms the activity never uses, or repeats a definition
already given in the active layer, or is used to carry teaching that belongs
in the activity itself.

**APL-COP-01 — Active-layer copy follows the style**
Copy follows `LEARNER_COPY_STYLE.md`: concise near the interaction,
explanation after experience, and feedback states normally doing one
intellectual job.

*Fails if:* explanation is front-loaded before the learner has acted; or a
single feedback state simultaneously explains, instructs and interprets; or
active-layer copy is materially longer than the style permits.

**APL-COP-02 — Prose is maintainable**
Substantial learner-facing dynamic prose follows the project's `COPY`
convention rather than being scattered through render logic.

*Fails if:* substantial prose is assembled inline in a rendering function.
The mechanical part of this is already covered by `check-copy.py`; report only
what that lint cannot see.

### Professional transition

**APL-PRO-01 — The method transfers**
"Try your own work" reuses the reasoning method learned in the fictional case
rather than switching to an unrelated blank form.

*Fails if:* the own-work stage presents generic fields with no structural
correspondence to the discovery method just practised.

**APL-PRO-02 — The two states are structurally distinct**
Learning-mode fictional state and own-work professional state are structurally
distinct.

*Fails if:* they share one store such that fictional content can appear in the
learner's artefact, or own-work input alters the fictional case.

**APL-PRO-03 — The artefact carries the learner's work**
The Markdown artefact export contains the learner's professional input and
produces the defined focused discovery and problem-framing note.

*Fails if:* the export contains fictional-case content as if it were the
learner's; or omits sections the artefact definition in `metadata.json`
requires; or exports an empty template when input exists.

**APL-PRO-04 — Neither export overclaims**
The clean activity export contains no learner state, and the professional
artefact does not claim to be a complete architecture discovery pack.

*Fails if:* the exported activity HTML contains learner answers or own-work
text; or the artefact presents itself as complete discovery rather than the
output of one framing exercise.
