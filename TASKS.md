# Tasks — Prototype 1, Discovery Interrogator

Builder working memory. Status here has **no authority over review**: the
reviewer never sees this file, and a ticked box proves nothing. Only the
implementation, the generated output and the deterministic checks are
evidence.

Status: `todo` · `doing` · `done` · `blocked`

| # | Unit | Status | Notes |
| --- | --- | --- | --- |
| 1 | Activity structure and metadata | todo | `activity.html`, `activity.css`, `activity.js`, `metadata.json`. Artefact definition must be present or the build fails. |
| 2 | Initial commitment gate | todo | Learner records an early reading of the problem before the main evidence is reachable. |
| 3 | Discovery question and evidence model | todo | The question set, what each yields, and the data shape behind both. |
| 4 | Branching and prerequisite logic | todo | Questions and evidence that unlock only after an earlier discovery. |
| 5 | Learner classification interaction | todo | The learner sorts evidence themselves; the activity must not sort it for them. |
| 6 | Changing problem frame | todo | The frame derived from accumulated evidence, not from a step counter. |
| 7 | Why did this change? | todo | Explains the actual transition that occurred, from real state. |
| 8 | Need a hand? | todo | Directs attention; never classifies, selects or concludes. |
| 9 | Key terms | todo | Only vocabulary the activity actually uses. |
| 10 | Own-work transition | todo | Same method, learner's own request. Not a generic form. |
| 11 | Markdown artefact export | todo | The discovery and problem-framing note, from the learner's input only. |
| 12 | Reset and state separation | todo | Deterministic reset of the fictional case; own-work state cleared separately. |
| 13 | Teaching notes | todo | `teaching-notes.md`, including reference values a facilitator can verify. |
| 14 | Generated standalone | todo | `python3 scripts/check-all.py --fix`; two copies on one page stay independent. |
| 15 | Automated checks | todo | All eight checks green, including scenario graph and contrast. |
| 16 | Browser QA | todo | Keyboard only, 320px, 400% zoom, reduced motion, `file://`, no console errors. |

## Working rules

- Regenerate with `python3 scripts/check-all.py --fix`, then verify with
  `python3 scripts/check-all.py`. The independent gate runs the verify form
  again; claiming it passed is not the same as it passing.
- Do not modify `CRITERIA.md`.
- Do not commit, do not push. The loop makes one commit at the end.
- Do not touch `../open-psychology-interactives`.
- If genuinely blocked, mark the unit `blocked`, say why, and stop.
