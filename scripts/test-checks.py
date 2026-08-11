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


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
