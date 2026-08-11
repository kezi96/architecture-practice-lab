# 12. It got slow, not broken

**Domain:** Reliability and Operations  
**Level:** Intermediate  
**Target time:** 12–15 min  
**Build mode:** Production

## Core purpose
Teach latency diagnosis by making the time spent at each dependency visible.

## Learner leaves able to
- Distinguish latency from outright failure.
- Read a simple latency waterfall.
- Identify the largest contributor to end-to-end response time.
- See how one slow dependency propagates to the user.

## Key terms
**latency**, **response time**, **timeout**, **bottleneck**, **percentile**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A latency waterfall. A request moves through web, API, payment and database segments; bars show time. The learner injects delay into one dependency and sees total response time change.

## Suggested learner flow
1. Worked healthy request.
2. Slow the database and watch total time grow.
3. Compare slow response with timeout.
4. Move delay to an external payment provider.
5. Identify the largest contributor from the waterfall.
6. Optional concise p50/p95 contrast if useful.
7. Independent diagnosis.
8. Recap.

## Technical guardrails
- Do not say the longest bar is always the root cause in every real system.
- Keep numbers concrete and plausible.
- Do not turn the lesson into performance engineering.
- Use the waterfall as evidence, not decorative telemetry.

## Independent challenge
Three requests have different waterfalls. Choose which component deserves investigation first and explain why.

## Recap
End-to-end time is built from waits along the path.

## Keep out of this lesson
Queueing theory, capacity modelling, deep percentile statistics, APM vendor tooling.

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
