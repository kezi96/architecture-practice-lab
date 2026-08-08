# Architecture Practice Lab
# Learner-Facing Copy Standard

**Filename:** `LEARNER_COPY_STYLE.md`

**Purpose:** Use this guide when writing or revising learner-facing copy
anywhere in this repository.

Adapted from the copy standard of Open Psychology Interactives (MIT), which
solved this problem well. The structure, the editorial levels, the density
bands and the QA checklist are that document's. The domain guidance, the
examples and the professional-practice sections are new.

This is a writing and interaction standard, not a word-count reduction
exercise.

The central problem it solves is **hierarchy, timing and cognitive load**. An
activity can contain excellent architectural thinking and still feel heavy,
because too much of that thinking arrives at the exact moment the learner is
meant to act.

The target rhythm is:

> **short setup → do something → notice something → brief explanation → continue**

During active work, keep prose extremely focused. After the learner has seen
the thing happen, explanation can deepen.

---

## 1. Core principle

> **The closer the learner is to doing something, the less prose they should
> have to read.**

Somebody about to choose, drag, compare, predict, place, sequence or run
something needs:

- a clear task;
- the minimum context needed to perform it;
- one or two things worth noticing;
- a reason to continue.

They usually do **not** need, at that moment:

- the full mechanism;
- every operational caveat;
- every alternative technology;
- a survey of how three vendors do it;
- your rationale for designing the activity this way;
- a preview of the debrief;
- a restatement of what the interface already shows.

Immediate feedback should normally answer:

> **What should I notice from what just happened?**

One feedback box has **one intellectual job**. If a state is simultaneously
telling the learner whether they were right, explaining the mechanism,
qualifying it, comparing alternatives, and previewing the debrief, it is
overloaded. Move some of it.

---

## 2. Target voice

Write as:

> **an experienced architect reviewing a design with somebody competent —
> who knows exactly what matters, does not need to prove it, and explains
> more only when it becomes useful.**

The voice should be natural, concise, confident, conversational but
professional, conceptually precise, concrete, easy to scan, and occasionally
memorable.

It should **not** sound like:

- vendor documentation;
- a conference talk abstract;
- a consultancy deliverable;
- a certification syllabus;
- generic AI explanation;
- a script narrating every design decision;
- somebody who keeps pausing the exercise to explain what the exercise is for.

### 2.1 Spoken-language test

Prefer wording a good architect could plausibly say aloud in a review.

Prefer:

> The median is fine. The tail is not.

over:

> It is important to appreciate that the latency degradation manifests
> predominantly in the upper percentiles of the response-time distribution
> rather than in measures of central tendency.

Prefer:

> Same diagram. Different failure domain.

over:

> The component topology remains structurally identical notwithstanding its
> reassignment to an alternative availability boundary.

The shorter version is not less intelligent when the interaction has already
supplied the evidence.

---

## 3. Keep the technical vocabulary

Do not replace precise terminology with vague everyday wording to sound
approachable. If the term is part of the learning, teach it plainly once and
then use it normally.

> **Back-pressure** is what a system does when it cannot accept more work:
> it refuses, rather than queueing indefinitely.

Then keep saying *back-pressure*. Do not re-explain it every time.

The same applies to: idempotency, quorum, partition, tail latency, blast
radius, coupling, cohesion, seam, cache coherence, eventual consistency,
saturation, contention, fan-out, circuit breaker, bulkhead, drift, cognitive
load, conway's law, reversibility, capability, boundary.

The goal is **plain precision**, not avoidance of the discipline's language.

Do the opposite too: where a term is genuinely contested or vendor-inflated —
*serverless*, *microservice*, *event-driven*, *platform* — say so rather than
quietly picking one meaning.

---

## 4. Editorial levels

Classify every piece of learner-facing prose into one of four levels. These
are **editorial categories**, not interface labels.

### ACTIVE COPY

What the learner needs **now** to act and notice the result: short setup, task
instruction, prediction question, control hint, immediate result, one key
interpretation, next action. Should be the shortest, most concrete copy in the
activity.

### OPTIONAL DEPTH

