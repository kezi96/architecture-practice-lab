# Tasks — Read the deployment diagram

Implementation units for
`domains/runtime/activities/read-the-deployment-diagram/`.

These are units of work, not a design. Where a unit says *decide*, decide — do
not wait to be told, and record what you decided and why in the file it belongs
to.

**Status: built.** `domains/runtime/activities/read-the-deployment-diagram/`
holds `activity.html`, `activity.css`, `activity.js`, `copy.js`,
`metadata.json` and `teaching-notes.md`, with `index.html` and
`standalone.html` generated from them. `scripts/check-all.py` exits 0 with the
focused suite registered.

Unit by unit:

| Unit | Status |
| --- | --- |
| 1 Read before building | done |
| 2 Choose the representation | done — a deployment x-ray of nested lists; reasoning and the six rejected alternatives are in the header of `activity.html`, the short form in `activity.js` |
| 3 Declare the scenario | done — `deployment-view`, `requireInstances: 2`, `requireNestingDepth: 4` |
| 4 Build the deployment view | done — three views: a three-box test view, the production view taught on, and a richer claims view for unit 9 |
| 5 Build the interaction | done — selection shows the containment path and the runtime, connections report both ends and both places, kinds and marks are words before they are borders, nothing is disabled |
| 6 Build the states | done — ten states, worked before unaided, hints on states three and four only |
| 7 The careful ones | done — instances stop at drawn copies, six statements split three and three, both senses of "database" are separate boxes |
| 8 Terms | done — eleven terms, defined visibly on the state that first needs them |
| 9 The artefact | done — the components located, the connections traced, the settled statements and three lines of the learner's own; a worked selection is never in it |
| 10 Tests | done — `scripts/test-read-the-deployment-diagram.py` (registered in `check-all.py`) and `scripts/test-read-the-deployment-diagram-run.js` |
| 11 Before reporting completion | done — see the report |

**Repair cycle 1.** Three review failures, all in `copy.js`, all fixed:

- **APL-INT-05** — state seven's worked example ended by saying how many
  copies there were and where, which is the answer to the question directly
  under it. The demonstration now shows only what selecting a component in two
  places does, and the answer that fits is a claim about what the count
  licenses rather than a second copy of what the boxes already say.
- **APL-LAN-03** — the container definition said "shares more of the host
  underneath it" on the state before `host` is defined. It now says "the
  machine underneath it". Two generic uses of "service" before that term is
  defined went the same way, and the `service` definition now says which of
  the two senses this estate's names carry.
- **APL-OUT-03** — the answer that fits was first in both question sets. It is
  second on state seven and third on state nine, still authored and still
  never shuffled.

Each has a regression test in both suites, and the guard that would have
caught the second one — no definition and no state may use a term defined
after it — is now applied to every term.

---

## 1. Read before building

`CLAUDE.md`, `docs/interactive-learning-standard.md`, `LEARNER_COPY_STYLE.md`,
`docs/accessibility.md`, and the five finished activities — for conventions,
copy calibration and quality, **not** for their mechanics.

Read `scripts/check-scenario.py`'s `check_deployment_view` and the
`deployment-view` fixtures in `scripts/test-checks.py` before writing any
scenario data. The schema is small and it is already decided; the tests say
exactly what it will and will not accept.

## 2. Choose the representation

Containment is the relationship this activity exists to teach, so the
representation has to make containment visible by POSITION. Nesting shown by
indentation in a list, or by a sentence, is not this.

Decide the shape and record the reasoning — and the alternatives rejected, with
the reason for each — in the header of `activity.html`, with the shorter form in
the header of `activity.js`. The five mechanics already used are out:

- Follow one order's growing estate diagram;
- Who owns this record?'s value-by-system comparison;
- Read the address's staged request trace;
- Pick the pipe's integration workbench;
- Who are you's identity-flow swimlane.

Constraints that are not negotiable: no ES modules, ES5 in components, no
framework, works over `file://`, usable at 320px and at 400% zoom, honours
`prefers-reduced-motion`, and nothing scrolls the page sideways at any width. A
diagram wider than its space scrolls inside its own container; the learner must
never have to pan an oversized canvas blindly to find a box.

## 3. Declare the scenario

`scenario.type` is `deployment-view`. The type exists for this job — see commit
`c15aaeb`.

