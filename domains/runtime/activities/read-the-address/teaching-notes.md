# Read the address — teaching notes

## Intended level

Foundational, and deliberately the heaviest of the foundational activities so
far. No prior networking vocabulary is assumed: every one of the eleven terms
is defined in place at the moment it is first needed.

It pairs well after **Follow one order**, which establishes system,
responsibility, interface and dependency, but it does not depend on it.

The target audience is anyone who has ever said "the API is down" while
looking at a 404.

## Objectives

By the end a learner should be able to:

- read the parts of a normal HTTPS URL;
- explain, at a simple architectural level, what DNS does — and what it does
  not do;
- say why a service listens on a port, and tell a connection failure apart
  from a name that will not resolve;
- explain what TLS and a certificate are for: a protected connection, and an
  identity that can be checked;
- distinguish a transport failure from an HTTP failure and from an application
  failure;
- use a symptom to place a failure at a stage, before diagnosing the cause.

## Duration

About fifteen minutes alone. Thirty to thirty-five with a debrief, which is
where the value is for a group.

## Preparation

None. It runs in a browser with no network access and no account. If you are
running it from the front, open it once beforehand and work to state seven, so
you have seen the principle appear.

Worth knowing before you start: **nothing here is real**. No name is resolved
and no connection is made. The trace is a fixed consequence of six settings,
and the delay between stages exists so the order is visible. It is not a
latency figure and should never be presented as one.

## How to run it from the front

Ask the prediction question below **before** revealing anything. Work states
one to three together — the address and the successful request. Then let people
work states four to eight themselves or in pairs, and bring the room back
together for state nine.

The moment to slow down is **state five**, immediately after state four. Those
two states are the whole reason this activity has a manipulation rather than a
question: a learner who is told that a port failure differs from a name failure
has been told, and a learner who breaks one and then the other has seen it.
Ask what changed between the two traces before you say anything.

The second moment is **state eight**, where a 200 arrives and the work has not
happened. Expect at least one person to say the request succeeded. It did.

## The prediction question

> A request to an API fails. Before you know anything else, how many different
> things could have gone wrong, and how would you tell them apart?

Take answers before starting. You will usually get "the server is down" and
"it is a network problem", both of which are answers about one undivided
thing. Write them up. The activity divides that thing into five, and the
debrief is strongest if you come back to the board at the end.

## Activity sequence

| State | What happens | Kind |
| --- | --- | --- |
| 1 | A request that used to work has stopped | read only |
| 2 | The parts of the URL are labelled | worked example |
| 3 | One request that works, all five stages | worked example |
| 4 | The hostname is changed; the trace stops at DNS | guided, with a hint |
| 5 | The port is changed; the trace stops at the connection | guided, with a hint |
| 6 | The DNS record points elsewhere; TLS stops it | guided, no hint |
| 7 | Order 9999 is requested; a 404 comes back, then the principle | guided, no hint |
| 8 | The pricing service stops; a 200 arrives with no price | guided, no hint |
| 9 | A 401, no trace, no hint: place it, then produce it | independent |
| 10 | Five stages, the rule, and the limits of the rule | recap |

Ten states rather than seven or eight. The count follows the subject: five
stages, each of which needs its own manipulation to be felt rather than
asserted.

The controls are **disabled until state three**, with a note saying why. A
learner who breaks the request before seeing it work has been shown a failing
trace first, which is the wrong order.

The control that leads into the recap says **Finish**, not Continue.

## What the six settings do

| Setting | Breaking value | The trace stops at |
| --- | --- | --- |
| Hostname | `orderz.shop.example` | DNS |
| Port | `8443` | Connection |
| The DNS record points at | The staging server | TLS |
| API key | Not sent | HTTP, with 401 Unauthorized |
| Path | `/api/orders/9999` | HTTP, with 404 Not Found |
| The pricing service is | Not answering | Application, under a 200 |

They are evaluated in that order, which is stage order. **Breaking two things
at once is worth demonstrating on purpose**: set the hostname wrong *and* the
port wrong, and the port fault is invisible, because the connection stage is
never reached. That is the honest edge of the whole model, and it is the best
answer to anyone who suspects the five stages are too neat.

## Debrief questions

1. In state four nothing was contacted at all. What can you conclude about the
   server from that trace? (Nothing. That is the answer.)
2. States four and five both failed early. What is the difference between
   "could not find it" and "could not reach it", and which tools would you
   reach for in each case?
3. A status code came back. What has that already told you, before you read
   which status it was?
4. In state eight the status was 200 and the work did not happen. Where does
   that leave "the API is fine, we checked the health endpoint"?
5. Think of a failure you have actually seen this year. Which stage was it,
   and how long did it take to find out?

Question three is the one worth the most time. It is the transferable part.

## Likely misconceptions

