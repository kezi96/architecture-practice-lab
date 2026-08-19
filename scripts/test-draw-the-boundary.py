#!/usr/bin/env python3
"""Regression tests for the teaching shape of Draw the boundary.

    python scripts/test-draw-the-boundary.py

check-scenario.py already proves the trust-boundary graph is coherent: system,
flow and leg ids are unique, every leg endpoint resolves and is not its own
other end, every flow's legs join into one path, every leg names an action, a
control, the question a crossing raises and what an abuse yields, every state
places only systems that exist, and the four opt-ins this activity declares
hold. scripts/test-draw-the-boundary-run.js runs the activity headless and
proves what it does — including that the crossings it marks are exactly the
crossings the estate implies, derived a second time. These tests hold the
INSTRUCTIONAL and TECHNICAL decisions in place, which is a different question
and the one that erodes under later editing:

  * a trust boundary is never taught as a place where trust starts;
  * network reachability, identity and the boundary stay three separate
    facts, and the estate contains the rows that make them disagree;
  * a party that is relied on stays outside the line on every state;
  * every leg carries a control, including the legs that never cross;
  * the boundary is not a property of any system, so no system declares one;
  * the deferred subjects stay deferred, and no product is named;
  * active tasks are marked, and nothing that only explains is;
  * nothing is scored, and the exported note carries only the learner's work.

This reads the source. The browser walkthrough is the one thing neither this
nor the headless run can stand in for.
"""

import json
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ACTIVITY = REPO / "domains" / "identity" / "activities" / "draw-the-boundary"
HEADLESS = REPO / "scripts" / "test-draw-the-boundary-run.js"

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
    """Comments discuss the rules; only the code and copy are under test."""
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    return re.sub(r"^\s*//.*$", "", text, flags=re.M)


MARKER_RE = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")


def strip_markers(text):
    return MARKER_RE.sub(lambda m: m.group(2) or m.group(1), text)


def literals(source):
    merged = re.sub(r'"\s*\+\s*\n?\s*"', "", source)
    return [strip_markers(found)
            for found in re.findall(r'"((?:[^"\\]|\\.)*)"', merged)]


def learner_strings(source):
    return " ".join(part for part in literals(source) if len(part) >= 4)


def bracketed(key, source, opener="[", closer="]"):
    start = source.index(key) + len(key)
    depth, i = 0, start - 1
    while i < len(source):
        if source[i] == opener:
            depth += 1
        elif source[i] == closer:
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
notes = re.sub(r"\s+", " ", (ACTIVITY / "teaching-notes.md").read_text(encoding="utf-8"))
meta = json.loads((ACTIVITY / "metadata.json").read_text(encoding="utf-8"))

learner_text = learner_strings(copy_code)
lower = learner_text.lower()

STATE_REGION = bracketed("states: [", copy_code) if "states: [" in copy_code else ""
STATES = [block for block in re.split(r"\n    \{\n", STATE_REGION)
          if "title:" in block]


# ---------------------------------------------------------------------------
# The estate, parsed from the declaration rather than transcribed
# ---------------------------------------------------------------------------

ENTITY_ID_RE = re.compile(r"\bid:\s*\"((?:sys|flow|leg)-[^\"]+)\"")
FIELD_RE = re.compile(r"\b(name|kind|operator|reach|identity|from|to)\s*:\s*\"([^\"]*)\"")


