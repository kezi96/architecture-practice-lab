# Pick the pipe — teaching notes

## Intended level

Foundational, and another step up in technical depth from **Read the
address**. No prior integration vocabulary is assumed: both axes and all six
mechanisms are defined in place at the moment they are first needed.

It pairs well after **Follow one order**, which establishes system,
responsibility, interface and dependency, and after **Who owns this record?**,
which establishes ownership and staleness. Both of those defer push and pull
to "the integration activity". **This is that activity**, and it teaches the
distinction properly rather than deferring it again.

The target audience is anyone who has ever heard "we will just expose an API
for it" answered before anybody asked when the answer is needed.

## Objectives

By the end a learner should be able to:

- say which system starts an exchange, and use the words push and pull for it;
- say whether the starter has to wait, and define asynchronous as *not needing
  the receiving work finished in the same interaction* rather than as "later"
  or "slower";
- keep those two questions apart, and name mechanisms that do not sit in one
  cell of a grid;
- say what a REST API, a SOAP web service, a webhook, polling, a message queue
  and a scheduled file transfer are each architecturally for;
- say what happens to each of those when the far side stops answering, in
  language that does not promise more than the design provides;
- pick a mechanism from a property of the requirement rather than from
  preference.

## Duration

About twenty minutes alone. Forty to forty-five with a debrief, which is where
the value is for a group.

## Preparation

None. It runs in a browser with no network access and no account. If you are
running it from the front, open it once beforehand and work to state four, so
you have seen the far-side switch change what a run does.

Worth knowing before you start: **nothing here is real**. No message is sent
and no timing is modelled. A run is a fixed consequence of the mechanism, the
pair of systems, and whether the far side is answering. The clock down the
left of a run exists so that order and gaps are visible. It is not a latency
figure and should never be presented as one.

## How to run it from the front

Ask the prediction question below **before** revealing anything. Work states
one to four together — the two axes and the outage — because those four are
where the vocabulary is set. Then let people work states five to ten
themselves or in pairs, and bring the room back together for state eleven.

The moment to slow down is **state three**, and specifically the second run.
Both mechanisms in that state are pushes. That is not a coincidence and it is
the reason this pair of systems was chosen: if one run were a pull and the
other a push, the room would come away believing that push means asynchronous,
which is the single commonest error on this subject. Ask who started each one
before you ask who waited.

The second moment is **state nine**, the file transfer. Expect somebody to say
it is the old way of doing it. Ask them what interface the receiving system
has. The answer is a file, and that ends the argument better than you can.

## The prediction question

> Two systems need to exchange something. Before you know anything else, what
> would you want to know about the requirement before you chose how?

Take answers before starting. You will usually get "how much data" and "how
fast", both of which are useful and neither of which is the first question.
Write them up. The activity adds two that usually do not appear — *which
system starts it*, and *can the starter carry on* — and the debrief is
strongest if you come back to the board at the end and ask which of the six
requirements those two settled.

## Activity sequence

| State | What happens | Kind |
| --- | --- | --- |
| 1 | One interface, two lanes, six mechanisms to come | read only |
| 2 | Polling, then a webhook, on the same change | two worked examples |
| 3 | A REST call, then a queue, on the same message | two worked examples |
| 4 | The far side stops answering; the learner runs it | learner-run, with a hint |
| 5 | The website needs a stock figure | guided, with a hint |
| 6 | The order service wants to know an invoice exists | guided, with a hint |
| 7 | Three systems must react to a confirmed order | guided, no hint |
| 8 | A customer withdraws marketing consent | guided, no hint |
| 9 | The forecast needs a day of stock movements | guided, no hint |
| 10 | The VAT return goes to the tax authority | independent, all six offered |
| 11 | Two axes, six mechanisms, no ranking | recap |

Eleven states rather than ten. The count follows the subject: two axes that
have to be established separately, an outage that has to be run rather than
described, and six mechanisms each of which needs a requirement it actually
wins.

Support reduces in two ways, and both are deliberate. The hint is present at
states four, five and six and withdrawn from state seven. The choice set never
narrows: four mechanisms at states five to eight, five at state nine, and
**all six** at state ten.