**"DNS connects you to the server."** It resolves a name to address
information and contacts nothing. State four is built to make this unarguable:
the four stages after DNS say **Not reached**, not **Failed**.

**"A DNS failure means the server is down."** The trace never touched the
server. It cannot say anything about it.

**"The port did not resolve."** Resolving is what DNS does. Reaching a service
on a port is the stage after it. Watch for this phrase — it is very common and
it hides the distinction the activity is teaching.

**"TLS encrypts the traffic."** It does, and that is half of it. The other
half is that the certificate lets the client check the server is the one the
URL named. State six fails on identity while the connection is perfectly good.

**"A 500 means the server is down."** A 500 means the server answered. So did
a 404 and a 401. Everything before HTTP worked.

**"A 200 means it worked."** It means the protocol worked. State eight exists
for this one.

**"Not reached is a softer kind of failed."** It is not a verdict at all. A
stage that never ran has produced no evidence, and treating it as a failure is
how people end up investigating four things that were never tried.

## Limitations

One request, one fictional estate, six settings, five stages. Nothing is
measured; the trace is asserted from the settings and no name, connection,
certificate or timing is modelled.

The five-stage split is a diagnostic aid, not a description of how networks
behave. Real failures do not always fall cleanly into one stage: a slow
certificate check and an overloaded server can present alike, one change can
break two stages at once, and a stage that is degraded rather than broken is
outside this model entirely. The activity says so in the recap and in the
exported note, and the two-faults demonstration above shows it rather than
claiming it.

### What this activity deliberately does not teach

Subnetting, routing tables, NAT, load-balancer algorithms, proxies, private
endpoints, firewall-rule design, OAuth and OIDC, certificate authorities in
depth, mTLS, TCP internals, IPv4 against IPv6, and Kubernetes networking are
all out of scope, and all belong to later activities in this domain and in
Identity and Security.

Two of those will come up in the room. The 401 in state nine invites a
question about authentication, and the connection failure in state five almost
always produces the word "firewall". Both are good questions asked early: note
them, say which activity they belong to, and move on. Naming something in
passing is not teaching it, and an activity that answers every good question
asked of it teaches none of them well.

## Accessibility notes

The workspace is ordinary markup rather than a drawing, so it needs no second
representation: the address is text, the settings are labelled selects, and
the trace is an ordered list whose every stage carries its number, name,
state, purpose and evidence as text in reading order.

Each stage has an inspect control — a real button with `aria-expanded` — that
opens the fuller account of what that stage is for and what it did. That is
what makes the trace inspectable rather than decorative, and the account is
available for a stage as soon as that stage resolves, not only at the end.

Every stage state is a word in the row. Not reached is drawn additionally as
an unfilled row with a dashed rule, so it is distinguishable from Failed with
no colour at all. Forced colours is handled.

The stage progression is staggered so the order is visible, and becomes a
single instant update when the reader has asked for reduced motion. The send
control is never disabled while a request is in flight — a disabled element
cannot hold focus — so it is marked `aria-disabled` and ignores further
presses.

A polite live region carries one message per action, naming the stage the
request stopped at and the stages that were not reached.

## Optional extension

Ask a learner to bring a real failure from their own work — a ticket, a screen
shot, a line from a log — and place it on the five stages, out loud, saying
which piece of evidence puts it there. Five minutes. The argument about the
ones that do not fit cleanly is the point, and there is deliberately no form
in the activity for it.

## Reference values a facilitator can verify

- The working request is
  `https://orders.shop.example/api/orders/4471`. The port is not written in
  it, because HTTPS uses 443 unless the URL says otherwise; select 8443 and
  the URL visibly gains `:8443`.
- With the working settings, all five stages read **Succeeded**. DNS resolves
  `orders.shop.example` to `203.0.113.24`; the staging server is
  `198.51.100.9`. Both are documentation addresses and neither is routable.
- State four: DNS **Failed**, and Connection, TLS, HTTP and Application all
  read **Not reached**.
- State five: DNS **Succeeded**, Connection **Failed** on port 8443, three
  stages **Not reached**.
- State six: DNS and Connection **Succeeded**, TLS **Failed** because the
  certificate presented names `shop-staging.example` and the request asked for
  `orders.shop.example`.
- State seven: the first three stages **Succeeded** and HTTP **Failed** with
  `404 Not Found`. The principle appears with the feedback, in its own block.
- State eight: the first four stages **Succeeded** — HTTP returns 200 — and
  Application **Failed** with no price for order 4471.
- State nine: the answer is HTTP. Choosing DNS, Connection or TLS is answered
  with the same piece of evidence: a status code came back, so those stages
  had already succeeded. Nothing is scored and the question stays open.
- The artefact is available only at state ten, and records the five stages,
  the symptom for each, the rule, and the statement that this is a simplified
  model taken from a simulation.
