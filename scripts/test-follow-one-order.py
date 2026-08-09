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
import shutil
import subprocess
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


print("\n=== Signals are markers, not sentences =============================")

#: The `signal:` value of each state, in order. None where a state has none.
SIGNALS = []
for block in STATES:
    match = re.search(r'signal:\s*(null|"((?:[^"\\]|\\.)*)")', block)
    SIGNALS.append(None if not match or match.group(1) == "null" else match.group(2))

named_concepts = [s for s in SIGNALS if s]
check("some states name the concept they introduce", len(named_concepts) >= 3,
      f"found {named_concepts}")
for signal in named_concepts:
    check(f"{signal!r} is a marker, not a sentence",
          len(signal.split()) <= 3 and "." not in signal)

# A label on every state is a formula, and a formula stops being read.
check("states that introduce no concept carry no signal",
      any(s is None for s in SIGNALS), f"found {SIGNALS}")
check("the recap carries no signal", SIGNALS[-1] is None)


print("\n=== The page lead does not restate the opening state ===============")

def runs(text, size=5):
    """Every `size`-word run in a piece of copy, lowercased."""
    words = re.findall(r"[a-z']+", text.lower())
    return {" ".join(words[i:i + size]) for i in range(len(words) - size + 1)}

lead_match = re.search(r"lead:\s*\n?\s*((?:\s*\"(?:[^\"\\]|\\.)*\"\s*\+?)+)", copy_code)
lead_text = learner_strings(lead_match.group(1)) if lead_match else ""
opening = learner_strings(STATES[0])
shared = runs(lead_text) & runs(opening)
check("the lead is not the opening state written twice", not shared,
      f"shared wording: {sorted(shared)[:3]}")
check("the lead is short", 0 < len(lead_text.split()) <= 20,
      f"{len(lead_text.split())} words")


print("\n=== The sequence ends, and says so =================================")

finish = re.search(r'finishLabel:\s*"([^"]*)"', copy_code)
carry_on = re.search(r'continueLabel:\s*"([^"]*)"', copy_code)
check("a finish label is defined", finish is not None)
check("it differs from the continue label",
      finish and carry_on and finish.group(1) != carry_on.group(1),
      f"both say {finish.group(1)!r}" if finish and carry_on else "")
check("it is used for the control that leads into the recap",
      "COPY.finishLabel" in activity_code and
      "COPY.states.length - 2" in activity_code)
check("the recap offers no further teaching control", "action:" not in STATES[-1])


print("\n=== The export waits its turn ======================================")

check("the artefact block declares a phase", 'data-phase="pending"' in
      (ACTIVITY / "activity.html").read_text(encoding="utf-8"))
check("the activity moves the artefact to its ready phase",
      '"ready" : "pending"' in activity_code or "ready ? " in activity_code)
check("the artefact has a quiet lead for the states before the recap",
      "artefactLeadPending" in copy_code)
check("the export is de-emphasised rather than removed",
      'data-phase="pending"' in (ACTIVITY / "activity.css").read_text(encoding="utf-8"))
# Hiding it would be the easy fix and the wrong one: artefact-export.js
# answers an early press with a reason, and that reason is worth meeting.
check("the export is never hidden from the learner",
      "artefactNotReady" in activity_code)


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


def blocks_for(key, source):
    """The raw text of each `key: {…}`, brace-matched rather than guessed."""
    found = []
    for match in re.finditer(rf"\b{key}:\s*\{{", source):
        depth, i = 0, match.end() - 1
        while i < len(source):
            if source[i] == "{":
                depth += 1
            elif source[i] == "}":
                depth -= 1
                if depth == 0:
                    found.append(source[match.end():i])
                    break
            i += 1
    return found


feedback_blocks = blocks_for("feedback", copy_code)
feedbacks = [learner_strings(block) for block in feedback_blocks]
joined = " ".join(feedbacks).lower()
check("every choice carries feedback", len(feedback_blocks) >= 6,
      f"found {len(feedback_blocks)}")
