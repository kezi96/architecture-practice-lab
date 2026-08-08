#!/usr/bin/env python3
"""Enforce the learner-copy convention and the id rules.

    python scripts/check-copy.py
    python scripts/check-copy.py --stats

WHY THIS EXISTS
---------------
The reference project had an excellent learner-copy standard and quietly
stopped following it in one specific place: strings built inside rendering
functions. Its own guide asks for a live result of roughly 20-50 words; one
of its best tools generated a single 180-word paragraph from six concatenated
string literals buried in a render function.

That is not carelessness. Prose written in HTML gets read as prose and
reviewed as prose. Prose assembled from string fragments three levels inside
a function gets read as code, and nobody edits it with a copy editor's eye.

So in this product, substantial learner-facing prose does not live in
rendering functions. It lives in a COPY object — in `copy.js` where an
activity has one, or in a clearly delimited block at the top of `activity.js`
— where it can be read top to bottom, revised, and reviewed against
LEARNER_COPY_STYLE.md without reading any logic.

Short strings stay where they are. A label, a unit, a two-word status is not
prose and moving it would make things worse.

WHAT IS CHECKED
    1. No string literal longer than --max-words outside the COPY block.
       Adjacent concatenated literals are measured as one, because that is
       how the prose actually reads.
    2. No id lookups in activity code. Ids are namespaced per instance at
       runtime by components/activity-shell.js so the same activity can
       appear twice on a page; document.getElementById('x') and '#x'
       selectors stop working at that moment.
    3. No id selectors in learner-help guide steps, for the same reason.
    4. Activities use the scoped helpers, not bare `document` queries.

WHAT IS NOT CHECKED
    Whether the copy is any good. That is LEARNER_COPY_STYLE.md and a human.
    --stats prints word counts per COPY entry so the density bands in that
    document can be applied by eye.
"""

import argparse
import json
import re
import sys

import aplbuild as apl

DEFAULT_MAX_WORDS = 12

#: Patterns that defeat per-instance id namespacing.
FORBIDDEN_LOOKUPS = [
    (re.compile(r"\bdocument\s*\.\s*getElementById\b"),
     "document.getElementById — ids are namespaced per instance; "
     "use shell.$('[data-hook=\"…\"]')"),
    (re.compile(r"\bdocument\s*\.\s*querySelector(?:All)?\s*\(\s*[\"'`]#"),
     "document.querySelector('#…') — ids are namespaced per instance; "
     "use shell.$('[data-hook=\"…\"]')"),
    (re.compile(r"\bdocument\s*\.\s*querySelector(?:All)?\s*\("),
     "a bare document query — use shell.$ / shell.$$ so two copies of this "
     "activity on one page stay independent"),
]


# ---------------------------------------------------------------------------
# A very small JavaScript string scanner
# ---------------------------------------------------------------------------

def scan_strings(source):
    """Yield (start, end, text, line) for every string literal.

    Comments and regular expressions are skipped well enough for this
    purpose. This is a lint, not a parser: a false negative costs a missed
    warning, and there is nothing here that can produce a false failure on
    ordinary code.
    """
    i, n, line = 0, len(source), 1
    while i < n:
        ch = source[i]
        if ch == "\n":
            line += 1
            i += 1
            continue
        if source.startswith("//", i):
            end = source.find("\n", i)
            i = n if end == -1 else end
            continue
        if source.startswith("/*", i):
            end = source.find("*/", i + 2)
            segment = source[i:n if end == -1 else end + 2]
            line += segment.count("\n")
            i = n if end == -1 else end + 2
            continue
        if ch in "\"'`":
            quote, j, buf = ch, i + 1, []
            while j < n:
                if source[j] == "\\":
                    buf.append(source[j:j + 2])
                    j += 2
                    continue
                if source[j] == quote:
                    j += 1
                    break
                buf.append(source[j])
                j += 1
            text = "".join(buf)
            yield i, j, text, line
            line += source[i:j].count("\n")
            i = j
            continue
        i += 1


JOIN_RE = re.compile(r"^\s*\+\s*$")


def merged_runs(source):
    """Group literals joined by `+` into one logical string."""
    pieces = list(scan_strings(source))
    runs, current = [], None
    for start, end, text, line in pieces:
        if current and JOIN_RE.match(source[current["end"]:start]):
            current["text"] += text
            current["end"] = end
        else:
            if current:
                runs.append(current)
            current = {"start": start, "end": end, "text": text, "line": line}
    if current:
        runs.append(current)
    return runs


def words(text):
    cleaned = re.sub(r"\\[nt]", " ", text)
    return len([w for w in re.split(r"\s+", cleaned.strip()) if w])


