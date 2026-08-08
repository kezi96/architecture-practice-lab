# Goal — Prototype 1

## What are we actually solving? — Discovery Interrogator

Domain `discovery`. Activity `what-are-we-actually-solving`.

This file says what the build is for. It is not the review standard, it sets
no thresholds, and it names no criteria. `CRITERIA.md` decides whether the
build passes, and the reviewer never reads this file — a stated intention is
not evidence that the intention was met.

---

## Learner outcome

The learner should leave able to interrogate a technology-shaped request
before designing against it, and should have felt the problem definition
change under them as evidence arrived.

Concretely, they should be able to tell the difference between what a client
asked for, what the client appears to want, and what the evidence says the
problem actually is — and should have experienced that these three can point
in different directions.

## Why the fictional case exists

A client arrives with an apparently reasonable request: move to microservices
on Kubernetes. It is not a foolish request, and the activity must not treat it
as one. It is a proposed solution wearing the clothes of a requirement.

The learner interrogates it. As evidence accumulates, the problem should stop
being "how do we do this migration" and become something the original request
does not describe. The point is not that the client was wrong. The point is
that the problem the learner would have designed against at minute one is not
the problem that survives discovery.

The case is fictional, and must be labelled as such. Its numbers are
illustrative and must never be presented as benchmarks.

## The commitment that makes it work

The learner commits to an initial reading of the problem before the main
evidence is available. Without that commitment there is no felt change — only
a document being revealed in order. The commitment is what turns the reveal
into a correction of the learner's own position rather than a story they
watched.

## The transition to their own work

Having practised the method on the fictional case, the learner applies the
same reasoning to a real request from their own working life. This is not a
blank form bolted onto the end. It should be recognisably the same
interrogation, carrying the same structure, now pointed at something the
learner actually cares about.

The fictional case and the learner's own work must stay separate. Nothing from
the invented client may leak into the learner's own output.

## What the learner takes away

A Markdown discovery and problem-framing note, built from their own material:
the original request, the current problem statement, confirmed requirements,
constraints, assumptions still to validate, solutions under consideration,
important unknowns, and the next discovery questions to ask.

It must be honest about what it is. It is the output of one framing exercise
that a practitioner can take to a meeting or put in a repository — not a
complete discovery pack, and it should say so on its face.

## Scope boundaries

The activity already exists, published at version 1.0.0, with the deterministic
checks passing. This work brings that implementation up to the review standard.
It is a refinement, not a rebuild, and behaviour that already works should
survive it.

In scope: the single activity directory, its generated exports, its teaching
notes, and any shared component change the activity genuinely requires.

Out of scope: new domains, taxonomy changes, other activities, redesign of the
design system, and any change to `../open-psychology-interactives`, which is
reference only.

The activity must work when downloaded on its own and opened over `file://`,
with no network access of any kind.

## What successful completion means

The activity teaches architectural discovery by making the learner do it. A
learner who commits to an early reading, investigates, and watches the problem
change should be able to explain afterwards what changed and what evidence
changed it. They should not be able to obtain that experience by clicking
through without thinking, and they should not be handed a score that tells
them how well they discovered.

The prose should read as though a practitioner wrote it for another
practitioner: short near the interaction, explanatory after the experience,
never lecturing before the learner has done anything.

And the learner should finish holding something they can use on Monday.
