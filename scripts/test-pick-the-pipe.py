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
      "needs nothing from the other system at all" in lower)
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
      "it does not take away" in lower and "every wait" in lower)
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

check("choosing a mechanism runs it",
      "runPattern" in activity_code and
      re.search(r'addEventListener\("click", function \(\) \{ runPattern',
                activity_code) is not None)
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
check("and that value says the learner gets the control shortly",
      "you set it yourself in a moment" in lower)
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


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