def copy_region(source):
    """(start, end) of the COPY object, or None.

    Recognises `var COPY = {`, `const COPY = {` and `APL_COPY[...] = {`.
    """
    match = re.search(r"(?:var|const|let)\s+COPY\s*=\s*\{|APL_COPY\s*\[[^\]]*\]\s*=\s*\{",
                      source)
    if not match:
        return None
    depth, i = 0, match.end() - 1
    n = len(source)
    while i < n:
        if source[i] == "{":
            depth += 1
        elif source[i] == "}":
            depth -= 1
            if depth == 0:
                return match.start(), i + 1
        elif source[i] in "\"'`":
            quote, i = source[i], i + 1
            while i < n and source[i] != quote:
                i += 2 if source[i] == "\\" else 1
        i += 1
    return match.start(), n


# ---------------------------------------------------------------------------
# Checks
# ---------------------------------------------------------------------------

def check_script(path, max_words, problems, stats):
    source = path.read_text(encoding="utf-8")
    where = apl.rel(path)
    region = copy_region(source)

    for run in merged_runs(source):
        inside = region and region[0] <= run["start"] < region[1]
        count = words(run["text"])
        if inside:
            stats.append((where, run["line"], count, run["text"]))
            continue
        if count > max_words:
            preview = re.sub(r"\s+", " ", run["text"])[:60]
            problems.append(
                f"{where}:{run['line']}: {count}-word string outside the COPY "
                f"block — \"{preview}…\"\n"
                f"      Move learner-facing prose into COPY (or copy.js). See "
                f"LEARNER_COPY_STYLE.md and the header of this script.")

    for pattern, message in FORBIDDEN_LOOKUPS:
        for match in pattern.finditer(source):
            line = source[:match.start()].count("\n") + 1
            problems.append(f"{where}:{line}: {message}")
            break   # one report per pattern per file is enough to act on

    check_runtime_ids(source, where, problems)


#: An id assigned from a string literal at runtime.
RUNTIME_ID_RE = re.compile(r"\.id\s*=\s*[\"'`]")


def check_runtime_ids(source, where, problems):
    """An id created at runtime must carry the instance namespace.

    The shell renames the ids present in the markup when it attaches, so two
    copies of an activity on one page do not collide. An element created
    afterwards was not there to be renamed — so `area.id = "own-request"`
    mints the same id in both copies, and the second copy's <label for> binds
    to the first copy's control.

    Found in the browser rather than by reasoning, on the first activity that
    generated form controls from data. It is now a build failure.
    """
    for match in RUNTIME_ID_RE.finditer(source):
        start = source.rfind("\n", 0, match.start()) + 1
        end = source.find("\n", match.end())
        statement = source[start:end if end != -1 else len(source)]
        if "namespace" in statement:
            continue
        line = source[:match.start()].count("\n") + 1
        problems.append(
            f"{where}:{line}: an id assigned at runtime without the instance "
            f"namespace — {statement.strip()[:60]}\n"
            f"      Use shell.namespace + \"-…\", or two copies of this "
            f"activity on one page will collide.")


GUIDE_RE = re.compile(
    r'<script[^>]*data-guide-steps[^>]*>(.*?)</script>', re.S | re.I)


def check_fragment(path, problems):
    text = path.read_text(encoding="utf-8")
    where = apl.rel(path)

    for block in GUIDE_RE.findall(text):
        try:
            steps = json.loads(block)
        except json.JSONDecodeError as error:
            problems.append(f"{where}: guide steps are not valid JSON: {error}")
            continue
        for index, step in enumerate(steps, start=1):
            target = step.get("target", "")
            if "#" in target:
                problems.append(
                    f"{where}: guide step {index} targets {target!r}. Ids are "
                    "namespaced per instance, so this will match nothing. Use "
                    "a data-* hook.")
            if "text" not in step:
                problems.append(f"{where}: guide step {index} has no text")

    if "data-artefact-export" in text and "data-activity" not in text:
        problems.append(
            f"{where}: has an artefact block but no [data-activity] root for "
            "the shell to attach to")


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--max-words", type=int, default=DEFAULT_MAX_WORDS,
                        help=f"longest string allowed outside COPY "
                             f"(default {DEFAULT_MAX_WORDS})")
    parser.add_argument("--stats", action="store_true",
                        help="print word counts for every COPY entry")
    args = parser.parse_args()

    problems, stats = [], []
    found = apl.activities()

    for activity in found:
        for name in ("activity.js", "copy.js"):
            path = activity.dir / name
            if path.exists():
                check_script(path, args.max_words, problems, stats)
        if activity.fragment.exists():
            check_fragment(activity.fragment, problems)

    if args.stats and stats:
        print("COPY entries by length (see LEARNER_COPY_STYLE.md §26):")
        for where, line, count, text in sorted(stats, key=lambda s: -s[2]):
            band = ("long — is this a debrief?" if count > 50
                    else "watch" if count > 40 else "")
            preview = re.sub(r"\s+", " ", text)[:48]
            print(f"  {count:4}w  {where}:{line}  {preview}  {band}")
        print()

    if problems:
        print(f"copy: {len(problems)} problem(s):")
        for problem in problems:
            print(f"  {problem}")
        return 1

    print(f"copy: {len(found)} activity/activities checked, conventions hold.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
