#!/usr/bin/env python3
"""Regression tests for the check scripts' own logic.

    python scripts/test-checks.py

The check scripts are the things that decide whether a build is broken, so a
bug in one of them is invisible by construction: everything passes. These
tests feed each checker synthetic content whose answer is known.

check-scenario.py is the main subject. Its predecessor returned quietly when it
found no questions, which meant any activity whose graph it did not recognise
was checked by nothing and looked as though it had passed. Several tests below
exist specifically to keep that from coming back.
"""

import importlib.util
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent


def load(filename, name):
    """Import a script whose filename is not a legal module name."""
    spec = importlib.util.spec_from_file_location(name, HERE / filename)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


sys.path.insert(0, str(HERE))
scenario = load("check-scenario.py", "check_scenario")

PASSES, FAILURES = 0, 0


def check(name, condition, detail=""):
    global PASSES, FAILURES
    if condition:
        PASSES += 1
        print(f"  PASS  {name}")
    else:
        FAILURES += 1
        print(f"  FAIL  {name}  {detail}")


def problems_from(kind, text):
    found = []
    scenario.CHECKERS[kind](text, "fixture", found)
    return found


# ---------------------------------------------------------------- fixtures

GOOD_QUESTIONS = '''
  questions: [
    { id: "q-symptom", reveals: "f-symptom" },
    { id: "q-origin",  reveals: "f-origin", requires: ["f-symptom"] }
  ],
  rows: [ { when: "f-symptom" }, { when: "f-origin" } ]
'''

GOOD_HOPS = '''
  systems: [
    { id: "sys-web" }, { id: "sys-api" }, { id: "sys-wms" }
  ],
  trace: {
    start: "sys-web",
    hops: [
      { id: "hop-web", system: "sys-web", next: ["sys-api"] },
      { id: "hop-api", system: "sys-api", next: ["sys-wms"] },
      { id: "hop-wms", system: "sys-wms", next: [] }
    ]
  }
'''

GOOD_ATTRIBUTES = '''
  systems: [
    { id: "sys-crm" }, { id: "sys-orders" }, { id: "sys-bi" }
  ],
  attributes: [
    {
      id: "attr-email",
      authoritative: "sys-crm",
      values: [
        { system: "sys-crm", value: "new@example.com" },
        { system: "sys-orders", value: "old@example.com" },
        { system: "sys-bi", value: "old@example.com" }
      ]
    },
    {
      id: "attr-status",
      authoritative: "sys-orders",
      values: [
        { system: "sys-crm", value: "Packing" },
        { system: "sys-orders", value: "Dispatched" },
        { system: "sys-bi", value: null }
      ]
    }
  ],
  states: [
    { attribute: "attr-email" },
    { attribute: "attr-status" }
  ]
'''

GOOD_TRACE = '''
  stages: [
    { id: "stage-dns", name: "DNS" },
    { id: "stage-tls", name: "TLS" }
  ],
  choices: [
    { id: "stage-dns" },
    { id: "stage-tls" }
  ],
  conditions: [
    { id: "cond-dns", control: "hostname", value: "unknown", fails: "stage-dns" },
    { id: "cond-tls", control: "record", value: "staging", fails: "stage-tls" },
  ],
  states: [
    { expect: { stopsAt: null } },
    { expect: { stopsAt: "stage-dns" } },
    { expect: { stopsAt: "stage-tls" } },
  ]
'''


#: Three actors, an ordered flow between them, and three ways it can end. The
#: outcome that stops at the authorisation step is DENIED after getting past
#: the one that authenticates, which is the case the checker must allow and
#: must not confuse with a failure to authenticate.
GOOD_FLOW = '''
  actors: [
    { id: "act-user", name: "Maya Patel" },
    { id: "act-app", name: "Expenses App" },
    { id: "act-idp", name: "Identity provider" }
  ],
  flow: {
    start: "act-user",
    steps: [
      { id: "step-open", actor: "act-user", to: "act-app", kind: "request" },
      { id: "step-send", actor: "act-app", to: "act-idp", kind: "request" },
      { id: "step-verify", actor: "act-idp", kind: "authentication" },
      { id: "step-evidence", actor: "act-idp", to: "act-app", kind: "evidence" },
      { id: "step-decide", actor: "act-app", kind: "authorisation" }
    ]
  },
  outcomes: [
    { id: "out-refused", stopsAt: "step-verify", result: "denied" },
    { id: "out-denied", stopsAt: "step-decide", result: "denied" },
    { id: "out-allowed", stopsAt: null, result: "allowed" }
  ],
  states: [
    { expect: "out-allowed" },
    { expect: "out-refused" },
    { expect: "out-denied" }
  ]
'''

GOOD_PATTERNS = '''
  patterns: [
    { id: "pat-request", name: "Request and response" },
    { id: "pat-queue",   name: "Message on a queue" },
    { id: "pat-batch",   name: "Scheduled file" }
  ],
  requirements: [
    {
      id: "req-eligibility",
      choices: ["pat-request", "pat-queue", "pat-batch"],
      fits: "pat-request"
    },
    {
      id: "req-outage",
      choices: ["pat-request", "pat-queue"],
      fits: ["pat-queue"]
    },
    {
      id: "req-overnight",
      choices: ["pat-request", "pat-batch"],
      fits: "pat-batch"
    }
  ]
'''


# ------------------------------------------------------------------- tests

print("\n=== question-evidence ===============================================")

check("a sound question graph passes",
      problems_from("question-evidence", GOOD_QUESTIONS) == [])

check("a requires nobody reveals is caught",
      any("can never become available" in p for p in problems_from(
          "question-evidence",
          GOOD_QUESTIONS.replace('requires: ["f-symptom"]', 'requires: ["f-symtom"]'))))

check("a when nobody reveals is caught",
      any("can never appear" in p for p in problems_from(
          "question-evidence", GOOD_QUESTIONS.replace('when: "f-origin"', 'when: "f-orgin"'))))

check("a fact nothing uses is caught",
      any("nothing uses it" in p for p in problems_from(
          "question-evidence", GOOD_QUESTIONS.replace('{ when: "f-origin" }', ''))))

check("a duplicated reveal is caught",
      any("more than one question" in p for p in problems_from(
          "question-evidence", GOOD_QUESTIONS.replace('reveals: "f-origin"', 'reveals: "f-symptom"'))))

check("an unreachable question is caught",
      any("unreachable" in p for p in problems_from(
          "question-evidence",
          GOOD_QUESTIONS.replace('{ id: "q-symptom", reveals: "f-symptom" }',
                                 '{ id: "q-symptom", reveals: "f-symptom", requires: ["f-origin"] }'))))

check("declaring question-evidence with no questions is an error",
      any("defines\nno questions" in p or "defines no questions" in p
          for p in problems_from("question-evidence", "var COPY = { intro: 'hello' };")))

print("\n=== hop-graph =======================================================")

check("a sound hop graph passes",
      problems_from("hop-graph", GOOD_HOPS) == [],
      problems_from("hop-graph", GOOD_HOPS))

check("a hop pointing at a system nobody defined is caught",
      any("not a system" in p for p in problems_from(
          "hop-graph", GOOD_HOPS.replace('next: ["sys-wms"]', 'next: ["sys-warehouse"]'))))

check("a system no hop uses is caught",
      any("no hop uses it" in p for p in problems_from(
          "hop-graph", GOOD_HOPS.replace('{ id: "sys-wms" }', '{ id: "sys-wms" }, { id: "sys-orphan" }')
          .replace('next: ["sys-wms"]', 'next: ["sys-wms"]'))))

check("an unreachable hop is caught",
      any("unreachable" in p for p in problems_from(
          "hop-graph", GOOD_HOPS.replace('next: ["sys-api"]', 'next: []'))))

check("a trace with no end is caught",
      any("no end" in p for p in problems_from(
          "hop-graph", GOOD_HOPS.replace('{ id: "hop-wms", system: "sys-wms", next: [] }',
                                         '{ id: "hop-wms", system: "sys-wms", next: ["sys-web"] }'))))

check("a missing start is caught",
      any("no start system" in p for p in problems_from(
          "hop-graph", GOOD_HOPS.replace('start: "sys-web",', ''))))

check("a start that is not a system is caught",
      any("not a system" in p for p in problems_from(
          "hop-graph", GOOD_HOPS.replace('start: "sys-web"', 'start: "sys-front"'))))

check("a hop with no system is caught",
      any("does not say which system" in p for p in problems_from(
          "hop-graph", GOOD_HOPS.replace('{ id: "hop-wms", system: "sys-wms", next: [] }',
                                         '{ id: "hop-wms", next: [] }'))))

check("declaring hop-graph with no hops is an error",
      any("defines no hops" in p for p in problems_from("hop-graph", GOOD_HOPS.split("trace:")[0])))

print("\n=== none ============================================================")

check("a genuine opt-out passes",
      problems_from("none", "var COPY = { intro: 'a slider and a readout' };") == [])

check("hiding a question graph behind 'none' is an error",
      any("declare 'question-evidence'" in p for p in problems_from("none", GOOD_QUESTIONS)))

check("hiding a hop graph behind 'none' is an error",
      any("declare 'hop-graph'" in p for p in problems_from("none", GOOD_HOPS)))

print("\n=== attribute-authority =============================================")

check("a sound attribute set passes",
      problems_from("attribute-authority", GOOD_ATTRIBUTES) == [],
      problems_from("attribute-authority", GOOD_ATTRIBUTES))

check("an authoritative system nobody compares is caught",
      any("not one of the systems" in p for p in problems_from(
          "attribute-authority",
          GOOD_ATTRIBUTES.replace('authoritative: "sys-orders"',
                                  'authoritative: "sys-order"'))))

check("being authoritative for a fact you do not hold is caught",
      any("stores it as null" in p for p in problems_from(
          "attribute-authority",
          GOOD_ATTRIBUTES.replace('authoritative: "sys-orders"',
                                  'authoritative: "sys-bi"'))))

# The one that matters: an activity teaching attribute-level authority while
# quietly showing one system authoritative for everything.
check("authority that never moves is caught",
      any("has to show authority actually moving" in p for p in problems_from(
          "attribute-authority",
          GOOD_ATTRIBUTES.replace('authoritative: "sys-orders"',
                                  'authoritative: "sys-crm"'))))

check("a state examining an attribute nobody defined is caught",
      any("which is not defined" in p for p in problems_from(
          "attribute-authority",
          GOOD_ATTRIBUTES.replace('{ attribute: "attr-status" }',
                                  '{ attribute: "attr-staus" }'))))

check("an attribute no state examines is caught",
      any("no state examines it" in p for p in problems_from(
          "attribute-authority",
          GOOD_ATTRIBUTES.replace('{ attribute: "attr-status" }', ''))))

check("declaring attribute-authority with no attributes is an error",
      any("defines no attr- ids" in p for p in problems_from(
          "attribute-authority", "var COPY = { intro: 'hello' };")))

check("hiding an attribute set behind 'none' is an error",
      any("declare 'attribute-authority'" in p
          for p in problems_from("none", GOOD_ATTRIBUTES)))


print("\n=== request-trace ===================================================")

check("a sound request trace passes",
      problems_from("request-trace", GOOD_TRACE) == [],
      problems_from("request-trace", GOOD_TRACE))

# The one that matters most. A mistyped stopsAt produces a state whose
# expected request can never be sent: nothing errors, every trace is correct,
# and the Continue control simply never appears.
check("a state expecting a stage nobody defined is caught",
      any("can never be completed" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace('stopsAt: "stage-tls"', 'stopsAt: "stage-tsl"'))))

check("a condition stopping at a stage nobody defined is caught",
      any("not\na stage" in p or "not a stage" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace('fails: "stage-tls"', 'fails: "stage-ltd"'))))

check("a stage nothing can break is caught",
      any("can only ever succeed" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace(
              '{ id: "cond-tls", control: "record", value: "staging", fails: "stage-tls" },',
              ''))))

check("a stage no state asks for is caught",
      any("never demonstrated" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace('{ expect: { stopsAt: "stage-tls" } },', ''))))

# The condition order IS the precedence the activity applies, so a list out of
# stage order silently reports the wrong stage when two things are broken.
check("conditions out of stage order are caught",
      any("precedence" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace(
              '{ id: "cond-dns", control: "hostname", value: "unknown", fails: "stage-dns" },\n'
              '    { id: "cond-tls", control: "record", value: "staging", fails: "stage-tls" },',
              '{ id: "cond-tls", control: "record", value: "staging", fails: "stage-tls" },\n'
              '    { id: "cond-dns", control: "hostname", value: "unknown", fails: "stage-dns" },'))))

check("a duplicated stage id is caught",
      any("more than once" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace('{ id: "stage-tls", name: "TLS" }',
                             '{ id: "stage-dns", name: "DNS" }'))))

# A choice keyed on a stage that does not exist renders as its own identifier.
check("a choice naming a stage nobody defined is caught",
      any("would render as its own id" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace('choices: [\n    { id: "stage-dns" }',
                             'choices: [\n    { id: "stage-dsn" }'))))

check("a condition with no stage is caught",
      any("does not say which stage" in p for p in problems_from(
          "request-trace",
          GOOD_TRACE.replace(', fails: "stage-tls" }', ' }'))))

