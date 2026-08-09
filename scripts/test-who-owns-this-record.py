#!/usr/bin/env python3
"""Regression tests for the teaching shape of Who owns this record?

    python scripts/test-who-owns-this-record.py

check-scenario.py already proves the attribute graph is coherent: no system is
authoritative for a fact it does not hold, every id resolves, and authority
actually moves. These tests hold the INSTRUCTIONAL decisions in place, which is
a different question and the one that erodes under later editing:

  * the worked example is demonstrated, never asked;
  * support reduces between the two choice states;
  * the majority value is deliberately not the authoritative one;
  * state six is cause and effect, not a fourth multiple-choice question;
  * a copy is never explained by a mechanism this activity does not teach;
  * the control into the recap says Finish;
  * the artefact records the estate's facts and invents no learner state.

This reads the source rather than running it. Nothing here needs a DOM, which
is the point: it runs on every build in a repository with no browser.
"""

import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ACTIVITY = REPO / "domains" / "data" / "activities" / "who-owns-this-record"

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
    """Every string literal the learner can see, with concatenation joined."""
    merged = re.sub(r'"\s*\+\s*"', "", source)
    found = re.findall(r'"((?:[^"\\]|\\.)*)"', merged)
    return " ".join(part for part in found if len(part) >= 4)


def choices_in(state_block):
    """Each choice object in a state, as (system id, source text)."""
    if "choices:" not in state_block:
        return []
    body = state_block.split("choices:", 1)[1].split("principle:", 1)[0]
    marks = list(re.finditer(r'id:\s*"(sys-[a-z-]+)"', body))
    found = []
    for position, mark in enumerate(marks):
        end = marks[position + 1].start() if position + 1 < len(marks) else len(body)
        found.append((mark.group(1), body[mark.start():end]))
    return found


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


copy_code = strip_comments((ACTIVITY / "copy.js").read_text(encoding="utf-8"))
activity_code = strip_comments((ACTIVITY / "activity.js").read_text(encoding="utf-8"))
html = (ACTIVITY / "activity.html").read_text(encoding="utf-8")
css = (ACTIVITY / "activity.css").read_text(encoding="utf-8")
notes = (ACTIVITY / "teaching-notes.md").read_text(encoding="utf-8")
meta = json.loads((ACTIVITY / "metadata.json").read_text(encoding="utf-8"))
estate = json.loads((REPO / "data" / "estates" / "retail-reference.json")
                    .read_text(encoding="utf-8"))

learner_text = learner_strings(copy_code)
lower = learner_text.lower()

STATE_BLOCKS = re.split(r"\n    \{\n", copy_code.split("states: [", 1)[1]) \
    if "states: [" in copy_code else []
STATES = [block for block in STATE_BLOCKS if "title:" in block]


print("\n=== State progression ===============================================")

check("seven states are defined", len(STATES) == 7, f"found {len(STATES)}")
check("every state has a title",
      len([b for b in STATES if re.search(r'title:\s*"', b)]) == 7)
check("the activity declares its facts as an attribute graph",
      meta["scenario"]["type"] == "attribute-authority")
check("progress is shown to the learner", "progress:" in copy_code)

# Seven, not eight. The principle is the resolution of the second practice
# rather than a state of its own — see the header of copy.js.
check("the principle is attached to a practice state, not given its own",
      any("principle:" in block and "choices:" in block for block in STATES),
      "the principle has drifted into a state of its own")


print("\n=== Worked example before practice ==================================")

worked = STATES[2]
check("state 3 demonstrates the worked example", "after:" in worked)
check("state 3 asks the learner nothing", "choices:" not in worked)
check("no state before the demonstration asks a question",
      "choices:" not in STATES[0] and "choices:" not in STATES[1])


print("\n=== Support reduces =================================================")

guided, independent = STATES[3], STATES[4]
check("state 4 is a choice", "choices:" in guided)
check("state 4 offers a hint", "hint:" in guided)
check("state 5 is a choice", "choices:" in independent)
check("state 5 withdraws the hint", "hint:" not in independent,
      "the support has not been withdrawn")


print("\n=== Authority is not a vote ========================================")

# The worked example must not be winnable by counting. Two systems hold the
# same value and the authoritative one is neither of them; a learner who
# leaves believing the majority value is right has learned something false.
attributes = re.search(r"var ATTRIBUTES = \[(.*?)\n\];", copy_code, re.S)
check("the attributes are defined", attributes is not None)
if attributes:
    email = re.search(r'id:\s*"attr-email".*?(?=\{\s*\n\s*id:\s*"attr-|$)',
                      attributes.group(1), re.S).group(0)
    values = re.findall(r'system:\s*"(sys-[^"]+)",\s*value:\s*"([^"]*)"', email)
    owner = re.search(r'authoritative:\s*"([^"]+)"', email).group(1)
    counts = {}
    for _, value in values:
        counts[value] = counts.get(value, 0) + 1
    held_by_owner = dict((s, v) for s, v in values).get(owner)
    check("the authoritative value is held by exactly one system",
          counts.get(held_by_owner) == 1, f"{counts}")
    check("some other value is held by more systems",
          max(counts.values()) > 1, f"{counts}")

