# 16. Read the API contract

**Domain:** Integration and Interfaces  
**Level:** Intermediate  
**Target time:** 10–14 min  
**Build mode:** Production

## Core purpose
Teach enough API contract reading to understand requests, responses and compatibility.

## Learner leaves able to
- Identify endpoint, method, required fields and response shape.
- Interpret 2xx, 4xx and 5xx response classes at a practical level.
- Recognise optional vs required fields.
- Spot a breaking contract change.

## Key terms
**API contract**, **endpoint**, **method**, **schema**, **required field**, **response**, **breaking change**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
An API contract inspector. Selecting a contract field highlights the matching sample request/response. Proposed changes can be toggled and existing consumer examples visibly pass or break.

## Suggested learner flow
1. Worked GET endpoint.
2. Inspect method and endpoint.
3. Inspect a required request field.
4. Match a response field to consumer use.
5. Add an optional response field and show the consumer survives.
6. Rename/remove a required field and show the consumer breaks.
7. Short status-code challenge.
8. Recap.

## Technical guardrails
- Do not teach raw OpenAPI syntax as the objective.
- Do not say all 4xx/5xx meanings are interchangeable.
- Breaking change depends on consumer expectations shown in the scenario.
- Keep payloads tiny and readable.

## Independent challenge
Inspect a small Order API contract and choose which proposed change can be made without breaking the shown consumer.

## Recap
Endpoint, request, response, compatibility.

## Keep out of this lesson
OpenAPI depth, REST maturity models, GraphQL, code generation, gateway policy.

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
