# It got slow, not broken — teaching notes

## Intended level

Intermediate. It assumes a learner can already read a call between two
systems and knows that some systems are somebody else's. All six terms are
defined in place.

The target audience is anyone who has sat in a call where three teams each
demonstrated that their own component was fine.

## Objectives

By the end a learner should be able to:

- read a latency waterfall: when each step started, how long it lasted, and
  how the steps add up to what the customer waited;
- tell a step's own work from the time it spends waiting for a call;
- name the largest contributor, and say why the longest bar is not it;
- say what turns a slow response into a failed one;
- distinguish a typical request from one at the 95th percentile;
- choose which component to investigate first, from one trace.

## Duration

About fourteen minutes alone. Twenty-five with a debrief.

## Preparation

None. Worth knowing before you start: **nothing here is simulated** in the
sense of a model with parameters, and nothing is measured. Every millisecond
is declared. One thing is computed — one walk down the call tree — and every
number on the page falls out of it.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one and two together. Let people work three to five themselves.
Bring the room back together for **state four**, where 4,500 ms added to the
payment provider produces a *faster* result than 4,500 ms added to the order
database, and the fast one is the failure. That reversal is the point of the
activity and it is the one people argue about.

State six is the independent diagnosis and should be done alone.

Say out loud, once, before state six: a caller's bar contains everything it
waits for, so the longest bar on the board is almost always the first system
in the path, and almost never the answer.

## The prediction question

Show the board at state one, with the typical request drawn, and ask:

> The order database gets slower by 1,800 ms. What happens to the 555 ms the
> customer waits, and what happens to the four other bars?

Take answers before anybody presses anything. Most rooms get the total right.
The interesting disagreement is about the web front end's bar, which grows by
1,800 ms as well — and it grows without the web front end doing anything at
all.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | Five steps, a typical request, 555 ms | The response time is built from the waits along one path |
| 2 | 1,800 ms added to the order database | A copy of the total moves by exactly what was added; nothing failed |
| 3 | The delay taken back out, then put on the payment provider | The bottleneck is one step, and it moves |
| 4 | The payment provider pushed past its timeout, then the same delay on the order database | A timeout draws the line, not a number of milliseconds |
| 5 | A typical request beside one at the 95th percentile | An average hides the tail; a percentile says how bad and how often |
| 6 | Three recorded complaints, diagnosed unaided | Own work, waiting, or never reached |
| 7 | Recap, four checks, own request, the note | Four questions to ask of a slow request |

## The request, and why each row is there

Five segments in a call tree, so a parent's bar can be seen to contain its
children. The **order API** is the only segment that is both called and
calls, and that is what makes state six's second complaint work: the web
front end has the longest bar on the board and 45 ms of its own work.

The **payment provider** is the only external segment. It is the largest
contributor in a typical request, it is where the slow tail lives, and it is
the one nobody in the room can make faster. Naming it as the bottleneck and
then having nothing to do about it is a real architectural position, not a
dead end.

The timeouts are 2,000 ms on the stock service, 3,000 ms on the payment
provider, 5,000 ms on the order database and 10,000 ms on the order API. They
are deliberately different, because a single shared timeout would make the
state-four reversal look like a coincidence.

The order API's 10,000 ms is off the right-hand edge of the drawing on every
state. Its row states it in words. That is the honest treatment: a marker
drawn there would squash every bar into the left-hand quarter of the board.

## Debrief questions

- Which of your slow requests have you actually seen a trace of?
- Somebody says "the API is slow". What do you ask before agreeing?
- Which of your timeouts have you looked at this year? Which are the default?
- What breaks first in your estate when one external call starts taking three
  seconds instead of three hundred milliseconds?
- Which of your dashboards reports a mean response time, and who reads it?

## Likely misconceptions

**"The longest bar is the problem."** It is nearly always the first system in
the path, because its bar contains everything it waits for. Complaint two is
built against this: the web front end's bar is the longest on the board and
its own work is 45 ms.

**"A step with no bar was fast."** In complaint three the order database has
no bar because it was never called. The request ended before it got there.

**"Slower is worse."** 4,500 ms on the payment provider ends the request in
3,190 ms with an error. The same 4,500 ms on the order database ends it in
5,055 ms with a confirmation. The failing request is the faster one.