check("the copy says so in words",
      "authority follows responsibility, not agreement" in lower)


print("\n=== State six is cause and effect ==================================")

consequence = STATES[5]
check("state six uses the lineage view", "lineage: true" in consequence)
check("state six is triggered by the learner", "action:" in consequence)
check("its action is the change itself",
      re.search(r'action:\s*"[^"]*changes her email"', consequence) is not None)
check("the change has a consequence to explain", "after:" in consequence)
check("and a source to choose afterwards", "choices:" in consequence)

# The three phases have to happen in that order. Choices rendered before the
# demonstration would put the question before the thing it is about.
check("choices are held back until the demonstration has run",
      "current.choices && !current.after" in activity_code)
check("the demonstration runs once", "demonstrated" in activity_code)

# The divergence has to be the learner's doing. Drawing the addresses when the
# state opens would put the disagreement on screen before the action that
# causes it, and leave a before-and-after the learner never triggered.
check("no value is on screen before the learner triggers the change",
      re.search(r"if \(changed\) \{\s*\n\s*value\.textContent", activity_code)
      is not None,
      "the lineage draws its values on arrival")
check("the card says why there is no value yet", "holdsPending" in copy_code)

check("only the authoritative source moves", "updatedValue" in copy_code)
check("the copies are read as what they last received",
      "holdsNow" in activity_code)
check("what each system holds is labelled after the change",
      "changeMarks" in copy_code and "Unchanged" in learner_text)
check("the delivered value is labelled current or stale",
      "Stale value" in learner_text and "Current value" in learner_text)

# Choosing a copy has to DELIVER the old address rather than refuse. The
# consequence is the teaching; blocking it would make this a quiz again.
check("a copy can actually be selected",
      "renderLineageChoices" in activity_code)
check("the consumer shows what it received",
      "drawConsumer" in activity_code and "sends:" in copy_code)
check("choosing a copy leaves the question open",
      lower.count("try another source") >= 2,
      f"found {lower.count('try another source')}")


print("\n=== The mechanism is not taught here ===============================")

# It is fine to say a system has a copy. It is not this activity's job to say
# how the copy got there — that is the integration and data-movement work.
MECHANISMS = [
    "etl", "change data capture", "cdc", "replication", "replicate",
    "event stream", "streaming", "queue", "broker", "ipaas", "api gateway",
    "eventual consistency", "sync", "synchronis", "synchroniz", "batch job",
    "nightly", "webhook", "polling", "poll", "push", "pull", "pipeline",
    # An extract is a mechanism too. "As old as its last extract" reads as
    # harmless shorthand and is not: it tells the learner HOW the copy got
    # there, which this activity deliberately does not teach.
    "extract",
]
for term in MECHANISMS:
    check(f"{term!r} is not taught here",
          re.search(rf"\b{term}", learner_text, re.I) is None)

check("the teaching notes say where mechanisms are taught",
      "integration" in notes.lower() and "Pick the pipe" in notes)


print("\n=== Feedback: what happened, then why ==============================")

feedback_blocks = blocks_for("feedback", copy_code)
check("every choice carries feedback", len(feedback_blocks) >= 9,
      f"found {len(feedback_blocks)}")
check("every feedback leads with a cue",
      all("cue:" in block for block in feedback_blocks))
check("every feedback explains itself",
      all("body:" in block for block in feedback_blocks))

joined = " ".join(learner_strings(b) for b in feedback_blocks).lower()
for word in ("wrong", "incorrect", "well done", "try again"):
    check(f"feedback never says {word!r}", word not in joined)

cues = [m.group(1) for m in
        (re.search(r'cue:\s*"([^"]*)"', b) for b in feedback_blocks) if m]
check("a cue reports a result rather than a verdict",
      not any(c in ("Correct", "Right", "Well done", "Yes") for c in cues),
      f"found {cues}")

# A rejection has to say where authority actually sits and why, scoped to
# this estate. "Not this system" plus a fact about the system that was chosen
# leaves the learner knowing what is not the source and nothing about what is.
RESPONSIBILITY = re.compile(r"\bown(s|ed)?\b", re.I)
rejections = 0
for position, state_block in enumerate(STATES):
    for identifier, choice in choices_in(state_block):
        if "correct: true" in choice:
            continue
        rejections += 1
        said = learner_strings(choice).lower()
        check(f"state {position + 1}: the {identifier} rejection names a responsibility",
              RESPONSIBILITY.search(said) is not None,
              "it says what is not the source and nothing about what is")
        check(f"state {position + 1}: the {identifier} rejection is scoped to this estate",
              "in this estate" in said,
              "the responsibility claim reads as generally true")
check("every state with a question has rejections to explain", rejections == 6,
      f"found {rejections}")