Worth preserving, does not need to interrupt: fuller mechanism, secondary
consequence, an important operational caveat, the arithmetic behind a figure,
an alternative approach, a measurement qualification.

Homes: a disclosure, an expandable panel, a secondary note, an optional
"Why?" section. It should reward curiosity, not block progress.

### LATER DEBRIEF

Synthesis that becomes useful **after** the experience: conceptual
integration, comparison of approaches, what this implies for the learner's own
system, limits of the model, links between stages, the wider argument.

May be longer, because the learner now has something concrete to think with.

### REMOVE / MOVE TO TEACHING NOTES

Repeated caveats; author rationale; facilitator instructions; suggested
discussion prompts; "this pairing is useful to demonstrate because…";
defensive prose pre-empting every misreading; prose narrating what the diagram
already shows; explanations already made clearly elsewhere.

Instructor-facing material belongs in `teaching-notes.md`.

---

## 5. The learner rhythm

1. **Orient** — what is the problem, what is about to happen?
2. **Commit** — ask for a prediction or a judgement where useful.
3. **Act** — let them manipulate, compare, place, sequence, run.
4. **Notice** — point at the relationship that matters.
5. **Explain briefly** — the smallest explanation that makes sense of it.
6. **Continue** — send them into the next useful action.
7. **Deepen later** — disclosure and debrief carry the larger argument.

The activity should not repeatedly become:

> prompt → click → large explanation → next instruction → another large
> explanation → disclosure → more explanation

Prefer:

> **action → consequence → one takeaway → next action**

---

## 6. Trust the interaction

The diagram, the simulation, the latency curve, the dependency graph, the
comparison table — these are part of the explanation. Let them teach.

> **Do not narrate what the learner can already see unless the sentence
> directs attention to a meaningful relationship.**

Good:

> Throughput stopped rising three steps ago. Latency did not stop rising.

Poor:

> Throughput is 4,200 requests per second and p99 latency is 840 milliseconds,
> as shown in the chart above.

The question is not *can this sentence describe the display?* It is *does this
sentence help the learner notice something the display alone does not
organise?*

---

## 7. Do not explain the discovery before it happens

Instructions should tell the learner **what to do**, not explain in advance
why the result will matter.

Prefer:

> Now take the second replica out.

over:

> Removing the second replica is instructive because it demonstrates that
> quorum-based systems degrade discontinuously rather than proportionally once
> the majority is lost.

Let them see it, then explain it.

Pre-task copy is for establishing the task, defining unfamiliar controls,
stating essential boundaries, and asking for a prediction. It is not for
delivering the conclusion the activity exists to produce.

---

## 8. Dynamic copy

JavaScript-generated text deserves the strictest editing, because it appears
exactly when the learner is doing something.

**In this repository, substantial dynamic prose lives in a `COPY` block, not
inline in rendering functions.** See
[`docs/authoring-an-activity.md`](docs/authoring-an-activity.md); it is
enforced by `scripts/check-copy.py`. The reason is editorial rather than
architectural: prose assembled from string fragments inside a render function
gets reviewed as code, and stops being edited like writing.

When revising, read the whole `COPY` block top to bottom as one piece of
writing. That is what it is for.

Cover: prediction feedback, correct/incorrect responses, result cards, slider
updates, preset messages, reveal states, challenge feedback, stage-unlock
text, empty states, reset messages, retry messages, dynamic labels,
conditional warnings, tooltips, and artefact-not-ready reasons.

### 8.1 Prediction feedback

Acknowledge the choice; state the key consequence; point at the next task.

> Correct. The write succeeded and the read still returned stale data. Now
> make that happen on purpose.

For a wrong answer, explain **why the distinction matters**, not everything
known about the topic.

Good:

> Too strong. A partition is a reason to decide what to sacrifice, not a
> reason to call the system broken.

### 8.2 Correct / incorrect

Do not mechanically reward a right answer with "Correct!" plus a paragraph.
Sometimes the best feedback is:

> Exactly. The queue was never the bottleneck.

or:

> Not this time. Those two services fail together.

Correctness is secondary to the conceptual observation.

### 8.3 Result cards

Answer: what changed, what did not, and what is the one relationship worth
noticing?

