# 17. The token that opened the wrong door

**Domain:** Identity and Security  
**Level:** Intermediate  
**Target time:** 12–15 min  
**Build mode:** Production

## Core purpose
Separate token validity from application permission by inspecting a few relevant claims.

## Learner leaves able to
- Read a small set of token claims without treating the token as a password.
- Distinguish token validation from authorisation.
- Recognise audience, scope and role at an architectural level.
- Diagnose a valid token that is still denied.

## Key terms
**claim**, **audience**, **scope**, **role**, **token validation**, **least privilege**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A token scanner. A token card passes validation gates such as audience and expiry before reaching an application permission gate. The learner changes one claim and sees where access stops.

## Suggested learner flow
1. Worked valid token → allowed read.
2. Expire the token: validation stops early.
3. Change audience: validation stops.
4. Restore validity but remove required scope: application denies action.
5. Give an over-broad scope and expose excessive access.
6. Tighten scope.
7. Independent diagnosis.
8. Recap.

## Technical guardrails
- Token is not a password.
- A valid token does not automatically authorise every action.
- Do not imply every token contains roles/scopes in the same way.
- Keep protocol internals out.

## Independent challenge
Choose which token lets a reporting service read invoices but not approve payments, then diagnose one denial.

## Recap
Validate evidence first; authorise the requested action separately.

## Keep out of this lesson
JWT encoding/signatures in depth, OAuth grant types, OIDC flows, RBAC/ABAC design.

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
