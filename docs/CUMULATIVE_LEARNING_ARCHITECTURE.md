# The cumulative learning architecture

Contributor documentation. Nothing here is learner-facing, and nothing here
should be paraphrased onto a page: if a learner needs to know it, it belongs
in the pathway's own copy.

It records why the product has three layers instead of one, what the project
state actually is, where the persistence boundary runs, how the coherence
rules are grounded, and what the level words mean.

---

## 1. The problem this solves

The activity library was a good library and a poor course. Nineteen
activities, each excellent on its own, each with its own scenario, and no
reason for a learner to meet them in any particular order. A learner finished
one, exported an artefact, and started again somewhere else.

Two things were missing.

**Accumulation.** Architecture is the discipline of living with a decision you
made three months ago. Nothing in a twenty-minute activity can teach that,
because nothing in it is three months old. It needs one artefact that survives
across sessions and gets harder to change.

**Consequence across a boundary.** Each activity taught its own domain
honestly and stopped at the edge of it. The interesting failures are at the
edges: a driver recorded during discovery is what makes a synchronous
integration wrong, and neither the discovery activity nor the integration
activity can see that.

So: a third layer, above the activities rather than inside them.

---

## 2. The three layers

```
Layer A   Concept Labs                domains/<domain>/activities/<slug>/
          One idea. Self-contained. Downloadable. Stores nothing.
          Unchanged by any of this.

Layer B   Guided Architecture Project pathway/
          One continuing architecture. Each domain contributes to it.
          Earlier choices become later constraints.

Layer C   Architecture Studio         the last stage of pathway/
          Lenses, coherence, pressure profile, evolution, the pack.
```

### The rule that holds it together

**No activity knows the pathway exists.** No activity reads project state, and
none writes it. That is not tidiness — it is the whole of what keeps a
downloaded folder self-contained and a standalone export honest. An activity
that read the project would work on the site and be broken everywhere else the
product promises it works.

The pathway reads *from* the activity system — titles, levels, summaries,
hrefs, all from `metadata.json` — and never the other way round.

### What the learner should feel

> I learned something. I used it. My architecture changed. That choice had a
> consequence. Something I said earlier matters now. I can see a tension. I
> can revise it. I am building something real.

Rather than:

> I filled in another form. I completed another quiz. I got another score. I
> moved to another unrelated example.

Every design decision below is downstream of that difference.

---

## 3. The learner journey

The order is the taxonomy's order, and it is declared in
`data/domains.json` and nowhere else.

```
 1  Discovery      what are we actually solving?
 2  Decisions      what would you have to believe for the other option?
 3  Systems        what is this responsible for, and what stops without it?
 4  Integration    what crosses this, and what happens when it is not there?
 5  Identity       who is calling, and who vouches for them?
 6  Data           who is authoritative, and how old is the copy?
 7  Runtime        where does it run, and what can reach it?
 8  Platforms      inside the platform, beside it, or outside it?
 9  Reliability    when it degrades rather than dies, what happens?
10  Studio         all of it, at once
```

### Why Decisions moved to second

It used to be last, on the reading that decision-making is where the other
seven domains arrive. That conflated two subjects that happen to share a word.

*Deciding explicitly* — evidence against assumption, options against
constraints, rationale, trade-off, revisit trigger — is a discipline a learner
needs **before** they start choosing mechanisms, because it is the discipline
that makes the later choices recordable at all. A learner who has not met it
records seven mechanism choices and no reasons.

*Sequencing change through an estate that cannot stop* genuinely does need
everything else, and it moved to the Studio's Evolution section, where it can
operate on an architecture the learner actually built.

Hence the rename: `Decisions and Evolution` → `Decisions and Trade-offs`. The
domain now covers one subject, and the name says which.

### Why the Studio is not a tenth domain

