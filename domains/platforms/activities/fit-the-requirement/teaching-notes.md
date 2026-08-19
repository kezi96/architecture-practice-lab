# Teaching notes — Fit the requirement

Instructor material. None of this is on the learner page.

## Intended level

Intermediate. It assumes *Read the platform seam*, or at least that the
learner can already tell configuration from a supported extension. It runs
before *Inside or outside the platform?*, which is where the domain ends.

## Objectives

By the end a learner should be able to:

1. place a requirement against a platform's published seam;
2. say who operates the result and who is woken by it;
3. weigh upgrade friction against fit;
4. recognise a requirement with two defensible homes, and name what each
   gives up.

## Duration

About 24 minutes alone. Allow 45 in a session. Requirements three and six are
arguments, and they are the reason to run it as a group.

## Preparation

None. Have one real requirement from your own platform ready for the debrief.

## How to run it from the front

1. Read the brief. Be explicit that nothing has been built yet.
2. Take the prediction as a show of hands.
3. Work requirements one and two together — they have single answers and
   establish the grammar.
4. Requirement three (pricing) as a room. Ask for the clock argument before
   you reveal anything.
5. Release for four and five, then do six together and let it run.

## The prediction question

> Six requirements against one bought platform. Where do you expect most of
> them to end up?

*Spread across all four places* is the answer the activity produces, and it
is worth saying afterwards that an organisation which answers every
requirement the same way has a policy rather than a judgement.

## The activity sequence

| # | Requirement | Declared placements | What it teaches |
| --- | --- | --- | --- |
| 1 | Pause the clock out of hours | Configure | Ask configuration first |
| 2 | Route winter-risk sites | Extend | What a published seam is for |
| 3 | Contract pricing rules | Beside **or** Outside | Rate of change beats fit |
| 4 | Satisfaction survey | Configure **or** Outside | A worse free one against a better paid one |
| 5 | Nightly asset refresh | Outside | Do not build a second scanner |
| 6 | Major incident page | Extend **or** Beside | Should it depend on the thing that may be broken? |

Requirement six is the best five minutes in the activity. The deciding
question — whether the major incident page should depend on the platform the
major incident might be about — is one the activity raises and does not
answer.

## Debrief questions

- Requirement three: what would you have to know about the finance system to
  choose between beside and outside?
- Requirement four: which would you take, and what would you write down
  about the one you did not?
- Requirement six: has anybody here had a major incident page hosted in the
  system that was down?
- Which of the six would you expect to be argued about again in two years,
  and why?

## Likely misconceptions

**"Configuration is always best."** It is always worth asking first. Two of
the six had a settings screen with the right name that would not have
reached, and bending one until it nearly fits is worse than writing code.

**"Extending is risky."** Extending in the published seam is supported and
ordinary. What it costs is an owner and somebody reading release notes.

**"Beside and outside are the same."** Beside is code the organisation writes
and runs. Outside is work that was already somebody else's. Requirement five
is the distinction.

**"There is a right answer."** For three of the six there are two, and the
activity says so and names what decides.

## Limitations, and what to say about them

- Nothing costs anything here. Say so: build cost, licence cost and the
  price of a second supplier decide these choices in practice.
- No requirement pulls against another, and nothing has a date.
- Larkfield is invented, including its seam.
- Sequencing a change into an estate that cannot stop is the Advanced
  activity.

## Accessibility notes

Each placement control carries its consequence as an associated hint, so the
trade-off sits beside the control rather than only in the feedback. Focus
moves to the backlog heading when the gate opens and to each new requirement
as it appears. The chosen placement carries `aria-pressed` and a filled
control, and the running list says the same in words. Usable at 320px and at
400% zoom.

## Extension

Take one real requirement from the room's own platform and run it through the
four places out loud, ending with: who operates this, who is woken by it, and
what happens to it at the next release. Ten minutes, and it usually produces
a decision nobody had recorded.

## Reference values a facilitator can verify

- Six requirements, four placements offered on every one.
- Three have a single declared placement: configure, extend, outside.
- Three declare two each: beside/outside, configure/outside, extend/beside.
- `scripts/check-scenario.py` enforces `exerciseAllPatterns` and
  `minDistinctFits: 4`.
- Reset clears the prediction, every placement and the debrief. Run it twice.
