# APL Production Rules

These briefs are deliberately shorter than the calibration jobs.

## Default rhythm
**Orient → worked example → learner acts → visible technical consequence → brief explanation → less-supported attempt → concise recap.**

## Interface rules
- Keep the technical representation dominant.
- Show only the elements needed for the current step.
- Put selected-item/readout information beside the representation on wide screens where practical.
- Make active learner tasks visually distinct from descriptive explanation.
- Worked examples must look explicitly worked or read-only.
- Dynamic concepts should become visibly dynamic when movement, waiting, propagation, accumulation, containment or failure matters.
- Visual, status and explanation should do different jobs instead of repeating each other.
- Keep technical vocabulary; define unfamiliar terms briefly at first useful contact.
- Prefer named systems and concrete verbs.
- Avoid rhetorical padding and abstract labels such as “starter”, “far side” or “requesting party” when the actual actor can be named.
- Feedback should explain the technical mismatch, not just say correct/incorrect.
- Retrieval checks should normally be 4–5 unscored items with varied deterministic answer positions.
- Export is secondary until completion.

## Accessibility
- Keyboard equivalent for spatial actions.
- Do not rely on colour alone.
- Text equivalent for aria-hidden diagrams/animation.
- Respect reduced motion.
- Narrow screens must preserve sequence and avoid blind horizontal panning.

## Production QA
For established patterns: focused deterministic tests → `python3 scripts/check-all.py` → real-browser human review. Use a fresh critic pass when useful. New interaction patterns get a quick human spot-check before reuse.
