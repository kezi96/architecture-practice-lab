# Teaching notes — Fact, assumption, decision, or question?

Instructor material. None of this is on the learner page.

## Intended level

Foundational, and the entry point to Decisions and Trade-offs. It assumes
nothing except that the learner has read a handover document before. It is
the activity to run before *Draw what you found* and long before *Make the
trade-off visible*.

## Objectives

By the end a learner should be able to:

1. tell an established fact from something being taken on trust, using
   *where would I look?* rather than how confident the sentence sounds;
2. recognise a decision that was made in passing and never recorded as one;
3. find the open question inside a sentence that reads as settled;
4. say what mis-filing costs, in each direction.

## Duration

About 18 minutes alone. Allow 30 in a session, because statement five and
statement six generate discussion and should be allowed to.

## Preparation

None. No account, no network, nothing to install. If you are projecting it,
open it once beforehand and answer the prediction yourself so the workspace
is already open when the room arrives.

## How to run it from the front

1. Read the brief aloud. Do not read the six statements yet.
2. Take the prediction as a show of hands before anybody uses the control.
   Record the split on a whiteboard; it is worth coming back to.
3. Work statements one to four as a room. Ask for the filing before you press
   anything, and ask *why* before you reveal the consequence.
4. Stop before statement five. Say only: "this one is different."
5. Let individuals do five and six, then compare.

## The prediction question

> Of the six statements in these notes, how many do you expect to be
> established facts?

Most rooms say "about half". The answer is one. That gap is the activity.

Do not tell them the answer at this point, and do not hint that the
prediction is a trap. Three answers are reasonable in front of a page nobody
has read, and the activity marks none of them.

## The activity sequence

| # | Statement | Declared readings | What it teaches |
| --- | --- | --- | --- |
| 1 | Released in 2016, no major change since | Fact | The test is *where would I look*, not confidence |
| 2 | We are taking the vendor's hosted option | Decision | A decision made in a sentence is still a decision |
| 3 | Hosting removes out-of-hours support | Assumption | Load-bearing, unchecked, and it sounds like a benefit |
| 4 | The renewal date has not been confirmed | Open question | An unknown that changes the design |
| 5 | Must stay available through the January peak | Decision **and** open question | Two things at once |
| 6 | Everybody agrees the portal is too slow | Assumption **and** open question | The strongest-sounding sentence is the weakest |

## Debrief questions

- Statement six is the first line of the notes. Why do you think it is
  first, and what does that tell you about how the notes were written?
- Which of the six would you check first, and what would checking it cost?
- Statement two closed off an option. Who could reopen it, and what would
  they need to know that the notes do not record?
- Take one page of notes from your own current work. How many of its
  sentences would survive *where would I look?*

## Likely misconceptions

**"An assumption is a mistake."** It is not. An assumption you have named,
written down and given to somebody to check is one of the most useful things
in a design. The damage is done by mis-filing, not by assuming.

**"A decision has to be written in a decision record to count."** Most are
not. Statement two is a decision because it closed off an option, whatever
document it appears in.

**"If it is in bold it must be a requirement."** Statement five is in bold
and turns on an undefined word. Emphasis is not evidence.

**"The four categories are a ranking."** They are not. There is no direction
of travel from question to fact, and a statement can move between them in
either direction as work proceeds.

## Limitations, and what to say about them

- The four categories are a simplification. Real notes also contain
  constraints, opinions and statements that are simply wrong. Say so; the
  activity does too, in *What this does not establish*.
- Six statements, one at a time, is not what a handover looks like. The
  isolation is a teaching device.
- Northmoor Mutual is invented. Nothing here is evidence about insurers, about
  portals, or about hosted options.

## Accessibility notes

Fully keyboard operable. Focus moves to the workspace heading when the gate
opens, and to each new statement as it appears. The chosen category is marked
with `aria-pressed` and with a filled control, and the sorted list beside it
says the same in words, so no meaning is carried by the mark or by colour.
The consequence cue is announced through the polite live region. Usable at
320px and at 400% zoom with no horizontal page scrolling.

## Extension

Ask each learner to bring one page of their own project's notes. Give them
ten minutes to file every sentence into the four categories, then ask for the
count of facts. It is rarely more than a fifth, and the conversation that
follows is better than anything the fictional case can produce.

## Reference values a facilitator can verify

- Six statements. Four categories, all four offered on every statement.
- One statement declares `Fact` as its only reading; one `Decision`; one
  `Assumption`; one `Open question`.
- Two statements declare two readings each: statement five accepts
  *Decision* or *Open question*; statement six accepts *Assumption* or
  *Open question*.
- Every category is exercised, which `scripts/check-scenario.py` enforces
  through `exerciseAllPatterns`, and the six statements are satisfied by four
  distinct categories, which it enforces through `minDistinctFits`.
- Reset clears the prediction, the workspace, every filing and the debrief.
  Run it twice.
