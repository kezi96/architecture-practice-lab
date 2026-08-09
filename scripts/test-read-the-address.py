#!/usr/bin/env python3
"""Regression tests for the teaching shape of Read the address.

    python scripts/test-read-the-address.py

check-scenario.py already proves the trace is coherent: every stage can be
made to fail, every state expects a stage that exists, and the conditions are
declared in the order the activity applies them. scripts/test-read-the-address-run.js
runs the activity headless and proves what it does. These tests hold the
INSTRUCTIONAL and TECHNICAL decisions in place, which is a different question
and the one that erodes under later editing:

  * the worked example comes before any diagnosis;
  * support reduces, and a hint points at a symptom rather than naming a stage;
  * DNS resolves and does not connect;
  * TLS is a protected connection AND an identity checked against a certificate;
  * a status code is stated as evidence that everything before HTTP worked;
  * the model is offered as a diagnostic aid and says where it breaks;
  * the deferred subjects stay deferred;
  * eleven technical terms are carried, none of them softened;
  * the control into the recap says Finish, and nothing is scored.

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
ACTIVITY = REPO / "domains" / "runtime" / "activities" / "read-the-address"
HEADLESS = REPO / "scripts" / "test-read-the-address-run.js"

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
activity_code = strip_comments(
    (ACTIVITY / "activity.js").read_text(encoding="utf-8"))
html = (ACTIVITY / "activity.html").read_text(encoding="utf-8")
css = (ACTIVITY / "activity.css").read_text(encoding="utf-8")
notes = (ACTIVITY / "teaching-notes.md").read_text(encoding="utf-8")
meta = json.loads((ACTIVITY / "metadata.json").read_text(encoding="utf-8"))

learner_text = learner_strings(copy_code)
lower = learner_text.lower()

STATE_BLOCKS = re.split(r"\n    \{\n", copy_code.split("states: [", 1)[1]) \
    if "states: [" in copy_code else []
STATES = [block for block in STATE_BLOCKS if "title:" in block]

STAGE_NAMES = re.findall(r'name:\s*"([^"]+)"',
                         copy_code.split("var STAGES", 1)[1].split("];", 1)[0])


print("\n=== State progression ===============================================")

check("ten states are defined", len(STATES) == 10, f"found {len(STATES)}")
check("every state has a title",
      len([b for b in STATES if re.search(r'title:\s*"', b)]) == len(STATES))
check("the activity declares its stages as a request trace",
      meta["scenario"]["type"] == "request-trace")
check("progress is shown to the learner", "progress:" in copy_code)
check("five stages are defined", len(STAGE_NAMES) == 5, f"found {STAGE_NAMES}")

# The signal is worth reading because it is not always there. A state that
# practises or recaps introduces nothing and carries none.
check("the challenge introduces no concept and carries no signal",
      "signal: null" in STATES[8])
check("the recap carries no signal", "signal: null" in STATES[9])
check("the states that introduce a stage carry one",
      all(re.search(r'signal:\s*"', STATES[at]) for at in (3, 4, 5, 6, 7)))


print("\n=== The worked example comes first ==================================")

check("state two demonstrates rather than asks",
      "after:" in STATES[1] and "choices:" not in STATES[1])
check("state three is the request that works",
      "stopsAt: null" in STATES[2])
check("no state before it asks the learner to diagnose anything",
      all("choices:" not in STATES[at] for at in (0, 1, 2)))
check("no state before it expects a failing request",
      all('stopsAt: "stage-' not in STATES[at] for at in (0, 1, 2)))
check("the first failure the learner produces comes after it",
      'stopsAt: "stage-dns"' in STATES[3])
# This assertion used to require the opposite: that the settings fieldset
# carried `disabled` before the worked example. That is how the defect got
# through — the activity was built that way, the test agreed with it, and the
# reviewer had no criterion that said a dead control is a defect. A human
# opened it and thought the page was broken. See "Affordance honesty" in
# docs/interactive-learning-standard.md.
check("the settings are hidden before the worked example, not disabled",
      "hidden" in html.split("request-form__group", 1)[1][:60] and
      "disabled" not in html.split("request-form__group", 1)[1][:60])
check("nothing on the page is a disabled form control",
      not re.search(r"<(select|fieldset|input)[^>]*\sdisabled", html),
      "a disabled control is a question the learner answers by pressing it")
check("the send control is hidden rather than disabled before it opens",
      re.search(r'data-hook="send"[^>]*hidden', html, re.S) is not None)
# `[hidden]` is a user-agent rule and any author `display` beats it. The send
# control carries `.button`, which sets `display: inline-flex`, so hiding it by
# attribute alone left it on screen. Measured in a real engine, not assumed.
check("hiding by attribute is not defeated by an author display rule",
      re.search(r'\[hidden\]\s*\{[^}]*display:\s*none', css) is not None,
      "site.css sets .button { display: inline-flex }, which wins over [hidden]")
check("a read-only scenario stands in for the controls",
      'data-hook="scenario"' in html and "scenarioTitle" in copy_code)
check("the scenario says the values are fixed for now",
      "scenarioNote" in copy_code)
check("the worked example has its own label",
      "workedSendLabel" in copy_code and "COPY.workedSendLabel" in activity_code)
check("the label says it is a demonstration",
      re.search(r'workedSendLabel:\s*"[^"]*[Ww]orked example"', copy_code)
      is not None)
check("handing over control is announced in words",
      "your turn" in lower)


print("\n=== Support reduces =================================================")

check("the first guided diagnosis offers a hint", "hint:" in STATES[3])
check("the second still does", "hint:" in STATES[4])
for at in (5, 6, 7, 8):
    check(f"state {at + 1} has withdrawn the hint", "hint:" not in STATES[at],
          "the support has not been withdrawn")
check("the independent challenge is the last thing asked",
      "choices:" in STATES[8] and
      all("choices:" not in block for block in STATES[:8]))

# A hint that names the stage answers the question it is supposed to scaffold.
hints = re.findall(r'hint:\s*((?:"[^"]*"\s*\+?\s*)+)', copy_code)
check("hints exist to be checked", len(hints) == 2, f"found {len(hints)}")
for text in hints:
    named = [name for name in STAGE_NAMES if name in text]
    check(f"a hint points at a symptom rather than naming a stage: {text[:34]}…",
          not named, f"names {named}")


print("\n=== Three stage states, and not-reached is one ======================")

for state in ("succeeded", "failed", "notReached"):
    check(f"the trace has a word for {state!r}",
          re.search(rf'\b{state}:\s*"', copy_code) is not None)
check("and a word for a stage nothing has been sent to yet",
      'notSent: "Not sent yet"' in copy_code)
check("not reached is a distinct word from failed",
      '"Not reached"' in copy_code and '"Failed"' in copy_code)
check("the state is written into the row, not only drawn",
      "trace__state" in activity_code and "COPY.stageStates" in activity_code)
check("each state also has a mark", "COPY.marks[state]" in activity_code)
check("not reached is drawn as an outline, not a colour",
      re.search(r'\[data-state="notReached"\]\s*\{[^}]*border-style:\s*dashed',
                css) is not None)
check("a failure changes the weight of the rule as well as its colour",
      re.search(r'\[data-state="failed"\]\s*\{[^}]*border-left-width', css)
      is not None)
check("forced colours is handled", css.count("forced-colors: active") >= 2)
check("the stage after a failure is explained as never having run",
      "notReached: function" in copy_code and
      "never ran" in learner_text)


print("\n=== DNS resolves; it does not connect ==============================")

check("DNS is described as resolving a name to address information",
      "resolves a hostname to address information" in lower)
check("and as contacting nothing", "it contacts nothing" in lower)
check("a DNS failure is stated to say nothing about the server",
      "says nothing about whether a server is running" in lower or
      "trace says nothing about whether a server is running" in lower)

# The five sentences that are easy to write and wrong.
WRONG = [
    r"dns connect", r"dns (?:reaches|contacts|finds) the server",
    r"dns (?:routes|sends) ", r"the name (?:did not|does not) connect",
    r"port (?:did not|does not) resolve",
    r"could not resolve the port", r"the port (?:did not|does not) resolve",
]
for pattern in WRONG:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== Finding is not reaching ========================================")

check("a connection failure has its own state",
      'stopsAt: "stage-connect"' in copy_code)
check("it is explained as a service on a port, not as a name",
      "a service listens on one numbered port" in lower)
check("and the copy says the name resolved perfectly well",
      "the name resolved perfectly well" in lower)
check("the port state names what got further",
      "the hostname resolved this time" in lower)


print("\n=== TLS is more than encryption ====================================")

check("TLS is described as doing two things", "tls does two things" in lower)
check("one of them is a protected connection",
      "establishes a protected connection" in lower)
check("the other is the certificate the server presents",
      "checks the certificate" in lower)
check("the certificate is explained as an identity",
      "how a server shows it is the one the url named" in lower)
check("the certificate failure is explained against what it should establish",
      "presented a certificate for" in lower and "asked for" in lower)
check("and says the connection itself was fine",
      "the address was reachable. it was the wrong server" in lower)


print("\n=== A status code is evidence ======================================")

principle = " ".join(learner_strings(b) for b in blocks_for("principle", copy_code))
check("a principle block exists", principle.strip() != "")
check("it says a status code is evidence",
      "status code is evidence" in principle.lower())
for earlier in ("hostname resolved", "connection was made", "tls completed"):
    check(f"it names {earlier!r} as already established",
          earlier in principle.lower())
check("it says a 404 is not a network problem",
      "404 is not a network problem" in principle.lower())
check("and that a 500 is not one either",
      "neither is a 500" in principle.lower())
check("the principle is a block of its own, not more feedback",
      'data-hook="principle"' in html and
      re.search(r"\.principle\s*\{", css) is not None)
check("it arrives after the learner has seen a status code come back",
      "principle:" in STATES[6] and
      all("principle:" not in block for block in STATES[:6]))

# A 200 that carries no work is the sharper lesson, and the reason the
# application stage does not fail with a 500.
check("an application failure arrives under a 200",
      "a status of 200 says the protocol worked" in lower)
check("and is stated not to mean the work happened",
      "it does not say the work happened" in lower)


print("\n=== The model says what it is ======================================")

closing = " ".join(learner_strings(b) for b in blocks_for("closing", copy_code)) \
    if blocks_for("closing", copy_code) else learner_text
check("the recap gives the rule",
      "start at the first stage that did not succeed" in lower)
check("the recap says the model is not how networks always behave",
      "not a description of how every network behaves" in lower)
check("it says real failures do not always fall into one stage",
      "do not always fall cleanly into one stage" in lower)
check("and that placing a failure is where diagnosis starts",
      "where diagnosis starts, not where it ends" in lower)
check("the exported note carries the same qualification",
      "simplified diagnostic model" in lower and "is a simulation" in lower)
check("the recap restates every stage",
      "recapStages: true" in STATES[9] and "recapStages" in activity_code)


print("\n=== Deferred subjects stay deferred ================================")

DEFERRED = [
    "subnet", "routing table", "route table", r"\bnat\b", "load balanc",
    r"\bprox(y|ies)\b", "private endpoint", "firewall", "oauth", "oidc",
    "certificate authority", "root ca", "chain of trust", "mtls",
    "mutual tls", "tcp", "handshake", "three-way", "ipv4", "ipv6",
    "kubernetes", "ingress controller", "service mesh",
]
for term in DEFERRED:
    check(f"{term!r} is not taught here",
          re.search(term, lower) is None)
check("the teaching notes say where they are taught",
      "out of scope" in notes.lower() and "later activities" in notes.lower())


print("\n=== Eleven terms, none softened ====================================")

TERMS = ["url", "hostname", "dns", "ip address", "port", "https", "tls",
         "certificate", "http request", "http response", "status code"]
for term in TERMS:
    check(f"the activity uses the term {term!r}", term in lower)
check("no term is replaced by a friendlier one",
      not re.search(r"phone book|address book|postcode|letterbox|doorman",
                    lower))


print("\n=== Feedback explains, and nothing is scored =======================")

feedback_blocks = blocks_for("feedback", copy_code) + \
    blocks_for("onExpect", copy_code) + blocks_for("after", copy_code)
check("every result carries an explanation", len(feedback_blocks) >= 12,
      f"found {len(feedback_blocks)}")
check("every one leads with a cue",
      all("cue:" in block for block in feedback_blocks))
check("every one explains itself",
      all("body:" in block for block in feedback_blocks))

joined = " ".join(learner_strings(b) for b in feedback_blocks).lower()
for word in ("incorrect", "well done", "correct", "try again", "score",
             "point scored", "good job", "nice work"):
    check(f"feedback never says {word!r}", word not in joined)

# "It was the wrong server" is a fact about the estate. "You are wrong" is a
# verdict on the learner, and there is none of that here.
for verdict in (r"you (?:are|were) wrong", r"that(?:'s| is) wrong",
                r"wrong answer", r"wrong again", r"you got"):
    check(f"feedback never passes the verdict {verdict!r}",
          re.search(verdict, joined) is None)

cues = [m.group(1) for m in
        (re.search(r'cue:\s*"([^"]*)"', b) for b in feedback_blocks) if m]
check("a cue reports a result rather than a verdict",
      not any(c in ("Correct", "Right", "Well done", "Yes") for c in cues),
      f"found {cues}")

# A rejected diagnosis has to answer with the evidence that rules it out,
# otherwise the learner has been told they are elsewhere and nothing more.
challenge = STATES[8]
rejections = re.findall(r'feedback:\s*\{(.*?)\n          \}', challenge, re.S)
check("the challenge explains every choice", len(rejections) >= 4,
      f"found {len(rejections)}")
ruled_out = [r for r in rejections if "status code came back" in r
             or "status code arrived" in r]
check("the rejections argue from the evidence the learner was given",
      len(ruled_out) >= 3, f"found {len(ruled_out)}")

kit = (REPO / "components" / "activity-kit.css").read_text(encoding="utf-8")
defined_tones = set(re.findall(r'\.feedback\[data-tone="([a-z]+)"\]', kit))
used_tones = set(re.findall(r'block\([^)]*?"([a-z]+)"\s*\)', activity_code))
check("every feedback tone is one the stylesheet defines",
      used_tones <= defined_tones,
      f"used {sorted(used_tones)}, defined {sorted(defined_tones)}")


print("\n=== Manipulation, not a questionnaire ==============================")

check("the learner changes the request rather than only answering",
      "var CONTROLS" in copy_code and "buildControls" in activity_code)
check("six settings are offered",
      len(re.findall(r'\n    id:\s*"[a-z]+",\n    label:', copy_code)) == 6)
check("the trace is computed from those settings",
      "breakingCondition" in activity_code and "traceNow" in activity_code)
check("only one state in ten asks a question",
      len([b for b in STATES if "choices:" in b]) == 1)
check("every other state gates on a request the learner sent",
      len([b for b in STATES if "expect:" in b]) == 7)


print("\n=== The sequence ends, and says so =================================")

finish = re.search(r'finishLabel:\s*"([^"]*)"', copy_code)
carry_on = re.search(r'continueLabel:\s*"([^"]*)"', copy_code)
check("a finish label is defined", finish is not None)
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


print("\n=== The export waits its turn ======================================")

check("the artefact block declares a phase", 'data-phase="pending"' in html)
check("the activity moves it to its ready phase",
      "markArtefactPhase" in activity_code)
check("it is de-emphasised rather than removed", 'data-phase="pending"' in css)
check("it is never hidden from the learner", "artefactNotReady" in activity_code)

artefact = re.search(r"ArtefactExport\.register\((.*?)\n    \}\);",
                     activity_code, re.S)
check("an artefact is registered", artefact is not None)
if artefact:
    body = artefact.group(1)
    check("the artefact is built from the stages", "STAGES" in body)
    check("the artefact reads no control",
          "settings" not in body and ".value" not in body)
    check("the artefact refuses before the activity is finished",
          "ready: false" in body)
check("the artefact disclaims being a complete procedure",
      "simplified diagnostic model" in lower)


print("\n=== Two copies stay independent ====================================")

check("no id lookups in the activity", "getElementById" not in activity_code)
check("the activity finds elements through the shell",
      activity_code.count("shell.$(") >= 10)
check("ids created at runtime carry the instance namespace",
      activity_code.count("shell.namespace +") >= 2)
check("reset returns to the first state",
      re.search(r"onReset\(function[\s\S]*?index = 0", activity_code) is not None)
check("reset restores the settings",
      re.search(r"onReset\(function[\s\S]*?DEFAULTS", activity_code) is not None)
check("reset rebuilds the trace",
      re.search(r"onReset\(function[\s\S]*?buildTrace\(\)", activity_code)
      is not None)
check("reset takes the labels off the URL",
      re.search(r"onReset\(function[\s\S]*?labelled = false", activity_code)
      is not None)
check("reset stops a request that is still filling in",
      re.search(r"onReset\(function[\s\S]*?stopClock\(\)", activity_code)
      is not None)


print("\n=== The activity, run ==============================================")

# What the source cannot show: that sending a request with the port changed
# leaves TLS reading Not reached, that reset twice gives the same page, and
# that no status code is in the document before the learner presses Send.
node = shutil.which("node") or shutil.which("nodejs")
if not node:
    print("  SKIP  headless run (node not found — run it to check behaviour)")
else:
    finished = subprocess.run([node, str(HEADLESS)],
                              capture_output=True, text=True)
    tail = [line for line in finished.stdout.splitlines() if "passed," in line]
    check("the headless run passes", finished.returncode == 0,
          finished.stdout[-1500:] + finished.stderr[-400:])
    if tail:
        print(f"        {tail[-1].strip()}")


print("\n=== What only an engine can tell us =================================")

# The affordance defect that a human found and every test here missed was a
# cascade problem: `hidden` on a control that `.button` gives
# `display: inline-flex`. No string or DOM-shaped assertion can see that, so
# this one loads the generated page in a real browser and reads computed
# style. It skips when no browser is installed — see scripts/browser-smoke.py.
SMOKE = REPO / "scripts" / "browser-smoke.py"
finished = subprocess.run(
    [sys.executable, str(SMOKE), str(ACTIVITY / "index.html"),
     "--visible", '[data-hook="scenario"]',
     "--visible", '[data-hook="url"]',
     "--hidden", '[data-hook="send"]',
     "--hidden", '[data-hook="controls"]',
     "--forbid", "select[disabled]",
     "--forbid", "fieldset[disabled]",
     "--forbid", "input[disabled]",
     "--present", '[data-hook="trace"] > *', "--count", "5"],
    capture_output=True, text=True)
if "SKIP" in finished.stdout:
    print("  SKIP  browser smoke test (no browser found — the cascade is "
          "unchecked here)")
else:
    check("the opening state renders as intended in a real browser",
          finished.returncode == 0, finished.stdout.strip())
    for line in finished.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
