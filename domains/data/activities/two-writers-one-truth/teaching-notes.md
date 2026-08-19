# Teaching notes — Two writers, one truth

Instructor material. None of this is on the learner page.

## Intended level

Advanced. It assumes *Who owns this record?* and *Same data, four places*.
Authority, copies and freshness are used and never re-taught. It is the
activity that answers the question those two leave open: what to do once two
legitimate writes have already landed and disagree.

## Objectives

By the end a learner should be able to:

1. choose a strategy from what the value means and what being wrong costs;
2. explain why keeping the later write needs an ordering the estate may not
   have;
3. recognise two writes that accumulate rather than compete;
4. tell a divergence to resolve from one that should have been prevented.

## Duration

About 26 minutes alone. Allow 50 in a session. Cases three and four are the
two worth arguing about, and both take longer than you expect.

## Preparation

None. If the room has ever run a data migration, ask beforehand for one
example of a reconciliation that went wrong; it is better than any of these.

## How to run it from the front

1. Read the brief, and stress that nobody made a mistake in any case.
2. Take the prediction as a show of hands. *It depends on what the value
   means* usually wins and is worthless until the cases are underneath it.
3. Work case one together to establish the grammar.
4. Case three (the order lines) as a room, with a vote first. It is the
   cheapest demonstration of what an automatic strategy costs.
5. Case four (despatched or cancelled) as a room. Do not let anybody use the
   word "timestamp" without saying whose clock.
6. Release for five and six.

## The prediction question

> Two systems have written different values for the same thing. What should
> usually happen?

## The activity sequence

| # | Divergence | Declared strategies | What it teaches |
| --- | --- | --- | --- |
| 1 | Two addresses | Authority | The one case the owner settles |
| 2 | Four on the shelf, six on the receipt | Authority **and** ask somebody | Both, and they are not alternatives |
| 3 | Two items and one item on one order | Combine | They were never in conflict |
| 4 | Despatched and Cancelled | Ask somebody | "Later" is not a fact the estate holds |
| 5 | Consent given and withdrawn | Prevent **and** ask somebody | Resolve the instance, fix the cause |
| 6 | Invoice total with a manual credit | Authority **and** prevent | Clear owner, and still wrong |

## Debrief questions

- Case four: what would the estate need to hold for *keep the later write*
  to be a defensible answer? Would you build it?
- Case three: an automatic strategy here loses two of three items. Which
  systems in your own estate apply one without asking whether the writes
  compete?
- Case five: what does *prevent* actually mean, in work?
- Case two: what happens in an estate that reconciles to four and never
  raises the discrepancy?

## Likely misconceptions

**"Name the system of record and the problem goes away."** In four of six
cases the authority is not in dispute and is one of the two disagreeing, or
received both writes itself.

**"Last write wins is the default."** It is a strategy that needs a total
order everyone agrees on. Reaching for it because it is automatic, in an
estate that cannot produce one, is guessing with a mechanism.

**"Two writes to one record is a conflict."** Cases one and three are not.
Ask whether the writes contradict each other before choosing anything.

**"Asking a person does not scale."** True, and it is the right answer where
being wrong costs more than the delay. The activity does not give volumes,
and says so.

## Limitations, and what to say about them

- No vector clocks, no consensus, no formal consistency model. The six cases
  are decidable by reading, which is not what makes a real system correct.
- Two writes per case. Real divergences arrive several at a time.
- Costs are described and never quantified, so the volume argument cannot be
  had on this evidence.
- Preventing a divergence is named and not designed; that is Integration.

## Accessibility notes

Each strategy control carries its meaning as an associated hint. Focus moves
to the workspace heading when the gate opens and to each divergence as it
appears. The chosen strategy carries `aria-pressed` and a filled control, and
the running list says the same in words. Usable at 320px and at 400% zoom.

## Extension

Take case four and ask the room to design the smallest thing that would let
the estate answer it automatically. The answer usually involves the warehouse
recording a physical event rather than a file arriving, at which point
somebody notices that the file was never evidence of anything.

## Reference values a facilitator can verify

- Six divergences, five strategies, four offered on each.
- Two cases declare a single strategy: authority, and combine.
- One declares ask somebody alone.
- Three declare two each.
- `scripts/check-scenario.py` enforces `exerciseAllPatterns` and
  `minDistinctFits: 4`.
- Reset clears the prediction, every choice and the debrief. Run it twice.
