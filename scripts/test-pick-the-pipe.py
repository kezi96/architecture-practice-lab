#!/usr/bin/env python3
"""Regression tests for the teaching shape of Pick the pipe.

    python scripts/test-pick-the-pipe.py

check-scenario.py already proves the pattern-fit graph is coherent: every
offered choice and every fitting mechanism resolves, each requirement's
fitting mechanism is among its own choices, at least three different
mechanisms win, and every mechanism taught is also offered.
scripts/test-pick-the-pipe-run.js runs the activity headless and proves what
it does. These tests hold the INSTRUCTIONAL and TECHNICAL decisions in place,
which is a different question and the one that erodes under later editing:

  * both axes are taught, separately, before any unaided choice;
  * synchronous and asynchronous are defined by waiting, never by speed;
  * push is not equated with asynchronous, nor pull with synchronous;
  * no mechanism is placed in exactly one cell of a grid, and the three that
    refuse to be are named;
  * SOAP is a category with a contract, not a relic;
  * polling and file transfer are trade-offs, never condemned;
  * a queue teaches decoupling in time rather than a product;
  * every statement about an unavailable far side is conditional;
  * no mechanism fits more than one requirement;
  * the deferred subjects stay deferred;
  * the control into the recap says Finish, and nothing is scored;
  * every important term has a plain definition, every definition is used,
    and no definition hides something the learner has to do.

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
ACTIVITY = REPO / "domains" / "integration" / "activities" / "pick-the-pipe"
HEADLESS = REPO / "scripts" / "test-pick-the-pipe-run.js"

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
    """Every string literal the learner can see, with concatenation joined.

    Term markers are removed first, so every assertion in this file is about
    the sentence a learner actually reads rather than about the markup that
    carries its definition.
    """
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

PATTERN_IDS = re.findall(r'id:\s*"(pat-[^"]+)",\s*\n\s*name:', copy_code)
PATTERN_NAMES = re.findall(r'id:\s*"pat-[^"]+",\s*\n\s*name:\s*"([^"]+)"',
                           copy_code)
REQUIREMENT_IDS = re.findall(r'id:\s*"(req-[^"]+)"', copy_code)
FITS = re.findall(r'fits:\s*"(pat-[^"]+)"', copy_code)
CHOICE_SETS = [re.findall(r'"(pat-[^"]+)"', block)
               for block in re.findall(r"choices:\s*\[([^\]]*)\]", copy_code)]


print("\n=== State progression ===============================================")

check("eleven states are defined", len(STATES) == 11, f"found {len(STATES)}")
check("every state has a title",
      len([b for b in STATES if re.search(r'title:\s*"', b)]) == len(STATES))
check("the activity declares its choices as a pattern fit",
      meta["scenario"]["type"] == "pattern-fit")
check("progress is shown to the learner", "progress:" in copy_code)
check("six mechanisms are defined", len(PATTERN_IDS) == 6, f"{PATTERN_IDS}")
check("six requirements are defined", len(REQUIREMENT_IDS) == 6,
      f"{REQUIREMENT_IDS}")

# The two opt-in constraints. Both are declared because the argument of this
# activity depends on them; check-scenario.py then holds the content to them.
check("it declares a minimum number of distinct winners",
      re.search(r"minDistinctFits:\s*3", copy_code) is not None)
check("and that every mechanism it teaches is also offered",
      re.search(r"exerciseAllPatterns:\s*true", copy_code) is not None)

# The signal is worth reading because it is not always there. A state that
# practises something already named, or that recaps, carries none.
check("the recap carries no signal", "signal: null" in STATES[10])
check("the states that introduce a concept carry one",
      all(re.search(r'signal:\s*"', STATES[at]) for at in (1, 2, 3, 4, 8, 9)),
      "an introducing state has lost its signal")
check("the states that only practise carry none",
      all("signal: null" in STATES[at] for at in (0, 5, 6, 7)))


print("\n=== Both axes are taught before either is applied ===================")

axis_states = STATES[1] + STATES[2]
check("state two is about who starts",
      "Push and pull" in STATES[1] and 'demos: ["pat-poll", "pat-webhook"]'
      in STATES[1])
check("state three is about whether the starter waits",
      "Synchronous and asynchronous" in STATES[2] and
      'demos: ["pat-rest", "pat-queue"]' in STATES[2])
check("both are worked examples, not questions",
      all('runKind: "demo"' in STATES[at] for at in (1, 2)))
check("no requirement is put to the learner before them",
      all("requirement:" not in STATES[at] for at in (0, 1, 2, 3)))
check("the first requirement comes after both axes and the outage",
      'requirement: "req-stock-check"' in STATES[4])
check("neither axis waits for the recap",
      "Push and pull" in axis_states and
      "Synchronous and asynchronous" in axis_states)


print("\n=== Synchronous and asynchronous, stated by waiting =================")

check("asynchronous is defined by what the starter does not need",
      "does not need the receiving work finished in the same interaction"
      in lower)
check("synchronous is defined by needing the exchange finished first",
      "needs the exchange finished before it can carry on" in lower)
check("and the activity says outright that this is not about speed",
      "is not a statement about speed" in lower)
check("an asynchronous run still finishes the work, and says when",
      "raised the invoice thirteen seconds later" in lower)

# The sentences that are easy to write and wrong.
WRONG_ASYNC = [
    r"asynchronous (?:means|is) (?:slow|slower|later)",
    r"a queue is slow", r"queues are slow", r"asynchronous, so it is slower",
    r"synchronous (?:means|is) fast",
]
for pattern in WRONG_ASYNC:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== Push and pull, and kept a separate axis =========================")

check("a push is defined as the holder starting",
      "the system that holds the information starts a push" in lower)
check("a pull is defined as the wanter starting",
      "the system that wants it starts a pull" in lower)
check("the two questions are named as two questions",
      "two questions, asked separately" in lower or
      "those are two separate questions" in lower)
check("push is explicitly not asynchronous",
      "push and asynchronous are not the same thing" in lower)
check("a push that waits is demonstrated and named",
      "both were pushes. only one waited" in lower)
check("request and response is not treated as inherently a pull",
      "a request and a response is not always a pull" in lower)

for pattern in [r"push (?:means|is) asynchronous", r"pull (?:means|is) synchronous",
                r"push, so it is asynchronous", r"asynchronous means push"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== No false two-by-two =============================================")

check("the recap refuses the grid",
      "do not fall into a tidy grid" in lower)
check("and says a grid that forces them is wrong about the mechanism",
      "is wrong about the mechanism" in lower)
check("polling is named as pull, synchronous per check, and not per process",
      "each check is synchronous" in lower and "the process is not" in lower)
check("a file transfer is named as a push at one end and a pull at the other",
      "a push at one end and a pull at the other" in lower)
check("and the learner watches both ends of one transfer",
      "pushed the file to the folder" in lower and "pulled it out" in lower)
check("a queue is named as leaving a wait behind",
      "leaves a short one on whatever accepts the message" in lower)
check("no learner copy claims the grid is complete",
      re.search(r"every mechanism (?:is|sits|falls) in", lower) is None)


print("\n=== REST and HTTP ===================================================")

check("a REST API is introduced as a request and a response",
      "an endpoint, a request and a response" in lower)
check("with a real endpoint",
      "/api/stock/sku-4471" in lower)
check("and a payload example",
      '"available": 42' in copy_code)
check("it is not presented as the default others deviate from",
      "an api is not a better version of a file" in lower)
for term in ["maturity level", "hateoas", "richardson", "resource modelling",
             "hypermedia"]:
    check(f"{term!r} is not taught here", term not in lower)


print("\n=== SOAP is a category, not a relic =================================")

check("SOAP is introduced as a structured web-service approach",
      "soap is a structured web-service approach" in lower)
check("with a formal contract the receiver validates against",
      "validated the submission against that contract" in lower)
check("and it is stated to be in production now",
      "still carrying traffic in established estates" in lower)
check("the reason it fits is that it is what the other party publishes",
      "it is what the tax authority publishes" in lower)
for term in ["old rest", "obsolete", "legacy", "outdated", "wsdl",
             "superseded", "should be replaced"]:
    check(f"SOAP is never called {term!r}", term not in lower)
check("no learner copy requires reading XML to proceed",
      "<soap" not in lower and "xmlns" not in lower)


print("\n=== Webhook and polling are contrasted, and neither is condemned ====")

check("the push/pull step closes without a winner",
      "neither is better" in lower)
check("a pull is credited with needing nothing from the other system",
      re.search(r"needs nothing at all from", lower) is not None)
check("polling wins a requirement on the merits",
      '"req-invoice-poll"' in copy_code and
      re.search(r'id:\s*"req-invoice-poll"[\s\S]*?fits:\s*"pat-poll"',
                copy_code) is not None)
check("and is stated not to be a fallback",
      "that is not a fallback" in lower)
check("where polling is rejected, the cost is named rather than a verdict",
      "this would work, and here is what it costs" in lower)
check("the cost of polling is repeated calls and a delay",
      "repeated calls" in lower and "delay" in lower)
check("a webhook is stated to depend on the other system offering one",
      "a mechanism the other system does not offer is not available to you"
      in lower)
for pattern in [r"polling is (?:bad|wrong|inefficient|a hack)",
                r"never use polling", r"webhooks? (?:are|is) better",
                r"instead of polling"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== A queue teaches decoupling in time ==============================")

check("a queue is explained as the two never being up together",
      "never had to be working at the same moment" in lower)
check("temporal coupling is defined plainly before it is named",
      "have to be working at the same moment" in lower and
      "that is temporal coupling" in lower)
check("and the queue is stated not to remove every wait",
      "waited for the integration platform to accept the message, and "
      "nothing more" in lower)
check("the sender's wait on the accepting layer is shown, not hidden",
      "wait for the integration platform to accept the message" in lower or
      "waited for the integration platform to accept the message" in lower)
for term in ["kafka", "rabbitmq", "activemq", "service bus", "partition",
             "dead-letter", "dead letter", "consumer group", "broker",
             "exactly-once", "at-least-once", "idempoten"]:
    check(f"{term!r} is not taught here", term not in lower)


print("\n=== Batch and file transfer are legitimate ==========================")

check("a file transfer wins a requirement",
      re.search(r'id:\s*"req-forecast-file"[\s\S]*?fits:\s*"pat-file"',
                copy_code) is not None)
check("and it is stated that nothing is wrong with one",
      "there is nothing wrong with a scheduled file transfer" in lower)
check("the receiving system's constraint is what decides it",
      "reads a file and" in lower and "nothing else" in lower)
check("an API is rejected for the bulk requirement, not steered towards",
      "412,000 requests" in lower)
check("and the rejection argues from shape rather than from age",
      "it is a different shape, for a different requirement" in lower)
for pattern in [r"files? (?:are|is) (?:old|legacy|primitive|outdated)",
                r"modern (?:api|approach)", r"replace the file with"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)


print("\n=== The far side stops answering, stated conditionally ==============")

check("a synchronous caller cannot get its answer now",
      "cannot get the answer it needs now" in lower)
check("the sender on a queue MAY carry on",
      "may carry on, if " in lower)
check("and the condition is that something accepted the message",
      "accepted the message" in lower)
check("the activity says it does not know how long a message is held",
      "nothing in this scenario says how long" in lower)
check("a webhook that is not accepted makes no promise about another attempt",
      "this scenario does not say" in lower)
check("an outage is watched rather than described",
      'requireOutage: true' in copy_code and
      "requireOutage" in activity_code)
check("and every mechanism can be run under it",
      re.search(r"offers:\s*\[[^\]]*pat-soap", copy_code) is not None)

# The promises this activity must never make.
for pattern in [r"will be processed", r"the message is safe", r"is guaranteed",
                r"cannot be lost", r"never lost", r"nothing is lost",
                r"eventually processed", r"will be delivered",
                r"guaranteed delivery"]:
    check(f"no learner sentence says {pattern!r}",
          re.search(pattern, lower) is None)
# The word is allowed exactly where it is being denied, and nowhere else.
said = re.findall(r"[^.]*guarantee[^.]*", lower)
check("the only guarantee mentioned is one the activity refuses to make",
      len(said) == 1 and "not something a mechanism guarantees" in said[0],
      f"{said}")


print("\n=== No single best mechanism ========================================")

check("six requirements are satisfied by six different mechanisms",
      len(FITS) == 6 and len(set(FITS)) == 6, f"{FITS}")
check("every mechanism defined wins exactly one requirement",
      sorted(set(FITS)) == sorted(PATTERN_IDS), f"{sorted(set(FITS))}")
# A mechanism only ever offered where it wins is answerable by elimination
# rather than by reasoning, so every one of the six appears somewhere it does
# not fit as well.
for pattern_id in PATTERN_IDS:
    offered = [ids for ids in CHOICE_SETS if pattern_id in ids]
    check(f"{pattern_id} is offered somewhere it does not fit",
          len(offered) > 1, "it is only ever offered where it wins")
# A learner who has noticed the answer is always the first control has
# stopped reading the requirement.
for position, (fits, offered) in enumerate(zip(FITS, CHOICE_SETS), start=1):
    check(f"requirement {position} does not put its answer first",
          offered[0] != fits, f"{offered}")
check("and the answer is not in the same position twice running",
      all(a != b for a, b in
          zip([one.index(f) for f, one in zip(FITS, CHOICE_SETS)],
              [one.index(f) for f, one in zip(FITS, CHOICE_SETS)][1:])),
      f"{[one.index(f) for f, one in zip(FITS, CHOICE_SETS)]}")
check("the recap says there is no generally correct mechanism",
      "there is no generally correct mechanism here" in lower)
check("and the recap ranks nothing",
      re.search(r"\bbest\b|\bpreferred\b|\brecommended\b|\bshould always\b",
                lower) is None)
check("what decides each requirement is a property of the requirement",
      len(re.findall(r"decider:", copy_code)) == 6)


print("\n=== Deferred subjects stay deferred =================================")

DEFERRED = [
    "kafka", "rabbitmq", "event sourcing", "cqrs", "exactly-once",
    "idempoten", "dead-letter", "dead letter", r"\bretry\b", "retries",
    "backoff", "back off", "api gateway", "service mesh", "schema registry",
    "choreograph", "orchestrat", "ipaas", "esb", "circuit breaker",
    "oauth", "oidc", "saml", "mutual tls", "delivery semantics",
]
for term in DEFERRED:
    check(f"{term!r} is not taught here", re.search(term, lower) is None)
check("the teaching notes say where they are taught",
      "out of scope" in notes.lower() and "later activities" in notes.lower())


print("\n=== The terms this activity does carry ==============================")

TERMS = ["synchronous", "asynchronous", "push", "pull", "temporal coupling",
         "rest api", "http", "soap", "webhook", "polling", "message queue",
         "endpoint", "sftp", "contract"]
for term in TERMS:
    check(f"the activity uses the term {term!r}", term in lower)
check("no term is replaced by a friendlier one",
      not re.search(r"post box|letterbox|pigeonhole|conveyor belt|"
                    r"waiter|restaurant", lower))
# The workspace object is an INTERFACE throughout. "Pipe" is in the title and
# nowhere else, because the standard asks for one term per concept.
check("the body never calls an interface a pipe",
      "pipe" not in lower.replace("pick the pipe", ""),
      "the title word has leaked into the teaching copy")


print("\n=== Every important term has a nutshell definition ==================")

# The rule is in docs/interactive-learning-standard.md, "Nutshell
# definitions": keep the real terms, and never assume one is understood. The
# behaviour of the treatment is in scripts/test-pick-the-pipe-run.js; what is
# held here is that the definitions exist, are used, are short, and do not
# become the only place something is said.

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

# The terms this activity teaches in one sitting. Every one of them is a word
# a learner may be meeting for the first time.
MUST_DEFINE = ["push", "pull", "polling", "webhook", "synchronous",
               "asynchronous", "queue", "batch", "sftp", "rest", "soap"]
for term in MUST_DEFINE:
    check(f"{term!r} has a definition", term in DEFINITIONS,
          f"defined: {sorted(DEFINITIONS)}")

MARKED = {(m.group(1)).lower() for m in MARKER_RE.finditer(copy_code)}
# A definition reaches the learner one of two ways: as a [[marker]] reminder
# in the panel, or as an entry in a state's visible key-terms block.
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

for key, text in DEFINITIONS.items():
    check(f"the definition of {key!r} is short enough to read in place",
          0 < len(text.split()) <= 40, f"{len(text.split())} words")
# A definition is a reminder, not an instruction. Anything the learner has to
# DO belongs in the sentence around the term, where it cannot be missed.
INSTRUCTION_RE = re.compile(
    r"(?:^|[.!?]\s+)(?:press|click|run|set|choose|drag|select|go|open|try)\b")
for key, text in DEFINITIONS.items():
    check(f"the definition of {key!r} asks the learner to do nothing",
          INSTRUCTION_RE.search(text.lower()) is None, text)

print("\n=== Key terms: named once, defined once ============================")

# The teaching shape is: the workbench SHOWS the behaviour, the feedback NAMES
# it against what was just watched, and the key-terms block under the bench
# DEFINES it. Three jobs, three places, and no term explained twice on one
# screen. What is checked here is the naming and the defining; the headless
# run proves they land on the right screens and that a defined term carries no
# second definition in the panel.

KEY_TERM_KEYS = re.findall(r'\{\s*key:\s*"([\w-]+)"', copy_code)
check("the states that introduce something define their terms",
      len(KEY_TERM_KEYS) >= 12, f"{len(KEY_TERM_KEYS)} key terms in all")
check("a state that carries a signal is a state that defines terms",
      all(("keyTerms:" in STATES[at]) for at in (1, 2, 3, 4, 8, 9)),
      "a state introduces a concept and defines nothing")
check("and a state that only practises defines none",
      all("keyTerms:" not in STATES[at] for at in (0, 5, 6, 7, 10)),
      "a practice state has grown a glossary")

# A novice finishing the polling-against-webhook screen has to be able to
# answer five questions. These are the sentences that answer them.
check("what polling is, in this estate",
      "the notification service checks the customer platform again and again"
      in lower)
check("what a webhook is, in this estate",
      "the customer platform sends the new email address to the notification "
      "service the moment it changes" in lower)
check("which one is a pull, and why",
      "the system that wants the information starts the exchange" in lower and
      "that is polling, and it is a pull" in lower)
check("which one is a push, and why",
      "the system that has the new information starts the exchange" in lower and
      "that is a webhook, and it is a push" in lower)

check("what synchronous is, in this estate",
      "the order service waits for finance and inventory to answer before it "
      "carries on" in lower)
check("what asynchronous is, in this estate",
      "the order service carries on without waiting for the invoice to be "
      "raised" in lower)
check("and the run is named rather than defined a second time",
      "answered, because the invoice number comes back in that answer. that "
      "is synchronous" in lower and "that is asynchronous" in lower)


# Markers belong to the teaching panel and to nothing else. The requirement,
# the run, the readings, the mechanism tiles, the objectives and the artefact
# stay plain: a definition can then never open over the bench, a tile stays
# one control rather than a button inside a button, and the exported note is
# ordinary Markdown. Only `body` and `cue` are rendered through the component,
# so those are the only two properties a marker may sit in.
PROPERTY_RE = re.compile(r'(?m)^\s*"?([A-Za-z_][\w-]*)"?:\s')
MARKER_HOMES = {"body", "cue", "saw"}


def enclosing_property(source, at):
    """The property a character position belongs to."""
    found = list(PROPERTY_RE.finditer(source[:at]))
    return found[-1].group(1) if found else ""


stray = sorted({enclosing_property(copy_code, m.start())
                for m in MARKER_RE.finditer(copy_code)} - MARKER_HOMES)
check("a marked term only ever appears in panel copy",
      not stray, f"markers found in {stray}")
check("and markers are actually used there",
      len(list(MARKER_RE.finditer(copy_code))) >= len(DEFINITIONS))
check("the markup asks the builders for the component",
      "data-term-tips" in html)

TIP = (REPO / "components" / "term-tip.js").read_text(encoding="utf-8")
TIP_CSS = (REPO / "components" / "activity-kit.css").read_text(encoding="utf-8")
check("the term is a real button, so the keyboard reaches it",
      'createElement("button")' in TIP and 'word.type = "button"' in TIP)
check("its definition is exposed to assistive technology",
      'setAttribute("aria-describedby"' in TIP and
      'setAttribute("role", "tooltip")' in TIP)
check("the definition is not delivered as a title attribute",
      re.search(r'\.title\s*=|setAttribute\("title"', TIP) is None,
      "a title is hover-only in practice and cannot be dismissed")
check("focus opens it, so it is not hover-only",
      re.search(r'addEventListener\("focus"', TIP) is not None)
check("a tap opens it too", re.search(r'addEventListener\("click"', TIP)
      is not None)
check("Escape dismisses it without moving focus",
      TIP.count('"Escape"') >= 2)
check("the popover is hoverable, so a pointer can reach the definition",
      'addEventListener("mouseleave"' in TIP and "wrapper" in TIP)
check("it is kept inside the viewport on a narrow screen",
      "keepOnScreen" in TIP and "--term-shift" in TIP)
# Found in a real engine at 1400px: clamping to window.innerWidth leaves the
# popover a scrollbar's width past the content box, and the whole page gains
# a horizontal scrollbar. documentElement.clientWidth is the right reference.
check("and it is clamped against the content box, not the window",
      "documentElement" in TIP and "clientWidth" in TIP and
      "innerWidth" not in strip_comments(TIP),
      "window.innerWidth includes the scrollbar")
check("the id of each definition carries the instance namespace",
      "namespace" in TIP and 'id = (namespace' in TIP)
check("the word is bold and underlined, so nothing rests on colour",
      re.search(r"\.term__word\s*\{[^}]*font-weight:\s*700", TIP_CSS)
      is not None and
      re.search(r"\.term__word\s*\{[^}]*text-decoration:\s*underline", TIP_CSS)
      is not None)
check("the popover is capped so it cannot span a narrow screen",
      re.search(r"\.term__note\s*\{[^}]*max-width:\s*min\(", TIP_CSS)
      is not None)
check("hiding it by attribute is not defeated by an author display rule",
      re.search(r"\.term__note\[hidden\]\s*\{[^}]*display:\s*none", TIP_CSS)
      is not None)
# Nothing here moves, so there is nothing for a reduced-motion preference to
# reduce and the popover behaves identically either way.
term_css = re.findall(r"\.term[^{]*\{[^}]*\}", TIP_CSS)
check("the treatment has no animation, so reduced motion changes nothing",
      not any(re.search(r"transition|animation", rule) for rule in term_css),
      "an animated tooltip would need a reduced-motion variant")


print("\n=== Support reduces =================================================")

hints = re.findall(r'hint:\s*"([^"]*)"', copy_code)
check("three steps carry a hint", len(hints) == 3, f"found {len(hints)}")
check("the outage step and the first two requirements are the ones with hints",
      all("hint:" in STATES[at] for at in (3, 4, 5)))
for at in (6, 7, 8, 9):
    check(f"state {at + 1} has withdrawn the hint", "hint:" not in STATES[at],
          "the support has not been withdrawn")
check("the choice set never narrows, and the last offers every mechanism",
      [len(one) for one in CHOICE_SETS] == [4, 4, 4, 4, 5, 6],
      f"{[len(one) for one in CHOICE_SETS]}")

# A hint that names the mechanism answers the question it is meant to
# scaffold. It may point at a property of the requirement and no further.
for text in hints:
    named = [name for name in PATTERN_NAMES if name.lower() in text.lower()]
    check(f"a hint points at a property rather than naming the answer: "
          f"{text[:34]}…", not named, f"names {named}")


print("\n=== Feedback explains, and nothing is scored ========================")

feedback_blocks = (blocks_for("onFit", copy_code) +
                   blocks_for("demoFeedback", copy_code) +
                   blocks_for("complete", copy_code) +
                   blocks_for("principle", copy_code))
misses = blocks_for("onMiss", copy_code)
check("every requirement explains its fitting mechanism",
      len(blocks_for("onFit", copy_code)) == 6)
check("and every requirement explains every mechanism it rejects",
      len(misses) == 6)
check("every rejection is a block with a cue and a body",
      all(block.count("cue:") == block.count("body:") for block in misses))
check("the rejections cover every offered mechanism",
      sum(len(one) for one in CHOICE_SETS) - 6 ==
      sum(block.count("cue:") for block in misses),
      "a choice is offered with no explanation for it")

joined = " ".join(learner_strings(b) for b in feedback_blocks + misses).lower()
# "There is nothing wrong with a scheduled file transfer" is a statement
# about a mechanism. A verdict on the learner is a different thing, and the
# patterns below are what actually rules those out.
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

kit = (REPO / "components" / "activity-kit.css").read_text(encoding="utf-8")
defined_tones = set(re.findall(r'\.feedback\[data-tone="([a-z]+)"\]', kit))
used_tones = set(re.findall(r'block\([^)]*?"([a-z]+)"\s*\)', activity_code))
check("every feedback tone is one the stylesheet defines",
      used_tones <= defined_tones,
      f"used {sorted(used_tones)}, defined {sorted(defined_tones)}")


print("\n=== Behaviour, not labels ===========================================")

# Choosing and running used to be one press. They are two acts now: a
# mechanism is fitted into the channel between the two systems, and then run.
# That is the difference between answering a question and building something,
# and it is why the tiles left the panel for the bench.
check("a mechanism is fitted into the channel",
      "function fit(" in activity_code and "data-fitted" in activity_code)
check("and running it is a separate act",
      "runButton" in activity_code and
      re.search(r'runButton\.addEventListener\("click"', activity_code) is not None)
check("the bench moves a payload rather than only naming one",
      "benchTick" in activity_code and "data-at" in activity_code)
check("a mechanism can be dragged as well as pressed",
      'setAttribute("draggable"' in activity_code and
      'addEventListener("drop"' in activity_code)
check("but nothing depends on dragging",
      re.search(r'tile\.addEventListener\("click"', activity_code) is not None,
      "the keyboard route is to press the tile")
check("no control is ever disabled instead of absent",
      re.search(r"<(select|fieldset|input|button)[^>]*\sdisabled", html) is None)
check("hiding by attribute is not defeated by an author display rule",
      re.search(r"\[hidden\]\s*\{[^}]*display:\s*none", css) is not None)
check("a run is a sequence of ticks, drawn one at a time",
      "drawTick" in activity_code and "STEP_DELAY" in activity_code)
check("the sequence differs per mechanism, because it is data",
      len(re.findall(r"ticks:\s*\[", copy_code)) == 16,
      f"found {len(re.findall(r'ticks:\s*\[', copy_code))} tick lists")
check("request and response has a pull variant and a push variant",
      "ask:" in copy_code and "send:" in copy_code and
      'ctx.initiator === "source"' in activity_code)
check("every mechanism has an outcome for an unavailable far side",
      copy_code.count("unavailable:") == 8,
      f"found {copy_code.count('unavailable:')}")
check("the waiting column is written into the row, not only drawn",
      "COPY.runStates" in activity_code and "run__wait" in activity_code)
check("the direction of a message has a text equivalent",
      "COPY.directions" in activity_code and "visually-hidden" in activity_code)
check("the reading states both axes in sentences",
      "readingLabels" in copy_code and "drawReading" in activity_code)


print("\n=== Affordance honesty ==============================================")

check("nothing in the markup is a disabled form control",
      not re.search(r"<(select|fieldset|input|button)[^>]*\sdisabled", html))
check("nothing is disabled at runtime either",
      ".disabled" not in activity_code and
      not re.search(r"\bdisabled\s*=\s*true", activity_code),
      "a control is being put beyond use")
check("the far-side switch is hidden before it opens, not disabled",
      re.search(r'data-hook="far-side"[^>]*hidden', html) is not None)
check("a read-only value stands in for it until then",
      'data-hook="far-side-value"' in html and "farSide" in copy_code)
# It belongs to ONE step. A control on screen during the six requirements
# implies those requirements are about an outage; and the setting staying in
# effect behind a control the learner can no longer see is worse still.
check("exactly one state claims the availability control",
      len([one for one in STATES if "farSide: true" in one]) == 1,
      f"{len([one for one in STATES if 'farSide: true' in one])} states")
check("and it is the state that teaches the outage",
      "farSide: true" in STATES[3] and "requireOutage: true" in STATES[3])
check("the control is shown from the state, not from a high-water mark",
      "var ownsFarSide = Boolean(current.farSide)" in activity_code and
      "index >= openFrom()" not in activity_code,
      "index >= openFrom() leaves it on screen for the rest of the activity")
check("and leaving that state puts the setting back",
      re.search(r"if \(!ownsFarSide\) \{ far = ANSWERING; \}", activity_code)
      is not None,
      "a hidden switch must not still be changing what a run does")
check("and that value says the learner gets the control shortly",
      "you set it yourself" in lower)
# `[hidden]` is a user-agent rule and any author `display` beats it. Several
# things here are hidden by attribute, so the activity states it once.
check("hiding by attribute is not defeated by an author display rule",
      re.search(r'\[hidden\]\s*\{[^}]*display:\s*none', css) is not None,
      "site.css sets .button { display: inline-flex }, which wins over [hidden]")
check("a demonstration control says it is one",
      re.search(r'demo:\s*function[^}]*Worked example', copy_code) is not None)
check("and a run the learner sets up says that instead",
      re.search(r'run:\s*function[^}]*"Run — "', copy_code) is not None)
check("a tried mechanism keeps its mark and stays pressable",
      re.search(r'\[data-state="tried"\]', css) is not None and
      "aria-disabled" not in activity_code)


print("\n=== Nothing looks finished when it is half done =====================")

# The defect this holds shut: the instruction to run the SECOND worked example
# was the last sentence of ONE of the two feedback blocks, so a learner who
# ran the other one first was told nothing, saw no continue control, and read
# a paragraph that ended like a conclusion — at step 2 of 11. The headless run
# walks both orders; these keep the mechanism that fixed it.

check("what a step is still waiting for is derived, not written into a "
      "sentence",
      "stillToRun" in copy_code and
      re.search(r"function remaining\(current\)", activity_code) is not None)
check("and it is derived from the step's own list of demonstrations",
      re.search(r"function remaining\(current\)[\s\S]{0,200}current\.demos",
                activity_code) is not None)
check("no feedback block hand-writes 'run the other one'",
      re.search(r"now run the other", lower) is None,
      "an instruction on one branch of a two-branch step")
check("a worked example that has been run is marked as run",
      re.search(r"\bran:\s*\{", copy_code) is not None and
      'mark(patternId, "ran")' in activity_code)
check("and the mark is styled where the tiles actually are",
      re.search(r'\.tile\[data-state="ran"\]', css) is not None and
      re.search(r'\.tile\[data-state="tried"\]', css) is not None,
      "the tiles moved to the bench; the mark rules stayed in the panel")
check("completing a step names the step it leads to",
      "advanceLead" in copy_code and
      re.search(r"nextLead\.textContent = COPY\.advanceLead", activity_code)
      is not None)
check("and it is named from the next state's own title, so it cannot drift",
      re.search(r"COPY\.advanceLead\(COPY\.states\[index \+ 1\]\.title\)",
                activity_code) is not None)
check("that line is above the control rather than after it",
      html.index('data-hook="next-lead"') < html.index('data-hook="advance"'))
check("it is hidden again on every state change",
      re.search(r"nextLead\.hidden = true", activity_code) is not None)
check("a state that offers no mechanisms leaves none in the document",
      re.search(r"clear\(trayTiles\)", activity_code) is not None)


print("\n=== The bench survives a narrow screen, and reads at any size =======")

# Two small defects, both found in a real engine and both fixed in CSS alone.

# A. The token deliberately overshoots the channel on the wide layout, into
#    the two systems either side of it. Stacked, there is nothing either side
#    to overshoot into, and at 320px it pushed the page wider than the
#    viewport. It is capped and its travel is pulled inside the channel.
NARROW_BLOCKS = [found for found in
                 re.findall(r"@media \(max-width: 40rem\)\s*\{(.*?)\n\}",
                            css, re.S)]
narrow = next((one for one in NARROW_BLOCKS if "bench__payload" in one), None)
check("the narrow layout constrains the moving token",
      narrow is not None,
      "the overshoot is only safe where there is something to overshoot into")
# It also has to come AFTER the rules it overrides: both sit at the same
# specificity, so order is the only thing deciding which one wins. This is
# the mistake that made the first attempt at the fix do nothing at all.
check("and it is placed after the positions it overrides, or it does nothing",
      narrow is None or
      css.index(narrow) > css.rindex('.bench__payload[data-at="target"] '
                                     "{ left: 118%; }"),
      "same specificity: the later rule wins")
if narrow:
    block = narrow
    ends = [int(n) for n in
            re.findall(r'bench__payload\[data-at="(?:source|target)"\]\s*\{\s*'
                       r"left:\s*(\d+)%", block)]
    cap = re.search(r"bench__payload\s*\{[^}]*max-width:\s*(\d+)%", block)
    check("both ends of its travel stay inside the channel",
          len(ends) == 2 and cap is not None and
          min(ends) - int(cap.group(1)) / 2 >= 0 and
          max(ends) + int(cap.group(1)) / 2 <= 100,
          f"travel {ends} with a {cap.group(1) if cap else '?'}% cap")
    check("and it still travels, so the movement is not what was removed",
          len(set(ends)) == 2, f"{ends}")
    check("nothing is truncated to achieve it",
          "text-overflow" not in block and "ellipsis" not in block,
          "a truncated label is a defect, not a fix")

# B. A status word set in a rule colour. The tone tokens clear 3.5:1, which is
#    what a 4px rule needs and not what a line of type needs.
check("a status word takes a text-strength tone, not a rule one",
      re.search(r'\.bench__node\[data-state="waiting"\][^{]*\{[^}]*'
                r"color:\s*var\(--tone-caution-text\)", css) is not None and
      re.search(r'\.bench__node\[data-state="carrying"\][^{]*\{[^}]*'
                r"color:\s*var\(--tone-affirm-text\)", css) is not None and
      re.search(r'\.bench__node\[data-state="silent"\][^{]*\{[^}]*'
                r"color:\s*var\(--tone-warn-text\)", css) is not None)
check("while the rule beside it keeps the rule token",
      re.search(r"border-color:\s*var\(--tone-affirm\)", css) is not None)
check("no tone rule token is used as text anywhere in this activity",
      re.search(r"(?<![-\w])color:\s*var\(--tone-"
                r"(?:affirm|caution|warn|neutral)\)", css) is None,
      "the header of activity.css says these are rules, never text")

tokens = (REPO / "assets" / "css" / "tokens.css").read_text(encoding="utf-8")
check("the text-strength tones are real tokens, in both themes",
      tokens.count("--tone-affirm-text") == 2 and
      tokens.count("--tone-caution-text") == 2 and
      tokens.count("--tone-warn-text") == 2)
contrast = (REPO / "scripts" / "check-contrast.py").read_text(encoding="utf-8")
check("and the contrast check measures them at 4.5:1, not 3:1",
      contrast.count('"--tone-affirm-text"') >= 3 and
      re.search(r'"--tone-affirm-text", "--colour-surface", 4\.5', contrast)
      is not None,
      "a comment that is not checked is a wish")


print("\n=== The recap, the quick check and the way back in ==================")

check("the recap gives each mechanism a line about what was watched",
      len(re.findall(r"\bsaw:", copy_code)) == 6,
      f"{len(re.findall(r'saw:', copy_code))} lines")
check("and those lines recall this estate rather than defining the term",
      all(term in lower for term in
          ("the customer website asked for a stock figure",
           "the notification service asked again and again")))
check("the general 'what it is for' line is still what the export carries",
      len(re.findall(r"\bforWhat:", copy_code)) == 6 and
      "each.forWhat" in activity_code)
check("the two columns are separate blocks, so a narrow screen can stack them",
      'data-hook="recap"' in html and 'class="pipe-workspace"' in html and
      html.index('data-hook="recap"') < html.index("estate-panel"))
check("the layout is one column until there is room for two",
      re.search(r"\.pipe-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css) is not None and
      re.search(r"@media \(min-width: 62rem\)\s*\{\s*\[data-activity="
                r'"pick-the-pipe"\]\s*\.pipe-layout', css) is not None)
check("and nothing in the recap or the check is given a fixed width",
      re.search(r"\.(?:recap-list|quiz)[^{]*\{[^}]*[^-]width:\s*\d", css)
      is None,
      "a fixed width is what overflows a narrow screen")

QUIZ = blocks_for("quickCheck", copy_code)
STEMS = re.findall(r"\bstem:", copy_code)
check("a quick check exists", len(QUIZ) == 1)
check("it is short: five questions at most",
      1 <= len(STEMS) <= 5, f"{len(STEMS)} questions")
check("every question offers at least two answers",
      len(re.findall(r"options:\s*\[", copy_code)) == len(STEMS))
check("exactly one answer per question is the fitting one",
      len(re.findall(r"fits:\s*true", copy_code)) == len(STEMS),
      f"{len(re.findall(r'fits: true', copy_code))} for {len(STEMS)} questions")

# Where the fitting answer sits, question by question. Authored, never
# shuffled: a runtime shuffle would give two learners different pages and
# would change under a reload. The headless run proves the same thing by
# pressing the options; this proves the SOURCE is what makes it deterministic.
ANSWER_AT = []
if QUIZ:
    for options in re.findall(r"options:\s*\[(.*?)\n        \]", QUIZ[0], re.S):
        entries = re.split(r"\{\s*text:", options)[1:]
        ANSWER_AT.append([at for at, one in enumerate(entries, start=1)
                          if "fits: true" in one])
check("every question has exactly one fitting answer, in one place",
      all(len(at) == 1 for at in ANSWER_AT) and len(ANSWER_AT) == len(STEMS),
      f"{ANSWER_AT}")
POSITIONS = [at[0] for at in ANSWER_AT if len(at) == 1]
check("the first option is not the answer to most of them",
      POSITIONS.count(1) <= 2, f"{POSITIONS}")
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
          is None,
          "retrieval practice, not a test")
    check("and it says outright that nothing was scored",
          "nothing was scored" in quiz_text)
    check("the questions are about decisions, not about vocabulary",
          re.search(r"what does .* mean|which term|what is the term",
                    quiz_text) is None)
check("it can be left at any point",
      "backLabel" in copy_code and
      re.search(r'quizBack\.addEventListener\("click"', activity_code)
      is not None)

check("a way back into the mechanisms is offered",
      "replayLabel" in copy_code and "replayTarget" in copy_code)
check("and it goes to the one state where every mechanism can be run",
      re.search(r"replayTarget: true", copy_code) is not None and
      re.search(r'offers:\s*\[[^\]]*pat-soap[^\]]*\][\s\S]{0,200}'
                r"replayTarget: true", copy_code) is not None)
check("going back clears nothing",
      re.search(r'replayButton\.addEventListener\("click"[\s\S]{0,400}?\}\);',
                activity_code) is not None and
      not re.search(r'replayButton\.addEventListener\("click"[\s\S]{0,400}?'
                    r"(?:settled = \{\}|shell\.reset)", activity_code),
      "the way back must not throw away settled requirements")
check("a state already completed offers its route onward again",
      "completed[index]" in activity_code and
      re.search(r"completed\[index\] = true", activity_code) is not None)
check("and a reset still clears that record",
      re.search(r"onReset\(function[\s\S]*?completed = \{\}", activity_code)
      is not None)
check("Finish leads to the thing the learner takes away",
      "finishRecapLabel" in copy_code and
      re.search(r'finishButton\.addEventListener\("click"[\s\S]{0,300}'
                r"artefactBlock", activity_code) is not None)
def button_for(hook):
    """The <button> tag carrying a data-hook, whitespace and order aside."""
    found = re.search(r"<button\b[^>]*\bdata-hook=\"" + hook + r"\"[^>]*>", html)
    if found:
        return found.group(0)
    found = re.search(r"<button\b[^>]*>", html)
    return ""


check("the ways back in are secondary, and Finish is not",
      'data-variant="secondary"' in button_for("quick-check") and
      'data-variant="secondary"' in button_for("replay") and
      "button--primary" in button_for("finish") and
      'data-variant="secondary"' not in button_for("finish"),
      "the action hierarchy at the recap is not visible")


print("\n=== The sequence ends, and says so ==================================")

finish = re.search(r'finishLabel:\s*"([^"]*)"', copy_code)
carry_on = re.search(r'continueLabel:\s*"([^"]*)"', copy_code)
check("a finish label is defined", finish is not None)
check("it differs from the continue label",
      finish and carry_on and finish.group(1) != carry_on.group(1))
check("it says the sequence is over",
      finish and finish.group(1).lower().startswith("finish"),
      f"says {finish.group(1)!r}" if finish else "")
check("it is used for the control that leads into the recap",
      "COPY.finishLabel" in activity_code and
      "COPY.states.length - 2" in activity_code)
check("the recap offers no further teaching control",
      "action:" not in STATES[-1] and "demos:" not in STATES[-1] and
      'requirement: "req-' not in STATES[-1])
check("the recap consolidates every mechanism",
      "recapPatterns: true" in STATES[10] and "recapPatterns" in activity_code)


print("\n=== The export waits its turn =======================================")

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
    check("it reports only requirements the learner actually settled",
          "if (!settled[need.id]) { return; }" in body)
    check("it reads no control", ".value" not in body and "far" not in body)
check("the artefact says the requirements are from one fictional estate",
      "one fictional estate" in lower)
check("and that it is a record of decisions, not a standard",
      "not an integration standard" in lower)
check("its outage section is conditional",
      "may continue if the" in lower)
check("the metadata describes the artefact",
      "artefact" in meta and meta["artefact"]["name"])


print("\n=== The model says what it is =======================================")

check("the clock is stated to be part of the scenario",
      "the times are part of the scenario" in lower)
check("and that nothing is measured", "nothing here is measured" in lower)
check("the recap says it is one fictional estate",
      "this is one fictional estate" in lower)
check("modelNotes records the simplifications",
      "modelNotes" in meta and "no latency is modelled" in meta["modelNotes"])
check("and records that request and response is modelled twice",
      "two variants" in meta["modelNotes"])
check("and that the middle lane models nothing about durability",
      "no durability" in meta["modelNotes"])


print("\n=== Two copies stay independent =====================================")

check("no id lookups in the activity", "getElementById" not in activity_code)
check("the activity finds elements through the shell",
      activity_code.count("shell.$(") >= 10)
check("ids created at runtime carry the instance namespace",
      activity_code.count("shell.namespace +") >= 2)
check("so does the radio group name, or one copy would uncheck the other",
      'input.name = shell.namespace + "-far-side"' in activity_code)
check("reset returns to the first state",
      re.search(r"onReset\(function[\s\S]*?index = 0", activity_code) is not None)
check("reset clears every settled requirement",
      re.search(r"onReset\(function[\s\S]*?settled = \{\}", activity_code)
      is not None)
check("reset puts the far side back to answering",
      re.search(r"onReset\(function[\s\S]*?far = ANSWERING", activity_code)
      is not None)
check("reset clears the board and the reading",
      re.search(r"onReset\(function[\s\S]*?clear\(reading\)", activity_code)
      is not None)
check("reset stops a run that is still filling in",
      re.search(r"onReset\(function[\s\S]*?stopClock\(\)", activity_code)
      is not None)


print("\n=== The activity, run ===============================================")

# What the source cannot show: that polling and a webhook produce different
# sequences, that all six mechanisms behave differently under one outage, and
# that reset twice gives the same page.
node = shutil.which("node") or shutil.which("nodejs")
if not node:
    print("  SKIP  headless run (node not found — run it to check behaviour)")
else:
    finished = subprocess.run([node, str(HEADLESS)],
                              capture_output=True, text=True)
    tail = [line for line in finished.stdout.splitlines() if "passed," in line]
    check("the headless run passes", finished.returncode == 0,
          finished.stdout[-2000:] + finished.stderr[-400:])
    if tail:
        print(f"        {tail[-1].strip()}")


print("\n=== What only an engine can tell us =================================")

# This activity gates controls by stage, so the cascade matters: a control
# hidden by attribute that an author `display` rule still renders would pass
# every assertion above. It skips when no browser is installed — see
# scripts/browser-smoke.py and docs/automated-loop.md.
SMOKE = REPO / "scripts" / "browser-smoke.py"
finished = subprocess.run(
    [sys.executable, str(SMOKE), str(ACTIVITY / "index.html"),
     "--visible", '[data-hook="need"]',
     "--visible", '[data-hook="exchange"]',
     "--visible", '[data-hook="far-side-value"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="far-side"]',
     "--hidden", '[data-hook="reading"]',
     "--hidden", '[data-hook="previous"]',
     "--hidden", '[data-hook="feedback"]',
     "--hidden", '[data-hook="principle"]',
     "--forbid", "button[disabled]",
     "--forbid", "select[disabled]",
     "--forbid", "fieldset[disabled]",
     "--forbid", "input[disabled]",
     "--forbid", '[data-hook="run"] > *',
     "--forbid", "[data-choice]",
     # The bench is on screen from the first state — it is the workspace, and
     # an empty one is still the two systems and the space between them. What
     # must NOT be there yet is anything that has moved or been fitted.
     "--visible", '[data-hook="bench"]',
     "--visible", '[data-hook="slot"]',
     "--hidden", '[data-hook="payload"]',
     "--hidden", '[data-hook="bay"]',
     "--hidden", '[data-hook="run-button"]',
     "--present", '[data-hook="bench"] .bench__node', "--count", "2",
     "--present", '[data-hook="lanes"] > *', "--count", "2"],
    capture_output=True, text=True)
if "SKIP" in finished.stdout:
    print("  SKIP  browser smoke test (no browser found — the cascade is "
          "unchecked here)")
else:
    check("the opening state renders as intended in a real browser",
          finished.returncode == 0, finished.stdout.strip())
    for line in finished.stdout.strip().splitlines():
        print("      " + line.strip())

# The narrow bench, AFTER something has moved. This is the one that mattered:
# the token only left the page once a run had pushed it to its far position,
# so a probe that merely loads the page saw nothing wrong. The engine's
# headless window floors at about 500 CSS px, so this exercises the same
# single-column regime (it begins at 640px) rather than 320 exactly; the
# containment itself is proportional and is checked arithmetically above.
narrow_run = subprocess.run(
    [sys.executable, str(SMOKE), str(ACTIVITY / "index.html"),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-choice="pat-poll"]',
     "--click", '[data-hook="run-button"]'],
    capture_output=True, text=True)
if "SKIP" in narrow_run.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("a run on a narrow screen does not push the page sideways",
          narrow_run.returncode == 0, narrow_run.stdout.strip())
    for line in narrow_run.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