def entity_blocks(source):
    """(id, chunk) for every system, flow and leg, sliced id to id.

    Legs sit two levels inside a flow, so nothing about their indentation is
    fixed. Slicing between ids is what check-scenario.py does for the same
    reason and for the same data.
    """
    marks = [(m.start(), m.group(1)) for m in ENTITY_ID_RE.finditer(source)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(source)
        blocks.append((ident, source[start:end]))
    return blocks


ENTITIES = entity_blocks(copy_code)
SYSTEMS, LEGS = {}, {}
for ident, body in ENTITIES:
    fields = dict(FIELD_RE.findall(body))
    if ident.startswith("sys-"):
        SYSTEMS[ident] = fields
    elif ident.startswith("leg-"):
        LEGS[ident] = fields

INSIDE_SETS = [re.findall(r'"([^"]+)"', m.group(1))
               for m in re.finditer(r"\n      inside:\s*\[([^\]]*)\]", copy_code)]
TARGET_SETS = [re.findall(r'"([^"]+)"', m.group(1))
               for m in re.finditer(r"\n      target:\s*\[([^\]]*)\]", copy_code)]


print("\n=== State progression ===============================================")

TITLES = [re.search(r'\n      title:\s*"([^"]*)"', block).group(1)
          for block in STATES if re.search(r'\n      title:\s*"', block)]

check("eight states are defined", len(STATES) == 8, f"found {len(STATES)}")
check("every state has a title", len(TITLES) == len(STATES), f"{TITLES}")
check("and every title is its own", len(set(TITLES)) == len(TITLES), f"{TITLES}")
for title in TITLES:
    check(f"the title names its own subject: {title!r}",
          not re.match(r"^(?:And|But|So|Now|Then|Also|Next|Again)\b", title) and
          len(title.split()) >= 3,
          "a title that leans on the state before it")

check("the activity declares its interaction as a trust boundary",
      meta["scenario"]["type"] == "trust-boundary")
check("it is an advanced activity in the identity domain",
      meta["difficulty"] == "Advanced" and meta["domain"] == "identity")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate covers the unguided challenge as well as the teaching",
      18 <= meta["estimatedMinutes"] <= 24, f"{meta['estimatedMinutes']}")

# APL-INT-05. One worked example, before anything is asked unaided.
WORKED = [at for at, block in enumerate(STATES) if "\n      worked:" in block]
check("exactly one state carries a worked example", len(WORKED) == 1,
      f"{WORKED}")
check("and it comes before every state that asks for a reading",
      WORKED and all(WORKED[0] < at for at, block in enumerate(STATES)
                     if "\n      tasks:" in block),
      f"worked at {WORKED}")
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[6] and "\n      worked:" not in STATES[6])

# --- what makes it Advanced rather than Intermediate ---------------------
# The challenge used to name the misplaced part and then walk the learner
# through move, run, read. It now states two outcomes and names nothing.
CHALLENGE_TASK_IDS = re.findall(r'\n          id: "(task-[^"]+)"', STATES[6])
check("the challenge asks for outcomes rather than a sequence of steps",
      len(CHALLENGE_TASK_IDS) == 2, f"{CHALLENGE_TASK_IDS}")
check("and it does not say which part is on the wrong side",
      "payments company inside" not in STATES[6])
check("nor how many crossings there are",
      "nothing will tell you which part" in STATES[6].lower())

# Two retrieval items exist that this activity alone cannot answer: a
# boundary drawn correctly can still be crossed by a caller who reached what
# they should not, or by a token carrying the wrong scope.
check("the retrieval reaches outside this activity",
      'id: "ret-reach"' in copy_code and 'id: "ret-scope"' in copy_code)
check("the retrieval says which of its checks come from elsewhere",
      "other Identity" in copy_raw)


print("\n=== The estate =======================================================")

check("seven parts are declared", len(SYSTEMS) == 7, f"{sorted(SYSTEMS)}")
check("nine legs are declared across three flows", len(LEGS) == 9,
      f"{sorted(LEGS)}")
check("every part declares who operates it, how it is reachable and what it "
      "makes a caller prove",
      all(all(field in fields for field in ("name", "kind", "operator",
                                            "reach", "identity"))
          for fields in SYSTEMS.values()),
      f"{[i for i, f in SYSTEMS.items() if len(f) < 5]}")

# THE BOUNDARY IS NOT A PROPERTY OF A SYSTEM. If it ever becomes one, the
# activity is teaching a label rather than a decision.
check("no part declares which side of the boundary it is on",
      not re.search(r'\n        (?:inside|outside|trusted|zone)\s*:', copy_code),
      "a boundary is a claim about a design, not a field on a system")
check("the boundary exists only as the placement each state starts from",
      len(INSIDE_SETS) == 8 and len(TARGET_SETS) == 3,
      f"{len(INSIDE_SETS)} inside, {len(TARGET_SETS)} target")
check("and every id either list names is a part that exists",
      all(ident in SYSTEMS for group in INSIDE_SETS + TARGET_SETS
          for ident in group),
      f"{[i for g in INSIDE_SETS + TARGET_SETS for i in g if i not in SYSTEMS]}")

# THE THREE FACTS, AND THE ROWS THAT MAKE THEM DISAGREE.
private = [i for i, f in SYSTEMS.items() if "private" in f["reach"].lower()]
public = [i for i, f in SYSTEMS.items() if "public" in f["reach"].lower()]
check("at least one part is on a private network", len(private) >= 1)
check("and every one of them still demands evidence",
      all(len(SYSTEMS[i]["identity"]) > 10 and
          not re.search(r"\bnothing\b", SYSTEMS[i]["identity"].lower())
          for i in private),
      f"{[SYSTEMS[i]['identity'] for i in private]}")