check("declaring request-trace with no stages is an error",
      any("defines no stage- ids" in p for p in problems_from(
          "request-trace", "var COPY = { intro: 'hello' };")))

check("stages that cannot fail at all are an error",
      any("cannot fail" in p for p in problems_from(
          "request-trace", GOOD_TRACE.split("conditions:")[0])))

check("hiding a request trace behind 'none' is an error",
      any("declare 'request-trace'" in p for p in problems_from("none", GOOD_TRACE)))


print("\n=== pattern-fit =====================================================")

check("a sound pattern set passes",
      problems_from("pattern-fit", GOOD_PATTERNS) == [],
      problems_from("pattern-fit", GOOD_PATTERNS))

check("a fitting pattern nobody defined is caught",
      any("not a defined pattern" in p for p in problems_from(
          "pattern-fit", GOOD_PATTERNS.replace('fits: "pat-batch"',
                                               'fits: "pat-btach"'))))

check("an offered choice nobody defined is caught",
      any("offers 'pat-file'" in p for p in problems_from(
          "pattern-fit", GOOD_PATTERNS.replace('"pat-request", "pat-batch"',
                                               '"pat-request", "pat-file"'))))

# The one that looks reasonable in the source and leaves the learner stuck:
# both ids exist, only their relationship is wrong.
check("a fitting pattern missing from the choices is caught",
      any("cannot pick it" in p for p in problems_from(
          "pattern-fit",
          GOOD_PATTERNS.replace('choices: ["pat-request", "pat-queue"],',
                                'choices: ["pat-request", "pat-batch"],'))))

check("a duplicated pattern id is caught",
      any("defined more than once" in p for p in problems_from(
          "pattern-fit",
          GOOD_PATTERNS.replace('{ id: "pat-batch",   name: "Scheduled file" }',
                                '{ id: "pat-queue", name: "Again" }'))))

check("a duplicated requirement id is caught",
      any("requirement 'req-outage' is defined more than once" in p
          for p in problems_from(
              "pattern-fit",
              GOOD_PATTERNS.replace('id: "req-overnight"', 'id: "req-outage"'))))

check("a requirement offering nothing is caught",
      any("offers no choices" in p for p in problems_from(
          "pattern-fit",
          GOOD_PATTERNS.replace('choices: ["pat-request", "pat-batch"],', ''))))

check("a requirement nothing can satisfy is caught",
      any("declares no fitting pattern" in p for p in problems_from(
          "pattern-fit", GOOD_PATTERNS.replace('fits: "pat-batch"', ''))))

check("declaring pattern-fit with no patterns is an error",
      any("defines no pat- ids" in p for p in problems_from(
          "pattern-fit", "var COPY = { intro: 'hello' };")))

check("declaring pattern-fit with no requirements is an error",
      any("no req- ids" in p for p in problems_from(
          "pattern-fit", GOOD_PATTERNS.split("requirements:")[0])))

check("hiding a pattern set behind 'none' is an error",
      any("declare 'pattern-fit'" in p
          for p in problems_from("none", GOOD_PATTERNS)))

# --- the opt-in constraints ---------------------------------------------
# Absent means not wanted, not forgotten. An activity may legitimately teach
# that one pattern fits every case it shows, so neither of these is imposed.

check("diversity is not required unless the activity asks for it",
      problems_from("pattern-fit",
                    GOOD_PATTERNS.replace('fits: ["pat-queue"]', 'fits: "pat-request"')
                    .replace('fits: "pat-batch"', 'fits: "pat-request"')) == [])

check("but a declared minimum is enforced",
      any("minDistinctFits" in p for p in problems_from(
          "pattern-fit",
          ("  minDistinctFits: 3,\n" + GOOD_PATTERNS)
          .replace('fits: ["pat-queue"]', 'fits: "pat-request"')
          .replace('fits: "pat-batch"', 'fits: "pat-request"'))))

check("a satisfied minimum passes",
      problems_from("pattern-fit", "  minDistinctFits: 3,\n" + GOOD_PATTERNS) == [])

check("an unexercised pattern is allowed unless the activity asks",
      problems_from(
          "pattern-fit",
          GOOD_PATTERNS.replace('{ id: "pat-batch",   name: "Scheduled file" }',
                                '{ id: "pat-batch", name: "Scheduled file" },'
                                '{ id: "pat-spare", name: "Never offered" }')) == [])

check("but exerciseAllPatterns catches one nothing offers",
      any("taught and never practised" in p for p in problems_from(
          "pattern-fit",
          ("  exerciseAllPatterns: true,\n" + GOOD_PATTERNS)
          .replace('{ id: "pat-batch",   name: "Scheduled file" }',
                   '{ id: "pat-batch", name: "Scheduled file" },'
                   '{ id: "pat-spare", name: "Never offered" }'))))


print("\n=== identity-flow ===================================================")

check("a sound identity flow passes",
      problems_from("identity-flow", GOOD_FLOW) == [],
      problems_from("identity-flow", GOOD_FLOW))

# The two references that send something to nowhere.
check("a step performed by an unknown actor is caught",
      any("is not an actor" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('actor: "act-idp", kind: "authentication"',
                                             'actor: "act-idpp", kind: "authentication"'))))

check("a step moving to an unknown actor is caught",
      any("the message would travel to nowhere" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('to: "act-app", kind: "evidence"',
                                             'to: "act-ap", kind: "evidence"'))))

check("a step with no actor at all is caught",
      any("does not say which actor performs it" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('actor: "act-idp", kind: "authentication"',
                                             'kind: "authentication"'))))

check("a duplicated actor id is caught",
      any("actor 'act-app' is defined more than once" in p
          for p in problems_from(
              "identity-flow",
              GOOD_FLOW.replace('{ id: "act-idp", name: "Identity provider" }',
                                '{ id: "act-app", name: "Again" }'))))

check("a duplicated step id is caught",
      any("step 'step-verify' is defined more than once" in p
          for p in problems_from(
              "identity-flow",
              GOOD_FLOW.replace('id: "step-evidence"', 'id: "step-verify"'))))

check("an actor declared without a name is caught",
      any("without a name" in p for p in problems_from(
          "identity-flow",
          GOOD_FLOW.replace('{ id: "act-idp", name: "Identity provider" }',
                            '{ id: "act-idp" }'))))

check("an actor no step involves is caught",
      any("no step involves it" in p for p in problems_from(
          "identity-flow",
          GOOD_FLOW.replace('{ id: "act-idp", name: "Identity provider" }',
                            '{ id: "act-idp", name: "Identity provider" },'
                            '{ id: "act-spare", name: "Nobody" }'))))

check("a step sending to itself is caught",
      any("to itself" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('to: "act-app", kind: "evidence"',
                                             'to: "act-idp", kind: "evidence"'))))

check("a flow whose steps all sit on one actor is caught",
      any("needs more than one" in p for p in problems_from(
          "identity-flow",
          GOOD_FLOW.replace('act-user', 'act-app').replace('act-idp', 'act-app'))))

check("a start that is not an actor is caught",
      any("the flow starts at" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('start: "act-user"',
                                             'start: "act-usr"'))))

check("a start disagreeing with the first step is caught",
      any("would appear to begin in two places" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('start: "act-user"',
                                             'start: "act-idp"'))))

# An outcome nothing can produce is the defect that looks like working
# software to everyone except the learner stuck in front of it.
check("an outcome stopping at a missing step is caught",
      any("which is not a step" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('stopsAt: "step-verify"',
                                             'stopsAt: "step-verfy"'))))

check("a duplicated outcome id is caught",
      any("outcome 'out-refused' is defined more than once" in p
          for p in problems_from(
              "identity-flow",
              GOOD_FLOW.replace('id: "out-denied"', 'id: "out-refused"'))))

check("an outcome with no result is caught",
      any("allowed or denied" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace(', result: "denied" }', ' }'))))

check("an outcome with a result that is not one of the two is caught",
      any("it must be one of" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('result: "allowed"',
                                             'result: "maybe"'))))

check("a state expecting an outcome that does not exist is caught",
      any("can never be completed" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace('expect: "out-denied"',
                                             'expect: "out-dened"'))))

check("a flow nothing gates on is caught",
      any("nothing gates on the flow" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.split("states:")[0])))

# The one semantic rule: a flow that stopped part-way did not reach what it
# was for. It is arithmetic about the list, not a claim about identity.
check("a flow that stops part-way and still reports access is caught",
      any("did not reach what it was for" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.replace(
              '{ id: "out-denied", stopsAt: "step-decide", result: "denied" }',
              '{ id: "out-denied", stopsAt: "step-decide", result: "allowed" }'))))

# ...and its converse is deliberately not imposed. Getting past the step that
# authenticates says nothing about being allowed anything.
check("reaching a later step is not made to imply access was granted",
      problems_from("identity-flow", GOOD_FLOW) == [],
      "out-denied stops after authentication and is denied, which is legal")

# Malformed and empty declarations.
check("declaring identity-flow with nothing at all is an error",
      any("defines no act- or step- ids" in p for p in problems_from(
          "identity-flow", "var COPY = { intro: 'hello' };")))

check("declaring identity-flow with actors and no steps is an error",
      any("no steps between them" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.split("flow:")[0])))

check("declaring identity-flow with steps and no actors is an error",
      any("no actors for them" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.split("actors:")[1].split("],",1)[1])))

check("a flow that can end nowhere is an error",
      any("no out- ids" in p for p in problems_from(
          "identity-flow", GOOD_FLOW.split("outcomes:")[0])))

check("hiding an identity flow behind 'none' is an error",
      any("declare 'identity-flow'" in p
          for p in problems_from("none", GOOD_FLOW)))

# --- the opt-in constraints ---------------------------------------------
# None of Activity 5's pedagogy is imposed here. An identity-flow activity
# may legitimately show one kind of step, one way for a flow to end, or no
# authorisation decision at all.

check("no kind of step is required unless the activity asks",
      problems_from("identity-flow",
                    GOOD_FLOW.replace('kind: "authorisation"',
                                      'kind: "something-else"')) == [])

check("but a declared requireKinds is enforced",
      any("requireKinds including 'authorisation'" in p for p in problems_from(
          "identity-flow",
          ('  requireKinds: ["authentication", "authorisation"],\n' + GOOD_FLOW)
          .replace('kind: "authorisation"', 'kind: "something-else"'))))

check("a satisfied requireKinds passes",
      problems_from(
          "identity-flow",
          '  requireKinds: ["authentication", "authorisation"],\n'
          + GOOD_FLOW) == [])

check("one way to end is allowed unless the activity asks for more",
      problems_from(
          "identity-flow",
          GOOD_FLOW.replace('{ id: "out-allowed", stopsAt: null, result: "allowed" }',
                            '{ id: "out-allowed", stopsAt: "step-verify", result: "denied" }')
          .replace('{ id: "out-denied", stopsAt: "step-decide", result: "denied" }',
                   '{ id: "out-denied", stopsAt: "step-verify", result: "denied" }')) == [])

check("but a declared requireDistinctStops is enforced",
      any("requireDistinctStops" in p for p in problems_from(
          "identity-flow",
          ("  requireDistinctStops: 3,\n" + GOOD_FLOW)
          .replace('{ id: "out-allowed", stopsAt: null, result: "allowed" }',
                   '{ id: "out-allowed", stopsAt: "step-verify", result: "denied" }')
          .replace('{ id: "out-denied", stopsAt: "step-decide", result: "denied" }',
                   '{ id: "out-denied", stopsAt: "step-verify", result: "denied" }'))))

check("a satisfied requireDistinctStops passes",
      problems_from("identity-flow",
                    "  requireDistinctStops: 3,\n" + GOOD_FLOW) == [])

check("outcome order is free unless the activity declares otherwise",
      problems_from(
          "identity-flow",
          GOOD_FLOW.replace(
              '{ id: "out-refused", stopsAt: "step-verify", result: "denied" },\n'
              '    { id: "out-denied", stopsAt: "step-decide", result: "denied" },',
              '{ id: "out-denied", stopsAt: "step-decide", result: "denied" },\n'
              '    { id: "out-refused", stopsAt: "step-verify", result: "denied" },')) == [])

check("but outcomesInStepOrder catches one declared out of order",
      any("earlier in the flow" in p for p in problems_from(
          "identity-flow",
          ("  outcomesInStepOrder: true,\n" + GOOD_FLOW).replace(
              '{ id: "out-refused", stopsAt: "step-verify", result: "denied" },\n'
              '    { id: "out-denied", stopsAt: "step-decide", result: "denied" },',
              '{ id: "out-denied", stopsAt: "step-decide", result: "denied" },\n'
              '    { id: "out-refused", stopsAt: "step-verify", result: "denied" },'))))


print("\n=== declaration is enforced =========================================")

import aplbuild as apl  # noqa: E402  (after sys.path is set)

check("identity-flow is declarable", "identity-flow" in apl.SCENARIO_TYPES)

check("scenario is a required metadata field", "scenario" in apl.REQUIRED_METADATA)
# Was an equality against the literal tuple, which made adding a legitimate
# type a test failure while checking nothing about the type. What matters is
# that the two lists cannot drift: a type metadata may declare and no checker
# handles would crash on a real activity, and a checker nothing may declare is
# dead code that will rot.
check("every declared scenario type has a checker",
      set(apl.SCENARIO_TYPES) <= set(scenario.CHECKERS),
      f"undispatched: {sorted(set(apl.SCENARIO_TYPES) - set(scenario.CHECKERS))}")