> The median held at 40 ms.
> The 99th percentile went from 90 ms to 2.1 seconds.
> Throughput did not fall.
> **The system is not slower. A few users are having a very bad time.**

### 8.4 Sliders and presets

A slider should not produce a fresh paragraph every time the message has not
changed. Prefer short state labels, concise summaries, values updating
visually, and one interpretation only when the state crosses into a genuinely
different regime.

### 8.5 Buttons

A button should reveal the consequence, the key comparison, one brief
interpretation, and a next action — not an essay. Deeper material goes
somewhere else.

### 8.6 Stage transitions

Use a bridge, not a recap.

> You removed one replica and nothing happened. You removed the second and
> everything stopped.
> Now do the same thing to the coordinator.

### 8.7 Challenge feedback

Challenges tolerate slightly more explanation, because the learner is
consolidating. Still focus on the distinction being tested, and do not repeat
the whole debrief after every item.

### 8.8 Progressive disclosure

Use it where the learner may reasonably want the deeper answer now but most
do not need it to continue: "why does that happen?", the mechanism, the
arithmetic, alternative approaches, measurement limitations.

A disclosure is not a dumping ground for every paragraph removed from the
active task. Edit it too.

### 8.9 Reset, retry and not-ready

Keep them functional.

> Reset complete.

> Try a different partition.

> Change the timeout and run it again.

For an artefact that is not ready yet, say what is missing, in one sentence:

> Record a decision on all four options first.

Avoid motivational filler. These are practising professionals. Trust them.

---

## 9. One box, one job

Before finalising a dynamic state, ask what it is *for*: confirm the
prediction, correct one misconception, point out one contrast, state one
result, identify one boundary of inference, or prompt the next action.

If the answer is "all of these", split it or move some of it. Two or three
short sentences are fine when they work towards **one** idea.

---

## 10. Repetition and caveats

> **A caveat gets one home.**

Do not repeat the same qualification in the opening, the prediction feedback,
the result panel, the disclosure, the debrief and the limitations. Search the
whole activity for the idea before adding it again.

### 10.1 Necessary framing

Keep the essential boundaries, stated once and proportionately:

- a simulation is not a benchmark;
- these numbers are invented and are not anybody's production figures;
- this scenario is fictional;
- an activity is not an audit of the learner's own system;
- a model that omits the network is omitting the interesting part.

Usually one or two short sentences.

### 10.2 Professional nuance

Preserve it, but place it where it becomes useful:

- a latency percentile is a measurement, not an experience;
- an architecture diagram is a claim about intent, not a description of
  behaviour;
- a pattern named in a book is not a decision;
- "it depends" is only useful when you say what it depends on;
- a benchmark measures the benchmark.

These belong in optional depth, challenge feedback, the debrief or the
limitations — not all before the first interaction.

### 10.3 Defensive over-explanation

Remove prose whose main function is to pre-empt every possible misreading.
Signs: several sentences starting "This does not mean…"; long lists of what
the activity cannot establish; caveats after every dynamic result; arguments
defending the design of the activity; answers to objections nobody has raised.

The aim is not to remove caution. It is to stop caution being the dominant
experience.

---

## 11. Openings

Establish the interesting problem, the contrast, and what the learner will do.
Not a literature review, not a definition.

Typical target: **roughly 20–45 words**.

> Every service here has a 99.9% availability target, and the system as a
> whole does not come close.
> In this activity you will find out where it went, one dependency at a time.

Longer is allowed when essential context genuinely cannot be supplied later,
but it should be a deliberate choice.

---

## 12. Learning objectives

One sentence, roughly **15–30 words**, focused on the central intellectual
move. Do not inventory every subskill.

Prefer:

> By the end, you should be able to say what a shared dependency does to an
> availability target, and why adding a retry can make it worse.

---

## 13. Instructions

Usually **1–3 short sentences**. Imperative verbs: choose, compare, drag,
place, reveal, predict, inspect, try, switch, move, sequence, remove, run,
trace, split.

Good:

> Drop the timeout to 200 ms. Run it three times. Watch the retry count.

Poor:

> It is useful to reduce the timeout because doing so demonstrates that
> aggressive timeouts can amplify load during partial degradation, which is
> important when configuring clients.

