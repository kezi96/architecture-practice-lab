#!/usr/bin/env python3
"""Regression tests for the teaching shape of Draw what you found.

    python scripts/test-draw-what-you-found.py

check-scenario.py already proves the evidence board is coherent: bin, estate,
system, connection and note ids are unique, every note supports a connection
the estate declares, no two notes support the same one, every connection joins
two declared systems, no two systems share a cell, every origin has a bin,
and every notation and every mis-filing has a sentence. The headless run
derives the classifications a second time and routes every connector at both
column counts against every system's box. These tests hold the INSTRUCTIONAL
and TECHNICAL decisions in place:

  * an assumption is not treated as a failure;
  * a prettier diagram is never rewarded, and there is no dragging;
  * a checked fact that belongs in the note is on the board;
  * a decision is drawn as decided, never as built;
  * an open question is annotated rather than omitted;
  * no modelling notation is taught, and none is named;
  * the claims list is a representation, not a fallback;
  * active tasks are marked, and nothing that only explains is;
  * nothing is scored, and the note carries only the learner's own work.
"""

import json
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ACTIVITY = (REPO / "domains" / "decisions" / "activities" /
            "draw-what-you-found")
HEADLESS = REPO / "scripts" / "test-draw-what-you-found-run.js"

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

# `estates: [` contains `states: [`, so the key has to carry its indentation.
STATE_REGION = bracketed("\n  states: [", copy_code)
STATES = [b for b in re.split(r"\n    \{\n", STATE_REGION) if "title:" in b]

BOARD_REGION = copy_code[:copy_code.index("\n  title:")]


print("\n=== State progression ===============================================")

TITLES = [re.search(r'\n      title:\s*"([^"]*)"', b).group(1)
          for b in STATES if re.search(r'\n      title:\s*"', b)]
check("seven states are defined", len(STATES) == 7, f"found {len(STATES)}")
check("every state has its own title",
      len(TITLES) == len(STATES) == len(set(TITLES)), f"{TITLES}")
for title in TITLES:
    check(f"the title names its own subject: {title!r}",
          not re.match(r"^(?:And|But|So|Now|Then|Also|Next|Again)\b", title)
          and len(title.split()) >= 3)

check("the activity declares its interaction as an evidence board",
      meta["scenario"]["type"] == "evidence-view")
check("it is an intermediate activity in the decisions domain",
      meta["difficulty"] == "Intermediate" and meta["domain"] == "decisions")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's twelve to fifteen minutes",
      12 <= meta["estimatedMinutes"] <= 15, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a filing",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      offer: [\"" in b))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("the worked example contrasts a checked note with a remembered one",
      STATES[1].count("\n            file:") == 2 and
      'bin: "bin-fact"' in STATES[1] and
      'bin: "bin-assumption"' in STATES[1])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[5] and "\n      worked:" not in STATES[5])
check("the first state offers nothing to file",
      re.search(r"\n      offer: \[\]", STATES[0]) is not None)
check("the fourth bin is absent until the step that introduces it",
      all('"bin-open"' not in b for b in STATES[:3]) and
      all('"bin-open"' in b for b in STATES[3:6]))


print("\n=== The board =======================================================")

BINS = re.findall(r'\bid:\s*"(bin-[^"]+)"', BOARD_REGION)
ESTATES = re.findall(r'\bid:\s*"(est-[^"]+)"', BOARD_REGION)
NODES = re.findall(r'\bid:\s*"(node-[^"]+)"', BOARD_REGION)
EDGES = re.findall(r'\bid:\s*"(edge-[^"]+)"', BOARD_REGION)
CARDS = re.findall(r'\bid:\s*"(card-[^"]+)"', BOARD_REGION)
ORIGINS = re.findall(r'\borigin:\s*"([^"]+)"', BOARD_REGION)
# The bins declare origins too, so a count of notes has to exclude them.
NOTE_REGION = BOARD_REGION.split("estates: [", 1)[1]

check("four bins, one for each place a claim can come from",
      len(BINS) == 4, f"{BINS}")
check("two estates, so the challenge is not the estate that was worked",
      len(ESTATES) == 2, f"{ESTATES}")
check("eight systems across the two", len(NODES) == 8, f"{len(NODES)}")
check("nine connections and eleven notes",
      len(EDGES) == 9 and len(CARDS) == 11,
      f"{len(EDGES)} connections, {len(CARDS)} notes")
