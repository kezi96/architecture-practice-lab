# Criteria template — copy, do not include

An **authoring aid**. Copy the parts that apply into a new
`loop/jobs/<slug>/CRITERIA.md` and delete the rest.

There is deliberately no include or inheritance mechanism. Every job's
`CRITERIA.md` is a single self-contained file, because the loop hashes it and
stops the run if it changes. "What exactly was this build judged against?"
must be answerable by reading one file, not by resolving a chain of them. The
duplication is the price, and it is the right price.

**Do not copy a criterion that does not apply.** A criterion the reviewer
cannot falsify against this activity produces confident noise, and a
compliance checklist is worse than a short list that bites.

---

## Structure

Open with the activity path, the immutability note, and this instruction: the
reviewer applies the stated falsification test, not its own taste, and judges
the implementation and generated output — never a task marked complete.

Then two layers.

### Layer A — deterministic, and therefore not reviewed here

List what `python3 scripts/check-all.py` already settles, so the reviewer
knows not to spend judgement on it and does not re-argue a passing check:

generated-file freshness; colour contrast in both themes; the `COPY`
convention lint; scenario-graph integrity; internal link resolution; metadata
completeness including `artefact`.

### Layer B — the review criteria

Stable IDs, `APL-XXX-NN`, grouped. Each criterion gets a one-line pass
condition and an explicit *Fails if:* clause naming what would have to be
observed.

**How many depends on what the job is for.**

- A **build** job, where the activity does not exist yet, wants **12–18**.
  Beyond that it stops being a standard and starts being a checklist, and a
  builder cannot hold thirty requirements in view while making something.
- A **regression** job, protecting an activity a human has already worked
  through and approved, legitimately carries more — thirty or so. Each
  criterion there is guarding one decision that was made deliberately and
  would otherwise be quietly undone. Fewer criteria do not make such a job
  safer; they make it blinder.

The distinction is worth stating in the GOAL, because it changes what a
finding means. On a build job a failure is "this is not built yet". On a
regression job it is "something approved has been broken", which is a much
stronger claim and needs correspondingly harder evidence.

---

## Recurring candidates

These recur across most activities. Copy the ones that apply; reword them for
what this activity actually does.

**Copy discipline.** Active-layer copy follows `LEARNER_COPY_STYLE.md`:
concise near the interaction, explanation after experience, feedback states
normally doing one intellectual job.
*Fails if:* explanation is front-loaded before the learner has acted; or one
feedback state simultaneously explains, instructs and interprets.

**Maintainable prose.** Substantial learner-facing dynamic prose follows the
`COPY` convention rather than being assembled in render logic.
*Fails if:* substantial prose is built inline in a rendering function. The
mechanical half is already covered by `check-copy.py` — report only what that
lint cannot see.

**No manufactured score.** The activity produces no quality, skill or
correctness score.
*Fails if:* any numeric or graded assessment of the learner's judgement is
computed or displayed. Counts of things done are not scores; a rating of how
well they did is.

**Clean activity export.** The exported activity contains no learner state.
*Fails if:* `standalone.html` contains learner answers, own-work text or any
run-time state.

**Artefact honesty** — only where the activity produces one.
*Fails if:* the export contains fictional-case content presented as the
learner's; or omits a section the `artefact` definition in `metadata.json`
requires; or claims to be more complete than one exercise's output.

**Deterministic reset.**
*Fails if:* reset leaves state behind, or a second reset differs from the
first, or it silently destroys the learner's own input.

---

## Teaching shape

Drawn from the two manually calibrated activities. These are about the shape of
the instruction, not the mechanic that carries it, so they transfer even when
nothing else about two activities is alike.

**Explicit learning target.** The learner can see what they will be able to do
before any meaningful manipulation.
*Fails if:* the target is only discoverable after starting, or it lists what
the activity contains rather than what the learner will be able to do.

**Sufficient pre-training.** A concept the learner is expected to apply is
established before they are asked to apply it.
*Fails if:* a state asks a question whose answer depends on a term the activity
has not yet defined. Note the opposite failure too: pre-teaching everything up
front is how an activity becomes a lecture with buttons.

**Worked example before the first request** — where the interaction grammar is
unfamiliar. The first instance of the core interaction is demonstrated, not
requested.
*Fails if:* the first thing the activity does is ask, leaving the learner to
infer both the concept and how the interface expresses it.

