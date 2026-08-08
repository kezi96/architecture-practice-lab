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
observed. Aim for **12–18 criteria**. Beyond that it stops being a standard
and starts being a checklist.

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
