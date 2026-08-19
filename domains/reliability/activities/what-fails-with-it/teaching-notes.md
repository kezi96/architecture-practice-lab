# Teaching notes — What fails with it?

Instructor material. None of this is on the learner page.

## Intended level

Foundational, and the entry point to Reliability and Operations. It assumes
*Follow one order*, or at least that the learner has met the Contoso Retail
estate. It comes before *It got slow, not broken* and long before *When it
breaks at 2am*.

## Objectives

By the end a learner should be able to:

1. read what depends on what from a trace;
2. name the systems on the critical path;
3. tell what stops from what carries on without part of its job;
4. say why available is not the same as serving.

## Duration

About 18 minutes alone. Allow 30 in a session. The third failure is the one
worth the extra time.

## Preparation

None. If your organisation has a monitoring dashboard, have it open for the
debrief; the third failure's argument lands hardest against a screen of green
tiles.

## How to run it from the front

1. Read the brief and the trace aloud. Do not skip the trace.
2. Take the prediction as a show of hands.
3. Work failure one together, ticking as a room before checking.
4. Failure two individually.
5. Failure three: ask the room to tick BEFORE saying anything, then check.
   The silence when nothing stops is the teaching moment.

## The prediction question

> If one of seven systems is unavailable, how many of the other six would you
> expect to be affected?

The honest answer is "it depends which", and the activity's job is to make
that concrete rather than to leave it as a shrug.

## The activity sequence

| # | Failure | Outcomes that stop | Concept named after |
| --- | --- | --- | --- |
| 1 | Payment provider | Three of four | Dependency |
| 2 | Integration platform | Two of four | Blast radius |
| 3 | Notification service | None on the order path | Degradation |

Failure one teaches that stopping travels down a path: the warehouse stops
because something two hops upstream did, not because it depends on payment.

Failure two teaches that a system holding no data at all can stop half of
what you do.

Failure three teaches the thing the domain is actually about. Every system
reports healthy, every order completes, and the customer hears nothing.

## Debrief questions

- Failure one: the warehouse stopped. Does the warehouse depend on the
  payment provider? What does it depend on?
- Failure two: the integration platform owns no business data. Why did it
  matter more than the database?
- Failure three: which of your own monitoring screens would show this?
- What would you want the estate to do instead, in each of the three? (Note
  that none of that is in this activity — it is where the domain goes next.)

## Likely misconceptions

**"Only the neighbours are affected."** Failure one contradicts it directly.

**"The systems with the most data matter most."** Failure two contradicts it.

**"If everything is up, the service is working."** Failure three contradicts
it, and it is the most commonly held of the three.

**"This tells us what to fix."** It does not. It tells you what the current
design does, which is the input to that conversation.

## Limitations, and what to say about them

- Binary only. Nothing is slow. Say this, and say that slow is a different
  and often worse failure — the next activity in this domain.
- One system fails at a time.
- No timeouts, retries, queues or redundancy. All four would change these
  answers.
- The trace is one order in an invented estate.

## Accessibility notes

The trace is a list, not a diagram, so it needs no text equivalent — it is
one. Each row's state is written out in words; the coloured rule repeats it.
Checkboxes are disabled after checking, which is the one control that becomes
unusable, and it is because the commitment has been made. Focus moves to each
new failure. Usable at 320px and at 400% zoom.

## Extension

Ask the room to draw their own service's trace on a whiteboard — just what
hands work to what — and then to pick the system whose unavailability they
believe would be least noticed. Run it. It is usually the one that tells
customers anything.

## Reference values a facilitator can verify

- Seven systems, seven hops, one start (the customer website), four hops
  that end.
- Failure one stops three of four outcomes; failure two stops two; failure
  three stops none on the order path and one that is not on it.
- Which systems remain reachable is computed by walking the trace, not
  authored, so the marks cannot disagree with the graph.
- Reset clears the prediction, every tick, the trace marks and the debrief.
  Run it twice.