for word in ("wrong", "incorrect", "well done", "try again"):
    check(f"feedback never says {word!r}", word not in joined)
check("a rejected choice states a responsibility",
      joined.count("does not take payments") >= 2 or joined.count("in this estate") >= 2)
# The wording changed from "Choose again" to "Try another system" in the
# feedback rewrite. What is under test is that the question is handed back,
# not which of the two sentences does it.
check("a rejected choice invites another attempt",
      joined.count("try another system") + joined.count("choose again") >= 4,
      f"found {joined.count('try another system')} + {joined.count('choose again')}")


print("\n=== What happened, then why ========================================")

# Every feedback leads with a cue, so the outcome is legible before the
# reasoning. A feedback that is only an explanation is the state this pass
# was fixing: technically correct and visually indistinguishable.
check("every feedback leads with a cue",
      all("cue:" in block for block in feedback_blocks),
      f"{sum('cue:' not in b for b in feedback_blocks)} without one")
check("every feedback explains itself",
      all("body:" in block for block in feedback_blocks))

cues = [re.search(r'cue:\s*"([^"]*)"', block) for block in feedback_blocks]
cues = [match.group(1) for match in cues if match]
check("a choice that does not fit says so in words",
      cues.count("Not this system") >= 4, f"found {cues}")
# "Payment provider", not "Correct" — the cue is meant to say what the estate
# did, which is the thing worth remembering afterwards.
check("a choice that fits reports a result rather than a verdict",
      not any(cue in ("Correct", "Right", "Well done", "Yes") for cue in cues),
      f"found {cues}")

# The tone attribute has to be one the stylesheet actually defines, or the
# feedback box silently renders identically whatever happened. That was the
# defect: activity.js passed "affirm" and "neutral", which match no rule.
kit = (REPO / "components" / "activity-kit.css").read_text(encoding="utf-8")
defined_tones = set(re.findall(r'\.feedback\[data-tone="([a-z]+)"\]', kit))
used_tones = set(re.findall(r'say\([^)]*?"([a-z]+)"\s*\)', activity_code))
check("every feedback tone is one the stylesheet defines",
      used_tones <= defined_tones,
      f"used {sorted(used_tones)}, defined {sorted(defined_tones)}")

check("a correct choice and a rejected one get different tones",
      '"good"' in activity_code and '"warn"' in activity_code)


print("\n=== The state is not carried by colour alone =======================")

check("an answered choice is marked on the control itself",
      'setAttribute("data-state"' in activity_code)
check("the mark has a text equivalent",
      "visually-hidden" in activity_code and "COPY.marks" in activity_code)
check("both marks carry a glyph and a label",
      all(key in copy_code for key in ("glyph:", "label:")))
check("the correct state changes the border weight, not only its colour",
      "box-shadow: inset 0 0 0 2px var(--tone-affirm)" in kit)
check("the rejected state changes the border style, not only its colour",
      re.search(r'button\[data-state="rejected"\]\s*\{[^}]*border-style:\s*dashed', kit)
      is not None)
check("the marks survive forced colours",
      re.search(r'forced-colors[^}]*\}[^@]*?button\[data-state="correct"\]', kit, re.S)
      is not None or 'button[data-state="correct"] {\n    border: 3px solid ButtonText'
      in kit)

# The consequence state gets the same treatment: each option is labelled with
# what the trace does, without being compared to what the learner ticked.
check("each consequence option declares its outcome", copy_code.count("outcome:") >= 3)
check("the consequence marks each option when it resolves",
      'setAttribute("data-outcome"' in activity_code)
check("the consequence still does not score the learner",
      "score" not in activity_code.lower() and "correctCount" not in activity_code)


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


print("\n=== A rejected choice keeps the learner's place ====================")

