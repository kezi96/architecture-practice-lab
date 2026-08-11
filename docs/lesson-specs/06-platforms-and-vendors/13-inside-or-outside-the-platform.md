# 13. Inside or outside the platform?

**Domain:** Platforms and Vendors  
**Level:** Advanced  
**Target time:** 12–16 min  
**Build mode:** Production

## Core purpose
Teach judgement between configuration, supported extension and external service.

## Learner leaves able to
- Distinguish configuration, supported extension and external custom service.
- Recognise upgrade/support consequences of deep customisation.
- Use platform boundaries as architectural constraints.
- Explain why can be built inside is not the same as should be built inside.

## Key terms
**configuration**, **extension**, **customisation**, **platform boundary**, **vendor support**

Define unfamiliar terms briefly at first useful contact. Keep the correct technical term after defining it.

## Interaction signature
A platform cutaway with three zones: Configure, Extend, Externalise. Requirement cards are placed into zones; an upgrade/change simulation exposes which choices create friction.

## Suggested learner flow
1. Worked native configuration example.
2. Place a supported extension.
3. Try to force specialised analytics inside the platform and expose the mismatch.
4. Move it outside behind an interface.
5. Change one requirement and compare two defensible choices.
6. Use category-first examples such as CRM/ITSM platforms.
7. Recap.

## Technical guardrails
- Do not turn this into Dynamics/Salesforce/ServiceNow training.
- Do not make external custom build automatically better.
- Use the rename test: product trivia should not be required.
- Keep vendor support and upgradeability as consequences, not slogans.

## Independent challenge
Decide where three requirements belong for a generic enterprise platform and defend one borderline choice.

## Recap
Configure what the platform already owns; extend through supported seams; externalise when the requirement belongs outside the platform boundary.

## Keep out of this lesson
Product admin menus, licensing minutiae, vendor certification content.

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
