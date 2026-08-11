#!/usr/bin/env python3
"""Regression tests for the teaching shape of Inside or outside the platform?

    python scripts/test-inside-or-outside-the-platform.py

check-scenario.py already proves the platform-fit graph is coherent: zone and
requirement ids are unique, exactly one zone is outside the boundary and at
least one inside, every requirement declares all four facts, every verdict the
rules can reach has a sentence and a release line, every requirement has
exactly one defensible zone, every zone is the answer to something, and the
one fact that changes names a requirement and a field that exist. The headless
run derives every verdict a second time. These tests hold the INSTRUCTIONAL
and TECHNICAL decisions in place:

  * outside is not presented as the safe answer;
  * configuration is not presented as the timid one;
  * an extension and a customisation are kept apart;
  * the rename test holds: no product, vendor or menu is named;
  * every verdict is derived, never authored against a placement;
  * the cutaway is real content rather than a drawing with a caption;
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
ACTIVITY = (REPO / "domains" / "platforms" / "activities" /
            "inside-or-outside-the-platform")
HEADLESS = REPO / "scripts" / "test-inside-or-outside-the-platform-run.js"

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

PLATFORM_REGION = copy_code[:copy_code.index("\n  title:")]
ENTITY_ID_RE = re.compile(r'\bid:\s*"((?:zone|req)-[^"]+)"')


def entity_blocks(source):
    marks = [(m.start(), m.group(1)) for m in ENTITY_ID_RE.finditer(source)]
    out = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(source)
        out.append((ident, source[start:end]))
    return out


ENTITIES = entity_blocks(PLATFORM_REGION)
ZONES = dict((i, b) for i, b in ENTITIES if i.startswith("zone-"))
REQUIREMENTS = dict((i, b) for i, b in ENTITIES if i.startswith("req-"))


def field(block, name):
    found = re.search(rf'\b{name}\s*:\s*"([^"]*)"', block)
    return found.group(1) if found else None


def flag(block, name):
    found = re.search(rf"\b{name}\s*:\s*(true|false)", block)
    return found.group(1) == "true" if found else None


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

check("the activity declares its interaction as a platform fit",
      meta["scenario"]["type"] == "platform-fit")
check("it is an advanced activity in the platforms domain",
      meta["difficulty"] == "Advanced" and meta["domain"] == "platforms")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's twelve to sixteen minutes",
      12 <= meta["estimatedMinutes"] <= 16, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a choice",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[5] and "\n      worked:" not in STATES[5])
check("the first state places nothing at all",
      re.search(r"place:\s*\{\}", STATES[0]) is not None)


print("\n=== The platform ====================================================")

check("three zones and seven requirements",
      len(ZONES) == 3 and len(REQUIREMENTS) == 7,
      f"{len(ZONES)} zones, {len(REQUIREMENTS)} requirements")

for ident, block in sorted(ZONES.items()):
    for name in ("name", "side", "what", "support", "upgrade"):
        check(f"{ident} declares its {name}", field(block, name) is not None)

SIDES = dict((i, field(b, "side")) for i, b in ZONES.items())
check("one zone is outside the platform and two are inside",
      sorted(SIDES.values()) == ["inside", "inside", "outside"], f"{SIDES}")

FACTS = {}
for ident, block in sorted(REQUIREMENTS.items()):
    for name in ("name", "what"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
    facts = dict((n, flag(block, n))
                 for n in ("shipped", "seam", "belongs", "clock"))
    check(f"{ident} declares all four facts a verdict is worked out from",
          all(v is not None for v in facts.values()), f"{facts}")
    FACTS[ident] = facts

# THE GUARDRAILS THAT MATTER MOST, held in the data rather than in prose.
check("something the platform already ships is on the board",
      any(f["shipped"] for f in FACTS.values()))
check("something of the platform's own subject has no published seam",
      any(f["belongs"] and not f["seam"] for f in FACTS.values()))
check("and something whose subject is wider than the platform is too",
      any(not f["belongs"] for f in FACTS.values()))
check("the one fact that changes is the requirement's clock",
      re.search(r'field:\s*"clock"', copy_code) is not None and
      re.search(r'requirement:\s*"req-[^"]+"', copy_code) is not None)

# The verdict is computed.
check("no requirement declares a verdict or an answer",
      not re.search(r"\n\s+(?:verdict|answer|fit|correct)\s*:",
                    PLATFORM_REGION))
check("a placement is worked out from the four facts",
      "function verdictState(requirementId, zoneId)" in activity_code and
      "return fact.shipped ? \"sound\" : \"cannot\";" in activity_code)
check("customisation is what happens with no published seam",
      'if (!fact.seam) { return "unsupported"; }' in activity_code)
check("and rebuilding something the platform ships is named as misplaced",
      'if (fact.shipped) { return "misplaced"; }' in activity_code)
check("the release outcome comes from the same pair, not from a state",
      "release: COPY.release[zoneId][made]" in activity_code)
check("moving a requirement elsewhere withdraws what was read",
      "delete readRequirements[requirementId];" in activity_code)


print("\n=== The guardrails ===================================================")

check("outside is not offered as the safe answer",
      "outside is not the safe answer in general" in lower)
check("rebuilding what the platform ships is named as paying twice",
      "paying for it twice" in lower)
check("configuration is not presented as the timid answer",
      "configuration is not the small answer" in lower)
check("an extension is distinguished from a smaller customisation",
      "an extension is not a smaller customisation" in lower)
check("what a published extension point actually promises is stated",
      "tests it, and says what changed" in lower or
      "knows it exists, tests it" in lower)
check("the recap says the four facts are given here and not in practice",
      "you get them from the vendor's documentation" in lower)
check("and that cost is absent",
      "licences, seats, integration effort" in lower)
# The rename test: no product, vendor or menu anywhere in the learner copy.
for word in ["salesforce", "servicenow", "dynamics", "sap", "workday",
             "sharepoint", "apex", "flow designer", "power platform",
             "app store", "licence key", "certified"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
# Exit is named once, and only as something left out. The whole limit line
# is the unit here: it opens with the subject and closes by deferring it.
EXIT = [m for m in re.findall(r"[^.]*\bleaving\b[^.]*\.[^.]*\.", lower)]
check("what leaving would cost is named only as a different subject",
      EXIT and all("different subject" in mention for mention in EXIT),
      f"{EXIT}")
check("no zone is recommended over another in general",
      not re.search(r"\b(?:always build outside|never customise|"
                    r"prefer configuration)\b", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["platformBoundary", "configuration", "extension", "customisation",
         "vendorSupport"]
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

ZONE_NAMES = [field(b, "name") for b in ZONES.values()]
CHALLENGE_TASKS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', STATES[5])
check("no task on the challenge names a zone for the learner",
      not any(name and name.lower() in t.lower()
              for t in CHALLENGE_TASKS for name in ZONE_NAMES),
      f"{CHALLENGE_TASKS}")
check("and its body does not name one either",
      not any(name.lower() in
              " ".join(literals(STATES[5].split("tasks:")[0])).lower()
              for name in ZONE_NAMES),
      f"{STATES[5][:200]}")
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
             "recap", "zone", "card", "cutaway"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a placement says what it is in words",
      'sound: "Defensible"' in copy_code and
      'unsupported: "Unsupported"' in copy_code and
      'cannot: "There is nothing to configure"' in copy_code)
check("a change past the seam says so as well as being drawn torn",
      'pastSeam: "Past the seam, in what the vendor owns"' in copy_code and
      'span(self, "card__seam"' in activity_code and
      re.search(r'\.card\[data-past-seam="yes"\]\s*\{[^}]*border-bottom:'
                r"\s*3px dashed", css, re.S) is not None)
check("the boundary is an object on the page with a name on it",
      'boundaryLabel: "The platform boundary"' in copy_code and
      "cutaway__boundary" in css and "cutaway__boundary" in activity_code)
check("which side of the boundary a zone is on is also said in the readout",
      'zoneInside: "Inside.' in copy_code and
      'zoneOutside: "Outside.' in copy_code)
check("what the release did is a sentence, not a mark",
      'span(self, "card__release"' in activity_code and
      "release: {" in copy_code)
check("the chosen zone is marked to assistive technology, not only drawn",
      activity_code.count('setAttribute("aria-pressed"') >= 2)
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
      "releaseBlock.hidden = true;" in activity_code and
      "changeBlock.hidden = true;" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The cutaway is content, not a drawing ============================")

# THE DECISION THIS ACTIVITY MADE DIFFERENTLY: there is no drawing at all, so
# there is no text equivalent to keep in step and nothing to withdraw when the
# screen is narrow.
BOARD = html[html.index('class="board"'):html.index('class="bench task-block"')]
check("nothing on the board is hidden from assistive technology",
      "aria-hidden" not in BOARD, BOARD[:200])
check("and there is no SVG anywhere in the activity",
      "<svg" not in html and "createElementNS" not in activity_code)
check("the zones are a list, and every zone heading is a control",
      re.search(r'<ul class="cutaway__zones" data-hook="zones"', html)
      is not None and 'head.className = "zone__self"' in activity_code)
check("no part of the board is hidden at any width",
      re.search(r"\.(?:cutaway|zone|card)[^{]*\{[^}]*display:\s*none", css,
                re.S) is None)
check("depth is carried by an indent and a boundary rule, not by size",
      re.search(r'\.zone\[data-side="inside"\]\s*\{[^}]*margin-left', css,
                re.S) is not None)
check("accessibilityNotes records that nothing is withdrawn on a narrow screen",
      "nothing is withdrawn at any width" in meta["accessibilityNotes"])


print("\n=== The layout ========================================================")

check("nothing on the board is given a fixed pixel width",
      re.search(r"\.(?:zone|card|cutaway)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="inside-or-outside-the-platform"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the cutaway",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["placement board", "concentric rings", "admin menus",
                 "animated release"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and says why the cutaway is HTML rather than a drawing",
      "not an svg" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING, DERIVED FROM FOUR FACTS" in activity_raw and
      "NO DRAWING, AND NOTHING ARIA-HIDDEN" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own work",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a requirement the learner placed and then read is recorded",
      'if (source === "learner" && placed[id]) { record(id); }'
      in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says nothing here is measured or simulated",
      "nothing here is measured or simulated" in meta["modelNotes"].lower())
check("and records the three deliberate simplifications",
      "The four facts are given" in meta["modelNotes"] and
      "Cost is absent" in meta["modelNotes"] and
      "exit is absent" in meta["modelNotes"])
check("and records the rename test",
      "rename test" in meta["modelNotes"].lower())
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
check("they say nothing here is simulated",
      "nothing here is simulated" in notes.lower())
check("they name outside-is-safer as one to watch for",
      "outside is safer" in notes.lower())
check("and configuration-is-the-small-answer too",
      "configuration is the small answer" in notes.lower())
check("the reference values a facilitator can verify are the four facts",
      "not shipped, no seam" in notes and "slow clock" in notes)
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
     "--visible", ".cutaway__boundary",
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="bench"]',
     "--hidden", '[data-hook="release-block"]',
     "--hidden", '[data-hook="change-block"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-put]",
     "--forbid", "[data-card]",
     "--forbid", ".task-block:not([hidden])",
     "--present", "[data-zone]", "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in opening.stdout:
    print("  SKIP  browser smoke test (no browser found)")
else:
    check("the opening state renders as intended in a real browser",
          opening.returncode == 0, opening.stdout.strip())
    for line in opening.stdout.strip().splitlines():
        print("      " + line.strip())

# The cutaway is the whole representation, so the narrow width is where it has
# to hold up rather than where something is allowed to disappear.
narrow = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--visible", ".cutaway__boundary",
     "--present", "[data-zone]", "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the cutaway holds up on a narrow screen and does not overflow",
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
     "--present", "[data-card]", "--count", "1"],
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