**Learner action with a visible consequence.** What the learner does changes
something they can see, in the representation, not only in the prose.
*Fails if:* an action produces only a paragraph appearing, or a state advances
with no observable effect on the workspace.

**Technical causal feedback.** Feedback says what happened and why, in terms of
the system, the data or the constraint that caused it.
*Fails if:* feedback reduces to correct/incorrect, or explains a rejection
without naming the cause that makes something else right.

**Right and wrong, where right and wrong exist.** Where an answer genuinely has
a correct value, the two outcomes are distinguishable at a glance and in words.
*Fails if:* they render identically; or, in the other direction, a judgement
call is presented as having a right answer it does not have.

**Consolidation at the end.** The closing state restates the terms the activity
taught, after they have been used.
*Fails if:* the recap summarises events rather than meanings, or introduces a
concept the activity did not teach. Restating terms here is retrieval and is
not the repetition the copy rules warn about.

**The end says it is the end.** The control leading into the closing state
says so, rather than implying more teaching follows.
*Fails if:* the last instructional control is indistinguishable from the ones
between teaching states.

---

## Interaction

**Concept-appropriate representation.** The interaction makes the technical
concept visible. The test is whether manipulating the representation makes the
concept easier to see.
*Fails if:* the visualisation could be removed without loss to understanding,
or a concept with an obvious shape is delivered as prose because prose was
easier to build.

**Interaction variety.** The mechanic is chosen for this concept, not inherited
from the last activity.
*Fails if:* an activity reuses a previous activity's representation where a
different one would show the concept better. See the interaction-variety
section of `docs/interactive-learning-standard.md` for the range worth reaching
for. Reuse that genuinely fits is not a failure; reuse because it already
exists is.

**Affordance honesty.** A control that looks available is usable. Where an
action is not available at this stage, the activity either does not render the
control, shows the value as read-only information, or explains the lock in
place.
*Fails if:* a learner-facing control is rendered inert — a disabled input,
select or fieldset — so that the only way to discover it is unavailable is to
press it. Staging an activity is right; presenting the later stages as dead
controls is not. This includes the worked example: the settings a
demonstration runs with must not be dressed as the learner's own controls, and
the action that runs it should say it is a demonstration.

**Nothing carried by colour alone.** Every state that means something is also
carried by text, shape or position.
*Fails if:* removing colour makes any state ambiguous — a selection, an
outcome, a current item, a feedback tone.

**A specified distinction actually renders.** A state the code sets is a state
the learner can see.
*Fails if:* a tone, class or attribute is applied that no stylesheet rule
matches, so two outcomes the code treats as different look identical. This is
invisible in review by reading either file alone and is worth checking
directly.

**Coherent announcements.** Each learner action produces one announcement
carrying the whole outcome.
*Fails if:* two announcements are written in the same tick so one replaces the
other, or an announcement omits the part of the outcome that is not otherwise
in text.

**Responsive and assistive behaviour holds together.** Usable at 320px and 400%
zoom, keyboard operable with visible focus, and legible under forced colours
and reduced motion.
*Fails if:* any of those degrades into unusability rather than reflowing. A
data table may scroll sideways inside its own labelled region; a page may not.

---

## Depth

**Clear language is not reduced technical depth.** The plain style is fixed
across the curriculum. The difficulty is not, and must rise.
*Fails if:* an activity beyond the foundational ones avoids the technical
substance of its subject, renames a standard term into something friendlier, or
substitutes an analogy a practitioner would not recognise. See the
corresponding section of `docs/interactive-learning-standard.md`.

---

## Per-curriculum guards worth considering

For **technical foundation** activities, two failure modes are worth a
criterion of their own because they are how this curriculum drifts:

**Estate-specific, not universal.** Ownership and responsibility claims are
scoped to this estate.
*Fails if:* copy states that a product category inherently owns a concept —
"the CRM owns the customer", "ERP owns orders" — rather than scoping the claim
to the estate in front of the learner.

**Technical, not business-process.** The activity teaches systems, interfaces
and data rather than how a business function works.
*Fails if:* a step is explained by a business rule or process policy rather
than by a system's data, interface, credential or availability.

---

## Vendor rule

Where real products appear, the rename test applies: would an architect still
need this if the product were renamed tomorrow? If not, it is vendor training.

*Fails if:* an activity cannot be completed without product-specific knowledge
that would be worthless under a different vendor.
