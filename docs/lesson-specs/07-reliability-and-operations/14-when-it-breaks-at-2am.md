# 14. When it breaks at 2am

**Domain:** Reliability and Operations  
**Level:** Advanced  
**Target time:** 12–16 min  
**Build mode:** Production

## Core purpose
Teach how metrics, traces and logs answer different questions during an incident.

## Learner leaves able to
- Distinguish logs, metrics and traces.
- Use a metric spike to locate when a problem began.
- Use a trace to identify the failing or slow hop.
- Use logs to inspect the local event at that hop.

## Key terms
**log**, **metric**, **trace**, **alert**, **correlation ID**, **runbook**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
An incident console with three evidence panes. The learner starts from an alert, narrows time with metrics, follows a failing trace span, then opens correlated logs.

## Suggested learner flow
1. Worked alert → metric → trace → log sequence.
2. Second case where logs alone are noisy.
3. Learner identifies the time window.
4. Learner selects the failing trace span.
5. Open matching logs with a correlation ID.
6. Choose the best next evidence source in a new incident.
7. Write a three-line incident handoff.
8. Recap.

## Technical guardrails
- Metrics show aggregated behaviour, traces show a request path, logs show local events.
- Do not imply every system has perfect correlation IDs.
- Keep observability vendor-neutral.
- Make this an investigation, not a dashboard quiz.

## Independent challenge
Given an alert and partial evidence, identify which service and time window deserve investigation and state the next evidence source.

## Recap
Metrics show pattern; traces show path; logs show local detail.

## Keep out of this lesson
OpenTelemetry internals, observability vendors, SRE error budgets, SIEM architecture.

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