check("every origin used is one of the four",
      set(ORIGINS) <= {"checked", "remembered", "chosen", "unknown"},
      f"{sorted(set(ORIGINS))}")

# THE GUARDRAILS THAT MATTER MOST, held in the data rather than in prose.
check("a checked note puts nothing on a view",
      copy_code.count("supports: null") >= 1)
check("something nobody could answer is on the board",
      NOTE_REGION.count('origin: "unknown"') == 1,
      f"{NOTE_REGION.count(chr(39))}")
check("something agreed and not built is too",
      NOTE_REGION.count('origin: "chosen"') == 2)
check("the activity opts in to the constraint, the open question and the "
      "second estate",
      all(k in copy_code for k in ("requireConstraintCard: true",
                                   "requireOpenCard: true",
                                   "requireSecondEstate: true")))

# The classification is computed.
check("no note declares what kind of claim it is",
      not re.search(r"\n\s+(?:kind|status|correct|answer)\s*:", BOARD_REGION))
check("what a note is comes from where the claim came from",
      "var FROM_ORIGIN = {" in activity_code and
      "return FROM_ORIGIN[CARD[cardId].origin];" in activity_code)
check("and a bin claims the same four, from its own declared origin",
      "return FROM_ORIGIN[BIN[binId].origin];" in activity_code)
check("a filing holds when the two agree, and nothing else decides it",
      "return Boolean(binId) && binClass(binId) === cardClass(cardId);"
      in activity_code)
check("why a filing does not hold is looked up by the pair",
      "return COPY.mismatch[CARD[cardId].origin][binClass(binId)];"
      in activity_code)
check("the view is drawn from where the learner filed each note",
      "status: binClass(filed[c.id])," in activity_code)
check("and a note supporting nothing puts nothing on it",
      "return filedHere().filter(function (c) { return c.supports; })"
      in activity_code)


print("\n=== The guardrails ===================================================")

check("an assumption is not presented as a failure",
      "the dashed line is not a criticism" in lower)
check("and drawing one is distinguished from drawing it as a fact",
      "the failure this avoids is not drawing an" in lower)
check("a constraint is named as a fact that is not a connection",
      "a constraint is a fact that is not a connection" in lower)
check("not everything true belongs on the drawing",
      "not everything true belongs on the drawing" in lower)
check("a gap is distinguished from an absence of connection",
      "looks the same as a connection that does not exist" in lower)
check("a decision is a claim about the future",
      "a decision is a claim about the future" in lower)
check("and the connection it replaces is not removed",
      "would describe a system nobody is running" in lower)
check("the recap says what a view is",
      "a diagram is a set of claims" in
      " ".join(TITLES).lower() + " " + lower)
check("the limits say a checked fact decays",
      "is not a source anybody will re-open in a year" in lower)
check("and that four line styles are not a standard",
      "are not a modelling standard" in lower)
# The rename test: no modelling notation or tool in the learner copy.
for word in ["archimate", "c4 model", "uml", "bpmn", "togaf", "sparx",
             "visio", "lucidchart", "miro", "context diagram",
             "container diagram"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
check("nothing rewards a prettier drawing",
      not re.search(r"\b(?:tidy|neat|prettier|good.looking) (?:diagram|view)\b",
                    lower))
check("there is no dragging anywhere in the activity",
      "drag" not in activity_code.lower() and
      "dragstart" not in html.lower() and
      "draggable" not in html.lower())


print("\n=== The vocabulary ===================================================")

TERMS = ["architectureView", "fact", "assumption", "decision", "constraint"]
GLOSSARY = copy_code.split("glossary: {", 1)[1] if "glossary: {" in copy_code else ""
for term in TERMS:
    check(f"{term!r} has a definition", f"\n    {term}: {{" in GLOSSARY)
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

BIN_NAMES = re.findall(r'\bname:\s*"([^"]+)",\n\s*what:', BOARD_REGION)[:4]
CHALLENGE = STATES[5]
CHALLENGE_TASKS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', CHALLENGE)
check("no task on the challenge names a bin for the learner",
      not any(name and re.search(rf"\b{re.escape(name)}\b", t)
              for t in CHALLENGE_TASKS for name in BIN_NAMES),
      f"{CHALLENGE_TASKS}")
check("and its body does not name one either",
      not any(re.search(rf"\b{re.escape(name)}\b",
                        " ".join(literals(CHALLENGE.split("tasks:")[0])))
              for name in BIN_NAMES))
check("the order of the retrieval options is authored, not shuffled",
      not re.search(r"shuffle|Math\.random", activity_code) and
      "COPY.retrieval.items.forEach" in activity_code)
FITS = [len(re.findall(r"fits:\s*true", b))
        for b in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]]
