# 10. Wire them up

**Domain:** Integration and Interfaces  
**Level:** Intermediate  
**Target time:** 12–16 min  
**Build mode:** Production

## Core purpose
Combine known integration mechanisms into one small topology and show how each wire changes dependency and flow.

## Learner leaves able to
- Choose suitable integration styles for several system pairs.
- Read direction and responsibility on each connection.
- Separate request-response, event/message and batch flows on one view.
- Spot an unnecessary direct dependency.

## Key terms
**topology**, **interface**, **direct dependency**, **fan-out**, **coupling**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A wiring canvas. System cards expose connection points; the learner adds API, queue/event, webhook or file links. Running the estate animates all active flows and highlights redundant/direct coupling.

## Suggested learner flow
1. Worked API connection from web to Order Service.
2. Add asynchronous fulfilment handoff.
3. Add status notification flow.
4. Add scheduled finance export.
5. Introduce a tempting direct database connection and show the coupling consequence.
6. Learner rewires the estate.
7. Independent topology challenge.
8. Recap.

## Technical guardrails
- Do not re-teach Pick the pipe mechanism-by-mechanism.
- Topology is the lesson: several connections coexist.
- Do not make direct integration automatically wrong; show why it is problematic in this case.
- Keep unrelated data/runtime material out.

## Independent challenge
Wire a retail estate that needs live checkout, asynchronous fulfilment, customer notification and nightly finance reporting.

## Recap
Every wire should have a reason, a direction and a consequence.

## Keep out of this lesson
ESB products, service mesh, detailed gateway design, orchestration/choreography debate.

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
