# The interactive learning standard

How a foundational technical-architecture activity teaches. `LEARNER_COPY_STYLE.md`
governs how sentences are written; this document governs what a learner is
shown, in what order, and how much of it.

It exists because of a specific failure. A prototype gave a learner three
buttons and a diagram that grew when they were pressed. A reviewer working
through it did not know why they were adding anything, what to notice, or what
concept was being taught. The interaction worked perfectly. Nothing was being
learned. **Interaction is not instruction.**

The opposite failure is recorded here too: an activity that front-loaded its
conclusion in prose before the learner had acted. Both are failures of
sequencing, not of quantity.

---

## Guided Technical Apprenticeship

The default shape for a foundational activity. An apprentice is not handed the
tools and left to infer the trade; they are shown one, then supported through
one, then left to do one.

```
ORIENT
  → PRE-TEACH only the concepts the next step needs
  → SHOW one worked example
  → LET THE LEARNER DO one
  → SHOW the technical consequence
  → NAME the principle, after it has been experienced
  → REPEAT with less support
  → RECAP briefly
```

This replaces the weaker assumption that a learner given controls will infer
what the controls mean. A novice will not. They will guess, and guessing is not
learning.

Later activities may compress or skip beats as the learner accumulates
vocabulary. Activity one may not.

---

## The principles

### Pre-training

Before a learner manipulates an unfamiliar representation, teach the names and
basic characteristics of the few concepts needed to understand it.

**Few.** Activity one teaches four: system, responsibility, interface,
dependency. A term the activity does not use is not pre-taught; a term the
learner needs is never left to inference.

### Segmenting

Present content in small learner-paced stages. Never show the whole estate, all
terminology, all instructions and all consequences at once. One meaningful step
per state, and the learner sets the pace — nothing advances on a timer.

### Signaling

Make the current learning target visible on screen, in words, while the learner
works on it:

> **CONCEPT** · Dependency

Keep it to the name of the concept. A signal is a label on the thing being done
now, not a summary written afterwards — and a label that expands into a full
sentence on every state becomes a formula the learner stops reading, which
costs you the signal itself. Let the teaching copy do the explaining.

Signal only the states that introduce something. A state that practises a
concept already named, or that recaps, carries no signal: the marker is worth
reading because it is not always there.

### Worked example, then guided practice, then independent attempt

The first instance of any interaction is demonstrated, not requested. Show the
first connection and say why it exists. Ask for the second. Withdraw the
support for the third. A learner should never have to infer the interaction
grammar: if the first thing an activity does is ask a question, it has skipped
a beat.

### Immediate causal feedback

Feedback explains what the action means technically. It does not score.

Not this:

> Correct.

This:

> The order service sends a payment request to the payment provider. The order
> service now needs the payment provider to complete this step.

A choice that does not fit is answered with the technical reason, never with
"wrong":

> The warehouse management system sends goods in this estate. It does not take
> payments.

One action. One consequence. One idea.

### Minimum sufficient explanation

Every state gives the learner enough to know three things:

1. what they are looking at;
2. what they must do;
3. why that action matters.

Then it stops. This is a floor as much as a ceiling: removing text until the
task stops making sense is not minimalism, it is abandonment.

### Coherence

Remove anything that does not serve the current objective. Do not add
architectural sophistication because it is interesting. Every concept that has
a later activity waits for it.

---

## STE-inspired learner copy

An educational adaptation influenced by ASD-STE100 Simplified Technical
English. **This project does not claim ASD-STE100 compliance** and does not
follow its approved-word list. It borrows the discipline, for a specific
reason: a beginner reading about unfamiliar systems cannot tell the difference
between a metaphor and a mechanism.

Apply, in the active layer:

- One term for one concept. `interface`, always — never "connection",
  "link", "channel" or "pipe" as a synonym for it.
- The same term throughout an activity, and across activities where the
  concept is the same.
- Short, direct sentences. One idea per sentence.
- Active voice, with the actor named. "The order service sends the request",
  never "a request is sent".
- Concrete verbs: *sends*, *stores*, *reads*, *waits*, *rejects*.
- No idioms, and no decorative metaphors. Systems do not "talk", "hand off",
  "reach out" or "live" anywhere.
