#!/usr/bin/env python3
"""Regression tests for the teaching shape of Read the API contract.

    python scripts/test-read-the-api-contract.py

check-scenario.py already proves the contract is coherent: field, operation,
consumer, change and situation ids are unique, every operation names declared
fields on the right side of the exchange, every consumer reads only fields its
own operation returns, every change targets a declared field with a kind the
rules know, every operation has a required request field so the rejection is
reachable, and every situation's code matches the class its cause implies. The
headless run derives all eighteen consumer-against-change verdicts a second
time. These tests hold the INSTRUCTIONAL and TECHNICAL decisions in place:

  * no contract format is taught, and none appears;
  * 4xx and 5xx are told apart by who can fix it, and two 4xx codes are
    distinguished from each other;
  * breaking is measured against the consumers on screen, never asserted;
  * adding is not presented as universally safe;
  * required is a refusal rather than a warning;
  * the exchange is marked from the contract, so the pairing needs no pointer;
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
ACTIVITY = (REPO / "domains" / "integration" / "activities" /
            "read-the-api-contract")
HEADLESS = REPO / "scripts" / "test-read-the-api-contract-run.js"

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

STATE_REGION = bracketed("\n  states: [", copy_code)
STATES = [b for b in re.split(r"\n    \{\n", STATE_REGION) if "title:" in b]

API_REGION = copy_code[:copy_code.index("\n  title:")]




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

check("the activity declares its interaction as an API contract",
      meta["scenario"]["type"] == "api-contract")
check("it is an intermediate activity in the integration domain",
      meta["difficulty"] == "Intermediate" and meta["domain"] == "integration")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's ten to fourteen minutes",
      10 <= meta["estimatedMinutes"] <= 14, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for anything",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b and at != 0))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("the worked example contrasts an accepted request with a rejected one",
      STATES[1].count("\n            include:") == 2)
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[5] and "\n      worked:" not in STATES[5])
check("the brief's worked GET comes before the operation with a body",
      'operation: "op-get"' in STATES[0] and
      'operation: "op-post"' in STATES[1])
check("the changes appear only on the two steps that use them",
      len([b for b in STATES if "\n      changes: [" in b]) == 2)
check("and the four situations only on the one that does",
      len([b for b in STATES if "\n      situations: true" in b]) == 1)


print("\n=== The contract ====================================================")

FIELDS = re.findall(r'\bid:\s*"(fld-[^"]+)"', API_REGION)
OPS = re.findall(r'\bid:\s*"(op-[^"]+)"', API_REGION)
CONS = re.findall(r'\bid:\s*"(con-[^"]+)"', API_REGION)
CHGS = re.findall(r'\bid:\s*"(chg-[^"]+)"', API_REGION)
SITS = re.findall(r'\bid:\s*"(sit-[^"]+)"', API_REGION)

check("two operations, one of which carries a body",
      len(OPS) == 2 and 'method: "GET"' in API_REGION and
      'method: "POST"' in API_REGION, f"{OPS}")
check("nine fields across the two", len(FIELDS) == 9, f"{len(FIELDS)}")
check("three consumers, so who breaks can differ between them",
      len(CONS) == 3, f"{CONS}")
check("six proposed changes and four situations",
      len(CHGS) == 6 and len(SITS) == 4, f"{len(CHGS)} changes, {len(SITS)}")

# THE GUARDRAILS THAT MATTER MOST, held in the data rather than in prose.
check("both required and optional request fields are on the contract",
      API_REGION.count("required: true") >= 2 and
      API_REGION.count("required: false") >= 2)
check("two situations are the caller's problem, with different codes",
      API_REGION.count('cause: "caller"') == 2 and
      'code: "400"' in API_REGION and 'code: "404"' in API_REGION)
check("one is nobody's and one is the owner's",
      API_REGION.count('cause: "nobody"') == 1 and
      API_REGION.count('cause: "owner"') == 1)
check("the activity opts in to a safe change, a request break and a lone "
      "reader",
      all(k in copy_code for k in ("requireSafeChange: true",
                                   "requireRequestBreak: true",
                                   "requireLoneReader: true")))

# The verdicts are computed.
check("no change declares who it breaks",
      not re.search(r"\n\s+(?:breaks|breaking|safe|verdict)\s*:", API_REGION))
check("no situation declares its class, only who can fix it",
      not re.search(r'\n\s+class\s*:\s*"', API_REGION) and
      'cause: "' in API_REGION)
check("a change cannot reach a consumer whose operation does not carry it",
      "function reaches(consumer, change)" in activity_code and
      "if (!reaches(consumer, change)) { return true; }" in activity_code)
check("adding an optional field breaks nobody, whatever the consumer",
      'if (change.kind === "addOptionalResponse" ||' in activity_code and
      'change.kind === "addOptionalRequest") {' in activity_code)
check("requiring a request field breaks anybody not already sending it",
      'return consumer.sends.indexOf(change.target) !== -1;' in activity_code)
check("and every other kind breaks anybody reading the field",
      "return consumer.reads.indexOf(change.target) === -1;" in activity_code)
check("the answer to a request is derived from what was left out",
      "function missingRequired()" in activity_code and
      "if (FIELD[id].required && !included[id]) { wanted = id; }"
      in activity_code)
check("and a rejected request draws no response body at all",
      "if (!said.ok) { return; }" in activity_code)
check("the class comes from who can fix it",
      "return COPY.causeClass[SITUATION[situationId].cause];" in activity_code)
check("why a filing does not hold is looked up by kind, not by pair",
      "var said = COPY.breakWhy[change.kind];" in activity_code)


print("\n=== The guardrails ===================================================")

check("a contract is named as a promise in two directions",
      "a contract is a promise in two directions" in lower)
check("required is named as a refusal rather than a warning",
      "required is a refusal, not a warning" in lower)
check("and the refusal is whole, not partial",
      "nothing partial happened" in lower)
check("optional is not presented as unimportant",
      "optional is not decoration" in lower)
check("breaking is measured against the consumers on the board",
      "breaking is measured against the consumers you have" in lower)
check("and there is no universal list of breaking changes",
      "no list of breaking changes that is true everywhere" in lower)
check("adding is not presented as universally safe",
      "the safety comes from how consumers read" in lower)
check("4xx and 5xx are told apart by who can fix it",
      "the class tells the caller what to do next" in lower)
check("and two 4xx codes are distinguished from each other",
      "they are not the same problem" in lower)
check("versioning is named as the answer when a break is needed",
      "a second version of the endpoint" in lower)
check("the limits say consumers you cannot see exist",
      "callers who never told you they existed" in lower)
check("and that no syntax was taught",
      "no syntax was taught, on purpose" in lower)
# The rename test: no contract format, framework or tool in the learner copy.
for word in ["openapi", "swagger", "json schema", "graphql", "grpc",
             "postman", "raml", "wsdl", "api gateway", "richardson"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["apiContract", "endpoint", "method", "schema", "requiredField",
         "response", "breakingChange"]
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

CHALLENGE = STATES[5]
CHALLENGE_TASKS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', CHALLENGE)
check("no task on the challenge names the change that ships",
      not any("promotionCode" in t for t in CHALLENGE_TASKS),
      f"{CHALLENGE_TASKS}")
check("and its body does not name it either",
      "promotioncode" not in
      " ".join(literals(CHALLENGE.split("tasks:")[0])).lower())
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
      len([c for c in ASKING if "task-block__label" not in c]) == 5, f"{ASKING}")
check("and it is the five places the learner acts",
      all(f'{n} task-block"' in html
          for n in ("situations", "changes", "tasks", "retrieval",
                    "own-work")))
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "contract", "exchange", "wire", "field", "op",
             "consumer", "consumers"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a field says whether it is required in words",
      'requiredMark: "required"' in copy_code and
      'optionalMark: "optional"' in copy_code)
check("and carries a different edge as well",
      re.search(r'\.field\[data-required="yes"\]\s*\{[^}]*border-left-style:'
                r"\s*double", css, re.S) is not None)
check("a field in the request says so on its own control",
      'includedYes: "In the request"' in copy_code and
      'includedNo: "Left out"' in copy_code)
check("the answer is a code and a sentence, not a mark",
      "outcomes: {" in copy_code and
      "COPY.outcomes.rejected(said.code, FIELD[said.missing].name)"
      in activity_code)
check("a consumer says what happened to it in words",
      'survives: "Still works"' in copy_code and
      'breaks: "Breaks"' in copy_code and
      'untested: "No change applied"' in copy_code)
check("selecting a contract field marks the matching line of the exchange",
      'selection.id === node.getAttribute("data-wire")' in activity_code)
check("what is chosen is marked to assistive technology, not only drawn",
      activity_code.count('setAttribute("aria-pressed"') >= 4)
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
check("a path parameter has no include control, because it cannot be left out",
      'if (side === "request" && data.in !== "path") {' in activity_code)
check("a block with no job on the current state is absent instead",
      "changes.hidden = true;" in activity_code and
      "situations.hidden = true;" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The inspector is content, not a drawing ==========================")

BOARD = html[html.index('class="board"'):html.index('class="found"')]
check("nothing on the inspector is hidden from assistive technology",
      "aria-hidden" not in BOARD, BOARD[:200])
check("and there is no SVG anywhere in the activity",
      "<svg" not in html and "createElementNS" not in activity_code)
check("the contract is a list, and every field on it is a control",
      '<ul class="contract__fields"' in html and
      'self.className = "field__self"' in activity_code)
check("no part of the inspector is hidden at any width",
      re.search(r"\.(?:contract|exchange|wire|field|consumer|op)[^{]*\{"
                r"[^}]*display:\s*none", css, re.S) is None)
check("the contract's two sides stack below the breakpoint",
      re.search(r"@media \(min-width: 44rem\)[^@]*\.contract\s*\{[^}]*"
                r"grid-template-columns", css, re.S) is not None)
check("and each exchange line stacks its key above its value",
      re.search(r"@media \(min-width: 34rem\)[^@]*\.wire__line\s*\{[^}]*"
                r"grid-template-columns", css, re.S) is not None)
check("accessibilityNotes records that nothing is withdrawn on a narrow "
      "screen",
      "no part of the inspector is display:none at any width"
      in meta["accessibilityNotes"])


print("\n=== The layout ========================================================")

check("nothing on the inspector is given a fixed pixel width",
      re.search(r"\.(?:contract|exchange|field|consumer|change)[^{]*\{[^}]*"
                r"[^-]width:\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="read-the-api-contract"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the contract",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["raw contract document", "free-text request editor",
                 "topology board", "diff view"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and says why the consumers are the third pane",
      "it is why the activity works" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE TWO COMPUTED THINGS" in activity_raw and
      "NO DRAWING, AND NOTHING ARIA-HIDDEN" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own work",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a change the learner applied is recorded",
      "if (applied) {" in activity_code and "record(changeId);"
      in activity_code)
check("and each line says who it broke",
      "COPY.found.line(CHANGE[changeId].what," in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says nothing here is measured or simulated",
      "nothing here is measured and nothing is simulated"
      in meta["modelNotes"].lower())
check("and records the deliberate simplifications",
      "consumers nobody knows about" in meta["modelNotes"] and
      "Versioning is absent" in meta["modelNotes"] and
      "reading fields by name" in meta["modelNotes"])
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval|setTimeout",
                    activity_code))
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
check("they name renaming-is-always-breaking as one to watch for",
      "renaming is always breaking" in notes.lower())
check("and 4xx-and-5xx-are-interchangeable too",
      "interchangeable ways of saying it failed" in notes.lower())
check("and optional-means-unimportant",
      "optional means unimportant" in notes.lower())
check("the reference values a facilitator can verify are the six changes",
      "Rename `total` to `totalAmount` | Finance export" in notes and
      "Make `requestedDate` required | Customer portal" in notes)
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
     "--visible", '[data-hook="contract"]',
     "--visible", '[data-hook="exchange"]',
     "--visible", '[data-hook="consumers"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="changes"]',
     "--hidden", '[data-hook="situations"]',
     "--hidden", '[data-hook="found"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-include]",
     "--forbid", "[data-apply]",
     "--present", "[data-op]", "--count", "2",
     "--present", "[data-consumer]", "--count", "3"],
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
     "--timeout", "240",
     "--visible", '[data-hook="contract"]',
     "--visible", '[data-hook="exchange"]',
     "--present", "[data-field]", "--count", "5"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the inspector holds up on a narrow screen and does not overflow",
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
     "--visible", '[data-hook="principle"]',
     "--present", "[data-include]", "--count", "4",
     "--present", "[data-wire]", "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked exchange on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
