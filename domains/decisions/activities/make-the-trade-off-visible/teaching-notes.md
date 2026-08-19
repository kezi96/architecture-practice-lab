# Teaching notes — Make the trade-off visible

Instructor material. None of this is on the learner page.

## Intended level

Advanced, and the last activity in Decisions and Trade-offs. It assumes
*Fact, assumption, decision, or question?* and *Draw what you found*. It is
the activity that answers the domain's own practice question: what would you
have to believe for the other option to be right?

## Objectives

By the end a learner should be able to:

1. make a preference explicit rather than arguing about options;
2. say what would have to change for the runner-up to win;
3. recognise a tie and say why the model is worst at reporting one;
4. record a decision somebody can disagree with on the reasoning.

## Duration

About 28 minutes alone. Allow 50 in a session. The five stances are worth
doing as a room and the decision is worth doing alone.

## Preparation

Decide in advance whether you are willing to say which option you would take.
You will be asked. Saying it early collapses the activity; refusing to say it
at all reads as evasion. The useful answer is to say it at the very end,
after everybody else has.

## How to run it from the front

1. Read the brief and the three options. Take the prediction as a show of
   hands and write the split on a board.
2. Weight the criteria as a room, one at a time, and watch the ranking move.
   Do this before anybody argues about options.
3. Set coverage to decisive on its own. It ties. Sit with the tie.
4. Release the room for the five stances.
5. Everybody records a decision individually. Then reveal the flips.

## The prediction question

> Three ways to get job information to a field engineer. Which would you
> pick?

Rooms usually split roughly evenly, which is the point. All three are
defensible and the activity never says otherwise.

## The comparison

| | Coverage | Freshness | Cost | Record |
| --- | --- | --- | --- | --- |
| Live connection only | Weak | Strong | Strong | Strong |
| App holding the day's jobs | Strong | Adequate | Weak | Strong |
| Printed run sheets | Strong | Weak | Adequate | Weak |

Every rating is invented and internally consistent. None of it is evidence
about field working.

## The five stances

| Who | Stance | Favours |
| --- | --- | --- |
| District supervisor | Coverage decides it | App **or** paper — a tie |
| Compliance manager | The record decides it | Live **or** app — a tie |
| Delivery manager | Cost decides it | Live connection |
| Control room manager | Freshness decides it | Live connection |
| Head of field operations | Coverage decisive, record matters | The app |

Two ties, on purpose. One criterion made decisive on its own almost never
picks a winner — it rules an option out, which is useful and different.

## Debrief questions

- Two stances tie. What does a weighted model do with a tie, and what should
  you do with one?
- The last stance leaves the app rather than choosing it. What is the
  difference, and which sentence would you write in the record?
- The app is also the most expensive option, and the delivery manager is
  still in the room. What happens next?
- A criterion nobody wrote down weighs nothing. Which one is missing here?

## Likely misconceptions

**"The highest total is the answer."** It is the answer to the question
*what do my stated priorities favour*, which is a different and much smaller
question. The activity says so three times and it is still worth saying
again.

**"A weighted matrix makes the decision objective."** It makes the preference
explicit. That is genuinely valuable and it is not objectivity.

**"A one-point lead is a win."** It is a tie. Say so.

**"More criteria would make it better."** More criteria dilute the two that
actually decide it. The useful output here is which two things nobody will
give up.

## Limitations, and what to say about them

- Three rating levels. This is the thing to be most careful about carrying
  into real work.
- Every rating is invented.
- The four criteria were given. Choosing them is most of the job.
- The model is poor at anything with a threshold in it: a rating that is fine
  until it is catastrophic cannot go on a scale.

## Accessibility notes

No sliders and no dragging: each criterion is a three-option radio group, so
there are no intermediate values implying precision the model does not have.
Ratings sit beside the weight control. The arithmetic is a real table with
headers, in a scrollable container so a narrow viewport scrolls the table
rather than the page. Weight changes announce the new leader or the tie.
Usable at 320px and at 400% zoom.

## Extension

Ask the room to add a fifth criterion of their own and rate the three options
against it. Two things usually happen: the ranking does not move, and
somebody realises the criterion they added is the one they had been arguing
from all along without saying so.

## Reference values a facilitator can verify

- Three options, four criteria, three weights, five stances.
- With everything ignored, all three options total zero.
- Coverage decisive alone: app and paper both 4, live connection 0 — a tie.
- The record decisive alone: live connection and app both 4, paper 0 — a tie.
- Cost decisive alone: live connection 4, paper 2, app 0.
- Coverage decisive plus the record mattering: app 6, paper 4, live 2.
- `scripts/check-scenario.py` enforces `exerciseAllPatterns` and
  `minDistinctFits: 3`, so every option wins somewhere.
- Reset clears the prediction, every weight, every stance, the decision and
  the debrief. Run it twice.