check("every checker is a declarable scenario type",
      set(scenario.CHECKERS) <= set(apl.SCENARIO_TYPES),
      f"undeclarable: {sorted(set(scenario.CHECKERS) - set(apl.SCENARIO_TYPES))}")
check("'none' remains available as an explicit opt-out",
      "none" in apl.SCENARIO_TYPES)
check("every activity in the repository declares one",
      all("scenario" in a.meta for a in apl.activities()))


# --- deployment-view -------------------------------------------------------
# Production holds a web VM, an app VM containing a container, and a managed
# database service. The order service has two instances in different places.
# Two connections, both software to software. Deliberately not the shape any
# activity ships: it exists to be broken one field at a time.

GOOD_DEPLOYMENT = """
  nodes: [
    { id: "node-prod",      name: "Production",       kind: "environment" },
    { id: "node-web-vm",    name: "Web VM",           kind: "host",     in: "node-prod" },
    { id: "node-app-vm",    name: "Application VM",   kind: "host",     in: "node-prod" },
    { id: "node-box",       name: "Order container",  kind: "host",     in: "node-app-vm" },
    { id: "node-db-svc",    name: "Database service", kind: "host",     in: "node-prod" },
    { id: "node-web",       name: "Web application",  kind: "software", in: "node-web-vm" },
    { id: "node-order",     name: "Order service",    kind: "software" },
    { id: "node-orders-db", name: "Orders database",  kind: "software", in: "node-db-svc" }
  ],

  connections: [
    { id: "conn-web-order", from: "node-web",   to: "node-order" },
    { id: "conn-order-db",  from: "node-order", to: "node-orders-db" }
  ],

  instances: [
    { id: "inst-order-1", of: "node-order", in: "node-box" },
    { id: "inst-order-2", of: "node-order", in: "node-app-vm" }
  ],
"""

#: The same view with the order service placed directly and its copies not
#: modelled, which is a legitimate deployment view and the baseline for the
#: two opt-ins below.
NO_INSTANCES = (GOOD_DEPLOYMENT.split("instances:")[0].replace(
    'name: "Order service",    kind: "software" }',
    'name: "Order service",    kind: "software", in: "node-box" }'))

#: One environment, one component, nothing nested.
FLAT = """
  nodes: [
    { id: "node-prod", name: "Production",      kind: "environment" },
    { id: "node-app",  name: "The application", kind: "software", in: "node-prod" }
  ],
"""


print("\n=== deployment-view =================================================")

check("a sound deployment view passes",
      problems_from("deployment-view", GOOD_DEPLOYMENT) == [],
      problems_from("deployment-view", GOOD_DEPLOYMENT))

# --- the references that point at nothing --------------------------------

check("a parent nobody defined is caught",
      any("which is not a node" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('kind: "software", in: "node-web-vm" }',
                                  'kind: "software", in: "node-web-vmm" }'))))

check("a node that contains itself is caught",
      any("contains itself" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('name: "Web VM",           kind: "host",     in: "node-prod" }',
                                  'name: "Web VM", kind: "host", in: "node-web-vm" }'))))

check("a containment cycle is caught",
      any("is a cycle" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('name: "Production",       kind: "environment" }',
                                  'name: "Production", kind: "environment", in: "node-app-vm" }'))))

check("a duplicated node id is caught",
      any("node node-web-vm is defined more than once" in p
          for p in problems_from(
              "deployment-view",
              GOOD_DEPLOYMENT.replace('id: "node-app-vm",    name: "Application VM"',
                                      'id: "node-web-vm", name: "Application VM"'))))

check("a node declaring two parents is caught",
      any("more than one parent" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('kind: "software", in: "node-web-vm" }',
                                  'kind: "software", in: "node-web-vm", in: "node-app-vm" }'))))

# --- the kind, which is what stops software quietly becoming a place ------

check("a node with no kind is caught",
      any("does not say what kind" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('name: "Web VM",           kind: "host",     ',
                                  'name: "Web VM", '))))

check("a kind nobody recognises is caught",
      any("which is not one of" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('name: "Web VM",           kind: "host",',
                                  'name: "Web VM", kind: "vm",'))))

check("a node with no name is caught",
      any("has no name" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('name: "Web VM",           ', ''))))

# --- containment the wrong way up ----------------------------------------
# The commonest misreading of a deployment diagram, arriving through the data
# rather than through the drawing.

check("a host inside a piece of software is caught",
      any("containment upside down" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('name: "Order container",  kind: "host",     in: "node-app-vm" }',
                                  'name: "Order container", kind: "host", in: "node-web" }'))))

check("an environment inside a host is caught",
      any("cannot sit in a host" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('name: "Production",       kind: "environment" }',
                                  'name: "Production", kind: "environment", in: "node-web-vm" }'))))

check("a host sitting in nothing at all is caught",
      any("sits in nothing" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('kind: "host",     in: "node-prod" },\n'
                                  '    { id: "node-app-vm"',
                                  'kind: "host" },\n    { id: "node-app-vm"'))))

# Software is placed either directly or through its instances. Neither is
# required of the other, and one of the two is required of all of it.
check("software placed neither directly nor by an instance is caught",
      any("does not say where it runs" in p for p in problems_from(
          "deployment-view", GOOD_DEPLOYMENT.split("instances:")[0])))

check("but software placed only by its instances is allowed",
      problems_from("deployment-view", GOOD_DEPLOYMENT) == [],
      "the order service sits in nothing and runs in two places")

check("a second environment root is allowed",
      problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace(
              '{ id: "node-prod",      name: "Production",       kind: "environment" },',
              '{ id: "node-prod",      name: "Production",       kind: "environment" },\n'
              '    { id: "node-test", name: "Test", kind: "environment" },')) == [],
      "an estate legitimately has more than one environment")

# --- connections, which are not containment ------------------------------

check("a connection to a node nobody defined is caught",
      any("which is not a node" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('to: "node-orders-db" }', 'to: "node-orders-dbb" }'))))

# THE ONE THIS TYPE WAS WRITTEN FOR. "The order service is inside the
# application VM" and "the order service communicates with the application VM"
# are different relationships, and the second must not be able to stand in for
# the first. This is also what rejects a connection to a node's own ancestor:
# an ancestor is a host or an environment, and neither is a legal endpoint.
check("a connection to the host that contains a component is caught",
      any("draws containment as communication" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('to: "node-orders-db" }', 'to: "node-app-vm" }'))))

check("and so is a connection from an environment",
      any("draws containment as communication" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('from: "node-web",   ', 'from: "node-prod", '))))

check("a connection joining something to itself is caught",
      any("to itself" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('from: "node-web",   to: "node-order" }',
                                  'from: "node-order", to: "node-order" }'))))

check("a connection with only one end is caught",
      any("has no to endpoint" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('from: "node-order", to: "node-orders-db" }',
                                  'from: "node-order" }'))))

check("a duplicated connection id is caught",
      any("connection conn-web-order is defined more than once" in p
          for p in problems_from(
              "deployment-view",
              GOOD_DEPLOYMENT.replace('id: "conn-order-db",  from: "node-order"',
                                      'id: "conn-web-order", from: "node-order"'))))

check("an isolated deployed component is allowed",
      problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace(
              '    { id: "conn-order-db",  from: "node-order", to: "node-orders-db" }\n', '')
          .replace('to: "node-order" },', 'to: "node-order" }')) == [],
      "a deployment view may draw something nothing talks to")

# --- instances, which are optional but must resolve ----------------------

check("an instance of a component nobody defined is caught",
      any("which is not a node" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('of: "node-order", in: "node-box" }',
                                  'of: "node-orderr", in: "node-box" }'))))

check("an instance of a host rather than of software is caught",
      any("only software has running instances" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('of: "node-order", in: "node-box" }',
                                  'of: "node-app-vm", in: "node-box" }'))))

check("an instance running somewhere nobody defined is caught",
      any("which is not a node" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('of: "node-order", in: "node-box" }',
                                  'of: "node-order", in: "node-boxx" }'))))

check("an instance running inside software is caught",
      any("software contains nothing" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('of: "node-order", in: "node-box" }',
                                  'of: "node-order", in: "node-web" }'))))

check("an instance that does not say where it runs is caught",
      any("does not say where it runs" in p for p in problems_from(
          "deployment-view",
          GOOD_DEPLOYMENT.replace('of: "node-order", in: "node-box" }',
                                  'of: "node-order" }'))))

check("a duplicated instance id is caught",
      any("instance inst-order-1 is defined more than once" in p
          for p in problems_from(
              "deployment-view",
              GOOD_DEPLOYMENT.replace('id: "inst-order-2"', 'id: "inst-order-1"'))))

check("modelling no instances at all is allowed",
      problems_from("deployment-view", NO_INSTANCES) == [],
      problems_from("deployment-view", NO_INSTANCES))

# --- malformed -----------------------------------------------------------

check("declaring deployment-view with nothing at all is an error",
      any("defines no node- ids" in p for p in problems_from(
          "deployment-view", "var COPY = { intro: 'hello' };")))

check("declaring deployment-view with an empty node list is an error",
      any("defines no node- ids" in p for p in problems_from(
          "deployment-view", "var COPY = { nodes: [], connections: [] };")))

check("hiding a deployment view behind 'none' is an error",
      any("declare 'deployment-view'" in p
          for p in problems_from("none", GOOD_DEPLOYMENT)))

check("and so is hiding only its connections",
      any("declare 'deployment-view'" in p for p in problems_from(
          "none", '{ id: "conn-a", from: "node-x", to: "node-y" }')))

check("and only its instances",
      any("declare 'deployment-view'" in p for p in problems_from(
          "none", '{ id: "inst-a", of: "node-x", in: "node-y" }')))

# --- the opt-in constraints ----------------------------------------------
# Absent means not wanted, not forgotten. A deployment view may truthfully
# draw one copy of everything, and may be one environment deep. An activity
# that TEACHES multiple instances or nesting asks for it here, and its own
# criteria and tests carry the rest.

check("multiple instances are not required unless the activity asks",
      problems_from("deployment-view", NO_INSTANCES) == [])

check("but a declared minimum is enforced",
      any("requireInstances" in p for p in problems_from(
          "deployment-view", "  requireInstances: 1,\n" + NO_INSTANCES)))

check("and a satisfied minimum passes",
      problems_from("deployment-view",
                    "  requireInstances: 1,\n" + GOOD_DEPLOYMENT) == [],
      problems_from("deployment-view",
                    "  requireInstances: 1,\n" + GOOD_DEPLOYMENT))

check("nesting depth is not required unless the activity asks",
      problems_from("deployment-view", FLAT) == [],
      problems_from("deployment-view", FLAT))

check("but a declared depth is enforced",
      any("requireNestingDepth" in p for p in problems_from(
          "deployment-view", "  requireNestingDepth: 3,\n" + FLAT)))

check("and a satisfied depth passes",
      problems_from("deployment-view",
                    "  requireNestingDepth: 3,\n" + GOOD_DEPLOYMENT) == [],
      problems_from("deployment-view",
                    "  requireNestingDepth: 3,\n" + GOOD_DEPLOYMENT))


# --- integration-topology --------------------------------------------------
# A portal, a service, a store the service owns, and a reporting system. Two
# requirements: one live call, and one nightly feed that can be met either
# over a published extract or by reading the store the service owns.
# Deliberately not the shape any activity ships: it exists to be broken one
# field at a time.

GOOD_TOPOLOGY = """
  systems: [
    { id: "sys-portal", set: "one", name: "Portal",  kind: "app",     col: 0, row: 0, what: "Where an order is placed." },
    { id: "sys-svc",    set: "one", name: "Service", kind: "service", col: 1, row: 0, what: "Accepts an order." },
    { id: "sys-store",  set: "one", name: "Store",   kind: "store",   owner: "sys-svc", col: 1, row: 1, what: "Holds the orders." },
    { id: "sys-report", set: "one", name: "Report",  kind: "service", col: 0, row: 1, what: "Counts yesterday." }
  ],

  interfaces: [
    { id: "if-place",   at: "sys-svc",   direction: "in",  style: "api",   name: "Place",   note: "Takes one order.", gives: ["answer-now"] },
    { id: "if-extract", at: "sys-svc",   direction: "out", style: "file",  name: "Extract", note: "One file a night.", gives: ["whole-period"] },
    { id: "if-tables",  at: "sys-store", direction: "in",  style: "query", name: "Tables",  note: "Not published.", gives: ["whole-period"] }
  ],

  standing: [
    { id: "std-own", set: "one", from: "sys-svc", to: "sys-store", iface: "if-tables" }
  ],

  requirements: [
    {
      id: "req-live", set: "one", name: "Live", need: "Answer the customer.",
      demands: [ { tag: "answer-now", why: "They are waiting.", ifMissing: "Nothing to show." } ],
      via: [ { iface: "if-place", from: "sys-portal", to: "sys-svc" } ]
    },
    {
      id: "req-feed", set: "one", name: "Feed", need: "Yesterday, once.",
      demands: [ { tag: "whole-period", why: "A day at a time.", ifMissing: "One order per call." } ],
      via: [
        { iface: "if-extract", from: "sys-svc", to: "sys-report" },
        { iface: "if-tables", from: "sys-report", to: "sys-store" }
      ]
    }
  ],
"""