check("at least one public endpoint is asked for inside the boundary",
      any(i in group for i in public for group in TARGET_SETS),
      "otherwise the line reads as the edge of the network")
check("every part makes a caller prove something, inside or out",
      all(fields["identity"].strip() for fields in SYSTEMS.values()))

# EVERY LEG CARRIES A CONTROL, INCLUDING THE ONES THAT NEVER CROSS.
LEG_BLOCKS = dict((ident, body) for ident, body in ENTITIES
                  if ident.startswith("leg-"))
for ident, body in sorted(LEG_BLOCKS.items()):
    check(f"{ident} names what protects it",
          re.search(r"\bcontrol\s*:", body) is not None)
    check(f"{ident} names what its crossing has to establish",
          re.search(r"\braises\s*:", body) is not None)
    check(f"{ident} names what an abuse yields",
          re.search(r"\babuse\s*:", body) is not None)

# The one leg that carries the whole anti-misconception.
inside_legs = [i for i, f in LEGS.items()
               if any(f["from"] in group and f["to"] in group
                      for group in TARGET_SETS)]
check("at least one leg has both ends inside a boundary a state asks for",
      len(inside_legs) >= 1, f"{inside_legs}")
check("and it still carries a control",
      all(re.search(r"\bcontrol\s*:", LEG_BLOCKS[i]) for i in inside_legs))

# The party that refuses "outside means untrusted".
outsider = re.search(r'requireTrustedOutsider:\s*"(sys-[^"]+)"', copy_code)
check("a trusted outsider is declared", outsider is not None)
if outsider:
    who = outsider.group(1)
    check("it is a real part", who in SYSTEMS, who)
    check("it is a person rather than a system",
          SYSTEMS[who]["kind"] == "person", SYSTEMS[who].get("kind"))
    check("it is described as staff, so 'outside' cannot read as 'suspect'",
          "staff" in SYSTEMS[who]["operator"].lower(),
          SYSTEMS[who]["operator"])
    check("and no state ever places it inside the line",
          all(who not in group for group in INSIDE_SETS + TARGET_SETS))


print("\n=== Inside is not trusted, outside is not untrusted ==================")

# APL-TEC. The two sentences this activity exists to make unwritable.
for phrase in ["inside is trusted", "inside the boundary is trusted",
               "outside is untrusted", "safe zone",
               "trusted zone", "untrusted zone", "trusted network",
               "inside is safe", "secure zone"]:
    check(f"no learner copy says {phrase!r}", phrase not in lower)
# The misreading is named once, and only in the conditional that refuses it.
check("'everything inside it safe' is only ever said as a counterfactual",
      lower.count("everything inside") ==
      lower.count("if a boundary made everything inside it safe"),
      f"{lower.count('everything inside')} uses")
check("nothing equates being inside with not having to check",
      not re.search(r"inside[^.]{0,40}(?:no need|need not|without)[^.]{0,20}"
                    r"(?:check|prove|authenticat)", lower))
check("the copy says the line marks where the questions change",
      "trust assumptions change" in lower or
      "where the assumptions" in lower or
      "questions change" in lower)
check("and says a crossing does not stop a request",
      "does not stop the request" in lower)
check("the recap says a boundary does not settle whether inside is "
      "trustworthy",
      "trustworthy" in lower and "each step inside still" in lower)

# APL-TEC. Reachability, identity and the boundary, kept apart in the copy too.
check("the glossary says a public endpoint says nothing about who is allowed in",
      "says nothing about who is allowed in" in lower)
check("and that a private network does not answer who is knocking",
      "does not answer who is knocking" in lower)
check("the boundary is defined as a line you draw rather than a thing you own",
      "a line you draw" in lower and
      "not a property any single system carries" in lower)


print("\n=== Reading a boundary, not configuring one ==========================")

