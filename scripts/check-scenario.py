#!/usr/bin/env python3
"""Check the integrity of a branching scenario in an activity's copy.js.

    python scripts/check-scenario.py
    python scripts/check-scenario.py --map

An activity that gates questions behind facts has one silent failure mode: a
mistyped id. `requires: ["f-symtom"]` does not error, it just produces a
question that never becomes available; `when: "f-priceing"` produces a frame
row that never appears. Nothing throws, the page looks fine, and the evidence
is simply unreachable — which is exactly the sort of defect that survives
until somebody works all the way through in a session.

So the graph is checked:

  * every id in a `requires` is produced by some question's `reveals`;
  * every `when` — frame rows, upgrades, solution stages, classification
    items, checks — is likewise produced by something;
  * no two questions reveal the same fact;
  * every fact a question reveals is used by something, or is deliberately
    marked as context;
  * every question is reachable from the set that starts available, so there
    is no cycle and no dead end.

This reads copy.js with regular expressions rather than executing it. That is
crude and it is enough: the ids are literals, and a checker that had to run
the file would need a JavaScript engine this project does not have and does
not want.
"""

import argparse
import re
import sys

import aplbuild as apl

REVEALS_RE = re.compile(r'\breveals\s*:\s*"([^"]+)"')
REQUIRES_RE = re.compile(r'\brequires\s*:\s*\[([^\]]*)\]')
WHEN_RE = re.compile(r'\bwhen\s*:\s*"([^"]+)"')
ALSO_RE = re.compile(r'\balso\s*:\s*"([^"]+)"')
QUESTION_ID_RE = re.compile(r'\bid\s*:\s*"(q-[^"]+)"')
STRING_IN_LIST_RE = re.compile(r'"([^"]+)"')

#: Facts allowed to be revealed and never referenced by a frame row, a check
#: or a classification item. These are the deliberately lower-value questions:
#: they exist so that not every question changes something, which is part of
#: what the activity teaches.
CONTEXT_SUFFIXES = ("-users", "-hosting")


def scenario_files():
    for activity in apl.activities():
        path = activity.dir / "copy.js"
        if path.exists():
            yield activity, path


def parse(text):
    """Pull the graph out of a copy.js. Order is preserved for reporting."""
    reveals = REVEALS_RE.findall(text)
    requires = []
    for block in REQUIRES_RE.findall(text):
        requires.extend(STRING_IN_LIST_RE.findall(block))
    whens = WHEN_RE.findall(text) + ALSO_RE.findall(text)
    return {
        "questions": QUESTION_ID_RE.findall(text),
        "reveals": reveals,
        "requires": requires,
        "whens": whens,
    }


def question_blocks(text):
    """(question id, its requires list) for reachability.

    Questions are separated in the source by their `id: "q-…"` markers, so a
    block runs from one marker to the next.
    """
    marks = [(m.start(), m.group(1)) for m in QUESTION_ID_RE.finditer(text)]
    blocks = []
    for index, (start, qid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]
        needs = []
        for block in REQUIRES_RE.findall(chunk):
            needs.extend(STRING_IN_LIST_RE.findall(block))
        gives = REVEALS_RE.findall(chunk)
        blocks.append((qid, needs, gives[0] if gives else None))
    return blocks


def check(activity, path, problems, maps):
    text = path.read_text(encoding="utf-8")
    graph = parse(text)
    where = apl.rel(path)

    if not graph["questions"]:
        return                      # not a branching scenario; nothing to check

    produced = set(graph["reveals"])

    duplicates = {f for f in graph["reveals"] if graph["reveals"].count(f) > 1}
    for fact in sorted(duplicates):
        problems.append(f"{where}: {fact} is revealed by more than one question")

    for fact in sorted(set(graph["requires"])):
        if fact not in produced:
            problems.append(
                f"{where}: a question requires {fact}, which no question "
                f"reveals — that question can never become available")

    for fact in sorted(set(graph["whens"])):
        if fact not in produced:
            problems.append(
                f"{where}: something is keyed on {fact}, which no question "
                f"reveals — it can never appear")

    used = set(graph["requires"]) | set(graph["whens"])
    for fact in sorted(produced - used):
        if fact.endswith(CONTEXT_SUFFIXES):
            continue
        problems.append(
            f"{where}: {fact} is revealed but nothing uses it — either it "
            f"should drive something, or the question should not exist")

    # Reachability: start from the ungated questions and close over what they
    # produce. Anything left over is behind a cycle or an impossible gate.
    blocks = question_blocks(text)
    reachable, facts = set(), set()
    changed = True
    while changed:
        changed = False
        for qid, needs, gives in blocks:
            if qid in reachable:
                continue
            if all(need in facts for need in needs):
                reachable.add(qid)
                if gives:
                    facts.add(gives)
                changed = True
    for qid, _, _ in blocks:
        if qid not in reachable:
            problems.append(
                f"{where}: {qid} is unreachable — its prerequisites can never "
                f"all be satisfied")

    maps.append((activity.slug, blocks, sorted(produced)))


def main():
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--map", action="store_true",
                        help="print the question graph")
    args = parser.parse_args()

    problems, maps = [], []
    for activity, path in scenario_files():
        check(activity, path, problems, maps)

    if args.map:
        for slug, blocks, facts in maps:
            print(f"{slug}: {len(blocks)} questions, {len(facts)} facts")
            for qid, needs, gives in blocks:
                gate = (" <- " + ", ".join(needs)) if needs else ""
                print(f"    {qid:16} -> {gives or '(nothing)'}{gate}")
            print()

    if problems:
        print(f"scenario: {len(problems)} problem(s):")
        for problem in problems:
            print(f"  {problem}")
        return 1

    total = sum(len(b) for _, b, _ in maps)
    print(f"scenario: {len(maps)} scenario(s), {total} questions, "
          f"all reachable and all evidence used.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
