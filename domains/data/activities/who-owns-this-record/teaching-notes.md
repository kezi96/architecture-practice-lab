# Who owns this record? — teaching notes

## Intended level

Foundational. No prior architecture vocabulary is assumed beyond the idea that
an organisation runs more than one system. It pairs well after **Follow one
order**, which establishes system, responsibility, interface and dependency,
but it does not depend on it: the three terms here are defined from scratch.

Anyone who already says "the CRM owns the customer" is the target audience.
The activity exists to take that sentence apart.

## Objectives

By the end a learner should be able to:

- recognise when the same fact is stored in more than one system;
- identify the authoritative source for a fact in an estate, and say what
  makes it authoritative;
- explain why authority can differ from one attribute to the next;
- describe what goes wrong technically when an integration reads a fact from a
  system that holds only a copy.

## Duration

About ten minutes alone. Twenty to twenty-five with a debrief, which is where
most of the value is for a group.

## Preparation

None. It runs in a browser with no network access and no account. If you are
running it from the front, open it once beforehand and step to state five so
you have seen the principle appear.

## How to run it from the front

Ask the prediction question below **before** revealing anything. Then work
states one to three together, and let people answer states four, five and six
themselves or in pairs.

The moment to slow down is state four. When the answer turns out to be the
order service rather than the customer platform, stop and ask why anyone
expected the customer platform. The answer is almost always "because it is the
customer system", and that is the misconception the whole activity is aimed at.

## The prediction question

> One customer exists in three systems. If the three disagree about her email
> address, how would you decide which one is right?

Take answers before starting. You will usually get some version of "whichever
two agree" or "the most recent one". Write them on the board. The worked
example in state three refutes the first directly — two systems hold the same
stale value and neither is authoritative — and the consequence in state six
refutes the second, because a copy can be refreshed recently and still be
older than the source.

Coming back to the board at the end is the strongest part of the debrief.

## Activity sequence

| State | What happens | Kind |
| --- | --- | --- |
| 1 | One customer, three systems, copies disagree | read only |
| 2 | Authoritative source is defined, and scoped to an estate | read only |
| 3 | Contact email — revealed and explained | worked example |
| 4 | Status of order 4471 — chosen, with a hint | guided practice |
| 5 | Marketing consent — chosen, no hint; then the principle | independent |
| 6 | Maya changes her email; the learner wires the notification service | cause and effect |
| 7 | Four terms, then it ends | recap |

State six is the only state where the learner changes the estate rather than
reading it. The source cards carry no addresses when it opens — they say
"Value shown after the change" — because the disagreement in this state has to
be the learner's own doing rather than something already waiting on the screen
when they arrive. Pressing **Maya changes her email** moves the customer
platform's value and leaves the two copies where they were; the learner then chooses which
source the notification service reads, and sees the address that actually goes
out. Choosing a copy is not blocked — the old address is delivered, visibly,
before any explanation appears. That is the point of the state, and it is worth
letting a group choose wrongly on purpose the first time.

The control that leads into the recap says **Finish**, not Continue.

Seven states rather than eight. The principle is the resolution of state five
rather than a state of its own, because it is only worth stating once the
learner has answered twice.

## Debrief questions

1. Two systems held the same email address and neither was authoritative. Why
   is "most systems agree" not a rule you can use?
2. The customer platform was authoritative for the contact email and the
   consent, but not for the order status. What decided that?
3. Reporting holds a copy of everything and is authoritative for nothing. Is
   that a defect?
4. In a system you actually work with, name one attribute you are confident
   about and one you are not. What would you have to read to settle the second?

Question three is the interesting one. Reporting is doing exactly what it is
for; the defect in state six is not that Reporting holds copies, it is that an
integration read one as though it were the source.

## Likely misconceptions

**"The system that holds the most data about the customer owns the customer."**
The customer platform holds the most and is still not authoritative for the
order status. Volume is not authority.

**"Whichever value most systems agree on is right."** Refuted in state three by
construction. This is worth naming aloud, because it is the heuristic people
fall back on when they have no other rule.

**"The newest value wins."** A copy can be refreshed after the source changed
and still be stale, and a copy can be newer than the source and still be
wrong — it is a copy of something that was true at extract time.

**"System of record means one system owns the whole entity."** The phrase is
introduced in state five precisely so it can be qualified. Do not let it stand
unqualified in a debrief: it is the most common way this idea is taught badly.

**"The CRM owns the customer."** The whole activity. In this estate the
customer platform is authoritative for contact details and consent, and for
nothing about the order.

## Limitations

Three systems out of a twelve-system estate, three attributes and one entity.
No matching or deduplication, no discussion of how the copies are kept in step,
no data-quality measurement, no governance roles, no discussion of who decides
authority or how it is recorded. Those belong to later activities.

The activity asserts that a copy is stale. It does not model replication lag,
show a timestamp or simulate an extract schedule, and it should not be
presented as though it had.

### What this activity deliberately does not teach

Master data management, golden records, matching and deduplication, data
quality scoring, change data capture, eventual consistency, data contracts,
stewardship roles and data protection law are all out of scope. Each is a
later activity. A learner who asks about any of them has asked a good question
early: note it and move on.

Push versus pull belongs to the integration activity, **"Pick the pipe"**, as
it does in Follow one order. State six describes an integration reading a
value, and deliberately does not say whether it was sent or fetched, because
that distinction is not needed to see that it read the wrong source.

## Accessibility notes

The workspace is a real table with a caption, column headers and row headers,
so unlike a diagram it needs no separate text equivalent. Every cell state is
a word in the cell — Authoritative, Copy, Not stored — and the tint and inset
rule only reinforce it, so the table is fully readable with no colour.

The table scrolls sideways on a narrow screen inside a focusable, labelled
region rather than being restructured into stacked pairs. That is deliberate:
WCAG 2.2 reflow exempts content needing two dimensions for its meaning, and
flattening a value-by-system comparison would remove the comparison itself.

Focus moves to the panel heading on each state change and to the continue
button when a question is answered. A polite live region announces each row
revealed and each authoritative source established.

## Optional extension

Ask a learner to name one entity in their own organisation and three systems
that hold it, then to mark one attribute they believe each system is
authoritative for. Five minutes, on paper. The argument that follows is the
point, and there is deliberately no form in the activity for it.

## Reference values a facilitator can verify

- Three facts, three systems, **two** authoritative sources. The customer
  platform is authoritative for the contact email and the marketing consent;
  the order service is authoritative for the status of order 4471.
- Reporting is authoritative for nothing. Its `owns` entry in the shared estate
  is "copies, and nothing original".
- In state three, the customer platform holds `maya.patel@example.com` while
  the order service and Reporting both hold `maya@oldmail.example`. The
  authoritative value is the one held by a single system.
- In state four, choosing the customer platform or Reporting gives a technical
  reason and leaves the question open. Nothing is scored.
- In state six the source cards show no address until the button is pressed.
  Pressing the button moves the customer platform to
  `maya.patel@newmail.example`. The order service and Reporting stay at
  `maya@oldmail.example` and are labelled **Unchanged**. Reading the customer
  platform sends to the new address and is labelled **Current value**; reading
  either copy sends to `maya@oldmail.example` and is labelled **Stale value**.
- The activity never says how or when a copy is refreshed, and a facilitator
  should not fill that in. "It holds what it last received" is the whole model
  here; mechanisms belong to the integration and data-movement activities.
- The artefact is available only at state seven, and records three facts, the
  authoritative source for each, and the qualification on "system of record".