#: The same estate with the shortcut into somebody else's store removed, and
#: with nothing blocking offered to a requirement. The baseline for the
#: opt-ins below.
NO_SHORTCUT = GOOD_TOPOLOGY.replace(
    '        { iface: "if-tables", from: "sys-report", to: "sys-store" }\n', "")\
    .replace('        { iface: "if-extract", from: "sys-svc", to: "sys-report" },\n',
             '        { iface: "if-extract", from: "sys-svc", to: "sys-report" }\n')


print("\n=== integration-topology ============================================")

check("a sound topology passes",
      problems_from("integration-topology", GOOD_TOPOLOGY) == [],
      problems_from("integration-topology", GOOD_TOPOLOGY))

# --- the references that point at nothing --------------------------------

check("a requirement carried by an interface nobody publishes is caught",
      any("which no system publishes" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('iface: "if-place"', 'iface: "if-plaice"'))))

check("an interface published at a system nobody declares is caught",
      any("which is not a system" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('at: "sys-svc",   direction: "in"',
                                'at: "sys-svcs", direction: "in"'))))

check("a wire ending at a system nobody declares is caught",
      any("which is not a system" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('from: "sys-portal", to: "sys-svc"',
                                'from: "sys-portall", to: "sys-svc"'))))

check("a standing wire carried by nothing is caught",
      any("names no interface" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('to: "sys-store", iface: "if-tables" }',
                                'to: "sys-store" }'))))

# --- the rule that keeps the arrow honest --------------------------------

check("a wire that ends somewhere its inbound interface does not receive "
      "is caught",
      any("contradict the interface" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('{ iface: "if-place", from: "sys-portal", to: "sys-svc" }',
                                '{ iface: "if-place", from: "sys-svc", to: "sys-portal" }'))))

check("and one that starts somewhere its outbound interface does not send "
      "from is caught",
      any("contradict the interface" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('{ iface: "if-extract", from: "sys-svc", to: "sys-report" }',
                                '{ iface: "if-extract", from: "sys-report", to: "sys-svc" }'))))

check("an interface that does not say which way messages move is caught",
      any("arrive through it" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('at: "sys-store", direction: "in",  ',
                                'at: "sys-store", '))))

check("a direction nobody recognises is caught",
      any("it must be one of" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('direction: "in",  style: "query"',
                                'direction: "both", style: "query"'))))

# --- the requirement that can never be met --------------------------------

check("a demand nothing on offer gives is caught",
      any("can never be met" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('tag: "answer-now", why: "They are waiting."',
                                'tag: "whole-period", why: "They are waiting."'))))

check("a demand no interface anywhere gives is caught",
      any("no interface gives it" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('gives: ["answer-now"]', 'gives: ["promptly"]'))))

check("a capability nothing demands is caught",
      any("demanded by nothing" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('gives: ["answer-now"] }',
                                'gives: ["answer-now", "spare"] }'))))

check("a requirement with nothing to carry it is caught",
      any("offers no way of being carried" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('via: [ { iface: "if-place", from: "sys-portal", to: "sys-svc" } ]',
                                "via: [ ]"))))

check("a demand with no consequence is caught",
      any("no ifMissing" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace(', ifMissing: "Nothing to show."', ""))))

# --- the store that nobody owns -------------------------------------------

check("a data store with no owner is caught",
      any("names no owner" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('kind: "store",   owner: "sys-svc", ',
                                'kind: "store", '))))

check("an owner nobody declares is caught",
      any("is owned by" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('owner: "sys-svc"', 'owner: "sys-svcs"'))))

# --- geometry the router has no case for ----------------------------------

check("two systems in the same row that are not side by side are caught",
      any("not side by side" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('name: "Service", kind: "service", col: 1',
                                'name: "Service", kind: "service", col: 2'))))

check("a system with no cell is caught",
      any("no cell" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY.replace('kind: "app",     col: 0, row: 0, ',
                                'kind: "app", '))))

# --- what the states name --------------------------------------------------

check("a state opening a requirement nobody declares is caught",
      any("a state opens" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY + '\n  open: ["req-nothing"],')))

check("a state fixing a requirement nobody declares is caught",
      any("a state fixes" in p for p in problems_from(
          "integration-topology",
          GOOD_TOPOLOGY + '\n  fixed: { "req-nothing": "if-place" },')))

# --- the opt-out that has to be true --------------------------------------

check("an activity declaring no graph cannot hide interfaces",
      any("declare 'integration-topology'" in p for p in problems_from(
          "none", '{ id: "if-place", at: "sys-svc" }')))

# --- the opt-in constraints ------------------------------------------------
# Absent means not wanted, not forgotten. A topology activity may truthfully
# offer no shortcut into somebody else's store, nothing blocking, and no
# interface shared by two requirements. One that TEACHES those asks here.

check("a shortcut into another system's store is not required unless asked",
      problems_from("integration-topology", NO_SHORTCUT) == [],
      problems_from("integration-topology", NO_SHORTCUT))

check("but a declared one is enforced",
      any("requireDirectStoreOption" in p for p in problems_from(
          "integration-topology",
          "  requireDirectStoreOption: true,\n" + NO_SHORTCUT)))

check("and a satisfied one passes",
      problems_from("integration-topology",
                    "  requireDirectStoreOption: true,\n" + GOOD_TOPOLOGY) == [],
      problems_from("integration-topology",
                    "  requireDirectStoreOption: true,\n" + GOOD_TOPOLOGY))

check("a blocking option is enforced when it is declared",
      any("requireBlockingOption" in p for p in problems_from(
          "integration-topology",
          "  requireBlockingOption: true,\n" +
          GOOD_TOPOLOGY.replace('style: "api",   name: "Place"',
                                'style: "queue", name: "Place"')
          .replace('style: "query", name: "Tables"',
                   'style: "file",  name: "Tables"'))))

check("and passes where something blocking is offered",
      problems_from("integration-topology",
                    "  requireBlockingOption: true,\n" + GOOD_TOPOLOGY) == [])

check("a shared interface is enforced when it is declared",
      any("requireSharedInterface" in p for p in problems_from(
          "integration-topology",
          "  requireSharedInterface: true,\n" + GOOD_TOPOLOGY)))


# --- data-freshness --------------------------------------------------------
# A source, a replica on a delay, a cache reading that replica, and a nightly
# snapshot. Two changes, and two readers with different tolerances.
# Deliberately not the shape any activity ships: it exists to be broken one
# field at a time.

GOOD_FRESHNESS = """
  window: { from: 480, to: 1200, step: 5 },
  initial: "Placed",

  places: [
    { id: "place-source", name: "Store",     kind: "source",   what: "Sets it.",  how: "At once.",     rule: { kind: "source" } },
    { id: "place-index",  name: "Index",     kind: "replica",  from: "place-source", what: "Searches.", how: "Two minutes.", rule: { kind: "event", delay: 2 } },
    { id: "place-cache",  name: "Cache",     kind: "replica",  from: "place-index",  what: "Serves.",   how: "Quarter hour.", rule: { kind: "poll", every: 15, offset: 0 } },
    { id: "place-store",  name: "Warehouse", kind: "snapshot", from: "place-source", stable: true, what: "Reports.", how: "Nightly.", rule: { kind: "snapshot", at: 120 } }
  ],

  changes: [
    { id: "chg-one", at: 557, value: "Picked",     why: "Off the shelf." },
    { id: "chg-two", at: 787, value: "Despatched", why: "On the van." }
  ],

  consumers: [
    { id: "con-page",   name: "Page",   what: "A customer waits.", maxAge: 15,   why: "They refresh.", harm: "It says the wrong thing." },
    { id: "con-report", name: "Report", what: "A day is counted.", maxAge: 1440, needsStable: true, why: "It adds up.", harm: "Too old.", harmMoving: "Two answers." }
  ],
"""


print("\n=== data-freshness ==================================================")

check("a sound freshness graph passes",
      problems_from("data-freshness", GOOD_FRESHNESS) == [],
      problems_from("data-freshness", GOOD_FRESHNESS))

# --- the chain that walks off its own end --------------------------------

check("a place reading something nobody defined is caught",
      any("walks off its own end" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('from: "place-index"', 'from: "place-indx"'))))

check("a copy that does not say what it reads from is caught",
      any("does not say what it reads from" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('kind: "replica",  from: "place-source",',
                                 'kind: "replica",'))))

# THE ONE THAT WOULD STOP THE TAB.
check("a lineage that is a cycle is caught",
      any("is a cycle" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('from: "place-source", what: "Searches."',
                                 'from: "place-cache", what: "Searches."'))))

check("a place that sets the value and also reads from something is caught",
      any("one of the two is wrong" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('kind: "source",   what: "Sets it."',
                                 'kind: "source", from: "place-index", what: "Sets it."'))))

check("two places setting the value is caught",
      any("a lineage has one authoritative end" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('rule: { kind: "event", delay: 2 }',
                                 'rule: { kind: "source" }'))))

check("no place setting the value is caught",
      any("a lineage has one authoritative end" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('rule: { kind: "source" } }',
                                 'rule: { kind: "poll", every: 5, offset: 0 } }'))))

check("a rule nobody recognises is caught",
      any("it must be one of" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('rule: { kind: "event", delay: 2 }',
                                 'rule: { kind: "magic", delay: 2 }'))))

check("a place with no rule at all is caught",
      any("declares no rule" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace(', rule: { kind: "poll", every: 15, offset: 0 } }',
                                 " }"))))

# --- the changes that make an age a guess --------------------------------

check("two changes carrying the same value are caught",
      any("would be a guess" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace('value: "Despatched"', 'value: "Picked"'))))

check("changes declared out of time order are caught",
      any("not in time order" in p for p in problems_from(
          "data-freshness", GOOD_FRESHNESS.replace("at: 557,", "at: 957,"))))

check("a change on a minute the clock can stop on is caught",
      any("rounding artefact" in p for p in problems_from(
          "data-freshness", GOOD_FRESHNESS.replace("at: 787,", "at: 785,"))))

check("a state putting the clock outside the window is caught",
      any("outside the window" in p for p in problems_from(
          "data-freshness", GOOD_FRESHNESS + "\n  clock: 60,")))

check("a state recording a change nobody declared is caught",
      any("a state records" in p for p in problems_from(
          "data-freshness", GOOD_FRESHNESS + '\n  recorded: ["chg-nine"],')))

check("a state offering a reader nobody declared is caught",
      any("a state offers" in p for p in problems_from(
          "data-freshness", GOOD_FRESHNESS + '\n  offer: ["con-nobody"],')))

# --- the readers that could never be placed -------------------------------

check("a reader with no tolerance is caught",
      any("how old a value it can afford" in p for p in problems_from(
          "data-freshness", GOOD_FRESHNESS.replace("maxAge: 15,", ""))))

check("a reader needing a value that holds still, where none does, is caught",
      any("could never be placed" in p for p in problems_from(
          "data-freshness", GOOD_FRESHNESS.replace("stable: true, ", ""))))

check("and one that needs it without saying what moving costs is caught",
      any("says nothing about what happens" in p for p in problems_from(
          "data-freshness",
          GOOD_FRESHNESS.replace(' harmMoving: "Two answers."', ""))))

# --- the opt-out that has to be true --------------------------------------

check("an activity declaring no graph cannot hide places",
      any("declare 'data-freshness'" in p for p in problems_from(
          "none", '{ id: "place-source", name: "Store" }')))

# --- the opt-in constraints ------------------------------------------------
# Absent means not wanted, not forgotten. A freshness activity may truthfully
# have no snapshot, no timer and no chained copy. One that TEACHES those asks
# here.

check("a snapshot is enforced when it is declared",
      any("requireSnapshotPlace" in p for p in problems_from(
          "data-freshness",
          "  requireSnapshotPlace: true,\n" +
          GOOD_FRESHNESS.replace('rule: { kind: "snapshot", at: 120 }',
                                 'rule: { kind: "poll", every: 60, offset: 0 }')
          .replace("stable: true, ", ""))))

check("and a satisfied one passes",
      problems_from("data-freshness",
                    "  requireSnapshotPlace: true,\n" + GOOD_FRESHNESS) == [])

check("a copy on a timer is enforced when it is declared",
      any("requirePollPlace" in p for p in problems_from(
          "data-freshness",
          "  requirePollPlace: true,\n" +
          GOOD_FRESHNESS.replace('rule: { kind: "poll", every: 15, offset: 0 }',
                                 'rule: { kind: "event", delay: 4 }'))))

check("a copy of a copy is enforced when it is declared",
      any("requireChainedReplica" in p for p in problems_from(
          "data-freshness",
          "  requireChainedReplica: true,\n" +
          GOOD_FRESHNESS.replace('from: "place-index",  what: "Serves."',
                                 'from: "place-source", what: "Serves."'))))

check("and a satisfied one passes",
      problems_from("data-freshness",
                    "  requireChainedReplica: true,\n" + GOOD_FRESHNESS) == [])


# --- latency-waterfall -----------------------------------------------------
# A root, a middle segment that both is called and calls, a leaf somebody else
# runs, and two recorded requests through them. Deliberately not the shape any
# activity ships: it exists to be broken one field at a time.

