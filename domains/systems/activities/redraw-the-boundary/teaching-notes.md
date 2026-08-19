# Teaching notes — Redraw the boundary

Instructor material. None of this is on the learner page.

## A word of warning about the word

*Boundary* is used in two domains in this product and means two different
things. This is the line around what a system is responsible for. The
Identity and Security activity of almost the same name is about zones that do
and do not trust each other. The learner page says so before anything else;
say it out loud as well if the room has done *Draw the boundary*.

## Intended level

Advanced. It assumes *Follow one order* and *Who owns the work?* — the
estate's current owners are used rather than restated. There are no hints,
and the consequence of each move names a knock-on effect nobody pointed at.

## Objectives

By the end a learner should be able to:

1. say what a responsibility brings with it when it moves;
2. find the caller nobody mentioned;
3. tell a boundary problem from a freshness, timing or presentation problem
   proposed as one;
4. choose which defensible change to make first, and defend the order.

## Duration

About 26 minutes alone. Allow 50 in a session, and do not cut the closing
discussion — the ordering question is the point.

## Preparation

Read proposals four and six before the session. Both are ones where somebody
in the room will have lived through the real version.

## How to run it from the front

1. Read the brief, including the sentence about not being asked whether the
   move is a good idea.
2. Take the prediction. *None of them* is the answer most experienced rooms
   give, and they are right.
3. Do proposal one as a room. It is the first *not a boundary problem*, and
   getting it early sets up the rest.
4. Release for two to five.
5. Do proposal six together, and hold the line between *seeing* order history
   in the customer platform and the customer platform *owning* it.
6. Close with the ordering question below.

## The prediction question

> Six proposals to move a responsibility between systems. How many do you
> expect to be straightforward?

## The activity sequence

| # | Proposal | Declared consequences | What it teaches |
| --- | --- | --- | --- |
| 1 | Notification decides when to send | Not a boundary problem | Ordering is not ownership |
| 2 | Finance drops its own customer record | Data follows **and** availability | The second one is always forgotten |
| 3 | Website reads stock from the warehouse | Availability | Nothing migrates, and checkout gains a weekly outage |
| 4 | Order service raises the invoice | Data follows **and** callers break | A year of work in one sentence |
| 5 | Forecast moves out of the legacy system | Callers break | The one that makes the estate better |
| 6 | Customer platform holds order history | Data follows **and** not a boundary problem | Seeing is not owning |

## The closing question

Not on the page, and the best part of the session:

> Three of these are worth doing. Which one would you do first, and what
> would you say to the two people whose proposals you did not pick?

Proposal five is usually the answer: it removes an unmaintainable system,
needs no data migration, and improves availability. Proposal four is usually
the loudest.

## Debrief questions

- Proposal three costs checkout a weekly outage and nobody in the proposal
  mentions it. Whose job was it to notice?
- Proposal six has a version that needs no migration at all. What is it, and
  why did nobody propose that one?
- Proposal two: after the move, finance cannot invoice when the customer
  platform is down. Who should have to agree to that?
- On your own estate: name one responsibility that is where it is because
  somebody was there, not because it was right.

## Likely misconceptions

**"If the complaint is real, the fix is right."** Two of the six have real
complaints and fixes that would not address them.

**"Moving work is a refactor."** It is a data migration, an interface hunt
and an availability change, in whatever combination.

**"Nothing calls the old owner."** Something always does, and it is usually a
report or a spreadsheet nobody listed.

**"The biggest problem should be fixed first."** Proposal four is the biggest
and the worst first move.

## Limitations, and what to say about them

- Each proposal is judged on one consequence. Real ones have several.
- Nothing is costed, sequenced or released.
- Nobody defends the current line. In practice somebody always does, and that
  is the part of the work this cannot rehearse.
- Every ownership fact is Contoso's.

## Accessibility notes

Fully keyboard operable. Focus moves to the workspace heading when the gate
opens and to each proposal as it appears. The chosen consequence carries
`aria-pressed` and a filled control, and the running list says the same in
words. The boundary clarification is a paragraph, not a colour. Usable at
320px and at 400% zoom.

## Extension

Give the room proposal four and twenty minutes to write the list of
everything that would have to move and everybody who would have to be found.
The list is always longer than the room expects, and it is the most direct
demonstration of the activity's argument available.

## Reference values a facilitator can verify

- Six proposals, four consequences offered on every one.
- Three have a single declared consequence: not a boundary problem,
  availability, callers break.
- Three declare two each.
- Two of the six declare *not a boundary problem* among their readings.
- `scripts/check-scenario.py` enforces `exerciseAllPatterns` and
  `minDistinctFits: 4`.
- Reset clears the prediction, every reading and the debrief. Run it twice.
