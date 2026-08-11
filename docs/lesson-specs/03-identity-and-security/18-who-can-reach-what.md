# 18. Who can reach what?

**Domain:** Identity and Security  
**Level:** Intermediate  
**Target time:** 12–15 min  
**Build mode:** Production

## Core purpose
Teach network reachability as a separate architectural control from identity and permission.

## Learner leaves able to
- Read a simple source/destination/port rule.
- Distinguish public from private endpoint exposure.
- Explain why identity permission and network reachability are separate.
- Spot an overly broad reachability rule.

## Key terms
**source**, **destination**, **port**, **public endpoint**, **private endpoint**, **firewall rule**, **reachability**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A reachability map. Packets move from source zones toward destinations and stop at rules. Identity badges are shown separately, allowing a permitted identity to remain network-blocked.

## Suggested learner flow
1. Worked browser → public web endpoint.
2. Try browser → private database and show the network stop.
3. Allow app runtime → database on the required port.
4. Give a user application permission while leaving network reachability blocked.
5. Widen source to Any and show exposure increase.
6. Independent rule challenge.
7. Recap.

## Technical guardrails
- Do not teach CIDR arithmetic.
- Do not imply network access grants application permission.
- Do not imply private means secure by itself.
- Use concrete source/destination/port language.

## Independent challenge
Configure reachability so the public web app can reach the API, the API can reach the database, and the browser cannot reach the database directly.

## Recap
Identity answers who. Reachability answers whether the network path exists. Authorisation answers what the identity may do.

## Keep out of this lesson
Routing tables, NAT, CIDR maths, vendor security-group syntax, zero-trust products.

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