# The brief's keep-out list, and the drift this activity is nearest to.
for word in ["firewall", "vpn", "zero trust", "zero-trust", "microsegment",
             "subnet", "vlan", "dmz", "ip address", "port ", "tls version",
             "ingress", "egress", "waf", "proxy rule"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
for product in ["aws", "azure", "amazon", "google cloud", "gcp", "okta",
                "auth0", "keycloak", "cloudflare", "oauth", "saml", "kerberos",
                "ldap"]:
    check(f"no product or protocol named: {product!r}",
          not re.search(rf"\b{re.escape(product)}\b", lower))
for phrase in ["which is better", "best practice", "you should use",
               "you should put", "you should place", "we recommend",
               "the safest", "harden"]:
    check(f"the learner is never told {phrase!r}", phrase not in lower)

check("the note says judging the controls is a different question",
      "not whether it works" in lower)


print("\n=== The vocabulary ===================================================")

TERMS = ["trust boundary", "public endpoint", "private network",
         "security control", "least privilege"]
GLOSSARY = copy_code.split("glossary: {", 1)[1] if "glossary: {" in copy_code else ""
for term in TERMS:
    check(f"{term!r} has a definition", f'"{term}"' in GLOSSARY)

DEFINITIONS = re.findall(r'definition:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
                         GLOSSARY)
DEF_TEXT = [re.sub(r'"\s*\+\s*\n?\s*"', "", d).strip().strip('"')
            for d in DEFINITIONS]
check("every term is defined", len(DEF_TEXT) == len(TERMS),
      f"{len(DEF_TEXT)} definitions for {len(TERMS)} terms")
for text in DEF_TEXT:
    sentences = [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]
    check(f"the definition is at most two sentences: {text[:38]!r}",
          len(sentences) <= 2, f"{len(sentences)} sentences")

KEY_TERM_LISTS = [re.findall(r'"([^"]+)"', match.group(1)) if match else []
                  for match in
                  (re.search(r"keyTerms:\s*\[([^\]]*)\]", block)
                   for block in STATES)]
DEFINED_AT = {}
for at, keys in enumerate(KEY_TERM_LISTS):
    for key in keys:
        DEFINED_AT.setdefault(key, at)
check("every term is introduced on exactly one state",
      sorted(DEFINED_AT) == sorted(TERMS),
      f"{sorted(set(TERMS) - set(DEFINED_AT))}")
check("and no term is introduced twice",
      len([k for keys in KEY_TERM_LISTS for k in keys]) == len(TERMS))
for at, block in enumerate(STATES):
    for key in MARKER_RE.findall(block):
        term = key[0]
        check(f"state {at + 1} does not use {term!r} before it is defined",
              DEFINED_AT.get(term, 99) <= at,
              f"defined on state {DEFINED_AT.get(term, 0) + 1}")

TASK_TEXTS = re.findall(r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
                        copy_code)
check("no task instruction hides anything behind a definition",
      all("[[" not in text for text in TASK_TEXTS), f"{TASK_TEXTS[:1]}")
check("and every task instruction is short",
      all(len(strip_markers(re.sub(r'"\s*\+\s*\n?\s*"', "", text))
              .strip().strip('"').split()) <= 12 for text in TASK_TEXTS),
      f"{[t for t in TASK_TEXTS if len(t.split()) > 12]}")


print("\n=== No answer leakage ================================================")

# The verdict is the consequence of running the flow, never a label the page
# was already showing.
check("a leg says nothing about the boundary until the flow has been run",
      re.search(r"ran\s*\?\s*verdictWord\(leg\)\s*:\s*COPY\.flow\.unrun",
                activity_code) is not None)
check("the crossing chips are drawn only after a run",
      re.search(r"if \(!flowNow\(\) \|\| !ran\)", activity_code) is not None)
check("and the question a crossing raises is withheld until then",
      re.search(r"if \(ran && crosses\(leg\)\) \{", activity_code) is not None)
check("moving a part withdraws the last run rather than leaving it stale",
      re.search(r"function moveSystem\((?:.|\n)*?ran = false",
                activity_code) is not None)
check("no task text names how many crossings there are",
      not any(re.search(r"\btwo\b|\bboth\b|\b2\b", text, re.I)
              for text in TASK_TEXTS),
      f"{[t for t in TASK_TEXTS if re.search(r'two|both', t, re.I)]}")
check("the crossings a state implies are computed, never authored",
      "isInside(leg.from) !== isInside(leg.to)" in activity_code)
check("the order of the retrieval options is authored, not shuffled",
      not re.search(r"sort\(|shuffle|Math\.random", activity_code))

FITS = [len(re.findall(r'fits:\s*true', block))
        for block in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]]
check("there are six retrieval items", len(FITS) == 6, f"{len(FITS)}")
check("each retrieval item has exactly one option that fits",
      FITS and all(count == 1 for count in FITS), f"{FITS}")


