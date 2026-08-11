#!/usr/bin/env python3
"""Regression tests for the teaching shape of Same data, four places.

    python scripts/test-same-data-four-places.py

check-scenario.py already proves the data-freshness graph is coherent: place,
change and reader ids are unique, exactly one place sets the value, every
other place says what it reads from, no lineage is a cycle, no two changes
carry the same value, no change lands on a minute the clock can stop on, every
reader says how old a value it can afford, and the three opt-ins hold. The
headless run derives every value a second time, at every stop of the clock.
These tests hold the INSTRUCTIONAL and TECHNICAL decisions in place:

  * a copy is late rather than wrong, and the copy is never called a fault;
  * authoritative is not the same as "everyone should read it";
  * a reader is judged across the whole day, not at the current moment;
  * the deferred subjects stay deferred, and no product is named;
  * a value's age is computed, never authored against a moment;
  * active tasks are marked, and nothing that only explains is;
  * nothing is scored, and the note carries only the learner's own reading.
"""

import json
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ACTIVITY = REPO / "domains" / "data" / "activities" / "same-data-four-places"
HEADLESS = REPO / "scripts" / "test-same-data-four-places-run.js"

PASSES, FAILURES = 0, 0


def check(name, condition, detail=""):
    global PASSES, FAILURES
    if condition:
        PASSES += 1
        print(f"  PASS  {name}")
    else:
        FAILURES += 1
        print(f"  FAIL  {name}  {detail}")


def strip_comments(text):
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    return re.sub(r"^\s*//.*$", "", text, flags=re.M)


MARKER_RE = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")


def strip_markers(text):
    return MARKER_RE.sub(lambda m: m.group(2) or m.group(1), text)


def literals(source):
    merged = re.sub(r'"\s*\+\s*\n?\s*"', "", source)
    return [strip_markers(f) for f in re.findall(r'"((?:[^"\\]|\\.)*)"', merged)]


def learner_strings(source):
    return " ".join(p for p in literals(source) if len(p) >= 4)


def bracketed(key, source):
    start = source.index(key) + len(key)
    depth, i = 0, start - 1
    while i < len(source):
        if source[i] == "[":
            depth += 1
        elif source[i] == "]":
            depth -= 1
            if depth == 0:
                return source[start:i]
        i += 1
    return ""


copy_raw = (ACTIVITY / "copy.js").read_text(encoding="utf-8")
activity_raw = (ACTIVITY / "activity.js").read_text(encoding="utf-8")
copy_code = strip_comments(copy_raw)
activity_code = strip_comments(activity_raw)
html = (ACTIVITY / "activity.html").read_text(encoding="utf-8")
css = (ACTIVITY / "activity.css").read_text(encoding="utf-8")
notes = re.sub(r"\s+", " ",
               (ACTIVITY / "teaching-notes.md").read_text(encoding="utf-8"))
meta = json.loads((ACTIVITY / "metadata.json").read_text(encoding="utf-8"))

learner_text = learner_strings(copy_code)
lower = learner_text.lower()

STATE_REGION = bracketed("states: [", copy_code) if "states: [" in copy_code else ""
STATES = [b for b in re.split(r"\n    \{\n", STATE_REGION) if "title:" in b]

ESTATE_REGION = copy_code[:copy_code.index("\n  title:")]
ENTITY_ID_RE = re.compile(r'\bid:\s*"((?:place|chg|con)-[^"]+)"')


def entity_blocks(source):
    marks = [(m.start(), m.group(1)) for m in ENTITY_ID_RE.finditer(source)]
    out = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(source)
        out.append((ident, source[start:end]))
    return out


ENTITIES = entity_blocks(ESTATE_REGION)
PLACES = dict((i, b) for i, b in ENTITIES if i.startswith("place-"))
CHANGES = dict((i, b) for i, b in ENTITIES if i.startswith("chg-"))
READERS = dict((i, b) for i, b in ENTITIES if i.startswith("con-"))


def field(block, name):
    found = re.search(rf'\b{name}\s*:\s*"([^"]*)"', block)
    return found.group(1) if found else None