It has no activities, no artefact of its own to teach, and no practice
question. It is where the other nine arrive. Putting it in `data/domains.json`
would have given it a card on the home page, a nav entry and a domain colour,
all of which would be lies about what it is. It is a stage in
`data/pathway.json` and is added to the stage list in `pathway/pathway.js`.

---

## 4. Where the facts live

One source per fact, as everywhere else in this repository.

| Fact | Source |
| --- | --- |
| Which domains exist, their names, colours and **order** | `data/domains.json` |
| What each domain contributes to the project | `data/pathway.json` |
| The estate: what systems exist and what they own | `data/estates/retail-reference.json` |
| The project: the request, evidence, options, failures | `data/projects/retail-guided.json` |
| Every activity's title, level, length, summary | its own `metadata.json` |
| The learner's decisions | their browser |

`scripts/build-pathway.py` compiles the first five into
`pathway/pathway-data.js`, which is committed and `--check`-ed like every
other generated file.

Two things it deliberately does **not** read from `data/pathway.json`:

* **the order of the stages** — it sorts by the taxonomy's own order, so the
  pathway cannot disagree with the home page about which domain comes second.
  This is why `stages` is a map keyed by domain slug rather than a list: a
  list has an order in it, and that order would be a second copy of the
  taxonomy.
* **the labs on each stage** — every activity in the domain is listed, in the
  order the domain page uses, read from the per-activity metadata. A stage
  declares one `focusLab` for emphasis, and that is the only activity slug in
  the file.

### Estate versus project

The estate holds facts that are true whatever anybody is trying to build:
which systems exist, what each owns, that warehouse management exchanges
files. It is shared with several standalone activities.

The project holds one piece of *work* inside that estate: a request, the
people who made it, the evidence behind it, the options it forces. None of
that belongs in an estate that three activities import.

The one deliberate overlap is `estateZones` in the project file, which says
which trust zone each system sits in. That restates structurally what the
estate says in prose ("outside the organisation entirely", "vendor SaaS"). It
lives in the project because zones are how *this* project reasons about trust
and the standalone activities that share the estate do not use them.

---

## 5. The project state

Owned by `components/project-store.js`. One object per stage, named after the
stage.

```
schemaVersion   1
scenarioId      "retail-guided"
savedAt         ISO string, set on every save
project         { title }

discovery       problemStatement, classified{}, reviewed[], drivers[],
                outcomes[], constraints[], assumptions[], openQuestions[],
                ownDrivers[{id, text}]
decisions[]     { id, questionId, selectedOption, rationale, tradeoff,
                  revisitTrigger, driverRefs[], status }
systems         responsibilities{capability -> system}, confirmedDependencies[]
integration     interfaces[{ id, from, to, style, contractOwner,
                  onUnavailable, note }]
identity        zones{system -> zone}, crossings{interface -> control},
                actors[]
data            authorities[{ id, valueId, authority, writers[], readers[],
                  freshness }]
runtime         placements{component -> runtime}, reachability{component -> zone}
platforms       placements{requirement -> seam}
reliability     responses[{ id, scenarioId, effect, fallback, monitoring }]
evolution       waves{change -> wave}
progress        appliedStages[], practised[]
```

### Stable ids, never display text

Every internal reference is an id from the scenario data — `drv-…`, `sys-…`,
`cap-…`, `opt-…`. Learner text is only ever a value, never a key. Rewording a
driver in `data/projects/retail-guided.json` therefore cannot orphan a saved
project, and a saved project cannot be matched by prose.

### What is derived rather than stored

| Derived | By |
| --- | --- |
| Coherence findings | `components/architecture-coherence.js` |
| Risks (the findings at `tension`) | the same |
| The suggested evolution changes | the same, from the findings |
| The pressure profile | `components/architecture-profile.js` |
| Every diagram and its text equivalent | `components/architecture-canvas.js` |
| The Architecture Design Pack | `components/project-pack.js` |

None of it is written to storage. A stored finding could disagree with the
architecture it describes, and the first time that happened nobody would know
which was wrong.