print("\n=== Asking looks different from explaining ===========================")

ASKING = re.findall(r'class="([^"]*\btask-block\b[^"]*)"', html)
check("one reusable treatment marks the blocks that ask",
      len([c for c in ASKING if "task-block__label" not in c]) == 3,
      f"{ASKING}")
check("and it is the three places the learner acts",
      all(f'{name} task-block"' in html
          for name in ("tasks", "retrieval", "own-work")))
check("the marker is a word before it is anything else",
      re.search(r'tasks:\s*\{(?:.|\n)*?title:\s*"Task"', copy_code) is not None
      and "titleMany:" in copy_code)
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [body for selector, body in CSS_RULES
            if re.search(rf"\.{re.escape(name)}\b", selector)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0, "no rule names it")
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", body)
                  for body in bodies),
          f"{[b[:50] for b in bodies if 'colour-accent' in b]}")

# The line is the subject, so the line is the strongest mark on the page.
check("the boundary is drawn as an enclosure the other region does not have",
      re.search(r"\.boundary\s*\{[^}]*border:\s*3px dashed "
                r"var\(--colour-accent\)", css, re.S) is not None)
check("and the crossings sit across it rather than beside it",
      re.search(r"\.crossings\s*\{[^}]*margin:\s*calc\(-1 \* var\(--space-3\)",
                css, re.S) is not None)


print("\n=== Read without colour, and without a pointer =======================")

check("the three kinds of part are words on the card",
      re.search(r'kindWords:\s*\{[^}]*person:\s*"Person"', copy_code, re.S)
      is not None)
check("and drawn with different border styles as well",
      re.search(r'\.system\[data-kind="person"\]\s*\{[^}]*border-style:\s*dashed',
                css, re.S) is not None and
      re.search(r'\.system\[data-kind="partner"\]\s*\{[^}]*border-style:\s*double',
                css, re.S) is not None)
check("which side a part is on is a sentence as well as a position",
      "sideInside:" in copy_code and "sideOutside:" in copy_code and
      "COPY.canvas.sideInside : COPY.canvas.sideOutside" in activity_code)
check("a crossing carries a word before it is a chip",
      'crossingWord: "Crosses here"' in copy_code)
check("and an unrun leg says so rather than being blank",
      'unrun: "Not run yet."' in copy_code)
check("every selection mark is a word too",
      all(word in copy_code for word in
          ['selected: "Selected"', 'shown: "Shown for you"',
           'fromEnd: "Sending end"', 'toEnd: "Receiving end"']))
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css and
      re.search(r"forced-colors(?:.|\n)*?\.boundary,", css) is not None)

# APL-ACC. The one spatial action, and its keyboard equivalent.
check("moving a part is a button naming its destination, not a drag",
      'moveIn: "Move inside"' in copy_code and
      'moveOut: "Move outside"' in copy_code and
      "mousedown" not in activity_code and "dragstart" not in activity_code and
      "draggable" not in html)
check("everything selectable is a real button",
      'button.type = "button"' in activity_code and
      'createElement("button")' in activity_code)
check("nothing is ever disabled",
      ".disabled = true" not in activity_code and
      'setAttribute("disabled"' not in activity_code)
check("a control with no job on the current state is absent instead",
      "if (state().movable) {" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The layout ========================================================")

check("nothing in the canvas is given a fixed width",
      re.search(r"\.(?:system|zone__systems|crossings)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None,
      "a fixed pixel width is what overflows a narrow screen")
check("the cards wrap rather than scroll",
      re.search(r"\.zone__systems\s*\{[^}]*flex-wrap:\s*wrap", css, re.S)
      is not None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="draw-the-boundary"\] \[hidden\]\[hidden\]',
                css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.boundary-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0",
                css, re.S) is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.boundary-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the canvas",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["nested boxes", "trace", "swimlane", "workbench"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and it says why two regions and a line were chosen instead",
      "by POSITION" in html or "by position" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "WHY TWO REGIONS AND A LINE" in activity_raw and
      "Rejected:" in activity_raw)
check("including why no connector lines are drawn",
      "connector" in html.lower() and "connector" in activity_raw.lower())


print("\n=== The note the learner takes away ==================================")

check("the metadata declares an artefact",
      "artefact" in meta and meta["artefact"].get("name"))