GOOD_WATERFALL = """
  segments: [
    { id: "seg-web",  name: "Front end", what: "Builds it.", work: "Renders.", calls: ["seg-api"] },
    { id: "seg-api",  name: "API",       what: "Orders.",    work: "Validates.", timeout: 9000, calls: ["seg-pay"] },
    { id: "seg-pay",  name: "Payments",  role: "external", what: "Takes cards.", work: "Authorises.", timeout: 3000, calls: [] }
  ],

  readings: [
    { id: "read-typical", name: "Typical", self: { "seg-web": 40, "seg-api": 60, "seg-pay": 300 } },
    { id: "read-bad", name: "Complaint", suspect: "seg-pay",
      why: "It took 4,800 ms.",
      misses: { "seg-web": "Its bar contains everything.", "seg-api": "It waited." },
      self: { "seg-web": 40, "seg-api": 60, "seg-pay": 4800 } }
  ],
"""


print("\n=== latency-waterfall ===============================================")

check("a sound waterfall graph passes",
      problems_from("latency-waterfall", GOOD_WATERFALL) == [],
      problems_from("latency-waterfall", GOOD_WATERFALL))

# --- the call tree that cannot be drawn ------------------------------------

check("a call naming nothing is caught",
      any("which no segment defines" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('calls: ["seg-api"]', 'calls: ["seg-apo"]'))))

# THE ONE THAT WOULD STOP THE TAB.
check("a call tree that loops is caught",
      any("would not terminate" in p or "one start time" in p
          for p in problems_from(
              "latency-waterfall",
              GOOD_WATERFALL.replace('timeout: 3000, calls: []',
                                     'timeout: 3000, calls: ["seg-web"]'))))

check("a segment two callers both call is caught",
      any("has one start time" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('timeout: 3000, calls: []',
                                 'timeout: 3000, calls: ["seg-api"]'))))

check("a segment nothing reaches is caught",
      any("never reached" in p or "called by nothing" in p
          for p in problems_from(
              "latency-waterfall",
              GOOD_WATERFALL.replace('calls: ["seg-api"] }', "calls: [] }"))))

check("a segment that omits calls entirely is caught",
      any("write calls: [] " in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace(', calls: ["seg-api"] }', " }"))))

check("a call with no timeout is caught",
      any("declares no timeout" in p for p in problems_from(
          "latency-waterfall", GOOD_WATERFALL.replace("timeout: 3000, ", ""))))

check("a timeout of nothing at all is caught",
      any("can never succeed" in p for p in problems_from(
          "latency-waterfall", GOOD_WATERFALL.replace("timeout: 3000",
                                                      "timeout: 0"))))

check("a root that declares a timeout is caught",
      any("nothing could give up waiting" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('what: "Builds it."',
                                 'timeout: 500, what: "Builds it."'))))

# --- the readings that would draw from nothing -----------------------------

check("a reading that omits a segment is caught",
      any("gives no time for" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('"seg-api": 60, "seg-pay": 300',
                                 '"seg-pay": 300'))))

check("a reading timing a segment nobody defines is caught",
      any("which no segment defines" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('"seg-pay": 300', '"seg-pay": 300, "seg-x": 5'))))

check("a reading with no self times at all is caught",
      any("no duration at all" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace(
              'self: { "seg-web": 40, "seg-api": 60, "seg-pay": 300 } }', "}"))))

check("a first suspect nobody defines is caught",
      any("as its first suspect" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('suspect: "seg-pay"', 'suspect: "seg-nope"'))))

check("a first suspect with no reason is caught",
      any("names a first suspect and no why" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('why: "It took 4,800 ms.",', ""))))

check("a choice the reading never answers is caught",
      any("is not the first place to look" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL.replace('"seg-api": "It waited." ', ""))))

check("a state drawing a reading nobody defines is caught",
      any("a state draws" in p for p in problems_from(
          "latency-waterfall", GOOD_WATERFALL + '\n  reading: "read-nine",')))

check("a state offering a segment nobody defines is caught",
      any("to be slowed" in p for p in problems_from(
          "latency-waterfall", GOOD_WATERFALL + '\n  offer: ["seg-nobody"],')))

check("a state preloading delay on a segment nobody defines is caught",
      any("adds delay to" in p for p in problems_from(
          "latency-waterfall",
          GOOD_WATERFALL + '\n  added: { "seg-nobody": 400 },')))

# --- the opt-out that has to be true ---------------------------------------

check("an activity declaring no graph cannot hide segments",
      any("declare 'latency-waterfall'" in p for p in problems_from(
          "none", '{ id: "seg-web", name: "Front end" }')))

# --- the opt-in constraints -------------------------------------------------

check("an external segment is enforced when it is declared",
      any("requireExternalSegment" in p for p in problems_from(
          "latency-waterfall",
          "  requireExternalSegment: true,\n" +
          GOOD_WATERFALL.replace('role: "external", ', ""))))

check("and a satisfied one passes",
      problems_from("latency-waterfall",
                    "  requireExternalSegment: true,\n" + GOOD_WATERFALL) == [])

check("a segment that both is called and calls is enforced when declared",
      any("requireNestedSegment" in p for p in problems_from(
          "latency-waterfall",
          "  requireNestedSegment: true,\n" +
          GOOD_WATERFALL.replace('timeout: 9000, calls: ["seg-pay"]',
                                 'timeout: 9000, calls: []')
          .replace('calls: ["seg-api"]', 'calls: ["seg-api", "seg-pay"]'))))

check("a reading that crosses a timeout is enforced when declared",
      any("requireTimeoutReading" in p for p in problems_from(
          "latency-waterfall",
          "  requireTimeoutReading: true,\n" +
          GOOD_WATERFALL.replace('"seg-pay": 4800', '"seg-pay": 800'))))

check("and a satisfied one passes",
      problems_from("latency-waterfall",
                    "  requireTimeoutReading: true,\n" + GOOD_WATERFALL) == [])


# --- platform-fit ----------------------------------------------------------
# Three zones either side of one boundary, and three requirements: one the
# platform ships, one of its own subject with no seam, and one whose subject
# is wider. Deliberately not the shape any activity ships: it exists to be
# broken one field at a time.

GOOD_PLATFORM = """
  zones: [
    { id: "zone-externalise", name: "Externalise", side: "outside", what: "Beside it.", support: "Yours.",  upgrade: "Yours." },
    { id: "zone-extend",      name: "Extend",      side: "inside",  what: "At a seam.", support: "Theirs.", upgrade: "Theirs." },
    { id: "zone-configure",   name: "Configure",   side: "inside",  what: "Settings.", support: "Theirs.", upgrade: "Theirs." }
  ],

  requirements: [
    { id: "req-ship",    name: "Priorities", what: "Three levels.",  shipped: true,  seam: true,  belongs: true,  clock: false },
    { id: "req-noseam",  name: "Audit",      what: "Every change.",  shipped: false, seam: false, belongs: true,  clock: false },
    { id: "req-outside", name: "Board pack", what: "Wider than it.", shipped: false, seam: false, belongs: false, clock: false },
    { id: "req-seam",    name: "Routing",    what: "By contract.",   shipped: false, seam: true,  belongs: true,  clock: false }
  ],

  change: { requirement: "req-seam", field: "clock", to: true, label: "It moves weekly.", note: "Nothing else." },

  verdicts: {
    "zone-configure":   { sound: "Shipped.", cannot: "Nothing to change." },
    "zone-extend":      { sound: "At the seam.", defensible: "It moves faster.", misplaced: "Wrong place.", unsupported: "No seam." },
    "zone-externalise": { sound: "Outside.", defensible: "At a price.", misplaced: "Twice." }
  },

  release: {
    "zone-configure":   { sound: "Survives.", cannot: "Nothing to upgrade." },
    "zone-extend":      { sound: "Re-test.", defensible: "Re-test.", misplaced: "Gated.", unsupported: "Overwritten." },
    "zone-externalise": { sound: "Untouched.", defensible: "Untouched.", misplaced: "Untouched." }
  },
"""


print("\n=== platform-fit ====================================================")

check("a sound platform graph passes",
      problems_from("platform-fit", GOOD_PLATFORM) == [],
      problems_from("platform-fit", GOOD_PLATFORM))

# --- the fact that was never stated ---------------------------------------
# THE ONE THAT TEACHES THE OPPOSITE OF WHAT WAS MEANT.

check("a requirement missing one of the four facts is caught",
      any("worked out from a fact nobody stated" in p for p in problems_from(
          "platform-fit", GOOD_PLATFORM.replace("belongs: false, ", ""))))

check("a verdict the rules can reach with no sentence is caught",
      any("no verdict sentence is written for it" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM.replace('unsupported: "No seam." ', ""))))

check("and one with no release line is caught",
      any("nothing says what the release does to it" in p
          for p in problems_from(
              "platform-fit",
              GOOD_PLATFORM.replace('unsupported: "Overwritten." ', ""))))

# --- the boundary that is not a boundary -----------------------------------

check("every zone on one side of the boundary is caught",
      any("one boundary with something on each side" in p
          for p in problems_from(
              "platform-fit",
              GOOD_PLATFORM.replace('side: "outside"', 'side: "inside"'))))

check("a side nobody recognises is caught",
      any("it must be 'inside' or 'outside'" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM.replace('side: "outside"', 'side: "beside"'))))

check("a zone with no side at all is caught",
      any("which side of the boundary" in p for p in problems_from(
          "platform-fit", GOOD_PLATFORM.replace('side: "inside",  ', "", 1))))

check("a missing zone the verdict rules are written against is caught",
      any("the verdict rules are written against" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM.replace('id: "zone-extend"', 'id: "zone-embed"'))))

# --- the requirement no step could ever complete ----------------------------

# The rules give every set of four facts exactly one sound zone, so this can
# only fire when a zone the rules judge against is missing or renamed — which
# is precisely when a step becomes uncompletable with nothing saying why.
check("a requirement whose only defensible zone is not on the board is caught",
      any("defensible zones" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM.replace('id: "zone-extend"', 'id: "zone-embed"'))))

check("a zone that is never the answer to anything is caught",
      any("never be an answer" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM.replace(
              'shipped: true,  seam: true,  belongs: true,  clock: false }',
              'shipped: false, seam: true,  belongs: true,  clock: false }'))))

# --- what the change and the states point at --------------------------------

check("a change naming a requirement nobody defines is caught",
      any("the change names" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM.replace('requirement: "req-seam", field:',
                                'requirement: "req-none", field:'))))

check("a change rewriting something that is not one of the four is caught",
      any("not one of the four facts" in p for p in problems_from(
          "platform-fit", GOOD_PLATFORM.replace('field: "clock"',
                                                'field: "urgency"'))))

check("a state placing a requirement nobody defines is caught",
      any("a state places" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM + '\n  place: { "req-nobody": "zone-extend" },')))

check("a state placing something in a zone nobody defines is caught",
      any("which no zone defines" in p for p in problems_from(
          "platform-fit",
          GOOD_PLATFORM + '\n  place: { "req-ship": "zone-nowhere" },')))

check("a state offering a requirement nobody defines is caught",
      any("a state offers" in p for p in problems_from(
          "platform-fit", GOOD_PLATFORM + '\n  offer: ["req-nobody"],')))

# --- the opt-out that has to be true ---------------------------------------

check("an activity declaring no graph cannot hide zones",
      any("declare 'platform-fit'" in p for p in problems_from(
          "none", '{ id: "zone-configure", name: "Configure" }')))

# --- the opt-in constraints -------------------------------------------------

check("something the platform ships is enforced when it is declared",
      any("requireShippedRequirement" in p for p in problems_from(
          "platform-fit",
          "  requireShippedRequirement: true,\n" +
          GOOD_PLATFORM.replace("shipped: true, ", "shipped: false,"))))

check("and a satisfied one passes",
      problems_from("platform-fit",
                    "  requireShippedRequirement: true,\n"
                    + GOOD_PLATFORM) == [])

check("something with no seam is enforced when it is declared",
      any("requireUnseamedRequirement" in p for p in problems_from(
          "platform-fit",
          "  requireUnseamedRequirement: true,\n" +
          GOOD_PLATFORM.replace(
              'shipped: false, seam: false, belongs: true,  clock: false }',
              'shipped: false, seam: true,  belongs: true,  clock: false }'))))

check("something outside the platform's subject is enforced when declared",
      any("requireOutsideRequirement" in p for p in problems_from(
          "platform-fit",
          "  requireOutsideRequirement: true,\n" +
          GOOD_PLATFORM.replace("belongs: false", "belongs: true"))))


# --- incident-evidence ------------------------------------------------------
# Six minutes, three services in one chain, one fault, three metrics and two
# requests. Deliberately not the shape any activity ships: it exists to be
# broken one field at a time.

