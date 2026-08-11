#!/usr/bin/env python3
"""Regression tests for the teaching shape of Who can reach what?

    python scripts/test-who-can-reach-what.py

check-scenario.py already proves the map is coherent: zone, machine,
identity, rule and attempt ids are unique and resolve, every machine is in a
declared zone, every rule names a source that is a zone or Anywhere and a
destination that actually listens, every attempt can have its network answer
moved by some rule setting, some state shows an attempt its destination
permits arriving without a path, and the challenge's required paths are
achievable from the rules it offers. The headless run derives all six
attempts under all sixty-four rule settings a second time. These tests hold
the INSTRUCTIONAL and TECHNICAL decisions in place:

  * no address ranges, routing or product syntax is taught;
  * a rule is a source, a destination AND a port;
  * network access is never presented as permission;
  * private is presented as a fact about the rules, not about the machine;
  * Anywhere is right once and wrong once, on the same board;
  * the three answers stay in three columns and are never collapsed;
  * active tasks are marked, and nothing that only explains is;
  * nothing is scored, and the note carries only the board the learner left.
"""

import json
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ACTIVITY = (REPO / "domains" / "identity" / "activities" /
            "who-can-reach-what")
HEADLESS = REPO / "scripts" / "test-who-can-reach-what-run.js"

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

MAP_REGION = copy_code[:copy_code.index("\n  title:")]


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

check("the activity declares its interaction as a reachability map",
      meta["scenario"]["type"] == "reachability-map")
check("it is an intermediate activity in the identity domain",
      meta["difficulty"] == "Intermediate" and meta["domain"] == "identity")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's twelve to fifteen minutes",
      12 <= meta["estimatedMinutes"] <= 15, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for anything",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b and at != 0))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("the worked example contrasts an attempt that arrives with one that "
      "does not",
      STATES[1].count("\n            attempt:") == 2)
check("the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[5] and "\n      worked:" not in STATES[5])
check("every state that is not the recap opens with a rule set and an attempt",
      all("\n      on: [" in b and "\n      attempt:" in b
          for b in STATES[:6]))
check("switches are offered on four steps and no more",
      len([b for b in STATES if "\n      offer: [" in b]) == 4)


print("\n=== The estate =======================================================")

ZONES = re.findall(r'\bid:\s*"(net-[^"]+)"', MAP_REGION)
NODES = re.findall(r'\bid:\s*"(end-[^"]+)"', MAP_REGION)
IDENTITIES = re.findall(r'\bid:\s*"(id-[^"]+)"', MAP_REGION)
RULES = re.findall(r'\bid:\s*"(rule-[^"]+)"', MAP_REGION)
TRIES = re.findall(r'\bid:\s*"(try-[^"]+)"', MAP_REGION)

check("four zones, one of which the organisation does not run",
      len(ZONES) == 4 and MAP_REGION.count("outside: true") == 1, f"{ZONES}")
check("five machines across them", len(NODES) == 5, f"{NODES}")
check("four identities and six rules",
      len(IDENTITIES) == 4 and len(RULES) == 6,
      f"{len(IDENTITIES)} identities, {len(RULES)} rules")
check("six attempts", len(TRIES) == 6, f"{TRIES}")

# THE GUARDRAILS THAT MATTER MOST, held in the data rather than in prose.
check("two machines only ever call out, so a source is not always a "
      "destination",
      MAP_REGION.count("listens: null") == 2)
check("one rule names a port its destination does not answer on",
      'port: 8080' in MAP_REGION and 'listens: 443' in MAP_REGION)
check("two rules come from Anywhere, and they are not the same judgement",
      MAP_REGION.count('from: "any"') == 2)
check("no source is an address range or a netmask",
      not re.search(r"\b\d+\.\d+\.\d+\.\d+|/\d\d?\b", MAP_REGION))
check("the activity opts in to permitted-but-unreachable, a wrong port and a "
      "wide source",
      all(k in copy_code for k in ("requirePermittedButUnreachable: true",
                                   "requireWrongPort: true",
                                   "requireWideSource: true")))

# The answers are computed.
check("no attempt declares its own answer",
      not re.search(r"\n\s+(?:result|reaches|permitted|blocked)\s*:",
                    MAP_REGION))
check("a path needs the source, the destination and the port to match",
      "if (rule.to !== toId) { return; }" in activity_code and
      "if (rule.port !== NODE[toId].listens) { return; }" in activity_code and
      "if (sourceCovers(rule, fromId)) { wanted = rule.id; }"
      in activity_code)
check("a rule from anywhere covers every zone",
      'return rule.from === "any" || rule.from === NODE[fromId].in;'
      in activity_code)
check("the identity answer reads no rule and no port",
      "function permits(fromId, toId)" in activity_code and
      "return listed.indexOf(NODE[fromId].identity) !== -1;" in activity_code)
check("and it is answered whether or not anything arrived",
      "permitted: allowed," in activity_code)
check("blocked, refused and allowed are decided in that order",
      activity_code.index('state: "blocked"') <
      activity_code.index('state: allowed ? "allowed" : "refused"'))
check("what can reach a destination is counted, not written down",
      "function reachedBy(toId)" in activity_code and
      "return node.id !== toId && hasPath(node.id, toId);" in activity_code)
check("the challenge is checked against the paths it asks for",
      "function metWants(task)" in activity_code and
      "hasPath(each.from, each.to) === want.reach" in activity_code)
check("why an attempt stands where it does is looked up by reason",
      "COPY.whyAttempt[resultOf(tryId).why]" in activity_code)


print("\n=== The guardrails ===================================================")

check("reachability is named as settled first and separately",
      "reachability is settled first, and separately" in lower)
check("a rule is named as three things",
      "a rule is three things, and two of them is none" in lower)
check("identity and reachability are named as different questions",
      "identity answers who, reachability answers whether" in lower)
check("network access is not presented as permission",
      "reaching something is not permission to use it" in lower or
      "still says not permitted" in lower)
check("and the wide rule leaves one credential in the way",
      "that is one credential, not a network" in lower)
check("private is named as a fact about the rules",
      "private is a fact about the rules" in lower)
check("and private is not presented as safe",
      "it is only harder to reach" in lower)
check("Anywhere is named as right once and wrong once",
      "over-broad is a judgement about the" in lower)
check("the limits say address ranges were left out",
      "address ranges and netmasks" in lower)
check("and that routing and address translation are absent",
      "routing, address translation and load balancers" in lower)
# The rename test: no product, platform or rule syntax in the learner copy.
for word in ["security group", "nacl", "iptables", "vpc", "subnet mask",
             "cidr", "nat gateway", "zero trust", "vlan", "bastion",
             "0.0.0.0", "wireguard"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["reachability", "firewallRule", "publicEndpoint", "privateEndpoint",
         "destination", "port", "source"]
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
check("the challenge states requirements and names no rule",
      not re.search(r'"rule-', " ".join(literals(CHALLENGE))),
      f"{[l for l in literals(CHALLENGE) if 'rule-' in l]}")
check("and its task is a list of paths, not a list of rules",
      '\n          kind: "outcomes"' in CHALLENGE and
      "\n          rules:" not in CHALLENGE)
check("the order of the retrieval options is authored, not shuffled",
      not re.search(r"shuffle|Math\.random", activity_code) and
      "COPY.retrieval.items.forEach" in activity_code)
FITS = [len(re.findall(r"fits:\s*true", b))
        for b in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]]
check("each retrieval item has exactly one option that fits",
      FITS and all(n == 1 for n in FITS), f"{FITS}")
check("five retrieval items", len(FITS) == 5, f"{len(FITS)}")
POSITIONS = []
for chunk in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]:
    options = re.findall(r"fits:\s*(true|false)", chunk)
    POSITIONS.append(options.index("true") + 1)