check("each retrieval item has exactly one option that fits",
      FITS and all(n == 1 for n in FITS), f"{FITS}")
check("four retrieval items", len(FITS) == 4, f"{len(FITS)}")
POSITIONS = []
for chunk in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]:
    options = re.findall(r"fits:\s*(true|false)", chunk)
    POSITIONS.append(options.index("true") + 1)
check("the answer is not always in the same place",
      len(set(POSITIONS)) >= 2, f"{POSITIONS}")


print("\n=== Asking looks different from explaining ===========================")

ASKING = re.findall(r'class="([^"]*\btask-block\b[^"]*)"', html)
check("one reusable treatment marks the blocks that ask",
      len([c for c in ASKING if "task-block__label" not in c]) == 4, f"{ASKING}")
check("and it is the four places the learner acts",
      all(f'{n} task-block"' in html
          for n in ("tray", "tasks", "retrieval", "own-work")))
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "view", "claims", "claim", "bin", "card", "question"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a connection says what it is drawn as in words",
      'fact: "Fact"' in copy_code and 'assumption: "Assumption"' in copy_code
      and 'decision: "Decided, not built"' in copy_code and
      'open: "Not known"' in copy_code)
check("and why it is drawn that way is a sentence, not a mark",
      "statusWhy: {" in copy_code and
      "COPY.statusWhy[drawn.status]" in activity_code)
check("the four notations are line styles, not four colours",
      re.search(r'\.edge\[data-status="assumption"\] \.edge__line\s*\{'
                r"[^}]*stroke-dasharray", css, re.S) is not None and
      re.search(r'\.edge\[data-status="decision"\] \.edge__line\s*\{'
                r"[^}]*stroke-dasharray", css, re.S) is not None and
      re.search(r'\.edge\[data-status="open"\] \.edge__line\s*\{'
                r"[^}]*stroke-dasharray", css, re.S) is not None)
check("every connector carries a number, and so does its row in the list",
      'class: "edge__number"' in activity_code and
      'span(self, "claim__number"' in activity_code)
check("a note filed where its source does not put it says so",
      'item.setAttribute("data-sound", soundlyFiled(cardId) ? "yes" : "no");'
      in activity_code and
      re.search(r'\.card\[data-sound="no"\]\s*\{[^}]*border-bottom:'
                r"\s*3px dashed", css, re.S) is not None)
check("a note that puts nothing on the view says that in words",
      'offTheView: "Filed, and nothing on the view"' in copy_code)
check("what is chosen is marked to assistive technology, not only drawn",
      activity_code.count('setAttribute("aria-pressed"') >= 1)
check("every selection mark is a word",
      'selected: "Selected"' in copy_code and 'shown: "Shown for you"'
      in copy_code)
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css)
check("everything actionable is a real button",
      'button.type = "button"' in activity_code)
check("nothing is ever disabled",
      ".disabled = true" not in activity_code and
      'setAttribute("disabled"' not in activity_code)
check("a bin with no job on the current state is absent instead",
      "bins.hidden = true;" in activity_code and
      "tray.hidden = true;" in activity_code)