- No vague pronouns where the referent carries meaning. Name the system again.
- No noun-heavy corporate register: not "payment fulfilment capability
  provision".
- No unnecessary synonyms introduced for variety. Repetition is a feature here.
- State the condition before the consequence when order aids understanding:
  "If the payment provider is unavailable, the order service cannot take
  payment."

And equally:

- **Keep the real technical terms.** Do not simplify `interface`, `dependency`,
  `webhook` or `idempotency` out of existence. Precision is the point.
- Define each technical term once, in plain language, at the moment it is
  first needed.
- Do not replace precise terminology to make the vocabulary feel easy. The goal
  is not simple language. The goal is language that is hard to misunderstand.

Illustration:

> **Avoid:** Payment fulfilment is subsequently facilitated by an externally
> hosted capability.
>
> **Prefer:** The order service sends a payment request to the payment
> provider. The payment provider is external. Your organisation does not run
> it.

---

## Diagrams and their text equivalent

The diagram is the workspace, not an illustration beside the text. On a wide
screen it takes the available width and the explanation sits adjacent to it.

- Nodes carry an identifier and at most one qualifying line — a name and a
  category. Prose belongs in the teaching panel, never inside a node.
- Nodes size to their content. Truncated labels are a defect.
- Connectors run edge to edge through deliberate empty gutters. A connector
  drawn between two node centres passes through both nodes and through their
  labels; that is a geometry error, not a spacing preference.
- Detail for the active node appears in an adjacent panel, revealed when that
  node becomes active.
- At narrow widths, change the layout. A vertical trace is better than a
  shrunken architecture diagram nobody can read.
- The page background covers the viewport.

The visible text equivalent stays, and stays visible — it is a
representation, not a fallback. But it must not compete with the diagram or
restate the teaching panel. A compact trace is usually enough:

```
Current trace
1. Customer website → Order service
2. Order service → Payment provider
```

with detail available on request. Accessibility must not produce visual
overload; two full copies of the same prose on one screen is its own failure.

---

## Novice and experienced learners

The beats above are calibrated for someone meeting the vocabulary for the first
time. An experienced learner finds full scaffolding tedious, and tedium is also
a failure.

- Keep every stage learner-paced, so a confident learner moves quickly.
- Make the worked example short enough to skim, not a cutscene.
- Never gate progress behind a correct answer. Explain and continue.
- Put optional depth in a disclosure, never in the main path.
- Do not offer a "skip the teaching" control on a foundational activity. It
  becomes the default route and the activity teaches nothing.

---

## Failure modes

Name them in review. Each has been observed in this repository or its
predecessor.

**Mystery interaction.** The learner is given controls before knowing what they
mean. *This is what `examples/progressive-estate/` did.*

**Interactive textbook.** The learner must read a large amount before doing
anything. *This is what the first Discovery Interrogator did.*

**Guess the designer's answer.** The learner is asked to infer an intended
response they have not been given the knowledge to reach.

**Label quiz.** Interaction tests vocabulary recall instead of building a
mental model. *This is what the Discovery Interrogator's first sorter did, and
why it was rebuilt.*

**Overloaded screen.** Diagram, controls, terminology and explanation all
demand attention at once.

**False minimalism.** Text is removed until the learner no longer understands
the task. *The second failure of `examples/progressive-estate/`.*

---

## Review checklist

For a foundational activity:

- Are the pre-taught terms the minimum the next step needs, and no more?
- Is the first instance of each interaction demonstrated rather than requested?
- Is the current learning target stated on screen while the learner works?
- Does every state answer: what am I looking at, what do I do, why does it
  matter?
- Does feedback explain the technical consequence rather than score?
- Is each principle named after it has been experienced?
- Does support reduce across repetitions?
- Is one term used for one concept throughout?
- Could any sentence be read as a metaphor rather than a mechanism?
- Is anything on screen unnecessary to the current objective?
- Does any connector cross a node or its label?
- Is any node label truncated?
- Does the text equivalent restate the teaching panel?

An activity that teaches nothing has failed, however well it works.