---

## 6. The persistence boundary

This is the one place the product's "nothing is stored" claim changed, and it
is scoped deliberately.

| | Stores | Transmits |
| --- | --- | --- |
| An activity, on the site | nothing | nothing |
| A downloaded standalone activity | nothing | nothing |
| The guided pathway | the project, in `localStorage` | nothing |

Rules:

* The key is `apl.project.v<schemaVersion>.<scenarioId>`. A future schema
  writes to a different key rather than over a project this version can read.
* **State is not storage.** The state model knows nothing about
  `localStorage` and the adapter knows nothing about architecture, which is
  why the whole thing is exercised in node by `scripts/test-pathway-run.js`
  including the storage-unavailable path.
* If storage is unusable — private window, locked-down profile, quota — the
  store falls back to **session-only** mode. Everything behaves identically
  and nothing survives a reload. It says so; it does not fail.
* Availability is tested by writing, not by checking for the object. A
  private window can hand you a `Storage` that throws on `setItem`.
* A document from a **future** schema version is never silently discarded or
  half-read. It is reported as unopenable, kept in place, and the learner is
  offered the file and a reset.
* Everything on the way in is capped and stripped of control characters,
  whether typed or imported. Unknown keys are dropped rather than merged.
* **Nothing reaches the DOM as HTML.** `pathway/pathway.js` contains no
  `innerHTML`. That is the whole of the injection defence, and it is why a
  project file cannot carry markup into the page.

### Why the home page does not show "continue where you left off"

It would have to read storage from the site root before the pathway had run.
Over `file://` a stored project belongs to whatever origin the browser decided
the file has, which is not something to build a visible promise on. The
pathway page knows whether it is starting or resuming, and says so on arrival.

---

## 7. Where the earlier choice comes back

The point of the whole layer. Each of these is grounded in two things the
learner recorded, and each is resolvable by changing either one.

| Earlier | Later | What is said |
| --- | --- | --- |
| Discovery keeps "order capture continues when fulfilment is unavailable" | Integration draws a synchronous wire to the warehouse | Potential tension with an earlier architectural driver |
| Decisions chooses "accept the order, then fulfil it" | Integration makes acceptance wait | A connection that undoes the decision |
| Systems gives a responsibility to one system | Data names a different system authoritative for its value | Authority and responsibility in different places |
| Data allows two writers | — | Potential ownership conflict |
| Identity leaves a zone crossing with no control | — | Unresolved crossing |
| Runtime puts unattended work on a session-dependent runtime | — | Placement tension |
| Discovery keeps an availability driver | Runtime places that work in one location | Availability tension |
| Platforms places a requirement beyond the published seam | — | Upgrade pressure |
| Reliability says capture stops when the warehouse does | Discovery said it must not | A failure that stops the thing you said must not stop |
| Evolution retires an interface before its replacement | — | Sequence tension |

None of them says "wrong". Where the model genuinely cannot tell — which is
most of the interesting cases — it says what it can see and asks what the
learner intends. Dropping the earlier driver is always an available answer and
is offered as one.

---

## 8. Coherence: philosophy and constraints

`components/architecture-coherence.js`. Three severities:

| | Means |
| --- | --- |
| `good` | Two choices agree, and it is worth knowing that they do. |
| `review` | Something is unstated, or a cost has been taken without being named. Not wrong. |
| `tension` | Two recorded choices pull against each other, and the architecture does not say what gives. |

Hard rules, and they are not negotiable:

* **No score.** No grade, no percentage, no single number. A figure over a set
  of judgement calls teaches that architecture has a right answer.
* **Every rule is deterministic.** Same state, same scenario, same findings,
  in the same order.
* **Every rule is clearable.** `scripts/test-pathway-run.js` exercises each
  rule twice — once in a state that raises it, once in a state that clears it.
  A rule that cannot be cleared is a verdict, not a finding.