check("reduced motion has a home, and the view is redrawn not animated",
      "prefers-reduced-motion: reduce" in css and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The drawing, and its text equivalent =============================")

check("the drawing is hidden from assistive technology",
      re.search(r'class="view__canvas"[^>]*aria-hidden="true"', html)
      is not None)
check("and the claims list beside it is not",
      "aria-hidden" not in
      html[html.index('class="claims"'):html.index('class="bins"')])
check("the claims list is never hidden by a width rule",
      re.search(r"\.claims[^{]*\{[^}]*display:\s*none", css, re.S) is None)
check("no part of the board is hidden at any width",
      re.search(r"\.(?:view|bin|card|claim|question)[^{]*\{[^}]*"
                r"display:\s*none", css, re.S) is None or
      re.search(r'\.view\[data-empty="yes"\] \.view__canvas\s*\{'
                r"[^}]*display:\s*none", css, re.S) is not None)
check("the view is re-laid out at narrow widths rather than withdrawn",
      "TWO_COLUMN_MIN_PX" in activity_code and
      "var channel = PAD + edgeCount * LANE + 6;" in activity_code)
check("and the box it sits in never scrolls sideways",
      re.search(r"\.view\s*\{[^}]*overflow:\s*hidden", css, re.S) is not None)
check("accessibilityNotes records that the view is not withdrawn",
      "is NOT withdrawn on a narrow screen" in meta["accessibilityNotes"])
check("and that there is no dragging, on purpose",
      "dragging boxes into a prettier arrangement"
      in meta["accessibilityNotes"])


print("\n=== The layout ========================================================")

check("nothing on the board is given a fixed pixel width",
      re.search(r"\.(?:bin|card|claim|view)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="draw-what-you-found"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the view",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["estate-diagram.js", "fourth bin for constraints",
                 "free placement", "full modelling notation"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and says why this is the activity that draws",
      "this is the activity that draws" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING, DERIVED FROM WHERE A CLAIM CAME FROM"
      in activity_raw and
      "THE GEOMETRY IS DELIBERATELY DULL" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own work",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only what this step handed the learner is recorded",
      "offered().forEach(function (id) {" in activity_code and
      "if (!soundlyFiled(id)) {" in activity_code)
check("and moving a note somewhere it does not belong withdraws its line",
      "delete claimed[id];" in activity_code)
check("the constraints kept off the views are recorded separately",
      "COPY.artefactConstraintHeading" in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says nothing here is measured or simulated",
      "nothing here is measured and nothing is simulated"
      in meta["modelNotes"].lower())
check("and records the deliberate simplifications",
      "do not arrive labelled with their provenance" in meta["modelNotes"] and
      "is treated as settled" in meta["modelNotes"] and
      "not a modelling standard" in meta["modelNotes"])
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval", activity_code))
for word in ["score", "you got", "well done", "congratulations", "out of 4"]:
    check(f"nothing says {word!r}", word not in lower)
check("accessibilityNotes covers colour, the keyboard and the narrow width",
      all(w in meta["accessibilityNotes"].lower()
          for w in ["colour", "keyboard", "320px"]))


print("\n=== Teaching notes ===================================================")

for heading in ["Intended level", "Objectives", "Duration", "Preparation",
                "How to run it from the front", "The prediction question",
                "Activity sequence", "Debrief questions",
                "Likely misconceptions", "Limitations", "Accessibility notes",
                "Optional extension",
                "Reference values a facilitator can verify"]:
    check(f"the teaching notes carry: {heading}", f"## {heading}" in notes)
check("they say nothing here is measured or simulated",
      "nothing here is measured or simulated" in notes.lower())
check("they name an-assumption-is-a-failure as one to watch for",
      "an assumption is a failure" in notes.lower())
check("and confidence-is-evidence too",
      "confidence is evidence" in notes.lower())
check("and everything-true-goes-on-the-diagram",
      "everything true goes on the diagram" in notes.lower())
check("and prettier-is-better",
      "prettier is better" in notes.lower())
check("the reference values a facilitator can verify are the origins",
      "Unattributed wiki drawing, 2022" in notes and
      "The signed contract, clause 8.3" in notes)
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
     "--visible", '[data-hook="question-text"]',
     "--visible", '[data-hook="bins"]',
     "--visible", '[data-hook="view-empty"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="tray"]',
     "--hidden", '[data-hook="found"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-file]",
     "--forbid", "[data-edge]",
     "--present", "[data-bin]", "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in opening.stdout:
    print("  SKIP  browser smoke test (no browser found)")
else:
    check("the opening state renders as intended in a real browser",
          opening.returncode == 0, opening.stdout.strip())
    for line in opening.stdout.strip().splitlines():
        print("      " + line.strip())

# The drawing is the point of this activity, so the narrow width is where it
# has to hold up rather than where something is allowed to disappear.
narrow = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--visible", '[data-hook="canvas"]',
     "--present", "[data-edge]", "--count", "2",
     "--present", "[data-claim]", "--count", "2"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the view holds up on a narrow screen and does not overflow",
          narrow.returncode == 0, narrow.stdout.strip())
    for line in narrow.stdout.strip().splitlines():
        print("      " + line.strip())

wide = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "1400", "--no-overflow", "--settle-ms", "900",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--visible", '[data-hook="canvas"]',
     "--visible", '[data-hook="principle"]',
     "--present", "[data-node]", "--count", "4",
     "--present", "[data-edge]", "--count", "2"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked view on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
