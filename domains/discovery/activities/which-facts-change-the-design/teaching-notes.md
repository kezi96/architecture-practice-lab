# Teaching notes — Which facts change the design?

Instructor material. None of this is on the learner page.

## Intended level

Intermediate. It assumes the learner has done *What are we actually solving?*
or has interrogated a request before. It does not assume any of the technical
domains: the learner never has to know how to make the three decisions, only
which one each fact bears on.

## Objectives

By the end a learner should be able to:

1. hold a new fact against the decisions that are actually open;
2. say that a true, sourced, interesting fact changes nothing they would do;
3. recognise a fact that moves two decisions, and what that says about those
   two decisions;
4. tell a constraint on delivery from a constraint on design.

## Duration

About 22 minutes alone. Allow 40 in a session. Facts six, eight and nine each
generate an argument, and all three arguments are worth having.

## Preparation

None. If you are running it in front of a room, write the three open
decisions on a board before you start; the activity keeps them on screen, but
a room reasons better with them in its own handwriting.

## How to run it from the front

1. Read the brief and the three open decisions. Do not read the facts.
2. Take the prediction as a show of hands.
3. Work facts one to four together. Ask for a placement and the reason before
   revealing anything.
4. Fact five (the training window) is where the room splits. Let it.
5. Do facts six to nine individually, then compare fact nine.

## The prediction question

> Of nine facts gathered in a fortnight of discovery, how many would you
> expect to change a decision?

Rooms usually say "around half". Three of the nine change nothing. The gap
is the point of the activity, and it is not a criticism of discovery.

## The activity sequence

| # | Fact | Declared placements | What it teaches |
| --- | --- | --- | --- |
| 1 | Data centre lease ends | Hosting | A fact can remove an option outright |
| 2 | Records system answers fast | Records | A fact can open an option |
| 3 | Records upgrade in two years | None | A roadmap is a revisit trigger, not evidence |
| 4 | Clinics already take bookings by phone | Availability | A fallback that exists changes what options cost |
| 5 | No training between November and February | None | Delivery constraint, not design constraint |
| 6 | Satisfaction fell by a fifth | None | Why, not what |
| 7 | Weekly network drops | Availability | Rare and weekly are different decisions |
| 8 | Records system is on-network only | Hosting **and** Records | Two decisions turn out to be one |
| 9 | The board prefers somebody else's platform | Hosting | A preference is evidence about the room |

## Debrief questions

- Fact six says booking got worse and does not say why. What single sentence
  added to that survey would have been worth the rest of the fortnight?
- Fact eight tied two decisions together. Which of your own current decisions
  are you treating as separate that might not be?
- Fact nine is a preference. Where in a decision record does a preference
  belong, and what happens if it is left out?
- Which of the three "none" facts would you still write down, and where?

## Likely misconceptions

**"A fact that changes nothing was a waste of time."** No. It bounds the
problem, it goes in the record, and several of them become decisive later.
The activity says this explicitly in the debrief and in the limits panel.

**"If it affects the same systems, it moves the decision."** Fact one touches
the data centre and so does fact eight, but only one of them is about where
the booking service runs. Affecting the same systems is not the test.

**"A preference is not evidence, so it is a none."** Defensible, and the
activity accepts the argument while naming its cost: the decision will be
taken to that board.

**"Fact seven means we should move to the cloud."** That is a conclusion from
the fact plus a design idea. Keeping the two apart during triage is what
stops every fact appearing to move every decision.

## Limitations, and what to say about them

- The three decisions are given. Working out what is actually open is most of
  the job and is not taught here.
- Nine facts, arriving one at a time, already written down, is not what
  discovery looks like.
- Meridian Health is invented, and nothing here is evidence about health
  services, records systems or hosting.

## Accessibility notes

The three open decisions are on the page throughout as a description list, so
the comparison never has half of itself off-screen. Fully keyboard operable;
focus moves to the board heading when the gate opens and to each new fact as
it appears. The chosen placement is marked with `aria-pressed` and by a
filled control, and the board says the same in words. Consequence cues go
through the polite live region. Usable at 320px and at 400% zoom.

## Extension

Ask each learner to write down the three decisions that are genuinely open on
their own current piece of work, then to take the last five things they
learned and place them. The usual result is that two of the three decisions
turn out not to be open at all, which is a better finding than any of the
placements.

## Reference values a facilitator can verify

- Nine facts, four controls on every one (three open decisions and *none of
  them*).
- Three facts declare *None of them* as their only placement: the records
  upgrade, the training window and the satisfaction survey.
- One fact declares two placements: the records supplier's network
  constraint moves both hosting and record access.
- One fact — the board's preference — has a second placement offered in its
  consequence text as defensible, with its cost named.
- `scripts/check-scenario.py` enforces `exerciseAllPatterns`, so all four
  controls are offered somewhere, and `minDistinctFits: 3`, so the nine facts
  are not all pointed at one decision.
- Reset clears the prediction, the board, every placement and the debrief.
  Run it twice.
