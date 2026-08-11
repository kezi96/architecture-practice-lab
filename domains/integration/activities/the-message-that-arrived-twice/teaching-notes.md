# The message that arrived twice — teaching notes

## Intended level

Intermediate. It assumes a learner has seen two services exchange a message.
No messaging vocabulary is assumed: all five terms are defined in place, in a
visible block, on the state that first needs them.

It pairs well after **Pick the pipe**, which establishes that an integration
has a direction and a waiting behaviour. It does not depend on it.

The target audience is anyone who has been told "make it idempotent" and could
not say what would have to change in the code.

## Objectives

By the end a learner should be able to:

- say why a sender resends, and why that is correct behaviour;
- tell duplicate delivery apart from duplicate business effect;
- explain idempotency as the intended result whether the work runs once or
  several times;
- name the key a receiver should deduplicate on and where it records it;
- keep a deduplicating receiver open to genuinely new work;
- say what deduplication does not give you.

## Duration

About twelve minutes alone. Twenty-five with a debrief.

## Preparation

None. It runs in a browser with no network access and no account.

Worth knowing before you start: **nothing here is simulated**. The estate is
fixed data. Exactly one thing is computed, and it is the thing being taught —
whether a delivery records a new effect, derived from the receiver's mode and
the keys it has recorded. Change the mode and the whole ledger is re-derived
from the same queue.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one to three together. State three is where the damage happens and
is worth pausing on: two arrivals, two payments, one customer.

Let people work states four to six themselves. Bring the room back together
after **state five**, which is the one that stops "idempotent" collapsing into
"ignore repeats".

State six is the independent challenge and should be done alone.

## The prediction question

Show the bench at state three, with two arrivals waiting, and ask:

> Both of these carry the same message key. How many payments will the ledger
> show?

Take answers before anybody delivers. The room usually splits, and the split
is the lesson: nothing about the arrivals decides it. The receiver does.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | One arrival, nothing delivered | A message carries a key |
| 2 | One delivery, run for the learner | One delivery, one effect |
| 3 | The retry arrives; learner delivers both | Two effects, one payment |
| 4 | Learner switches the receiver to check keys | Two arrivals, one effect |
| 5 | A third arrival with its own key | Recognising a repeat is not refusing work |
| 6 | Fulfilment, three arrivals, unaided | Two shipments and not three |
| 7 | Recap, four checks, own receiver, the note | What to ask of any receiver |

## The estate, and why each row is there

Three parties, four messages, six arrivals. Two rows carry the teaching:

- **del-a2** is a retry of a message already delivered, and its `why` says the
  acknowledgement never came back. That is what stops the room concluding the
  transport is broken.
- **msg-p2** is a second PaymentConfirmed with its own key. State five exists
  for it: without it, deduplication would look like "drop the second one".

`key` is a separate field from `id` on purpose. The lesson is that the
receiver needs something stable that belongs to the *work*, and that it is
carried with the message rather than invented on arrival.

## Debrief questions

- The Payments service sent the same message twice. Did it do anything wrong?
- What would happen if the receiver deduplicated on the time of arrival?
- The receiver records keys. Where does that record live in your systems, and
  what happens when it is cleared?
- Which of your receivers would create something expensive if it ran twice?
- A receiver returns an error on the second arrival instead of accepting it.
  What does the sender do next?

## Likely misconceptions

**"Duplicate delivery means the transport is broken."** Nothing broke. The
sender did not learn that the first attempt worked, so it sent again. Every
arrival in this activity names its cause for exactly this reason.

**"Idempotent means ignore duplicates."** State five is built against this. A
receiver that dropped anything familiar would drop the second order. What makes
it correct is that it compares keys and nothing else.

**"The fix is to stop the duplicates."** The activity never changes the sender
or the transport. The repeat still arrives; it just stops causing a second
effect. That distinction is the whole point.

**"Return an error on the second one."** An error tells the sender the message
failed, so it retries. The second arrival should be accepted and change
nothing.

**"Deduplicate on whatever the transport gives you."** A transport may assign
a fresh identifier per attempt, and it means nothing to the business. The key
should name the work.

## Limitations

There is no transport in this model — no broker, no queue, no partitioning, no
network. Arrivals are handed over by the learner, which makes the receiver's
decision visible at the cost of hiding everything about how a message travels.

Ordering is not modelled. Nothing here says which arrival comes first, and
some work cares a great deal; the recap says so rather than glossing it.

The record of seen keys is unbounded and never expires. Real ones have a
window, and choosing that window is a design decision this activity names in
the recap but does not teach.

Exactly-once processing is not discussed and is not promised anywhere. Neither
are transactional outboxes, offsets or broker-specific deduplication features:
each is a later conversation, and none is needed to see the effect this
activity is about.

Nothing is scored. The four checks on the recap produce no total, and a
rejected option is answered with the reason and left pressable.

## Accessibility notes

The bench is markup rather than a drawing: three lists with headings, and each
arrival carrying its message name, its key and whether it is a first send or a
retry as text in reading order.

Everything is a real button or radio — arrivals, Deliver controls, the
receiver card, the handling options. No drag and no hover.

Nothing is carried by colour. A retry says Retry; a delivery that changed
something says New effect recorded; one that did not says Already processed;
the receiver states its handling in a sentence.

Nothing is ever a disabled form control. The handling control is absent on the
states that fix the mode for their own demonstration.

The arrivals wrap rather than scroll, so nothing pushes the page sideways at
320px. There is no motion to reduce.

## Optional extension

Ask each pair to name a receiver in their own estate and write the key it
should deduplicate on, then swap and try to break each other's choice: find a
case where two different pieces of work would share that key, or where a
retry would carry a different one.

## Reference values a facilitator can verify

With the receiver acting on every message:

- **Two arrivals of PaymentConfirmed 8841** — two effects. The ledger reads
  two payments recorded against the same order.

With the receiver checking the message key:

- **The same two arrivals** — one effect. The second says "Already processed
  — no new effect", and the key `payment-8841` appears in the receiver's
  record.
- **Adding a third arrival, PaymentConfirmed 8842** — two effects in total.
  The new key is not in the record, so it is acted on.

On the challenge, with the Fulfilment service checking the key:

- **OrderReady 8841 twice and OrderReady 8842 once** — two shipments. Three
  arrivals, three entries in the delivered list, and one of them recorded
  nothing.

Acting on every message instead gives three shipments, which is one van too
many.
