#!/usr/bin/env python3
"""Regression tests for the teaching shape of Follow one order.

    python scripts/test-follow-one-order.py

The deterministic checks already prove the activity builds, exports and links.
They cannot tell whether it still teaches. These tests hold the instructional
decisions in place, because those are exactly what erodes under later editing:

  * the first interface is DEMONSTRATED, never asked for;
  * support reduces between the two choice states;
  * a choice that does not fit gets a technical reason, not a mark;
  * the picture and the visible trace change in one call;
  * the artefact records the trace and invents no learner state;
  * only four systems and four terms appear, and none of the later concepts.

This reads the source rather than running it. Nothing here needs a DOM, which
is the point: it runs on every build in a repository with no browser.
"""

import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ACTIVITY = REPO / "domains" / "systems" / "activities" / "follow-one-order"
COMPONENT = REPO / "components" / "estate-diagram.js"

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


def learner_strings(source):
    """Every string literal the learner can see, with concatenation joined.

    copy.js wraps long sentences across lines with `+`, so a phrase routinely
    spans two literals. Joining them first is the difference between testing
    the copy and testing the line breaks.
    """
    merged = re.sub(r'"\s*\+\s*"', "", source)
    found = re.findall(r'"((?:[^"\\]|\\.)*)"', merged)
    return " ".join(part for part in found if len(part) >= 4)


copy_source = (ACTIVITY / "copy.js").read_text(encoding="utf-8")
copy_code = strip_comments(copy_source)
activity_code = strip_comments((ACTIVITY / "activity.js").read_text(encoding="utf-8"))
component_code = strip_comments(COMPONENT.read_text(encoding="utf-8"))
meta = json.loads((ACTIVITY / "metadata.json").read_text(encoding="utf-8"))
estate = json.loads((REPO / "data" / "estates" / "retail-reference.json").read_text(encoding="utf-8"))

#: Everything the learner can read, concatenation joined.
learner_text = learner_strings(copy_code)
lower = learner_text.lower()

#: The state blocks, in source order. Each runs from one `signal:` to the next.
STATE_BLOCKS = re.split(r"\n    \{\n", copy_code.split("states: [", 1)[1]) \
    if "states: [" in copy_code else []
STATES = [block for block in STATE_BLOCKS if "title:" in block]


print("\n=== State progression ===============================================")

check("eight states are defined", len(STATES) == 8, f"found {len(STATES)}")

# Counted inside the states array only: COPY carries a page title too.
titles = [block for block in STATES if re.search(r'title:\s*"', block)]
check("every state has a title", len(titles) == 8, f"found {len(titles)}")

check("the activity declares its flow as a hop graph",
      meta["scenario"]["type"] == "hop-graph")

check("progress is shown to the learner", "progress:" in copy_code)


print("\n=== Worked example before practice ==================================")

# State 3 is the first interface. It must demonstrate, not ask.
worked = STATES[2]
check("state 3 demonstrates the first interface", "after:" in worked)
check("state 3 asks the learner nothing", "choices:" not in worked)
check("state 3 offers a demonstration control",
      re.search(r'action:\s*"Show me"', worked) is not None)

# State 1 and 2 must not ask either: the grammar is not yet established.
check("no state before the demonstration asks a question",
      "choices:" not in STATES[0] and "choices:" not in STATES[1])


print("\n=== Support reduces =================================================")

guided, independent = STATES[3], STATES[5]
check("state 4 is a choice", "choices:" in guided)
check("state 4 offers a hint", "hint:" in guided)
check("state 6 is a choice", "choices:" in independent)
check("state 6 withdraws the hint", "hint:" not in independent,
      "the support has not been withdrawn")


print("\n=== Feedback is technical, never a mark ============================")

feedback_blocks = re.findall(r'feedback:(.*?)(?=\n\s*\}|\n\s*"?[a-z]+:)',
                            copy_code, re.S)
feedbacks = [learner_strings(block) for block in feedback_blocks]
joined = " ".join(feedbacks).lower()
check("every choice carries feedback", len(feedbacks) >= 6, f"found {len(feedbacks)}")
for word in ("wrong", "incorrect", "well done", "try again"):
    check(f"feedback never says {word!r}", word not in joined)
check("a rejected choice states a responsibility",
      joined.count("does not take payments") >= 2 or joined.count("in this estate") >= 2)
