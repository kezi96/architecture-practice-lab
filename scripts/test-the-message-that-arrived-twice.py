#!/usr/bin/env python3
"""Regression tests for the teaching shape of The message that arrived twice.

    python scripts/test-the-message-that-arrived-twice.py

check-scenario.py already proves the message-delivery graph is coherent: party,
message and arrival ids are unique, every arrival carries a message that
exists, every message names a key, a body and an effect and is addressed to a
party that exists, every arrival states a cause and a reason, every state
queues arrivals that exist, and the two opt-ins hold — a retry really is a
retry of something, and some receiver is sent two different keys.
scripts/test-the-message-that-arrived-twice-run.js runs the activity headless
and derives the ledger a second time. These tests hold the INSTRUCTIONAL and
TECHNICAL decisions in place:

  * duplicate delivery is never blamed on a broken transport;
  * exactly-once processing is never promised;
  * idempotency is the intended business result, not "ignore repeats";
  * the deferred subjects stay deferred, and no broker or product is named;
  * the outcome of a delivery is computed, never authored;
  * active tasks are marked, and nothing that only explains is;
  * nothing is scored, and the note carries only the learner's own runs.
"""

import json
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
ACTIVITY = (REPO / "domains" / "integration" / "activities"
            / "the-message-that-arrived-twice")
HEADLESS = REPO / "scripts" / "test-the-message-that-arrived-twice-run.js"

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

ENTITY_ID_RE = re.compile(r'\bid:\s*"((?:party|msg|del)-[^"]+)"')


def entity_blocks(source):
    marks = [(m.start(), m.group(1)) for m in ENTITY_ID_RE.finditer(source)]
    out = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(source)
        out.append((ident, source[start:end]))
    return out


ENTITIES = entity_blocks(copy_code)
MESSAGES = dict((i, b) for i, b in ENTITIES if i.startswith("msg-"))
ARRIVALS = dict((i, b) for i, b in ENTITIES if i.startswith("del-"))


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

check("the activity declares its interaction as message delivery",
      meta["scenario"]["type"] == "message-delivery")
check("it is an intermediate activity in the integration domain",
      meta["difficulty"] == "Intermediate" and meta["domain"] == "integration")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's ten to thirteen minutes",
      10 <= meta["estimatedMinutes"] <= 13, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a reading",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[5] and "\n      worked:" not in STATES[5])


print("\n=== The estate =======================================================")

check("four messages and six arrivals are declared",
      len(MESSAGES) == 4 and len(ARRIVALS) == 6,
      f"{len(MESSAGES)} messages, {len(ARRIVALS)} arrivals")
for ident, block in sorted(MESSAGES.items()):
    for name in ("name", "key", "body", "effect", "unit"):
        check(f"{ident} declares its {name}", field(block, name) is not None)
for ident, block in sorted(ARRIVALS.items()):
    check(f"{ident} says why it arrived",
          field(block, "why") and len(field(block, "why")) > 15)

# The key is a separate field from the id, because the lesson is that the
# receiver recognises the WORK rather than the envelope.
check("no message uses its own id as its key",
      all(field(b, "key") != ident for ident, b in MESSAGES.items()))
check("the two arrivals of one message carry one key between them",
      field(MESSAGES["msg-p1"], "key") == "payment-8841" and
      len([i for i, b in ARRIVALS.items()
           if field(b, "of") == "msg-p1"]) == 2)
check("and a retry is marked as one",
      any(field(b, "cause") == "retry" for b in ARRIVALS.values()))
check("a second message carries its own key, so new work is possible",
      len({field(b, "key") for b in MESSAGES.values()}) == len(MESSAGES))

# THE OUTCOME IS COMPUTED. If it ever becomes data, the mechanic is gone.
check("no arrival or message declares what delivering it would do",
      not re.search(r'\n        (?:outcome|records|skipped|duplicate)\s*:',
                    copy_code))
check("the outcome is derived from the mode and the recorded keys",
      'if (mode === "naive") { return true; }' in activity_code and
      "return !seen[messageOf(deliveryId).key];" in activity_code)
check("and changing the mode re-derives the whole run",
      re.search(r"function setMode\((?:.|\n)*?resetRun\(\);", activity_code)
      is not None)


print("\n=== The guardrails ===================================================")

# The brief's four, each as a thing the copy cannot say.
for phrase in ["exactly-once", "guaranteed delivery",
               "guarantees delivery", "never arrive twice",
               "will only arrive once"]:
    check(f"no learner copy promises {phrase!r}", phrase not in lower)

# "exactly once" is named once, and only as an option the check refuses —
# naming a misreading in order to reject it is teaching, not a promise.
REJECTED_TEXT = " ".join(
    re.sub(r'"\s*\+\s*\n?\s*"', "", m.group(1)).strip().strip('"').lower()
    for m in re.finditer(
        r'id:\s*"ret-[^"]+",\n\s*text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
        copy_code))
check("'exactly once' is only ever an option the check rejects",
      lower.count("exactly once") == REJECTED_TEXT.count("exactly once") == 1,
      f"{lower.count('exactly once')} uses, "
      f"{REJECTED_TEXT.count('exactly once')} of them rejected")