GOOD_INCIDENT = """
  console: {
    buckets: ["01:00", "01:01", "01:02", "01:03", "01:04", "01:05"],

    services: [
      { id: "svc-front", name: "Front", what: "The page.",  ms: 40, volume: 6200,  lines: ["got it", "sent it"] },
      { id: "svc-mid",   name: "Mid",   what: "The rules.", ms: 90, volume: 41312, lines: ["asked", "answered"] },
      { id: "svc-back",  name: "Back",  what: "The store.", ms: 60, volume: 2400,  lines: ["wrote", "written"] }
    ],

    incidents: [
      {
        id: "inc-one",
        name: "It broke",
        alertTitle: "Errors above 5%",
        alertText: "Fired at 01:05.",
        chain: ["svc-front", "svc-mid", "svc-back"],
        fault: { service: "svc-mid", from: 3, kind: "error", ms: 30, event: "refused", why: "It refused." },
        metrics: [
          { id: "met-errors", service: "svc-front", name: "Errors", unit: "per minute", base: 2,   faulted: 300, moves: true },
          { id: "met-orders", service: "svc-front", name: "Orders", unit: "per minute", base: 300, faulted: 2,   moves: true },
          { id: "met-cases",  service: "svc-back",  name: "Cases",  unit: "per minute", base: 140, faulted: 140, moves: false }
        ],
        traces: [
          { id: "tr-early", bucket: 1, correlation: "c-0001" },
          { id: "tr-late",  bucket: 4, correlation: "c-0002" }
        ]
      },
      {
        id: "inc-two",
        name: "It dragged",
        alertTitle: "Slow above 3s",
        alertText: "Fired at 01:05.",
        chain: ["svc-front", "svc-mid"],
        fault: { service: "svc-mid", from: 2, kind: "slow", ms: 4180, event: "queued", why: "It queued." },
        metrics: [
          { id: "met-slow", service: "svc-front", name: "Slowest", unit: "ms",         base: 400, faulted: 4500, moves: true },
          { id: "met-fail", service: "svc-front", name: "Errors",  unit: "per minute", base: 0,   faulted: 0,    moves: false }
        ],
        traces: [
          { id: "tr-before", bucket: 0, correlation: "c-0003" },
          { id: "tr-after",  bucket: 5, correlation: "c-0004" }
        ]
      }
    ]
  },

  outcomes: { ok: "Answered", error: "Failed", slow: "Answered, late", unreached: "Not reached" },
  outcomeWhy: { ok: "It answered.", error: "It did not.", slow: "It was late.", unreached: "Nobody called it." },
"""


print("\n=== incident-evidence ================================================")

check("a sound incident console passes",
      problems_from("incident-evidence", GOOD_INCIDENT) == [],
      problems_from("incident-evidence", GOOD_INCIDENT))

# --- the fault that never had a before -------------------------------------
# THE ONE THAT ASKS THE LEARNER TO FIND A CHANGE THAT WAS NEVER DRAWN.

check("a fault beginning in the first minute is caught",
      any("no minute before it" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace("from: 3", "from: 0"))))

check("and one beginning past the end of the chart is caught",
      any("past the 6 on the chart" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace("from: 3", "from: 9"))))

# --- the fault outside its own chain ---------------------------------------
# The console renders, agrees with itself, and teaches nothing.

check("a fault on a service the incident never calls is caught",
      any("is not in its own chain" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('fault: { service: "svc-mid", from: 3',
                                'fault: { service: "svc-back2", from: 3')
          .replace('"svc-back"]', '"svc-back", "svc-back3"]'))))

check("a chain naming a service nothing declares is caught",
      any("which no service declares" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('"svc-front", "svc-mid", "svc-back"',
                                '"svc-front", "svc-mid", "svc-nowhere"'))))

check("a service named twice in one chain is caught",
      any("names the same service twice" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('"svc-front", "svc-mid", "svc-back"',
                                '"svc-front", "svc-mid", "svc-mid"'))))

# --- the fields nothing defaults -------------------------------------------

check("a fault with no kind is caught",
      any("does not declare a complete fault" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('kind: "error", ', "", 1))))

check("a fault with no event line is caught",
      any("declares no fault event" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('event: "refused", ', "", 1))))

check("a fault kind the derivation has no rule for is caught",
      any("must be one of" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace('kind: "error"',
                                                     'kind: "flaky"'))))

check("a metric that does not say whether it moves is caught",
      any("does not declare whether it moves" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace("faulted: 140, moves: false",
                                "faulted: 140"))))

check("a metric measured on a service nothing declares is caught",
      any("which no service declares" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('id: "met-cases",  service: "svc-back"',
                                'id: "met-cases",  service: "svc-ghost"'))))

check("a service with only one routine log line is caught",
      any("routine log lines" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('lines: ["asked", "answered"]',
                                'lines: ["asked"]'))))

# --- the cross-references between panes ------------------------------------

check("two requests sharing a correlation id are caught",
      any("presented as one" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace("c-0002", "c-0001"))))

check("a request in a minute the chart does not have is caught",
      any("past the 6 on the chart" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace("bucket: 4", "bucket: 9"))))

check("an incident with no request at or after the fault is caught",
      any("would never show the fault" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace("bucket: 4", "bucket: 2")
          .replace("from: 3", "from: 3"))))

# --- the words every derived outcome needs ---------------------------------

check("a hop outcome with no word written for it is caught",
      any("no word is written for it" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('unreached: "Not reached" ', "", 1))))

check("and one with no meaning written for it is caught",
      any("nothing says what that means" in p for p in problems_from(
          "incident-evidence",
          GOOD_INCIDENT.replace('unreached: "Nobody called it." ', "", 1))))

# --- the opt-ins -----------------------------------------------------------

check("a quiet metric is enforced when declared",
      any("requireQuietMetric" in p for p in problems_from(
          "incident-evidence",
          "  requireQuietMetric: true,\n" +
          GOOD_INCIDENT.replace("faulted: 140, moves: false",
                                "faulted: 900, moves: true"))))

check("a request from before the fault is enforced when declared",
      any("requireCleanTrace" in p for p in problems_from(
          "incident-evidence",
          "  requireCleanTrace: true,\n" +
          GOOD_INCIDENT.replace("bucket: 1", "bucket: 5"))))

check("a slow incident is enforced when declared",
      any("requireSlowIncident" in p for p in problems_from(
          "incident-evidence",
          "  requireSlowIncident: true,\n" +
          GOOD_INCIDENT.replace('kind: "slow"', 'kind: "error"'))))

check("an incident with no metric that moves is caught",
      any("could not be found on the chart" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace("moves: true",
                                                     "moves: false"))))

check("a console where no log is big enough to be unusable is caught",
      any("would have to be asserted" in p for p in problems_from(
          "incident-evidence", GOOD_INCIDENT.replace("volume: 41312",
                                                     "volume: 12")
          .replace("volume: 6200", "volume: 62")
          .replace("volume: 2400", "volume: 24"))))

check("a console hiding behind 'none' is caught",
      any("declare 'incident-evidence'" in p for p in problems_from(
          "none", GOOD_INCIDENT)))


# --- evidence-view ----------------------------------------------------------
# Four bins, one estate of three systems, three connections and four notes:
# one checked, one remembered, one chosen, one that puts nothing on the view.
# Deliberately not the shape any activity ships.

GOOD_VIEW = """
  board: {
    bins: [
      { id: "bin-fact",       name: "Fact",       what: "Open it.",   origin: "checked" },
      { id: "bin-assumption", name: "Assumption", what: "They said.", origin: "remembered" },
      { id: "bin-decision",   name: "Decision",   what: "Agreed.",    origin: "chosen" },
      { id: "bin-open",       name: "Open",       what: "Nobody.",    origin: "unknown" }
    ],

    estates: [
      {
        id: "est-one",
        name: "The estate",
        question: "How does it work?",
        nodes: [
          { id: "node-a", name: "A", what: "The front.", col: 0, row: 0 },
          { id: "node-b", name: "B", what: "The middle.", col: 1, row: 0 },
          { id: "node-c", name: "C", what: "The back.", col: 0, row: 1 }
        ],
        edges: [
          { id: "edge-ab", from: "node-a", to: "node-b" },
          { id: "edge-bc", from: "node-b", to: "node-c" },
          { id: "edge-ac", from: "node-a", to: "node-c" }
        ],
        cards: [
          { id: "card-one",   claim: "A calls B.",  source: "The config.",  origin: "checked",    supports: "edge-ab", detail: "HTTPS" },
          { id: "card-two",   claim: "B writes C.", source: "They said.",   origin: "remembered", supports: "edge-bc", detail: "Nightly" },
          { id: "card-three", claim: "A will C.",   source: "The log.",     origin: "chosen",     supports: "edge-ac", detail: "Events" },
          { id: "card-four",  claim: "No storing.", source: "The clause.",  origin: "checked",    supports: null,      detail: null }
        ]
      }
    ]
  },

  statuses: { fact: "Fact", assumption: "Assumption", decision: "Decided", open: "Not known" },
  statusWhy: { fact: "Solid.", assumption: "Dashed.", decision: "Agreed.", open: "A question." },

  mismatch: {
    checked:    { assumption: "Open it.",   decision: "Nobody chose.", open: "Answered." },
    remembered: { fact: "Nobody looked.",   decision: "Nobody chose.", open: "There is an answer." },
    chosen:     { fact: "Not built.",       assumption: "Not a guess.", open: "Settled." },
    unknown:    { fact: "No source.",       assumption: "No answer.",   decision: "Nobody decided." }
  },
"""


print("\n=== evidence-view ====================================================")

check("a sound evidence board passes",
      problems_from("evidence-view", GOOD_VIEW) == [],
      problems_from("evidence-view", GOOD_VIEW))

# --- two notes claiming one connection -------------------------------------
# THE ONE THAT IS INVISIBLE: one note is filed and never appears.

check("two notes supporting the same connection are caught",
      any("would be filed and never appear" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('supports: "edge-bc"',
                                             'supports: "edge-ab"'))))

check("a note supporting a connection nothing declares is caught",
      any("does not declare" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('supports: "edge-ac"',
                                             'supports: "edge-zz"'))))

check("a connection joining a system nothing declares is caught",
      any("run a line from nowhere" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('to: "node-c" }',
                                             'to: "node-z" }', 1))))

check("a connection nothing supports is caught",
      any("could never be drawn" in p for p in problems_from(
          "evidence-view",
          GOOD_VIEW.replace('supports: "edge-ac", detail: "Events"',
                            "supports: null, detail: null"))))

# --- two systems in one cell ------------------------------------------------
# A connector routed through a gutter assumes the cells either side are one
# body's; two systems in one cell puts a line through a box.

check("two systems in the same cell are caught",
      any("drawn on top of one another" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace(
              'name: "C", what: "The back.", col: 0, row: 1',
              'name: "C", what: "The back.", col: 0, row: 0'))))

check("a system with no place in the grid is caught",
      any("undefined coordinate" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace(", col: 1, row: 0", "", 1))))

# --- the fields nothing defaults -------------------------------------------

check("a note that does not say where it came from is caught",
      any("worked out from nothing" in p for p in problems_from(
          "evidence-view",
          GOOD_VIEW.replace('origin: "remembered", ', "", 1))))

check("an origin the derivation has no rule for is caught",
      any("it must be one of" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('origin: "chosen",     supports',
                                             'origin: "hunch",      supports'))))

check("a note that does not say what it puts on the view is caught",
      any("declare an edge id, or null" in p for p in problems_from(
          "evidence-view",
          GOOD_VIEW.replace('supports: "edge-ab", detail: "HTTPS"',
                            'detail: "HTTPS"'))))

check("a note that draws a connection with no detail is caught",
      any("would read as blank" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace(', detail: "Nightly"', ""))))

check("an origin with no bin to file it in is caught",
      any("could never be filed where its source puts it"
          in p for p in problems_from(
              "evidence-view",
              GOOD_VIEW.replace(
                  '{ id: "bin-decision",   name: "Decision",   '
                  'what: "Agreed.",    origin: "chosen" },', ""))))

check("an estate with nothing anybody checked is caught",
      any("not a view of anything" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('origin: "checked"',
                                             'origin: "remembered"'))))

# --- the words every notation and every mis-filing needs --------------------

check("a notation with no word written for it is caught",
      any("no word is written for it" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('open: "Not known" ', "", 1))))

check("and one with no reason written for it is caught",
      any("says why it is drawn that way" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('open: "A question." ', "", 1))))

check("a mis-filing nothing explains is caught",
      any("nothing says why that does not hold" in p for p in problems_from(
          "evidence-view", GOOD_VIEW.replace('decision: "Nobody chose.", '
                                             'open: "Answered."',
                                             'open: "Answered."'))))

# --- the opt-ins -----------------------------------------------------------

check("a constraint note is enforced when declared",
      any("requireConstraintCard" in p for p in problems_from(
          "evidence-view",
          "  requireConstraintCard: true,\n" +
          GOOD_VIEW.replace("supports: null,      detail: null",
                            'supports: "edge-ac", detail: "Events"')
          .replace('supports: "edge-ac", detail: "Events" }\n', ""))))

check("an open question is enforced when declared",
      any("requireOpenCard" in p for p in problems_from(
          "evidence-view",
          "  requireOpenCard: true,\n" + GOOD_VIEW)))

check("a second estate is enforced when declared",
      any("requireSecondEstate" in p for p in problems_from(
          "evidence-view",
          "  requireSecondEstate: true,\n" + GOOD_VIEW)))

check("a board hiding behind 'none' is caught",
      any("declare 'evidence-view'" in p for p in problems_from(
          "none", GOOD_VIEW)))


