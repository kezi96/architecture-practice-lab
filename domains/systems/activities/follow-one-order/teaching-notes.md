# Teaching notes — Follow one order

## Intended level

Complete beginners to technical architecture. Developers, analysts, testers and
project people who have heard "system", "interface" and "dependency" used
loosely and have never been given a definition they could act on. No prior
architecture knowledge is assumed and none is required.

## Objectives

By the end a learner should be able to:

- say that one capability is usually delivered by several systems;
- state what a given system is responsible for in a particular estate;
- point at an interface and say what it is;
- explain a dependency, and say what stops when the needed system is
  unavailable.

That is all. It is the first activity in the curriculum and it establishes four
terms that every later activity reuses.

## Duration

Ten minutes alone. Twenty to twenty-five if you run it from the front with
discussion at states four, six and seven.

## Preparation

None. It runs in a browser with no network access. Open it once yourself first
so you know where the choices are.

## How to run it from the front

Work through states one to three on the screen with everyone watching, then
stop at state four and ask the room before you click. State four is the first
place a learner has to commit, and the value is in the reasoning, not the
answer.

Do the same at state six. By then the hint is gone, which is deliberate: ask
what they used instead of the hint.

State seven is the one worth slowing down for. Take the three options one at a
time and ask *why* before you reveal.

## The prediction question

There is no prediction gate. This activity is a first exposure to vocabulary,
and asking a beginner to predict before they have any terms produces a guess
rather than a commitment. The commitment beats begin at state four, once the
learner has something to reason with.

## Activity sequence

1. **Orient** — what the activity is, and the four terms it teaches.
2. **System and responsibility** — the customer website, and what it does not do.
3. **Interface, demonstrated** — the first interface is shown, not asked for.
4. **Guided choice** — which system takes the payment. A hint is available.
5. **Dependency, named** — after the learner has created one.
6. **Second choice** — which system sends the goods. No hint.
7. **One consequence** — the payment provider does not answer.
8. **Recap** — four terms, then it ends.

## Debrief questions

- Which system in your own organisation collects something and then hands it
  on without completing the work?
- Name one system you depend on that you do not run.
- If that system stopped answering this afternoon, which interfaces would stop
  being used?

## Likely misconceptions

**"The CRM owns the customer" and similar rules.** The commonest thing a
beginner takes away from an estate diagram is a product law. This activity says
"in this estate" at every ownership claim, and its last state and exported note
both say another organisation can divide the same work differently. Reinforce
it: the responsibility is a fact about this estate, not about the category of
product.

**"Interface means API."** An interface here is how one system sends data to
another. A file dropped on a schedule is an interface too. This activity does
not teach the mechanisms — that is `Pick the pipe`, later — so resist the
question if it comes up, and say when it will be answered.

**Confusing a dependency with an order of events.** State seven exists to
separate them: the trace stops at the payment provider because the order
service needs a reply, not because a business rule forbids anything.

## Limitations

Four systems out of a twelve-system estate, and one path through them. No
branching, no failure modes beyond the single unavailability, and no discussion
of how the interfaces are actually implemented. It teaches four terms. Anything
more belongs to a later activity.

### What this activity deliberately does not teach: push versus pull

An interface here is only *one system sending data to another*. How it sends it
is out of scope, and that includes the direction of initiative. **Push and pull
belong to the integration activity, "Pick the pipe", which owns them** along
with APIs, polling, webhooks, events and queues:

- **Push** — a source sends data when something happens.
- **Pull** — a consumer requests or polls for data when it needs it.

Neither word appears in the learner copy, and neither should be added to it.
The temptation is real: state three shows the website *sending* the order,
which invites "so that's a push, then?" from anyone who already knows the term.
The honest answer from the front is that this estate does not say, that the
distinction is real and worth having, and that it is the subject of a later
activity. Answering it properly here means defining a mechanism the activity
then never uses, on top of four terms the learner is still assembling.

If a learner raises it, note it on the board and move on. It is a good question
arriving one activity early.

`scripts/test-follow-one-order.py` fails the build if either term appears in
learner-facing copy, so this is enforced rather than merely intended.

## Accessibility notes

The trace list under the diagram carries the same interfaces in the same order
and is never hidden. The current system is outlined *and* named in the panel.
Focus moves to the panel heading on each state change, so a keyboard or screen
reader user lands on the new content rather than hunting for it. At narrow
widths the diagram becomes one vertical column.

## Optional extension

Ask a learner to redraw the same four boxes for a capability in their own
organisation, on paper, and mark which systems they do not run. Two minutes,
and it converts the vocabulary into something they own. There is deliberately
no form in the activity for this.

## Reference values a facilitator can verify

- Four systems, three interfaces. The trace list should read: Customer website
  → Order service; Order service → Payment provider; Order service → Warehouse
  management.
- At state four, choosing the customer website or the warehouse management
  system explains that system's responsibility and leaves the question open. It
  never says "wrong" and never advances.
- At state six there is no hint. If you see one, the support has not been
  withdrawn and the activity is broken.
- Pressing "Start again" twice produces an identical empty diagram and returns
  the artefact to its not-ready state.
- The exported note contains three interface lines, four definitions, and the
  sentence saying it is not a complete architecture document. It contains
  nothing the learner typed, because there is nothing to type.
