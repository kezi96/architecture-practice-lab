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

## Concrete technical language

The rule above says *name the actor*. This section says what that means in
practice, because the commonest way to break it is not corporate register. It
is compression: a sentence gets shorter, an actor turns into a role noun, and
the result is brief, accurate and much harder to picture.

**Short is not the same as clear.** The target is an experienced lecturer
explaining a diagram to a student, out loud.

### Named actor, concrete action, clear consequence

Write:

> Order Service sends a request to Payment Service and waits for a response.

Not:

> The starter initiates an exchange and waits for the far side.

Avoid abstractions that stand in for a system that could simply be named:

- *starter*, *initiating side*, *far side*, *counterpart*, *the other party*
- *information holder*, *information seeker*, *requesting party*
- *mechanism choice*, *exchange behaviour*, *retrieval occurs*

Where the copy genuinely has to speak about any system — a definition, a
recap — say **the system that** does the thing, not a role noun invented for
the sentence: "the system that has the new information", not "the holder".

Prefer a verb with a subject to a noun that hides one:

| Prefer | Not |
| --- | --- |
| Payment Service sends a response. | Response delivery occurs. |
| Customer Platform checks for a new status. | The information seeker initiates retrieval. |
| Order Service cannot carry on until Payment Service answers. | The interaction is blocking for the initiator. |

Technical precision stays. The sentence *around* the technical term is
ordinary English.

### Questions the learner is asked

Ask them as questions a person would ask:

> Which system sends the first message?
> Does that system have to wait for a reply?
> What happens if the receiving system is unavailable?

Not:

> Say which system starts an exchange, and whether the starter has to wait.

### Do not ask a rhetorical question when a statement is clearer

If the learner is not actually expected to answer, say the thing.

> **Avoid:** And what did the order service still have to wait for?
>
> **Prefer:** The order service still waited for the integration platform to
> accept the message.

The same goes for *Notice that…* and *Watch what happens to…* attached to
something already on screen. An instruction to look is only worth its words
when the learner would otherwise look somewhere else.

### Explain once

An interactive activity has three layers, and each one has a different job.
Using two of them for the same job is the commonest way a good screen becomes
a tiring one.

| Layer | Job |
| --- | --- |
| Visual | show what happened |
| Status and transcript | show the state that matters, and stand as the text equivalent |
| Explanation | name the technical principle |

So: do not show a behaviour, then restate it in a status panel, then narrate
it again in a paragraph. After a run, the explanation says the **result** and
the **principle** — not the sequence the learner has just watched and can
still read beside it.

This is not licence to delete the text equivalent. Where the visual is
`aria-hidden`, its transcript is the only representation some readers get, and
it stays visible. What goes is the third telling, in prose.

### Habitual AI constructions

These are not banned words. They are constructions that arrive by habit
rather than by decision, and each one costs a learner something:

- *The key is…*, *The point is…*, *What matters is…* — announces importance
  instead of explaining.
- *This is not X; it is Y* and other unasked-for contrasts — answers an
  argument the learner has not had.
- *Rather than…* used to reframe a sentence that was already clear.
- Compressed rhetorical fragments. *Two ways, one message.*
- A vague label where the system has a name.
- Explaining something clearly and then explaining it again, one abstraction
  higher, in the next sentence. The second sentence is the one to cut.

Use any of them where it genuinely improves the explanation. The test is
whether you would say it out loud to one student.

### Nutshell definitions

A learner meets `push`, `pull`, `polling`, `webhook`, `synchronous`,
`asynchronous`, `queue`, `batch`, `SFTP`, `REST API` and `SOAP` in the same
hour. Keeping the real term is required (see above); assuming it is understood
is not.

Give every important technical term a definition of one or two plain
sentences, at the moment it is first needed:

> **Polling** — Asking again and again, on a timer, whether anything has
> changed.
>
> **Asynchronous** — The system that started does not need the receiving work
> finished before it carries on.

Order the teaching **experience → plain explanation → technical name**. The
learner watches Order Service wait, reads *it could not carry on until Payment
Service answered*, and only then meets the word `synchronous`. Leading with
the term and defining it afterwards makes the learner decode instead of
recognise.

Check every definition for technical accuracy before it ships. A definition
that is easy to read and wrong is worse than the term on its own.

### Defined terms on screen

Where an important term appears in learner copy, mark it up so its definition
is available without leaving the sentence:

- the term is **visibly bold** and still reads as ordinary running text;
- its definition appears on **hover, keyboard focus and tap** — never hover
  alone, which excludes keyboard and touch entirely;
- the definition is exposed to assistive technology, not only drawn;
- the popover is small, restrained, and dismissible with `Escape`;
- it must not cover the workspace the learner is being asked to look at.

`components/term-tip.js` is the implementation.

**A tooltip is support, not a hiding place.** Nothing a learner needs in order
to do the current step may live only inside one. At the first important
teaching moment, the surrounding sentence and the visual still have to make
the concept understandable on their own. The tooltip answers *remind me what
polling means*, not *find the hidden text or fail*.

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

### Affordance honesty

If a control looks available, the learner must be able to use it.

Staging an activity so that some things open later is right. Showing the
later things as dead form controls in the meantime is not. A row of dropdowns
is a promise; a learner who tries one and cannot move it does not conclude
"I am early", they conclude "this is broken" — and they are not wrong to,
because the interface said otherwise.

