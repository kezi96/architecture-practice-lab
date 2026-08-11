# 11. Same data, four places

**Domain:** Data and Ownership  
**Level:** Intermediate  
**Target time:** 10–14 min  
**Build mode:** Production

## Core purpose
Teach freshness by letting the learner watch copies diverge over time.

## Learner leaves able to
- Distinguish authoritative value from downstream copies.
- Read a simple data lineage.
- Describe freshness as age/lag rather than correctness alone.
- Choose a source based on the consumer's freshness need.

## Key terms
**copy**, **replica**, **freshness**, **lag**, **lineage**, **snapshot**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A four-copy timeline. Change the authoritative source and scrub time forward; downstream copies update at different moments. Attach consumers to copies and see the value they would read now.

## Suggested learner flow
1. Worked source change.
2. Watch immediate and delayed copies.
3. Attach customer notification to a stale reporting copy and see the mismatch.
4. Move analytics to a snapshot and show why delay may be acceptable.
5. Adjust time and compare consumer views.
6. Independent freshness challenge.
7. Recap.

## Technical guardrails
- Authoritative does not mean every consumer should read the source directly.
- Do not imply all replicas update by the same mechanism.
- Fresh can still be wrong for other reasons; this lesson is about time lag.
- Keep the replication mechanism abstract.

## Independent challenge
Choose where checkout, support and monthly reporting should read a status when the copies have different update delays.

## Recap
Source, copy, age, consumer need.

## Keep out of this lesson
CDC products, consistency models in depth, distributed consensus, replication protocols.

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
