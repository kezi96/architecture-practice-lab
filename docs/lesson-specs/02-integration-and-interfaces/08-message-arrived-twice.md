# 08. The message that arrived twice

**Domain:** Integration and Interfaces  
**Level:** Intermediate  
**Target time:** 10–13 min  
**Build mode:** Production

## Core purpose
Make duplicate delivery and idempotency visible as behaviour rather than vocabulary.

## Learner leaves able to
- Recognise that the same message can be delivered more than once.
- Distinguish duplicate delivery from duplicate business effect.
- Explain idempotency in plain architectural terms.
- Use a message ID or equivalent key to prevent duplicate effect in a simple scenario.

## Key terms
**duplicate delivery**, **retry**, **message ID**, **idempotent**, **deduplication**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A message inbox/receiver simulator. One PaymentConfirmed message is delivered, then a retry delivers the same message ID again. A naive receiver creates a second effect; an idempotent receiver keeps one intended effect.

## Suggested learner flow
1. Worked single delivery: one message, one effect.
2. Introduce acknowledgement uncertainty and show the sender retrying.
3. Show two identical message tokens arriving.
4. Run the naive receiver: two business effects appear.
5. Turn on message-ID handling and rerun.
6. Send a genuinely new message with a new ID.
7. Independent fulfilment challenge.
8. Recap + short retrieval check.

## Technical guardrails
- Do not claim every broker guarantees duplicate delivery.
- Do not promise exactly-once processing.
- Keep retry cause simple and explicit.
- Idempotency is about the repeated operation producing the intended business result; do not reduce it to universally ignoring duplicates.

## Independent challenge
A fulfilment receiver sees the same OrderReady event twice. Prevent two shipments while still allowing a genuinely new OrderReady event.

## Recap
Same message twice does not have to mean same business action twice.

## Keep out of this lesson
Exactly-once semantics, Kafka offsets, transactional outbox, distributed transactions, broker-specific deduplication.

## Production requirements
Apply `../PRODUCTION_RULES.md`.

Especially:
- show only the elements needed for the current step;
- place selected-item/readout information beside the representation where practical;
- make active tasks visually distinct from descriptive explanation;
- use a worked example before unsupported practice;
- keep visual/status/explanation from repeating one another;
- preserve keyboard access, non-colour cues, reduced motion and narrow-screen usability;
- use deterministic reset;
- keep the lesson concise;
- do not run Herdr unless explicitly requested.
