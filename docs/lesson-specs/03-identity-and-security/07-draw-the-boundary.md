# 07. Draw the boundary

**Domain:** Identity and Security  
**Level:** Intermediate  
**Target time:** 10–14 min  
**Build mode:** Production

## Core purpose
Teach trust boundaries as a way of asking where trust changes, not as decorative boxes around systems.

## Learner leaves able to
- Identify a trust boundary in a small architecture.
- Distinguish network location from identity trust.
- See a request or data item cross a boundary.
- Name the security questions raised by a crossing.

## Key terms
**trust boundary**, **public endpoint**, **private network**, **least privilege**, **security control**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A boundary canvas. The learner draws or adjusts a boundary around a small estate, then routes user, service and admin flows across it. Crossings light up and the right panel explains the consequence.

## Suggested learner flow
1. Orient with a public web app, API and database.
2. Worked example: public user crosses into the web/API boundary.
3. Explain that crossing changes the trust questions; it does not make everything inside automatically trustworthy.
4. Learner adjusts the boundary around internal services.
5. Route an admin flow and show a different crossing.
6. Move one service outside and show how exposure changes.
7. Short control-question challenge.
8. Recap.

## Technical guardrails
- Do not imply inside = trusted or outside = untrusted.
- Keep identity permission separate from network reachability.
- Do not turn this into firewall configuration.
- Use a spatial boundary interaction, not another message-flow lesson.

## Independent challenge
Given a partner API and admin console, identify two boundary crossings and the control question each creates.

## Recap
Who/what crosses? What evidence protects the crossing? What happens if it is abused?

## Keep out of this lesson
Firewall syntax, VPN configuration, zero-trust products, threat-framework memorisation, network microsegmentation.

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
