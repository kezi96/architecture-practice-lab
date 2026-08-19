#!/usr/bin/env python3
"""Regression tests for the teaching shape of Wire them up.

    python scripts/test-wire-them-up.py

check-scenario.py already proves the integration-topology graph is coherent:
system, interface and requirement ids are unique, every interface names the
system that publishes it and which way messages move through it, every wire a
requirement offers agrees with that direction, every demand tag is given by
something the requirement offers, every cell pair the router is asked to draw
is one it has a case for, and the three opt-ins hold. The headless run derives
the findings a second time. These tests hold the INSTRUCTIONAL and TECHNICAL
decisions in place:

  * a direct connection is never wrong by construction — the owner's own wire
    is on the estate from the first state;
  * a webhook is never the primitive version of an event; the principle says
    what it costs and what it saves;
  * Pick the pipe's mechanisms are not re-taught one at a time;
  * the deferred subjects stay deferred, and no product is named;
  * a wire's cost is computed, never authored against a pairing;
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
ACTIVITY = REPO / "domains" / "integration" / "activities" / "wire-them-up"
HEADLESS = REPO / "scripts" / "test-wire-them-up-run.js"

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

ESTATE_REGION = copy_code[:copy_code.index("\n  styles:")]
ENTITY_ID_RE = re.compile(r'\bid:\s*"((?:sys|if|req|std)-[^"]+)"')


def entity_blocks(source):
    marks = [(m.start(), m.group(1)) for m in ENTITY_ID_RE.finditer(source)]
    out = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(source)
        out.append((ident, source[start:end]))
    return out


ENTITIES = entity_blocks(ESTATE_REGION)
SYSTEMS = dict((i, b) for i, b in ENTITIES if i.startswith("sys-"))
IFACES = dict((i, b) for i, b in ENTITIES if i.startswith("if-"))
REQS = dict((i, b) for i, b in ENTITIES if i.startswith("req-"))
STANDING = dict((i, b) for i, b in ENTITIES if i.startswith("std-"))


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

check("the activity declares its interaction as an integration topology",
      meta["scenario"]["type"] == "integration-topology")
check("it is an advanced activity in the integration domain",
      meta["difficulty"] == "Advanced" and meta["domain"] == "integration")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate covers the unguided challenge as well as the teaching",
      20 <= meta["estimatedMinutes"] <= 26, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a wire",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[6] and "\n      worked:" not in STATES[6])
check("the challenge is a different estate from the taught one",
      field(STATES[6], "set") == "parts" and field(STATES[2], "set") == "retail")

# --- what makes it Advanced rather than Intermediate ---------------------
# The challenge used to be three sequenced tasks — wire, then run, then read
# — each with its own tick, which is a walkthrough with the answers left out.
# It now states two OUTCOMES and says nothing about the route. These hold
# that in place, because the difference is the whole reason the activity is
# labelled Advanced.
CHALLENGE_TASK_IDS = re.findall(r'\n          id: "(task-ch-[^"]+)"', STATES[6])
check("the challenge asks for outcomes rather than a sequence of steps",
      len(CHALLENGE_TASK_IDS) == 2, f"{CHALLENGE_TASK_IDS}")
check("and neither of them tells the learner what to do next",
      not any(word in STATES[6].lower()
              for word in ("now run the estate", "then read", "first,")),
      "the challenge sequences the work for the learner")
check("the challenge says there is no order to work in",
      "no order to do this in" in STATES[6].lower())

# Two retrieval items exist that this activity alone cannot answer. A
# correctly drawn topology can still be wrong, and finding that out needs the
# other activities in the domain.
check("the retrieval reaches outside this activity",
      'id: "ret-twice"' in copy_code and 'id: "ret-contract"' in copy_code)
check("one of them is about a message arriving twice",
      "delivered twice" in copy_code)
check("and one is about what a published contract survives",
      "adds a field" in copy_code)
check("the retrieval says which of its checks come from elsewhere",
      "other Integration" in copy_raw)


print("\n=== The estate ======================================================")

check("twelve systems, nineteen interfaces and nine requirements",
      len(SYSTEMS) == 12 and len(IFACES) == 19 and len(REQS) == 9,
      f"{len(SYSTEMS)} systems, {len(IFACES)} interfaces, {len(REQS)} needs")
check("two standing wires, one per estate", len(STANDING) == 2)

for ident, block in sorted(SYSTEMS.items()):
    for name in ("name", "set", "kind", "what"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    # A truncated label is a defect, and an SVG cannot wrap one for us.
    check(f"{ident} has a name short enough to draw in one line",
          len(field(block, "name") or "") <= 20,
          f"{field(block, 'name')!r}")

for ident, block in sorted(IFACES.items()):
    for name in ("name", "at", "direction", "style", "note"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    check(f"{ident} says what it gives",
          re.search(r"\bgives\s*:\s*\[", block) is not None)

for ident, block in sorted(REQS.items()):
    for name in ("name", "set", "need"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    tags = re.findall(r'\btag\s*:\s*"([^"]+)"', block)
    check(f"{ident} asks at least one thing of its wire", len(tags) >= 1)
    for name in ("why", "ifMissing"):
        check(f"{ident} gives every demand a {name}",
              len(re.findall(rf"\b{name}\s*:", block)) == len(tags),
              f"{len(re.findall(rf'{name}:', block))} for {len(tags)} demands")

# THE GUARDRAIL THAT MATTERS MOST: direct is not the same word as wrong.
STORES = [i for i, b in SYSTEMS.items() if field(b, "kind") == "store"]
check("every data store names the system that owns it",
      STORES and all(field(SYSTEMS[i], "owner") for i in STORES))
check("and each estate opens with its owner already reading its own store",
      all(re.search(r'iface:\s*"if-[a-z]*db?-?[a-z]*tables"', b)
          for b in STANDING.values()),
      f"{list(STANDING)}")
OWNED = []
for ident, block in STANDING.items():
    start = field(block, "from")
    end = field(block, "to")
    OWNED.append(field(SYSTEMS[end], "owner") == start)
check("the standing wire is the owner's, so it can never be a finding",
      all(OWNED), f"{OWNED}")

# The verdict is computed.
check("no requirement declares what any wire would cost",
      not re.search(r'\n        (?:verdict|cost|best|correct)\s*:', copy_code))
check("unmet is derived from demands against what the interface gives",
      "gives.indexOf(demand.tag) === -1" in activity_code)
check("the chain of waiting is derived, not listed",
      "function waitingChains(" in activity_code and
      "arrives[origin]" in activity_code)
check("reaching past an owner is derived from the store's owner",
      'SYSTEM[wireRow.to].owner === wireRow.from' in activity_code)
check("fan-out is derived from one webhook carrying two wires",
      'iface.style !== "webhook"' in activity_code and
      "carried.length < 2" in activity_code)
check("and changing a wire withdraws the last run",
      re.search(r"function wireUp\((?:.|\n)*?ran = false", activity_code)
      is not None)
check("a system and the store it owns are one unit for the chain",
      "!ownsStore(wireRow.from, wireRow.to)" in activity_code)


print("\n=== The guardrails ===================================================")

check("a direct connection is not presented as wrong in itself",
      "direct is not the problem" in lower)
check("the owner's own reading is named as the reason why",
      "because it owns them" in lower)
check("a webhook is given a reason to exist",
      "needs nothing running in the middle" in lower)
check("and the recap says who pays for the next reader",
      "who is changed to let it in" in lower)
for word in ["kafka", "rabbitmq", "mulesoft", "boomi", "service mesh",
             "istio", "api gateway", "esb", "enterprise service bus",
             "choreograph", "orchestrat", "soap", "graphql"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
# Brokers and gateways appear only where the recap says they are left out.
BROKER_MENTIONS = re.findall(r"[^.]*\b(?:broker|gateway)s?\b[^.]*", lower)
check("brokers and gateways are named only as something left out",
      BROKER_MENTIONS and all(
          re.search(r"no broker|no gateway|which broker, gateway or product",
                    mention)
          for mention in BROKER_MENTIONS),
      f"{BROKER_MENTIONS}")
check("no mechanism is recommended over another",
      not re.search(r"\b(?:should use|best choice|the right pipe|"
                    r"recommended interface)\b", lower))
# Pick the pipe is not re-taught: no state introduces a mechanism as its
# subject, and the styles are described once, in one place.
check("each integration style is described exactly once",
      len(re.findall(r"\n    (?:api|query|queue|event|webhook|file):\s*\{",
                     copy_code)) == 6)


print("\n=== The vocabulary ===================================================")

TERMS = ["topology", "interface", "direct dependency", "coupling", "fan-out"]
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
              .strip().strip('"').split()) <= 12 for t in TASK_TEXTS),
      f"{[t for t in TASK_TEXTS if len(t.split()) > 12]}")


print("\n=== No answer leakage ================================================")

check("a wire says nothing about its cost until the estate is run",
      "COPY.readout.unrunLabel" in activity_code and
      "if (!ran) {" in activity_code)
check("the run control is absent until there is a wire to run",
      "runBlock.hidden = wired.length === 0;" in activity_code)
# A task may name an interface where the state is deliberately asking for that
# wire in order to show what it costs. It may not on the challenge, where the
# choice is the whole exercise.
IFACE_NAMES = [field(b, "name") for b in IFACES.values()]
CHALLENGE_TASKS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', STATES[6])
check("no task on the challenge names an interface for the learner",
      not any(name and name.lower() in t.lower()
              for t in CHALLENGE_TASKS for name in IFACE_NAMES),
      f"{CHALLENGE_TASKS}")
NAMING = [t for t in TASK_TEXTS
          if any(name and name.lower() in t.lower() for name in IFACE_NAMES)]
check("and every task that does name one is on a guided state",
      len(NAMING) == 4, f"{NAMING}")
check("the order of the retrieval options is authored, not shuffled",
      not re.search(r"shuffle|Math\.random", activity_code) and
      "COPY.retrieval.items.forEach" in activity_code)
FITS = [len(re.findall(r"fits:\s*true", b))
        for b in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]]
check("each retrieval item has exactly one option that fits",
      FITS and all(n == 1 for n in FITS), f"{FITS}")
check("there are six retrieval items", len(FITS) == 6, f"{len(FITS)}")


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
             "recap", "finding", "wire", "node"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a finding says what it is in words",
      'severityUnmet: "Not met"' in copy_code and
      'severityCoupling: "Coupling"' in copy_code)
check("choosing a wire is a button naming the interface, not a drag",
      "optionLabel: function (iface, at)" in copy_code and
      "mousedown" not in activity_code and "dragstart" not in activity_code
      and "draggable" not in html)
check("a wire row names its style in words as well as drawing it",
      "COPY.styles[iface.style].name" in activity_code)
check("a data store is drawn differently and labelled as one",
      re.search(r'\[data-kind="store"\] \.canvas__box\s*\{[^}]*'
                r"stroke-dasharray", css, re.S) is not None and
      'store: "Data store"' in copy_code)
check("the chosen interface is marked to assistive technology, not only drawn",
      'setAttribute("aria-pressed"' in activity_code)
check("every selection mark is a word",
      'selected: "Selected"' in copy_code and 'shown: "Drawn for you"'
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
      "if (ifaceId) {" in activity_code)
check("the estate shows only the systems the current step is about",
      "function systems()" in activity_code and
      "s.set === state().set" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The drawing is a second view, and says so ========================")

check("the drawing is hidden from assistive technology",
      'data-hook="canvas-svg" aria-hidden="true"' in html)
check("and carries no control at all",
      "canvasSvg.addEventListener" not in activity_code and
      re.search(r"svgNode\(\"(?:g|rect|text|circle|polyline|polygon)\"",
                activity_code) is not None)
check("the systems and the wires are lists that are never hidden",
      re.search(r'<ul class="nodes" data-hook="nodes"', html) is not None and
      re.search(r'<ol class="wires__list" data-hook="wires"', html)
      is not None)
check("both lists carry the controls, so nothing needs the drawing",
      'button.className = "node__self"' in activity_code and
      'button.className = "wire__self"' in activity_code)
check("the drawing is not rendered at all on a narrow screen",
      re.search(r"\.canvas\s*\{[^}]*display:\s*none", css, re.S) is not None
      and re.search(r"min-width:\s*48rem\)\s*\{\s*\[data-activity="
                    r'"wire-them-up"\] \.canvas\s*\{[^}]*display:\s*block',
                    css, re.S) is not None)
check("a connector is routed through bands that hold no system",
      "function route(a, b, lane)" in activity_code and
      "function gutterY(" in activity_code)
check("and its arrowhead comes from the final segment",
      "function arrowPoints(path)" in activity_code and
      "path[path.length - 2]" in activity_code)


print("\n=== The layout ========================================================")

check("nothing on the board is given a fixed pixel width",
      re.search(r"\.(?:node|nodes|wire|wires__list|need)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("the drawing scales to the width it is given",
      re.search(r"\.canvas svg\s*\{[^}]*width:\s*100%", css, re.S) is not None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="wire-them-up"\] \[hidden\]\[hidden\]',
                css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the canvas",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["placement board", "line across an estate",
                 "one-case-one-mechanism", "drag from port to port"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE FOUR COMPUTED THINGS" in activity_raw and
      "THE ARROW IS DERIVED, NOT DRAWN BY HAND" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own reading",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a wire the learner selected is recorded",
      'if (source === "learner" && target.requirement) { record(target); }'
      in activity_code)
check("and a wire whose interface changed drops out again",
      "delete readWires[requirementId];" in activity_code)
check("the note says what it is a simplification of",
      "invented examples, simplified" in lower)
check("modelNotes names the four computed things",
      all(w in meta["modelNotes"].lower()
          for w in ["computed", "waiting chain", "store shortcut", "fan-out",
                    "nothing is measured"]))
check("and records the two deliberate simplifications",
      "webhook call is modelled as non-blocking" in meta["modelNotes"] and
      "one unit for the waiting chain" in meta["modelNotes"])
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval", activity_code))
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
check("they name direct-is-bad-practice as one to watch for",
      "a direct connection is bad practice" in notes.lower())
check("and they name the webhook misreading too",
      "primitive version of events" in notes.lower())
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
     "--visible", '[data-hook="nodes"]',
     "--visible", '[data-hook="wires"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="bench"]',
     "--hidden", '[data-hook="run-block"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-via]",
     "--forbid", ".finding",
     "--forbid", ".task-block:not([hidden])",
     "--present", "[data-node-row]", "--count", "6",
     "--present", "[data-wire-row]", "--count", "1"],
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
     "--timeout", "240", "--present", "[data-node-row]", "--count", "6"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the estate on a narrow screen does not push the page sideways",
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
     "--visible", '[data-hook="run-block"]',
     "--present", "[data-wire]", "--count", "2"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked wire on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
