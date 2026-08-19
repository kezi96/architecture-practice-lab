# Teaching notes — Design the deployment

Instructor material. None of this is on the learner page.

## Intended level

Advanced. It assumes *Read the address*, *Read the deployment diagram* and
*Where does it run?*. It is the first activity in this domain that asks a
learner to MAKE a placement rather than read or judge one, and it does not
re-teach what a runtime is.

## Objectives

By the end a learner should be able to:

1. place a component from what it needs;
2. tell a blocking need from one worth recording, and accept one
   deliberately;
3. choose between two runtimes that meet the same needs;
4. say who operates the result.

## Duration

About 26 minutes alone. Allow 45 in a session, and leave ten of them for the
virtual machine against the job host.

## Preparation

None. If your organisation has two places that could run the same job — a
shared VM and a managed scheduler, say — have both in mind for the debrief.

## How to run it from the front

1. Read the brief and the five runtimes. Do not skip the *who operates it*
   lines; they are half the activity.
2. Take the prediction.
3. Do step one as a room. The checkout screen has one possible home; the
   order endpoint has three needs and no runtime meets all three except one.
4. Step two individually. Watch for the room splitting between the virtual
   machine and the job host, and let it.
5. Step three: somebody will put the price check on the vendor's platform.
   That is the right move, and the notification worker is where the vendor
   argument breaks.

## The prediction question

> How many of the six do you expect to have exactly one possible home?

One. The checkout screen. Everything else has a choice, and most have more
than one placement that meets every declared need.

## The board

**Runtimes**

| Runtime | Meets | The bargain |
| --- | --- | --- |
| The customer's browser | on-the-device | You own the code; they own everything else |
| Web servers behind the load balancer | internet, unattended, two locations, private network | You own the application and the capacity |
| A virtual machine | unattended, private network, durable state | You own the OS, the patching, and everything sharing it |
| The scheduled job host | unattended, private network, durable state | They own the machine; you own what a re-run does |
| Inside a vendor's service | internet, unattended, two locations | You own the configuration and the contract |

The virtual machine and the job host are identical in capability. That is
deliberate and is what `requireResponsibilitySplit` in the checker enforces.

**Components**

| Component | Needs | Notes |
| --- | --- | --- |
| Checkout screen | on-the-device | One possible home |
| Order acceptance endpoint | internet, two locations, private network | Only the web farm meets all three |
| Warehouse file exchange | unattended, private network, durable state | VM or job host |
| Stock position refresh | unattended, private network | Three homes |
| Notification worker | unattended, private network | Where the vendor argument breaks |
| Promotion price check | internet, unattended | The vendor's platform genuinely fits |

## Debrief questions

- The virtual machine and the job host can both run the file exchange. What
  would decide it for you, and who would you have to ask?
- The price check fits the vendor's platform and the notification worker does
  not. What single line separates them?
- Which unmet need would you accept in writing, and what would the sentence
  say?
- Who is woken at three in the morning for each of your six placements?

## Likely misconceptions

**"Capability decides the placement."** Two runtimes here are identical in
capability. What separates them is operational ownership, and it is the thing
a boxes-and-lines diagram cannot show.

**"An unmet need means the placement is wrong."** Sometimes. An unmet need
accepted in writing is a decision; an unmet need nobody noticed is a
discovery during an incident.

**"The vendor's platform is the modern answer."** It is a good home for
anything needing reachability, unattended running and surviving a location
loss, and nothing else. Four of the six components need to reach the private
network.

**"Two locations is always worth it."** The activity treats it as a serious
rather than blocking need for exactly one component, and does not argue for
it anywhere else.

## Limitations, and what to say about them

- Needs are met or unmet. Real needs are matters of degree, and most
  arguments are about how much is enough.
- Nothing is costed.
- Nothing says how the components reach each other, what proves who is
  calling, or what happens when a runtime is unavailable.
- Five runtimes is a simplification, and the identical pair is there to make
  one point.

## Accessibility notes

No dragging. Every placement is a labelled select. The runtimes stay on the
page throughout as cards, each listing what it meets and who operates it.
Findings name their severity in words before any colour. Advancing moves
focus to the step heading, and everything placed earlier stays movable.
Usable at 320px and at 400% zoom.

## Extension

Ask the room to place the same six components again, having been told that
the private network will be retired within two years. Two of the placements
change, and the conversation about what to do with the other four is the
most useful part of the session.

## Reference values a facilitator can verify

- Five runtimes, six components, three steps of two components each.
- One component has a need only the client zone meets.
- Two server-side runtimes meet exactly the same set of needs.
- Four of the six components need the private network, which the vendor's
  platform cannot meet.
- Every finding on the page is computed from needs against meets; nothing is
  authored as a verdict.
- Reset clears the prediction, every placement, the findings and the debrief.
  Run it twice.
