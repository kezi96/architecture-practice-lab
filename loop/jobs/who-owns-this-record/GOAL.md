# Goal — Who owns this record?

`domains/data/activities/who-owns-this-record/`

Domain: Data and Ownership. Level: Foundational. Status: `draft`.

## What this activity is

The foundational Data and Ownership activity. One customer, Maya Patel, appears
in three of the estate's systems and the copies do not agree. The learner works
out which system should be trusted for each fact, discovers that the answer
changes from one attribute to the next, and then causes a stale copy to be used
and watches what it delivers.

It is also the activity that takes apart the sentence "the CRM owns the
customer". Anyone who already says that is the target audience.

## The four learner outcomes

1. **The same fact can appear in several systems.** One entity, several
   records, held in different places for different reasons.
2. **Duplicated values can disagree.** A copy holds what it last received, and
   that can be older than the source.
3. **An authoritative source is the source trusted for a defined fact in THIS
   estate.** Authority is granted, in a particular estate, for a particular
   fact. It is not a property of the product category.
4. **Authority can differ by attribute.** One system is not necessarily
   authoritative for everything about an entity, and in this estate it is not.

Three terms taught — **duplicated data, authoritative source, attribute-level
authority** — and one qualified: **system of record**, named only to say what
it does not mean.

## What it deliberately does not teach

How a copy gets there. "Holds what it last received" is the entire model.

ETL, change data capture, event streaming, brokers, iPaaS, API gateways,
webhooks, polling, push versus pull, queues and eventual consistency all belong
to later integration and data-movement activities. Naming a mechanism here
would teach it badly, in passing, to a learner still assembling three terms.

Master data management, golden records, matching and deduplication, data
quality scoring, governance roles and data protection law are likewise out of
scope.

## This activity has already passed manual learner review

A human has worked through it in a browser, across two rounds, and approved
the learner experience — the seven states, the copy, the comparison table, the
cause-and-effect lineage interaction, the feedback design and the artefact.

**This job is therefore a regression review, not a redesign brief.**

The builder must not:

- restructure the seven states, or add or remove one;
- replace the table or the lineage view with a different mechanic;
- turn state six back into a multiple-choice question;
- rewrite copy that no criterion fails;
- refactor shared components that no criterion implicates.

The builder must:

- treat every criterion failure as a claim needing evidence in the code or the
  generated output;
- make the narrowest change that clears the failure;
- leave everything else exactly as it is.

A review that returns no failures is a successful review, and the expected
outcome here.

## The one thing that is load-bearing and looks like a mistake

In the worked example, **two systems hold the same stale email and neither is
authoritative**. That is deliberate. A learner who leaves believing the value
most systems agree on is the right one has learned something actively false, so
the example refutes majority-voting by construction.

Anything that makes the authoritative value also the majority value destroys
the lesson. `APL-TEC-03` exists to catch exactly that.

## Why it is still `draft`

Publishing is a separate human decision. Nothing in this job may change
`status`.

## Where the standard lives

`docs/interactive-learning-standard.md` — the Guided Technical Apprenticeship,
interaction variety, and the rule that clear language is not the same thing as
basic content.

`LEARNER_COPY_STYLE.md` — the prose standard.

`CLAUDE.md` — the product rules, including the two exports and the metadata
contract.
