# Tasks — Prototype 1, Discovery Interrogator

Builder working memory. Status here has **no authority over review**: the
reviewer never sees this file, and a ticked box proves nothing. Only the
implementation, the generated output and the deterministic checks are
evidence.

## Starting point

This is **not a greenfield build**. The activity already exists at
`domains/discovery/activities/what-are-we-actually-solving/`, `status:
published`, version 1.0.0, and all eight deterministic checks pass. It has a
commitment gate, thirteen discovery questions with `requires` prerequisites, an
evidence sorter, a derived problem frame, an own-work section that survives a
case reset, and a Markdown artefact export.

The job is to bring that implementation up to the standard in `CRITERIA.md` —
not to rebuild it. Preserve what already works. A large diff in a file no
criterion complains about is a regression risk, not thoroughness.

Status: `built` implemented, not yet independently reviewed · `doing` ·
`todo` · `blocked`

| # | Unit | Status | Notes |
| --- | --- | --- | --- |
| 1 | Activity structure and metadata | built | Files present; `artefact` defined and enforced by `aplbuild.py` |
| 2 | Initial commitment gate | built | `gate-form`, `gate-feedback`, `gate-skip` |
| 3 | Discovery question and evidence model | built | 13 questions; `check-scenario.py` confirms all reachable, all evidence used |
| 4 | Branching and prerequisite logic | built | `requires` on questions, resolved against known facts |
| 5 | Learner classification interaction | built | `sorter`, `sorter-items` |
| 6 | Changing problem frame | built | `frame`, `frame-rows`; confirm it is derived, not sequenced |
| 7 | Why did this change? | built | Present in `activity.js` and `copy.js`; confirm it reports a real transition |
| 8 | Need a hand? | built | Confirm it directs attention without classifying or concluding |
| 9 | Key terms | built | Confirm every term is one the activity actually uses |
| 10 | Own-work transition | built | `own-*` hooks; confirm it reuses the method rather than a generic form |
| 11 | Markdown artefact export | built | Confirm learner input only, and no overclaiming |
| 12 | Reset and state separation | built | Own-work text survives a case reset; confirm reset is deterministic twice |
| 13 | Teaching notes | built | `teaching-notes.md` present |
| 14 | Generated standalone | built | Regenerate after any change: `python3 scripts/check-all.py --fix` |
| 15 | Automated checks | built | All eight currently pass; they must still pass at the end |
| 16 | Browser QA | todo | Keyboard only, 320px, 400% zoom, reduced motion, `file://`, two copies on one page, no console errors |

## Working rules

- Regenerate with `python3 scripts/check-all.py --fix`, then verify with
  `python3 scripts/check-all.py`. The independent gate runs the verify form
  again; claiming it passed is not the same as it passing.
- Do not modify `CRITERIA.md`.
- Do not commit, do not push. The loop makes one commit at the end.
- Do not touch `../open-psychology-interactives`.
- If genuinely blocked, mark the unit `blocked`, say why, and stop.