# --- api-contract -----------------------------------------------------------
# One operation, four fields, two consumers and three changes: one that breaks
# nobody, one that breaks on the request side and one on the response side.
# Deliberately not the shape the activity ships.

GOOD_API = """
  contract: {
    fields: [
      { id: "fld-id",   name: "id",   in: "request",  type: "string", required: true,  what: "Which one." },
      { id: "fld-note", name: "note", in: "request",  type: "string", required: false, what: "A message." },
      { id: "fld-out",  name: "out",  in: "response", type: "string", required: true,  what: "The answer." },
      { id: "fld-when", name: "when", in: "response", type: "string", required: true,  what: "The time." }
    ],

    operations: [
      { id: "op-one", method: "POST", path: "/things", summary: "Make one.", success: "201",
        request: ["fld-id", "fld-note"], response: ["fld-out", "fld-when"] }
    ],

    samples: {
      "fld-id": "1", "fld-note": "hi", "fld-out": "done", "fld-when": "now"
    },

    consumers: [
      { id: "con-a", name: "A", what: "Calls it.",  uses: "op-one", sends: ["fld-id", "fld-note"], reads: ["fld-out"] },
      { id: "con-b", name: "B", what: "Calls it too.", uses: "op-one", sends: ["fld-id"], reads: ["fld-out", "fld-when"] }
    ],

    changes: [
      { id: "chg-add",    kind: "addOptionalResponse",  target: "fld-out",  name: "extra", what: "Add one." },
      { id: "chg-need",   kind: "makeRequiredRequest",  target: "fld-note", name: "note",  what: "Require it." },
      { id: "chg-rename", kind: "renameResponse",       target: "fld-when", name: "at",    what: "Rename it." }
    ],

    situations: [
      { id: "sit-ok",   text: "It worked.",  cause: "nobody", code: "201", why: "Made." },
      { id: "sit-bad",  text: "No id.",      cause: "caller", code: "400", why: "Missing." },
      { id: "sit-down", text: "No database.", cause: "owner", code: "500", why: "Failed." }
    ]
  },

  breakWhy: {
    addOptionalResponse: "Nobody asks for it.",
    makeRequiredRequest: { broken: "Not sent today.", safe: "Already sent." },
    renameResponse: { broken: "Reads the old name.", safe: "Does not read it." }
  },
"""


print("\n=== api-contract =====================================================")

check("a sound contract passes",
      problems_from("api-contract", GOOD_API) == [],
      problems_from("api-contract", GOOD_API))

# --- a consumer reading a field its own operation never returns -------------
# THE ONE THAT MAKES EVERY CHANGE LOOK BREAKING FOR A FIELD NOBODY SAW.

check("a consumer reading a field its operation does not return is caught",
      any("does not return" in p for p in problems_from(
          "api-contract", GOOD_API.replace('reads: ["fld-out"] }',
                                           'reads: ["fld-id"] }', 1))))

check("a consumer sending a field its operation does not accept is caught",
      any("does not accept" in p for p in problems_from(
          "api-contract", GOOD_API.replace('sends: ["fld-id"], reads',
                                           'sends: ["fld-out"], reads'))))

check("a consumer calling an operation nothing declares is caught",
      any("which no operation declares" in p for p in problems_from(
          "api-contract", GOOD_API.replace('uses: "op-one", sends: ["fld-id"],'
                                           ' reads: ["fld-out", "fld-when"]',
                                           'uses: "op-two", sends: [], '
                                           'reads: ["fld-out"]'))))

# --- the fields nothing defaults -------------------------------------------

check("a field that does not say whether it is required is caught",
      any("decided by nothing" in p for p in problems_from(
          "api-contract", GOOD_API.replace("required: false, ", "", 1))))

check("a field on a side the drawing has no rule for is caught",
      any("it must be one of" in p for p in problems_from(
          "api-contract", GOOD_API.replace('in: "response", type: "string", '
                                           'required: true,  what: "The '
                                           'answer."',
                                           'in: "header",   type: "string", '
                                           'required: true,  what: "The '
                                           'answer."'))))

check("a field with no value in the example exchange is caught",
      any("draw it as nothing" in p for p in problems_from(
          "api-contract", GOOD_API.replace('"fld-when": "now"', ""))))

check("an operation returning a request field is caught",
      any("declared as a request field" in p for p in problems_from(
          "api-contract",
          GOOD_API.replace('response: ["fld-out", "fld-when"] }',
                           'response: ["fld-out", "fld-note"] }', 1))))

check("an operation with no required request field is caught",
      any("could never be reached from it" in p for p in problems_from(
          "api-contract", GOOD_API.replace("required: true,  what: "
                                           '"Which one."',
                                           'required: false, what: '
                                           '"Which one."'))))

# --- the changes -----------------------------------------------------------

check("a change of a kind the rules do not know is caught",
      any("it must be one of" in p for p in problems_from(
          "api-contract", GOOD_API.replace('kind: "renameResponse"',
                                           'kind: "narrowType"'))))

check("a change targeting a field nothing declares is caught",
      any("which no field declares" in p for p in problems_from(
          "api-contract", GOOD_API.replace('target: "fld-when"',
                                           'target: "fld-gone"'))))

check("a change kind nothing explains is caught",
      any("nothing says what that does to a consumer" in p
          for p in problems_from(
              "api-contract",
              GOOD_API.replace('renameResponse: { broken: "Reads the old '
                               'name.", safe: "Does not read it." }', ""))))

check("a contract where nothing breaks anybody is caught",
      any("could only ever be described" in p for p in problems_from(
          "api-contract", GOOD_API.replace('kind: "makeRequiredRequest"',
                                           'kind: "addOptionalRequest"')
          .replace('kind: "renameResponse"', 'kind: "addOptionalResponse"'))))

# --- the situations ---------------------------------------------------------

check("a situation whose code does not match its cause is caught",
      any("would not match the code" in p for p in problems_from(
          "api-contract", GOOD_API.replace('cause: "owner", code: "500"',
                                           'cause: "owner", code: "400"'))))

check("a situation that does not say who can fix it is caught",
      any("worked out from nothing" in p for p in problems_from(
          "api-contract", GOOD_API.replace('cause: "caller", ', "", 1))))

# --- the opt-ins ------------------------------------------------------------

check("a compatible change is enforced when declared",
      any("requireSafeChange" in p for p in problems_from(
          "api-contract",
          "  requireSafeChange: true,\n" +
          GOOD_API.replace('kind: "addOptionalResponse",  target: "fld-out"',
                           'kind: "removeResponse",       target: "fld-out"'))))

check("a break on the request side is enforced when declared",
      any("requireRequestBreak" in p for p in problems_from(
          "api-contract",
          "  requireRequestBreak: true,\n" +
          GOOD_API.replace('kind: "makeRequiredRequest",  target: "fld-note"',
                           'kind: "addOptionalRequest",   target: "fld-note"'))))

check("a field only one consumer reads is enforced when declared",
      any("requireLoneReader" in p for p in problems_from(
          "api-contract",
          "  requireLoneReader: true,\n" +
          GOOD_API.replace('reads: ["fld-out"] }',
                           'reads: ["fld-out", "fld-when"] }', 1)))
      )

# THE ONE THE ACTIVITY'S FIRST DRAFT GOT WRONG: a change to a field the
# consumer's own operation does not carry cannot reach it. Here the only
# change requires a field that op-two never accepts, and con-b calls op-two.
# With the reach rule, nothing breaks and the checker says so; without it,
# con-b would be counted as broken and this message would never appear.
TWO_OPERATIONS = """
  contract: {
    fields: [
      { id: "fld-id",   name: "id",   in: "request",  type: "string", required: true,  what: "Which one." },
      { id: "fld-note", name: "note", in: "request",  type: "string", required: false, what: "A message." },
      { id: "fld-out",  name: "out",  in: "response", type: "string", required: true,  what: "The answer." }
    ],

    operations: [
      { id: "op-one", method: "POST", path: "/things", summary: "Make one.", success: "201",
        request: ["fld-id", "fld-note"], response: ["fld-out"] },
      { id: "op-two", method: "GET",  path: "/things", summary: "Read one.", success: "200",
        request: ["fld-id"], response: ["fld-out"] }
    ],

    samples: { "fld-id": "1", "fld-note": "hi", "fld-out": "done" },

    consumers: [
      { id: "con-a", name: "A", what: "Writes.", uses: "op-one", sends: ["fld-id", "fld-note"], reads: ["fld-out"] },
      { id: "con-b", name: "B", what: "Reads.",  uses: "op-two", sends: ["fld-id"],             reads: ["fld-out"] }
    ],

    changes: [
      { id: "chg-need", kind: "makeRequiredRequest", target: "fld-note", name: "note", what: "Require it." }
    ],

    situations: [
      { id: "sit-ok", text: "It worked.", cause: "nobody", code: "201", why: "Made." }
    ]
  },

  breakWhy: { makeRequiredRequest: { broken: "Not sent.", safe: "Sent." } },
"""

check("a change to a field a consumer's operation does not carry is not "
      "counted against it",
      any("no change breaks any consumer" in p for p in problems_from(
          "api-contract", TWO_OPERATIONS)),
      problems_from("api-contract", TWO_OPERATIONS))

check("a contract hiding behind 'none' is caught",
      any("declare 'api-contract'" in p for p in problems_from(
          "none", GOOD_API)))

# --- claim-decision ---------------------------------------------------------
# Two gates, three actions, two tokens and one call. Deliberately not the shape
# the activity ships: one gate fewer, and a wildcard scope over two actions.

GOOD_SCANNER = """
  scanner: {
    audience: "pay-api",
    issuer: "idp.here",

    claims: [
      { id: "clm-iss",   name: "iss",   label: "Issuer",   what: "Who signed it." },
      { id: "clm-aud",   name: "aud",   label: "Audience", what: "Which API." },
      { id: "clm-exp",   name: "exp",   label: "Expires",  what: "When it dies." },
      { id: "clm-scope", name: "scope", label: "Scope",    what: "What was asked for." },
      { id: "clm-roles", name: "roles", label: "Roles",    what: "What the subject is." }
    ],

    gates: [
      { id: "gate-exp", name: "Expiry gate", reads: "clm-exp",
        asks: "Still alive?", passLine: "Alive.", stopLine: "Dead." },
      { id: "gate-aud", name: "Audience gate", reads: "clm-aud",
        asks: "For us?", passLine: "For us.", stopLine: "For somebody else." }
    ],

    decision: { id: "gate-app", name: "Pay service", asks: "May it?",
                reads: ["clm-scope", "clm-roles"] },

    scopes: [
      { id: "sc-read",  name: "bills.read",  what: "Read one." },
      { id: "sc-write", name: "bills.write", what: "Change one." },
      { id: "sc-all",   name: "bills.*", wide: true, what: "Everything." },
      { id: "sc-pay",   name: "pay.send",    what: "Send money." }
    ],

    roles: [
      { id: "role-payer", name: "payer", what: "Somebody who may send money." }
    ],

    permissions: [
      { id: "perm-read",  name: "Read a bill",   needs: "sc-read",  role: null,        what: "Reads." },
      { id: "perm-write", name: "Change a bill", needs: "sc-write", role: null,        what: "Writes." },
      { id: "perm-pay",   name: "Send money",    needs: "sc-pay",   role: "role-payer", what: "Pays." }
    ],

    tokens: [
      { id: "tok-good", name: "Good", holder: "A job.",  iss: "idp.here", sub: "svc-a",
        aud: "pay-api", exp: "valid", scope: ["sc-read"], roles: [] },
      { id: "tok-old",  name: "Old",  holder: "A job.",  iss: "idp.here", sub: "svc-a",
        aud: "pay-api", exp: "past",  scope: ["sc-read"], roles: null },
      { id: "tok-them", name: "Them", holder: "Another.", iss: "idp.here", sub: "svc-b",
        aud: "other-api", exp: "valid", scope: ["sc-all"], roles: null }
    ],

    options: {
      "clm-aud": [
        { id: "opt-aud-us",   value: "pay-api",   label: "pay-api" },
        { id: "opt-aud-them", value: "other-api", label: "other-api" }
      ],
      "clm-exp": [
        { id: "opt-exp-ok",  value: "valid", label: "14:05" },
        { id: "opt-exp-old", value: "past",  label: "12:40" }
      ]
    },

    diagnoses: [
      { id: "dg-one", token: "tok-old", permission: "perm-read",
        text: "The old token asks to read a bill." }
    ]
  },

  states: [
    { attempt: "perm-read", scopeChips: ["sc-read", "sc-write", "sc-all"] },
    { attempt: "perm-pay",  scopeChips: ["sc-pay"], roleChips: ["role-payer"] }
  ],
"""


print("\n=== claim-decision ===================================================")

check("a sound scanner passes",
      problems_from("claim-decision", GOOD_SCANNER) == [],
      problems_from("claim-decision", GOOD_SCANNER))

# --- a gate that cannot decide anything ------------------------------------
# THE ONE THAT DRAWS A VALIDATION STEP THAT CAN NEVER STOP A TOKEN.

check("a gate reading a claim the derivation has no test for is caught",
      any("no test for" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('reads: "clm-aud"',
                                                 'reads: "clm-scope"'))))