check("and says the note carries only the learner's own reading",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a crossing the learner selected themselves is recorded",
      'if (selection.source === "learner") { record(); }' in activity_code and
      "if (!crosses(leg)) { return; }" in activity_code)
check("a leg that does not cross is never recorded as a crossing",
      re.search(r"function record\(\)(?:.|\n)*?if \(!crosses\(leg\)\)",
                activity_code) is not None)
check("and the note says what it is a simplification of",
      "artefactNote:" in copy_code and "invented example, simplified" in lower)
check("the simplification is on the page as well as in the note",
      "An invented estate" in learner_text)


print("\n=== Nothing simulated, nothing scored ================================")

check("modelNotes records what is computed and what is not",
      "modelNotes" in meta and "nothing is measured" in meta["modelNotes"].lower())
check("and names the one thing that is computed",
      "computed" in meta["modelNotes"].lower())
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval", activity_code))
for word in ["score", "you got", "well done", "congratulations", "points",
             "out of 4", "your mark"]:
    check(f"nothing says {word!r}", word not in lower)
check("no total is computed anywhere in the behaviour",
      not re.search(r"\bscore\b|\bcorrectCount\b|\btally\b", activity_code))
check("accessibilityNotes covers colour, the keyboard and the narrow width",
      all(word in meta["accessibilityNotes"].lower()
          for word in ["colour", "keyboard", "320px"]))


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
check("they name inside-is-trusted as the misconception to watch for",
      "inside the boundary is trusted" in notes.lower())
check("and they say the boundary is not the network edge",
      "network edge" in notes.lower())
check("no facilitator material is on the learner page",
      "from the front" not in lower and "debrief" not in lower)


print("\n=== The activity, run ================================================")

node = shutil.which("node") or shutil.which("nodejs")
if not node:
    print("  SKIP  headless run (node not found — run it to check behaviour)")
else:
    finished = subprocess.run([node, str(HEADLESS)],
                              capture_output=True, text=True)
    tail = [line for line in finished.stdout.splitlines() if "passed," in line]
    check("the headless run passes", finished.returncode == 0,
          finished.stdout[-3000:] + finished.stderr[-400:])
    if tail:
        print(f"        {tail[-1].strip()}")


print("\n=== What only an engine can tell us ==================================")

SMOKE = REPO / "scripts" / "browser-smoke.py"
PAGE = ACTIVITY / "index.html"

opening = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--visible", '[data-hook="canvas"]',
     "--visible", '[data-hook="outside"]',
     "--visible", '[data-hook="inside"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--visible", '[data-hook="objectives"]',
     "--hidden", '[data-hook="flow"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="found"]',
     "--hidden", '[data-hook="readout-body"]',
     "--hidden", '[data-hook="principle"]',
     "--hidden", '[data-hook="hint"]',
     "--forbid", "button[disabled]",
     "--forbid", "input[disabled]",
     "--forbid", "[data-move]",
     "--forbid", ".crossing",
     "--forbid", ".task-block:not([hidden])",
     "--present", ".system", "--count", "7",
     "--present", ".zone--inside .system", "--count", "0"],
    capture_output=True, text=True)
if "SKIP" in opening.stdout:
    print("  SKIP  browser smoke test (no browser found — the cascade is "
          "unchecked here)")
else:
    check("the opening state renders as intended in a real browser",
          opening.returncode == 0, opening.stdout.strip())
    for line in opening.stdout.strip().splitlines():
        print("      " + line.strip())

# THE NARROW ONE. The cards wrap rather than scroll, so nothing here should
# push the page sideways. The engine's headless window floors at about 500 CSS
# px, so this exercises the single-column regime the layout enters below 62rem
# rather than 320 exactly, and 320px itself is a manual check.
narrow = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--present", ".system", "--count", "7"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the canvas on a narrow screen does not push the page sideways",
          narrow.returncode == 0, narrow.stdout.strip())
    for line in narrow.stdout.strip().splitlines():
        print("      " + line.strip())

# THE WIDE ONE, with the boundary drawn and a flow run, so the line, the
# crossings and the readout are all on screen when the width is measured.
wide = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "1400", "--no-overflow", "--settle-ms", "900",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--visible", '[data-hook="flow"]',
     "--visible", '[data-hook="readout-body"]',
     "--visible", '[data-hook="principle"]',
     "--present", ".crossing", "--count", "1",
     "--present", ".zone--inside .system", "--count", "4",
     "--present", "[data-move]", "--count", "0"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked crossing on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