* **Every finding names the choices it rests on**, in the learner's own terms,
  and asks a question rather than issuing an instruction.
* **Nothing is a law of architecture.** Every rule is a consequence of one
  fictional estate plus the teaching model. "Warehouse management exchanges
  files" is a fact about Contoso and about nothing else.

Rule ids are stable and are what `changeTemplates` in the scenario file key
off, so the evolution cards are generated from the architecture rather than
from a list somebody wrote.

---

## 9. The pressure profile

`components/architecture-profile.js`. Six dimensions: coupling, failure
propagation, operational burden, change friction, vendor dependence,
consistency pressure.

* Five **ordinal** positions — nothing recorded, low, moderate, raised, high.
  There are no percentages and no units, because the underlying model is a
  small count of contributions and 63% would be a fabricated measurement.
* **They are never summed.** They trade against each other: pushing failure
  propagation down usually pushes operational burden up. A total would hide
  exactly the thing the profile is for.
* Every dimension carries the list of choices that raised it and the list that
  lowered it, in the learner's own terms. **The explanation is the point**; a
  chart with no such list would be decoration.
* No contribution is worth more than one step. A weighted scheme would need a
  defence this teaching model cannot give.

Drawn as bars rather than a radar: a five-position ordinal reads honestly as a
bar and dishonestly as a smooth polygon.

---

## 10. The canvas

`components/architecture-canvas.js`. Seven lenses over one architecture:
context, systems, integration, identity, data, runtime, reliability.

* **Every system keeps the same cell** whatever the lens. Switching lens
  changes what is emphasised and what is written on each system — never where
  anything is. That is what makes it recognisable as the same estate.
* The cells are in `data/projects/<id>.json`, so the layout is canonical data.
* The SVG is `aria-hidden`; the readout beside it is the representation and is
  never hidden at any width. Same rule as `components/estate-diagram.js`.
* Nothing is operated by dragging. Every change is a labelled control.
* Connections are routed orthogonally through bands that provably contain no
  node — row gutters, and the corridors between and beside columns.
  `scripts/test-pathway-run.js` routes every pair at 4, 2 and 1 columns and
  asserts that no segment enters any node's box.

---

## 10a. The Architecture Studio

Six panels over the accumulated project, and none of them starts blank.

| Panel | What it does |
| --- | --- |
| **Inspect one system** | Everything the project records about one system, in one place. Seven lenses cannot do this: the runtime view knows where it runs, the data view knows what it decides, and neither can show both. It also lists the findings that mention it. |
| **Coherence review** | Every finding, severity-first, each with the choices it rests on and a jump back to the stage that would resolve it. |
| **Pressure profile** | Six ordinal pressures with the reasons each moved. |
| **Stress it again** | The same derivation the Reliability stage uses, offered here so that revising a decision and seeing what it did do not need two pages. |
| **Evolution and sequencing** | Change cards generated from the findings the architecture actually raised, placed into Now / Next / Later / Revisit by a labelled select. |
| **Architecture Design Pack** | Eighteen sections, built from the project, with "Not yet developed" where the learner has not worked yet. |

### Evolution: generated, not templated

The change cards come from `candidateChanges` in
`components/architecture-coherence.js`, keyed on the **rule ids of findings
the project actually raised**. An architecture with no findings gets no
cards and is told why. A roadmap that recommends work the architecture does
not need is a template.

One change — retiring the interface a replacement makes redundant — declares
a `requires`, and the `evolution-sequence` rule raises a tension when it is
placed in a wave at or before its prerequisite. Correcting the order clears
it. That is the smallest complete example of the whole layer: a choice, a
consequence, a revision, and the consequence going away.

Sequencing is a **select**, not a drag. There is no drag-and-drop anywhere in
the pathway.

### The three exports, still not conflated

| | Contains | Built | Where |
| --- | --- | --- | --- |
| Activity export | the activity, no learner state | offline, committed | `components/copy-activity.js` |
| Artefact export | one activity's work | in the browser | `components/artefact-export.js` |
| Architecture Design Pack | the whole project | in the browser | `components/project-pack.js` |