SOAP is offered at state nine as well as at state ten, deliberately. A
mechanism that only ever appears where it is the answer can be found by
elimination rather than by reasoning, and state ten would otherwise be
answerable by noticing which name had not been used yet. Its rejection at
state nine also does a second job: it separates *contract* from *SOAP*, by
pointing out that the file has one too.

The control that leads into the recap says **Finish**, not Continue.

## What the six requirements are, and what decides each

| State | Requirement | Fits | The property that decides it |
| --- | --- | --- | --- |
| 5 | Stock figure in the page | REST API over HTTP | The answer is needed inside the same interaction |
| 6 | Invoice number, within the hour | Polling | Finance offers no notification, and an hour is acceptable |
| 7 | Three systems react to an order | Message queue | The order service must not wait for them or fail with them |
| 8 | Marketing consent withdrawn | Webhook | It must be acted on when it happens, and the platform offers to tell you |
| 9 | 412,000 stock movements a night | Scheduled file transfer | A group of records on a schedule, into a system that reads a file |
| 10 | The quarterly VAT return | SOAP web service | The other party publishes one service with a formal contract |

Six requirements, six different answers. That is the argument of the activity
and `scripts/check-scenario.py` holds it in place: this activity declares
`minDistinctFits: 3` and `exerciseAllPatterns: true`, so a later edit that
quietly made one mechanism win everything would fail the build.

## Debrief questions

1. In state three both runs were pushes and only one waited. What does that do
   to the sentence "we made it asynchronous by using a webhook"?
2. State four: the request and response stopped dead, and the queue accepted
   the message and did no work. Which of those two is the better outcome, and
   what would you need to know before answering?
3. Polling made three checks that found nothing. In state six that was the
   right answer and in state eight it was not. What changed?
4. State nine moved 412,000 rows as a file. What would you have to change
   about the receiving system before an API were even a candidate?
5. Think of an interface you actually work on. Which system starts it, does
   the starter have to wait, and what happens to the business process when the
   far side is down for an hour?

Question two is the one worth the most time. The honest answer is that the
queue outcome is only better if something holds the message long enough, and
the activity deliberately does not tell you whether it does.

## Likely misconceptions

**"Asynchronous means slower."** It means the starter does not need the
receiving work finished in the same interaction. In state three the invoice is
raised thirteen seconds after the order service has already carried on, and
the copy says so in those words.

**"Push means asynchronous."** A webhook is a push and the sender waits for
the receiver to accept it. State three's first run is a push that waits, and
state eight's fitting answer is a push whose reading says the exchange itself
was synchronous. Watch for this one; it is the commonest error in the room.

**"Request and response is a pull."** Only when the asker is the one that
wants something. The VAT submission in state ten is a request and a response
started by the system holding the information. The activity models the two
variants as data rather than assuming one.

**"SOAP is old REST."** It is a structured web-service approach with a formal
contract that the receiver validates against, and it is carrying traffic in
real estates today. State ten's answer is SOAP because that is what the other
party publishes, which is also the more general lesson: you choose your side
of an interface, not theirs.

**"The message is safe once it is on the queue."** The activity never says
this and neither should you. The sender **may** carry on **if** something
accepted the message, and how long that something holds it is a property of a
system this scenario has not described.

**"Files are legacy."** State nine is 412,000 rows once a night into a system
whose only interface is a file. A file is the right answer, and reaching for
an API there is preference rather than architecture.

**"Polling is a workaround."** It is a trade: repeated calls and a delay, in
exchange for needing nothing at all from the other system. State six is a case
where that trade is the best one available.

**"You can draw all six on a two-by-two."** You cannot, and the recap says so
with three counter-examples the learner has already run.

## Limitations

One fictional estate, six requirements, six mechanisms, two systems at a time.
Nothing is measured; a run is asserted from the mechanism and the far-side
setting, and no message, volume, latency or failure is modelled.