Three kinds, and no more: `environment`, `host`, `software`. Use them to be
explicit where English is ambiguous. A managed database service is a `host`
named for the service, containing `software` named for the database; that is
how the diagram says which sense of "database" it means, and unit 7 depends on
it.

Declare both opt-ins. This activity teaches multiple instances, so
`requireInstances` must be at least 1; it teaches nesting, so
`requireNestingDepth` must be at least 3 — environment, host, software. Neither
is imposed on other deployment views, which is why they are opt-ins and why
declaring them here is the activity saying what it teaches.

Instances are how one logical component gets more than one place to run. A
component placed through its instances declares no `in` of its own; the checker
requires one or the other, never both.

## 4. Build the deployment view

The scenario data, in `copy.js`. A small realistic view: an environment, at
least two runtimes, a component that runs in more than one place, a database
component in a service that holds it, and connections between deployed
software.

Vendor-neutral. It must stay correct if any product in it were renamed.

Then a second, slightly richer view for unit 9's independent challenge. Richer
means more to read, not more kinds of thing.

## 5. Build the interaction

Whatever the representation, these must be true of it:

- selecting a component shows its containment path, all the way out;
- selecting a component identifies the runtime holding it;
- selecting a connection shows both endpoints and where each one is deployed;
- software and runtime are distinguishable without colour;
- everything selectable by pointer is selectable by keyboard, and the diagram's
  structure is available as text in reading order;
- nothing is disabled, ever, and nothing that looks selectable is not.

Three layers, kept apart: the diagram SHOWS the relationship, the status line
IDENTIFIES what is selected and its path, the explanation NAMES the principle.
Do not describe the same containment three times.

## 6. Build the states

Orient → pre-teach nesting on a tiny case → read one component's path as a
worked example → software versus host → follow a connection → one logical
system with several deployed parts → instance count → what the diagram does not
tell you → an independent reading challenge → recap.

The worked reading comes before any unsupported one. Support reduces across the
interpretation tasks; the last has no hint.

## 7. The careful ones

**Instances without overclaiming.** Two depicted instances mean two depicted
instances. Nothing in the copy, the feedback or the recap may turn that into
availability, failover, load distribution or zone separation. This is the
single easiest sentence to write here and get wrong.

**What the diagram does not prove.** The learner separates statements the
diagram supports from statements it does not. The checker deliberately does not
validate this — a generic vocabulary of unexpressible properties would be a
second thing to keep in sync and would lie the moment the schema gained a
field. So it is on you and on the focused suite: every statement offered as
unsupported must be one this diagram genuinely cannot settle, and every one
offered as supported must be readable off it.

**Database.** Be explicit about which sense is meant, every time.

## 8. Terms

deployment, runtime, host, server, virtual machine, container, process or
service, database, instance, environment. Defined where first needed, in no
more than two plain sentences, never softened. Use `components/term-tip.js`.
The first teaching occurrence must make sense without opening a tooltip, and
nothing a learner has to DO may live only in one.

## 9. The artefact

Decide what is worth taking away, and make it record the learner's own reading
— what they worked out about this view, and what they concluded it does not
prove — rather than the activity's content. An outcome the learner did not
produce is not in it.

## 10. Tests

A focused Python suite for the teaching and technical decisions, and a headless
JavaScript suite for behaviour, following `test-who-are-you.py` and
`test-who-are-you-run.js`. Register the Python suite in `scripts/check-all.py`.

Between them they must cover, at minimum:

- software versus runtime is readable without colour;
- a containment path is complete and correct for every component;
- a traced connection reports both endpoints and both locations;
- a component with several instances is reported as several instances and
  nothing more;
- no copy anywhere claims availability, failover or load distribution;
- every unsupported statement is genuinely unsupported by the scenario data;
- no interpretation is in the document before the learner acts;
- reset twice is identical;
- two copies of the activity on one page stay independent;
- reduced motion preserves every stage of the reading;
- no page overflow at a narrow width and at a wide one, with the diagram fully
  drawn.

Do not make tests brittle against animation duration or pixel coordinates.

## 11. Before reporting completion

Open it locally, including over `file://`. Test the main paths, the worked
examples, reset twice, and the artefact in both states. Paste `standalone.html`
twice into one page and confirm the copies are independent. Test keyboard-only
operation, narrow and wide, visible focus, reduced motion, and reading without
colour. Check the console. Run `python3 scripts/check-all.py` and report the
result.
