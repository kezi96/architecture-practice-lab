# Goal — Read the deployment diagram

`domains/runtime/activities/read-the-deployment-diagram/` — **to be created by
this job.**

Domain: Runtime and Infrastructure (`runtime`). Level: Foundational.
Status on completion: `draft`.

## This is a build job

The activity does not exist. Build it.

The five completed activities — `follow-one-order`, `who-owns-this-record`,
`read-the-address`, `pick-the-pipe`, `who-are-you` — are the calibration for
conventions, copy and quality. Read them. **Do not copy their interaction
mechanics.**

## What this activity teaches

How to READ a deployment view. Not how to design one.

A beginner sees a deployment diagram as a collection of boxes. This activity
should leave them reading the relationships the boxes encode: **boundaries,
nesting, labels, connections, instances** — and, just as importantly, refusing
to read things the diagram does not encode.

The learner should stop asking *"what are all these boxes?"* and start asking:

- what software is here, and where does each piece run?
- what contains what?
- which of these labels is software and which is the thing running it?
- which parts communicate, and where is each end of that connection deployed?
- how many running copies does the diagram actually show?
- what does this diagram prove, and what am I about to assume?

## Learning outcomes

1. distinguish an application or service from the environment that runs it;
2. read nested deployment boundaries;
3. identify where a named component is running;
4. follow a connection between deployed components;
5. recognise that one logical system can contain several deployed parts;
6. distinguish what a deployment diagram shows from what it does not prove;
7. interpret a small realistic deployment view without vendor-specific
   knowledge.

## Terms to teach, accurately and concisely

deployment, runtime, host, server, virtual machine, container, process or
service, database, instance, environment.

Do not assume any of them is already understood. Use the established defined-
term treatment (`components/term-tip.js`) where it helps, but the first
teaching occurrence of a term must make sense without discovering a tooltip.

## The distinctions that must stay accurate

**Application or service** — software that performs some function.

**Runtime or host** — the environment in which that software executes.

**Virtual machine** — a software-defined computer with its own operating-system
environment.

**Container** — a packaged runtime unit that shares more of the underlying host
than a full virtual machine does. Say that much and stop; container internals
are not this activity.

**Instance** — one running copy of something. Never imply that an instance is
always a virtual machine.

**Database** — the careful one. "Database" can mean the stored data, the engine
or service running it, or the deployed component, depending on context. The
`deployment-view` schema has three kinds — `environment`, `host`, `software` —
precisely so the diagram can be explicit about which it means rather than
leaving it ambiguous. Use the diagram's own labels and be clear.

## The boundary with Activity 9

Activity 9, *Where does it run?*, owns placement and design decisions. This
activity teaches reading and interpretation. A learner who finishes it should
be able to read a deployment view; they should not have been told which
deployment is better, or asked to choose one.

## Interaction

**Make deployment nesting and location visible.** A realistic deployment view
with nested boundaries, where selecting something shows its containment path,
highlights the runtime that holds it, and traces a connection to both its
endpoints and where each of them is deployed.

The representation must make *what runs where?* obvious by position, not by a
sentence claiming it. A strong direction is a **deployment x-ray**: nested
boundaries the learner can select into, peel back, or emphasise as either
software or runtime.

**Do not reuse** the growing estate diagram, the data comparison and lineage
view, the staged request trace, Pick the pipe's integration workbench, or Who
are you's identity-flow swimlane. Choose the representation that makes
containment visible, and justify it by what it makes easier to see.

The scenario data is validated by the `deployment-view` scenario type, added in
commit `c15aaeb` for this job. Declare `requireInstances` and
`requireNestingDepth` — this activity teaches both, and the opt-ins exist so
that it says so.

## Shape

Orient on *one system, several places to look* → pre-teach how to read nesting
on a tiny worked example → read one component's containment path as a worked
example → software versus host → follow a connection → one logical system with
several deployed parts → instance count → **what the diagram does not tell
you** → an independent reading challenge on a slightly richer view → a compact
recap, and a short retrieval check only if it adds something.

Support reduces. No unaided interpretation before a worked one.

## Deliberately deferred

Kubernetes, pods, clusters, availability zones, regions, autoscaling, load
balancers, subnets, routing, serverless, containers versus VMs as a design
decision, high-availability architecture, disaster recovery, orchestration,
deployment pipelines. Naming one once where accuracy demands it is acceptable;
the learner must never need any of them to succeed.

## Vendor neutrality

Vendor-neutral first. This must not look like a cloud-vendor certification
diagram. If a product is named at all, name the category first and the product
only as an instance, and the activity must stay correct if that product were
renamed tomorrow.

## Artefact

Every activity ends with something the learner can take away. Decide what is
genuinely useful here — a reading of one deployment view, with what it shows
and what it does not prove, is the obvious candidate — and make it record the
learner's own work, not the activity's.