check("the answer is not always in the same place",
      len(set(POSITIONS)) >= 3, f"{POSITIONS}")


print("\n=== Asking looks different from explaining ===========================")

ASKING = re.findall(r'class="([^"]*\btask-block\b[^"]*)"', html)
check("one reusable treatment marks the blocks that ask",
      len([c for c in ASKING if "task-block__label" not in c]) == 3, f"{ASKING}")
check("and it is the three places the learner is asked for something",
      all(f'{n} task-block"' in html
          for n in ("tasks", "retrieval", "own-work")))
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "estate", "zone", "machine", "exposure", "rules",
             "tries", "try"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("the network answer is a word",
      'reaches: "Path exists"' in copy_code and
      'noPath: "No path"' in copy_code)
check("the identity answer is a word, and a different one",
      'permitted: "Permitted"' in copy_code and
      'notPermitted: "Not permitted"' in copy_code)
check("and the result is a sentence rather than either of them",
      'resultBlocked: "Blocked by the network"' in copy_code and
      'resultRefused: "Reached, then refused"' in copy_code and
      'resultAllowed: "Reached and allowed"' in copy_code)
check("the three answers are three labelled cells, never one",
      activity_code.count('setAttribute("data-cell"') == 3 and
      'colNetwork: "Network"' in copy_code)
check("the machine being called from and the one being called say so",
      'fromMark: "From"' in copy_code and 'toMark: "To"' in copy_code)
check("a zone the attempt failed to cross carries a different edge",
      re.search(r'\.zone\[data-crossed="no"\]\s*\{[^}]*border-style:\s*double',
                css, re.S) is not None)
check("and a zone the organisation does not run says so and is dashed",
      'outsideMark: "Not run by the organisation"' in copy_code and
      re.search(r'\.zone\[data-outside="yes"\]\s*\{[^}]*border-style:'
                r"\s*dashed", css, re.S) is not None)
