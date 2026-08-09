# Goal — Pick the pipe

`domains/integration/activities/pick-the-pipe/`  — **to be created by this job.**

Domain: Integration and Interfaces (`integration`). Level: Foundational.
Status on completion: `draft`.

## This is a build job

The activity does not exist. Build it.

The three completed activities — `follow-one-order`, `who-owns-this-record`,
`read-the-address` — are the calibration for conventions and copy. Read them.
**Do not copy their interaction mechanics.**

## What this activity teaches

That systems can exchange information in materially different ways, and that
the mechanism follows the communication need.

The learner should stop thinking *"systems just connect"* and start asking:

- who initiates?
- does the caller wait?
- does the receiver need this immediately?
- what happens if the receiver is unavailable?
- is this one request, a notification, a stream of work, or a bulk transfer?
- how tightly are the two coupled in time?

## Learning outcomes

1. distinguish **synchronous** from **asynchronous**;
2. distinguish **push** from **pull**;
3. recognise the architectural role of REST/HTTP request-response, SOAP
   request-response, webhook or callback notification, queue or message-based
   integration, scheduled batch and file transfer such as SFTP, and polling;
4. explain, at a simple technical level, what happens when the receiving
   system is unavailable;
5. choose a plausible integration style from requirements rather than from
   product preference;
6. recognise that there is rarely one universally best mechanism.

## This activity owns push versus pull

`follow-one-order` and `who-owns-this-record` both defer push and pull to
"the integration activity". **This is that activity.** Teach the distinction
properly and do not defer it again.

Teach synchronous versus asynchronous as a **separate** axis. They are related
and they are not synonyms.

**Do not draw a false 2×2 in which every technology occupies exactly one box.**
Polling is pull but is often asynchronous with respect to the business
process. A batch file may be pushed or pulled depending on how it is
implemented. A queue is typically asynchronous but a sender may still block
waiting for the broker to accept the message. If the model would force a
mechanism into a box it does not belong in, the model is wrong, not the
mechanism.

## Categories first, products second

Teach what each mechanism is architecturally *for*. Protocols and products are
examples.

- **REST / HTTP API** — request, response, endpoint, JSON as a common payload.
  Not REST maturity levels and not API design training.
- **SOAP** — a structured web-service approach with XML and a formal service
  contract, still found in established enterprise estates. **Not simply "old
  REST"**, and no WSDL trivia.
- **Webhook** — one system tells another that something happened. The clearest
  place to teach push.
- **Polling** — one system repeatedly asks whether anything changed. The
  clearest place to teach pull. Show the trade-off honestly: simple, and
  repeated checks cost delay and traffic. **Polling is not inherently bad.**
- **Queue / message** — a sender puts work somewhere a receiver processes
  separately. The clearest place to teach asynchronous work and decoupling in
  time.
- **Batch / file / SFTP** — moving groups of records on a schedule.
  **Architecturally respectable**, not primitive. Do not reach for an API
  because APIs feel modern.

## Coupling in time

If A cannot continue until B answers, B's availability is immediately A's
problem. This is one of the most useful early architecture insights in the
curriculum. "Temporal coupling" is a fine term if you define it plainly before
using it.

## What happens when the receiver is down

Make the immediate integration consequence visible, and no more — reliability
engineering is a later activity.

- Synchronous request-response: the caller cannot get the answer it needs now.
- Asynchronous queue or message: the sender **may** continue if the messaging
  layer has accepted the message, and processing waits.

**Use conditional language.** Do not promise durability unless the scenario
explicitly provides it. "The message is safe" is a claim about a design the
learner has not been shown.

## The estate already has this

`data/estates/retail-reference.json` carries the mechanisms as facts: the
order service *publishes order events to the integration platform*, warehouse
management is *file drop over SFTP*, the customer platform has *webhooks on
record change*, finance has a *nightly batch export*, the integration platform
has *a message queue*, and several systems expose REST APIs. Ground the
activity in those rather than inventing an estate.

## Interaction

Choose a mechanic that makes the **choice and its consequences** visible. An
interactive integration workbench is the strong direction: two systems, a
configurable channel between them, a stated requirement, and a representation
that shows what the chosen mechanism actually does — request, wait, response;
or send, continue, process later; or check, nothing, check, nothing, change
found.

**The learner must see behaviour, not labels.** The push-versus-pull
comparison in particular should be something they run and watch.

**Do not reuse** the progressive estate diagram (`follow-one-order`), the
comparison table and lineage view (`who-owns-this-record`), or the staged
request trace (`read-the-address`). See *Interaction variety* in the standard.

## Affordance honesty

Newly in the standard, and it applies here. If the learner cannot change
something yet, do not render it as a dead form control. A worked example
should look like a worked example, and its action should say so. Learner
controls appear when they become learner controls.

## Infrastructure: already done

`scenario.type: "pattern-fit"` exists and is checked. Declare it. The schema
is patterns with `pat-` ids and a `name`, requirements with `req-` ids, each
with `choices` and `fits`.

Declare **both** opt-in constraints, because this activity's argument depends
on them:

```js
minDistinctFits: 3,        // at least three different mechanisms win
exerciseAllPatterns: true, // every mechanism taught is also offered
```

The checker will hold you to them. Nothing else needs building before the
activity — no new shared component, no new estate structure.

## Deferred

Kafka, RabbitMQ, event sourcing, CQRS, exactly-once delivery, idempotency,
dead-letter queues, retry and backoff design, API gateways, service mesh,
integration-platform products, schema registries, choreography versus
orchestration, detailed authentication, and detailed REST design. Naming one
in passing where accuracy demands it is fine; teaching it is not.

## Depth

This continues the increase. `read-the-address` carries eleven terms; this one
carries two axes and six mechanisms and should feel like another step up while
reading just as plainly. **API = fast, queue = slow, file = old** is wrong as
well as simplistic, and an activity that leaves a learner believing it has
failed regardless of what else it does.

## Where the standards live

`docs/interactive-learning-standard.md` — the Guided Technical Apprenticeship,
affordance honesty, interaction variety, clear language is not basic content.
`LEARNER_COPY_STYLE.md`; `CLAUDE.md`; `docs/authoring-an-activity.md`.