Act first, explain after.

---

## 14. Prediction questions

They work when they create a genuine commitment. Isolate the key contrast,
offer plausible alternatives, avoid long stems, and do not give away the
result. Let the options carry some of the intellectual work.

Do not add a paragraph before the question explaining the distinction the
learner is meant to predict.

---

## 15. Immediate feedback

Typical warning range: **roughly 15–40 words**, one principal idea.

A five-word result may be perfect:

> **Same design. Different blast radius.**

A 60-word explanation may be justified where that depth is genuinely useful.
The question is always: *is this the right amount of explanation at this
moment?*

---

## 16. Live result text

Typical warning range: **roughly 20–50 words**. A good result card is often:
observation, comparison, conceptual anchor.

Do not pad a concise state to meet a target, and do not compress a necessary
explanation to stay under one. These are warnings against uncontrolled
growth, not templates.

---

## 17. Conceptual anchors

Short, memorable lines are encouraged when they **compress an argument the
learner has just experienced**:

> **The system is not slower. A few users are having a very bad time.**

> **You did not remove the dependency. You hid it.**

> **Every retry is a small denial-of-service attack you wrote yourself.**

> **The diagram was right. The runtime was not.**

An anchor should name a distinction, compress a result, be earned by the
interaction, and be easy to carry forward. Do not manufacture slogans because
the style guide contains some. If a short line oversimplifies something
genuinely contested, do not use it.

---

## 18. Debriefs

The debrief is where the activity can breathe. It may be longer, because the
learner now has an experience to interpret.

It should synthesise rather than replay; connect the stages; name the larger
distinction; preserve nuance; address real limitations; and show why the
interaction mattered.

Do not simply repeat the prediction, each button result, every displayed
value, or caveats already stated.

> **What can the learner now understand that was hard to explain before they
> used this?**

Write that. Two to four genuinely distinct sections beat seven overlapping
ones. A workable structure: what happened / what it means / what it does not
establish / why the distinction matters.

---

## 19. Limitations

Newly useful boundaries, not a second debrief. Before keeping one, ask
whether it has already been said, whether it is important enough to keep,
whether "limitations" is really its best home, and whether it changes how the
learner should read the activity.

---

## 20. Instructor versus learner copy

Facilitation advice, demonstration order, discussion prompts and author
rationale belong in `teaching-notes.md`. The learner page contains what the
learner needs. Do not blur the two.

Remove from learner-facing pages: "notes for whoever is running this", "start
with A versus D", "ask the room what they notice", "this pairing is useful
because…", "from the front, run stage 1 first".

---

## 21. Preserve sophistication

A concise activity must not become a simplistic one. Do **not**:

- remove a distinction because it is technical;
- turn contested practice into a rule;
- erase real operational limitations;
- replace precise terminology with vague language;
- convert a diagnostic into a checklist;
- imply causation the model does not support;
- collapse "this happened in the simulation" into "this happens";
- collapse a measurement into an experience;
- present one vendor's model as the general case;
- turn practitioner-level content into introductory simplification;
- shorten every paragraph by a fixed percentage.

Instead: **move depth to the point where it becomes useful.** A long debrief
can be excellent. A long result card is usually suspicious.

---

## 22. Domain-sensitive guidance

### Architectural Decision-Making

The artefact is the lesson. Keep the distinction between a constraint, a
preference and an assumption visible at all times, and never let an activity
imply there was one right answer when the point is the reasoning. Prefer
"what would have to be true for the other option to win?" to "which is best?".

### Distributed Behaviour

Let the failure happen before naming it. These activities lose their force
when the mechanism is explained in advance. Keep clear distinctions between
what the client saw, what the server did, what the network did, and what the
model assumed. Do not let "eventually consistent" stand in for a description
of actual behaviour.

### Scale and Performance

Preserve measurement precision. Keep apart: the metric, the percentile, the
workload, the model and the conclusion. Never present a simulated number as a
benchmark. Prefer "at this arrival rate, the queue does not drain" to "this
system is too slow". Say what a figure would not survive.

### Resilience and Failure