check("a rule says whether it is on in words",
      'ruleOn: "On"' in copy_code and 'ruleOff: "Off"' in copy_code)
check("selecting a destination marks its reachability line",
      'selection.id === node.getAttribute("data-exposure")' in activity_code)
check("what is chosen is marked to assistive technology, not only drawn",
      activity_code.count('setAttribute("aria-pressed"') >= 2)
check("every selection mark is a word",
      'selected: "Selected"' in copy_code and 'shown: "Shown for you"'
      in copy_code)
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css)
check("everything actionable is a real button",
      'button.type = "button"' in activity_code and
      'self.type = "button"' in activity_code)
check("nothing is ever disabled",
      ".disabled = true" not in activity_code and
      'setAttribute("disabled"' not in activity_code)
check("a rule carries a switch only on the steps that offer it",
      "if (offered().indexOf(rule.id) !== -1) {" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The map is content, not a drawing ================================")

BOARD = html[html.index('class="board"'):html.index('class="found"')]
check("nothing on the map is hidden from assistive technology",
      "aria-hidden" not in BOARD, BOARD[:200])
check("and there is no SVG anywhere in the activity",
      "<svg" not in html and "createElementNS" not in activity_code)
check("a zone is a list item and every machine on it is a control",
      '<ul class="estate__zones"' in html and
      'self.className = "machine__self"' in activity_code)
check("no part of the map is hidden at any width",
      re.search(r"\.(?:estate|zone|machine|rule|try|exposure)[^{]*\{"
                r"[^}]*display:\s*none", css, re.S) is None)
check("the zones sit two across only when there is room",
      re.search(r"@media \(min-width: 52rem\)[^@]*\.estate__zones\s*\{[^}]*"
                r"grid-template-columns", css, re.S) is not None)
check("and the three answers stack below 40rem",
      re.search(r"@media \(min-width: 40rem\)[^@]*\.try__cells\s*\{[^}]*"
                r"grid-template-columns", css, re.S) is not None)
check("accessibilityNotes records that nothing is withdrawn on a narrow "
      "screen",
      "no part of the map is display:none at any width"
      in meta["accessibilityNotes"])


print("\n=== The layout ========================================================")

check("nothing the learner reads is given a fixed pixel width",
      re.search(r"\.(?:zone|machine|rule|try|exposure)[^{]*\{[^}]*"
                r"[^-]width:\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="who-can-reach-what"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the map",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["token scanner's path", "drawn connectors",
                 "subnet calculator", "one combined verdict"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and says why the answer table has three columns",
      "the table is the lesson" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE THREE COMPUTED ANSWERS" in activity_raw and
      "WHY THE ZONE CARRIES THE STOP" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries the board the learner left",
      "the state the learner left the board in"
      in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("the rules in the note are the ones that are on",
      "MAP.rules.filter(function (rule) { return on[rule.id]; })"
      in activity_code)
check("and every attempt's line is derived at the moment it is written",
      "function tryLines()" in activity_code and
      "var said = resultOf(each.id);" in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says nothing here is measured or simulated",
      "nothing here is measured and nothing is simulated"
      in meta["modelNotes"].lower())
check("and records the deliberate simplifications",
      "never address ranges" in meta["modelNotes"] and
      "allow-only and unordered" in meta["modelNotes"] and
      "Routing, address translation and load balancers" in meta["modelNotes"])
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval|setTimeout",
                    activity_code))
for word in ["score", "you got", "well done", "congratulations", "out of 5"]:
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
check("they name network-access-is-permission as the first misconception",
      "network access is permission" in notes.lower())
check("and private-means-safe", "private means safe" in notes.lower())
check("and a-permission-fixes-a-connection-problem",
      "a permission fixes a connection problem" in notes.lower())
check("and anywhere-is-always-wrong",
      "anywhere is always wrong" in notes.lower())
check("the reference values a facilitator can verify are the six rules",
      "| Anywhere to database | Anywhere | Orders database | 5432 |" in notes
      and "| Web to API, wrong | Public subnet | Order API | 8080 |" in notes)
check("and the counts the widening step turns on",
      "With the Anywhere rule, 4 of 4" in notes)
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
     "--visible", '[data-hook="estate"]',
     "--visible", '[data-hook="exposure"]',
     "--visible", '[data-hook="rules"]',
     "--visible", '[data-hook="tries"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="found"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-switch]",
     "--present", "[data-zone]", "--count", "4",
     "--present", "[data-node]", "--count", "5",
     "--present", "[data-rule]", "--count", "6",
     "--present", "[data-try]", "--count", "6"],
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
     "--visible", '[data-hook="estate"]',
     "--visible", '[data-hook="tries"]',
     "--present", "[data-zone]", "--count", "4",
     "--present", "[data-cell]", "--count", "18"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the map holds up on a narrow screen and does not overflow",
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
     "--present", "[data-switch]", "--count", "0"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the blocked attempt on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
