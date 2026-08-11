# Where does it run? — teaching notes

## Intended level

Intermediate. It assumes a learner can read a deployment view — **Read the
deployment diagram** is the natural predecessor, and this activity moves from
reading a placement to making one. All six terms are defined in place.

The target audience is anyone who has chosen a runtime because it was what the
last project used.

## Objectives

By the end a learner should be able to:

- tell client-side work from server-side work by what it needs;
- say why a browser check is never a control;
- recognise work that must outlive the visit;
- name the stateful component and say why its placement is the expensive one;
- describe a managed service as a division of labour with both columns filled;
- defend a placement out loud from needs.

## Duration

About fourteen minutes alone. Twenty-five to thirty with a debrief.

## Preparation

None. Worth knowing before you start: **nothing here is simulated**. The estate
is fixed data. One thing is computed — running the day compares each placed
component's needs against what its zone can meet — and every finding is an
unmet need reported with the moment that tests it.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one and two together. Let people work three to six themselves.
Bring the room back together for **state six**, which is the responsibility
comparison and the one most likely to produce an argument worth having.

State seven is the independent challenge and should be done alone.

Say out loud, once: the two server-side zones meet exactly the same needs, so
the day cannot tell them apart. That is not a gap in the activity — it is the
point of state six.

## The prediction question

Show the board at state one and ask:

> Which of these four could run in the visitor's browser, and what would you
> lose?

Take answers before anybody places anything. "The postcode check" is usually
immediate. The interesting answers are the ones that hesitate over the API.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | Four components, three zones, nothing placed | Needs and capabilities are two lists |
| 2 | The postcode check placed and the day run | Placement follows need — and a browser check is not a control |
| 3 | Learner places the Order API | Central processing needs a central place |
| 4 | The nightly worker, in the browser first | A tab's lifetime belongs to the visitor |
| 5 | The order store | The stateful piece decides the most |
| 6 | The same store, moved to a managed service | Managed is a split, not a subtraction |
| 7 | Admin UI, pricing API, reconciliation, unaided | A placement defensible from needs |
| 8 | Recap, four checks, own component, the note | Four questions to ask |

## The estate, and why each row is there

Three zones. The browser meets exactly one need — an answer without a round
trip — and the two server-side zones meet the other four. That asymmetry is
what makes the first cut decidable.

The two server-side zones meet **the same four needs**. Modelling the
difference as capability would teach that a managed service can do things your
own server cannot, which is false. It is modelled as two responsibility lists
instead, and the managed service's "you are responsible for" column is
deliberately the longer of its two.

`cmp-check` and `cmp-admin` both carry a `caveat`. Those two sentences are the
guardrail against the most expensive misreading in this lesson: that a check
or a hidden row on the device is a security control.

## Debrief questions

- Which of your own components would stop happening if everyone closed their
  laptop? Where does it run now?
- Somebody proposes moving validation into the browser "for speed". What do
  you say?
- Your team moves a database to a managed service. What is on your list the
  morning after?
- Which of your components is the stateful one, and when did you last try a
  restore?
- Name a placement in your estate that was chosen by habit rather than need.

## Likely misconceptions

**"Validation in the browser means the server can trust it."** The worked
example exists for this. Anything on the visitor's device can be edited by
whoever holds the device, including the flag that says validation passed.

**"A managed service means no operations."** State six is built against it.
The schema, who may connect, the backup policy, testing a restore, watching it
and paying for it all stay with you. The provider took the machine.

**"Containers are the modern answer."** Containers are not mentioned. Both
server-side zones meet the same needs, and the recap says explicitly that
nothing here chooses between two server-side runtimes.

**"Background work can run in the browser if the tab stays open."** It can, and
that is the trap. At 02:00 no tab is open, so the work does not happen — and
nothing fails loudly, which is worse.

**"Stateless means unimportant."** Stateless means it keeps nothing between
requests, which is why it can be restarted and moved cheaply. That is a
property worth engineering for, not a lack of one.

## Limitations

There are three zones. Real estates have more, and the choice between two
server-side runtimes — a container, a virtual machine, a function — is exactly
what this activity refuses to make, because it cannot be made from needs alone
at this level.

There is no capacity, no geography, no cost model and no latency number. The
day tests five ordinary events and nothing else; a real day has more.

Responsibility is modelled as two lists. Real agreements are longer and have
edges, and the recap says that whether a managed service is worth it is a
question about your team's time rather than about capability.

Nothing is scored. The four checks produce no total and a rejected option is
answered with the reason and left pressable.

## Accessibility notes

The board is markup rather than a drawing: a tray and three zones as lists
with headings, and every card carrying its name, what it does and a visually
hidden sentence naming the zone it is in.

Moving a component is a labelled button naming its destination, not a drag.
That is the one spatial action in the activity and it has a keyboard
equivalent by construction.

Nothing is carried by colour. A finding says Broken or Works, but costs; the
client zone is dashed as well as described; the two server-side zones look
identical because they are equals.

Nothing is ever a disabled form control. Move controls are absent for
components the current state does not hand over, and the tray disappears once
it is empty.

The zones stack below 48rem and the cards wrap, so nothing pushes the page
sideways at 320px. There is no motion to reduce.

## Optional extension

Give each pair a component from their own estate on a card and ask them to
write its four needs, then swap and place each other's. The disagreements are
almost always about how long the work has to live.

## Reference values a facilitator can verify

With everything placed server-side except the postcode check:

- **The day runs clean.** No findings.

With the Order API in the browser:

- **Three findings, all Broken** — the card key is readable in developer
  tools, each device runs its own copy so two customers can be sold the same
  last item, and closing the tab abandons the order.

With the nightly reconciliation in the browser:

- **Two findings, both Broken** — at 02:00 nothing is open so it does not run,
  and every open tab would otherwise reconcile separately.

With the postcode check placed server-side instead:

- **One finding, Works, but costs** — every keystroke waits for a round trip.
  It is a trade-off rather than a failure, and the activity says so.

On the challenge, placed correctly: the admin screen in the browser, the
pricing API and the nightly reconciliation server-side, in either server-side
zone. The day runs clean.
