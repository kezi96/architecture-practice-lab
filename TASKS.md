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
| 1 | Activity structure and metadata | built | Files present; `artefact` defined and enforced by `aplbuild.py`. Version now 1.1.0; `modelNotes` states the frame is derived and the judgement unscored |
| 2 | Initial commitment gate | built | **Changed twice.** The choice was previously discarded after its feedback, and the feedback promised a comparison that never happened; it is now kept in `committed` and quoted back at the top of the debrief with a question attached — not scored, not branched on, never in the artefact. **Repair 1:** the "Skip — I am demonstrating this" button opened the workspace, and therefore the evidence, without any judgement being recorded (APL-PED-01). Removed. The gate is now the only route in, and a demonstrator answers it like everybody else. Verified by pressing all 17 controls present before commitment and confirming the workspace, the answers, the sorter and the debrief all stay shut |
| 3 | Discovery question and evidence model | built | 13 questions; `check-scenario.py` confirms all reachable, all evidence used |
| 4 | Branching and prerequisite logic | built | `requires` on questions, resolved against known facts |
| 5 | Learner classification interaction | built | `sorter`, `sorter-items`. **Changed:** the response is now announced, having been rendered after the select and therefore silent. **Repair 1:** the sorter was an answer key — one `answer` per item, `right`/`wrong` copy, affirm/caution tones — which is a marked knowledge test (APL-PED-03). Rebuilt: no answer, no comparison, no verdict tone. A choice now returns what that classification commits you to and the question it obliges you to ask, plus an observation about the statement that is identical whichever category was chosen. Five categories × five statements, all distinct, none marked |
| 6 | Changing problem frame | built | Derived from `known` on every render. Verified by running two different discovery paths and diffing the frames |
| 7 | Why did this change? | built | **Changed.** Was one fixed sentence per row state. Now also names the question that produced the current wording and quotes what the row said before it, both derived from the learner's path. The context row gained one, and says that it changed nothing about the problem |
| 8 | Need a hand? | built | **Changed.** Three of the six steps named the question to ask ("ask where it came from"). Rewritten to describe where the learner has got to and what is missing from it. Fallback steps in `activity.html` updated to match |
| 9 | Key terms | built | **Changed.** "Solution-shaped requirement" defined the reveal — with the Kubernetes example — before the learner had asked anything, and the phrase appeared nowhere in the activity. Replaced with `p95`, which the activity uses four times and defined nowhere |
| 10 | Own-work transition | built | `own-*` hooks; fields and generated next-questions mirror the frame |
| 11 | Markdown artefact export | built | Verified: learner input only, all eight sections, no fictional content, footer disclaims a discovery pack |
| 12 | Reset and state separation | built | **Changed.** Reset left the debrief on screen, so a second run showed the interpretation before the new commitment. The debrief and the recall now follow the case; own-work notes still do not |
| 13 | Teaching notes | built | Updated for the recall, the derived disclosure, the glossary, reset behaviour and where the debrief prose now lives |
| 13a | Opening copy and debrief placement | built | **Repair 2.** The hero said "Both are reasonable. Neither is the problem" and the panel promised the problem would "stop being the problem you were given" — the conclusion, delivered before the learner had acted (APL-COP-01), and before the commitment (APL-PED-01). Rewritten to situation and task only; 154 visible words before the gate, none of them a finding. The same sentences were also the page's `meta description` via `metadata.summary`, which is rewritten too. Separately, the full interpretive debrief sat in the markup behind `hidden`; its prose moved to `COPY.debrief` and is now written into the document only when the four checks are met and removed on reset, so no rendered element carries it beforehand |
| 14 | Generated standalone | built | Regenerated; carries the new markup and no learner state |
| 15 | Automated checks | built | All eight pass, `--fix` then verify |
| 16 | Browser QA | partial | No browser in this environment. Ran a headless DOM harness instead (118 assertions + 12 two-copy assertions + a no-bypass probe + a pre-commitment leakage probe that reads the whole DOM, hidden included, at five stages): commitment before reveal, gating, frame derivation, the disclosure, reset twice, own-work separation, artefact contents, id namespacing across two copies. Not verifiable here: visual layout at 320px and 400% zoom, forced colours, reduced motion, real `file://` load, real screen reader |

## Working rules

- Regenerate with `python3 scripts/check-all.py --fix`, then verify with
  `python3 scripts/check-all.py`. The independent gate runs the verify form
  again; claiming it passed is not the same as it passing.
- Do not modify `CRITERIA.md`.
- Do not commit, do not push. The loop makes one commit at the end.
- Do not touch `../open-psychology-interactives`.
- If genuinely blocked, mark the unit `blocked`, say why, and stop.