They share no code. The pack is a third shape — many stages, one document —
and folding it into the artefact exporter would have muddled "the thing I
just made" with "everything I have decided".

---

## 11. What Foundational, Intermediate and Advanced mean

Cognitive demand, never visual complexity. More buttons is not Advanced.

**Foundational** — the learner is learning to *recognise* the concept. Strong
scaffolding, a controlled case, one main idea, interpretation immediately
after the action.

**Intermediate** — the learner *applies* the concept to make an architectural
judgement. More than one relevant variable, realistic ambiguity, the learner
chooses, the consequence is visible, and the explanation connects the choice
to the architecture.

**Advanced** — the learner *integrates* several concepts under ambiguity or
constraint. Competing concerns, reduced scaffolding, no single trivially
correct answer, earlier knowledge required, and the learner has to justify or
revise rather than answer.

Every domain must end with at least one of each.

---

## 12. Current coverage

Every domain now ends with at least one of each level. `metadata.json` is the
source; this table is a working note and will go stale — check the domain
pages, not this.

| Domain | Foundational | Intermediate | Advanced |
| --- | --- | --- | --- |
| Discovery | What are we actually solving? | Which facts change the design? | Frame it when people disagree |
| Decisions | Fact, assumption, decision, or question? | Draw what you found | Make the trade-off visible |
| Systems | Follow one order | Who owns the work? | Redraw the boundary |
| Integration | Pick the pipe | Read the API contract; The message that arrived twice | Wire them up |
| Identity | Who are you, and who says so? | The token that opened the wrong door; Who can reach what? | Draw the boundary |
| Data | Who owns this record? | Same data, four places | Two writers, one truth |
| Runtime | Read the address; Read the deployment diagram | Where does it run? | Design the deployment |
| Platforms | Read the platform seam | Fit the requirement | Inside or outside the platform? |
| Reliability | What fails with it? | It got slow, not broken | When it breaks at 2am |

### The two reclassifications, and what they cost

*Wire them up* and *Draw the boundary* moved from Intermediate to Advanced.
Both were **strengthened first and relabelled second**; changing `difficulty`
without doing the work would have been a lie on a card.

What changed in each:

* the closing challenge stated a **sequence** — wire, then run, then read;
  move, then run, then read — with a tick on each step. It now states two
  **outcomes** and says nothing about the route, which interface to reach
  for, or which part is on the wrong side.
* two retrieval items were added to each that the activity **cannot answer
  from itself**. *Wire them up* needs the duplicate-delivery model from
  *The message that arrived twice* and the contract-change model from
  *Read the API contract*. *Draw the boundary* needs the reachability model
  from *Who can reach what?* and the claims model from *The token that opened
  the wrong door*.

The point of both additions is the same: a topology can be correctly drawn
and still wrong, and a boundary can be correctly placed and still crossed by
something it does not see. Neither activity could ask for that judgement
before.

Their test suites were updated to hold the new shape rather than the old one:
`scripts/test-wire-them-up.py` and `scripts/test-draw-the-boundary.py` now
assert that the challenge asks for outcomes rather than steps, that it names
neither the answer nor the count, and that the retrieval reaches outside the
activity.

## 13. What this layer must not become

Named here because each of them is a plausible next step and each would be
wrong.

* General-purpose architecture modelling software. This is a constrained
  educational studio over one scenario.
* An arbitrary drag-and-drop canvas.
* Cloud persistence, accounts, or multi-user collaboration.
* Any runtime AI or model call.
* Fake cost models, fake benchmarks, or invented measurements presented as
  numbers.
* A fifty-field architecture questionnaire.
* Nineteen activities converted into project forms.
* Long prose pages between the interactions.

The product has to stay small enough for somebody else to understand and
adapt. That is the whole licence proposition.