**"A timeout is a performance setting."** It is the line between a slow page
and an error page. Changing it changes which one the customer gets and it
changes nothing about the speed.

**"The average response time tells you how it feels."** Nineteen requests in
twenty take about 555 ms and the twentieth takes 2,950 ms. Averaging those
describes nobody's request.

**"External means somebody else's problem."** It means nobody in the room can
make it faster. What is decided in the room is the timeout, what happens when
it is crossed, and whether the customer is told.

## Limitations

Every request runs on its own. There is no queueing, no contention, no
capacity and no load, so nothing here says what happens when a hundred
customers press the button at once. That is a different subject and it is
named as absent in the recap.

There are no retries, no circuit breakers and no partial degradation. A call
either answers or is abandoned at the timeout.

Each system's own work is drawn before the calls it makes rather than spread
around them. That keeps the nesting readable and it is not how a real trace
looks.

The slow reading is one recorded request that happens to sit at the 95th
percentile. Its segments may legitimately be added up. A set of per-segment
95th percentiles may not be, and the activity never shows one.

The times are declared rather than measured. They are plausible numbers and
none of them is a benchmark.

Nothing is scored. The four checks produce no total and a rejected option is
answered with the reason and left pressable.

## Accessibility notes

The waterfall is drawn twice and aria-hidden both times. The list of where the
time went says everything either drawing says, in call order, and each row
carries the step's contribution, its share, how long its bar covers, what
happened to it and any delay the learner added.

The drawing is **not** withdrawn on a narrow screen. Below 48rem the
stylesheet shows a second layout with no left gutter and each system's name
above its own bar. A waterfall is rows and horizontal extents, which is a
shape that re-lays out; a 320px screen gets a usable drawing rather than a
caption.

Every control is a real button, including the delay options, the request
switch, the step rows and the first-suspect controls. There is no drag and no
hover-only affordance anywhere.

Nothing is carried by colour. A step's own work is a solid bar inside a
lighter one and also a figure and a percentage on its row; a wait that was cut
short has a dashed edge and the words "Order API stopped waiting after
3,000 ms"; a step that never ran has a dotted rule and the words "Not called".

Nothing is ever a disabled form control. The delay bench is absent on steps
that hand over nothing, and the first-suspect control exists only where a
diagnosis is being asked for.

## Optional extension

Give each pair one slow request they actually own and ask them to draw its
waterfall from memory, then find out how wrong it was. Most rooms cannot name
the timeouts on their own calls, and that is the finding.

## Reference values a facilitator can verify

A typical request, nothing added:

- **Web front end** — 40 ms of own work, and a bar covering all 555 ms.
- **Order API** — 60 ms of own work, and a bar covering 515 ms.
- **Stock service** — 90 ms. **Payment provider** — 320 ms, 58% of the total.
  **Order database** — 45 ms.
- End to end: **555 ms**, answered.

With delay added to a typical request:

- 1,800 ms on the order database — **2,355 ms**, answered. The order database
  holds 1,845 ms, 78%.
- 1,800 ms on the payment provider — **2,355 ms**, answered. The payment
  provider holds 2,120 ms, 90%.
- 4,500 ms on the payment provider — **3,190 ms, an error.** The order API
  waited 3,000 ms and stopped. The order database was never called.
- 4,500 ms on the order database — **5,055 ms**, answered. Slower than the
  failure, and the customer got the order.

The recorded requests:

- The slow one in twenty — **2,950 ms**, answered. The payment provider took
  2,600 ms, 88%, which is 2,280 ms more than in a typical request.
- Complaint one — **2,835 ms**, answered. The order database took 2,300 ms,
  81%. First suspect: the order database.
- Complaint two — **1,920 ms**, answered. The order API's own work is
  1,400 ms, 73%. The web front end's bar is the longest on the board and its
  own work is 45 ms. First suspect: the order API.
- Complaint three — **3,205 ms, an error.** The payment provider cost the
  order API its full 3,000 ms, 94%. The order database contributed nothing
  because it was never called. First suspect: the payment provider.

Those numbers decide everything the activity asks for. Each complaint has a
different first suspect, and in none of them is it the step with the longest
bar.