Distinguish a failure from an incident and an incident from an outage. Keep
blast radius, detection and degradation separate — they fail independently.
Avoid heroic framing; most useful resilience is boring and designed in
advance.

### Evolution and Modernisation

Preserve the difference between coupling that is technical and coupling that
is organisational, and between a seam that exists and a seam somebody wishes
existed. Do not let a migration read as inevitable or costless; a step that is
not independently worth doing is a step worth questioning.

### Socio-Technical Architecture

Preserve competing readings and levels of description. Keep apart: the
observed team structure, the inferred cause, the alternative explanation, and
the recommendation. Where useful, the structure

> **Observed** / **Possible inference** / **Not established**

does real work here. Do not let it imply that only one reading is ever
legitimate when the evidence is genuinely contestable, and do not turn
Conway's law into a slogan that explains everything.

---

## 23. Calibrated exemplars

**Deliberately empty for now.**

This section will hold four or five before-and-after pairs drawn from real
published activities, showing timing and hierarchy rather than phrases to
copy.

It is empty on purpose. §17 asks that an anchor be *earned by the
interaction*, and the same applies to an exemplar: a before-and-after
invented before any activity exists would be a fabricated example of a
standard nobody had yet had to meet. Write the first few activities, find the
places where the copy genuinely improved, and record those.

Until then, §§1–22 and 24–28 are the whole standard.

---

## 24. Revision workflow

**Step 1 — read the whole activity.** `activity.html`, `activity.js`,
`copy.js`, `teaching-notes.md`, `metadata.json`. Never revise from the markup
alone.

**Step 2 — identify the central teaching claim.** Write down privately the
one or two ideas the learner should carry away. Use it to decide what
deserves emphasis.

**Step 3 — trace the real journey.** Follow it in order, including every
state created by JavaScript. What is seen first, what is clicked, what
appears, what changes, what stays on screen, what the debrief says. Source
order is not experience order.

**Step 4 — classify.** Mark each unit ACTIVE / OPTIONAL DEPTH / LATER DEBRIEF
/ REMOVE. Do not put these labels in the interface.

**Step 5 — find repetition before rewriting.** Search for repeated ideas and
choose the best home for each.

**Step 6 — rewrite active copy first.** Opening, instructions, prediction,
immediate feedback, result cards, transitions. Make the interaction move
before polishing the debrief.

**Step 7 — consolidate caveats.** For each, ask where it does the most work,
and put it there.

**Step 8 — move instructor rationale** into `teaching-notes.md` rather than
deleting it.

**Step 9 — check depth survived.** This is a redistribution pass, not a
deletion contest.

**Step 10 — run it as a learner.** Does the page keep moving? Does a click
reveal too much? Is the explanation arriving at the right time? Is a caveat
repeated? Does the debrief feel earned?

**Step 11 — read it top to bottom as one experience.** Individually good
sentences can still be exhausting in sequence. Watch the transitions.

**Step 12 — preserve correctness.** Do not change calculations, scoring,
branching, data meaning, accessibility semantics, or labels whose wording is
tied to code, unless that is the task. When changing a dynamic string, check
that interpolated values still work.

---

## 25. Editing heuristics

- **A paragraph immediately after a click** — assume it is too long until
  proven otherwise. What single idea must survive?
- **A paragraph beginning "What this does not mean…"** — search for the same
  caveat elsewhere first.
- **A result card with more than one "because"** — it may be doing debrief
  work.
- **Instructions containing "because"** — the explanation probably belongs
  after the action.
- **A result describing every visible value** — cut it to the relationship.
- **The same warning at top and bottom** — keep the stronger one and change
  the other section's job.
- **A disclaimer longer than the opening hook** — check whether nuance has
  been mistaken for necessary framing.
- **A wrong-answer response explaining three alternative technologies** —
  move them later unless choosing between them is the point.
- **Every dynamic state ending in a caveat** — consolidate it.
- **A debrief that reads like a transcript** — rewrite it as synthesis.

---

## 26. Copy-density guidance

Warning thresholds, **not** templates.

