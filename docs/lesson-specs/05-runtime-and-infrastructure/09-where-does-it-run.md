# 09. Where does it run?

**Domain:** Runtime and Infrastructure  
**Level:** Intermediate  
**Target time:** 12–15 min  
**Build mode:** Production

## Core purpose
Move from reading deployment views to making first-pass placement decisions from runtime needs.

## Learner leaves able to
- Distinguish browser/client execution from server-side execution.
- Recognise work that must continue when the browser is closed.
- Compare self-managed runtime with managed service responsibility at a high level.
- Explain a placement using runtime needs rather than technology fashion.

## Key terms
**client-side**, **server-side**, **runtime**, **managed service**, **stateful**, **stateless**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A placement board with runtime zones. Learners place UI validation, an order API, a background worker and a data store, then run the scenario to expose consequences of incorrect placement.

## Suggested learner flow
1. Worked browser UI placement.
2. Place the order API and expose why browser placement cannot own central processing or secrets.
3. Place a background worker; close the browser and see whether work continues.
4. Place persistent data.
5. Compare self-managed database runtime with a managed database service at responsibility level.
6. Independent three-component placement challenge.
7. Recap.

## Technical guardrails
- Do not imply container or VM is always the right server runtime.
- Do not teach managed service as no operations.
- Base placement on requirements, not vendor preference.
- Build on Activity 6 deployment vocabulary.

## Independent challenge
Place an admin UI, pricing API and nightly reconciliation worker and explain one consequence of each placement.

## Recap
Run work where its lifetime, security, persistence and operating needs can be met.

## Keep out of this lesson
Kubernetes, autoscaling, region strategy, serverless pricing, operating-system tuning.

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