print("\n=== State progression ===============================================")

TITLES = [re.search(r'\n      title:\s*"([^"]*)"', b).group(1)
          for b in STATES if re.search(r'\n      title:\s*"', b)]
check("eight states are defined", len(STATES) == 8, f"found {len(STATES)}")
check("every state has its own title",
      len(TITLES) == len(STATES) == len(set(TITLES)), f"{TITLES}")
for title in TITLES:
    check(f"the title names its own subject: {title!r}",
          not re.match(r"^(?:And|But|So|Now|Then|Also|Next|Again)\b", title)
          and len(title.split()) >= 3)

check("the activity declares its interaction as a freshness graph",
      meta["scenario"]["type"] == "data-freshness")
check("it is an intermediate activity in the data domain",
      meta["difficulty"] == "Intermediate" and meta["domain"] == "data")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's ten to fourteen minutes",
      10 <= meta["estimatedMinutes"] <= 14, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a choice",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[6] and "\n      worked:" not in STATES[6])
check("the first state puts the clock where every place agrees",
      re.search(r"clock:\s*480", STATES[0]) is not None)


print("\n=== The estate ======================================================")

check("four places, three changes and five readers",
      len(PLACES) == 4 and len(CHANGES) == 3 and len(READERS) == 5,
      f"{len(PLACES)} places, {len(CHANGES)} changes, {len(READERS)} readers")

