# Same data, four places — teaching notes

## Intended level

Intermediate. It assumes **Who owns this record?** — the learner already
knows that one system is authoritative for a field and that other systems
hold copies. This activity is about what happens to those copies over the
next few hours. All six terms are defined in place.

The target audience is anyone who has been telephoned by a customer whose app
said something different from the screen in front of them.

## Objectives

By the end a learner should be able to:

- tell the authoritative value from the copies without calling the copies
  faults;
- read a lineage and add up what each step costs in time;
- describe freshness as an age;
- predict the window in which two readers disagree;
- choose where a reader should read from that reader's own tolerance;
- recognise a reader that needs a value to hold still while it is read.

## Duration

About thirteen minutes alone. Twenty-five with a debrief.

## Preparation

None. Worth knowing before you start: **nothing here is simulated** in the
sense of a model with parameters, and nothing is measured. The delays are
declared. One thing is computed — what a place holds at a time, by walking
its lineage back to the source — and every other number on the page falls out
of that.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one and two together. Let people work three to six themselves.
Bring the room back together for **state four**, where the freshest place
turns out to be the wrong one: that reversal is the point of the activity and
it is the one people argue about.

State seven is the independent challenge and should be done alone.

Say out loud, once: a reader is judged against the whole day, not against the
moment the clock happens to be showing. At 08:00 every place agrees, and a
choice that is only right at 08:00 is not a choice.

## The prediction question

Show the board at state one, with the clock at 08:00 and all four places
agreeing, and ask:

> The parcel is despatched at ten past one. Which of these four will know
> about it by twenty past, and which will not?

Take answers before anybody moves the clock. Most rooms get the source and
the warehouse right immediately. The interesting disagreement is about the
cache, and it usually turns on whether anybody has read where the cache takes
its value from.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | Four places, the clock at 08:00, all agreeing | One place sets the value; the others hold copies with rules |
| 2 | The despatch recorded and the clock moved to 13:10 | A copy is late, not wrong |
| 3 | The tracking page pointed at the warehouse, then moved | Choose from the reader's need |
| 4 | The despatch report pointed at the source, then moved | Freshest is not a synonym for right |
| 5 | The learner records the delivery and finds the gap | Copies disagree in the gaps, and the gap is knowable |
| 6 | Two readers, one moment, two answers | Follow the chain, not the label |
| 7 | Three readers, unaided | Source, copy, age, reader |
| 8 | Recap, four checks, own value, the note | Four questions to ask |

## The estate, and why each row is there

Four places, four different update rules: immediate, an event with a small
delay, a timer, and a nightly load. If they all updated the same way there
would be one lesson here instead of four.

The app cache reads the **status index**, not the source. That single line in
the data is what makes lineage worth a word: the cache's worst lag is its own
refresh interval plus the index's delay, and state six is that fact arriving
as a telephone call.

The reporting warehouse is the only place that holds still. That is what makes
the monthly report's answer different from everybody else's, and it is why
"authoritative" and "what everything should read" are kept apart here.

The three changes sit at 09:17, 13:07 and 16:02 — deliberately not on a
five-minute mark. The clock moves in five-minute steps, so it can never stop
on the exact instant of a change, where a copy holding the older value would
be reported as no time behind. That is arithmetic, not pedagogy, and the
scenario checker enforces it.

## Debrief questions

- Which value do you read at work that you have never checked the age of?
- Somebody says a report "does not match the system". What do you ask first?
- Which of your dashboards reads a copy of a copy? How would you find out?
- What would break in your estate if one replica silently stopped updating
  and kept answering?
- Which of your readers needs the value to hold still, and does it get one?

## Likely misconceptions

**"The copy is wrong."** It is late. Those are different faults with
different fixes, and the first question — how old is this allowed to be —
distinguishes them in one sentence.

**"Always read the authoritative source."** State four is built against this.
The source never stops moving, and a reader that adds things up gets a
different total every time it runs.

**"Fresher is always better."** Fresher and steadier are different
properties. A reader can want the second one and be badly served by the first.

**"The cache is fifteen minutes behind."** It is up to about seventeen,
because it reads a copy that is itself behind. This is the whole reason to
read a lineage rather than a label.

**"If two screens disagree, something is broken."** Between 16:04 and 16:15
the index says Delivered and the cache says Despatched, and both are behaving
exactly as designed. The gap is a property of the design, and it is knowable
before anybody telephones.

## Limitations

One field, one order, one day, four places. A real estate has hundreds of
copies and no diagram of any of them.

Nothing ever fails. A replica that has silently stopped updating looks exactly
like a fresh one, and that failure — the expensive one — is not modelled here.

Nothing has two writers. Agreement between competing writers, replication
protocols and consistency models are a different subject and are absent.

The delays are declared rather than measured. Two minutes, a quarter of an
hour and a nightly load are plausible numbers and they are not benchmarks.

Nothing is scored. The four checks produce no total and a rejected option is
answered with the reason and left pressable.

## Accessibility notes

The timeline is aria-hidden and carries no controls. The list of what each
place holds says everything it says about the current moment, in reading
order, and each row also carries when that place last took a value and when
it will next take one — which is what the drawing adds over the list.

Below 48rem the timeline is not rendered at all. A twelve-hour drawing scaled
into 320 pixels is a picture nobody can read; the lists are the whole
representation there, the clock still moves, and nothing is lost.

The clock is a labelled range input with the time in words beneath it and an
`aria-valuetext` carrying hours and minutes rather than a raw number, plus two
step buttons for anybody who would rather not drag.

Nothing is carried by colour. A place row states its value and how far behind
it is in spelled-out words; a reader row says Fresh enough all day, Too far
behind or Moves while it is read.

Nothing is ever a disabled form control. The bench is absent on steps that
hand over nothing, and the list of changes disappears when there is nothing
recorded and nothing to record.

## Optional extension

Give each pair one dashboard or report they actually use and ask them to draw
its lineage back to the system that sets the value. Most rooms cannot finish
this for at least one of them, and that is the finding.

## Reference values a facilitator can verify

With the despatch recorded at 13:07 and the clock at 13:10:

- **Order Service store** — Despatched, in line.
- **Status index** — Despatched, in line. It applied the change at 13:09.
- **App cache** — Picked, 3 minutes behind. It last read the index at 13:00
  and reads it again at 13:15.
- **Reporting warehouse** — Order placed, and it has been all day. Loaded at
  02:00, not loaded again today.

Furthest behind each place gets across the window, with all three changes
recorded:

- source, no time; index, 1 minute; app cache, 12 minutes; reporting
  warehouse, 10 hours 43 minutes.

Those four numbers are what decide every reader in the activity. The Cancel
button and the support screen tolerate five minutes, so only the source and
the index will do. The tracking page tolerates fifteen, so the cache does too.
The monthly report tolerates a day and must hold still, so only the warehouse
does.

With the delivery recorded at 16:02, the index and the app cache disagree from
16:04 until 16:15.