for phrase in ["the transport is broken", "broken transport", "faulty broker",
               "unreliable network"]:
    check(f"no learner copy blames {phrase!r}", phrase not in lower)
check("every retry states a cause, and it is the missing acknowledgement",
      all("acknowledgement" in (field(b, "why") or "").lower()
          for i, b in ARRIVALS.items() if field(b, "cause") == "retry"))
check("idempotency is defined as the intended result, not as ignoring",
      "whether it runs once or several times" in lower and
      "not the same as ignoring repeats" in lower)
check("and a state exists where a new key still does its work",
      "not refusing work" in lower)
check("the recap says the record can be lost or expire",
      "will act on that message again" in lower)
check("and that nothing here settles ordering",
      "ordering" in lower or "which message arrives first" in lower)

for word in ["kafka", "rabbit", "sqs", "kinesis", "offset", "outbox",
             "two-phase", "saga", "partition key", "consumer group",
             "distributed transaction"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["duplicate delivery", "retry", "message ID", "idempotent",
         "deduplication"]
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
              .strip().strip('"').split()) <= 10 for t in TASK_TEXTS),
      f"{[t for t in TASK_TEXTS if len(t.split()) > 10]}")


print("\n=== No answer leakage ================================================")

check("an arrival says nothing about its outcome until it is delivered",
      "if (alreadyHandled) {" in activity_code and
      "COPY.readout.unknown" in activity_code)
check("a naive receiver predicts nothing at all",
      re.search(r'if \(mode === "keyed"\) \{(?:.|\n)*?\} else \{\s*'
                r'fact\(readoutBody, COPY\.readout\.wouldLabel,\s*'
                r'COPY\.readout\.unknown\);', activity_code) is not None)
check("what the readout does show before a delivery is the key, which is "
      "evidence rather than the answer",
      "COPY.readout.sameKey" in activity_code and
      "COPY.readout.newKey" in activity_code)
# Naming how many ARRIVALS there are is fine — they are on the screen. What
# would give the answer away is naming how many EFFECTS to expect.
check("no task text names an outcome to expect",
      not any(re.search(r"\beffect|\bshipment|\bpayment|\bledger", t, re.I)
              for t in TASK_TEXTS),
      f"{[t for t in TASK_TEXTS if re.search(r'effect|shipment', t, re.I)]}")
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
check("the marker is a word before it is anything else",
      re.search(r'tasks:\s*\{(?:.|\n)*?title:\s*"Task"', copy_code) is not None)
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "ledger"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a retry says so in a word",
      'causeRetry: "Retry"' in copy_code and 'causeFirst: "First send"'
      in copy_code)
check("and is drawn with a different edge as well",
      re.search(r'\.token\[data-cause="retry"\]\s*\{[^}]*border-left-style:'
                r'\s*double', css, re.S) is not None)
check("what a delivery did is a word",
      'outcomeNew: "New effect recorded"' in copy_code and
      "outcomeSkipped:" in copy_code)
check("the receiver states its handling in a sentence",
      "modeKeyedNow:" in copy_code and "modeNaiveNow:" in copy_code and
      "receiver__mode" in activity_code)
check("a receiver that records nothing says why rather than showing a blank",
      'seenOff: "This receiver records nothing, so it recognises nothing."'
      in copy_code)
check("every selection mark is a word",
      'selected: "Selected"' in copy_code and 'shown: "Shown for you"'
      in copy_code)
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css)
check("everything actionable is a real button or radio",
      'button.type = "button"' in activity_code and
      'input.type = "radio"' in activity_code)
check("nothing is ever disabled",
      ".disabled = true" not in activity_code and
      'setAttribute("disabled"' not in activity_code)
check("nothing depends on hover or on a drag",
      "mousedown" not in activity_code and "dragstart" not in activity_code
      and "draggable" not in html)
check("a control with no job on the current state is absent instead",
      "modeGroup.hidden = !(current.modeChoice && hasBench);" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The layout ========================================================")

check("nothing on the bench is given a fixed pixel width",
      re.search(r"\.(?:token|queue__list|seen__list)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("the arrivals wrap rather than scroll",
      re.search(r"\.queue__list\s*\{[^}]*flex-wrap:\s*wrap", css, re.S)
      is not None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="the-message-that-arrived-twice"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.bench-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.bench-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the bench",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["trace", "two regions", "nested boxes", "timeline"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and says why a bench was chosen instead",
      "a thing that HAPPENS" in html or "happens" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own runs",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a delivery the learner ran is recorded",
      'if (source === "learner") { record(deliveryId, records); }'
      in activity_code)
check("and the note says what it is a simplification of",
      "invented example, simplified" in lower)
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
check("they name idempotent-means-ignore as the misconception to watch for",
      "idempotent means ignore duplicates" in notes.lower())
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
     "--visible", '[data-hook="bench"]',
     "--visible", '[data-hook="waiting"]',
     "--visible", '[data-hook="ledger-block"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="mode"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", ".task-block:not([hidden])",
     "--forbid", ".effect",
     "--present", "[data-token]", "--count", "1"],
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
     "--timeout", "240", "--present", "[data-token]", "--count", "1"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the bench on a narrow screen does not push the page sideways",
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
     "--present", ".effect", "--count", "1",
     "--present", "[data-handled]", "--count", "1"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked delivery on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