Three honest options, in order of preference:

1. **Hide it** until it becomes relevant.
2. **Show the value, not the control.** If the learner needs to know what the
   setting currently is, print it as text. A value makes no promise, so there
   is nothing to disappoint.
3. **Explain the lock in place**, if it must be visible and inert.

A note next to a disabled control saying when it will open is option 3 done
badly: it is read after the learner has already tried the control, which is
one press too late.

This applies to the primary action as well. A button whose label does not
match what pressing it will do — *Send the request* on a state where the
request is a demonstration the learner is watching — misdescribes the moment
in the same way.

### Interaction variety

The instructional rhythm is consistent across the project. The interaction
mechanic is not, and must not become so.

Choose the representation that makes the technical concept **visible**. The
first two activities settled the rhythm, not the mechanic: *Follow one order*
needed a progressive diagram because a trace is a shape; *Who owns this record?*
needed a comparison table and a lineage view because duplicated values are a
grid and a stale copy is a path. Neither is a house style. Reproducing either
by default — or the eight-state progression, or a third round of
multiple-choice — is how a curriculum becomes one activity printed sixteen
times.

Representations worth reaching for, where the subject genuinely has that shape:

progressive architecture diagrams; data-lineage views; sequence and interaction
traces; network reachability maps; request and response timelines; latency
waterfalls; token and authentication flows; dependency and failure propagation;
topology rewiring; deployment placement; configuration experiments; comparison
matrices; interactive tables; state-transition diagrams; queue and message-flow
simulations; before-and-after architecture views; and small quantitative charts
where the concept is genuinely quantitative.

The list is a prompt, not a menu to work through. The test for any of them is
one question:

> **Does manipulating this representation make the technical concept easier to
> see?**

**A dynamic concept usually wants a dynamic representation.** Where the subject
is movement, waiting, accumulation, propagation, timing or sequence, prefer
showing the behaviour over describing it. Those are exactly the properties
prose is worst at: a paragraph saying "the caller waits until the receiver
answers" is a claim, and a token that stops moving while a status reads
*Waiting* is the thing itself.

This is not a demand for animation everywhere. A static subject wants a static
representation, and an animation on a concept that does not move is the
decoration this section warns about. The test below is still the test.

If the answer is no, it is decoration, and decoration costs the learner
attention that the concept needed. A well-chosen table beats a badly motivated
diagram every time. Equally, a concept with a shape deserves that shape: three
systems and a stale value drawn as three paragraphs of prose is a failure of
nerve, not restraint.

Two practical rules:

- Do not add a visualisation for novelty, and do not avoid one for consistency.
  Both are the same mistake made in opposite directions.
- A mechanic reused because it genuinely fits is not repetition. A mechanic
  reused because it already exists is.

### Clear language is not the same thing as basic content

This is a curriculum rule, and it is the one most likely to be misread from the
foundational activities alone.

The first activities deliberately hold the conceptual load down. *Follow one
order* teaches four words. *Who owns this record?* teaches three and qualifies
a fourth. That is not the register of the product; it is the register of week
one, and it exists so that a learner has somewhere to put everything that comes
afterwards.

Everything after it must increase **technical depth substantially** while
keeping the same plain sentences, the same worked-example-first scaffolding and
the same refusal to hide behind jargon. The style is fixed. The difficulty is
not.

Concretely, the planned progression runs into:

- HTTP, DNS, TLS, ports, and locating a failure between them;
- REST, SOAP, webhooks, polling, queues and file transfer;
- push versus pull, and synchronous versus asynchronous;
- authentication versus authorisation; SSO, OIDC, OAuth, SAML, service
  identity;
- network reachability: subnets, firewalls, load balancers, private endpoints;
- delivery semantics and idempotency;
- integration topology: brokers, iPaaS, API gateways;
- replication, change data capture and eventual consistency;
- latency, timeout, retry and cascading failure;
- on-premises, VM, PaaS, SaaS, containers, Kubernetes, serverless;
- COTS and SaaS extension models, and upgrade constraints;
- RTO and RPO, failover, observability;
- architecture views and decision records.

None of those may be simplified away, renamed into something friendlier, or
reduced to an analogy that a practitioner would not recognise. A learner who
finishes this curriculum should be able to hold an argument with an
infrastructure engineer, not describe one.

The target is a **simple explanation of increasingly sophisticated technical
architecture**. It is not beginner content forever, and an activity that stays
at week-one depth because week-one depth was comfortable to write has failed
this standard as surely as one that is unreadable.

Two practical consequences:

- A later activity may assume every term an earlier one established. Re-teaching
  "interface" in the queues activity wastes the budget that activity needs for
  delivery semantics.
- The scaffolding stays even when the subject is hard. Worked example first,
  one manipulation, a visible consequence, a named principle afterwards. The
  harder the topic, the more that shape earns its place.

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
- Does every sentence name the system that acts, rather than a role noun
  invented for the sentence?
- Does any important technical term appear before it has a plain definition?
- Is any definition reachable only by hovering?
- Does anything a learner must do depend on finding a tooltip?
- Could any sentence be read as a metaphor rather than a mechanism?
- Is anything on screen unnecessary to the current objective?
- Does any connector cross a node or its label?
- Is any node label truncated?
- Does the text equivalent restate the teaching panel?

An activity that teaches nothing has failed, however well it works.