# A disabled element cannot hold focus, so disabling the button the learner
# has just pressed blurs it and browsers drop focus to <body>. On a question
# that stays open that is the worst possible place to put a keyboard learner:
# the systems they have not tried yet are a full page of tabbing behind them.
# aria-disabled says the same thing to assistive technology and leaves the
# focus ring on the control they pressed.
answer_body = re.search(r"function answer\(choice, button\) \{(.*?)\n    \}",
                        activity_code, re.S)
check("the activity answers a choice", answer_body is not None)
if answer_body:
    body = answer_body.group(1)
    rejected = body.split("if (!choice.correct)")[-1].split("return;")[0]
    check("a rejected choice does not blur itself",
          "button.disabled" not in rejected, rejected.strip())
    check("a rejected choice is taken out of play for assistive technology",
          'aria-disabled", "true"' in rejected, rejected.strip())
    check("a second press of a rejected choice is ignored",
          'aria-disabled") === "true"' in body)


print("\n=== Labels are never truncated =====================================")

# Narrowed from "no slice(0, anywhere" to what the check has always been
# about: a system NAME must never be shortened to fit a box. The geometry
# router slices a path, which is not a label and never was in scope.
check("the component contains no label truncation",
      "…" not in component_code and
      re.search(r"(name|label|category|text)\w*\s*\.\s*slice\(", component_code)
      is None)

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


print("\n=== The learner is told what they will learn =======================")

html = (ACTIVITY / "activity.html").read_text(encoding="utf-8")
objectives = blocks_for("objectives", copy_code)
check("the activity states its objectives", len(objectives) == 1)
if objectives:
    listed = re.search(r"items:\s*\[(.*?)\]", objectives[0], re.S)
    bullets = re.findall(r'"((?:[^"\\]|\\.)*)"', listed.group(1)) if listed else []
    check("there are four of them", len(bullets) == 4, f"found {len(bullets)}")
    check("each is something the learner can do",
          all(re.match(r"(identify|recognise|explain|trace|describe|name)\b", b)
              for b in bullets), f"found {bullets}")
    check("the box stays compact",
          sum(len(b.split()) for b in bullets) <= 45,
          f"{sum(len(b.split()) for b in bullets)} words")
check("the objectives box is in the markup", 'data-hook="objectives"' in html)
check("it is hidden until it is filled",
      re.search(r'data-hook="objectives"[^>]*hidden', html, re.S) is not None)

# Stated once. A state that lists the four terms again is the repetition this
# box was added to replace, not a second helping of it.
check("the opening state does not list the terms again",
      "four terms" not in learner_strings(STATES[0]).lower(),
      learner_strings(STATES[0]))


print("\n=== Push and pull belong to the integration activity ===============")

# Not in LATER below, because these two need the word-boundary check: "pull"
# is a substring of nothing here, but "push" would match a stray "pushes".
for term in ("push", "pull", "polling", "poll", "webhook"):
    check(f"{term!r} is not taught here",
          re.search(rf"\b{term}", learner_text, re.I) is None)
check("the teaching notes record where push versus pull is taught",
      "Pick the pipe" in (ACTIVITY / "teaching-notes.md").read_text(encoding="utf-8"))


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


print("\n=== Connector geometry =============================================")

# The routing and the arrowhead are geometry, and geometry is worth checking
# by evaluating rather than by reading. scripts/test-estate-geometry.js loads
# the real component and asserts the properties that a straight-line connector
# violated. It needs node, which the Python checks deliberately do not depend
# on, so a machine without it is told what was skipped rather than passed.
GEOMETRY = REPO / "scripts" / "test-estate-geometry.js"
node = shutil.which("node") or shutil.which("nodejs")
if not node:
    print("  SKIP  connector geometry (node not found — run it to check the "
          "arrowheads)")
else:
    finished = subprocess.run([node, str(GEOMETRY)], capture_output=True, text=True)
    tail = [line for line in finished.stdout.splitlines() if "passed," in line]
    check("the connector geometry tests pass", finished.returncode == 0,
          finished.stdout[-800:] + finished.stderr[-400:])
    if tail:
        print(f"        {tail[-1].strip()}")


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