kit = (REPO / "components" / "activity-kit.css").read_text(encoding="utf-8")
defined_tones = set(re.findall(r'\.feedback\[data-tone="([a-z]+)"\]', kit))
used_tones = set(re.findall(r'block\([^)]*?"([a-z]+)"\s*\)', activity_code))
check("every feedback tone is one the stylesheet defines",
      used_tones <= defined_tones,
      f"used {sorted(used_tones)}, defined {sorted(defined_tones)}")


print("\n=== No state is carried by colour alone ============================")

check("an answered control is marked on the control itself",
      'setAttribute("data-state"' in activity_code)
check("the mark has a text equivalent",
      "visually-hidden" in activity_code and "COPY.marks" in activity_code)
check("table cell state is a word in the cell", "cellStates" in copy_code)
check("lineage state is a word on the card",
      "lineage__change" in activity_code and "lineage__verdict" in activity_code)
check("the connectors are hidden from assistive technology",
      re.search(r'lineage__arrow[\s\S]{0,200}?aria-hidden', activity_code)
      is not None)
check("the correct state changes border weight, not only colour",
      "box-shadow: inset 0 0 0 2px var(--tone-affirm)" in css)
check("the rejected state changes border style, not only colour",
      re.search(r'\[data-state="rejected"\]\s*\{[^}]*border-style:\s*dashed', css)
      is not None)
check("forced colours is handled", css.count("forced-colors: active") >= 2)


print("\n=== The sequence ends, and says so =================================")

finish = re.search(r'finishLabel:\s*"([^"]*)"', copy_code)
carry_on = re.search(r'continueLabel:\s*"([^"]*)"', copy_code)
check("a finish label is defined", finish is not None)
# Defining it and setting it to "Continue" would satisfy every structural
# check while changing nothing the learner sees.
check("it differs from the continue label",
      finish and carry_on and finish.group(1) != carry_on.group(1),
      f"both say {finish.group(1)!r}" if finish and carry_on else "")
check("it says the sequence is over",
      finish and finish.group(1).lower().startswith("finish"),
      f"says {finish.group(1)!r}" if finish else "")
check("it is used for the control that leads into the recap",
      "COPY.finishLabel" in activity_code and
      "COPY.states.length - 2" in activity_code)
check("the recap offers no further teaching control",
      "action:" not in STATES[-1], "the recap still has an action")
check("the recap consolidates the terms", "terms:" in STATES[-1])
check("the teaching notes record the finish control", "Finish" in notes)


print("\n=== The export waits its turn ======================================")

check("the artefact block declares a phase", 'data-phase="pending"' in html)
check("the activity moves it to its ready phase", "markArtefactPhase" in activity_code)
check("it is de-emphasised rather than removed", 'data-phase="pending"' in css)
check("it is never hidden from the learner", "artefactNotReady" in activity_code)

artefact = re.search(r"ArtefactExport\.register\((.*?)\n    \}\);",
                     activity_code, re.S)
check("an artefact is registered", artefact is not None)
if artefact:
    body = artefact.group(1)
    check("the artefact is built from the estate's facts",
          "ATTRIBUTES" in body and "authoritative" in body)
    check("the artefact reads no input field",
          "input" not in body and ".value" not in body)
    check("the artefact refuses before the activity is finished",
          "ready: false" in body)
check("the artefact disclaims being a general rule",
      "not a system-of-record rule" in lower)


print("\n=== Scope: three terms, one qualified ==============================")

for term in ("duplicated data", "authoritative source", "attribute"):
    check(f"the activity teaches {term!r}", term in lower)
check("'system of record' is qualified rather than asserted",
      "system of record" in lower and
      "does not" in lower and "whole entity" in lower)

# Ownership is a fact about this estate, never about a product category.
check("claims are scoped to this estate", lower.count("in this estate") >= 3,
      f"found {lower.count('in this estate')}")
check("the recap denies a universal rule", "can divide authority differently" in lower)
for stereotype in ("crm owns the customer", "erp owns", "the crm is the master"):
    check(f"{stereotype!r} does not appear", stereotype not in lower)

used = re.findall(r'\{ id: "(sys-[a-z-]+)" \}', copy_code)
by_id = {s["id"]: s for s in estate["systems"]}
check("the activity compares exactly three systems", len(used) == 3, f"used {used}")
for identifier in used:
    check(f"{identifier} is in the shared estate", identifier in by_id)
check("the consumer is in the shared estate too",
      "sys-notify" in by_id and "sys-notify" in activity_code)


print("\n=== Two copies stay independent ====================================")

check("no id lookups in the activity", "getElementById" not in activity_code)
check("the activity finds elements through the shell",
      activity_code.count("shell.$(") >= 10)
check("reset restores the learner's change",
      re.search(r"onReset\(function[\s\S]*?changed = false", activity_code)
      is not None)
check("reset clears the chosen source",
      re.search(r"onReset\(function[\s\S]*?source = null", activity_code)
      is not None)
check("reset returns to the first state",
      re.search(r"onReset\(function[\s\S]*?index = 0", activity_code) is not None)


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
