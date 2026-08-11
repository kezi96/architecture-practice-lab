#!/usr/bin/env python3
"""Regression tests for the teaching shape of Where does it run?.

    python scripts/test-where-does-it-run.py

check-scenario.py already proves the runtime-placement graph is coherent: zone
and component ids are unique, every zone names what it meets and both of its
responsibility columns, every component names what it needs with a reason, a
consequence and a severity for each, every need tag is met by some zone and
every offered tag is needed by something, every state fixes and offers only
things that exist, and the three opt-ins hold. The headless run derives the
day's findings a second time. These tests hold the INSTRUCTIONAL and TECHNICAL
decisions in place:

  * a browser check is never presented as a control;
  * a managed service is never "no operations" — both columns are filled;
  * no server-side runtime is presented as the correct one by default;
  * the deferred subjects stay deferred, and no product is named;
  * a placement's cost is computed, never authored;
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
ACTIVITY = REPO / "domains" / "runtime" / "activities" / "where-does-it-run"
HEADLESS = REPO / "scripts" / "test-where-does-it-run-run.js"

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

ENTITY_ID_RE = re.compile(r'\bid:\s*"((?:zone|cmp)-[^"]+)"')


def entity_blocks(source):
    marks = [(m.start(), m.group(1)) for m in ENTITY_ID_RE.finditer(source)]
    out = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(source)
        out.append((ident, source[start:end]))
    return out


# Bounded to the estate: the last component's slice would otherwise run to
# the end of the file and count every `why:` in the retrieval check as its own.
ESTATE_REGION = copy_code[:copy_code.index('\n  title:')]
ENTITIES = entity_blocks(ESTATE_REGION)
ZONES = dict((i, b) for i, b in ENTITIES if i.startswith("zone-"))
PIECES = dict((i, b) for i, b in ENTITIES if i.startswith("cmp-"))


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

check("the activity declares its interaction as a runtime placement",
      meta["scenario"]["type"] == "runtime-placement")
check("it is an intermediate activity in the runtime domain",
      meta["difficulty"] == "Intermediate" and meta["domain"] == "runtime")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's twelve to fifteen minutes",
      12 <= meta["estimatedMinutes"] <= 15, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a reading",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[6] and "\n      worked:" not in STATES[6])


print("\n=== The board ========================================================")

check("three zones and seven components are declared",
      len(ZONES) == 3 and len(PIECES) == 7,
      f"{len(ZONES)} zones, {len(PIECES)} components")
for ident, block in sorted(ZONES.items()):
    for name in ("name", "kind", "note"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    for name in ("youRun", "theyRun"):
        check(f"{ident} names who is responsible for what: {name}",
              re.search(rf"\b{name}\s*:\s*\[", block) is not None)
for ident, block in sorted(PIECES.items()):
    check(f"{ident} declares what it does", field(block, "what") is not None)
    tags = re.findall(r'\btag\s*:\s*"([^"]+)"', block)
    check(f"{ident} names at least one need", len(tags) >= 1)
    for name in ("why", "ifMissing", "severity"):
        check(f"{ident} gives every need a {name}",
              len(re.findall(rf"\b{name}\s*:", block)) == len(tags),
              f"{len(re.findall(rf'{name}:', block))} for {len(tags)} needs")

# THE GUARDRAIL THAT MATTERS MOST: managed is a split, not a subtraction.
MEETS = {}
for ident, block in ZONES.items():
    found = re.search(r"\bmeets\s*:\s*\[([^\]]*)\]", block)
    MEETS[ident] = sorted(re.findall(r'"([^"]+)"', found.group(1))) if found else []
SERVERS = [i for i, b in ZONES.items() if field(b, "kind") != "client"]
check("two server-side zones meet exactly the same needs",
      len(SERVERS) == 2 and MEETS[SERVERS[0]] == MEETS[SERVERS[1]],
      f"{ {i: MEETS[i] for i in SERVERS} }")
check("so the day cannot tell them apart, and the difference is elsewhere",
      all(len(re.findall(r'"[^"]{8,}"',
                         re.search(r"youRun\s*:\s*\[([^\]]*)\]", ZONES[i],
                                   re.S).group(1))) >= 1 for i in SERVERS))
MANAGED = [i for i, b in ZONES.items() if field(b, "kind") == "managed"]
check("the managed zone leaves real work with the learner's team",
      MANAGED and len(re.findall(
          r'"[^"]{10,}"',
          re.search(r"youRun\s*:\s*\[([^\]]*)\]", ZONES[MANAGED[0]],
                    re.S).group(1))) >= 3,
      "a managed service with an empty 'you' column is the claim this "
      "activity refuses")

# THE VERDICT IS COMPUTED.
check("no component declares what any placement would cost",
      not re.search(r'\n        (?:verdict|breaks|okIn|bestZone)\s*:',
                    copy_code))
check("the day is derived from needs against what a zone meets",
      "zone.meets.indexOf(need.tag) === -1" in activity_code)
check("and moving a component withdraws the last day",
      re.search(r"function place\((?:.|\n)*?ran = false", activity_code)
      is not None)


print("\n=== The guardrails ===================================================")

check("a browser check is named as a courtesy rather than a control",
      "not a control" in lower and "has to run again" in lower)
check("and the admin screen carries the same warning about hidden rows",
      "is not a permission check" in lower)
check("a managed service is never described as no operations",
      "no operations" not in lower and "nothing to run" not in lower)
check("the recap says neither server-side runtime is the default answer",
      "neither is the answer by default" in lower)
for word in ["kubernetes", "autoscal", "serverless", "docker",
             "vmware", "aws", "azure", "gcp", "google cloud", "lambda",
             "kernel", "sysctl", "operating-system tuning"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
# Regions are mentioned three times and every one of them excludes them:
# twice in a simplification note and once in a principle listing what the
# placement did NOT turn on.
REGION_MENTIONS = re.findall(r"[^.]*\bregions?\b[^.]*", lower)
check("regions are named only as something left out",
      REGION_MENTIONS and all(
          re.search(r"\bno regions\b|nothing here turned on", mention)
          for mention in REGION_MENTIONS),
      f"{REGION_MENTIONS}")
check("no vendor preference is expressed",
      not re.search(r"\b(?:should use|best choice|recommended runtime)\b",
                    lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["client-side", "server-side", "runtime", "managed service",
         "stateful", "stateless"]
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

check("a placement says nothing about its cost until the day is run",
      "COPY.readout.unrunLabel" in activity_code and
      "if (!ran) {" in activity_code)
check("and nothing is drawn about a component that is not placed",
      "if (!placed[component.id]) { return; }" in activity_code)
# A task may name a zone only where the state is deliberately asking for a
# placement in order to show what it costs — those are declared `placedIn`
# with the zone in the data, so the text is describing an instruction rather
# than giving away an answer.
NAMING = [t for t in TASK_TEXTS
          if re.search(r"browser|server runtime|managed service", t, re.I)]
PLACED_IN = len(re.findall(r'kind:\s*"placedIn"', copy_code))
check("a task names a zone only where the state asks for that placement",
      len(NAMING) <= PLACED_IN, f"{NAMING}")
check("and no task names the zone the learner has to work out",
      not any(re.search(r"browser|server|managed", t, re.I)
              for t in TASK_TEXTS
              if not re.search(r"reconciliation in the browser|"
                               r"store to the managed service", t, re.I)),
      f"{[t for t in TASK_TEXTS if re.search(r'browser|server|managed', t, re.I)]}")
check("the order of the retrieval options is authored, not shuffled",
      not re.search(r"sort\(|shuffle|Math\.random", activity_code))
FITS = [len(re.findall(r"fits:\s*true", b))
        for b in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]]
check("each retrieval item has exactly one option that fits",
      FITS and all(n == 1 for n in FITS), f"{FITS}")


print("\n=== Asking looks different from explaining ===========================")

ASKING = re.findall(r'class="([^"]*\btask-block\b[^"]*)"', html)
check("one reusable treatment marks the blocks that ask",
      len([c for c in ASKING if "task-block__label" not in c]) == 3, f"{ASKING}")
check("and it is the three places the learner acts",
      all(f'{n} task-block"' in html for n in ("tasks", "retrieval", "own-work")))
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "finding"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))
# The two server-side zones are drawn as equals.
check("only the client zone is drawn differently from the others",
      re.search(r'\.zone\[data-kind="client"\]\s*\{[^}]*border-style:\s*dashed',
                css, re.S) is not None and
      re.search(r'\.zone\[data-kind="managed"\]\s*\{', css) is None,
      "drawing one server-side zone more strongly would teach a preference")


print("\n=== Read without colour, and without a pointer =======================")

check("a finding says what it is in words",
      'severityBreaks: "Broken"' in copy_code and
      'severityCosts: "Works, but costs"' in copy_code)
check("moving a component is a button naming its destination, not a drag",
      "placeIn: function (zone)" in copy_code and
      "mousedown" not in activity_code and "dragstart" not in activity_code
      and "draggable" not in html)
check("every card says which zone it is running in, in a sentence",
      "piece__where visually-hidden" in activity_code)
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
      "if (movable(component.id)) {" in activity_code and
      "trayBlock.hidden = loose.length === 0;" in activity_code)
check("the board shows only what the current step is about",
      "function onBoard()" in activity_code and
      "(current.show || [])" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The layout ========================================================")

check("nothing on the board is given a fixed pixel width",
      re.search(r"\.(?:piece|zones|zone__holds|tray__list)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("the zones stack to one column on a narrow screen",
      re.search(r"\.zones\s*\{[^}]*display:\s*grid", css, re.S) is not None and
      "min-width: 48rem" in css)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="where-does-it-run"\] \[hidden\]\[hidden\]',
                css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the board",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["nested boxes", "two regions", "queue", "drag"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING" in activity_raw and
      "THE TWO SERVER-SIDE ZONES MEET THE SAME NEEDS" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own reading",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a placement the learner read after running the day is recorded",
      'if (source === "learner" && ran && placed[id]) { record(id); }'
      in activity_code)
check("and the note says what it is a simplification of",
      "invented examples, simplified" in lower)
check("modelNotes names the one computed thing",
      "computed" in meta["modelNotes"].lower() and
      "nothing is measured" in meta["modelNotes"].lower())
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval", activity_code))
for word in ["score", "you got", "well done", "congratulations", "points"]:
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
check("they say nothing here is simulated",
      "nothing here is simulated" in notes.lower())
check("they name managed-means-no-operations as one to watch for",
      "no operations" in notes.lower())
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
     "--visible", '[data-hook="zones"]',
     "--visible", '[data-hook="tray"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-move]",
     "--forbid", ".finding",
     "--forbid", ".task-block:not([hidden])",
     "--present", "[data-piece]", "--count", "4",
     "--present", "[data-zone-id]", "--count", "3"],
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
     "--timeout", "240", "--present", "[data-zone-id]", "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the board on a narrow screen does not push the page sideways",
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
     "--present", '.zone[data-kind="client"] [data-piece]', "--count", "1"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked placement on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