check("a gate reading a claim nothing declares is caught",
      any("which no claim declares" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('reads: "clm-exp"',
                                                 'reads: "clm-when"'))))

check("a gate nothing can fail is caught",
      any("can only ever pass" in p for p in problems_from(
          "claim-decision",
          GOOD_SCANNER.replace('exp: "past",  scope', 'exp: "valid", scope')
          .replace('{ id: "opt-exp-old", value: "past",  label: "12:40" }',
                   '{ id: "opt-exp-two", value: "valid", label: "14:06" }'))))

check("a gate nothing can pass is caught",
      any("nothing after it is reachable" in p for p in problems_from(
          "claim-decision",
          GOOD_SCANNER.replace('aud: "pay-api", exp', 'aud: "no-api", exp')
          .replace('{ id: "opt-aud-us",   value: "pay-api",   label: "pay-api" }',
                   '{ id: "opt-aud-no",   value: "no-api",    label: "no-api" }'))))

check("a scanner where no token reaches the application is caught",
      any("the application decision is never reached" in p
          for p in problems_from(
              "claim-decision",
              GOOD_SCANNER.replace('exp: "valid", scope: ["sc-read"], roles: [] }',
                                   'exp: "past", scope: ["sc-read"], roles: [] }'))))

# --- the token, and what it carries ----------------------------------------

check("a token carrying a scope nothing declares is caught",
      any("which no scope declares" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('scope: ["sc-read"], roles: []',
                                                 'scope: ["sc-gone"], roles: []'))))

check("a token carrying a role nothing declares is caught",
      any("which no role declares" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('roles: []', 'roles: ["role-x"]'))))

check("a token that does not say whether it has a roles claim is caught",
      any("absent and empty are different" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace(', roles: [] }', " }", 1))))

# --- the actions ------------------------------------------------------------

check("an action asking for a scope nothing declares is caught",
      any("which no scope declares" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('needs: "sc-write"',
                                                 'needs: "sc-nope"'))))

check("an action that does not say whether it wants a role is caught",
      any("write null where it does not" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('needs: "sc-read",  role: null,',
                                                 'needs: "sc-read",'))))

# THE ONE THAT MAKES A STATE IMPOSSIBLE TO COMPLETE: a state asks for an
# action, and nothing on any token or chip can ever cover the scope it wants.
check("an action a state asks for and nothing can satisfy is caught",
      any("could only ever be denied" in p for p in problems_from(
          "claim-decision",
          GOOD_SCANNER.replace('scopeChips: ["sc-pay"], roleChips: ["role-payer"]',
                               'scopeChips: ["sc-read"], roleChips: ["role-payer"]'))))

check("and one whose role nothing carries or grants is caught too",
      any("could only ever be denied" in p for p in problems_from(
          "claim-decision",
          GOOD_SCANNER.replace('roleChips: ["role-payer"]', 'roleChips: []'))))

check("a state asking for an action nothing declares is caught",
      any("which no action declares" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('attempt: "perm-pay"',
                                                 'attempt: "perm-void"'))))

# --- the diagnoses ----------------------------------------------------------

check("a call presenting a token nothing declares is caught",
      any("which no token declares" in p for p in problems_from(
          "claim-decision", GOOD_SCANNER.replace('token: "tok-old", permission',
                                                 'token: "tok-zzz", permission'))))

check("a call that declares its own answer is caught",
      any("could silently disagree" in p for p in problems_from(
          "claim-decision",
          GOOD_SCANNER.replace('permission: "perm-read",',
                               'permission: "perm-read", answer: "stop-validation",'))))

# --- the opt-ins ------------------------------------------------------------

check("a valid-but-denied token is enforced when declared",
      any("requireValidButDenied" in p for p in problems_from(
          "claim-decision",
          "  requireValidButDenied: true,\n" +
          GOOD_SCANNER.replace('scope: ["sc-read"], roles: [] }',
                               'scope: ["sc-all", "sc-pay"], roles: ["role-payer"] }')
          .replace('needs: "sc-pay",   role: "role-payer"',
                   'needs: "sc-pay",   role: null       '))))

check("an action asking for a role is enforced when declared",
      any("requireRoleGate" in p for p in problems_from(
          "claim-decision",
          "  requireRoleGate: true,\n" +
          GOOD_SCANNER.replace('role: "role-payer", what: "Pays."',
                               'role: null,        what: "Pays."'))))

check("a scope covering more than one action is enforced when declared",
      any("requireWideScope" in p for p in problems_from(
          "claim-decision",
          "  requireWideScope: true,\n" +
          GOOD_SCANNER.replace('name: "bills.*", wide: true',
                               'name: "bills.only", wide: true'))))

check("a scanner hiding behind 'none' is caught",
      any("declare 'claim-decision'" in p for p in problems_from(
          "none", GOOD_SCANNER)))


# --- reachability-map -------------------------------------------------------
# Three zones, three machines, three rules and three attempts. Deliberately
# not the shape the activity ships: one zone fewer and no wildcard source.

GOOD_MAP = """
  map: {
    zones: [
      { id: "net-out",  name: "Outside", outside: true, what: "Not ours." },
      { id: "net-front", name: "Front",  what: "Where the site runs." },
      { id: "net-back",  name: "Back",   what: "Where the store runs." }
    ],

    nodes: [
      { id: "end-browser", name: "Browser", in: "net-out",   listens: null,
        identity: "id-anon", what: "Somebody's browser." },
      { id: "end-site",    name: "Site",    in: "net-front", listens: 443,
        identity: "id-site", what: "The front end." },
      { id: "end-store",   name: "Store",   in: "net-back",  listens: 5432,
        identity: null,      what: "Where the data is." }
    ],

    identities: [
      { id: "id-anon", name: "anonymous", what: "Nobody signed in." },
      { id: "id-site", name: "site-account", what: "What the site calls as." }
    ],

    permits: {
      "end-site":  ["id-anon"],
      "end-store": ["id-site"]
    },

    rules: [
      { id: "rule-in",    from: "net-out",   to: "end-site",  port: 443,
        what: "The site has to be reachable." },
      { id: "rule-store", from: "net-front", to: "end-store", port: 5432,
        what: "The site has to read the store." },
      { id: "rule-bad",   from: "net-front", to: "end-store", port: 9999,
        what: "Somebody remembered the wrong port." },
      { id: "rule-open",  from: "net-out",   to: "end-store", port: 5432,
        what: "Written during an incident and never taken out." }
    ],

    attempts: [
      { id: "try-in",    from: "end-browser", to: "end-site",  what: "Load it." },
      { id: "try-read",  from: "end-site",    to: "end-store", what: "Read it." },
      { id: "try-straight", from: "end-browser", to: "end-store",
        what: "Connect straight to the store." }
    ]
  },

  states: [
    { on: [], attempt: "try-in", offer: ["rule-in"] },
    { on: ["rule-in"], attempt: "try-read", offer: ["rule-store", "rule-bad"],
      tasks: [ { wants: [ { attempt: "try-read", reach: true } ] } ] }
  ],
"""


print("\n=== reachability-map =================================================")

check("a sound map passes",
      problems_from("reachability-map", GOOD_MAP) == [],
      problems_from("reachability-map", GOOD_MAP))

# --- the machines and where they are ----------------------------------------
# THE ONE THAT PUTS A MACHINE IN NO ZONE, SO NO RULE CAN COVER IT.

check("a machine in a zone nothing declares is caught",
      any("which is not a zone" in p for p in problems_from(
          "reachability-map", GOOD_MAP.replace('in: "net-back"',
                                               'in: "net-side"'))))

check("a machine that does not say what it listens on is caught",
      any("write null where it is only ever a source" in p
          for p in problems_from(
              "reachability-map",
              GOOD_MAP.replace("listens: null,\n        identity", "identity"))))

check("a machine calling as an identity nothing declares is caught",
      any("which no identity declares" in p for p in problems_from(
          "reachability-map", GOOD_MAP.replace('identity: "id-site"',
                                               'identity: "id-ghost"'))))

check("a zone with nothing in it is caught",
      any("it would be drawn empty" in p for p in problems_from(
          "reachability-map",
          GOOD_MAP.replace('{ id: "net-back",  name: "Back",   what: "Where '
                           'the store runs." }',
                           '{ id: "net-back",  name: "Back",   what: "Where '
                           'the store runs." },\n      { id: "net-spare", '
                           'name: "Spare", what: "Nothing here." }'))))

# --- the destinations and what they permit ----------------------------------

check("a destination with no permission list is caught",
      any("the identity column could not be answered" in p
          for p in problems_from(
              "reachability-map",
              GOOD_MAP.replace('"end-store": ["id-site"]', ""))))

check("a permission list naming an identity nothing declares is caught",
      any("which no identity declares" in p for p in problems_from(
          "reachability-map", GOOD_MAP.replace('"end-store": ["id-site"]',
                                               '"end-store": ["id-nobody"]'))))

# --- the rules ---------------------------------------------------------------

check("a rule from something that is neither a zone nor anywhere is caught",
      any("neither a zone nor" in p for p in problems_from(
          "reachability-map", GOOD_MAP.replace('from: "net-front", to: '
                                               '"end-store", port: 5432',
                                               'from: "everyone",  to: '
                                               '"end-store", port: 5432'))))

check("a rule to a machine that listens on nothing is caught",
      any("no rule to it can ever create a path" in p for p in problems_from(
          "reachability-map", GOOD_MAP.replace('to: "end-site",  port: 443',
                                               'to: "end-browser", port: 443'))))

check("a rule that does not declare all three parts is caught",
      any("a rule is all three" in p for p in problems_from(
          "reachability-map", GOOD_MAP.replace('to: "end-store", port: 5432,\n'
                                               '        what: "The site has to '
                                               'read the store."',
                                               'what: "The site has to read '
                                               'the store."'))))

# --- the attempts ------------------------------------------------------------

check("an attempt from a machine nothing declares is caught",
      any("which is not\na machine" in p.replace(" ", " ") or
          "which is not a machine" in p for p in problems_from(
              "reachability-map", GOOD_MAP.replace('from: "end-site",    to: '
                                                   '"end-store"',
                                                   'from: "end-ghost",   to: '
                                                   '"end-store"'))))

# THE ONE THAT MAKES A ROW SAY THE SAME THING FOREVER: no rule anywhere in the
# activity can change whether this attempt has a path.
check("an attempt whose network answer can never move is caught",
      any("can never move" in p for p in problems_from(
          "reachability-map",
          GOOD_MAP.replace('{ id: "rule-store", from: "net-front", to: '
                           '"end-store", port: 5432,\n        what: "The site '
                           'has to read the store." },', ""))))

# THE ONE THAT MAKES A STATE IMPOSSIBLE TO COMPLETE: the task asks for a path
# and the rules that state offers cannot produce it.
check("a state asking for a path its own rules cannot produce is caught",
      any("could never be completed" in p for p in problems_from(
          "reachability-map",
          GOOD_MAP.replace('offer: ["rule-store", "rule-bad"]',
                           'offer: ["rule-bad"]'))))

check("a state naming a rule nothing declares is caught",
      any("which is not a usable\n    rule" in p or
          "which is not a usable rule" in p for p in problems_from(
              "reachability-map", GOOD_MAP.replace('on: ["rule-in"]',
                                                   'on: ["rule-zzz"]'))))

check("a state making an attempt nothing declares is caught",
      any("which is not an attempt" in p for p in problems_from(
          "reachability-map", GOOD_MAP.replace('attempt: "try-read"',
                                               'attempt: "try-zzz"'))))

# --- the opt-ins -------------------------------------------------------------

check("a permitted-but-unreachable row is enforced when declared",
      any("requirePermittedButUnreachable" in p for p in problems_from(
          "reachability-map",
          "  requirePermittedButUnreachable: true,\n" +
          GOOD_MAP.replace('{ on: [], attempt: "try-in"',
                           '{ on: ["rule-in", "rule-store", "rule-open"], '
                           'attempt: "try-in"')
          .replace('{ on: ["rule-in"], attempt: "try-read"',
                   '{ on: ["rule-in", "rule-store", "rule-open"], '
                   'attempt: "try-read"'))))

check("and it passes when a state actually shows one",
      not any("requirePermittedButUnreachable" in p for p in problems_from(
          "reachability-map",
          "  requirePermittedButUnreachable: true,\n" + GOOD_MAP)))

check("a rule on the wrong port is enforced when declared",
      any("requireWrongPort" in p for p in problems_from(
          "reachability-map",
          "  requireWrongPort: true,\n" +
          GOOD_MAP.replace("port: 9999", "port: 5432"))))

check("a source of anywhere is enforced when declared",
      any("requireWideSource" in p for p in problems_from(
          "reachability-map", "  requireWideSource: true,\n" + GOOD_MAP)))

check("a map hiding behind 'none' is caught",
      any("declare 'reachability-map'" in p for p in problems_from(
          "none", GOOD_MAP)))


# THE ONE THAT MADE THE FIRST VERSION OF THIS CHECKER WRONG: an id written
# inside a worked example's copy is not a service, and a metric's id is not
# where an incident's block ends.
check("an id quoted in learner copy is not read as part of the console",
      problems_from("incident-evidence", GOOD_INCIDENT + """
  states: [
    { worked: { stages: [ { select: { kind: "span", id: "svc-mid" } } ] } }
  ],
""") == [])


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