| Copy type | Typical range |
| --- | --- |
| Opening hook | roughly 20–45 words |
| Learning objective | 1 sentence, roughly 15–30 words |
| Pre-task instruction | 1–3 short sentences |
| Prediction feedback | roughly 15–40 words |
| Live result | roughly 20–50 words |
| Immediate feedback | one principal idea |
| Artefact not-ready reason | one sentence |
| Debrief | may be substantially longer |

A brilliant five-word result should not be padded to twenty. A genuinely
necessary 60-word explanation is fine at the right moment. Do not rewrite to
a quota; use the ranges to notice when a state has quietly become an essay.

`python scripts/check-copy.py --stats` prints word counts per `COPY` entry so
these bands can be applied by eye.

---

## 27. What not to optimise for

Shortest possible page; lowest word count; identical box lengths; identical
sentence structures; simplified vocabulary at all costs; cheerful tone;
maximum friendliness; maximum explanation; mechanically consistent feedback
length; fixed percentage reductions.

The goal is a better **learning rhythm**. A long page with strong hierarchy
works well. A short page can still exhaust, if every action triggers another
explanation.

---

## 28. QA checklist

**Orientation** — Can I tell what to do within a few seconds? Is the opening
about the interesting problem rather than the author's rationale? Is the
objective focused on the central move? Is the essential framing brief?

**Active task** — Do instructions tell me what to do rather than explain the
result in advance? Does a button reveal an essay? Does immediate feedback
carry more than one idea? After something interesting happens, does the copy
let me continue? Is a result panel mixing observation, mechanism, caveat and
comparison? Is the `COPY` block edited as carefully as the markup?

**Trusting the interface** — Am I being told something the diagram already
shows? If I repeat visible information, am I directing attention to a
relationship? Could the interaction carry more of the teaching?

**Repetition** — Has this caveat appeared elsewhere? Does it have one sensible
home? Is this necessary framing, useful nuance, or defensive
over-explanation?

**Timing** — Is the explanation arriving before the learner could discover the
result? Have I explained why a manipulation matters before they tried it?
Could this move to optional depth, or wait for the debrief?

**Feedback** — Does each box have one job? Does correct/incorrect feedback
focus on the distinction being tested? Does it point at the next action?

**Instructor versus learner** — Is facilitator material visible to learners?
Should any of it move to `teaching-notes.md`?

**The artefact** — Does the export contain what the learner actually decided,
rather than a template? Does the not-ready message say what is missing? Would
this be worth pasting into a real repository?

**Debrief** — Does it synthesise rather than replay? Does it connect the
observations into an argument? Do the limitations add something new?

**Intellectual quality** — Have I kept the terminology that matters? Kept
uncertainty where the evidence is uncertain? Kept competing approaches where
they matter? Turned a diagnostic into a rule? Collapsed observation into
inference? Collapsed a simulation into a claim about the world? Removed a
difficult idea because it was difficult? Does it still sound intelligent?

**Voice** — Would a good architect say this aloud in a review? Is it confident
enough not to qualify every sentence? Natural without being generic? Is there
a strong conceptual line where one has been earned?

**Final check** — Read it end to end and ask:

> **Does this feel like short setup → do something → notice something →
> brief explanation → continue?**

If not, keep editing.

---

## 29. Final instruction

Do not treat this as a request to make the copy shorter. Treat it as a request
to **rebuild the hierarchy of explanation**.

Preserve the architecture. Preserve the distinctions. Preserve the
interesting complications. Put each piece of explanation where it does the
most teaching.

During the interaction: **say what matters, then let them act.**
Afterwards: **give the nuance somewhere it can actually be understood.**

### Accessibility exception

Do not remove or weaken text that provides a non-visual equivalent for a
diagram, chart, animation or visual result. Accessibility text is not
redundant because a sighted learner can see the same thing. Distinguish
visible prose that unnecessarily narrates a visual — which may be shortened —
from text equivalents, tables, captions and `aria` content, which must
preserve the information needed to understand the result without seeing it.
See [`docs/accessibility.md`](docs/accessibility.md).

### Scope

This is a copy and information-hierarchy standard. Do not redesign a working
interaction, replace controls, change visualisations or alter sequencing
merely because different copy might suit a different design. If an activity
appears to need a UX redesign rather than a copy revision, flag it separately.
