# Draw what you found — teaching notes

For whoever runs the session. None of this is on the learner page.

## Intended level

Intermediate. Assumes the learner has read an architecture diagram before and
can name the systems on one. No modelling notation is assumed, and none is
taught.

## Objectives

By the end, a learner can:

1. tell a fact from an assumption by where the claim came from;
2. tell a decision from both, and draw it as agreed rather than as built;
3. put only the elements the view's question needs on it, and keep a checked
   constraint in the note beside it;
4. annotate what nobody could answer, instead of guessing or leaving a gap;
5. read any architecture view as a set of claims with sources or without;
6. export a small view with its assumptions, open questions and one decision.

## Duration

14 minutes on their own. 30–40 minutes run from the front with discussion at
each debrief point.

## Preparation

None. It runs offline in a browser and needs no account, tool or network.

Read the reference values at the bottom of this page first, so you can settle
a disagreement without working it out live.

## How to run it from the front

Project the board. Work step 2 yourself and read the **source** line aloud on
each of the two notes before saying which bin it goes in. That order is the
whole method, and it is what a room reverses under time pressure.

At step 3, do not say which of the three is the odd one out. Let somebody file
the contract clause and notice that the drawing did not change. The surprise
is the lesson.

At step 4, ask the room what they would normally do with the wiki claim before
anybody presses anything. Most rooms offer "leave it off" or "draw it and add
a note somewhere". Both are worth hearing before the third option appears.

At step 6, stop talking. Four notes, no hint, and the room should get there
without you.

## The prediction question

Before the board appears, ask:

> Somebody hands you a diagram of a system you have never seen. Which of its
> lines do you trust?

Take three answers. Nobody says "the solid ones", because on an ordinary
diagram every line is solid. Come back to it at the recap.

## Activity sequence

| Step | What the learner does | What it teaches |
| --- | --- | --- |
| 1 | Reads the three bins | The source decides, not the confidence |
| 2 | Watches one checked note and one remembered note filed | Two lines, two notations |
| 3 | Files three notes, one of which draws nothing | A constraint is a fact that is not a connection |
| 4 | Files the claim nobody could answer | Uncertainty is annotated, not omitted |
| 5 | Files the decision from the review | Decided is not built |
| 6 | Four notes on a new estate, unaided | The habit, without the scaffolding |
| 7 | Recap, four checks, three lines of their own | |

## Debrief questions

- Step 3: everything on this board is true. Why is the contract clause not on
  the drawing?
- Step 4: what would a reader six months from now conclude from a view that
  simply had no line between the portal and the provider?
- Step 5: the overnight load stays on the view after the decision is filed.
  Why not replace it?
- Step 6: nobody in the room knows this HR estate. Did that make the four
  notes harder to file?
- Recap: go back to the prediction. What would have to be on a diagram for you
  to trust one of its lines?

## Likely misconceptions

**An assumption is a failure.** The commonest, and the reason teams draw
everything solid. An assumption drawn as an assumption is a good diagram; an
assumption drawn as a fact is the problem. Say this in those words.

**Confidence is evidence.** Step 3's trace and queue message are checked
because somebody opened them, not because the person reporting them was sure.
The retrieval check leads with this.

**Everything true goes on the diagram.** The contract clause is checked, is
important, and belongs in the note. A view that carries every true thing
anybody found has stopped answering its own question.

**A decision can be drawn as a connection.** It is a claim about the future.
Drawn as a normal line, the next person looks for the code and does not find
it — and the step after that is somebody "fixing" the diagram.

**A gap means there is no connection.** Nothing on a drawing distinguishes
"we know these do not talk" from "nobody asked". The open question does.

**Prettier is better.** There is no dragging in this activity, deliberately.
A rearranged diagram and a truthful one are different achievements.

## Limitations

State these; they are also in `modelNotes` and in the recap.

- Nothing here is measured or simulated. Both estates, all eight systems and
  every source are invented for the activity.
- Real discovery notes do not arrive labelled with their provenance, and
  working out where a claim came from is most of the job. Here every note
  states its source, so the classification can be practised on its own.
- A checked fact is treated as settled. In practice it decays, and nobody
  re-checks it.
- Both estates fit on one view. A real estate needs several, each answering
  its own question.
- Four line styles are enough to be honest and are not a modelling standard.
  If your organisation has a notation, use that one and keep the discipline.
- The board has no opinion about whether the recorded decision was good.

## Accessibility notes

- The drawing is an SVG and is aria-hidden, because the numbered claims list
  directly below it carries every claim it makes in words. That list is never
  hidden at any width, and it is what the export is built from.
- The view is not withdrawn on a narrow screen. Below 560px it is rebuilt in
  one column with every connector in its own lane down the left channel.
- Everything actionable is a real button, so the whole activity works from
  the keyboard. There is no dragging anywhere, which is a teaching decision as
  much as an access one.
- Nothing is carried by colour. A connector's status is a line style, a
  number, and a word on its row in the claims list.
- Nothing is ever a disabled control. The fourth bin does not exist until the
  step that introduces it.
- There is no motion. The view is redrawn, never animated.

## Optional extension

Ask each person to take a diagram they already own — one from their own
repository or wiki — and mark every line on it as fact, assumption, decision
or open question. The usual result is that a third of the lines cannot be
placed, and that is the finding worth taking to the next design session.

## Reference values a facilitator can verify

Everything below follows from the origin declared on each note.

| Note | Where it came from | Bin | On the view |
| --- | --- | --- | --- |
| Portal calls order service | Configuration in the repository | Fact | Solid |
| Warehouse loads reporting | Analyst's account, nobody looked | Assumption | Dashed |
| Order service authorises | A captured trace | Fact | Solid |
| Despatch message on a queue | Queue configuration and a message | Fact | Solid |
| Card numbers not stored | The signed contract, clause 8.3 | Fact | Nothing |
| Portal sends card details | Unattributed wiki drawing, 2022 | Open question | Dotted |
| Feed reporting from despatch | The decision log, 14 May | Decision | Dash-dot |

**The people estate.** Sign-in through the identity provider is a fact — one
sign-in was followed end to end. The monthly pay file is an assumption — the
payroll manager described it and nobody found the job. Named accounts for the
bureau is a decision — agreed at the security review, shared account still in
use. The 50 MB limit is a checked fact and a constraint, so it stays off the
view.

**The order view ends with five systems and six connections:** three solid,
one dashed, one dotted and one dash-dot. The overnight load stays on the view
after the decision is filed, because it is what runs tonight.
