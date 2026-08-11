#!/usr/bin/env python3
"""Regression tests for the teaching shape of It got slow, not broken.

    python scripts/test-it-got-slow-not-broken.py

check-scenario.py already proves the latency-waterfall graph is coherent:
segment and reading ids are unique, every call names a segment that exists,
no segment has two callers, exactly one segment is called by nothing, the
call tree terminates and reaches everything, every non-root call declares the
timeout its caller waits, every reading gives a time for every segment, and
every reading that names a first suspect also says why and answers every
other choice. The headless run walks the tree a second time, for every
reading and every delay the learner can add, and proves the parts sum to the
whole. These tests hold the INSTRUCTIONAL and TECHNICAL decisions in place:

  * slow and broken are distinguished, and neither is called the other;
  * the longest bar is never presented as the answer;
  * a step with no bar is never presented as a fast step;
  * the deferred subjects stay deferred, and no product is named;
  * every time on the page is derived, never authored against a state;
  * the drawing survives a narrow screen instead of being withdrawn;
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
ACTIVITY = REPO / "domains" / "reliability" / "activities" / "it-got-slow-not-broken"
HEADLESS = REPO / "scripts" / "test-it-got-slow-not-broken-run.js"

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

REQUEST_REGION = copy_code[:copy_code.index("\n  title:")]
ENTITY_ID_RE = re.compile(r'\bid:\s*"((?:seg|read)-[^"]+)"')


def entity_blocks(source):
    marks = [(m.start(), m.group(1)) for m in ENTITY_ID_RE.finditer(source)]
    out = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(source)
        out.append((ident, source[start:end]))
    return out


ENTITIES = entity_blocks(REQUEST_REGION)
SEGMENTS = dict((i, b) for i, b in ENTITIES if i.startswith("seg-"))
READINGS = dict((i, b) for i, b in ENTITIES if i.startswith("read-"))


def field(block, name):
    found = re.search(rf'\b{name}\s*:\s*"([^"]*)"', block)
    return found.group(1) if found else None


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

check("the activity declares its interaction as a latency waterfall",
      meta["scenario"]["type"] == "latency-waterfall")
check("it is an intermediate activity in the reliability domain",
      meta["difficulty"] == "Intermediate" and meta["domain"] == "reliability")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's twelve to fifteen minutes",
      12 <= meta["estimatedMinutes"] <= 15, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a choice",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the independent diagnosis has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[5] and "\n      worked:" not in STATES[5])
check("the first state draws a request with nothing added",
      re.search(r'reading:\s*"read-typical"', STATES[0]) is not None and
      re.search(r"added:\s*\{\}", STATES[0]) is not None)


print("\n=== The request =====================================================")

check("five segments and five recorded readings",
      len(SEGMENTS) == 5 and len(READINGS) == 5,
      f"{len(SEGMENTS)} segments, {len(READINGS)} readings")

for ident, block in sorted(SEGMENTS.items()):
    for name in ("name", "what", "work"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    check(f"{ident} declares what it calls",
          re.search(r"\bcalls\s*:\s*\[", block) is not None)
    # A lane label is drawn in both layouts, and an SVG cannot wrap one.
    check(f"{ident} has a name short enough to draw in one line",
          len(field(block, "name") or "") <= 18, f"{field(block, 'name')!r}")

for ident, block in sorted(READINGS.items()):
    check(f"{ident} declares its name", field(block, "name") is not None)
    check(f"{ident} gives a time for every segment",
          len(re.findall(r'"seg-[^"]+"\s*:\s*\d+',
                         re.search(r"self:\s*\{([^}]*)\}", block).group(1)))
          == len(SEGMENTS))

EXTERNAL = [i for i, b in SEGMENTS.items()
            if re.search(r'\brole:\s*"external"', b)]
check("exactly one segment is somebody else's to make faster",
      len(EXTERNAL) == 1, f"{EXTERNAL}")
check("and the copy says what that means for the learner",
      "cannot make it faster" in lower)

CALLERS = {}
for ident, block in SEGMENTS.items():
    for child in re.findall(r'"(seg-[^"]+)"',
                            re.search(r"calls\s*:\s*\[([^\]]*)\]",
                                      block).group(1)):
        CALLERS[child] = ident
NESTED = [i for i in SEGMENTS
          if i in CALLERS and re.search(r'calls\s*:\s*\[\s*"',
                                        SEGMENTS[i]) is not None]
check("one segment is both called and calls, so a bar can contain a bar",
      len(NESTED) == 1, f"{NESTED}")

TIMEOUTS = dict((i, int(m.group(1))) for i, b in SEGMENTS.items()
                for m in [re.search(r"\btimeout:\s*(\d+)", b)] if m)
check("every segment but the root declares the timeout its caller waits",
      sorted(TIMEOUTS) == sorted(CALLERS), f"{sorted(TIMEOUTS)}")
check("the timeouts are deliberately different from one another",
      len(set(TIMEOUTS.values())) == len(TIMEOUTS), f"{TIMEOUTS}")

SUSPECTS = [field(b, "suspect") for b in READINGS.values()
            if field(b, "suspect")]
check("three readings name a first suspect", len(SUSPECTS) == 3, f"{SUSPECTS}")
check("and no two of them are the same segment",
      len(set(SUSPECTS)) == 3, f"{SUSPECTS}")
check("no reading's first suspect is the root of the call tree",
      all(s in CALLERS for s in SUSPECTS), f"{SUSPECTS}")

# Every number is computed.
check("no reading declares a total or a share",
      not re.search(r"\n\s+(?:total|share|percent|elapsed):\s*\d",
                    REQUEST_REGION))
check("the response time is derived by walking the call tree",
      "function evaluate()" in activity_code and
      "var took = walk(childId, start + elapsed);" in activity_code)
check("a call abandoned at its timeout costs the caller exactly the timeout",
      "if (took > child.timeout)" in activity_code and
      "rows[childId].contribution = child.timeout;" in activity_code)
check("and everything after it is never reached",
      "function prune(id)" in activity_code and
      "rows[child].reached = false;" in activity_code)
check("a step's share is its contribution against the total",
      "function shareOf(id)" in activity_code and
      "COPY.board.percent(run.rows[id].contribution, run.total)"
      in activity_code)


print("\n=== The guardrails ===================================================")

check("slow is distinguished from broken in the learner copy",
      "it is slow, and it is not broken" in lower)
check("the timeout is named as what decides between them",
      "slow becomes broken at the caller's timeout" in lower)
check("and the reversal is stated: a bigger delay answered, a smaller failed",
      "the failing request was faster than this one" in lower)
check("a parent's bar is said to contain what it waits for",
      "contains every call it waits for" in lower)
check("a step with no bar is not called a fast step",
      "a step with no bar is not a step that is fast" in lower)
check("the recap refuses the longest-bar rule outright",
      "that the longest bar is the cause" in lower)
check("and says a waterfall does not say why a step is slow",
      "it does not say what the query, the code or the network was doing"
      in lower)
check("the slow reading is one recorded request, not a set of percentiles",
      "one recorded request" in lower)
for word in ["apdex", "flame graph", "opentelemetry", "datadog", "new relic",
             "dynatrace", "little's law", "queueing theory", "erlang",
             "circuit breaker", "exponential backoff"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
# Load is named once, and only as something left out.
LOAD = re.findall(r"[^.]*\b(?:queueing|contention|capacity)\b[^.]*", lower)
check("queueing and capacity are named only as a different subject",
      all(re.search(r"different subject|runs on its own|runs here",
                    mention) for mention in LOAD), f"{LOAD}")
check("no component is recommended for investigation in general",
      not re.search(r"\b(?:always look at|usually the cause|"
                    r"start with the database)\b", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["latency", "responseTime", "waterfall", "bottleneck", "timeout",
         "percentile"]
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

SEGMENT_NAMES = [field(b, "name") for b in SEGMENTS.values()]
CHALLENGE_TASKS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', STATES[5])
check("no task on the independent diagnosis names a segment",
      not any(name and name.lower() in t.lower()
              for t in CHALLENGE_TASKS for name in SEGMENT_NAMES),
      f"{CHALLENGE_TASKS}")
check("and its body does not name one either",
      not any(name.lower() in
              " ".join(literals(STATES[5].split("tasks:")[0])).lower()
              for name in SEGMENT_NAMES),
      f"{STATES[5][:200]}")
check("the largest contributor is withdrawn on the states that ask for it",
      re.search(r"showLargest:\s*false", STATES[4]) is not None and
      re.search(r"showLargest:\s*false", STATES[5]) is not None)
check("and shown on the states that teach how to read it",
      re.search(r"showLargest:\s*true", STATES[0]) is not None)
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
             "recap", "step", "outcome", "switcher"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a step row says its contribution and its share in words",
      "ownWork: function (ms, percent)" in copy_code and
      'span(self, "step__share"' in activity_code)
check("a wait that was cut short says which caller stopped waiting",
      "stateCut: function (caller, timeout)" in copy_code and
      'stateNotCalled: "Not called"' in copy_code)
check("and a bar that was cut short is dashed rather than tinted",
      re.search(r'\[data-state="cut"\][^{]*\{[^}]*stroke-dasharray', css,
                re.S) is not None)
check("a step that never ran is a dotted rule, not an absence",
      ".waterfall__absent" in css and
      re.search(r"\.waterfall__absent\s*\{[^}]*stroke-dasharray", css, re.S)
      is not None)
check("the outcome is a sentence, and the failed one is marked in the edge",
      'data-outcome' in activity_code and
      re.search(r'\.outcome__what\[data-outcome="failed"\]\s*\{[^}]*'
                r"border-left-style:\s*double", css, re.S) is not None)
check("a duration is always written out with its unit",
      "ms: function (value)" in copy_code and
      "COPY.board.ms(" in activity_code)
check("the chosen delay and the chosen request are marked to assistive tech",
      activity_code.count('setAttribute("aria-pressed"') >= 3)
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
check("a control with no job on the current state is absent instead",
      "bench.hidden = true;" in activity_code and
      "switcher.hidden = true;" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The drawing survives a narrow screen =============================")

check("both drawings are hidden from assistive technology",
      html.count('aria-hidden="true"') >= 2 and
      'data-hook="waterfall-wide" aria-hidden="true"' in html and
      'data-hook="waterfall-narrow" aria-hidden="true"' in html)
check("and neither carries a control at all",
      "wideSvg.addEventListener" not in activity_code and
      "narrowSvg.addEventListener" not in activity_code)
check("where the time went is a list that is never hidden",
      re.search(r'<ul class="steps__list" data-hook="steps"', html) is not None)
check("that list carries the controls, so nothing needs the drawing",
      'self.className = "step__self"' in activity_code)
check("and it carries what the drawing adds: the span and what happened",
      'span(self, "step__span"' in activity_code and
      'span(self, "step__state"' in activity_code)
# THE DECISION THIS ACTIVITY MADE DIFFERENTLY: the drawing is re-laid out for
# a narrow screen rather than withdrawn.
check("a second layout is drawn for narrow screens rather than nothing",
      "LAYOUTS.narrow" in activity_code and
      re.search(r"\.waterfall__narrow\s*\{\s*display:\s*block", css)
      is not None)
check("and the wide one is the one that is swapped in when there is room",
      re.search(r"min-width:\s*48rem\)\s*\{\s*\[data-activity="
                r'"it-got-slow-not-broken"\] \.waterfall__wide\s*\{[^}]*'
                r"display:\s*block", css, re.S) is not None)
check("no display: none is applied to the waterfall as a whole",
      re.search(r"\]\s*\.waterfall\s*\{[^}]*display:\s*none", css, re.S)
      is None)
check("the narrow layout puts each name above its own bar",
      "above: true" in activity_code and "above: false" in activity_code)


print("\n=== The layout ========================================================")

check("nothing on the board is given a fixed pixel width",
      re.search(r"\.(?:step|slow|outcome|steps__list)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("the drawings scale to the width they are given",
      re.search(r"\.waterfall svg\s*\{[^}]*width:\s*100%", css, re.S)
      is not None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="it-got-slow-not-broken"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the drawing",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["bar chart of components", "queue or load simulation",
                 "animated request", "multiple choice"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING, WALKED DOWN THE CALL TREE" in activity_raw and
      "THE DRAWING SURVIVES 320 PIXELS" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own work",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a complaint the learner named a suspect for is recorded",
      "var picked = diagnosed[reading.id];" in activity_code and
      "if (!picked) { return; }" in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says the times are declared rather than measured",
      "declared rather than observed" in meta["modelNotes"].lower() and
      "nothing here is measured" in meta["modelNotes"].lower())
check("and records the four deliberate simplifications",
      "own work is drawn before the calls it makes" in meta["modelNotes"] and
      "Every request runs alone" in meta["modelNotes"] and
      "no retries" in meta["modelNotes"] and
      "ONE recorded request" in meta["modelNotes"])
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval|setTimeout",
                    activity_code))
for word in ["score", "you got", "well done", "congratulations", "out of 4"]:
    check(f"nothing says {word!r}", word not in lower)
check("accessibilityNotes covers colour, the keyboard and the narrow width",
      all(w in meta["accessibilityNotes"].lower()
          for w in ["colour", "keyboard", "320px", "aria-hidden"]))
check("and records that the drawing is not withdrawn on a narrow screen",
      "not withdrawn on a narrow screen" in meta["accessibilityNotes"].lower())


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
check("they name the-longest-bar-is-the-problem as one to watch for",
      "the longest bar is the problem" in notes.lower())
check("and slower-is-worse too", "slower is worse" in notes.lower())
check("the reference values a facilitator can verify are numbers",
      "555 ms" in notes and "3,190 ms" in notes and "5,055 ms" in notes)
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
     "--visible", '[data-hook="steps"]',
     "--visible", '[data-hook="outcome"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="bench"]',
     "--hidden", '[data-hook="switcher"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-delay]",
     "--forbid", "[data-pick]",
     "--forbid", ".task-block:not([hidden])",
     "--present", "[data-step-row]", "--count", "5",
     "--present", "[data-lane]", "--count", "10"],
    capture_output=True, text=True)
if "SKIP" in opening.stdout:
    print("  SKIP  browser smoke test (no browser found)")
else:
    check("the opening state renders as intended in a real browser",
          opening.returncode == 0, opening.stdout.strip())
    for line in opening.stdout.strip().splitlines():
        print("      " + line.strip())

# The responsive decision this activity made differently is worth an engine:
# the narrow drawing has to be on screen at 320px and not push the page
# sideways.
narrow = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--visible", ".waterfall__narrow",
     "--present", "[data-step-row]", "--count", "5"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the narrow waterfall is drawn at 320px and does not overflow",
          narrow.returncode == 0, narrow.stdout.strip())
    for line in narrow.stdout.strip().splitlines():
        print("      " + line.strip())

wide = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "1400", "--no-overflow", "--settle-ms", "900",
     "--timeout", "240",
     "--visible", ".waterfall__wide",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--visible", '[data-hook="readout-body"]',
     "--visible", '[data-hook="principle"]',
     "--present", "[data-lane]", "--count", "10"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked slowdown on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
