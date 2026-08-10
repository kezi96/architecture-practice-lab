#!/usr/bin/env python3
"""Regression tests for the teaching shape of Who are you, and who says so?

    python scripts/test-who-are-you.py

check-scenario.py already proves the identity-flow graph is coherent: actor
and step ids are unique, every actor, `to` and `start` resolves, no actor is
defined and unused, the flow spans more than one party, every outcome names a
real step or none, an outcome that stops part-way cannot report access
allowed, every state expectation resolves, and the three opt-ins this activity
declares — requireKinds, requireDistinctStops and outcomesInStepOrder — hold.
scripts/test-who-are-you-run.js runs the activity headless and proves what it
does. These tests hold the INSTRUCTIONAL and TECHNICAL decisions in place,
which is a different question and the one that erodes under later editing:

  * identity, authentication and authorisation are distinguished on one
    concrete case before any flow runs;
  * the first sign-in shown succeeds, and is watched rather than predicted;
  * both kinds of failure are demonstrated, with their explanation, before the
    learner is asked to classify anything;
  * authentication is described as evidence checked and never as proof;
  * a token carries claims, is validated, and never carries permissions;
  * the identity provider never decides what an application allows;
  * a successful sign-in never implies access;
  * a session is never what authorises an action;
  * the architecture comparison names an advantage of the simpler arrangement
    and never makes central identity a rule;
  * the deferred subjects stay deferred;
  * every term has a plain definition, every definition is used, and no
    definition hides something the learner has to do;
  * nothing is scored, and the retrieval check is authored rather than
    shuffled.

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
ACTIVITY = REPO / "domains" / "identity" / "activities" / "who-are-you"
HEADLESS = REPO / "scripts" / "test-who-are-you-run.js"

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


#: [[key]] or [[key|the word shown]] — see components/term-tip.js.
MARKER_RE = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]")


def strip_markers(text):
    """A defined term reads as its own word. The marker is only markup."""
    return MARKER_RE.sub(lambda m: m.group(2) or m.group(1), text)


def learner_strings(source):
    """Every string literal the learner can see, with concatenation joined."""
    merged = re.sub(r'"\s*\+\s*"', "", source)
    found = re.findall(r'"((?:[^"\\]|\\.)*)"', merged)
    return strip_markers(" ".join(part for part in found if len(part) >= 4))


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
notes = re.sub(r"\s+", " ",
               (ACTIVITY / "teaching-notes.md").read_text(encoding="utf-8"))
meta = json.loads((ACTIVITY / "metadata.json").read_text(encoding="utf-8"))

learner_text = learner_strings(copy_code)
lower = learner_text.lower()

STATE_BLOCKS = re.split(r"\n    \{\n", copy_code.split("states: [", 1)[1]) \
    if "states: [" in copy_code else []
STATES = [block for block in STATE_BLOCKS if "title:" in block]

ACTOR_IDS = re.findall(r'id:\s*"(act-[^"]+)",\s*\n\s*name:', copy_code)
STEP_IDS = re.findall(r'id:\s*"(step-[^"]+)"', copy_code)
OUTCOME_IDS = re.findall(r'id:\s*"(out-[^"]+)"', copy_code)
KINDS = re.findall(r'kind:\s*"([^"]+)"', copy_code)


print("\n=== State progression ===============================================")

TITLES = [re.search(r'\n      title:\s*"([^"]*)"', block).group(1)
          for block in STATES if re.search(r'\n      title:\s*"', block)]

check("ten states are defined", len(STATES) == 10, f"found {len(STATES)}")
check("every state has a title", len(TITLES) == len(STATES), f"{TITLES}")
check("and every title is its own", len(set(TITLES)) == len(TITLES), f"{TITLES}")

# A title that only works if you have just read the one before it is a fragment
# leaning on conversation, and a learner returning to the screen after a break
# gets nothing from it. Every title names its own subject.
for title in TITLES:
    check(f"the title names its own subject: {title!r}",
          not re.match(r"^(?:And|But|So|Now|Then|Also|Next|Again)\b", title) and
          len(title.split()) >= 3,
          "a title that leans on the state before it")
check("the activity declares its interaction as an identity flow",
      meta["scenario"]["type"] == "identity-flow")
check("progress is shown to the learner", "progress:" in copy_code)
check("three parties are defined", len(ACTOR_IDS) == 3, f"{ACTOR_IDS}")
check("and one of them is the identity provider",
      "act-idp" in ACTOR_IDS and
      re.search(r'id:\s*"act-idp",\s*\n\s*name:\s*"Identity provider"',
                copy_code) is not None)

# The three opt-in constraints. All three are declared because the argument of
# this activity depends on them; check-scenario.py then holds the content to
# them. See the opt-in note in that file.
check("it declares which kinds of step must exist",
      re.search(r'requireKinds:\s*\[\s*"authentication",\s*"authorisation"\s*\]',
                copy_code) is not None)
check("it declares that a flow must be able to stop in more than one place",
      re.search(r"requireDistinctStops:\s*3", copy_code) is not None)
check("and that its outcomes are declared in flow order, because that order "
      "is the precedence",
      re.search(r"outcomesInStepOrder:\s*true", copy_code) is not None and
      "COPY.outcomes.forEach" in activity_code)

check("the two decisions are separate steps",
      KINDS.count("authentication") == 2 and KINDS.count("authorisation") == 2,
      f"{KINDS}")
check("and they are performed by different parties in the main flow",
      re.search(r'id:\s*"step-check",\s*\n\s*actor:\s*"act-idp"', copy_code)
      is not None and
      re.search(r'id:\s*"step-decide",\s*\n\s*actor:\s*"act-app"', copy_code)
      is not None)

# The signal is worth reading because it is not always there.
check("the recap carries no signal", "signal: null" in STATES[9])
check("the states that introduce a concept carry one",
      all(re.search(r'signal:\s*"', STATES[at]) for at in (1, 2, 3, 5, 8)),
      "an introducing state has lost its signal")
check("the states that only practise or diagnose carry none",
      all("signal: null" in STATES[at] for at in (0, 4, 6, 7, 9)))


print("\n=== No term is used before something defines it =====================")

# APL-LAN-02, held at the source. Everything below is on screen before state
# two has defined anything, so none of the eight terms may appear in it — which
# is also why the identity provider's card is not on the board until state
# three, since the card is that term on screen.


def actor_block(actor_id):
    found = re.search(rf'id: "{actor_id}",(.*?)\n    \}}', copy_code, re.S)
    return learner_strings(found.group(1)) if found else ""


LEAD = re.search(r'\n  lead:\n((?:\s*"(?:[^"\\]|\\.)*"(?:\s*\+)?\n)+)', copy_code)
OPENING = " ".join([
    learner_strings(LEAD.group(1)) if LEAD else "",
    learner_strings(blocks_for("objectives", copy_code)[0]),
    actor_block("act-user"),
    actor_block("act-app"),
    learner_strings(STATES[0]),
]).lower()

TAUGHT_ON_TWO = {
    "identity": r"\bidentit(?:y|ies)\b",
    "account": r"\baccounts?\b",
    "authentication": r"\bauthenticat\w*",
    "authorisation": r"\bauthoris\w*",
}
TAUGHT_ON_THREE = {
    "identity provider": r"\bidentity provider\b",
    "credential": r"\bcredentials?\b",
    "token": r"\btokens?\b",
    "session": r"\bsessions?\b",
}

check("the opening state names both parties it shows",
      "maya patel" in OPENING and "expenses application" in OPENING)
for term, pattern in dict(TAUGHT_ON_TWO, **TAUGHT_ON_THREE).items():
    check(f"{term!r} is not on screen before state two",
          re.search(pattern, OPENING) is None,
          (re.search(pattern, OPENING) or [""])[0]
          if re.search(pattern, OPENING) else "")
STATE_TWO_TEXT = learner_strings(STATES[1]).lower()
for term, pattern in TAUGHT_ON_THREE.items():
    check(f"{term!r} is not on screen before state three",
          re.search(pattern, STATE_TWO_TEXT) is None)
check("the third party is held back until the state that defines it",
      "parties: 2" in STATES[0] and "parties: 2" in STATES[1] and
      all("parties:" not in STATES[at] for at in range(2, 10)),
      "the identity provider card is that term on screen")
check("and the board knows how many lanes it has",
      re.search(r'parties\.setAttribute\("data-count"', activity_code)
      is not None and
      re.search(r'board\.setAttribute\("data-count"', activity_code)
      is not None)


print("\n=== The three words come before any flow ============================")

check("state two distinguishes the three on one concrete case",
      "reveal:" in STATES[1] and "rows:" in STATES[1] and
      "keyTerms:" in STATES[1])
check("and it runs nothing",
      "run:" not in STATES[1] and "expect:" not in STATES[1])
check("no flow is run before it",
      "run:" not in STATES[0] and "expect:" not in STATES[0])
check("identity is defined as who the account represents",
      "the person or system an account represents" in lower)
check("authentication is defined as evidence checked",
      "checking evidence that a party is who it claims to be" in lower)
check("authorisation is defined as deciding what an identity may do",
      "deciding what an authenticated identity may do" in lower)

# THREE JOBS, THREE PLACES, AND NOTHING ON THIS SCREEN TWICE. The revealed rows
# put the three words on ONE CONCRETE CASE; the key-terms block DEFINES them;
# the feedback afterwards adds what neither of them says. An earlier version had
# the rows defining the terms as well, and the feedback restating all three a
# level higher — the same content in three places on one screen.
REVEAL = blocks_for("reveal", copy_code)
ROWS_TEXT = learner_strings(REVEAL[0].split("feedback:")[0]).lower() \
    if REVEAL else ""
REVEAL_FEEDBACK = learner_strings("feedback:".join(REVEAL[0].split("feedback:")[1:])
                                  ).lower() if REVEAL else ""

check("the revealed rows put the three words on one concrete case",
      "that is her identity" in ROWS_TEXT and
      "that check is authentication" in ROWS_TEXT and
      "that decision is authorisation" in ROWS_TEXT,
      ROWS_TEXT)
for fragment in ["the person or system an account represents",
                 "the record a system keeps for one identity",
                 "checking evidence that a party is who it claims to be",
                 "deciding what an authenticated identity may do"]:
    check(f"and they do not also define it: {fragment[:34]}…",
          fragment not in ROWS_TEXT,
          "the key-terms block is where a definition lives")
check("the feedback afterwards adds what the rows do not say",
      "the third cannot be answered until the first has been" in REVEAL_FEEDBACK)
check("and does not restate the three one abstraction higher",
      "identity is who the account stands for" not in REVEAL_FEEDBACK and
      "authentication is the check on the evidence" not in REVEAL_FEEDBACK)


def sentences(text):
    return {s.strip() for s in re.split(r"(?<=[.?!])\s+", text)
            if len(s.strip()) > 24}


check("no sentence appears twice on that screen",
      not (sentences(ROWS_TEXT) & sentences(REVEAL_FEEDBACK)),
      f"{sorted(sentences(ROWS_TEXT) & sentences(REVEAL_FEEDBACK))}")


print("\n=== A successful sign-in is watched before anything is asked ========")

check("state three runs a worked example",
      'run: "worked"' in STATES[2])
check("and expects the flow to run to the end",
      'expect: "out-allowed"' in STATES[2])
check("the only outcome that runs to the end is the one that is allowed",
      re.search(r'id:\s*"out-allowed",\s*\n\s*stopsAt:\s*null,\s*\n\s*'
                r'result:\s*"allowed"', copy_code) is not None)
check("the learner is asked to predict nothing before it",
      "choices:" not in STATES[0] and "choices:" not in STATES[1] and
      "choices:" not in STATES[2])
check("its settings are shown as values rather than as controls",
      'settingsMode: "values"' in STATES[2])
check("and the settings are handed over on the next state",
      'settingsMode: "controls"' in STATES[3])


print("\n=== Both kinds of failure are demonstrated before any diagnosis =====")

check("state four is a refusal after a successful sign-in",
      'expect: "out-denied"' in STATES[3])
check("state six is a sign-in that fails at the identity provider",
      'expect: "out-refused"' in STATES[5])
check("the first diagnosis comes after both of them",
      "choices:" in STATES[6] and
      all("choices:" not in STATES[at] for at in range(0, 6)))
check("both demonstrations carry their own explanation",
      "onExpect:" in STATES[3] and "onExpect:" in STATES[5])
check("and each is followed by a principle, stated after it was watched",
      "principle:" in STATES[3] and "principle:" in STATES[5])
check("the two failures stop at different steps",
      re.search(r'id:\s*"out-refused",\s*\n\s*stopsAt:\s*"step-check"',
                copy_code) is not None and
      re.search(r'id:\s*"out-denied",\s*\n\s*stopsAt:\s*"step-decide"',
                copy_code) is not None)
check("the refused sign-in is stated to stop before there is an identity",
      "never had an identity to decide anything about" in lower)
check("and the refused action is stated to leave the sign-in untouched",
      "nothing in the sign-in changed" in lower)


print("\n=== Support reduces =================================================")

hints = re.findall(r'hint:\s*"([^"]*)"', copy_code)
check("three steps carry a hint", len(hints) == 3, f"found {len(hints)}")
check("the two guided states after the worked example carry one",
      "hint:" in STATES[3] and "hint:" in STATES[4])
check("the state that withdraws it is the second kind of failure",
      "hint:" not in STATES[5])
check("the first diagnosis carries a hint", "hint:" in STATES[6])
check("and the second does not", "hint:" not in STATES[7])
check("the second diagnosis also asks the learner to produce it",
      "opensAfterChoice: true" in STATES[7] and "expect:" in STATES[7])
check("nothing is offered to run on the first diagnosis",
      "run:" not in STATES[6] and "settingsMode:" not in STATES[6])
# A hint that names the answer answers the question it is meant to scaffold.
for text in hints:
    # A hint may name the STAGE the learner should watch — that is where to
    # look. It must not name the ANSWER, which for these states is which of
    # the two questions failed. "the authorisation check" is a place on the
    # board; "this is an authorisation failure" would be the answer.
    check(f"a hint points at evidence rather than naming the answer: "
          f"{text[:34]}…",
          not re.search(r"\b(?:authentication|authorisation) (?:failure|"
                        r"problem|refusal)\b", text.lower()),
          text)


print("\n=== Authentication is not overclaimed ===============================")

for pattern in [r"\bproves\b", r"\bproof\b", r"\bproved\b",
                r"authentication proves", r"confirms who (?:you|they) are",
                r"establishes beyond"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None,
          (re.search(pattern, lower) or [""])[0] if
          re.search(pattern, lower) else "")
check("the check is described as evidence, checked",
      "the evidence held up" in lower)
check("and the credential is evidence presented in support of a claim",
      "the evidence a party presents in support of a claim about who it is"
      in lower)


print("\n=== Tokens are described accurately =================================")

check("a token is data issued when a sign-in succeeds",
      "data the identity provider issues when a sign-in succeeds" in lower)
check("it carries claims, and claims are explained in place",
      "carries claims" in lower and
      "statements about the account" in lower)
check("the application validates it before using what is in it",
      "the application validates it before using them" in lower and
      "checks where the token came from before it reads anything in it"
      in lower)
check("the token is stated not to carry what the application allows",
      "it does not say what the expenses application allows" in lower)
for pattern in [r"token (?:carries|contains|holds|includes) (?:the )?permission",
                r"token (?:is|as) (?:an )?encrypted password",
                r"token replaces the password",
                r"token (?:grants|gives) (?:access|permission)"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)
# The word is allowed exactly where the activity is denying it, and nowhere
# else: the same treatment Pick the pipe gives to "guarantee".
encrypted = re.findall(r"[^.]*encrypted[^.]*", lower)
check("the only mention of an encrypted password is one the activity refutes",
      len(encrypted) == 1 and "the user's password" in encrypted[0],
      f"{encrypted}")
check("and the refutation is the sentence beside it",
      "a token is not a password in another form" in lower)


print("\n=== The identity provider's role is bounded =========================")

check("it is defined as authenticating and giving evidence",
      "a service that authenticates identities and gives applications "
      "evidence of that authentication" in lower)
check("and as not deciding what an application allows",
      "it does not decide what an application allows" in lower)
check("the state that could teach otherwise says otherwise outright",
      "the identity provider did not decide that maya may approve anything"
      in lower)
check("and puts the rule in the application that holds the action",
      "the expenses application decides that approving a claim needs the "
      "expense approvers group" in lower)
for pattern in [r"identity provider (?:decides|grants|allows|controls) what",
                r"identity provider (?:gives|grants) (?:her |them )?access",
                r"identity provider holds the permissions"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== Signing in does not imply access ================================")

check("the principle is stated after the refusal has been watched",
      "a sign-in that succeeds says nothing about what that identity may "
      "then do" in lower)
check("and every application is stated to decide its own actions",
      "every application still decides its own actions" in lower)
check("a refusal after sign-in is not framed as an incomplete sign-in",
      "nothing in the sign-in changed" in lower)
for pattern in [r"signing in (?:gets|means|grants|gives)",
                r"once (?:you are |they are )?signed in,? (?:you|they) can",
                r"logged in means", r"sign-in grants"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== Sessions are described accurately ===============================")

check("a session is the continuing interaction after sign-in",
      "continuing interaction with a user after sign-in" in lower)
check("and its purpose is stated as not signing in again",
      "so she is not sent to sign in again on every page" in lower)
for pattern in [r"session (?:grants|allows|authorises|permits)",
                r"the session decides", r"session (?:is|are) the token",
                r"session carries (?:the )?permission"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== The two failures stay distinct ==================================")

check("the recap of the difference is stated as two problems, not one",
      "is not one problem. it is two" in lower)
check("and it says where each of them is put right",
      "put right in different places by different people" in lower)
# The card says it, in words and in an unfilled dashed outline, and NOTHING
# says it a second time underneath: a stage that never ran returns no result
# line at all. See lineFor() — the visible duplication the layer rule exists
# to stop is the one that used to be there.
check("a refused sign-in leaves the later stages saying they never ran",
      "never happened" in lower and
      re.search(r'if \(kind === "notRun"\) \{ return null; \}', activity_code)
      is not None)
check("and 'never happened' is not a softer way of saying 'stopped here'",
      re.search(r'notRun:\s*"Never happened"', copy_code) is not None and
      re.search(r'stopped:\s*"Stopped here"', copy_code) is not None)
check("the two diagnostic states cover one of each kind",
      '"authentication",\n          correct: true' in STATES[6].replace(
          "id: ", "") or "correct: true" in STATES[6])
check("and the classifications are the two words themselves",
      STATES[6].count('id: "authentication"') == 1 and
      STATES[6].count('id: "authorisation"') == 1 and
      STATES[7].count('id: "authentication"') == 1 and
      STATES[7].count('id: "authorisation"') == 1)


print("\n=== The architecture comparison is honest ===========================")

check("the comparison is run rather than described",
      "placement: true" in STATES[8] and 'expectPlacement: "local"' in STATES[8])
check("the alternative is an application holding its own staff passwords",
      "its own table of staff passwords" in lower)
check("its simplicity is named as an advantage",
      "its own table is the simpler thing to build" in lower)
check("and a case where it is enough is named",
      "may never need more than that" in lower)
check("the argument for one authentication authority is about this estate",
      "in this estate it is the poorer trade" in lower)
check("and it is grounded in a system this estate actually has",
      "service management" in lower and
      "staff identity" in
      (REPO / "data" / "estates" / "retail-reference.json")
      .read_text(encoding="utf-8"))
check("single sign-on is explained as one place, not one password everywhere",
      "the password is checked in one place; it is not sent to each "
      "application" in lower)
for pattern in [r"must (?:always )?use an identity provider",
                r"should always use", r"never (?:store|keep) passwords",
                r"always centralis", r"best practice"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)
# The misconception is named once, in the stem that refutes it.
sent_everywhere = re.findall(r"[^.]*sent to every application[^.]*", lower)
check("the misconception about one password is stated once, to be refuted",
      len(sent_everywhere) == 1, f"{sent_everywhere}")


print("\n=== Category first, product as instance =============================")

check("the identity provider is a category before it is a product",
      "holds staff accounts" in lower and
      "a service that authenticates identities" in lower)
check("the vendor example is named once",
      lower.count("entra") == 1, str(lower.count("entra")))
# CATEGORY FIRST, PRODUCT AS INSTANCE. This read "Microsoft Entra ID, and
# Okta is the same category" once, which puts a product first and then asks
# the reader to work out that a category was meant.
check("and it is named as one example among others of a category",
      "are both examples of identity providers" in lower)
check("nothing depends on which product it is",
      "whichever provider an organisation uses" in lower)
for term in ["tenant", "portal", "admin center", "admin centre",
             "enterprise application", "app registration", "consent screen"]:
    check(f"no product administration detail: {term!r}", term not in lower)


print("\n=== Deferred subjects stay deferred =================================")

DEFERRED = [
    "oauth", "saml", "jwt", r"\bclaims mapping\b", r"\brbac\b", r"\babac\b",
    "kerberos", "multi-factor", "multifactor", r"\bmfa\b",
    "conditional access", "refresh token", "token refresh",
    "certificate authentication", "service principal", "managed identit",
    "federation", "federated", "scope", "consent",
]
for term in DEFERRED:
    check(f"{term!r} is not taught here", re.search(term, lower) is None,
          (re.search(term, lower) or [""])[0] if re.search(term, lower) else "")
# One protocol is named once, where accuracy demands it, and the sentence
# beside it says the shape of the flow does not depend on which one it is.
check("one protocol is named exactly once",
      lower.count("openid connect") == 1, str(lower.count("openid connect")))
check("and only to say the flow does not depend on it",
      "does not depend on which one it is" in lower)
check("the teaching notes say where the deferred subjects are taught",
      "out of scope" in notes.lower() and "later activities" in notes.lower())


print("\n=== The terms this activity carries =================================")

GLOSSARY_BLOCK = blocks_for("glossary", copy_code)
GLOSSARY_KEYS = re.findall(r'^\s{4}"?([\w-]+)"?:\s*\{', GLOSSARY_BLOCK[0], re.M) \
    if GLOSSARY_BLOCK else []
DEFINITIONS = dict(zip(
    GLOSSARY_KEYS,
    [strip_markers(d) for d in
     re.findall(r'definition:\s*((?:"(?:[^"\\]|\\.)*"\s*\+?\s*)+)',
                GLOSSARY_BLOCK[0])] if GLOSSARY_BLOCK else []))
DEFINITIONS = {key: learner_strings(value) for key, value in DEFINITIONS.items()}

check("the activity carries a glossary", len(GLOSSARY_BLOCK) == 1)
check("and every entry has a definition",
      len(DEFINITIONS) == len(GLOSSARY_KEYS) and len(GLOSSARY_KEYS) > 0,
      f"{len(GLOSSARY_KEYS)} keys, {len(DEFINITIONS)} definitions")

MUST_DEFINE = ["identity", "authentication", "authorisation",
               "identity-provider", "account", "session", "token",
               "credential"]
for term in MUST_DEFINE:
    check(f"{term!r} has a definition", term in DEFINITIONS,
          f"defined: {sorted(DEFINITIONS)}")
check("and no more than those eight are defined",
      len(DEFINITIONS) == len(MUST_DEFINE), f"{sorted(DEFINITIONS)}")

for key, text in DEFINITIONS.items():
    check(f"the definition of {key!r} is short enough to read in place",
          0 < len(text.split()) <= 45, f"{len(text.split())} words")
INSTRUCTION_RE = re.compile(
    r"(?:^|[.!?]\s+)(?:press|click|run|set|choose|drag|select|go|open|try)\b")
for key, text in DEFINITIONS.items():
    check(f"the definition of {key!r} asks the learner to do nothing",
          INSTRUCTION_RE.search(text.lower()) is None, text)

MARKED = {(m.group(1)).lower() for m in MARKER_RE.finditer(copy_code)}
KEYED = {key.lower() for key in re.findall(r'\{\s*key:\s*"([\w-]+)"', copy_code)}
USED = MARKED | KEYED
check("every marked term resolves to a definition",
      MARKED <= {k.lower() for k in DEFINITIONS},
      f"undefined: {sorted(MARKED - {k.lower() for k in DEFINITIONS})}")
check("every key term resolves to a definition",
      KEYED <= {k.lower() for k in DEFINITIONS},
      f"undefined: {sorted(KEYED - {k.lower() for k in DEFINITIONS})}")
check("and every definition is used somewhere",
      {k.lower() for k in DEFINITIONS} <= USED,
      f"never used: {sorted({k.lower() for k in DEFINITIONS} - USED)}")

# Four and four. Eight definitions on one screen is a glossary wall.
KEY_TERM_COUNTS = [len(re.findall(r'\{\s*key:\s*"', block)) for block in STATES]
check("the terms are split across the two states that introduce them",
      KEY_TERM_COUNTS == [0, 4, 4, 0, 0, 0, 0, 0, 0, 0],
      f"{KEY_TERM_COUNTS}")

# Markers belong to the teaching panel and to nothing else, so a definition can
# never open over the board and the exported note stays ordinary Markdown.
PROPERTY_RE = re.compile(r'(?m)^\s*"?([A-Za-z_][\w-]*)"?:\s')
MARKER_HOMES = {"body", "cue"}


def enclosing_property(source, at):
    found = list(PROPERTY_RE.finditer(source[:at]))
    return found[-1].group(1) if found else ""


stray = sorted({enclosing_property(copy_code, m.start())
                for m in MARKER_RE.finditer(copy_code)} - MARKER_HOMES)
check("a marked term only ever appears in panel copy",
      not stray, f"markers found in {stray}")
check("the markup asks the builders for the component",
      "data-term-tips" in html)


print("\n=== Feedback explains, and nothing is scored ========================")

feedback_blocks = (blocks_for("onExpect", copy_code) +
                   blocks_for("principle", copy_code) +
                   blocks_for("feedback", copy_code))
joined = " ".join(learner_strings(b) for b in feedback_blocks).lower()
for word in ("incorrect", "well done", "correct", "try again", "score",
             "good job", "nice work"):
    check(f"feedback never says {word!r}", word not in joined)
for verdict in (r"you (?:are|were) wrong", r"that(?:'s| is) wrong",
                r"wrong answer", r"you got", r"\d+ out of \d+"):
    check(f"feedback never passes the verdict {verdict!r}",
          re.search(verdict, joined) is None)
cues = re.findall(r'cue:\s*"([^"]*)"', copy_code)
check("a cue reports a result rather than a verdict",
      not any(c in ("Correct", "Right", "Well done", "Yes", "No") for c in cues),
      f"{cues}")
check("every classification carries its own technical reason",
      (STATES[6] + STATES[7]).count("feedback: {") == 4,
      str((STATES[6] + STATES[7]).count("feedback: {")))
check("a classification that does not fit says what rules it out",
      lower.count("read the ticket again and try the other one") == 2)

kit = (REPO / "components" / "activity-kit.css").read_text(encoding="utf-8")
defined_tones = set(re.findall(r'\.feedback\[data-tone="([a-z]+)"\]', kit))
used_tones = set(re.findall(r'block\([^)]*?"([a-z]+)"\s*\)', activity_code))
check("every feedback tone is one the stylesheet defines",
      used_tones <= defined_tones,
      f"used {sorted(used_tones)}, defined {sorted(defined_tones)}")


print("\n=== Each layer says its own thing ===================================")

check("the board carries the sequence",
      "stage__number" in activity_code and "COPY.stepStates" in activity_code)
check("and what moved is drawn as its own thing, in the lane it arrived in",
      "function drawChip(" in activity_code and
      re.search(r'chip\.setAttribute\("data-lane", String\(to\)\)',
                activity_code) is not None)
check("the verdict names the state, and is not a second narration of it",
      "verdicts" in copy_code and 'data-hook="verdict"' in html and
      re.search(r'line:\s*"Authentication succeeded\. Authorisation denied',
                copy_code) is not None)
check("the party cards carry the state, and change with every run",
      "party__status" in activity_code and "COPY.status" in activity_code)
check("and the explanation is a separate block from the principle",
      'data-hook="principle"' in html and 'data-hook="feedback"' in html and
      re.search(r"\.principle\s*\{", css) is not None)
check("a check says which question it answers",
      "decisionLabels" in copy_code and "stage__decision" in activity_code)
check("and the lane it sits in is decided by the party performing it",
      "function lane(" in activity_code and
      re.search(r'card\.setAttribute\("data-lane", String\(from\)\)',
                activity_code) is not None)
check("and the column it sits in is its place in the sequence",
      re.search(r'card\.setAttribute\("data-column", String\(number\)\)',
                activity_code) is not None)


print("\n=== Affordance honesty ==============================================")

check("nothing in the markup is a disabled form control",
      not re.search(r"<(select|fieldset|input|button)[^>]*\sdisabled", html))
check("the settings are hidden before they open, not disabled",
      re.search(r'data-hook="settings"[^>]*hidden', html) is not None)
check("a read-only value stands in for them until then",
      'data-hook="scenario"' in html and 'settingsMode: "values"' in copy_code)
check("hiding by attribute is not defeated by an author display rule",
      re.search(r'\[hidden\]\s*\{[^}]*display:\s*none', css) is not None,
      "site.css sets .button { display: inline-flex }, which wins over [hidden]")
# The placement switch belongs to ONE state. A switch the learner can no longer
# see must not still be changing what a run does.
check("exactly one state claims the placement switch",
      len([one for one in STATES if "placement: true" in one]) == 1,
      f"{len([one for one in STATES if 'placement: true' in one])} states")
check("and it is the state that teaches the comparison",
      "placement: true" in STATES[8])
check("leaving that state puts the setting back",
      re.search(r"if \(!current\.placement\) \{ placement = AT_IDP; \}",
                activity_code) is not None,
      "a hidden switch must not still be changing what a run does")
check("the control is shown from the state itself, not from a high-water "
      "mark",
      re.search(r"placementGroup\.hidden = !\(current\.placement && open\)",
                activity_code) is not None,
      "a control kept on screen after its state would still be changing runs")
check("a demonstration control says it is one",
      'workedRunLabel: "Run worked example"' in copy_code and
      'run: "worked"' in copy_code)
check("and a run the learner sets up says that instead",
      'runLabel: "Run the flow"' in copy_code)
# A control on screen has to be doing something the whole time it is offered,
# and the awkward moment is a run part-drawn on the board. Pressing Run then
# starts the flow again with whatever the settings now say — which is what the
# label promises — rather than being swallowed. The headless suite presses it
# mid-run and proves the restarted run is the one that gets judged.
check("the run control is live at every moment it is on screen",
      re.search(r"function runFlow\(\) \{\s*\n\s*if \(runButton\.hidden\) "
                r"\{ return; \}", activity_code) is not None,
      "a press while a flow is filling in must not be swallowed")
check("nothing tracks a run in flight in order to ignore a press",
      "data-running" not in activity_code and
      re.search(r"\bif \(running\b", activity_code) is None and
      re.search(r"runButton\.disabled", activity_code) is None)
check("and pressing it again clears the board and starts over",
      re.search(r"function startRun\(\)\s*\{\s*stopClock\(\);"
                r"\s*clear\(flow\)", activity_code) is not None)
# The second control is honest in the other direction: it is absent once
# there is no next stage for it to move to.
check("the step-through control goes away when it has nothing left to do",
      re.search(r"stepButton\.hidden = !\(current\.run && open && !nothingLeft\)",
                activity_code) is not None and
      re.search(r"var nothingLeft = drawn && drawnAt >= drawn\.length && replay",
                activity_code) is not None)
check("and the run control only offers a replay when it would be one",
      "COPY.replayLabel" in activity_code and
      re.search(r"var replay = ranKey !== null && ranKey === keyOf\(context\(\)\)",
                activity_code) is not None)
# APL-INT-05. A control that is on screen is operable, full stop. An answered
# classification keeps its mark and stays pressable, so pressing it again
# re-reads its reason; an answered quick-check option does the same. Nothing in
# this activity is ever put beyond use, by either mechanism.
check("nothing is ever disabled at runtime",
      ".disabled" not in activity_code and
      not re.search(r"\bdisabled\s*=\s*true", activity_code),
      "a control is being put beyond use")
check("and nothing is ever marked aria-disabled either",
      "aria-disabled" not in activity_code,
      "aria-disabled is the same promise broken more quietly")
check("an answered classification keeps its mark and stays pressable",
      re.search(r'if \(!button\.getAttribute\("data-state"\)\)',
                activity_code) is not None and
      re.search(r'button\[data-state\]\s*\{[^}]*cursor:\s*pointer', css)
      is not None)
check("and only the first correct press settles the state",
      "if (!choice.correct || already) { return; }" in activity_code)


print("\n=== The sequence ends, and says so ==================================")

finish = re.search(r'finishLabel:\s*"([^"]*)"', copy_code)
carry_on = re.search(r'continueLabel:\s*"([^"]*)"', copy_code)
check("a finish label is defined", finish is not None)
check("it differs from the continue label",
      finish and carry_on and finish.group(1) != carry_on.group(1))
check("it says the sequence is over",
      finish and finish.group(1).lower().startswith("finish"))
check("it is used for the control that leads into the recap",
      "COPY.finishLabel" in activity_code and
      "COPY.states.length - 2" in activity_code)
check("the recap offers no further teaching control",
      "action:" not in STATES[9] and "run:" not in STATES[9] and
      "choices:" not in STATES[9])
check("the recap carries the terms and the flow",
      "recap: true" in STATES[9] and "recapPatterns" not in copy_code and
      "flowTitle:" in copy_code and "termsTitle:" in copy_code)
check("completing a step names the step it leads to",
      "advanceLead" in copy_code and
      re.search(r"nextLead\.textContent = COPY\.advanceLead", activity_code)
      is not None)
check("and it is named from the next state's own title, so it cannot drift",
      re.search(r"COPY\.advanceLead\(COPY\.states\[index \+ 1\]\.title\)",
                activity_code) is not None)
check("that line is above the control rather than after it",
      html.index('data-hook="next-lead"') < html.index('data-hook="advance"'))


print("\n=== The recap and the quick check ===================================")

RECAP = blocks_for("recap", copy_code)
check("the recap gives the flow in order", len(RECAP) >= 1 and
      len(re.findall(r"\{ party:", copy_code)) == 8,
      str(len(re.findall(r"\{ party:", copy_code))))
check("and marks the two decisions in it",
      len(re.findall(r'decision:\s*"', copy_code)) == 2)
check("the recap does not re-teach: it names the parties and the steps",
      "recap__decision" in css and "renderRecap" in activity_code)

QUIZ = blocks_for("quickCheck", copy_code)
STEMS = re.findall(r"\bstem:", copy_code)
check("a quick check exists", len(QUIZ) == 1)
check("it is short: five questions at most",
      1 <= len(STEMS) <= 5, f"{len(STEMS)} questions")
check("every question offers at least two answers",
      QUIZ and len(re.findall(r"options:\s*\[", QUIZ[0])) == len(STEMS),
      str(len(re.findall(r"options:\s*\[", QUIZ[0])) if QUIZ else 0))
check("exactly one answer per question is the fitting one",
      len(re.findall(r"fits:\s*true", copy_code)) == len(STEMS))

ANSWER_AT = []
if QUIZ:
    for options in re.findall(r"options:\s*\[(.*?)\n        \]", QUIZ[0], re.S):
        entries = re.split(r"\{\s*\n?\s*text:", options)[1:]
        ANSWER_AT.append([at for at, one in enumerate(entries, start=1)
                          if "fits: true" in one])
check("every question has exactly one fitting answer, in one place",
      all(len(at) == 1 for at in ANSWER_AT) and len(ANSWER_AT) == len(STEMS),
      f"{ANSWER_AT}")
POSITIONS = [at[0] for at in ANSWER_AT if len(at) == 1]
check("the first option is not the answer to most of them",
      POSITIONS.count(1) <= 1, f"{POSITIONS}")
check("and the answer moves around: at least three positions are used",
      len(set(POSITIONS)) >= 3, f"{POSITIONS}")
check("nothing shuffles the options at runtime",
      "Math.random" not in activity_code and "Math.random" not in copy_code and
      re.search(r"\bsort\s*\(", activity_code) is None,
      "the order has to survive a reload and be the same for two learners")
check("every answer carries its own technical reason",
      len(re.findall(r"\bwhy:", copy_code)) >= len(STEMS) * 2)
if QUIZ:
    quiz_text = learner_strings(QUIZ[0]).lower()
    check("no answer is scored, tallied or badged",
          re.search(r"\bscore\b|\bpoints\b|\bbadge\b|\bcorrect\b|"
                    r"\bwell done\b|\d+\s*(?:/|out of)\s*\d+", quiz_text)
          is None)
    check("and it says outright that nothing was scored",
          "nothing was scored" in quiz_text)
    check("the questions are about decisions, not about vocabulary",
          re.search(r"what does [^.?]*\bmean|which term|what is the term",
                    quiz_text) is None)
check("it can be left at any point",
      "backLabel" in copy_code and
      re.search(r'quizBack\.addEventListener\("click"', activity_code)
      is not None)


print("\n=== The export waits its turn, and reports only real work ===========")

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
    check("the artefact refuses before the activity is finished",
          "ready: false" in body)
    check("it reports only the runs the learner actually produced",
          "if (!produced[each.id]) { return; }" in activity_code)
    check("only the classifications they actually settled",
          "diagnosesSection" in body and "diagnoses[at]" in activity_code)
    check("and only the fields they actually filled in",
          "if (!value) { return; }" in activity_code)
check("the learner is asked the same two questions about a system of theirs",
      "ownWork:" in copy_code and
      len(re.findall(r'\{ id: "(?:app|authn|authz)"', copy_code)) == 3)
check("the artefact says it came from one fictional estate",
      "one fictional estate" in lower)
check("and that it is not a security standard",
      "not a security standard" in lower)
check("the metadata describes the artefact",
      "artefact" in meta and meta["artefact"]["name"])
check("and the domain artefact is what it produces",
      "trust boundary" in meta["artefact"]["name"].lower())


print("\n=== The model says what it is =======================================")

check("the recap says nothing was measured",
      "nothing here was measured" in lower)
check("and that a run is a fixed consequence of the settings",
      "fixed consequence of three settings" in lower)
check("the recap says it is one fictional estate",
      "one fictional estate" in lower)
check("modelNotes records what is simplified",
      "modelNotes" in meta and "no timing is modelled" in meta["modelNotes"])
check("and records the three deliberate simplifications",
      "the protocol is omitted" in meta["modelNotes"] and
      "one line of content" in meta["modelNotes"] and
      "group membership" in meta["modelNotes"])
check("no invented count of applications appears in the copy",
      re.search(r"\b(?:eleven|twelve|dozens of|hundreds of) applications",
                lower) is None)


print("\n=== Two copies stay independent =====================================")

check("no id lookups in the activity", "getElementById" not in activity_code)
check("the activity finds elements through the shell",
      activity_code.count("shell.$(") >= 10)
check("ids created at runtime carry the instance namespace",
      activity_code.count("shell.namespace +") >= 3)
check("so does the radio group name, or one copy would unset the other",
      'input.name = shell.namespace + "-placement"' in activity_code)
check("reset returns to the first state",
      re.search(r"onReset\(function[\s\S]*?index = 0", activity_code) is not None)
check("reset clears every run the artefact would report",
      re.search(r"onReset\(function[\s\S]*?produced = \{\}", activity_code)
      is not None)
check("reset clears the classifications",
      re.search(r"onReset\(function[\s\S]*?diagnoses = \{\}", activity_code)
      is not None)
check("reset clears what the learner typed about their own system",
      re.search(r"onReset\(function[\s\S]*?answers = \{\}", activity_code)
      is not None)
check("reset puts the placement back",
      re.search(r"onReset\(function[\s\S]*?placement = AT_IDP", activity_code)
      is not None)
check("reset stops a run that is still filling in",
      re.search(r"onReset\(function[\s\S]*?stopClock\(\)", activity_code)
      is not None)


print("\n=== Nothing rests on colour, and it survives a narrow screen ========")

check("every step state is a word in the row",
      re.search(r"stepStates:\s*\{[^}]*done:", copy_code) is not None and
      "COPY.stepStates[entry.kind]" in activity_code)
check("the mark beside it is decoration",
      'mark.setAttribute("aria-hidden", "true")' in activity_code)
check("a step that never ran is drawn as an outline as well as named",
      re.search(r'\[data-state="notRun"\][^{]*\{[^}]*border-style:\s*dashed',
                css) is not None)
check("no tone rule token is used as text anywhere in this activity",
      re.search(r"(?<![-\w])color:\s*var\(--tone-"
                r"(?:affirm|caution|warn|neutral)\)", css) is None,
      "the header of activity.css says these are rules, never text")
check("the lane grid exists only where there is room for it",
      re.search(r"@media \(min-width: 52rem\)", css) is not None and
      re.search(r'\.stage\[data-lane="1"\],', css) is not None and
      re.search(r"@supports \(display: contents\)", css) is not None)
# Below that the board is a numbered stack, and the number is what carries the
# order. It is text on every card, so nothing is lost.
check("and below it the sequence is carried by the stage numbers",
      "COPY.stageOf" in activity_code and
      re.search(r'stageOf:\s*function', copy_code) is not None)
check("a wide board scrolls inside itself rather than moving the page",
      re.search(r"\.board__scroll\s*\{[^}]*overflow-x:\s*auto", css)
      is not None)
check("and the layout is one column until there is room for two",
      re.search(r"\.identity-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css) is not None)
check("nothing in the board is given a fixed width",
      re.search(r"\.(?:flow|parties|board)[^{]*\{[^}]*[^-]width:\s*\d", css)
      is None,
      "a fixed width is what overflows a narrow screen")
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css)
check("the direction of a message has a text equivalent",
      "COPY.chipReading(actorName(step.actor)" in activity_code and
      'arrow.setAttribute("aria-hidden", "true")' in activity_code)
check("and it reads as one sentence rather than three fragments",
      re.search(r'chipReading:\s*function \(from, what, to\)', copy_code)
      is not None)
check("motion is reduced to a single update when asked for",
      "prefersReducedMotion" in activity_code and
      re.search(r"@media \(prefers-reduced-motion: reduce\)", css) is not None)
# activity_code has its comments stripped, so the reasoning is not readable
# from it — the raw file is. Both halves matter: the pace is per kind of
# stage, and the file says in as many words that it is not a measurement.
check("and the pace is stated as stages rather than as a latency",
      "var PACE = {" in activity_code and
      "NOT A LATENCY MODEL" in (ACTIVITY / "activity.js").read_text(encoding="utf-8"))


print("\n=== The activity, run ===============================================")

# What the source cannot show: that the authentication decision lands in the
# identity provider's column and the authorisation decision in the
# application's, that a refused sign-in leaves the later steps saying they
# never ran, and that reset twice gives the same page.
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


print("\n=== What only an engine can tell us =================================")

# This activity gates controls by state, so the cascade matters: a control
# hidden by attribute that an author `display` rule still renders would pass
# every assertion above. It skips when no browser is installed — see
# scripts/browser-smoke.py and docs/automated-loop.md.
SMOKE = REPO / "scripts" / "browser-smoke.py"
finished = subprocess.run(
    [sys.executable, str(SMOKE), str(ACTIVITY / "index.html"),
     "--visible", '[data-hook="board-title"]',
     "--visible", '[data-hook="parties"]',
     "--visible", '[data-hook="flow-empty"]',
     "--visible", '[data-hook="advance"]',
     "--visible", '[data-hook="objectives"]',
     "--hidden", '[data-hook="scenario"]',
     "--hidden", '[data-hook="settings"]',
     "--hidden", '[data-hook="placement"]',
     "--hidden", '[data-hook="run"]',
     "--hidden", '[data-hook="note"]',
     "--hidden", '[data-hook="key-terms"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="quiz"]',
     "--hidden", '[data-hook="feedback"]',
     "--hidden", '[data-hook="principle"]',
     "--hidden", '[data-hook="hint"]',
     "--hidden", '[data-hook="finish"]',
     "--forbid", "button[disabled]",
     "--forbid", "select[disabled]",
     "--forbid", "fieldset[disabled]",
     "--forbid", "input[disabled]",
     "--forbid", "[data-choice]",
     "--forbid", ".stage",
     "--forbid", ".chip",
     "--hidden", '[data-hook="step-through"]',
     "--hidden", '[data-hook="verdict"]',
     # The third party is the term "identity provider" on screen. It is in the
     # markup from the start and is not rendered until the state that defines
     # it, which is the kind of thing only an engine can confirm.
     "--hidden", '[data-party="act-idp"]',
     "--visible", '[data-party="act-user"]',
     "--visible", '[data-party="act-app"]',
     "--present", '[data-hook="parties"] > *', "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in finished.stdout:
    print("  SKIP  browser smoke test (no browser found — the cascade is "
          "unchecked here)")
else:
    check("the opening state renders as intended in a real browser",
          finished.returncode == 0, finished.stdout.strip())
    for line in finished.stdout.strip().splitlines():
        print("      " + line.strip())

# A narrow run with the WHOLE board drawn. One limit worth stating rather than
# glossing: the engine's headless window floors at about 500 CSS px, so this
# exercises the same stacked regime the board enters below 52rem rather than
# 320 exactly, and 320px itself is a manual check. The board is stepped rather
# than played so that all nine stages are on screen when the width is
# measured — the stacked reading is the tall one, and a board measured one
# stage in would not be measuring it.
narrow_run = subprocess.run(
    [sys.executable, str(SMOKE), str(ACTIVITY / "index.html"),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--present", ".stage", "--count", "9"],
    capture_output=True, text=True)
if "SKIP" in narrow_run.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("a run on a narrow screen does not push the page sideways",
          narrow_run.returncode == 0, narrow_run.stdout.strip())
    for line in narrow_run.stdout.strip().splitlines():
        print("      " + line.strip())

# THE WIDE ONE, WHICH IS THE NEW SHAPE. The board is now a horizontal grid of
# nine columns across the full width of the layout, and the failure mode of a
# horizontal grid is a page that scrolls sideways. It has its own scroller so
# it cannot do that, and this is what proves the scroller is doing its job
# rather than the page absorbing the overflow. Run to the end, so the widest
# possible board is on screen when the width is measured.
wide_run = subprocess.run(
    [sys.executable, str(SMOKE), str(ACTIVITY / "index.html"),
     "--width", "1400", "--no-overflow", "--settle-ms", "1200",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     # Stepped rather than played. The probe presses and reads in one tick, so
     # a played run would be measured one stage in; the step-through control
     # draws a stage per press, which puts the whole board on screen for the
     # width to be measured against — and proves that control works in a real
     # engine at the same time. Nine presses, because there are nine stages
     # and the control is gone after the last of them.
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--click", '[data-hook="step-through"]',
     "--visible", '[data-hook="board"]',
     "--visible", '[data-hook="verdict"]',
     "--visible", '[data-hook="parties"]',
     "--present", ".stage", "--count", "9",
     "--present", ".chip", "--count", "6"],
    capture_output=True, text=True)
if "SKIP" in wide_run.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the horizontal board on a wide screen does not overflow the page",
          wide_run.returncode == 0, wide_run.stdout.strip())
    for line in wide_run.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