check("a rejected choice invites another attempt",
      joined.count("choose again") >= 4)


print("\n=== Diagram and trace change together ==============================")

render_body = re.search(r"function render\(\) \{(.*?)\n    \}", component_code, re.S)
check("the component has a single render path", render_body is not None)
if render_body:
    body = render_body.group(1)
    check("render draws and tabulates in one call",
          "draw()" in body and "tabulate()" in body)
def method_body(name):
    """The body of an api method, up to the next method at the same indent."""
    match = re.search(rf"{name}: function[^\n]*\n(.*?)\n      \}}", component_code, re.S)
    return match.group(1) if match else ""

check("add() goes through render()", "render()" in method_body("add"))
check("reset() goes through render()", "render()" in method_body("reset"))


print("\n=== Deterministic reset ============================================")

reset_body = re.search(r"shell\.onReset\(function \(\) \{(.*?)\n    \}\);",
                       activity_code, re.S)
check("the activity registers a reset", reset_body is not None)
if reset_body:
    body = reset_body.group(1)
    check("reset returns to the first state", "index = 0" in body)
    check("reset clears the answered flag", "settled = false" in body)
    check("reset empties the diagram", "diagram.reset()" in body)


print("\n=== Labels are never truncated =====================================")

check("the component contains no label truncation",
      "slice(0," not in component_code and "…" not in component_code)

used = re.findall(r'\{ id: "(sys-[a-z-]+)" \}', copy_code)
by_id = {s["id"]: s for s in estate["systems"]}
check("the activity uses exactly four systems", len(used) == 4, f"used {used}")
for identifier in used:
    system = by_id.get(identifier, {})
    name = system.get("name", "")
    check(f"{identifier} has a name that fits a node ({len(name)} chars)",
          0 < len(name) <= 22, name)


print("\n=== Two copies stay independent ====================================")

check("no id lookups in the component", "getElementById" not in component_code)
check("no id lookups in the activity", "getElementById" not in activity_code)
check("per-instance queries are root-scoped",
      component_code.count("root.querySelector") >= 4)
check("per-instance state is held per root", "root.aplEstateDiagram" in component_code)
check("the activity finds elements through the shell",
      activity_code.count("shell.$(") >= 10)


print("\n=== The artefact records, and invents nothing =======================")

artefact = re.search(r"ArtefactExport\.register\((.*?)\n    \}\);", activity_code, re.S)
check("an artefact is registered", artefact is not None)
if artefact:
    body = artefact.group(1)
    check("the artefact is built from the trace", "diagram.trace()" in body)
    check("the artefact is built from the taught terms", "terms" in body)
    check("the artefact reads no input field",
          "input" not in body and ".value" not in body)
    check("the artefact refuses before the trace is finished", "ready: false" in body)
check("the artefact disclaims being a complete document",
      "not a complete architecture document" in lower)


print("\n=== Scope: four terms, and none of the later concepts ==============")

for term in ("system", "responsibility", "interface", "dependency"):
    check(f"the activity teaches {term!r}", term in lower)

# One term for one concept: an interface is never renamed.
for synonym in ("connection", "channel", "link between", "pipe"):
    check(f"{synonym!r} is not used for an interface", synonym not in lower)

LATER = [
    "kubernetes", "microservice", "oauth", "openid", "saml", "queue",
    "event-driven", "eventual consistency", "system of record", "idempot",
    "container", "decision record", "topology", "servicenow", "dynamics",
    "salesforce",
]
for concept in LATER:
    check(f"{concept!r} is not taught here", concept not in lower)

for acronym in ("REST", "SOAP", "CRM", "ERP", "SAP", "ADR"):
    check(f"{acronym} is not taught here",
          re.search(rf"\b{acronym}\b", learner_text) is None)


print("\n=== The consequence is architectural, not a business rule ==========")

for phrase in ("unpaid", "business rule", "policy", "not allowed", "must not ship"):
    check(f"{phrase!r} does not appear", phrase not in lower)
check("the consequence is that an interface is not reached",
      "never uses the interface" in lower)
check("the consequence names the dependency", "depends on" in lower)


print("\n=== Estate claims stay scoped to this estate =======================")

check("ownership claims are scoped", lower.count("in this estate") >= 3,
      f"found {lower.count('in this estate')}")
check("the recap denies a universal rule", "can divide the same work" in lower)


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