for ident, block in sorted(PLACES.items()):
    for name in ("name", "kind", "what", "how"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    check(f"{ident} declares how it takes a value",
          re.search(r"\brule\s*:\s*\{\s*kind\s*:", block) is not None)
    # A lane label is drawn, and an SVG cannot wrap one for us.
    check(f"{ident} has a name short enough to draw in one line",
          len(field(block, "name") or "") <= 20, f"{field(block, 'name')!r}")

for ident, block in sorted(CHANGES.items()):
    for name in ("value", "why"):
        check(f"{ident} declares its {name}", field(block, name) is not None)

for ident, block in sorted(READERS.items()):
    for name in ("name", "what", "why", "harm"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    check(f"{ident} says how old a value it can afford",
          re.search(r"\bmaxAge\s*:\s*\d+", block) is not None)

RULES = dict((i, re.search(r'\brule\s*:\s*\{\s*kind\s*:\s*"([^"]+)"', b).group(1))
             for i, b in PLACES.items())
check("the four places update by four different rules",
      len(set(RULES.values())) == 4, f"{RULES}")

# THE GUARDRAIL THAT MATTERS MOST: a copy of a copy carries both delays.
CHAINED = [i for i, b in PLACES.items()
           if field(b, "from") and RULES.get(field(b, "from")) != "source"]
check("one copy reads another copy rather than the source",
      len(CHAINED) == 1, f"{CHAINED}")
STABLE = [i for i, b in PLACES.items() if re.search(r"\bstable:\s*true", b)]
check("exactly one place holds still while it is read",
      len(STABLE) == 1 and RULES[STABLE[0]] == "snapshot", f"{STABLE}")
NEEDS_STABLE = [i for i, b in READERS.items()
                if re.search(r"\bneedsStable:\s*true", b)]
check("and at least one reader needs that, so freshest can be the wrong answer",
      len(NEEDS_STABLE) >= 1, f"{NEEDS_STABLE}")
for ident in NEEDS_STABLE:
    check(f"{ident} says what happens when the value moves under it",
          field(READERS[ident], "harmMoving") is not None)

# The verdict is computed.
check("no place declares how far behind it is",
      not re.search(r'\n        (?:behind|lag|age|verdict)\s*:', copy_code))
check("a value is derived by walking the lineage back to the source",
      "function valueAt(placeId, t)" in activity_code and
      "return valueAt(place.from, t - rule.delay);" in activity_code)
check("how far behind is derived from when the source moved on",
      "function behindBy(placeId, t)" in activity_code and
      "moved <= t ? t - moved : 0" in activity_code)
check("a reader is judged against the whole window, not this moment",
      "function worstBehind(placeId)" in activity_code and
      "for (var t = WINDOW.from; t <= WINDOW.to; t += 1)" in activity_code)
check("and pointing a reader somewhere else withdraws what was read",
      "delete readConsumers[consumerId];" in activity_code)


print("\n=== The guardrails ===================================================")

check("a copy is described as late rather than wrong",
      "a copy is late, not wrong" in lower or "late, not wrong" in lower)
check("authoritative is not presented as what everything should read",
      "it does not mean" in lower and "should read it" in lower)
check("the freshest place is shown to be the wrong one for a report",
      "the freshest place is the wrong one" in lower)
check("the recap says a fresh value can still be wrong",
      "still hold something somebody typed wrongly" in lower)
check("and that a stopped replica looks exactly like a fresh one",
      "silently stopped looks exactly like one that is fresh" in lower)
for word in ["kafka", "debezium", "change data capture", "cdc",
             "eventual consistency", "quorum", "raft", "paxos",
             "read replica lag in milliseconds", "snowflake", "databricks"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
# Consistency is named once, and only as something left out.
CONSISTENCY = re.findall(r"[^.]*\bconsist\w*\b[^.]*", lower)
check("consistency between writers is named only as a different subject",
      all(re.search(r"different subject|two writers|nothing here has",
                    mention) for mention in CONSISTENCY),
      f"{CONSISTENCY}")
check("no copy is recommended over another in general",
      not re.search(r"\b(?:should always read|best copy|"
                    r"recommended source)\b", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["copy", "replica", "freshness", "lag", "snapshot", "lineage"]
GLOSSARY = copy_code.split("glossary: {", 1)[1] if "glossary: {" in copy_code else ""
for term in TERMS:
    check(f"{term!r} has a definition",
          f'"{term}"' in GLOSSARY or f"\n    {term}: {{" in GLOSSARY)
DEFS = [re.sub(r'"\s*\+\s*\n?\s*"', "", d).strip().strip('"')
        for d in re.findall(r'definition:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
                            GLOSSARY)]
check("every term is defined", len(DEFS) == len(TERMS), f"{len(DEFS)}")
for text in DEFS:
    parts = [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]
    check(f"the definition is at most two sentences: {text[:34]!r}",
          len(parts) <= 2, f"{len(parts)} sentences")

KEY_TERM_LISTS = [re.findall(r'"([^"]+)"', m.group(1)) if m else []
                  for m in (re.search(r"keyTerms:\s*\[([^\]]*)\]", b)
                            for b in STATES)]
DEFINED_AT = {}
for at, keys in enumerate(KEY_TERM_LISTS):
    for key in keys:
        DEFINED_AT.setdefault(key, at)
check("every term is introduced on exactly one state",
      sorted(DEFINED_AT) == sorted(TERMS),
      f"{sorted(set(TERMS) - set(DEFINED_AT))}")
for at, block in enumerate(STATES):
    for key in MARKER_RE.findall(block):
        check(f"state {at + 1} does not use {key[0]!r} before it is defined",
              DEFINED_AT.get(key[0], 99) <= at)

TASK_TEXTS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', copy_code)
check("no task instruction hides anything behind a definition",
      all("[[" not in t for t in TASK_TEXTS))
check("and every task instruction is short",
      all(len(strip_markers(re.sub(r'"\s*\+\s*\n?\s*"', "", t))
              .strip().strip('"').split()) <= 11 for t in TASK_TEXTS),
      f"{[t for t in TASK_TEXTS if len(t.split()) > 11]}")


print("\n=== No answer leakage ================================================")

# A task may name a place only where the state is deliberately asking for that
# choice in order to show what it costs — those are declared `attachedTo` with
# the place in the data.
PLACE_NAMES = [field(b, "name") for b in PLACES.values()]
CHALLENGE_TASKS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', STATES[6])
check("no task on the challenge names a place for the learner",
      not any(name and name.lower() in t.lower()
              for t in CHALLENGE_TASKS for name in PLACE_NAMES),
      f"{CHALLENGE_TASKS}")
NAMING = [t for t in TASK_TEXTS
          if any(name and name.lower() in t.lower() for name in PLACE_NAMES)]
ATTACHED_TO = len(re.findall(r'kind:\s*"attachedTo"', copy_code))
check("and every task that does name one is asking for that choice",
      len(NAMING) <= ATTACHED_TO, f"{NAMING}")
check("the order of the retrieval options is authored, not shuffled",
      not re.search(r"shuffle|Math\.random", activity_code) and
      "COPY.retrieval.items.forEach" in activity_code)
FITS = [len(re.findall(r"fits:\s*true", b))
        for b in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]]
check("each retrieval item has exactly one option that fits",
      FITS and all(n == 1 for n in FITS), f"{FITS}")


print("\n=== Asking looks different from explaining ===========================")

ASKING = re.findall(r'class="([^"]*\btask-block\b[^"]*)"', html)
check("one reusable treatment marks the blocks that ask",
      len([c for c in ASKING if "task-block__label" not in c]) == 4, f"{ASKING}")
check("and it is the four places the learner acts",
      all(f'{n} task-block"' in html
          for n in ("bench", "tasks", "retrieval", "own-work")))
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "spot", "reader", "change"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a place row says how far behind it is in words",
      "behindBy: function (spell)" in copy_code and
      'inLine: "In line with the source"' in copy_code)
check("a duration is spelled out rather than drawn",
      "spell: function (minutes)" in copy_code and
      "COPY.board.spell(" in activity_code)
check("a reader row says whether the choice is defensible, in words",
      'soundWord: "Fresh enough, all day"' in copy_code and
      'lateWord: "Too far behind"' in copy_code and
      'movingWord: "Moves while it is read"' in copy_code)
check("the clock is a labelled control with the time in words beside it",
      'for="sd-clock"' in html and 'data-hook="clock-now"' in html and
      'setAttribute("aria-valuetext"' in activity_code)
check("and it can be stepped as well as dragged",
      'data-hook="clock-back"' in html and 'data-hook="clock-forward"' in html)
check("a change that has not happened yet says so",
      'notYet: "Has not happened yet."' in copy_code and
      re.search(r'\.change\[data-recorded="no"\]\s*\{[^}]*border-left-style:'
                r"\s*dashed", css, re.S) is not None)
check("the chosen place is marked to assistive technology, not only drawn",
      'setAttribute("aria-pressed"' in activity_code)
check("every selection mark is a word",
      'selected: "Selected"' in copy_code and 'shown: "Shown for you"'
      in copy_code)
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css)
check("everything actionable is a real button or a labelled input",
      'button.type = "button"' in activity_code)
check("nothing is ever disabled",
      ".disabled = true" not in activity_code and
      'setAttribute("disabled"' not in activity_code)
check("a control with no job on the current state is absent instead",
      "bench.hidden = true;" in activity_code and
      "changesBlock.hidden = listed.length === 0;" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The drawing is a second view, and says so ========================")

check("the timeline is hidden from assistive technology",
      'data-hook="timeline-svg" aria-hidden="true"' in html)
check("and carries no control at all",
      "timelineSvg.addEventListener" not in activity_code)
check("what each place holds is a list that is never hidden",
      re.search(r'<ul class="moment__list" data-hook="places"', html)
      is not None)
check("that list carries the controls, so nothing needs the drawing",
      'button.className = "spot__self"' in activity_code)
check("and it carries what the drawing adds: when it last took a value",
      "refreshedWords(place.id)" in activity_code and
      "nextWords(place.id)" in activity_code)
check("the timeline is not rendered at all on a narrow screen",
      re.search(r"\.timeline\s*\{[^}]*display:\s*none", css, re.S) is not None
      and re.search(r"min-width:\s*48rem\)\s*\{\s*\[data-activity="
                    r'"same-data-four-places"\] \.timeline\s*\{[^}]*'
                    r"display:\s*block", css, re.S) is not None)


print("\n=== The layout ========================================================")

check("nothing on the board is given a fixed pixel width",
      re.search(r"\.(?:spot|reader|change|moment__list)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("the drawing scales to the width it is given",
      re.search(r"\.timeline svg\s*\{[^}]*width:\s*100%", css, re.S)
      is not None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="same-data-four-places"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the timeline",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["comparison grid", "topology canvas",
                 "animation that plays the day", "step-by-step reveal"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING, EVALUATED THROUGH A CHAIN" in activity_raw and
      "NO ANIMATION" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own reading",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a reader the learner pointed and then read is recorded",
      'if (source === "learner" && attached[id]) { record(id); }'
      in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says the delays are declared rather than measured",
      "declared rather than" in meta["modelNotes"].lower() and
      "nothing here is measured" in meta["modelNotes"].lower())
check("and records the two deliberate simplifications",
      "Nothing ever fails" in meta["modelNotes"] and
      "nothing has two writers" in meta["modelNotes"])
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval|setTimeout",
                    activity_code))
for word in ["score", "you got", "well done", "congratulations", "out of 4"]:
    check(f"nothing says {word!r}", word not in lower)
check("accessibilityNotes covers colour, the keyboard and the narrow width",
      all(w in meta["accessibilityNotes"].lower()
          for w in ["colour", "keyboard", "320px", "aria-hidden"]))


print("\n=== Teaching notes ===================================================")

for heading in ["Intended level", "Objectives", "Duration", "Preparation",
                "How to run it from the front", "The prediction question",
                "Activity sequence", "Debrief questions",
                "Likely misconceptions", "Limitations", "Accessibility notes",
                "Optional extension",
                "Reference values a facilitator can verify"]:
    check(f"the teaching notes carry: {heading}", f"## {heading}" in notes)
check("they say nothing here is simulated",
      "nothing here is simulated" in notes.lower())
check("they name the-copy-is-wrong as one to watch for",
      "the copy is wrong" in notes.lower())
check("and fresher-is-always-better too",
      "fresher is always better" in notes.lower())
check("the reference values a facilitator can verify are numbers",
      "12 minutes" in notes and "10 hours 43 minutes" in notes)
check("no facilitator material is on the learner page",
      "from the front" not in lower and "debrief" not in lower)


print("\n=== The activity, run ================================================")

node = shutil.which("node") or shutil.which("nodejs")
if not node:
    print("  SKIP  headless run (node not found)")
else:
    finished = subprocess.run([node, str(HEADLESS)],
                              capture_output=True, text=True)
    tail = [l for l in finished.stdout.splitlines() if "passed," in l]
    check("the headless run passes", finished.returncode == 0,
          finished.stdout[-3000:] + finished.stderr[-400:])
    if tail:
        print(f"        {tail[-1].strip()}")


print("\n=== What only an engine can tell us ==================================")

SMOKE = REPO / "scripts" / "browser-smoke.py"
PAGE = ACTIVITY / "index.html"

opening = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--visible", '[data-hook="board"]',
     "--visible", '[data-hook="places"]',
     "--visible", '[data-hook="clock"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="bench"]',
     "--hidden", '[data-hook="readers-block"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-point]",
     "--forbid", "[data-record]",
     "--forbid", ".task-block:not([hidden])",
     "--present", "[data-place-row]", "--count", "4",
     "--present", "[data-lane]", "--count", "4"],
    capture_output=True, text=True)
if "SKIP" in opening.stdout:
    print("  SKIP  browser smoke test (no browser found)")
else:
    check("the opening state renders as intended in a real browser",
          opening.returncode == 0, opening.stdout.strip())
    for line in opening.stdout.strip().splitlines():
        print("      " + line.strip())

narrow = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240", "--present", "[data-place-row]", "--count", "4"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the day on a narrow screen does not push the page sideways",
          narrow.returncode == 0, narrow.stdout.strip())
    for line in narrow.stdout.strip().splitlines():
        print("      " + line.strip())

wide = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "1400", "--no-overflow", "--settle-ms", "900",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--visible", '[data-hook="readout-body"]',
     "--visible", '[data-hook="principle"]',
     "--visible", '[data-hook="changes-block"]',
     "--present", "[data-lane]", "--count", "4"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked change on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
