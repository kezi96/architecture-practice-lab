#!/usr/bin/env python3
"""Regression tests for the teaching shape of The token that opened the wrong door.

    python scripts/test-the-token-that-opened-the-wrong-door.py

check-scenario.py already proves the scanner is coherent: claim, gate, scope,
role, action, token and diagnosis ids are unique and resolve, every gate reads
a claim the derivation has a test for, every gate can be both passed and failed
from the values the activity offers, at least one token reaches the application
decision, and no diagnosis declares its own answer. The headless run derives all
thirty token-against-action verdicts a second time. These tests hold the
INSTRUCTIONAL and TECHNICAL decisions in place:

  * no encoding, signature algorithm, grant type or protocol is taught;
  * a token is evidence, not a password and not permission;
  * a valid token is refused by the application, on screen, before it is said;
  * tokens do not all carry the same claims;
  * a wildcard scope is named as one convention rather than the general case;
  * the token's position on the path is where the run stopped;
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
ACTIVITY = (REPO / "domains" / "identity" / "activities" /
            "the-token-that-opened-the-wrong-door")
HEADLESS = (REPO / "scripts" /
            "test-the-token-that-opened-the-wrong-door-run.js")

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

SCANNER_REGION = copy_code[:copy_code.index("\n  title:")]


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

check("the activity declares its interaction as a claim decision",
      meta["scenario"]["type"] == "claim-decision")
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
check("the worked example contrasts a run through with a run that stops",
      STATES[1].count("\n            token:") == 2)
check("neither unsupported step has a hint or a demonstration",
      all("\n      hint:" not in STATES[at] and
          "\n      worked:" not in STATES[at] for at in (5, 6)))
check("the claim controls open on three steps and no more",
      len([b for b in STATES if "\n      edit: [" in b]) == 3)
check("the four tokens appear on one step only",
      len([b for b in STATES if "\n      tokens: [" in b]) == 1)
check("and the three calls on one step only",
      len([b for b in STATES if "\n      diagnoses: true" in b]) == 1)


print("\n=== The scanner =====================================================")

CLAIMS = re.findall(r'\bid:\s*"(clm-[^"]+)"', SCANNER_REGION)
GATES = re.findall(r'\bid:\s*"(gate-[^"]+)"',
                   SCANNER_REGION[:SCANNER_REGION.index("decision: {")])
SCOPES = re.findall(r'\bid:\s*"(sc-[^"]+)"', SCANNER_REGION)
ROLES = re.findall(r'\bid:\s*"(role-[^"]+)"', SCANNER_REGION)
PERMS = re.findall(r'\bid:\s*"(perm-[^"]+)"', SCANNER_REGION)
TOKENS = re.findall(r'\bid:\s*"(tok-[^"]+)"', SCANNER_REGION)
DIAGS = re.findall(r'\bid:\s*"(dg-[^"]+)"', SCANNER_REGION)

check("six claims, which is the argument and not the format",
      len(CLAIMS) == 6, f"{CLAIMS}")
check("three validation gates, in the order they run",
      GATES == ["gate-issuer", "gate-expiry", "gate-audience"], f"{GATES}")
check("and the application's decision is declared apart from them",
      'decision: {' in SCANNER_REGION and 'id: "gate-app"' in SCANNER_REGION)
check("six actions and two roles", len(PERMS) == 6 and len(ROLES) == 2,
      f"{len(PERMS)} actions, {len(ROLES)} roles")
check("five tokens, so the challenge can discriminate",
      len(TOKENS) == 5, f"{TOKENS}")
check("three calls to diagnose", len(DIAGS) == 3, f"{DIAGS}")

# THE GUARDRAILS THAT MATTER MOST, held in the data rather than in prose.
check("one token carries no roles claim at all",
      SCANNER_REGION.count("roles: null") >= 1)
check("and another carries one, so tokens differ from each other",
      re.search(r'roles:\s*\["role-', SCANNER_REGION) is not None)
check("an action asks for a role as well as a scope, and another does not",
      SCANNER_REGION.count("role: null") >= 3 and
      len(re.findall(r'role:\s*"role-', SCANNER_REGION)) == 2)
check("one scope covers a family rather than one action",
      'name: "invoices.*", wide: true' in SCANNER_REGION)
check("the activity opts in to valid-but-denied, a role gate and a wide scope",
      all(k in copy_code for k in ("requireValidButDenied: true",
                                   "requireRoleGate: true",
                                   "requireWideScope: true")))

# The verdicts are computed.
check("no token declares where it stops or what it opens",
      not re.search(r"\n\s+(?:stops|stopsAt|result|opens|allowed)\s*:",
                    SCANNER_REGION))
check("no call declares its own answer",
      not re.search(r'\n\s+(?:answer|stop)\s*:\s*"stop-', SCANNER_REGION))
check("the first failing gate is what stops the token",
      "function stoppedAt()" in activity_code and
      "if (!gatePasses(gate)) { wanted = gate.id; }" in activity_code)
check("a stopped token means the application decided nothing",
      'if (stoppedAt()) { return { state: "unreached", why: "unreached" }; }'
      in activity_code)
check("a missing scope is answered before a missing role",
      activity_code.index('why: "missingScope"') <
      activity_code.index('why: "missingRole"'))
check("a wildcard scope covers by prefix and by nothing else",
      'if (granted.slice(-2) !== ".*") { return false; }' in activity_code and
      "return required.indexOf(granted.slice(0, -1)) === 0;" in activity_code)
check("how many actions are open is counted, not written down",
      "function openCount()" in activity_code and
      'return verdictFor(perm.id).state === "allowed";' in activity_code)
check("where a call ended is derived by running it again",
      "function stopKind(tokenId, permId)" in activity_code and
      'return said.state === "allowed" ? "stop-none" : "stop-application";'
      in activity_code)
check("why an action stands where it does is looked up by reason, not by pair",
      "COPY.whyPerm[said.why]" in activity_code)


print("\n=== The guardrails ===================================================")

check("a token is named as evidence rather than a password",
      "it is evidence, not a password" in lower)
check("validation is named as running before the application decides",
      "validation first, and then a separate question" in lower)
check("a valid token is named as valid for something in particular",
      "a valid token is valid for something in particular" in lower)
check("and a valid token is not permission to do everything",
      "a valid token is not permission to do everything" in lower)
check("the two refusals are named as belonging to different people",
      "read the refusal before you route it" in lower)
check("a scope is named as a blast radius rather than a setting",
      "a scope is a blast radius" in lower)
check("the wildcard is named as one convention rather than the rule",
      "one convention among several" in lower)
check("tokens are not implied to carry the same claims",
      "not every token carries this claim" in lower and
      "breaks on the first service account" in lower)
check("the limits say the encoding and the signature were left out",
      "how a token is encoded or how a signature is checked" in lower)
check("and that how the caller got the token is a separate subject",
      "sign-in, consent and machine-to-machine issuing" in lower)
# The rename test: no protocol, standard, product or algorithm in learner copy.
for word in ["jwt", "oauth", "oidc", "saml", "base64", "hmac", "rs256",
             "kerberos", "ldap", "scim", "grant type", "client credentials",
             "refresh token", "bearer"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["claim", "tokenValidation", "audience", "scope", "role",
         "leastPrivilege"]
GLOSSARY = copy_code.split("glossary: {", 1)[1] if "glossary: {" in copy_code else ""
for term in TERMS:
    check(f"{term!r} has a definition", f"\n    {term}: {{" in GLOSSARY)
DEFS = [re.sub(r'"\s*\+\s*\n?\s*"', "", d).strip().strip('"')
        for d in re.findall(r'definition:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
                            GLOSSARY)]
check("every term is defined", len(DEFS) == len(TERMS), f"{len(DEFS)}")
for text in DEFS:
    parts = [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]
    check(f"the definition is at most three sentences: {text[:34]!r}",
          len(parts) <= 3, f"{len(parts)} sentences")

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
check("nothing on the challenge names the token that should be chosen",
      "invoice reader" not in " ".join(literals(CHALLENGE)).lower(),
      f"{[l for l in literals(CHALLENGE) if 'reader' in l.lower()]}")
check("and the three calls do not say where any of them ended",
      not re.search(r"stopped|refused|allowed",
                    " ".join(literals(bracketed('diagnoses: [', copy_code)))
                    .lower()))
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
      len([c for c in ASKING if "task-block__label" not in c]) == 5, f"{ASKING}")
check("and it is the five places the learner acts",
      all(f'{n} task-block"' in html
          for n in ("tokens", "diagnoses", "tasks", "retrieval", "own-work")))
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "token", "path", "trusted", "perms", "claim", "station",
             "perm"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a station says where it stands in words",
      all(f'{k}: "' in copy_code for k in
          ("passed", "stopped", "unreached", "allowed", "denied")))
check("and the station holding the token says so as well",
      'hereLabel: "The token is here"' in copy_code)
check("a claim the token does not carry says so in words",
      'claimAbsent: "not on this token"' in copy_code)
check("and carries a different edge as well",
      re.search(r'\.claim\[data-absent="yes"\]\s*\{[^}]*border-left-style:'
                r"\s*dashed", css, re.S) is not None)
check("a scope or a role says whether it is granted on its own control",
      'grantedYes: "Granted"' in copy_code and
      'grantedNo: "Not granted"' in copy_code)
check("the answer under the path is a sentence, not a mark",
      "outcomes: {" in copy_code and "pathResult.textContent = resultLine();"
      in activity_code)
check("how much the token opens is a count in words",
      "exposure: function (open, total)" in copy_code)
check("selecting a claim marks the matching trusted line",
      'selection.id === node.getAttribute("data-trusted")' in activity_code)
check("what is chosen is marked to assistive technology, not only drawn",
      activity_code.count('setAttribute("aria-pressed"') >= 4)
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
check("a claim carries a control only on the steps that open it",
      'if (editable().indexOf(claim.id) !== -1) {' in activity_code)
check("a block with no job on the current state is absent instead",
      "tokens.hidden = true;" in activity_code and
      "diagnoses.hidden = true;" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The scanner is content, not a drawing ============================")

BOARD = html[html.index('class="board"'):html.index('class="found"')]
check("nothing on the scanner is hidden from assistive technology",
      "aria-hidden" not in BOARD, BOARD[:200])
check("and there is no SVG anywhere in the activity",
      "<svg" not in html and "createElementNS" not in activity_code)
check("the path is an ordered list, and every station is a control",
      '<ol class="path__stations"' in html and
      'self.className = "station__self"' in activity_code)
check("no part of the scanner is hidden at any width",
      re.search(r"\.(?:token|path|station|claim|perm|trusted)[^{]*\{"
                r"[^}]*display:\s*none", css, re.S) is None)
check("the path becomes a row only when there is room for one",
      re.search(r"@media \(min-width: 52rem\)[^@]*\.path__stations\s*\{[^}]*"
                r"grid-template-columns", css, re.S) is not None)
check("and each claim stacks its name above its value below 34rem",
      re.search(r"@media \(min-width: 34rem\)[^@]*\.claim__self\s*\{[^}]*"
                r"grid-template-columns", css, re.S) is not None)
check("accessibilityNotes records that nothing is withdrawn on a narrow "
      "screen",
      "no part of the scanner is display:none at any width"
      in meta["accessibilityNotes"])


print("\n=== The layout ========================================================")

check("nothing the learner reads is given a fixed pixel width",
      re.search(r"\.(?:token|claim|perm|candidate|trusted)[^{]*\{[^}]*"
                r"[^-]width:\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="the-token-that-opened-the-wrong-door"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the scanner",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["decoded token document", "three-lane swimlane",
                 "permissions matrix", "free-text claim editor"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and says why the trusted-claims band sits between the two decisions",
      "the band between them is load-bearing" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING" in activity_raw and
      "WHERE THE TOKEN IS, IS A POSITION" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own work",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("only a token the learner presented is recorded",
      "record(tokenId);" in activity_code and
      "function presentToken(tokenId)" in activity_code)
check("and each line says where it stopped and what it opened",
      "COPY.found.line(TOKEN[tokenId].name," in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says nothing here is measured or simulated",
      "nothing here is measured and nothing is simulated"
      in meta["modelNotes"].lower())
check("and records the deliberate simplifications",
      "No encoding is shown" in meta["modelNotes"] and
      "one convention among several" in meta["modelNotes"] and
      "how the caller obtained the token" in meta["modelNotes"].lower())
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
check("they name a-valid-token-means-an-authorised-caller as the first "
      "misconception",
      "a valid token means an authorised caller" in notes.lower())
check("and a-token-is-a-password too", "a token is a password" in notes.lower())
check("and every-token-has-the-same-claims",
      "every token has the same claims" in notes.lower())
check("and scope-and-role-are-the-same-thing",
      "scope and role are two words for the same thing" in notes.lower())
check("the reference values a facilitator can verify are the five tokens",
      "| Invoice reader token | Reaches the finance service | 1 |" in notes and
      "| Yesterday's reader token | Expiry gate | 0 |" in notes and
      "| Priya Shah's staff token | Reaches the finance service | 4 |" in notes)
check("and the counts the widening step turns on",
      "`invoices.*` alone opens 3" in notes)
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
     "--visible", '[data-hook="token"]',
     "--visible", '[data-hook="path"]',
     "--visible", '[data-hook="trusted"]',
     "--visible", '[data-hook="perms"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="tokens"]',
     "--hidden", '[data-hook="diagnoses"]',
     "--hidden", '[data-hook="found"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-value]",
     "--forbid", "[data-chip]",
     "--present", "[data-claim]", "--count", "6",
     "--present", "[data-station]", "--count", "4",
     "--present", "[data-perm]", "--count", "6"],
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
     "--visible", '[data-hook="token"]',
     "--visible", '[data-hook="path"]',
     "--present", "[data-station]", "--count", "4"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the scanner holds up on a narrow screen and does not overflow",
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
     "--present", "[data-trusted]", "--count", "0"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the stopped run on a wide screen draws and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
