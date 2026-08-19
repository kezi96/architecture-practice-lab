# Teaching notes — Who owns the work?

Instructor material. None of this is on the learner page.

## Intended level

Intermediate. It assumes *Follow one order*, or at least that the learner has
met the Contoso Retail estate and the words system, responsibility, interface
and dependency. It does not assume anything about data ownership, integration
or reliability, and it deliberately does not teach any of them.

## Objectives

By the end a learner should be able to:

1. tell taking part in work from being answerable for it;
2. name the system that decides when several disagree;
3. say what stops when the answerable system is unavailable;
4. recognise that a system owning no data can still own work.

## Duration

About 20 minutes alone. Allow 30 in a session. The sixth piece of work is
worth five minutes on its own.

## Preparation

None. If the room has done *Follow one order*, remind them of the four terms
before you start; this activity uses them without redefining them.

## How to run it from the front

1. Read the brief. Take the prediction as a show of hands.
2. Work the first two together — they carry hints, which is what makes them
   the guided ones.
3. Release the room for pieces three to five.
4. Stop before piece six. Ask the room which system stores what the
   notification service needs. Then let them do it.

## The prediction question

> Six pieces of work, seven systems. How many systems do you expect to be
> answerable for something?

Rooms that have done *Follow one order* usually say one or two, because the
order service dominates that activity. The answer is five. That gap is worth
naming.

## The activity sequence

| # | Work | Answerable in this estate | Why it is here |
| --- | --- | --- | --- |
| 1 | Accepting a customer order | Order service | Guided. Three systems take part; one can say the order exists |
| 2 | Deciding an order's status | Order service | Guided. Reporting is not deciding |
| 3 | Knowing where stock is | Warehouse management | Two other systems hold a figure and neither knows it is wrong |
| 4 | Taking payment | Payment provider | The answerable system is outside the organisation |
| 5 | Knowing how to contact the customer | Customer platform | Four systems hold an address |
| 6 | Telling the customer what is happening | Notification service | Owns no data at all, and is still answerable |

Piece four is the one that surprises people: the system answerable for taking
payment is not Contoso's at all. Piece six is the point of the activity.

## Debrief questions

- Piece six: the notification service stores nothing. What exactly makes it
  answerable, if not the data?
- Piece three: two systems will carry on showing a stock figure that is
  wrong. Whose problem is that, and when does it become one?
- Piece four: what would have to be true for the payment provider not to be
  answerable for taking payment?
- On your own estate: name one piece of work where two teams would both
  claim to be answerable, and one where neither would.

## Likely misconceptions

**"Answerable means does the most work."** No. The website does far more
towards accepting an order than the payment provider does towards taking
payment. The test is who decides, and who is called.

**"The system that stores the data is answerable for the work."** Piece six
is the counter-example, and piece five is the near-miss: four systems hold an
address, and one of them is asked when they disagree.

**"A system outside the organisation cannot be answerable."** It can, and
naming it is how you find out which of your obligations are somebody else's
to meet.

**"Every piece of work should be owned by the same team for simplicity."**
That is one system doing six jobs, and every change to any of them becomes a
change to all.

## Limitations, and what to say about them

- Every answer is a fact about Contoso Retail. Say this at least twice.
  Another organisation running the same products may divide the same work
  differently and be right to.
- Only systems that take part are offered as candidates. That removes the
  genuinely hard case — work nobody does — and the activity says so.
- *What stops* is stated at the level of the work, not of a timeout or a
  retry. Do not let the room design resilience here; it is a later domain.

## Accessibility notes

What each system does towards the work is a description list beside the
choice, so the comparison is never off-screen. A system that plays no part
says so in words, with the italic as a second signal. Focus moves to the
workspace heading when the gate opens, and to each new piece of work as it
appears. The chosen system carries `aria-pressed` and a filled control, and
the map says the same in words. Usable at 320px and at 400% zoom.

## Extension

Take piece two — deciding an order's status — and ask what would have to
change for warehouse management to be answerable for it instead. The answer
involves moving a responsibility, changing what the order service is for, and
deciding what happens to everything that reads the status today. It is a
five-minute conversation that makes the phrase "just move it" much less
attractive.

## Reference values a facilitator can verify

- Six pieces of work; seven systems in the estate list.
- Five distinct systems are answerable: order service (twice), warehouse
  management, payment provider, customer platform, notification service.
- Every piece of work has exactly one system playing no part, except
  *Knowing how to contact the customer*, where all four take part.
- The first two pieces carry a hint; the last four do not.
- `scripts/check-scenario.py` proves that no system is answerable for work it
  does not take part in, and that responsibility is genuinely split.
- Reset clears the prediction, every assignment, the map and the debrief.
  Run it twice.
