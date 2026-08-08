An independent reviewer has evaluated the implementation against the criteria
and returned FAIL. This is repair cycle {{CYCLE}} of {{MAX_CYCLES}}.

Read:

- `loop/jobs/{{JOB}}/CRITERIA.md` — the fixed standard, unchanged since the run started
- `loop/jobs/{{JOB}}/REVIEW.md` — the failures, human readable
- `loop/jobs/{{JOB}}/REVIEW.json` — the same failures, machine readable
- the implementation named in each failure

Then:

- Fix the verified failures. Every one, or say why a fix is not possible.
- Preserve behaviour that already passes.
- Do not redesign unrelated work. A large diff in a file nobody complained
  about is a regression risk, not thoroughness.
- Do not modify the criteria file.
- Do not touch `../open-psychology-interactives`.
- Do not use `sudo`, install packages, create commits or push.
- Stop and say so if you are genuinely blocked.

Do not obtain PASS by weakening a requirement, by deleting the code a
criterion applies to, or by editing documentation to match the implementation
— unless the criterion is itself about documentation.

The reviewer is a fresh process with no memory of previous cycles and no
access to this conversation. Arguing with the finding does nothing; changing
the implementation is the only thing that does.

When you have finished, regenerate and verify:

    python3 scripts/check-all.py --fix
    python3 scripts/check-all.py

The second command must exit 0.