The three-lane form used by the queue and the file transfer shows that
something sits between the two systems and that the sender's wait ends there.
It deliberately models nothing about how that something behaves — no
durability, no ordering, no capacity — which is exactly why every outcome
involving it is stated conditionally on screen.

What happens when the far side stops answering is the immediate integration
consequence and no more.

### What this activity deliberately does not teach

Named messaging products and brokers, event sourcing, CQRS, delivery
semantics, idempotency, dead-letter queues, sending again and backing off as a
design, API gateways, service mesh, integration-platform products, schema
registries, choreography against orchestration, authentication detail, and
REST design detail such as maturity levels and resource modelling are all out
of scope, and all belong to later activities in this domain, in Identity and
Security, and in Reliability and Operations.

Two of those will come up in the room. The queue in state three almost always
produces "what if the message is delivered twice", and state four almost
always produces "so it retries". Both are good questions asked early: note
them, say which activity they belong to, and move on. Naming something in
passing is not teaching it, and an activity that answers every good question
asked of it teaches none of them well.

## Accessibility notes

The board is ordinary markup rather than a drawing, so it needs no second
representation. Every lane is a name and a role in text; every tick carries
its clock, the system that acted, an arrow with a visually-hidden "to" or
"back to" beside it, the system it went to, the message, and the word
**Waiting** or the words **Carrying on** for the system that started.

The reading underneath states both axes in full sentences, so the outcome of a
run is never only a shape or a movement. A tick where something changed at the
source says so in words and is additionally drawn with a dashed rule. Forced
colours is handled.

The ticks are staggered so the order of an exchange is visible, and become a
single instant update when the reader has asked for reduced motion. The run
reads identically either way: it is the sequence, not the motion, that carries
the difference between mechanisms.

**Nothing in this activity is ever a disabled control.** The far-side switch
does not exist until the step that hands it over, and until then the same
setting is shown as a read-only value. A mechanism the learner has already
tried keeps its mark and stays pressable.

A polite live region carries one message per run: the mechanism, what the run
did, and both axis readings.

## Optional extension

Ask each learner to bring one interface from their own estate and answer three
questions out loud: which system starts it, does the starter have to wait, and
what the business process does when the far side is unavailable for an hour.
Five minutes. The arguments about the ones where nobody is sure are the point,
and there is deliberately no form in the activity for it.

## Reference values a facilitator can verify

- **State two, polling**: four checks at 09:00, 09:01, 09:02 and 09:03. The
  first three return "nothing has changed". The change happens at 09:02:30 and
  is found on the fourth check.
- **State two, the webhook**: four ticks. The change at 09:02:30, one POST to
  `/hooks/customer-changed`, an acceptance, and the notification service
  acting. The reading says the platform waited for that acceptance.
- **State three, the REST call**: the order service is **Waiting** for the
  first three ticks and **Carrying on** at the fourth. Both runs in this state
  are pushes; check that the room notices.
- **State three, the queue**: three lanes. The order service is **Carrying
  on** from 09:20:01, and finance raises the invoice at 09:20:15.
- **State four**: the step only carries on once the REST API and the queue
  have both been run with the far side set to **Not answering**. Running one
  of them while it is still Answering is answered and does not advance the
  step. The other four mechanisms can be run here too and each does something
  different; a run of one of those is explained and also does not advance it.
- **State four, the outage**: the REST run ends "cannot get the answer it
  needs now". The queue run ends with the message still on the integration
  platform and the invoice not raised.
- **State nine**: the file run has four ticks over eleven hours, and the same
  run contains a push (warehouse management uploads at 23:04) and a pull
  (stock forecasting collects at 02:00).
- **Nothing is scored.** "Step 6 of 11" is a position. Running a mechanism
  that does not fit is answered with what it actually did and why the
  requirement is not met, and every choice stays pressable afterwards.
- **The artefact** is available only at state eleven, and records the two
  questions, the six mechanisms, the mechanism chosen for each requirement
  with the property that decided it, and what each mechanism does when the far
  side stops answering. It states that the requirements come from one
  fictional estate and that it is a record of six decisions rather than a
  standard.
