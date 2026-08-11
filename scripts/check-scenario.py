#!/usr/bin/env python3
"""Check the integrity of an activity's interactive graph.

    python scripts/check-scenario.py
    python scripts/check-scenario.py --map

An activity whose interaction is a graph has one silent failure mode: a
mistyped id. `requires: ["f-symtom"]` does not error, it just produces a
question that never becomes available; `next: ["sys-payment"]` pointing at a
system nobody defined produces a hop the learner can never take. Nothing
throws, the page looks fine, and part of the activity is simply unreachable.

WHICH CHECK RUNS IS DECLARED, NOT GUESSED
    Every metadata.json carries `scenario.type`. The first version of this
    script inferred the shape — if it found no `q-` ids it returned quietly —
    which meant an activity whose graph it did not recognise was checked by
    nothing at all, and looked as though it had passed. So the type is
    declared, and an activity that declares a type it does not have is an
    error rather than a silence.

      question-evidence   questions gated on facts they reveal
      hop-graph           a transaction traced between systems
      attribute-authority one entity's facts, and which system owns each
      request-trace       ordered stages, and what stops a request at each
      pattern-fit         named patterns, and which of them each case needs
      identity-flow       named actors, the ordered steps between them, and
                          where a flow can stop without granting access
      deployment-view     nodes, what contains what, what communicates with
                          what, and how many copies are running
      trust-boundary      the parts of an estate, the ordered flows over
                          them, and what protects every leg
      message-delivery    messages, the arrivals that carry them, and the
                          key a receiver would deduplicate on
      runtime-placement   runtime zones, the components placed in them, and
                          what each component needs
      integration-topology systems, the interfaces they publish, and the
                          requirements a wire over one of them has to carry
      data-freshness      places holding one value, what each reads from and
                          how it updates, and the readers of it
      latency-waterfall   segments in a call tree, the timeout each caller
                          waits, and the recorded requests drawn through them
      platform-fit        zones either side of a platform boundary, and the
                          requirements judged against them
      claim-decision      a token's claims, the gates that validate it, and
                          the actions an application then allows or refuses
      reachability-map    zones, the machines in them, the rules between
                          them, and what each attempt does under those rules
      none                no traversable graph; the reason is recorded

This reads copy.js with regular expressions rather than executing it. That is
crude and it is enough: the ids are literals, and a checker that had to run
the file would need a JavaScript engine this project does not have and does
not want.
"""

import argparse
import re
import sys

import aplbuild as apl

# --- question-evidence -----------------------------------------------------

REVEALS_RE = re.compile(r'\breveals\s*:\s*"([^"]+)"')
REQUIRES_RE = re.compile(r'\brequires\s*:\s*\[([^\]]*)\]')
WHEN_RE = re.compile(r'\bwhen\s*:\s*"([^"]+)"')
ALSO_RE = re.compile(r'\balso\s*:\s*"([^"]+)"')
QUESTION_ID_RE = re.compile(r'\bid\s*:\s*"(q-[^"]+)"')
STRING_IN_LIST_RE = re.compile(r'"([^"]+)"')

#: Facts allowed to be revealed and never referenced by a frame row, a check
#: or a classification item. These are the deliberately lower-value questions:
#: they exist so that not every question changes something, which is part of
#: what the activity teaches.
CONTEXT_SUFFIXES = ("-users", "-hosting")

# --- hop-graph -------------------------------------------------------------

SYSTEM_ID_RE = re.compile(r'\bid\s*:\s*"(sys-[^"]+)"')
HOP_ID_RE = re.compile(r'\bid\s*:\s*"(hop-[^"]+)"')
HOP_SYSTEM_RE = re.compile(r'\bsystem\s*:\s*"(sys-[^"]+)"')
NEXT_RE = re.compile(r'\bnext\s*:\s*\[([^\]]*)\]')
START_RE = re.compile(r'\bstart\s*:\s*"(sys-[^"]+)"')


def question_blocks(text):
    """(question id, its requires, the fact it reveals) in source order."""
    marks = [(m.start(), m.group(1)) for m in QUESTION_ID_RE.finditer(text)]
    blocks = []
    for index, (start, qid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]
        needs = []
        for block in REQUIRES_RE.findall(chunk):
            needs.extend(STRING_IN_LIST_RE.findall(block))
        gives = REVEALS_RE.findall(chunk)
        blocks.append((qid, needs, gives[0] if gives else None))
    return blocks


def check_question_evidence(text, where, problems):
    """Facts are produced before they are needed, and every question is reachable."""
    questions = QUESTION_ID_RE.findall(text)
    if not questions:
        problems.append(
            f"{where}: declares scenario type 'question-evidence' but defines "
            f"no questions — the declaration or the content is wrong")
        return None

    reveals = REVEALS_RE.findall(text)
    requires = []
    for block in REQUIRES_RE.findall(text):
        requires.extend(STRING_IN_LIST_RE.findall(block))
    whens = WHEN_RE.findall(text) + ALSO_RE.findall(text)
    produced = set(reveals)

    for fact in sorted({f for f in reveals if reveals.count(f) > 1}):
        problems.append(f"{where}: {fact} is revealed by more than one question")

    for fact in sorted(set(requires)):
        if fact not in produced:
            problems.append(
                f"{where}: a question requires {fact}, which no question "
                f"reveals — that question can never become available")

    for fact in sorted(set(whens)):
        if fact not in produced:
            problems.append(
                f"{where}: something is keyed on {fact}, which no question "
                f"reveals — it can never appear")

    used = set(requires) | set(whens)
    for fact in sorted(produced - used):
        if fact.endswith(CONTEXT_SUFFIXES):
            continue
        problems.append(
            f"{where}: {fact} is revealed but nothing uses it — either it "
            f"should drive something, or the question should not exist")

    blocks = question_blocks(text)
    reachable, facts = set(), set()
    changed = True
    while changed:
        changed = False
        for qid, needs, gives in blocks:
            if qid in reachable:
                continue
            if all(need in facts for need in needs):
                reachable.add(qid)
                if gives:
                    facts.add(gives)
                changed = True
    for qid, _, _ in blocks:
        if qid not in reachable:
            problems.append(
                f"{where}: {qid} is unreachable — its prerequisites can never "
                f"all be satisfied")

    return ("question-evidence", blocks, sorted(produced))


def hop_blocks(text):
    """(hop id, the system it sits on, the systems it can move to)."""
    marks = [(m.start(), m.group(1)) for m in HOP_ID_RE.finditer(text)]
    blocks = []
    for index, (start, hid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]
        system = HOP_SYSTEM_RE.findall(chunk)
        nexts = []
        for block in NEXT_RE.findall(chunk):
            nexts.extend(STRING_IN_LIST_RE.findall(block))
        blocks.append((hid, system[0] if system else None, nexts))
    return blocks


def check_hop_graph(text, where, problems):
    """A traced transaction: every hop reachable, every destination real."""
    systems = set(SYSTEM_ID_RE.findall(text))
    blocks = hop_blocks(text)

    if not blocks:
        problems.append(
            f"{where}: declares scenario type 'hop-graph' but defines no hops "
            f"— the declaration or the content is wrong")
        return None
    if not systems:
        problems.append(f"{where}: defines hops but no systems for them to sit on")
        return None

    starts = START_RE.findall(text)
    if not starts:
        problems.append(f"{where}: no start system declared for the trace")
    for start in starts:
        if start not in systems:
            problems.append(f"{where}: the trace starts at {start}, which is not a system")

    on_system = {}
    for hid, system, nexts in blocks:
        if system is None:
            problems.append(f"{where}: {hid} does not say which system it is on")
            continue
        if system not in systems:
            problems.append(f"{where}: {hid} sits on {system}, which is not a system")
        on_system.setdefault(system, []).append(hid)
        for target in nexts:
            if target not in systems:
                problems.append(
                    f"{where}: {hid} can move to {target}, which is not a system")

    reachable = set()
    frontier = [s for s in starts if s in on_system]
    while frontier:
        system = frontier.pop()
        if system in reachable:
            continue
        reachable.add(system)
        for hid, hop_system, nexts in blocks:
            if hop_system != system:
                continue
            for target in nexts:
                if target not in reachable and target in on_system:
                    frontier.append(target)

    for hid, system, _ in blocks:
        if system is not None and system not in reachable:
            problems.append(
                f"{where}: {hid} is unreachable — no path from the start "
                f"reaches {system}")

    for system in sorted(systems - set(on_system)):
        problems.append(
            f"{where}: {system} is defined but no hop uses it — either the "
            f"trace should reach it, or it should not be in the estate")

    terminal = [hid for hid, _, nexts in blocks if not nexts]
    if not terminal:
        problems.append(
            f"{where}: every hop leads somewhere — a trace with no end cannot "
            f"be completed")

    return ("hop-graph", blocks, sorted(systems))


# --- attribute-authority ---------------------------------------------------

ATTRIBUTE_ID_RE = re.compile(r'\bid\s*:\s*"(attr-[^"]+)"')
AUTHORITATIVE_RE = re.compile(r'\bauthoritative\s*:\s*"([^"]+)"')
VALUE_SYSTEM_RE = re.compile(r'\bsystem\s*:\s*"(sys-[^"]+)"\s*,\s*value\s*:\s*'
                             r'(null|"([^"]*)")')
STATE_ATTRIBUTE_RE = re.compile(r'\battribute\s*:\s*"(attr-[^"]+)"')


def attribute_blocks(text):
    """(attribute id, authoritative system, {system: holds a value}) in order."""
    marks = [(m.start(), m.group(1)) for m in ATTRIBUTE_ID_RE.finditer(text)]
    blocks = []
    for index, (start, aid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]
        owner = AUTHORITATIVE_RE.search(chunk)
        held = {}
        for match in VALUE_SYSTEM_RE.finditer(chunk):
            held[match.group(1)] = match.group(2) != "null"
        blocks.append((aid, owner.group(1) if owner else None, held))
    return blocks


def check_attribute_authority(text, where, problems):
    """One entity's facts, and which system is authoritative for each.

    The silent failures here are different from a graph's. A mistyped system
    id in `authoritative` produces an attribute nothing can ever be right
    about; an attribute declared authoritative in a system that does not hold
    the value is incoherent rather than merely unreachable; and an activity
    where one system turns out to be authoritative for every attribute builds
    perfectly while teaching the exact opposite of attribute-level authority.
    """
    blocks = attribute_blocks(text)
    if not blocks:
        problems.append(
            f"{where}: declares scenario type 'attribute-authority' but "
            f"defines no attr- ids — the declaration or the content is wrong")
        return None

    systems = set(SYSTEM_ID_RE.findall(text))
    owners = set()

    for aid, owner, held in blocks:
        if owner is None:
            problems.append(
                f"{where}: attribute {aid!r} declares no authoritative source")
            continue
        owners.add(owner)
        if owner not in systems:
            problems.append(
                f"{where}: attribute {aid!r} is authoritative in {owner!r}, "
                f"which is not one of the systems this activity compares")
        if owner not in held:
            problems.append(
                f"{where}: attribute {aid!r} is authoritative in {owner!r}, "
                f"which holds no value for it")
        elif not held[owner]:
            problems.append(
                f"{where}: attribute {aid!r} is authoritative in {owner!r}, "
                f"which stores it as null — a system cannot be authoritative "
                f"for a fact it does not hold")
        for system in held:
            if system not in systems:
                problems.append(
                    f"{where}: attribute {aid!r} holds a value in {system!r}, "
                    f"which is not one of the systems this activity compares")

    # The point of the activity, enforced. One authoritative system for every
    # attribute is the "CRM owns the customer" model this teaches against.
    if len(owners) < 2:
        problems.append(
            f"{where}: every attribute is authoritative in the same system "
            f"({', '.join(sorted(owners))}) — an activity about attribute-level "
            f"authority has to show authority actually moving")

    # Every attribute is examined by a state, and every state examines one
    # that exists. Same failure as an unreachable question.
    declared = {aid for aid, _, _ in blocks}
    examined = set(STATE_ATTRIBUTE_RE.findall(text))
    for aid in sorted(examined - declared):
        problems.append(
            f"{where}: a state examines attribute {aid!r}, which is not defined")
    for aid in sorted(declared - examined):
        problems.append(
            f"{where}: attribute {aid!r} is defined but no state examines it — "
            f"it would appear in the artefact and never on screen")

    return ("attribute-authority",
            [(aid, owner, sorted(held)) for aid, owner, held in blocks],
            sorted(systems))


# --- request-trace ---------------------------------------------------------

#: A stage DEFINITION carries the name the learner reads; anything else that
#: says id: "stage-…" is a reference to one — a choice in the challenge, most
#: often — and has to resolve to a definition or it renders as a raw id.
STAGE_DEF_RE = re.compile(r'\bid\s*:\s*"(stage-[^"]+)"\s*,\s*name\s*:')
STAGE_ID_RE = re.compile(r'\bid\s*:\s*"(stage-[^"]+)"')
CONDITION_ID_RE = re.compile(r'\bid\s*:\s*"(cond-[^"]+)"')
FAILS_RE = re.compile(r'\bfails\s*:\s*"([^"]+)"')
STOPS_AT_RE = re.compile(r'\bstopsAt\s*:\s*(null|"([^"]*)")')
CONTROL_RE = re.compile(r'\bcontrol\s*:\s*"([^"]+)"')


def condition_blocks(text):
    """(condition id, the control it sets, the stage it stops at) in order."""
    marks = [(m.start(), m.group(1)) for m in CONDITION_ID_RE.finditer(text)]
    blocks = []
    for index, (start, cid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]
        fails = FAILS_RE.search(chunk)
        control = CONTROL_RE.search(chunk)
        blocks.append((cid, control.group(1) if control else None,
                       fails.group(1) if fails else None))
    return blocks


def check_request_trace(text, where, problems):
    """Ordered stages, and the settings that stop a request at each.

    The silent failures here are particular to this shape.

    A mistyped `stopsAt` gives a state whose expected request can never be
    produced. Nothing errors: the learner sends request after request, the
    trace is correct every time, and the Continue control never appears. That
    is the worst kind of defect this repository can ship, because it looks
    like working software to everyone except the person stuck in it.

    A stage no condition can break is a stage the activity claims to teach and
    can only ever show succeeding. A stage no state expects is one the learner
    is never asked to produce.

    And the ORDER of the conditions is load-bearing rather than cosmetic: the
    activity takes the first condition whose control is set to its breaking
    value, so a condition list that is not in stage order silently reports the
    wrong stage as the failure when two things are broken at once.
    """
    stages = STAGE_DEF_RE.findall(text)
    if not stages:
        problems.append(
            f"{where}: declares scenario type 'request-trace' but defines no "
            f"stage- ids — the declaration or the content is wrong")
        return None

    for stage in sorted({s for s in stages if stages.count(s) > 1}):
        problems.append(f"{where}: stage {stage!r} is defined more than once")

    order = {stage: position for position, stage in enumerate(stages)}

    # Anything else naming a stage — a diagnostic choice, most often — has to
    # name one that exists, or the learner is offered a control labelled with
    # a raw identifier and no checker would otherwise notice.
    for reference in sorted(set(STAGE_ID_RE.findall(text)) - set(stages)):
        problems.append(
            f"{where}: something refers to stage {reference!r}, which is not "
            f"defined — a choice keyed on it would render as its own id")

    conditions = condition_blocks(text)
    if not conditions:
        problems.append(
            f"{where}: defines stages but nothing that can stop a request at "
            f"one — a trace whose stages cannot fail teaches no diagnosis")
        return None

    breaks = {}
    previous = -1
    for cid, control, fails in conditions:
        if control is None:
            problems.append(
                f"{where}: condition {cid!r} does not say which control sets it")
        if fails is None:
            problems.append(
                f"{where}: condition {cid!r} does not say which stage it stops at")
            continue
        if fails not in order:
            problems.append(
                f"{where}: condition {cid!r} stops at {fails!r}, which is not "
                f"a stage")
            continue
        breaks.setdefault(fails, []).append(cid)
        if order[fails] < previous:
            problems.append(
                f"{where}: condition {cid!r} stops at {fails!r}, which is "
                f"earlier than the stage before it in the list — conditions "
                f"are declared in stage order, because that order is the "
                f"precedence the activity applies")
        previous = max(previous, order[fails])

    for stage in stages:
        if stage not in breaks:
            problems.append(
                f"{where}: nothing can stop a request at {stage!r} — a stage "
                f"that can only ever succeed cannot teach a failure")

    expected = []
    for match in STOPS_AT_RE.finditer(text):
        expected.append(match.group(2) if match.group(1) != "null" else None)
    if not expected:
        problems.append(
            f"{where}: no state expects a particular outcome — nothing gates "
            f"on the trace, so the manipulation teaches nothing")

    for stage in sorted({s for s in expected if s is not None}):
        if stage not in order:
            problems.append(
                f"{where}: a state expects a request that stops at {stage!r}, "
                f"which is not a stage — that state can never be completed")
    for stage in stages:
        if stage not in expected:
            problems.append(
                f"{where}: no state asks for a request that stops at "
                f"{stage!r} — the stage is defined and never demonstrated")

    return ("request-trace",
            [(stage, "stage", breaks.get(stage, [])) for stage in stages],
            sorted({c for c, _, _ in conditions}))


# --- pattern-fit -----------------------------------------------------------

PATTERN_DEF_RE = re.compile(r'\bid\s*:\s*"(pat-[^"]+)"\s*,\s*name\s*:')
PATTERN_ID_RE = re.compile(r'\bid\s*:\s*"(pat-[^"]+)"')
REQUIREMENT_ID_RE = re.compile(r'\bid\s*:\s*"(req-[^"]+)"')
CHOICES_RE = re.compile(r'\bchoices\s*:\s*\[([^\]]*)\]')
FITS_RE = re.compile(r'\bfits\s*:\s*(?:\[([^\]]*)\]|"([^"]+)")')
#: Optional, declared per activity — see the note in check_pattern_fit.
MIN_DISTINCT_RE = re.compile(r'\bminDistinctFits\s*:\s*(\d+)')
EXERCISE_ALL_RE = re.compile(r'\bexerciseAllPatterns\s*:\s*(true|false)')


def requirement_blocks(text):
    """(requirement id, the choices offered, the patterns that fit) in order."""
    marks = [(m.start(), m.group(1)) for m in REQUIREMENT_ID_RE.finditer(text)]
    blocks = []
    for index, (start, rid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]

        offered = []
        for listed in CHOICES_RE.findall(chunk):
            offered.extend(STRING_IN_LIST_RE.findall(listed))

        fits = []
        for match in FITS_RE.finditer(chunk):
            if match.group(1) is not None:
                fits.extend(STRING_IN_LIST_RE.findall(match.group(1)))
            elif match.group(2):
                fits.append(match.group(2))

        blocks.append((rid, offered, fits))
    return blocks


def check_pattern_fit(text, where, problems):
    """Requirements, the patterns offered for each, and which of them fit.

    For an activity that teaches choosing a mechanism from a need — an
    integration style, a hosting model, a storage choice. The shape is a set
    of named patterns and a set of cases, each offering some of the patterns
    and declaring which of them the case is satisfied by.

    The silent failures are the ones that make a case unanswerable.

    A mistyped id in `fits` gives a requirement nothing can satisfy. Nothing
    errors: the learner tries every option, each is rejected, and the state
    never completes. A fitting pattern that is not among the choices does the
    same thing while looking more reasonable in the source, because both ids
    exist and only their relationship is wrong. Those two are the reason this
    checker exists.

    WHAT IS DELIBERATELY NOT CHECKED HERE. Whether the activity exercises
    every pattern it defines, or reaches more than one fitting pattern across
    its cases, is a TEACHING requirement and not a structural truth. An
    activity may legitimately teach that one mechanism fits every case it
    shows. So those are opt-in: an activity that wants them declares
    `minDistinctFits` or `exerciseAllPatterns`, and this checker then holds it
    to what it declared. Pick the pipe will declare both, because "there is
    rarely one best pipe" is its whole argument — but that belongs to Pick the
    pipe, not to every future activity of this shape.
    """
    patterns = PATTERN_DEF_RE.findall(text)
    if not patterns:
        problems.append(
            f"{where}: declares scenario type 'pattern-fit' but defines no "
            f"pat- ids — the declaration or the content is wrong")
        return None

    for pattern in sorted({p for p in patterns if patterns.count(p) > 1}):
        problems.append(f"{where}: pattern {pattern!r} is defined more than once")

    known = set(patterns)

    # Anything naming a pattern has to name one that exists, or the learner is
    # offered a control labelled with a raw identifier.
    for reference in sorted(set(PATTERN_ID_RE.findall(text)) - known):
        problems.append(
            f"{where}: something refers to pattern {reference!r}, which is not "
            f"defined — a choice keyed on it would render as its own id")

    requirements = requirement_blocks(text)
    if not requirements:
        problems.append(
            f"{where}: defines patterns but no req- ids — an activity that "
            f"never asks the learner to choose one teaches no choosing")
        return None

    seen = [rid for rid, _, _ in requirements]
    for rid in sorted({r for r in seen if seen.count(r) > 1}):
        problems.append(f"{where}: requirement {rid!r} is defined more than once")

    fitting = set()
    offered_anywhere = set()

    for rid, offered, fits in requirements:
        offered_anywhere.update(offered)
        fitting.update(fits)

        if not offered:
            problems.append(
                f"{where}: requirement {rid!r} offers no choices — the learner "
                f"is asked to choose from nothing")
        if not fits:
            problems.append(
                f"{where}: requirement {rid!r} declares no fitting pattern, so "
                f"nothing the learner picks can ever satisfy it")
            continue

        for pattern in fits:
            if pattern not in known:
                problems.append(
                    f"{where}: requirement {rid!r} is satisfied by {pattern!r}, "
                    f"which is not a defined pattern")
            elif offered and pattern not in offered:
                problems.append(
                    f"{where}: requirement {rid!r} is satisfied by {pattern!r}, "
                    f"which is not among the choices it offers — the learner "
                    f"cannot pick it and the state can never be completed")

        for pattern in offered:
            if pattern not in known:
                problems.append(
                    f"{where}: requirement {rid!r} offers {pattern!r}, which is "
                    f"not a defined pattern")

    # --- opt-in teaching constraints -------------------------------------
    # Declared by the activity, checked here. Absent means not wanted, not
    # forgotten: see the note in this function's docstring.
    minimum = MIN_DISTINCT_RE.search(text)
    if minimum:
        wanted = int(minimum.group(1))
        if len(fitting) < wanted:
            problems.append(
                f"{where}: declares minDistinctFits: {wanted} but its "
                f"requirements are satisfied by {len(fitting)} distinct "
                f"pattern(s) ({', '.join(sorted(fitting)) or 'none'}) — it "
                f"would teach that one of them always wins")

    exercise = EXERCISE_ALL_RE.search(text)
    if exercise and exercise.group(1) == "true":
        for pattern in sorted(known - offered_anywhere):
            problems.append(
                f"{where}: declares exerciseAllPatterns but no requirement "
                f"offers {pattern!r} — it is taught and never practised")

    return ("pattern-fit",
            [(rid, sorted(fits)) for rid, _, fits in requirements],
            sorted(known))


# --- identity-flow ---------------------------------------------------------
#
# An actor is defined with a name, like a pattern or a stage, so that an actor
# with nothing to render is caught here rather than on the page.
ACTOR_DEF_RE = re.compile(r'\bid\s*:\s*"(act-[^"]+)"\s*,\s*name\s*:')
ACTOR_ANY_ID_RE = re.compile(r'\bid\s*:\s*"(act-[^"]+)"')
ACTOR_REF_RE = re.compile(r'\b(?:actor|to|from|start)\s*:\s*"(act-[^"]+)"')
STEP_ID_RE = re.compile(r'\bid\s*:\s*"(step-[^"]+)"')
STEP_ACTOR_RE = re.compile(r'\bactor\s*:\s*"([^"]+)"')
STEP_TO_RE = re.compile(r'\bto\s*:\s*"([^"]+)"')
STEP_KIND_RE = re.compile(r'\bkind\s*:\s*"([^"]+)"')
OUTCOME_ID_RE = re.compile(r'\bid\s*:\s*"(out-[^"]+)"')
FLOW_STOPS_AT_RE = re.compile(r'\bstopsAt\s*:\s*(null|"(step-[^"]*)")')
RESULT_RE = re.compile(r'\bresult\s*:\s*"([^"]+)"')
FLOW_START_RE = re.compile(r'\bstart\s*:\s*"(act-[^"]+)"')
EXPECT_OUTCOME_RE = re.compile(r'\bexpect\s*:\s*"(out-[^"]+)"')
#: Optional, declared per activity — see the note in check_identity_flow.
REQUIRE_KINDS_RE = re.compile(r'\brequireKinds\s*:\s*\[([^\]]*)\]')
MIN_OUTCOMES_RE = re.compile(r'\brequireDistinctStops\s*:\s*(\d+)')
IN_STEP_ORDER_RE = re.compile(r'\boutcomesInStepOrder\s*:\s*(true|false)')

#: What a flow can end up being. Two values, because an access flow either
#: reaches what it was for or it does not — this is the terminus of the
#: structure, not a claim about why.
RESULTS = ("allowed", "denied")


def step_blocks(text):
    """(step id, the actor performing it, who it moves to, its kind) in order."""
    marks = [(m.start(), m.group(1)) for m in STEP_ID_RE.finditer(text)]
    blocks = []
    for index, (start, sid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]
        actor = STEP_ACTOR_RE.search(chunk)
        moves = STEP_TO_RE.search(chunk)
        kind = STEP_KIND_RE.search(chunk)
        blocks.append((sid,
                       actor.group(1) if actor else None,
                       moves.group(1) if moves else None,
                       kind.group(1) if kind else None))
    return blocks


def outcome_blocks(text):
    """(outcome id, the step it stops at or None, its result) in order."""
    marks = [(m.start(), m.group(1)) for m in OUTCOME_ID_RE.finditer(text)]
    blocks = []
    for index, (start, oid) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        chunk = text[start:end]
        stops = FLOW_STOPS_AT_RE.search(chunk)
        result = RESULT_RE.search(chunk)
        blocks.append((oid,
                       None if not stops or stops.group(1) == "null"
                       else stops.group(2),
                       result.group(1) if result else None))
    return blocks


def check_identity_flow(text, where, problems):
    """Named actors, the ordered steps between them, and where a flow stops.

    For an activity that teaches an identity or access flow — signing in,
    presenting evidence of who you are, and being allowed or refused
    something afterwards. The shape is a set of named actors, an ordered list
    of steps each performed by one of them, and a set of outcomes saying
    where the flow can stop and whether access was granted.

    THE SILENT FAILURES THIS EXISTS FOR
      A step whose `actor` is mistyped has nobody performing it: the message
      animates from nowhere, or a party renders as a raw id. A `to` pointing
      at an actor nobody defined sends evidence into space. An outcome that
      stops at a step that does not exist can never be produced, so the state
      waiting for it never completes — the learner tries everything and the
      activity looks like working software to everyone except them.

    THE ONE SEMANTIC RULE, AND WHY IT IS STRUCTURAL RATHER THAN PEDAGOGY
      An outcome that stops part-way through the flow cannot be `allowed`. If
      the flow did not run to the end, whatever the end was for did not
      happen. That is arithmetic about the list, not a claim about identity —
      and it is what stops an activity from declaring that a flow which
      halted at a verification step nevertheless granted access.

      Note what it deliberately does NOT say. Reaching a later step is not
      made to imply anything: a flow may run past every earlier step and
      still stop, denied, at the last one. Representing
      `authenticated -> checked -> denied` and `authenticated -> checked ->
      allowed` as two ordinary outcomes is the whole point, and neither is
      privileged.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Which kinds of step exist, what order they come in, whether an identity
      provider is among the actors, whether a token or a session appears, and
      whether both a refused sign-in and a refused action are demonstrated.
      Those are true of the activity this type was written for and are not
      structural truths of every identity flow, so they are OPT-IN:
      `requireKinds`, `requireDistinctStops` and `outcomesInStepOrder` are
      declared by an activity that wants them, and are checked only then. An
      activity's own test file and its review criteria carry the rest.
    """
    actors = ACTOR_DEF_RE.findall(text)
    steps = step_blocks(text)

    if not actors and not steps:
        problems.append(
            f"{where}: declares scenario type 'identity-flow' but defines no "
            f"act- or step- ids — the declaration or the content is wrong")
        return None
    if not actors:
        problems.append(
            f"{where}: defines steps but no actors for them to be performed "
            f"by — a flow needs parties")
        return None
    if not steps:
        problems.append(
            f"{where}: defines actors but no steps between them — a flow with "
            f"no steps shows nothing moving")
        return None

    for actor in sorted({a for a in actors if actors.count(a) > 1}):
        problems.append(f"{where}: actor {actor!r} is defined more than once")

    known = set(actors)

    # An actor written without a name has nothing to render, and would reach
    # the page as its own id.
    for orphan in sorted(set(ACTOR_ANY_ID_RE.findall(text)) - known):
        problems.append(
            f"{where}: actor {orphan!r} is declared without a name — it would "
            f"render as its own id")

    ids = [sid for sid, _, _, _ in steps]
    for sid in sorted({s for s in ids if ids.count(s) > 1}):
        problems.append(f"{where}: step {sid!r} is defined more than once")

    order = {sid: position for position, sid in enumerate(ids)}

    start = FLOW_START_RE.search(text)
    if start and start.group(1) not in known:
        problems.append(
            f"{where}: the flow starts at {start.group(1)!r}, which is not an "
            f"actor")
    elif start and steps[0][1] and steps[0][1] != start.group(1):
        problems.append(
            f"{where}: the flow starts at {start.group(1)!r} but its first "
            f"step {ids[0]!r} is performed by {steps[0][1]!r} — one of the two "
            f"is wrong, and the flow would appear to begin in two places")

    used = set()
    for sid, actor, moves, _ in steps:
        if actor is None:
            problems.append(
                f"{where}: step {sid!r} does not say which actor performs it")
        elif actor not in known:
            problems.append(
                f"{where}: step {sid!r} is performed by {actor!r}, which is "
                f"not an actor — nothing on the page would carry it")
        else:
            used.add(actor)

        if moves is not None:
            if moves not in known:
                problems.append(
                    f"{where}: step {sid!r} moves to {moves!r}, which is not "
                    f"an actor — the message would travel to nowhere")
            else:
                used.add(moves)
                if moves == actor:
                    problems.append(
                        f"{where}: step {sid!r} moves from {actor!r} to "
                        f"itself — a step that acts without sending anything "
                        f"should simply omit `to`")

    for spare in sorted(known - used):
        problems.append(
            f"{where}: actor {spare!r} is defined and no step involves it — "
            f"either a step is missing, or the actor is")

    if len(used) < 2:
        problems.append(
            f"{where}: every step involves the same actor — a flow between "
            f"parties needs more than one")

    # --- outcomes ---------------------------------------------------------
    outcomes = outcome_blocks(text)
    if not outcomes:
        problems.append(
            f"{where}: defines a flow but no out- ids — a flow that cannot "
            f"end anywhere teaches no consequence")
        return None

    seen = [oid for oid, _, _ in outcomes]
    for oid in sorted({o for o in seen if seen.count(o) > 1}):
        problems.append(f"{where}: outcome {oid!r} is defined more than once")

    stops = set()
    for oid, at, result in outcomes:
        if result is None:
            problems.append(
                f"{where}: outcome {oid!r} does not say whether the flow "
                f"ended with access allowed or denied")
        elif result not in RESULTS:
            problems.append(
                f"{where}: outcome {oid!r} has result {result!r}; it must be "
                f"one of {', '.join(RESULTS)}")

        if at is None:
            stops.add(None)
            continue
        if at not in order:
            problems.append(
                f"{where}: outcome {oid!r} stops at {at!r}, which is not a "
                f"step — no run could ever produce it, and a state waiting "
                f"for it could never be completed")
            continue
        stops.add(at)
        # The one semantic rule. See this function's docstring.
        if result == "allowed":
            problems.append(
                f"{where}: outcome {oid!r} stops at {at!r} and still reports "
                f"access allowed — a flow that stopped part-way did not reach "
                f"what it was for")

    # Something has to gate on the flow, or the manipulation teaches nothing.
    expected = set(EXPECT_OUTCOME_RE.findall(text))
    for wanted in sorted(expected - set(seen)):
        problems.append(
            f"{where}: a state expects outcome {wanted!r}, which is not "
            f"defined — that state can never be completed")
    if not expected:
        problems.append(
            f"{where}: no state expects an outcome — nothing gates on the "
            f"flow, so running it teaches nothing")

    # --- opt-in constraints ----------------------------------------------
    # Declared by the activity, checked here. Absent means not wanted, not
    # forgotten: see the note in this function's docstring.
    wanted_kinds = REQUIRE_KINDS_RE.search(text)
    if wanted_kinds:
        present = {kind for _, _, _, kind in steps if kind}
        for kind in sorted(set(STRING_IN_LIST_RE.findall(wanted_kinds.group(1)))
                           - present):
            problems.append(
                f"{where}: declares requireKinds including {kind!r}, and no "
                f"step is of that kind")

    minimum = MIN_OUTCOMES_RE.search(text)
    if minimum:
        wanted = int(minimum.group(1))
        if len(stops) < wanted:
            problems.append(
                f"{where}: declares requireDistinctStops: {wanted} but its "
                f"outcomes stop in {len(stops)} place(s) — the flow would "
                f"always end the same way")

    ordered = IN_STEP_ORDER_RE.search(text)
    if ordered and ordered.group(1) == "true":
        previous = -1
        for oid, at, _ in outcomes:
            if at is None or at not in order:
                continue
            if order[at] < previous:
                problems.append(
                    f"{where}: outcome {oid!r} stops at {at!r}, which is "
                    f"earlier in the flow than the outcome before it — this "
                    f"activity declares outcomesInStepOrder, because that "
                    f"order is the precedence it applies")
            previous = max(previous, order[at])

    return ("identity-flow",
            [(sid, actor, [moves] if moves else []) for sid, actor, moves, _
             in steps],
            sorted(known))


# --- deployment-view -------------------------------------------------------
#
# A deployment view is not a graph of peers, which is why none of the types
# above can hold it. Its load-bearing relationship is CONTAINMENT — what runs
# inside what — and containment is the one thing a hop, a stage, a step and an
# attribute all lack.
#
# THREE KINDS, AND NO MORE. `environment` is a place things are deployed to;
# `host` is something that runs software — a virtual machine, a container, a
# managed service; `software` is a deployed component. A larger vocabulary was
# drafted and thrown away: separate kinds for VM, container and managed
# service would let the checker validate nothing it cannot validate now, and
# would drag cloud taxonomy into a file whose job is structure.
#
# A `database` kind was considered and rejected for the same reason, and for a
# second one. "Database" is ambiguous in exactly the way an activity has to be
# careful about: it can mean the stored data, the engine or service running it,
# or the deployed component. Three kinds let a declaration be explicit about
# which it means — a `host` named "Managed database service" containing
# `software` named "Orders database" — where a `database` kind would let the
# ambiguity through unnamed.
#
# The ids carry their own prefix so `check_none` can refuse to let a deployment
# view hide behind the opt-out, which is the hole this type was written to
# close.

NODE_ID_RE = re.compile(r'\bid\s*:\s*"(node-[^"]+)"')
CONN_ID_RE = re.compile(r'\bid\s*:\s*"(conn-[^"]+)"')
INST_ID_RE = re.compile(r'\bid\s*:\s*"(inst-[^"]+)"')
#: Every entity in one pass, so a block ends where the next entity begins
#: rather than running to the end of the file and swallowing its neighbours.
DEPLOY_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:node|conn|inst)-[^"]+)"')
NODE_NAME_RE = re.compile(r'\bname\s*:\s*"([^"]*)"')
NODE_KIND_RE = re.compile(r'\bkind\s*:\s*"([^"]*)"')
#: `in` is the parent. findall rather than search, because a block that
#: declares it twice has two parents and that is a defect, not a preference.
NODE_IN_RE = re.compile(r'\bin\s*:\s*"([^"]*)"')
CONN_FROM_RE = re.compile(r'\bfrom\s*:\s*"([^"]*)"')
CONN_TO_RE = re.compile(r'\bto\s*:\s*"([^"]*)"')
INST_OF_RE = re.compile(r'\bof\s*:\s*"([^"]*)"')
#: Optional, declared per activity — see the opt-in note in
#: check_deployment_view.
REQUIRE_INSTANCES_RE = re.compile(r'\brequireInstances\s*:\s*(\d+)')
REQUIRE_DEPTH_RE = re.compile(r'\brequireNestingDepth\s*:\s*(\d+)')

#: What a node can be. A kind outside this set is a typo, and a typo here is a
#: node that silently stops being software or stops being a place.
DEPLOY_KINDS = ("environment", "host", "software")

#: Which kinds may contain other nodes. Software is a leaf: a component that
#: contains a virtual machine is the containment relationship upside down,
#: which is the single most common misreading of a deployment diagram.
CAN_CONTAIN = ("environment", "host")

#: What each kind may sit inside. A root — a node with no parent — must be an
#: environment: software and hosts are somewhere, and a view that leaves them
#: nowhere is not a deployment view. Several roots are allowed, because an
#: estate legitimately has more than one environment.
ALLOWED_PARENTS = {
    "environment": ("environment",),
    "host": ("environment", "host"),
    "software": ("environment", "host"),
}


def deployment_blocks(text):
    """(id, chunk) for every node, connection and instance, in order."""
    marks = [(m.start(), m.group(1)) for m in DEPLOY_ANY_ID_RE.finditer(text)]
    blocks = []
    for index, (start, ident) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_deployment_view(text, where, problems):
    """Nodes, what contains what, what talks to what, and how many are running.

    For an activity that teaches a learner to READ a deployment view: which
    software exists, where it runs, what contains what, and which parts
    communicate.

    THE SILENT FAILURES THIS EXISTS FOR
      A node whose `in` is mistyped has no parent, so it renders at the top
      level and the activity quietly teaches that the Order Service runs
      directly in Production. A containment cycle gives a breadcrumb that
      never terminates. A connection whose endpoint is the host CONTAINING the
      other endpoint draws containment as communication — which is the exact
      confusion an activity like this exists to correct, arriving through its
      own data. An instance pointing at a component nobody defined is a
      running copy of nothing.

    THE TWO SEMANTIC RULES, AND WHY THEY ARE STRUCTURAL
      Software contains nothing. Containment runs one way, and a view that
      puts a virtual machine inside a service has inverted the relationship
      the whole reading rests on.

      A connection joins two pieces of SOFTWARE. "Order Service is inside
      Application VM" and "Order Service communicates with Application VM" are
      different relationships, and a schema that lets the second stand in for
      the first cannot be used to teach the difference. This is also what
      rejects a connection to a node's own ancestor: an ancestor is an
      environment or a host, and neither is a legal endpoint.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      That every software node has an instance, that every software node has
      a connection, that any particular depth of nesting is present, and
      anything at all about what a diagram does NOT prove. An isolated
      deployed component is a legitimate thing to draw; so is a component
      drawn without modelling its instances separately; so is a flat
      environment. Those are properties of one activity's teaching, not of
      every deployment view, and two of them are OPT-IN below.
    """
    blocks = deployment_blocks(text)
    node_blocks = [(i, c) for i, c in blocks if i.startswith("node-")]
    conn_blocks = [(i, c) for i, c in blocks if i.startswith("conn-")]
    inst_blocks = [(i, c) for i, c in blocks if i.startswith("inst-")]

    if not node_blocks:
        problems.append(
            f"{where}: declares scenario type 'deployment-view' but defines no "
            f"node- ids — the declaration or the content is wrong")
        return None

    # --- the nodes ---------------------------------------------------------
    kind_of, parent_of, seen = {}, {}, set()
    for ident, chunk in node_blocks:
        if ident in seen:
            problems.append(f"{where}: node {ident} is defined more than once")
            continue
        seen.add(ident)

        name = NODE_NAME_RE.search(chunk)
        if not name or not name.group(1).strip():
            problems.append(
                f"{where}: {ident} has no name — a node with nothing to render "
                f"is caught here rather than on the page")

        kind = NODE_KIND_RE.search(chunk)
        if not kind:
            problems.append(f"{where}: {ident} does not say what kind of node it is")
        elif kind.group(1) not in DEPLOY_KINDS:
            problems.append(
                f"{where}: {ident} is of kind {kind.group(1)!r}, which is not "
                f"one of {', '.join(DEPLOY_KINDS)}")
        else:
            kind_of[ident] = kind.group(1)

        parents = NODE_IN_RE.findall(chunk)
        if len(parents) > 1:
            problems.append(
                f"{where}: {ident} declares more than one parent "
                f"({', '.join(parents)}) — a node runs in one place")
        if parents:
            parent_of[ident] = parents[0]

    # --- containment -------------------------------------------------------
    for ident, parent in sorted(parent_of.items()):
        if parent == ident:
            problems.append(f"{where}: {ident} contains itself")
        elif parent not in seen:
            problems.append(
                f"{where}: {ident} sits in {parent}, which is not a node")

    for ident in sorted(seen):
        walked, at = set(), ident
        while at in parent_of:
            at = parent_of[at]
            if at == ident:
                problems.append(
                    f"{where}: the containment of {ident} is a cycle — no chain "
                    f"from it reaches an environment")
                break
            if at in walked:
                break
            walked.add(at)

    for ident in sorted(seen):
        kind = kind_of.get(ident)
        if kind is None:
            continue
        parent = parent_of.get(ident)
        if parent is None:
            # A root is an environment. A host that sits in nothing is a
            # runtime belonging to no environment, which a deployment view
            # cannot mean. Software is deliberately not judged here: it may be
            # placed through its instances instead, and the rule that catches
            # software running nowhere is further down, where both ways of
            # placing it are known.
            if kind == "host":
                problems.append(
                    f"{where}: {ident} is a host and sits in nothing — only an "
                    f"environment can be a root, because a runtime belongs to "
                    f"an environment")
            continue
        parent_kind = kind_of.get(parent)
        if parent_kind is None:
            continue
        if parent_kind not in CAN_CONTAIN:
            problems.append(
                f"{where}: {ident} sits in {parent}, which is {parent_kind} — "
                f"software contains nothing, so this is containment upside down")
        elif parent_kind not in ALLOWED_PARENTS[kind]:
            problems.append(
                f"{where}: {ident} is {kind} and sits in {parent}, which is "
                f"{parent_kind} — a {kind} cannot sit in a {parent_kind}")

    # --- the connections ---------------------------------------------------
    seen_conn = set()
    for ident, chunk in conn_blocks:
        if ident in seen_conn:
            problems.append(f"{where}: connection {ident} is defined more than once")
            continue
        seen_conn.add(ident)

        ends = []
        for label, pattern in (("from", CONN_FROM_RE), ("to", CONN_TO_RE)):
            found = pattern.search(chunk)
            if not found:
                problems.append(f"{where}: {ident} has no {label} endpoint")
                continue
            ends.append(found.group(1))
            if found.group(1) not in seen:
                problems.append(
                    f"{where}: {ident} runs {label} {found.group(1)}, which is "
                    f"not a node")
            elif kind_of.get(found.group(1)) not in (None, "software"):
                problems.append(
                    f"{where}: {ident} runs {label} {found.group(1)}, which is "
                    f"{kind_of[found.group(1)]} — a connection joins software to "
                    f"software, and putting a host at one end draws containment "
                    f"as communication")
        if len(ends) == 2 and ends[0] == ends[1]:
            problems.append(f"{where}: {ident} joins {ends[0]} to itself")

    # --- the instances, if there are any -----------------------------------
    seen_inst, instances_of = set(), {}
    for ident, chunk in inst_blocks:
        if ident in seen_inst:
            problems.append(f"{where}: instance {ident} is defined more than once")
            continue
        seen_inst.add(ident)

        of = INST_OF_RE.search(chunk)
        if not of:
            problems.append(f"{where}: {ident} does not say what it is an instance of")
        elif of.group(1) not in seen:
            problems.append(
                f"{where}: {ident} is an instance of {of.group(1)}, which is not "
                f"a node")
        elif kind_of.get(of.group(1)) not in (None, "software"):
            problems.append(
                f"{where}: {ident} is an instance of {of.group(1)}, which is "
                f"{kind_of[of.group(1)]} — only software has running instances")
        else:
            instances_of.setdefault(of.group(1), []).append(ident)

        where_it_runs = NODE_IN_RE.findall(chunk)
        if not where_it_runs:
            problems.append(
                f"{where}: {ident} does not say where it runs — an instance "
                f"without a location is the one fact it exists to carry")
        elif where_it_runs[0] not in seen:
            problems.append(
                f"{where}: {ident} runs in {where_it_runs[0]}, which is not a node")
        elif kind_of.get(where_it_runs[0]) not in (None,) + CAN_CONTAIN:
            problems.append(
                f"{where}: {ident} runs in {where_it_runs[0]}, which is "
                f"{kind_of[where_it_runs[0]]} — software contains nothing")

    # A component is located either directly or through its instances. Neither
    # is required of the other, and one of the two is required of every piece
    # of software, because software that runs nowhere is not deployed.
    for ident in sorted(seen):
        if kind_of.get(ident) != "software":
            continue
        if ident not in parent_of and ident not in instances_of:
            problems.append(
                f"{where}: {ident} is software that sits in nothing and has no "
                f"instances, so the view does not say where it runs")

    # --- the opt-ins -------------------------------------------------------
    # Absent means not wanted, not forgotten. A deployment view may truthfully
    # draw a component without modelling its copies, and may be one
    # environment deep; an activity that TEACHES either asks for it here.
    wanted = REQUIRE_INSTANCES_RE.search(text)
    if wanted:
        least = int(wanted.group(1))
        many = [c for c, i in instances_of.items() if len(i) > 1]
        if len(many) < least:
            problems.append(
                f"{where}: declares requireInstances: {least} and {len(many)} "
                f"component(s) have more than one instance — an activity that "
                f"teaches multiple instances has to show them")

    deep = REQUIRE_DEPTH_RE.search(text)
    if deep:
        least = int(deep.group(1))
        deepest = 0
        for ident in seen:
            depth, at, walked = 1, ident, set()
            while at in parent_of and parent_of[at] in seen and at not in walked:
                walked.add(at)
                at = parent_of[at]
                depth += 1
            deepest = max(deepest, depth)
        if deepest < least:
            problems.append(
                f"{where}: declares requireNestingDepth: {least} and the deepest "
                f"containment chain is {deepest} — an activity that teaches "
                f"nesting has to nest")

    return ("deployment-view",
            [(i, kind_of.get(i, "?"),
              [parent_of[i]] if i in parent_of else []) for i in sorted(seen)],
            sorted(seen))


# --- trust-boundary --------------------------------------------------------

SYS_ID_RE = re.compile(r'\bid\s*:\s*"(sys-[^"]+)"')
FLOW_ID_RE = re.compile(r'\bid\s*:\s*"(flow-[^"]+)"')
LEG_ID_RE = re.compile(r'\bid\s*:\s*"(leg-[^"]+)"')
BOUNDARY_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:sys|flow|leg)-[^"]+)"')
FROM_RE = re.compile(r'\bfrom\s*:\s*"(sys-[^"]+)"')
TO_RE = re.compile(r'\bto\s*:\s*"(sys-[^"]+)"')
STATE_INSIDE_RE = re.compile(r'\binside\s*:\s*\[([^\]]*)\]')
STATE_TARGET_RE = re.compile(r'\btarget\s*:\s*\[([^\]]*)\]')
REQUIRE_INSIDE_LEG_RE = re.compile(r'requireControlledInsideLeg\s*:\s*true')
REQUIRE_PRIVATE_RE = re.compile(r'requirePrivateWithIdentity\s*:\s*true')
REQUIRE_PUBLIC_RE = re.compile(r'requirePublicOperated\s*:\s*true')
REQUIRE_OUTSIDER_RE = re.compile(r'requireTrustedOutsider\s*:\s*"(sys-[^"]+)"')


def boundary_blocks(text):
    """(id, chunk) for every system, flow and leg, in order."""
    marks = [(m.start(), m.group(1)) for m in BOUNDARY_ANY_ID_RE.finditer(text)]
    blocks = []
    for index, (start, ident) in enumerate(marks):
        end = marks[index + 1][0] if index + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_trust_boundary(text, where, problems):
    """The parts of an estate, the flows over them, and what protects each leg.

    For an activity that teaches a learner to PLACE a trust boundary and read
    what crosses it. Which legs cross is not in the data at all — it is
    computed from where the learner drew the line — so what this checks is
    that the data can answer the question honestly whichever way the line is
    drawn.

    THE SILENT FAILURES THIS EXISTS FOR
      A leg whose endpoint id is mistyped resolves to nothing, and "crosses"
      is then computed from one real side and one absent one: the activity
      quietly reports a crossing that is an artefact of a typo. A flow whose
      legs do not join end to end is not a path, and the learner reads three
      unrelated hops as a journey. A leg with no control produces an empty
      answer to the one question the activity asks — what protects this? — and
      a leg with no `raises` produces a crossing that raises nothing.

    THE SEMANTIC RULE, AND WHY IT IS STRUCTURAL
      EVERY leg carries a control, including the legs that never cross. A
      schema that let an internal leg omit one would encode the misreading the
      activity exists to remove: that being inside a boundary is itself a
      protection. The opt-in below turns that from a convention into a
      failure.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Where the boundary "should" go. That is the learner's judgement and the
      activity's teaching, not a property of the estate. Nor is it checked
      that every system appears in a flow: a part that no flow touches is a
      legitimate thing to draw on an estate, and is often the interesting one.
    """
    blocks = boundary_blocks(text)
    sys_blocks = [(i, c) for i, c in blocks if i.startswith("sys-")]
    flow_blocks = [(i, c) for i, c in blocks if i.startswith("flow-")]
    leg_blocks = [(i, c) for i, c in blocks if i.startswith("leg-")]

    if not sys_blocks:
        problems.append(
            f"{where}: declares scenario type 'trust-boundary' but defines no "
            f"sys- ids — the declaration or the content is wrong")
        return None
    if not leg_blocks:
        problems.append(
            f"{where}: declares 'trust-boundary' and defines no leg- ids — an "
            f"estate with nothing crossing it teaches nothing")
        return None

    # --- the parts ---------------------------------------------------------
    seen, kind_of, operator_of, reach_of = set(), {}, {}, {}
    for ident, chunk in sys_blocks:
        if ident in seen:
            problems.append(f"{where}: two systems share the id {ident!r}")
        seen.add(ident)
        for field in ("name", "kind", "operator", "reach", "identity"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(
                    f"{where}: {ident} has no {field} — the three facts a "
                    f"part declares are what keep reachability, identity and "
                    f"the boundary apart")
        kind = re.search(r'\bkind\s*:\s*"([^"]+)"', chunk)
        kind_of[ident] = kind.group(1) if kind else "?"
        operator = re.search(r'\boperator\s*:\s*"([^"]*)"', chunk)
        operator_of[ident] = operator.group(1) if operator else ""
        reach = re.search(r'\breach\s*:\s*"([^"]*)"', chunk)
        reach_of[ident] = reach.group(1) if reach else ""

    # --- the legs ----------------------------------------------------------
    legs, ends = [], {}
    for ident, chunk in leg_blocks:
        if ident in ends:
            problems.append(f"{where}: two legs share the id {ident!r}")
        start = FROM_RE.search(chunk)
        finish = TO_RE.search(chunk)
        if not start or not finish:
            problems.append(
                f"{where}: {ident} does not name both of its ends")
            continue
        ends[ident] = (start.group(1), finish.group(1))
        legs.append(ident)
        for side in ends[ident]:
            if side not in seen:
                problems.append(
                    f"{where}: {ident} reaches {side!r}, which no system "
                    f"declares — a crossing computed against an absent side "
                    f"is an artefact of a typo")
        if ends[ident][0] == ends[ident][1]:
            problems.append(
                f"{where}: {ident} runs from a part to itself, which can "
                f"never cross anything")
        # THE RULE THAT MATTERS. Every leg, crossing or not.
        for field in ("action", "control", "raises", "abuse"):
            if not re.search(rf'\b{field}\s*:', chunk):
                problems.append(
                    f"{where}: {ident} declares no {field} — every leg "
                    f"carries one, including the legs that never cross, "
                    f"because a leg without a control would teach that being "
                    f"inside a boundary is itself a protection")

    # --- the flows join up -------------------------------------------------
    # Sliced flow to flow rather than id to id: a flow's chunk has to contain
    # its own legs, and boundary_blocks stops at the first of them.
    flow_marks = [(m.start(), m.group(1)) for m in FLOW_ID_RE.finditer(text)]
    flow_spans = []
    for at, (start, ident) in enumerate(flow_marks):
        end = flow_marks[at + 1][0] if at + 1 < len(flow_marks) else len(text)
        flow_spans.append((ident, text[start:end]))

    for ident, chunk in flow_spans:
        mine = LEG_ID_RE.findall(chunk)
        if not mine:
            problems.append(f"{where}: {ident} has no legs")
            continue
        if not re.search(r'\bname\s*:\s*"', chunk):
            problems.append(
                f"{where}: {ident} has no name — a flow the panel cannot "
                f"name is a flow the learner cannot be asked to run")
        for first, second in zip(mine, mine[1:]):
            if first not in ends or second not in ends:
                continue
            if ends[first][1] != ends[second][0]:
                problems.append(
                    f"{where}: in {ident}, {first} ends at "
                    f"{ends[first][1]!r} and {second} starts at "
                    f"{ends[second][0]!r} — the legs do not join, so this is "
                    f"not one path")

    # --- the boundaries each state names -----------------------------------
    for match in list(STATE_INSIDE_RE.finditer(text)) + \
            list(STATE_TARGET_RE.finditer(text)):
        for ident in STRING_IN_LIST_RE.findall(match.group(1)):
            if ident not in seen:
                problems.append(
                    f"{where}: a state places {ident!r} on one side of the "
                    f"boundary, and no system declares it")

    # --- the opt-ins, which are this activity's teaching held as data ------
    inside_targets = [set(STRING_IN_LIST_RE.findall(m.group(1)))
                      for m in STATE_TARGET_RE.finditer(text)]

    if REQUIRE_INSIDE_LEG_RE.search(text):
        controlled_inside = False
        for target in inside_targets:
            for ident in legs:
                start, finish = ends[ident]
                if start in target and finish in target:
                    controlled_inside = True
        if not controlled_inside:
            problems.append(
                f"{where}: declares requireControlledInsideLeg and no state "
                f"asks for a boundary with a leg wholly inside it — the "
                f"activity cannot show that inside is not a free pass")

    if REQUIRE_PRIVATE_RE.search(text):
        if not any("private" in reach_of[i].lower() for i in seen):
            problems.append(
                f"{where}: declares requirePrivateWithIdentity and no part "
                f"is on a private network — reachability and identity cannot "
                f"be shown to disagree")

    if REQUIRE_PUBLIC_RE.search(text):
        public_inside = False
        for target in inside_targets:
            for ident in target:
                if "public" in reach_of.get(ident, "").lower():
                    public_inside = True
        if not public_inside:
            problems.append(
                f"{where}: declares requirePublicOperated and no state puts a "
                f"public endpoint inside the boundary — the line would read "
                f"as the edge of the network")

    outsider = REQUIRE_OUTSIDER_RE.search(text)
    if outsider:
        who = outsider.group(1)
        if who not in seen:
            problems.append(
                f"{where}: requireTrustedOutsider names {who!r}, which no "
                f"system declares")
        elif any(who in target for target in inside_targets):
            problems.append(
                f"{where}: requireTrustedOutsider names {who!r} and a state "
                f"asks for it inside the boundary — the party that shows "
                f"'outside' is not 'untrusted' has to stay outside")

    return ("trust-boundary",
            [(i, kind_of.get(i, "?"),
              [f for f, t in [ends[l] for l in legs] if t == i]) for i in
             sorted(seen)],
            sorted(seen))


# --- message-delivery ------------------------------------------------------

PARTY_ID_RE = re.compile(r'\bid\s*:\s*"(party-[^"]+)"')
MSG_ID_RE = re.compile(r'\bid\s*:\s*"(msg-[^"]+)"')
DEL_ID_RE = re.compile(r'\bid\s*:\s*"(del-[^"]+)"')
DELIVERY_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:party|msg|del)-[^"]+)"')
OF_RE = re.compile(r'\bof\s*:\s*"(msg-[^"]+)"')
TO_RE_MSG = re.compile(r'\bto\s*:\s*"(party-[^"]+)"')
CAUSE_RE = re.compile(r'\bcause\s*:\s*"([^"]+)"')
KEY_RE = re.compile(r'\bkey\s*:\s*"([^"]+)"')
QUEUE_RE = re.compile(r'\bqueue\s*:\s*\[([^\]]*)\]')
REQUIRE_RETRY_RE = re.compile(r'requireRetryOfDelivered\s*:\s*true')
REQUIRE_DISTINCT_RE = re.compile(r'requireDistinctKey\s*:\s*true')


def delivery_blocks(text):
    """(id, chunk) for every party, message and arrival, in order."""
    marks = [(m.start(), m.group(1))
             for m in DELIVERY_ANY_ID_RE.finditer(text)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_message_delivery(text, where, problems):
    """Messages, the arrivals that carry them, and the key of each.

    For an activity that teaches duplicate delivery and idempotency. What a
    delivery DOES is computed from the receiver's mode and the keys it has
    recorded — it is never in the data — so what this checks is that the data
    can answer the question honestly for either mode.

    THE SILENT FAILURES THIS EXISTS FOR
      An arrival whose `of` is mistyped carries no message, so it delivers
      nothing and the ledger quietly disagrees with the queue. A message with
      no `key` makes every receiver look naive, because there is nothing to
      recognise — the activity would appear to teach that deduplication does
      not work. A message with no `effect` produces a delivery that changes
      nothing whichever mode is set, which reads as deduplication succeeding.
      A state queueing an arrival nobody declared renders an empty bench.

    THE SEMANTIC RULE
      A retry has to be a retry OF something. An arrival marked `retry` whose
      message no other arrival carries is not a duplicate delivery, it is a
      first delivery wearing the wrong word, and an activity built on it
      would be teaching from a mislabelled example.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Which mode any state starts in, and what any particular ledger should
      contain. Those are the activity's teaching and its focused tests.
    """
    blocks = delivery_blocks(text)
    party_blocks = [(i, c) for i, c in blocks if i.startswith("party-")]
    msg_blocks = [(i, c) for i, c in blocks if i.startswith("msg-")]
    del_blocks = [(i, c) for i, c in blocks if i.startswith("del-")]

    if not msg_blocks or not del_blocks:
        problems.append(
            f"{where}: declares scenario type 'message-delivery' but defines "
            f"no msg- or del- ids — the declaration or the content is wrong")
        return None

    parties = set()
    for ident, chunk in party_blocks:
        if ident in parties:
            problems.append(f"{where}: two parties share the id {ident!r}")
        parties.add(ident)
        for field in ("name", "role"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")

    messages, key_of, to_of = set(), {}, {}
    for ident, chunk in msg_blocks:
        if ident in messages:
            problems.append(f"{where}: two messages share the id {ident!r}")
        messages.add(ident)
        for field in ("name", "key", "body", "effect"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(
                    f"{where}: {ident} has no {field} — a message with no "
                    f"{field} cannot be delivered honestly in either mode")
        key = KEY_RE.search(chunk)
        key_of[ident] = key.group(1) if key else None
        target = TO_RE_MSG.search(chunk)
        to_of[ident] = target.group(1) if target else None
        if target and target.group(1) not in parties:
            problems.append(
                f"{where}: {ident} is addressed to {target.group(1)!r}, "
                f"which no party declares")

    arrivals, carries, cause_of = set(), {}, {}
    for ident, chunk in del_blocks:
        if ident in arrivals:
            problems.append(f"{where}: two arrivals share the id {ident!r}")
        arrivals.add(ident)
        of = OF_RE.search(chunk)
        if not of:
            problems.append(f"{where}: {ident} does not say which message it "
                            f"carries")
            continue
        carries[ident] = of.group(1)
        if of.group(1) not in messages:
            problems.append(
                f"{where}: {ident} carries {of.group(1)!r}, which no message "
                f"declares — it would deliver nothing")
        cause = CAUSE_RE.search(chunk)
        cause_of[ident] = cause.group(1) if cause else None
        if not cause:
            problems.append(
                f"{where}: {ident} has no cause — an arrival that turns up "
                f"for no stated reason teaches that transports are capricious")
        if not re.search(r"\bwhy\s*:", chunk):
            problems.append(f"{where}: {ident} has no why")

    for match in QUEUE_RE.finditer(text):
        for ident in STRING_IN_LIST_RE.findall(match.group(1)):
            if ident not in arrivals:
                problems.append(
                    f"{where}: a state queues {ident!r}, and no arrival "
                    f"declares it")

    # --- the opt-ins -------------------------------------------------------
    if REQUIRE_RETRY_RE.search(text):
        good = False
        for ident, cause in cause_of.items():
            if cause != "retry":
                continue
            same = [other for other, of in carries.items()
                    if of == carries.get(ident) and other != ident]
            if same:
                good = True
        if not good:
            problems.append(
                f"{where}: declares requireRetryOfDelivered and no arrival "
                f"marked 'retry' carries a message another arrival also "
                f"carries — that is a first delivery wearing the wrong word")

    if REQUIRE_DISTINCT_RE.search(text):
        by_receiver = {}
        for ident in messages:
            by_receiver.setdefault(to_of.get(ident), set()).add(key_of[ident])
        if not any(len(keys) > 1 for keys in by_receiver.values()):
            problems.append(
                f"{where}: declares requireDistinctKey and no receiver is "
                f"sent two different keys — deduplication cannot be shown to "
                f"leave new work alone")

    return ("message-delivery",
            [(i, cause_of.get(i, "?"), [carries.get(i)] if carries.get(i)
              else []) for i in sorted(arrivals)],
            sorted(messages | arrivals))


# --- runtime-placement -----------------------------------------------------

ZONE_ID_RE = re.compile(r'\bid\s*:\s*"(zone-[^"]+)"')
CMP_ID_RE = re.compile(r'\bid\s*:\s*"(cmp-[^"]+)"')
PLACEMENT_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:zone|cmp)-[^"]+)"')
MEETS_RE = re.compile(r'\bmeets\s*:\s*\[([^\]]*)\]')
TAG_RE = re.compile(r'\btag\s*:\s*"([^"]+)"')
FIXED_RE = re.compile(r'\bfixed\s*:\s*\{([^}]*)\}')
PLACEABLE_RE = re.compile(r'\bplaceable\s*:\s*\[([^\]]*)\]')
REQ_CLIENT_RE = re.compile(r'requireBrowserOnlyNeed\s*:\s*true')
REQ_SERVER_RE = re.compile(r'requireServerOnlyNeed\s*:\s*true')
REQ_SPLIT_RE = re.compile(r'requireResponsibilitySplit\s*:\s*true')


def placement_blocks(text):
    """(id, chunk) for every zone and component, in order."""
    marks = [(m.start(), m.group(1))
             for m in PLACEMENT_ANY_ID_RE.finditer(text)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_runtime_placement(text, where, problems):
    """Runtime zones, the components placed in them, and what each needs.

    For an activity that teaches a learner to MAKE a placement rather than
    read one. What a placement costs is computed by comparing a component's
    needs against what its zone can meet, so what this checks is that both
    sides of that comparison exist and use the same vocabulary.

    THE SILENT FAILURES THIS EXISTS FOR
      A need whose tag no zone ever meets makes every placement wrong and the
      activity unfinishable, with nothing on screen explaining why. A tag
      misspelt on one side of the comparison does the same thing quietly. A
      need with no `ifMissing` produces a finding with no consequence, which
      reads as a placement being fine. A state that fixes a component into a
      zone nobody declared renders an empty column.

    THE SEMANTIC RULE
      Every tag a component needs has to be met by at least one zone, and
      every tag a zone advertises has to be needed by at least one component.
      An unmeetable need is an unwinnable board; an unwanted capability is a
      column of the comparison the learner is never given a reason to read.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Which zone is correct for any component. That is the learner's
      judgement and the activity's teaching. Nor is it checked that any zone
      is used: a zone nobody should choose is a legitimate thing to offer.
    """
    blocks = placement_blocks(text)
    zone_blocks = [(i, c) for i, c in blocks if i.startswith("zone-")]
    cmp_blocks = [(i, c) for i, c in blocks if i.startswith("cmp-")]

    if not zone_blocks or not cmp_blocks:
        problems.append(
            f"{where}: declares scenario type 'runtime-placement' but defines "
            f"no zone- or cmp- ids — the declaration or the content is wrong")
        return None

    zones, meets_of, kind_of = set(), {}, {}
    for ident, chunk in zone_blocks:
        if ident in zones:
            problems.append(f"{where}: two zones share the id {ident!r}")
        zones.add(ident)
        for f in ("name", "kind", "note"):
            if not re.search(rf'\b{f}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {f}")
        found = MEETS_RE.search(chunk)
        meets_of[ident] = set(STRING_IN_LIST_RE.findall(found.group(1))) \
            if found else set()
        if not meets_of[ident]:
            problems.append(
                f"{where}: {ident} meets nothing — a zone that can satisfy no "
                f"need is a column the learner can never correctly use")
        kind = re.search(r'\bkind\s*:\s*"([^"]+)"', chunk)
        kind_of[ident] = kind.group(1) if kind else "?"
        for f in ("youRun", "theyRun"):
            if not re.search(rf"\b{f}\s*:\s*\[", chunk):
                problems.append(
                    f"{where}: {ident} has no {f} — every zone divides the "
                    f"work with somebody, and a missing column is the claim "
                    f"that it does not")

    components, needs_of = set(), {}
    for ident, chunk in cmp_blocks:
        if ident in components:
            problems.append(f"{where}: two components share the id {ident!r}")
        components.add(ident)
        for f in ("name", "set", "what"):
            if not re.search(rf'\b{f}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {f}")
        tags = TAG_RE.findall(chunk)
        needs_of[ident] = set(tags)
        if not tags:
            problems.append(
                f"{where}: {ident} needs nothing, so no placement of it can "
                f"ever be wrong")
        for field in ("why", "ifMissing", "severity"):
            if len(re.findall(rf"\b{field}\s*:", chunk)) < len(tags):
                problems.append(
                    f"{where}: {ident} has a need with no {field} — a finding "
                    f"with no consequence reads as a placement being fine")

    wanted = set()
    for tags in needs_of.values():
        wanted |= tags
    offered = set()
    for tags in meets_of.values():
        offered |= tags

    for tag in sorted(wanted - offered):
        problems.append(
            f"{where}: {tag!r} is needed and no zone meets it — the board "
            f"cannot be finished, and nothing on screen would say why")
    for tag in sorted(offered - wanted):
        problems.append(
            f"{where}: {tag!r} is offered by a zone and needed by nothing")

    for match in FIXED_RE.finditer(text):
        for ident in re.findall(r'"((?:cmp|zone)-[^"]+)"', match.group(1)):
            if ident not in zones and ident not in components:
                problems.append(
                    f"{where}: a state fixes {ident!r}, which nothing declares")
    for match in PLACEABLE_RE.finditer(text):
        for ident in STRING_IN_LIST_RE.findall(match.group(1)):
            if ident not in components:
                problems.append(
                    f"{where}: a state offers {ident!r} to place, and no "
                    f"component declares it")

    # --- the opt-ins -------------------------------------------------------
    clients = [i for i in zones if kind_of[i] == "client"]
    servers = [i for i in zones if kind_of[i] != "client"]

    if REQ_CLIENT_RE.search(text) and clients:
        only = set()
        for zone in clients:
            only |= meets_of[zone]
        for zone in servers:
            only -= meets_of[zone]
        if not any(needs_of[c] and needs_of[c] <= only for c in components):
            problems.append(
                f"{where}: declares requireBrowserOnlyNeed and no component's "
                f"needs are met only by the client zone — the board would "
                f"have a single right column")

    if REQ_SERVER_RE.search(text) and clients:
        client_can = set()
        for zone in clients:
            client_can |= meets_of[zone]
        if not any(needs_of[c] - client_can for c in components):
            problems.append(
                f"{where}: declares requireServerOnlyNeed and every component "
                f"could run on the client")

    if REQ_SPLIT_RE.search(text):
        twins = [(a, b) for a in servers for b in servers
                 if a < b and meets_of[a] == meets_of[b]]
        if not twins:
            problems.append(
                f"{where}: declares requireResponsibilitySplit and no two "
                f"server-side zones meet the same needs — the difference "
                f"between them would be taught as capability")

    return ("runtime-placement",
            [(i, kind_of.get(i, "component"), sorted(meets_of.get(i, [])))
             for i in sorted(zones | components)],
            sorted(zones | components))


# --- integration-topology --------------------------------------------------

IFACE_ID_RE = re.compile(r'\bid\s*:\s*"(if-[^"]+)"')
TOPO_SYS_ID_RE = re.compile(r'\bid\s*:\s*"(sys-[^"]+)"')
TOPO_REQ_ID_RE = re.compile(r'\bid\s*:\s*"(req-[^"]+)"')
TOPO_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:sys|if|req|std)-[^"]+)"')
AT_RE = re.compile(r'\bat\s*:\s*"([^"]*)"')
DIRECTION_RE = re.compile(r'\bdirection\s*:\s*"([^"]*)"')
GIVES_RE = re.compile(r'\bgives\s*:\s*\[([^\]]*)\]')
DEMAND_TAG_RE = re.compile(r'\btag\s*:\s*"([^"]+)"')
VIA_ENTRY_RE = re.compile(
    r'\{\s*iface\s*:\s*"([^"]+)"\s*,\s*from\s*:\s*"([^"]+)"\s*,\s*'
    r'to\s*:\s*"([^"]+)"\s*\}')
OWNER_RE = re.compile(r'\bowner\s*:\s*"([^"]*)"')
STATE_FIXED_RE = re.compile(r'\bfixed\s*:\s*\{([^}]*)\}')
STATE_OPEN_RE = re.compile(r'\bopen\s*:\s*\[([^\]]*)\]')
REQ_STORE_SHORTCUT_RE = re.compile(r'requireDirectStoreOption\s*:\s*true')
REQ_BLOCKING_RE = re.compile(r'requireBlockingOption\s*:\s*true')
REQ_SHARED_RE = re.compile(r'requireSharedInterface\s*:\s*true')

#: Which way messages move through an interface, and nothing else. A value
#: outside this pair is a typo that silently reverses an arrow.
IFACE_DIRECTIONS = ("in", "out")


def topology_blocks(text):
    """(id, chunk) for every system, interface, requirement and standing wire."""
    marks = [(m.start(), m.group(1)) for m in TOPO_ANY_ID_RE.finditer(text)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_integration_topology(text, where, problems):
    """Systems, the interfaces they publish, and the wires a requirement allows.

    For an activity that teaches a learner to WIRE an estate rather than pick
    one mechanism. What a wire costs is computed from the wires that exist —
    whose demands go unmet, what waits on what, which store is read past its
    owner — so what this checks is that every wire the learner can draw is a
    wire the estate can honestly describe.

    THE SILENT FAILURES THIS EXISTS FOR
      A `via` entry naming an interface nobody publishes offers the learner a
      control labelled with a raw id, and draws a wire from nothing. A demand
      tag no interface gives makes a requirement unsatisfiable: the learner
      tries every option, each is rejected, and the state never completes —
      the worst defect this repository can ship, because it looks like working
      software to everyone except the person stuck in it. A store with no
      owner turns the direct-dependency finding into a crash or a silence.

    THE SEMANTIC RULE, AND WHY IT IS STRUCTURAL
      A wire's ends have to agree with the interface that carries it. An
      inbound interface receives at the system that publishes it; an outbound
      one sends from it. An activity whose data says otherwise draws an arrow
      that contradicts the interface named on the same row, and the direction
      is the one thing this shape of activity exists to teach.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Which interface is correct for any requirement. That is the learner's
      judgement and the activity's teaching. Nor is it checked that every
      interface is offered somewhere: a system may publish more than an
      exercise uses, and an estate that only shows the interfaces it needs is
      less honest than one that does not.
    """
    blocks = topology_blocks(text)
    sys_blocks = [(i, c) for i, c in blocks if i.startswith("sys-")]
    if_blocks = [(i, c) for i, c in blocks if i.startswith("if-")]
    req_blocks = [(i, c) for i, c in blocks if i.startswith("req-")]
    std_blocks = [(i, c) for i, c in blocks if i.startswith("std-")]

    if not sys_blocks or not if_blocks:
        problems.append(
            f"{where}: declares scenario type 'integration-topology' but "
            f"defines no sys- or if- ids — the declaration or the content is "
            f"wrong")
        return None
    if not req_blocks:
        problems.append(
            f"{where}: defines an estate and no req- ids — an activity that "
            f"never asks for a wire teaches no wiring")
        return None

    # --- the systems -------------------------------------------------------
    systems, kind_of, owner_of, cell_of = set(), {}, {}, {}
    for ident, chunk in sys_blocks:
        if ident in systems:
            problems.append(f"{where}: two systems share the id {ident!r}")
        systems.add(ident)
        for field in ("name", "set", "kind", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        kind = re.search(r'\bkind\s*:\s*"([^"]+)"', chunk)
        kind_of[ident] = kind.group(1) if kind else "?"
        owner = OWNER_RE.search(chunk)
        if owner:
            owner_of[ident] = owner.group(1)
        col = re.search(r"\bcol\s*:\s*(\d+)", chunk)
        row = re.search(r"\brow\s*:\s*(\d+)", chunk)
        if not col or not row:
            problems.append(
                f"{where}: {ident} has no cell — a system with no place on "
                f"the grid cannot be drawn, and its wires cannot be routed")
        else:
            cell_of[ident] = (int(col.group(1)), int(row.group(1)))

    for ident in sorted(systems):
        # A store belongs to somebody. The direct-dependency finding is
        # computed from that owner, so a store without one silently stops
        # being the thing the activity is about.
        if kind_of.get(ident) == "store" and ident not in owner_of:
            problems.append(
                f"{where}: {ident} is a data store and names no owner — "
                f"reaching past an owner cannot be computed without one")
        if ident in owner_of and owner_of[ident] not in systems:
            problems.append(
                f"{where}: {ident} is owned by {owner_of[ident]!r}, which is "
                f"not a system")

    # --- the interfaces ----------------------------------------------------
    interfaces, at_of, gives_of = set(), {}, {}
    for ident, chunk in if_blocks:
        if ident in interfaces:
            problems.append(f"{where}: two interfaces share the id {ident!r}")
        interfaces.add(ident)
        for field in ("name", "style", "note"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        at = AT_RE.search(chunk)
        if not at:
            problems.append(
                f"{where}: {ident} does not say which system publishes it")
        else:
            at_of[ident] = at.group(1)
            if at.group(1) not in systems:
                problems.append(
                    f"{where}: {ident} is published at {at.group(1)!r}, which "
                    f"is not a system")
        direction = DIRECTION_RE.search(chunk)
        if not direction:
            problems.append(
                f"{where}: {ident} does not say whether messages arrive "
                f"through it or leave through it")
        elif direction.group(1) not in IFACE_DIRECTIONS:
            problems.append(
                f"{where}: {ident} has direction {direction.group(1)!r}; it "
                f"must be one of {', '.join(IFACE_DIRECTIONS)}")
        found = GIVES_RE.search(chunk)
        gives_of[ident] = set(STRING_IN_LIST_RE.findall(found.group(1))) \
            if found else set()
        if not gives_of[ident]:
            problems.append(
                f"{where}: {ident} gives nothing — no requirement could ever "
                f"be met over it, and the learner is offered a dead choice")

    # --- the standing wires ------------------------------------------------
    for ident, chunk in std_blocks:
        start = CONN_FROM_RE.search(chunk)
        finish = CONN_TO_RE.search(chunk)
        via = re.search(r'\biface\s*:\s*"([^"]+)"', chunk)
        for label, found in (("from", start), ("to", finish)):
            if not found:
                problems.append(f"{where}: {ident} has no {label} end")
            elif found.group(1) not in systems:
                problems.append(
                    f"{where}: {ident} runs {label} {found.group(1)!r}, which "
                    f"is not a system")
        if not via:
            problems.append(
                f"{where}: {ident} names no interface — a wire carried by "
                f"nothing has no direction and no owner")
        elif via.group(1) not in interfaces:
            problems.append(
                f"{where}: {ident} is carried by {via.group(1)!r}, which no "
                f"system publishes")

    # --- the requirements --------------------------------------------------
    requirements, wanted, offered_anywhere = set(), set(), set()
    for ident, chunk in req_blocks:
        if ident in requirements:
            problems.append(f"{where}: two requirements share the id {ident!r}")
        requirements.add(ident)
        for field in ("name", "set", "need"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")

        tags = DEMAND_TAG_RE.findall(chunk)
        wanted.update(tags)
        if not tags:
            problems.append(
                f"{where}: {ident} demands nothing of the wire that carries "
                f"it, so no choice the learner makes can ever be wrong")
        for field in ("why", "ifMissing"):
            if len(re.findall(rf"\b{field}\s*:", chunk)) < len(tags):
                problems.append(
                    f"{where}: {ident} has a demand with no {field} — an "
                    f"unmet demand with no consequence reads as a wire being "
                    f"fine")

        entries = VIA_ENTRY_RE.findall(chunk)
        if not entries:
            problems.append(
                f"{where}: {ident} offers no way of being carried — the "
                f"learner is asked to choose from nothing")
        met_by = set()
        for iface, start_id, end_id in entries:
            offered_anywhere.add(iface)
            if iface not in interfaces:
                problems.append(
                    f"{where}: {ident} can be carried by {iface!r}, which no "
                    f"system publishes — the control would carry a raw id")
                continue
            for label, side in (("from", start_id), ("to", end_id)):
                if side not in systems:
                    problems.append(
                        f"{where}: {ident} over {iface} runs {label} {side!r}, "
                        f"which is not a system")
            if start_id == end_id:
                problems.append(
                    f"{where}: {ident} over {iface} runs from a system to "
                    f"itself")
            # THE RULE THAT MATTERS. See this function's docstring.
            publisher = at_of.get(iface)
            direction = None
            for other, chunk2 in if_blocks:
                if other == iface:
                    found = DIRECTION_RE.search(chunk2)
                    direction = found.group(1) if found else None
            if publisher and direction == "in" and end_id != publisher:
                problems.append(
                    f"{where}: {ident} over {iface} ends at {end_id!r}, and "
                    f"{iface} receives at {publisher!r} — the arrow would "
                    f"contradict the interface named beside it")
            if publisher and direction == "out" and start_id != publisher:
                problems.append(
                    f"{where}: {ident} over {iface} starts at {start_id!r}, "
                    f"and {iface} sends from {publisher!r} — the arrow would "
                    f"contradict the interface named beside it")
            # Routing is only defined for cells that are side by side, one
            # above the other, or one row apart. Anything else would be drawn
            # through a system.
            here, there = cell_of.get(start_id), cell_of.get(end_id)
            if here and there:
                across = abs(here[0] - there[0])
                down = abs(here[1] - there[1])
                if down == 0 and across != 1:
                    problems.append(
                        f"{where}: {ident} over {iface} joins two systems in "
                        f"the same row that are not side by side — the "
                        f"connector would be drawn through whatever sits "
                        f"between them")
                elif down > 1:
                    problems.append(
                        f"{where}: {ident} over {iface} joins two systems "
                        f"more than one row apart, and the router has no case "
                        f"for it")
            met_by |= gives_of.get(iface, set())

        for tag in sorted(set(tags) - met_by):
            problems.append(
                f"{where}: {ident} demands {tag!r} and nothing it offers gives "
                f"it — the requirement can never be met and the state can "
                f"never be completed")

    offered = set()
    for tags in gives_of.values():
        offered |= tags
    for tag in sorted(wanted - offered):
        problems.append(
            f"{where}: {tag!r} is demanded and no interface gives it")
    for tag in sorted(offered - wanted):
        problems.append(
            f"{where}: {tag!r} is given by an interface and demanded by "
            f"nothing — it is a column of the comparison nobody reads")

    # --- what the states name ----------------------------------------------
    for match in STATE_FIXED_RE.finditer(text):
        for ident in re.findall(r'"((?:req|if)-[^"]+)"', match.group(1)):
            if ident not in requirements and ident not in interfaces:
                problems.append(
                    f"{where}: a state fixes {ident!r}, which nothing declares")
    for match in STATE_OPEN_RE.finditer(text):
        for ident in STRING_IN_LIST_RE.findall(match.group(1)):
            if ident not in requirements:
                problems.append(
                    f"{where}: a state opens {ident!r}, and no requirement "
                    f"declares it")

    # --- the opt-ins, which are this activity's teaching held as data ------
    if REQ_STORE_SHORTCUT_RE.search(text):
        shortcut = False
        for ident, chunk in req_blocks:
            for iface, start_id, end_id in VIA_ENTRY_RE.findall(chunk):
                if kind_of.get(end_id) == "store" and \
                        owner_of.get(end_id) != start_id:
                    shortcut = True
        if not shortcut:
            problems.append(
                f"{where}: declares requireDirectStoreOption and no "
                f"requirement can be carried into a store somebody else owns "
                f"— the cost of a direct dependency could only be asserted")

    if REQ_BLOCKING_RE.search(text):
        blocking = {i for i, c in if_blocks
                    if re.search(r'\bstyle\s*:\s*"(?:api|query)"', c)}
        if not any(iface in blocking for iface in offered_anywhere):
            problems.append(
                f"{where}: declares requireBlockingOption and no requirement "
                f"offers a blocking interface — no chain of waiting could "
                f"ever be built")

    if REQ_SHARED_RE.search(text):
        carried = {}
        for ident, chunk in req_blocks:
            for iface, _, _ in VIA_ENTRY_RE.findall(chunk):
                carried.setdefault(iface, set()).add(ident)
        if not any(len(who) > 1 for who in carried.values()):
            problems.append(
                f"{where}: declares requireSharedInterface and no interface "
                f"is offered to two requirements — fan-out could only be "
                f"asserted, never shown")

    return ("integration-topology",
            [(i, kind_of.get(i, "?"),
              sorted({e for _, c in req_blocks
                      for f, s, e in VIA_ENTRY_RE.findall(c) if s == i}))
             for i in sorted(systems)],
            sorted(systems | interfaces | requirements))


# --- data-freshness --------------------------------------------------------

PLACE_ID_RE = re.compile(r'\bid\s*:\s*"(place-[^"]+)"')
CHANGE_ID_RE = re.compile(r'\bid\s*:\s*"(chg-[^"]+)"')
CONSUMER_ID_RE = re.compile(r'\bid\s*:\s*"(con-[^"]+)"')
FRESH_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:place|chg|con)-[^"]+)"')
FROM_PLACE_RE = re.compile(r'\bfrom\s*:\s*"(place-[^"]+)"')
RULE_KIND_RE = re.compile(r'\brule\s*:\s*\{\s*kind\s*:\s*"([^"]+)"')
MAX_AGE_RE = re.compile(r'\bmaxAge\s*:\s*(\d+)')
NEEDS_STABLE_RE = re.compile(r'\bneedsStable\s*:\s*true')
STABLE_RE = re.compile(r'\bstable\s*:\s*true')
CHANGE_AT_RE = re.compile(r'\bat\s*:\s*(\d+)')
STATE_CLOCK_RE = re.compile(r'\bclock\s*:\s*(\d+)')
STATE_RECORDED_RE = re.compile(r'\brecorded\s*:\s*\[([^\]]*)\]')
STATE_OFFER_RE = re.compile(r'\boffer\s*:\s*\[([^\]]*)\]')
STATE_ATTACH_RE = re.compile(r'\battach\s*:\s*\{([^}]*)\}')
WINDOW_RE = re.compile(r'\bwindow\s*:\s*\{\s*from\s*:\s*(\d+)\s*,\s*'
                       r'to\s*:\s*(\d+)\s*,\s*step\s*:\s*(\d+)')
REQ_SNAPSHOT_RE = re.compile(r'requireSnapshotPlace\s*:\s*true')
REQ_POLL_RE = re.compile(r'requirePollPlace\s*:\s*true')
REQ_CHAINED_RE = re.compile(r'requireChainedReplica\s*:\s*true')

#: How a place takes a value. A kind outside this set is a typo, and a typo
#: here is a place whose value can never be worked out at all.
FRESH_RULES = ("source", "event", "poll", "snapshot")


def freshness_blocks(text):
    """(id, chunk) for every place, change and reader, in order."""
    marks = [(m.start(), m.group(1)) for m in FRESH_ANY_ID_RE.finditer(text)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_data_freshness(text, where, problems):
    """Places holding one value, what each reads from, and who reads them.

    For an activity that teaches freshness by evaluating a value through a
    chain. Every number on the page is derived by walking a place's lineage
    back to the source, so what this checks is that the walk terminates, that
    it terminates somewhere that actually sets the value, and that the
    readers it feeds can be satisfied at all.

    THE SILENT FAILURES THIS EXISTS FOR
      A `from` that names nothing walks off the end of the chain: the value
      is undefined and the page renders a blank where a status should be. A
      CYCLE is worse — two places reading each other recurse until the tab
      stops, which no other checker in this file has a reason to look for.
      Two changes carrying the same value make "how far behind is this copy"
      ambiguous, because the copy's value no longer identifies which change
      it came from, and the number quietly becomes wrong rather than absent.
      A reader whose tolerance no place can meet is a state that can never be
      completed, with nothing on screen saying why.

    THE SEMANTIC RULE, AND WHY IT IS STRUCTURAL
      Exactly one place sets the value. A chain with two sources is not a
      lineage, and a chain with none never reaches anything authoritative —
      in both cases the activity would be teaching from a diagram that cannot
      be read the way it says it should be.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Which place any reader should be pointed at. That is the learner's
      judgement and the activity's teaching. Nor is the arithmetic of the
      delays checked: how far behind a copy gets is what the activity
      computes and what its own headless tests derive a second time.
    """
    blocks = freshness_blocks(text)
    place_blocks = [(i, c) for i, c in blocks if i.startswith("place-")]
    change_blocks = [(i, c) for i, c in blocks if i.startswith("chg-")]
    reader_blocks = [(i, c) for i, c in blocks if i.startswith("con-")]

    if not place_blocks:
        problems.append(
            f"{where}: declares scenario type 'data-freshness' but defines no "
            f"place- ids — the declaration or the content is wrong")
        return None
    if not change_blocks:
        problems.append(
            f"{where}: defines places and no chg- ids — a value that never "
            f"changes can never be shown to go out of date")
        return None

    # --- the places --------------------------------------------------------
    places, upstream, rule_of, stable = set(), {}, {}, set()
    for ident, chunk in place_blocks:
        if ident in places:
            problems.append(f"{where}: two places share the id {ident!r}")
        places.add(ident)
        for field in ("name", "kind", "what", "how"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        rule = RULE_KIND_RE.search(chunk)
        if not rule:
            problems.append(
                f"{where}: {ident} declares no rule — nothing could work out "
                f"what it holds at any moment")
        elif rule.group(1) not in FRESH_RULES:
            problems.append(
                f"{where}: {ident} updates by {rule.group(1)!r}; it must be "
                f"one of {', '.join(FRESH_RULES)}")
        else:
            rule_of[ident] = rule.group(1)
        reads = FROM_PLACE_RE.search(chunk)
        if reads:
            upstream[ident] = reads.group(1)
        if STABLE_RE.search(chunk):
            stable.add(ident)

    sources = [i for i in places if rule_of.get(i) == "source"]
    if len(sources) != 1:
        problems.append(
            f"{where}: {len(sources)} places set the value "
            f"({', '.join(sorted(sources)) or 'none'}) — a lineage has one "
            f"authoritative end, and this one could not be read the way the "
            f"activity says it should be")

    for ident in sorted(places):
        if rule_of.get(ident) == "source":
            if ident in upstream:
                problems.append(
                    f"{where}: {ident} sets the value and also reads from "
                    f"{upstream[ident]!r} — one of the two is wrong")
            continue
        if ident not in upstream:
            problems.append(
                f"{where}: {ident} does not say what it reads from, so what "
                f"it holds cannot be worked out")
        elif upstream[ident] not in places:
            problems.append(
                f"{where}: {ident} reads from {upstream[ident]!r}, which is "
                f"not a place — the chain walks off its own end")

    # THE ONE THAT WOULD STOP THE TAB.
    for ident in sorted(places):
        walked, at = set(), ident
        while at in upstream:
            at = upstream[at]
            if at == ident:
                problems.append(
                    f"{where}: the lineage of {ident} is a cycle — working "
                    f"out what it holds would never finish")
                break
            if at in walked:
                break
            walked.add(at)

    # --- the changes -------------------------------------------------------
    values, times, seen_changes = [], [], set()
    for ident, chunk in change_blocks:
        if ident in seen_changes:
            problems.append(f"{where}: two changes share the id {ident!r}")
        seen_changes.add(ident)
        for field in ("value", "why"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        value = re.search(r'\bvalue\s*:\s*"([^"]*)"', chunk)
        if value:
            values.append(value.group(1))
        at = CHANGE_AT_RE.search(chunk)
        if not at:
            problems.append(f"{where}: {ident} does not say when it happened")
        else:
            times.append(int(at.group(1)))

    # A copy's value is what identifies which change it came from, so two
    # changes carrying the same value make "how far behind" ambiguous.
    for value in sorted({v for v in values if values.count(v) > 1}):
        problems.append(
            f"{where}: two changes both set {value!r} — a copy holding it "
            f"could have come from either, and how far behind it is would be "
            f"a guess")
    if times != sorted(times):
        problems.append(
            f"{where}: the changes are not in time order, and the activity "
            f"applies them in the order they are declared")

    window = WINDOW_RE.search(text)
    if window:
        start, finish, step = (int(window.group(1)), int(window.group(2)),
                               int(window.group(3)))
        if finish <= start:
            problems.append(f"{where}: the window ends before it starts")
        for at in times:
            if at % step == 0 and start <= at <= finish:
                problems.append(
                    f"{where}: a change happens at minute {at}, which the "
                    f"clock can stop on exactly — at that instant a copy "
                    f"holding the older value would be reported as no time "
                    f"behind, which is a rounding artefact rather than a fact")
        for match in STATE_CLOCK_RE.finditer(text):
            at = int(match.group(1))
            if not start <= at <= finish:
                problems.append(
                    f"{where}: a state puts the clock at minute {at}, outside "
                    f"the window it can be moved in")

    # --- the readers -------------------------------------------------------
    readers, wants_stable = set(), set()
    for ident, chunk in reader_blocks:
        if ident in readers:
            problems.append(f"{where}: two readers share the id {ident!r}")
        readers.add(ident)
        for field in ("name", "what", "why", "harm"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        if not MAX_AGE_RE.search(chunk):
            problems.append(
                f"{where}: {ident} does not say how old a value it can afford "
                f"— nothing could judge where it should read from")
        if NEEDS_STABLE_RE.search(chunk):
            wants_stable.add(ident)
            if not re.search(r'\bharmMoving\s*:\s*"', chunk):
                problems.append(
                    f"{where}: {ident} needs a value that holds still and "
                    f"says nothing about what happens when it does not")

    if wants_stable and not stable:
        problems.append(
            f"{where}: {', '.join(sorted(wants_stable))} need a value that "
            f"holds still and no place declares that it does — those readers "
            f"could never be placed, and the state would never complete")

    # --- what the states name ----------------------------------------------
    for match in STATE_RECORDED_RE.finditer(text):
        for ident in STRING_IN_LIST_RE.findall(match.group(1)):
            if ident not in seen_changes:
                problems.append(
                    f"{where}: a state records {ident!r}, which no change "
                    f"declares")
    for match in re.finditer(r'\bofferRecord\s*:\s*\[([^\]]*)\]', text):
        for ident in STRING_IN_LIST_RE.findall(match.group(1)):
            if ident not in seen_changes:
                problems.append(
                    f"{where}: a state offers to record {ident!r}, which no "
                    f"change declares")
    for match in STATE_OFFER_RE.finditer(text):
        for ident in STRING_IN_LIST_RE.findall(match.group(1)):
            if ident not in readers:
                problems.append(
                    f"{where}: a state offers {ident!r}, and no reader "
                    f"declares it")
    for match in STATE_ATTACH_RE.finditer(text):
        for ident in re.findall(r'"((?:con|place)-[^"]+)"', match.group(1)):
            if ident not in readers and ident not in places:
                problems.append(
                    f"{where}: a state points {ident!r} somewhere, and "
                    f"nothing declares it")

    # --- the opt-ins, which are this activity's teaching held as data ------
    if REQ_SNAPSHOT_RE.search(text) and "snapshot" not in rule_of.values():
        problems.append(
            f"{where}: declares requireSnapshotPlace and no place is loaded "
            f"once and left alone — freshest could never be shown to be the "
            f"wrong answer")
    if REQ_POLL_RE.search(text) and "poll" not in rule_of.values():
        problems.append(
            f"{where}: declares requirePollPlace and no place refreshes on a "
            f"timer — a lag closing could only be asserted")
    if REQ_CHAINED_RE.search(text):
        chained = [i for i in places
                   if i in upstream and rule_of.get(upstream[i]) != "source"]
        if not chained:
            problems.append(
                f"{where}: declares requireChainedReplica and every copy "
                f"reads the source directly — lineage would be a label rather "
                f"than a chain")

    return ("data-freshness",
            [(i, rule_of.get(i, "?"),
              [upstream[i]] if i in upstream else []) for i in sorted(places)],
            sorted(places | seen_changes | readers))


# --- latency-waterfall -----------------------------------------------------

SEG_ID_RE = re.compile(r'\bid\s*:\s*"(seg-[^"]+)"')
READING_ID_RE = re.compile(r'\bid\s*:\s*"(read-[^"]+)"')
LATENCY_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:seg|read)-[^"]+)"')
CALLS_RE = re.compile(r'\bcalls\s*:\s*\[([^\]]*)\]')
SEG_IN_LIST_RE = re.compile(r'"(seg-[^"]+)"')
TIMEOUT_RE = re.compile(r'\btimeout\s*:\s*(\d+)')
SELF_MAP_RE = re.compile(r'\bself\s*:\s*\{([^}]*)\}')
SELF_ENTRY_RE = re.compile(r'"(seg-[^"]+)"\s*:\s*(\d+)')
SUSPECT_RE = re.compile(r'\bsuspect\s*:\s*"(seg-[^"]+)"')
MISSES_RE = re.compile(r"\bmisses\s*:\s*\{([^}]*)\}")
STATE_READING_RE = re.compile(r'\breading\s*:\s*"([^"]+)"')
STATE_READINGS_RE = re.compile(r'\breadings\s*:\s*\[([^\]]*)\]')
STATE_ADDED_RE = re.compile(r'\badded\s*:\s*\{([^}]*)\}')
SEG_OFFER_RE = re.compile(r'\boffer\s*:\s*\[([^\]]*)\]')
STRING_IN_ANY_LIST_RE = re.compile(r'"([^"]+)"')
REQ_EXTERNAL_RE = re.compile(r'requireExternalSegment\s*:\s*true')
REQ_NESTED_RE = re.compile(r'requireNestedSegment\s*:\s*true')
REQ_TIMEOUT_READING_RE = re.compile(r'requireTimeoutReading\s*:\s*true')


def latency_blocks(text):
    """(id, chunk) for every segment and every reading, in order."""
    marks = [(m.start(), m.group(1)) for m in LATENCY_ANY_ID_RE.finditer(text)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_latency_waterfall(text, where, problems):
    """Segments in a call tree, and the recorded requests drawn through it.

    For an activity that teaches latency diagnosis by walking a call tree
    once and deriving every number on the page from that walk. What this
    checks is that the walk terminates, that it covers every segment, and
    that each drawn request has a time for all of them.

    THE SILENT FAILURES THIS EXISTS FOR
      A `calls` entry naming nothing is a bar the waterfall never draws, and
      a segment nothing calls is a row with no start time — neither throws.
      A CYCLE recurses until the tab stops, which no other checker here has
      a reason to look for. A reading that omits a segment gives that segment
      `undefined` milliseconds, and every figure downstream of it becomes
      NaN on screen rather than absent. A segment with two callers has two
      start times and the drawing silently picks one.

    THE SEMANTIC RULE, AND WHY IT IS STRUCTURAL
      Exactly one segment is the root: nothing calls it, and the customer
      waits for it. Every other segment declares the timeout its caller
      waits, because "slow or broken" is decided against that number and a
      call with no timeout would wait for ever without saying so.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      The arithmetic. What each request adds up to, which segment holds most
      of it and whether a call is abandoned are what the activity computes,
      and its headless tests derive all of it a second time. Nor is any
      suspect judged: which component deserves investigating first is the
      teaching, not the graph.
    """
    blocks = latency_blocks(text)
    seg_blocks = [(i, c) for i, c in blocks if i.startswith("seg-")]
    read_blocks = [(i, c) for i, c in blocks if i.startswith("read-")]

    if not seg_blocks:
        problems.append(
            f"{where}: declares scenario type 'latency-waterfall' but defines "
            f"no seg- ids — the declaration or the content is wrong")
        return None
    if not read_blocks:
        problems.append(
            f"{where}: defines segments and no read- ids — there would be no "
            f"request to draw through them")
        return None

    # --- the segments ------------------------------------------------------
    segments, calls_of, timeout_of, external = [], {}, {}, set()
    for ident, chunk in seg_blocks:
        if ident in segments:
            problems.append(f"{where}: two segments share the id {ident!r}")
        segments.append(ident)
        for field in ("name", "what", "work"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        found = CALLS_RE.search(chunk)
        if not found:
            problems.append(
                f"{where}: {ident} declares no calls — write calls: [] for a "
                f"segment at the end of the path, so the omission is a "
                f"statement rather than an oversight")
            calls_of[ident] = []
        else:
            calls_of[ident] = SEG_IN_LIST_RE.findall(found.group(1))
        timeout = TIMEOUT_RE.search(chunk)
        if timeout:
            timeout_of[ident] = int(timeout.group(1))
        if re.search(r'\brole\s*:\s*"external"', chunk):
            external.add(ident)

    known = set(segments)
    called_by = {}
    for ident in segments:
        for at, child in enumerate(calls_of[ident]):
            if child not in known:
                problems.append(
                    f"{where}: {ident} calls {child}, which no segment "
                    f"defines — that call could never be drawn")
                continue
            if child == ident:
                problems.append(f"{where}: {ident} calls itself")
            if child in called_by:
                problems.append(
                    f"{where}: {child} is called by both {called_by[child]} "
                    f"and {ident} — a waterfall row has one start time")
            else:
                called_by[child] = ident

    # A cycle is the failure that would not terminate, and it is looked for
    # whatever the roots turn out to be: a clean loop leaves NO segment
    # uncalled, so a root count on its own would report the wrong fault.
    looped, open_now, shut = [], set(), set()

    def visit(ident):
        if ident in open_now:
            looped.append(ident)
            return True
        if ident in shut:
            return False
        open_now.add(ident)
        for child in calls_of.get(ident, []):
            if child in known and visit(child):
                return True
        open_now.discard(ident)
        shut.add(ident)
        return False

    for ident in segments:
        if ident not in shut and visit(ident):
            problems.append(
                f"{where}: the call tree loops back to {looped[0]} — walking "
                f"it would not terminate")
            break

    roots = [i for i in segments if i not in called_by]
    if len(roots) != 1:
        problems.append(
            f"{where}: {len(roots)} segments are called by nothing "
            f"({', '.join(sorted(roots)) or 'none'}) — a request has one "
            f"root, which is what the customer waits for")

    # Reachability from the root catches the orphan a root count cannot.
    if len(roots) == 1 and not looped:
        seen, stack = set(), [roots[0]]
        while stack:
            here = stack.pop()
            seen.add(here)
            stack.extend(c for c in calls_of[here] if c in known
                         and c not in seen)
        for ident in sorted(known - seen):
            problems.append(
                f"{where}: {ident} is never reached from {roots[0]} — it "
                f"would be a row with no start time")

    for ident in sorted(known - set(roots)):
        if ident not in timeout_of:
            problems.append(
                f"{where}: {ident} declares no timeout — nothing could say "
                f"whether its caller stops waiting for it")
        elif timeout_of[ident] <= 0:
            problems.append(
                f"{where}: {ident} has a timeout of {timeout_of[ident]} — a "
                f"caller that waits no time at all can never succeed")
    for ident in roots:
        if ident in timeout_of:
            problems.append(
                f"{where}: {ident} is the root and declares a timeout — "
                f"nothing calls it, so nothing could give up waiting")

    # --- the readings ------------------------------------------------------
    readings, suspects = [], {}
    for ident, chunk in read_blocks:
        if ident in readings:
            problems.append(f"{where}: two readings share the id {ident!r}")
        readings.append(ident)
        if not re.search(r'\bname\s*:\s*"', chunk):
            problems.append(f"{where}: {ident} has no name")
        found = SELF_MAP_RE.search(chunk)
        if not found:
            problems.append(
                f"{where}: {ident} declares no self times — every segment "
                f"would be drawn with no duration at all")
            continue
        timings = dict((s, int(v)) for s, v in
                       SELF_ENTRY_RE.findall(found.group(1)))
        for missing in sorted(known - set(timings)):
            problems.append(
                f"{where}: {ident} gives no time for {missing} — that "
                f"segment would be drawn from an undefined number")
        for extra in sorted(set(timings) - known):
            problems.append(
                f"{where}: {ident} gives a time for {extra}, which no "
                f"segment defines")
        suspect = SUSPECT_RE.search(chunk)
        if suspect:
            suspects[ident] = suspect.group(1)
            if suspect.group(1) not in known:
                problems.append(
                    f"{where}: {ident} names {suspect.group(1)} as its first "
                    f"suspect, which no segment defines")
            if not re.search(r'\bwhy\s*:\s*"', chunk):
                problems.append(
                    f"{where}: {ident} names a first suspect and no why — "
                    f"the learner would be told they were right and nothing "
                    f"else")
            misses = MISSES_RE.search(chunk)
            if not misses:
                problems.append(
                    f"{where}: {ident} names a first suspect and declares no "
                    f"misses — every other choice would be answered with "
                    f"silence")
            else:
                # Only inside the misses braces: the reading's own self map
                # names every segment too, and would look like an answer.
                answered = set(re.findall(r'"(seg-[^"]+)"\s*:',
                                          misses.group(1)))
                for quiet in sorted(known - answered - {suspect.group(1)}):
                    problems.append(
                        f"{where}: {ident} does not say why {quiet} is not "
                        f"the first place to look")

    # --- what the states point at -------------------------------------------
    known_readings = set(readings)
    for named in sorted(set(STATE_READING_RE.findall(text))):
        if named.startswith("read-") and named not in known_readings:
            problems.append(
                f"{where}: a state draws {named}, which no reading defines")
    for block in STATE_READINGS_RE.findall(text):
        # Only id-shaped strings: the declaration of the readings themselves
        # is written `readings: [` too, and it is full of prose.
        for named in STRING_IN_ANY_LIST_RE.findall(block):
            if named.startswith("read-") and named not in known_readings:
                problems.append(
                    f"{where}: a state offers {named}, which no reading "
                    f"defines")
    for block in STATE_ADDED_RE.findall(text):
        for named, _ in SELF_ENTRY_RE.findall(block):
            if named not in known:
                problems.append(
                    f"{where}: a state adds delay to {named}, which no "
                    f"segment defines")
    for block in SEG_OFFER_RE.findall(text):
        for named in SEG_IN_LIST_RE.findall(block):
            if named not in known:
                problems.append(
                    f"{where}: a state offers {named} to be slowed, which no "
                    f"segment defines")

    # --- the opt-ins ---------------------------------------------------------
    if REQ_EXTERNAL_RE.search(text) and not external:
        problems.append(
            f"{where}: declares requireExternalSegment and no segment says "
            f"role: \"external\" — \"we cannot make it faster\" could only be "
            f"asserted")
    if REQ_NESTED_RE.search(text):
        nested = [i for i in known if i in called_by and calls_of[i]]
        if not nested:
            problems.append(
                f"{where}: declares requireNestedSegment and no segment both "
                f"is called and calls — a parent's bar containing its "
                f"children could never be shown")
    if REQ_TIMEOUT_READING_RE.search(text):
        crossed = False
        for ident, chunk in read_blocks:
            found = SELF_MAP_RE.search(chunk)
            if not found:
                continue
            for seg, value in SELF_ENTRY_RE.findall(found.group(1)):
                if seg in timeout_of and int(value) > timeout_of[seg]:
                    crossed = True
        if not crossed:
            problems.append(
                f"{where}: declares requireTimeoutReading and no reading has "
                f"a call that misses its timeout — slow and broken could "
                f"never be told apart from the drawing")

    return ("latency-waterfall",
            [(i, "external" if i in external else "own", calls_of[i])
             for i in segments],
            sorted(known | known_readings))


# --- platform-fit ----------------------------------------------------------

PZONE_ID_RE = re.compile(r'\bid\s*:\s*"(zone-[^"]+)"')
PREQ_ID_RE = re.compile(r'\bid\s*:\s*"(req-[^"]+)"')
PLATFORM_ANY_ID_RE = re.compile(r'\bid\s*:\s*"((?:zone|req)-[^"]+)"')
SIDE_RE = re.compile(r'\bside\s*:\s*"([^"]+)"')
ZONE_BLOCK_RE = re.compile(r'"(zone-[^"]+)"\s*:\s*\{([^}]*)\}')
SENTENCE_KEY_RE = re.compile(r"\b([a-z]+)\s*:\s*\"")
CHANGE_REQ_RE = re.compile(r'\brequirement\s*:\s*"(req-[^"]+)"')
CHANGE_FIELD_RE = re.compile(r'\bfield\s*:\s*"([^"]+)"')
STATE_PLACE_RE = re.compile(r"\bplace\s*:\s*\{([^}]*)\}")
REQ_OFFER_RE = re.compile(r"\boffer\s*:\s*\[([^\]]*)\]")
REQ_IN_LIST_RE = re.compile(r'"(req-[^"]+)"')
REQ_SHIPPED_RE = re.compile(r"requireShippedRequirement\s*:\s*true")
REQ_UNSEAMED_RE = re.compile(r"requireUnseamedRequirement\s*:\s*true")
REQ_OUTSIDE_RE = re.compile(r"requireOutsideRequirement\s*:\s*true")

#: The four facts a requirement is judged on. A missing one is not a default;
#: it is a verdict computed from `undefined`.
PLATFORM_FACTS = ("shipped", "seam", "belongs", "clock")

#: The zones this checker knows how to judge. The activity may name them
#: whatever it likes in learner copy; the ids carry the meaning.
PLATFORM_ZONES = ("zone-configure", "zone-extend", "zone-externalise")


def platform_blocks(text):
    """(id, chunk) for every zone and every requirement, in order."""
    marks = [(m.start(), m.group(1)) for m in PLATFORM_ANY_ID_RE.finditer(text)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def platform_verdict(facts, zone):
    """What a placement IS, from the four facts. Mirrors activity.js.

    Duplicated on purpose. The activity derives this to draw the page; this
    derives it to prove that every result it can reach has a sentence
    attached to it and that every requirement has exactly one sound answer.
    """
    if zone == "zone-configure":
        return "sound" if facts["shipped"] else "cannot"
    if zone == "zone-extend":
        if facts["shipped"] or not facts["belongs"]:
            return "misplaced"
        if not facts["seam"]:
            return "unsupported"
        return "defensible" if facts["clock"] else "sound"
    if facts["shipped"]:
        return "misplaced"
    if facts["belongs"] and facts["seam"] and not facts["clock"]:
        return "defensible"
    return "sound"


def check_platform_fit(text, where, problems):
    """Zones in depth order, and requirements judged against them.

    For an activity that teaches where a requirement of a bought platform
    belongs. Every verdict is derived from four declared facts, so what this
    checks is that the facts are all there, that every verdict the derivation
    can reach has a sentence attached to it, and that every requirement has
    exactly one defensible answer.

    THE SILENT FAILURES THIS EXISTS FOR
      A missing fact is not a default. `belongs` left off does not mean no;
      it means the comparison runs against `undefined`, quietly takes the
      false branch, and the activity teaches the opposite of what was meant
      with nothing on screen looking wrong. A verdict the derivation can
      reach with no sentence written for it renders `undefined` where the
      explanation should be. And a requirement with NO sound zone is a state
      the learner cannot complete, with nothing saying why.

    THE SEMANTIC RULE, AND WHY IT IS STRUCTURAL
      Exactly one zone lies outside the platform boundary, and at least one
      inside it. A cutaway with everything on one side is not a cutaway, and
      the boundary — which is the whole subject — would not be drawn at all.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Whether any particular requirement's four facts are true of any real
      product. They are the activity's invented case, and the rename test is
      what keeps them honest.
    """
    blocks = platform_blocks(text)
    zone_blocks = [(i, c) for i, c in blocks if i.startswith("zone-")]
    req_blocks = [(i, c) for i, c in blocks if i.startswith("req-")]

    if not zone_blocks:
        problems.append(
            f"{where}: declares scenario type 'platform-fit' but defines no "
            f"zone- ids — the declaration or the content is wrong")
        return None
    if not req_blocks:
        problems.append(
            f"{where}: defines zones and no req- ids — there would be nothing "
            f"to place in any of them")
        return None

    # --- the zones ---------------------------------------------------------
    zones, side_of = [], {}
    for ident, chunk in zone_blocks:
        if ident in zones:
            problems.append(f"{where}: two zones share the id {ident!r}")
        zones.append(ident)
        for field in ("name", "what", "support", "upgrade"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        side = SIDE_RE.search(chunk)
        if not side:
            problems.append(
                f"{where}: {ident} does not say which side of the boundary it "
                f"is on")
        elif side.group(1) not in ("inside", "outside"):
            problems.append(
                f"{where}: {ident} is on side {side.group(1)!r}; it must be "
                f"'inside' or 'outside'")
        else:
            side_of[ident] = side.group(1)

    outside = [i for i in zones if side_of.get(i) == "outside"]
    inside = [i for i in zones if side_of.get(i) == "inside"]
    if len(outside) != 1 or not inside:
        problems.append(
            f"{where}: {len(outside)} zones are outside the platform and "
            f"{len(inside)} are inside — a cutaway needs one boundary with "
            f"something on each side of it")

    for missing in sorted(set(PLATFORM_ZONES) - set(zones)):
        problems.append(
            f"{where}: no zone declares the id {missing!r}, which the verdict "
            f"rules are written against")

    # --- the requirements --------------------------------------------------
    known = set(zones)
    requirements, facts_of = [], {}
    for ident, chunk in req_blocks:
        if ident in requirements:
            problems.append(f"{where}: two requirements share the id {ident!r}")
        requirements.append(ident)
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        facts, complete = {}, True
        for name in PLATFORM_FACTS:
            found = re.search(rf"\b{name}\s*:\s*(true|false)", chunk)
            if not found:
                problems.append(
                    f"{where}: {ident} does not declare {name} — the verdict "
                    f"would be worked out from a fact nobody stated")
                complete = False
            else:
                facts[name] = found.group(1) == "true"
        if complete:
            facts_of[ident] = facts

    # --- every verdict the rules can reach has a sentence -------------------
    def sentences(section):
        at = text.find(section + ": {")
        if at == -1:
            problems.append(
                f"{where}: no {section} block — every placement would be "
                f"explained by nothing at all")
            return {}
        chunk = text[at:]
        out = {}
        for found in ZONE_BLOCK_RE.finditer(chunk):
            if found.group(1) not in out:
                out[found.group(1)] = set(
                    SENTENCE_KEY_RE.findall(found.group(2)))
        return out

    said = sentences("verdicts")
    ran = sentences("release")

    wanted = {}
    for ident, facts in facts_of.items():
        for zone in zones:
            if zone not in PLATFORM_ZONES:
                continue
            wanted.setdefault(zone, set()).add(platform_verdict(facts, zone))
    # The one fact that changes reaches verdicts nothing else does.
    change = CHANGE_REQ_RE.search(text)
    field = CHANGE_FIELD_RE.search(text)
    if change and field:
        if change.group(1) not in facts_of:
            problems.append(
                f"{where}: the change names {change.group(1)}, which no "
                f"requirement defines")
        elif field.group(1) not in PLATFORM_FACTS:
            problems.append(
                f"{where}: the change rewrites {field.group(1)!r}, which is "
                f"not one of the four facts a verdict is worked out from")
        else:
            after = dict(facts_of[change.group(1)])
            after[field.group(1)] = not after[field.group(1)]
            for zone in zones:
                if zone in PLATFORM_ZONES:
                    wanted.setdefault(zone, set()).add(
                        platform_verdict(after, zone))

    for zone in sorted(wanted):
        for verdict in sorted(wanted[zone]):
            if verdict not in said.get(zone, set()):
                problems.append(
                    f"{where}: a requirement placed in {zone} can be "
                    f"{verdict!r} and no verdict sentence is written for it")
            if verdict not in ran.get(zone, set()):
                problems.append(
                    f"{where}: a requirement placed in {zone} can be "
                    f"{verdict!r} and nothing says what the release does to it")

    # --- every requirement has exactly one defensible answer ----------------
    for ident in sorted(facts_of):
        sound = [z for z in zones if z in PLATFORM_ZONES
                 and platform_verdict(facts_of[ident], z) == "sound"]
        if len(sound) != 1:
            problems.append(
                f"{where}: {ident} has {len(sound)} defensible zones "
                f"({', '.join(sound) or 'none'}) — a step asking for one "
                f"could never be completed, or could be completed two ways "
                f"with nothing telling them apart")

    for zone in sorted(z for z in zones if z in PLATFORM_ZONES):
        if not any(platform_verdict(f, zone) == "sound"
                   for f in facts_of.values()):
            problems.append(
                f"{where}: no requirement is defensible in {zone} — the zone "
                f"would be on the board and never be an answer")

    # --- what the states point at -------------------------------------------
    for chunk in STATE_PLACE_RE.findall(text):
        for named, zone in re.findall(r'"(req-[^"]+)"\s*:\s*"(zone-[^"]+)"',
                                      chunk):
            if named not in requirements:
                problems.append(
                    f"{where}: a state places {named}, which no requirement "
                    f"defines")
            if zone not in known:
                problems.append(
                    f"{where}: a state places something in {zone}, which no "
                    f"zone defines")
    for chunk in REQ_OFFER_RE.findall(text):
        for named in REQ_IN_LIST_RE.findall(chunk):
            if named not in requirements:
                problems.append(
                    f"{where}: a state offers {named}, which no requirement "
                    f"defines")

    # --- the opt-ins ---------------------------------------------------------
    if REQ_SHIPPED_RE.search(text) and not any(
            f["shipped"] for f in facts_of.values()):
        problems.append(
            f"{where}: declares requireShippedRequirement and nothing the "
            f"platform already ships — configuring could only ever be the "
            f"wrong answer")
    if REQ_UNSEAMED_RE.search(text) and not any(
            f["belongs"] and not f["seam"] for f in facts_of.values()):
        problems.append(
            f"{where}: declares requireUnseamedRequirement and every "
            f"requirement of the platform's own subject has a seam — "
            f"unsupported customisation could only be warned about")
    if REQ_OUTSIDE_RE.search(text) and not any(
            not f["belongs"] for f in facts_of.values()):
        problems.append(
            f"{where}: declares requireOutsideRequirement and every "
            f"requirement is the platform's own subject — externalising "
            f"could never be a positive answer")

    return ("platform-fit",
            [(i, side_of.get(i, "?"), []) for i in zones],
            sorted(set(zones) | set(requirements)))


# --- incident-evidence ------------------------------------------------------

SVC_ID_RE = re.compile(r'\bid\s*:\s*"(svc-[^"]+)"')
INC_ID_RE = re.compile(r'\bid\s*:\s*"(inc-[^"]+)"')
MET_ID_RE = re.compile(r'\bid\s*:\s*"(met-[^"]+)"')
TR_ID_RE = re.compile(r'\bid\s*:\s*"(tr-[^"]+)"')
BUCKETS_RE = re.compile(r"\bbuckets\s*:\s*\[([^\]]*)\]")
CHAIN_RE = re.compile(r"\bchain\s*:\s*\[([^\]]*)\]")
FAULT_SERVICE_RE = re.compile(r'\bservice\s*:\s*"(svc-[^"]+)"')
FAULT_FROM_RE = re.compile(r"\bfrom\s*:\s*(\d+)")
FAULT_KIND_RE = re.compile(r'\bkind\s*:\s*"([^"]+)"')
MOVES_RE = re.compile(r"\bmoves\s*:\s*(true|false)")
BUCKET_FIELD_RE = re.compile(r"\bbucket\s*:\s*(\d+)")
CORRELATION_RE = re.compile(r'\bcorrelation\s*:\s*"([^"]+)"')
LINES_RE = re.compile(r"\blines\s*:\s*\[([^\]]*)\]")
VOLUME_RE = re.compile(r"\bvolume\s*:\s*(\d+)")

QUIET_METRIC_RE = re.compile(r"requireQuietMetric\s*:\s*true")
CLEAN_TRACE_RE = re.compile(r"requireCleanTrace\s*:\s*true")
SLOW_INCIDENT_RE = re.compile(r"requireSlowIncident\s*:\s*true")

#: The two things a fault may be. A third would need a rule in the
#: derivation, and silently taking the "not an error" branch is the failure
#: this tuple exists to stop.
FAULT_KINDS = ("error", "slow")

#: What a hop can have done. Every one of these needs a word on screen.
HOP_OUTCOMES = ("ok", "error", "slow", "unreached")


def bracket_region(text, key, opener="[", closer="]"):
    """What is inside the brackets that follow `key`, nesting respected.

    The console nests — an incident holds metrics, which hold nothing, and
    requests, which hold nothing. Splitting the whole file on `id:` puts a
    metric's id where an incident's block should end, and an id written in a
    worked example's copy where a service should be. So each level is cut out
    by its brackets first, and only then split.
    """
    at = text.find(key)
    if at == -1:
        return ""
    start = text.find(opener, at)
    if start == -1:
        return ""
    depth = 0
    for i in range(start, len(text)):
        if text[i] == opener:
            depth += 1
        elif text[i] == closer:
            depth -= 1
            if depth == 0:
                return text[start + 1:i]
    return ""


def incident_blocks(text, pattern):
    """(id, chunk) for every id `pattern` finds, each running to the next."""
    marks = [(m.start(), m.group(1)) for m in pattern.finditer(text)]
    blocks = []
    for at, (start, ident) in enumerate(marks):
        end = marks[at + 1][0] if at + 1 < len(marks) else len(text)
        blocks.append((ident, text[start:end]))
    return blocks


def check_incident_evidence(text, where, problems):
    """One fault per incident, and three panes derived from it.

    For an activity that teaches which of a metric, a trace and a log answers
    which question. Every pane is computed from one declared fault, so what
    this checks is that the fault is complete and reachable, that the three
    panes can each say something, and that the cross-references between them
    hold.

    THE SILENT FAILURES THIS EXISTS FOR
      A fault whose `from` is 0 leaves no minute before the problem, so the
      chart has no step in it, the "what does normal look like" request does
      not exist, and the activity asks the learner to find a change that was
      never drawn. A fault naming a service outside its own incident's chain
      produces a request whose hops are all fine and a log with no event
      line: the console renders, agrees with itself, and teaches nothing. A
      metric measured on an undeclared service reads `undefined.name` in the
      readout. And a correlation ID shared by two requests makes the filtered
      log wrong in a way nothing on screen looks unhappy about.

    THE SEMANTIC RULES, AND WHY THEY ARE STRUCTURAL
      Every incident carries at least one metric that does NOT move, because
      bounding the blast radius is half of what a metric is for and an
      incident where everything moves cannot show it. Every incident carries
      a request sampled before the fault minute and one at or after it,
      because the whole trace pane is a comparison. And at least one service
      declares a log volume, because the noise is the reason a correlation ID
      matters.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Whether the invented figures are plausible for any real system. They
      are the activity's own case, and modelNotes is what keeps them honest.
    """
    services = incident_blocks(bracket_region(text, "services:"), SVC_ID_RE)
    incidents = incident_blocks(bracket_region(text, "incidents:"), INC_ID_RE)

    if not services:
        problems.append(
            f"{where}: declares scenario type 'incident-evidence' but "
            f"defines no svc- ids — the declaration or the content is wrong")
        return None
    if not incidents:
        problems.append(
            f"{where}: defines services and no inc- ids — there would be no "
            f"incident to investigate")
        return None

    found = BUCKETS_RE.search(text)
    if not found:
        problems.append(
            f"{where}: no buckets — every pane is indexed by the minute, so "
            f"there would be nothing to index them by")
        return None
    buckets = re.findall(r'"([^"]*)"', found.group(1))
    if len(buckets) < 4:
        problems.append(
            f"{where}: {len(buckets)} minutes on the chart — too few for a "
            f"before and an after to be readable")
    if len(set(buckets)) != len(buckets):
        problems.append(f"{where}: two minutes on the chart share a label")

    # --- the services ------------------------------------------------------
    known, volumes = set(), []
    for ident, chunk in services:
        if ident in known:
            problems.append(f"{where}: two services share the id {ident!r}")
        known.add(ident)
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        if not re.search(r"\bms\s*:\s*\d", chunk):
            problems.append(
                f"{where}: {ident} declares no ms — a hop's duration would "
                f"be worked out from a figure nobody stated")
        volume = VOLUME_RE.search(chunk)
        if not volume:
            problems.append(
                f"{where}: {ident} declares no volume — the unfiltered log "
                f"would have no count, which is the whole of the noise")
        else:
            volumes.append(int(volume.group(1)))
        lines = LINES_RE.search(chunk)
        routine = re.findall(r'"((?:[^"\\]|\\.)*)"', lines.group(1)) if lines \
            else []
        if len(routine) < 2:
            problems.append(
                f"{where}: {ident} declares {len(routine)} routine log lines "
                f"— two are needed, because a request that completed writes "
                f"one before its work and one after it")

    # --- the incidents -----------------------------------------------------
    incident_ids, metric_ids, trace_ids, correlations = set(), set(), set(), {}
    slow_seen = False
    for ident, chunk in incidents:
        if ident in incident_ids:
            problems.append(f"{where}: two incidents share the id {ident!r}")
        incident_ids.add(ident)
        for field in ("name", "alertTitle", "alertText"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")

        chain_found = CHAIN_RE.search(chunk)
        chain = re.findall(r'"(svc-[^"]+)"', chain_found.group(1)) \
            if chain_found else []
        if len(chain) < 2:
            problems.append(
                f"{where}: {ident} has a chain of {len(chain)} services — a "
                f"request needs at least two hops for 'which hop' to be a "
                f"question")
        for named in chain:
            if named not in known:
                problems.append(
                    f"{where}: {ident} calls {named}, which no service "
                    f"declares")
        if len(set(chain)) != len(chain):
            problems.append(
                f"{where}: {ident} names the same service twice in its "
                f"chain — which hop failed would stop having one answer")

        # --- the one fault everything is derived from ----------------------
        fault = bracket_region(chunk, "fault:", "{", "}")
        service = FAULT_SERVICE_RE.search(fault)
        starts = FAULT_FROM_RE.search(fault)
        kind = FAULT_KIND_RE.search(fault)
        if not service or not starts or not kind:
            problems.append(
                f"{where}: {ident} does not declare a complete fault — a "
                f"service, a from minute and a kind are what all three panes "
                f"are computed from")
            continue
        if service.group(1) not in chain:
            problems.append(
                f"{where}: {ident} faults {service.group(1)}, which is not "
                f"in its own chain — no hop would carry the fault and the "
                f"three panes would agree that nothing is wrong")
        if kind.group(1) not in FAULT_KINDS:
            problems.append(
                f"{where}: {ident} declares fault kind {kind.group(1)!r}; it "
                f"must be one of {', '.join(FAULT_KINDS)}")
        if kind.group(1) == "slow":
            slow_seen = True
        begins = int(starts.group(1))
        if begins < 1:
            problems.append(
                f"{where}: {ident} begins at minute {begins} — with no "
                f"minute before it, the chart has no step and there is no "
                f"normal request to compare with")
        if begins >= len(buckets):
            problems.append(
                f"{where}: {ident} begins at minute {begins}, past the "
                f"{len(buckets)} on the chart — nothing would ever change")
        for field in ("event", "why"):
            if not re.search(rf'\b{field}\s*:\s*"', fault):
                problems.append(
                    f"{where}: {ident} declares no fault {field} — the log "
                    f"would name the minute and say nothing about it")
        if not re.search(r"\bms\s*:\s*\d", fault):
            problems.append(
                f"{where}: {ident} declares no fault ms — the faulty hop's "
                f"duration would be worked out from a figure nobody stated")

        # --- the metrics ---------------------------------------------------
        metrics = incident_blocks(
            bracket_region(chunk, "metrics:"), MET_ID_RE)
        if not metrics:
            problems.append(f"{where}: {ident} declares no metrics")
        moving, quiet = 0, 0
        for metric_id, metric in metrics:
            if metric_id in metric_ids:
                problems.append(
                    f"{where}: two metrics share the id {metric_id!r}")
            metric_ids.add(metric_id)
            for field in ("name", "unit"):
                if not re.search(rf'\b{field}\s*:\s*"', metric):
                    problems.append(f"{where}: {metric_id} has no {field}")
            on = re.search(r'\bservice\s*:\s*"(svc-[^"]+)"', metric)
            if not on:
                problems.append(
                    f"{where}: {metric_id} does not say which service it is "
                    f"measured on")
            elif on.group(1) not in known:
                problems.append(
                    f"{where}: {metric_id} is measured on {on.group(1)}, "
                    f"which no service declares")
            for field in ("base", "faulted"):
                if not re.search(rf"\b{field}\s*:\s*\d", metric):
                    problems.append(
                        f"{where}: {metric_id} declares no {field} — the "
                        f"series would be drawn from a value nobody stated")
            moves = MOVES_RE.search(metric)
            if not moves:
                problems.append(
                    f"{where}: {metric_id} does not declare whether it "
                    f"moves — a flat metric and a moving one would be told "
                    f"apart by nothing")
            elif moves.group(1) == "true":
                moving += 1
            else:
                quiet += 1
        if metrics and not moving:
            problems.append(
                f"{where}: no metric on {ident} moves — the minute the "
                f"problem began could not be found on the chart at all")
        if QUIET_METRIC_RE.search(text) and metrics and not quiet:
            problems.append(
                f"{where}: declares requireQuietMetric and every metric on "
                f"{ident} moves — how far the failure reaches could not be "
                f"read off the console")

        # --- the requests --------------------------------------------------
        traces = incident_blocks(
            bracket_region(chunk, "traces:"), TR_ID_RE)
        if not traces:
            problems.append(f"{where}: {ident} declares no requests")
        before, after = 0, 0
        for trace_id, trace in traces:
            if trace_id in trace_ids:
                problems.append(
                    f"{where}: two requests share the id {trace_id!r}")
            trace_ids.add(trace_id)
            minute = BUCKET_FIELD_RE.search(trace)
            if not minute:
                problems.append(
                    f"{where}: {trace_id} is not in any minute, so no window "
                    f"would ever contain it")
            elif int(minute.group(1)) >= len(buckets):
                problems.append(
                    f"{where}: {trace_id} is in minute {minute.group(1)}, "
                    f"past the {len(buckets)} on the chart")
            elif int(minute.group(1)) < begins:
                before += 1
            else:
                after += 1
            carried = CORRELATION_RE.search(trace)
            if not carried:
                problems.append(
                    f"{where}: {trace_id} carries no correlation id, so its "
                    f"log could never be filtered to it")
            elif carried.group(1) in correlations:
                problems.append(
                    f"{where}: {trace_id} and {correlations[carried.group(1)]}"
                    f" share the correlation id {carried.group(1)!r} — the "
                    f"filtered log would be two requests presented as one")
            else:
                correlations[carried.group(1)] = trace_id
        if traces and not after:
            problems.append(
                f"{where}: no request on {ident} was sampled at or after the "
                f"fault minute — the trace pane would never show the fault")
        if CLEAN_TRACE_RE.search(text) and traces and not before:
            problems.append(
                f"{where}: declares requireCleanTrace and no request on "
                f"{ident} was sampled before the fault minute — there would "
                f"be nothing to compare the failing one with")

    # --- the words every derived outcome needs -------------------------------
    at = text.find("outcomes: {")
    said = set(SENTENCE_KEY_RE.findall(text[at:text.find("}", at)])) \
        if at != -1 else set()
    at = text.find("outcomeWhy: {")
    meant = set(SENTENCE_KEY_RE.findall(text[at:text.find("}", at)])) \
        if at != -1 else set()
    for outcome in HOP_OUTCOMES:
        if outcome not in said:
            problems.append(
                f"{where}: a hop can be {outcome!r} and no word is written "
                f"for it — the hop would be labelled with nothing")
        if outcome not in meant:
            problems.append(
                f"{where}: a hop can be {outcome!r} and nothing says what "
                f"that means — the readout would explain it with nothing")

    if SLOW_INCIDENT_RE.search(text) and not slow_seen:
        problems.append(
            f"{where}: declares requireSlowIncident and every fault is an "
            f"error — slow-not-broken could only ever be described")

    if not volumes or max(volumes) < 1000:
        problems.append(
            f"{where}: no service writes enough lines in a minute for the "
            f"unfiltered log to be unusable — the reason to narrow it would "
            f"have to be asserted instead of shown")

    return ("incident-evidence",
            [(i, "incident", []) for i in sorted(incident_ids)],
            sorted(known | incident_ids | metric_ids | trace_ids))


# --- evidence-view ----------------------------------------------------------

BIN_ID_RE = re.compile(r'\bid\s*:\s*"(bin-[^"]+)"')
EST_ID_RE = re.compile(r'\bid\s*:\s*"(est-[^"]+)"')
VNODE_ID_RE = re.compile(r'\bid\s*:\s*"(node-[^"]+)"')
VEDGE_ID_RE = re.compile(r'\bid\s*:\s*"(edge-[^"]+)"')
CARD_ID_RE = re.compile(r'\bid\s*:\s*"(card-[^"]+)"')

ORIGIN_RE = re.compile(r'\borigin\s*:\s*"([^"]+)"')
SUPPORTS_RE = re.compile(r'\bsupports\s*:\s*(?:"(edge-[^"]+)"|null)')
SUPPORTS_NULL_RE = re.compile(r"\bsupports\s*:\s*null")
EDGE_FROM_RE = re.compile(r'\bfrom\s*:\s*"(node-[^"]+)"')
EDGE_TO_RE = re.compile(r'\bto\s*:\s*"(node-[^"]+)"')
COL_RE = re.compile(r"\bcol\s*:\s*(\d+)")
ROW_RE = re.compile(r"\brow\s*:\s*(\d+)")

CONSTRAINT_CARD_RE = re.compile(r"requireConstraintCard\s*:\s*true")
OPEN_CARD_RE = re.compile(r"requireOpenCard\s*:\s*true")
SECOND_ESTATE_RE = re.compile(r"requireSecondEstate\s*:\s*true")

#: Where a claim came from, and what each one makes it. A fifth origin would
#: need a rule in the derivation; an origin outside this map is drawn as
#: `undefined` and quietly takes no branch at all.
VIEW_ORIGINS = {
    "checked": "fact",
    "remembered": "assumption",
    "chosen": "decision",
    "unknown": "open",
}


def check_evidence_view(text, where, problems):
    """Evidence sorted by its source, and a view drawn from what was sorted.

    For an activity that teaches that an architecture view is a set of claims.
    Nothing declares what a claim IS — each card declares where it came from
    and the classification follows — so what this checks is that the chain
    from a card to a connection to two systems resolves at every link, and
    that each notation the derivation can reach has a word and a reason.

    THE SILENT FAILURES THIS EXISTS FOR
      Two cards supporting the same connection is the sharp one: the view
      draws whichever the derivation reached last, the other card is filed
      and invisible, and nothing on screen looks wrong. A card supporting a
      connection nothing declares throws inside the drawing, and a connection
      whose endpoints are not declared systems draws a line from nowhere. An
      origin outside the four is not a default; it classifies as `undefined`,
      so the card can never be filed anywhere that satisfies its own step.

    THE SEMANTIC RULES, AND WHY THEY ARE STRUCTURAL
      A bin exists for each of the four origins, or a card exists that cannot
      be filed correctly at all. Two systems on the same estate never share a
      cell, because a connector routed through a gutter assumes the cells
      either side of it are somebody's and only one body's. And every estate
      declares at least one checked card, because a view with no fact on it
      is not a view of anything.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Whether the invented sources are convincing. They are the activity's
      own case; the rename test and the teaching notes are what keep them
      honest.
    """
    board = bracket_region(text, "bins:")
    bins = incident_blocks(board, BIN_ID_RE)
    estates = incident_blocks(bracket_region(text, "estates:"), EST_ID_RE)

    if not bins:
        problems.append(
            f"{where}: declares scenario type 'evidence-view' but defines no "
            f"bin- ids — the declaration or the content is wrong")
        return None
    if not estates:
        problems.append(
            f"{where}: defines bins and no est- ids — there would be nothing "
            f"to sort")
        return None

    # --- the bins ----------------------------------------------------------
    bin_ids, bin_origins = set(), set()
    for ident, chunk in bins:
        if ident in bin_ids:
            problems.append(f"{where}: two bins share the id {ident!r}")
        bin_ids.add(ident)
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        origin = ORIGIN_RE.search(chunk)
        if not origin:
            problems.append(
                f"{where}: {ident} does not say which origin it is for — a "
                f"card filed in it would be classified as nothing")
        elif origin.group(1) not in VIEW_ORIGINS:
            problems.append(
                f"{where}: {ident} is for origin {origin.group(1)!r}; it must "
                f"be one of {', '.join(sorted(VIEW_ORIGINS))}")
        else:
            bin_origins.add(origin.group(1))

    # --- the estates -------------------------------------------------------
    estate_ids, all_names = set(), set(bin_ids)
    for ident, chunk in estates:
        if ident in estate_ids:
            problems.append(f"{where}: two estates share the id {ident!r}")
        estate_ids.add(ident)
        for field in ("name", "question"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")

        nodes = incident_blocks(bracket_region(chunk, "nodes:"), VNODE_ID_RE)
        edges = incident_blocks(bracket_region(chunk, "edges:"), VEDGE_ID_RE)
        cards = incident_blocks(bracket_region(chunk, "cards:"), CARD_ID_RE)

        if len(nodes) < 2:
            problems.append(
                f"{where}: {ident} declares {len(nodes)} systems — a view "
                f"needs at least two for a connection to join")
        if not edges:
            problems.append(f"{where}: {ident} declares no connections")
        if not cards:
            problems.append(f"{where}: {ident} declares no evidence")

        # Two systems in one cell would put a connector through a node.
        cells, node_ids = {}, set()
        for node_id, node in nodes:
            if node_id in node_ids:
                problems.append(f"{where}: two systems share the id {node_id!r}")
            node_ids.add(node_id)
            for field in ("name", "what"):
                if not re.search(rf'\b{field}\s*:\s*"', node):
                    problems.append(f"{where}: {node_id} has no {field}")
            col, row = COL_RE.search(node), ROW_RE.search(node)
            if not col or not row:
                problems.append(
                    f"{where}: {node_id} does not say where it sits — the "
                    f"drawing would place it at an undefined coordinate")
                continue
            cell = (col.group(1), row.group(1))
            if cell in cells:
                problems.append(
                    f"{where}: {node_id} and {cells[cell]} are both at column "
                    f"{cell[0]} row {cell[1]} — they would be drawn on top of "
                    f"one another and a connector would cross a system")
            cells[cell] = node_id
        all_names |= node_ids

        edge_ids = set()
        for edge_id, edge in edges:
            if edge_id in edge_ids:
                problems.append(
                    f"{where}: two connections share the id {edge_id!r}")
            edge_ids.add(edge_id)
            ends = [EDGE_FROM_RE.search(edge), EDGE_TO_RE.search(edge)]
            if not all(ends):
                problems.append(
                    f"{where}: {edge_id} does not declare both ends")
                continue
            first, second = ends[0].group(1), ends[1].group(1)
            for end in (first, second):
                if end not in node_ids:
                    problems.append(
                        f"{where}: {edge_id} joins {end}, which {ident} does "
                        f"not declare — the drawing would run a line from "
                        f"nowhere")
            if first == second:
                problems.append(
                    f"{where}: {edge_id} joins {first} to itself")
        all_names |= edge_ids

        card_ids, claimed, origins = set(), {}, set()
        for card_id, card in cards:
            if card_id in card_ids:
                problems.append(f"{where}: two notes share the id {card_id!r}")
            card_ids.add(card_id)
            for field in ("claim", "source"):
                if not re.search(rf'\b{field}\s*:\s*"', card):
                    problems.append(f"{where}: {card_id} has no {field}")
            origin = ORIGIN_RE.search(card)
            if not origin:
                problems.append(
                    f"{where}: {card_id} does not say where the claim came "
                    f"from — what it is would be worked out from nothing")
            elif origin.group(1) not in VIEW_ORIGINS:
                problems.append(
                    f"{where}: {card_id} came from {origin.group(1)!r}; it "
                    f"must be one of {', '.join(sorted(VIEW_ORIGINS))}")
            else:
                origins.add(origin.group(1))
            supports = SUPPORTS_RE.search(card)
            if not supports:
                problems.append(
                    f"{where}: {card_id} does not say what it puts on the "
                    f"view — declare an edge id, or null for a constraint")
                continue
            if supports.group(1) is None:
                continue
            target = supports.group(1)
            if target not in edge_ids:
                problems.append(
                    f"{where}: {card_id} supports {target}, which {ident} "
                    f"does not declare")
            elif target in claimed:
                problems.append(
                    f"{where}: {card_id} and {claimed[target]} both support "
                    f"{target} — one of them would be filed and never appear")
            else:
                claimed[target] = card_id
            if not re.search(r'\bdetail\s*:\s*"', card):
                problems.append(
                    f"{where}: {card_id} puts a connection on the view and "
                    f"declares no detail — the claim would read as blank")
        all_names |= card_ids

        if "checked" not in origins:
            problems.append(
                f"{where}: {ident} has no checked note — a view with nothing "
                f"anybody looked at is not a view of anything")
        for unused in sorted(edge_ids - set(claimed)):
            problems.append(
                f"{where}: nothing supports {unused}, so it could never be "
                f"drawn — remove it or write the note that puts it there")

    # --- a bin for every origin any card can have ---------------------------
    for origin in sorted(VIEW_ORIGINS):
        if origin in bin_origins:
            continue
        if re.search(rf'\borigin\s*:\s*"{origin}"', bracket_region(
                text, "estates:")):
            problems.append(
                f"{where}: a note came from {origin!r} and no bin is for it — "
                f"that note could never be filed where its source puts it")

    # --- every notation the derivation can reach has words ------------------
    at = text.find("statuses: {")
    said = set(SENTENCE_KEY_RE.findall(text[at:text.find("}", at)])) \
        if at != -1 else set()
    at = text.find("statusWhy: {")
    meant = set(SENTENCE_KEY_RE.findall(text[at:text.find("}", at)])) \
        if at != -1 else set()
    for kind in sorted(set(VIEW_ORIGINS.values())):
        if kind not in said:
            problems.append(
                f"{where}: a connection can be drawn as {kind!r} and no word "
                f"is written for it")
        if kind not in meant:
            problems.append(
                f"{where}: a connection can be drawn as {kind!r} and nothing "
                f"says why it is drawn that way")

    # --- every mismatch the learner can produce has a sentence --------------
    for origin, right in sorted(VIEW_ORIGINS.items()):
        opens = re.search(rf"\n\s*{origin}\s*:\s*\{{", text)
        at = opens.start() if opens else -1
        if at == -1:
            problems.append(
                f"{where}: nothing explains a note from {origin!r} filed in "
                f"the wrong bin")
            continue
        wrote = set(SENTENCE_KEY_RE.findall(text[at:text.find("}", at)]))
        for wrong in sorted(set(VIEW_ORIGINS.values()) - {right}):
            if wrong not in wrote:
                problems.append(
                    f"{where}: a note from {origin!r} can be filed as "
                    f"{wrong!r} and nothing says why that does not hold")

    # --- the opt-ins ---------------------------------------------------------
    body = bracket_region(text, "estates:")
    if CONSTRAINT_CARD_RE.search(text) and not SUPPORTS_NULL_RE.search(body):
        problems.append(
            f"{where}: declares requireConstraintCard and every note puts "
            f"something on a view — a checked fact that belongs in the note "
            f"could only be described")
    if OPEN_CARD_RE.search(text) and not re.search(
            r'\borigin\s*:\s*"unknown"', body):
        problems.append(
            f"{where}: declares requireOpenCard and nothing came from a "
            f"question nobody could answer — uncertainty could only be "
            f"described")
    if SECOND_ESTATE_RE.search(text) and len(estate_ids) < 2:
        problems.append(
            f"{where}: declares requireSecondEstate and there is one estate — "
            f"the challenge would repeat the estate that was worked")

    return ("evidence-view",
            [(i, "estate", []) for i in sorted(estate_ids)],
            sorted(all_names | estate_ids))


# --- api-contract -----------------------------------------------------------

FLD_ID_RE = re.compile(r'\bid\s*:\s*"(fld-[^"]+)"')
OPI_ID_RE = re.compile(r'\bid\s*:\s*"(op-[^"]+)"')
CON_ID_RE = re.compile(r'\bid\s*:\s*"(con-[^"]+)"')
CHG_ID_RE = re.compile(r'\bid\s*:\s*"(chg-[^"]+)"')
SIT_ID_RE = re.compile(r'\bid\s*:\s*"(sit-[^"]+)"')

IN_RE = re.compile(r'\bin\s*:\s*"([^"]+)"')
REQUIRED_RE = re.compile(r"\brequired\s*:\s*(true|false)")
KIND_RE = re.compile(r'\bkind\s*:\s*"([^"]+)"')
TARGET_RE = re.compile(r'\btarget\s*:\s*"(fld-[^"]+)"')
CAUSE_RE = re.compile(r'\bcause\s*:\s*"([^"]+)"')
USES_RE = re.compile(r'\buses\s*:\s*"(op-[^"]+)"')
FLD_IN_LIST_RE = re.compile(r'"(fld-[^"]+)"')

SAFE_CHANGE_RE = re.compile(r"requireSafeChange\s*:\s*true")
REQUEST_BREAK_RE = re.compile(r"requireRequestBreak\s*:\s*true")
LONE_READER_RE = re.compile(r"requireLoneReader\s*:\s*true")

#: Where a field sits in the exchange. A fourth would need a rule in the
#: drawing and in the derivation of what a missing field costs.
FIELD_SIDES = ("path", "request", "response")

#: Who can fix a situation, and therefore what class it answers with.
CAUSE_CLASS = {"nobody": "2xx", "caller": "4xx", "owner": "5xx"}

#: Every kind of change the survival rules know. One outside this set takes
#: the response-reading branch by accident and is quietly wrong.
CHANGE_KINDS = ("addOptionalResponse", "addOptionalRequest",
                "makeRequiredRequest", "renameRequest", "renameResponse",
                "removeResponse", "makeOptionalResponse")

#: The kinds that break on the request side, and the ones that break on the
#: response side. Mirrors activity.js on purpose.
REQUEST_KINDS = ("makeRequiredRequest", "renameRequest")
ADDITIVE_KINDS = ("addOptionalResponse", "addOptionalRequest")


def contract_survives(consumer, kind, target):
    """Whether one consumer still works. Duplicated from activity.js.

    A change to a field the consumer's own operation does not carry cannot
    reach it, whatever kind of change it is.
    """
    if target not in consumer["carries"]:
        return True
    if kind in ADDITIVE_KINDS:
        return True
    if kind == "makeRequiredRequest":
        return target in consumer["sends"]
    if kind == "renameRequest":
        return target not in consumer["sends"]
    return target not in consumer["reads"]


def check_api_contract(text, where, problems):
    """A contract, the systems that call it, and the changes proposed to it.

    For an activity that teaches contract reading and compatibility. Whether
    a change breaks anything is derived from what each consumer sends and
    reads, so what this checks is that every reference in that chain
    resolves, and that the board can actually show both answers.

    THE SILENT FAILURES THIS EXISTS FOR
      A consumer reading a field its own operation does not return is the
      sharp one: every change to that field looks breaking, the readout
      names a field the response never carried, and nothing on screen is
      obviously wrong. A change kind outside the seven takes the
      response-reading branch by accident and reports the wrong consumers. A
      required field with no sample has nothing to draw in the exchange. And
      an operation with no required request field makes the 400 unreachable,
      so the step that asks for it can never be completed.

    THE SEMANTIC RULES, AND WHY THEY ARE STRUCTURAL
      At least one change breaks nobody and at least one breaks somebody, or
      the activity has one answer and the learner learns a rule rather than a
      method. Every situation's cause is one the class table knows. And every
      consumer calls an operation the contract declares.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Whether the invented API is a good API. It is the activity's own case,
      and the rename test is what keeps it honest.
    """
    api = bracket_region(text, "fields:")
    fields = incident_blocks(api, FLD_ID_RE)
    operations = incident_blocks(bracket_region(text, "operations:"),
                                 OPI_ID_RE)
    consumer_blocks = incident_blocks(bracket_region(text, "consumers:"),
                                      CON_ID_RE)
    changes = incident_blocks(bracket_region(text, "changes:"), CHG_ID_RE)
    situations = incident_blocks(bracket_region(text, "situations:"),
                                 SIT_ID_RE)

    if not fields:
        problems.append(
            f"{where}: declares scenario type 'api-contract' but defines no "
            f"fld- ids — the declaration or the content is wrong")
        return None
    if not operations:
        problems.append(
            f"{where}: defines fields and no op- ids — there would be no "
            f"endpoint to read them off")
        return None

    # --- the fields --------------------------------------------------------
    known, side_of, needed = set(), {}, {}
    for ident, chunk in fields:
        if ident in known:
            problems.append(f"{where}: two fields share the id {ident!r}")
        known.add(ident)
        for field in ("name", "type", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        where_in = IN_RE.search(chunk)
        if not where_in:
            problems.append(
                f"{where}: {ident} does not say which side of the exchange "
                f"it is on")
        elif where_in.group(1) not in FIELD_SIDES:
            problems.append(
                f"{where}: {ident} is {where_in.group(1)!r}; it must be one "
                f"of {', '.join(FIELD_SIDES)}")
        else:
            side_of[ident] = where_in.group(1)
        must = REQUIRED_RE.search(chunk)
        if not must:
            problems.append(
                f"{where}: {ident} does not declare whether it is required — "
                f"whether leaving it out is a refusal would be decided by "
                f"nothing")
        else:
            needed[ident] = must.group(1) == "true"

    samples = bracket_region(text, "samples:", "{", "}")
    for ident in sorted(known):
        if f'"{ident}"' not in samples:
            problems.append(
                f"{where}: {ident} has no value in the example exchange, so "
                f"the wire would draw it as nothing")

    # --- the operations ----------------------------------------------------
    op_ids, op_fields = set(), {}
    for ident, chunk in operations:
        if ident in op_ids:
            problems.append(f"{where}: two operations share the id {ident!r}")
        op_ids.add(ident)
        for field in ("method", "path", "summary", "success"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        sides = {}
        for side in ("request", "response"):
            listed = FLD_IN_LIST_RE.findall(
                bracket_region(chunk, side + ":"))
            sides[side] = listed
            if not listed:
                problems.append(f"{where}: {ident} declares no {side} fields")
            for named in listed:
                if named not in known:
                    problems.append(
                        f"{where}: {ident} names {named} in its {side}, "
                        f"which no field declares")
                elif side == "response" and side_of.get(named) != "response":
                    problems.append(
                        f"{where}: {ident} returns {named}, which is "
                        f"declared as a {side_of.get(named)} field")
                elif side == "request" and side_of.get(named) == "response":
                    problems.append(
                        f"{where}: {ident} sends {named}, which is declared "
                        f"as a response field")
        op_fields[ident] = sides
        if not any(needed.get(f) for f in sides["request"]):
            problems.append(
                f"{where}: {ident} has no required request field, so the "
                f"rejected answer could never be reached from it")

    # --- the consumers -----------------------------------------------------
    consumers = []
    for ident, chunk in consumer_blocks:
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        uses = USES_RE.search(chunk)
        if not uses:
            problems.append(
                f"{where}: {ident} does not say which operation it calls")
            continue
        if uses.group(1) not in op_ids:
            problems.append(
                f"{where}: {ident} calls {uses.group(1)}, which no operation "
                f"declares")
            continue
        sends = FLD_IN_LIST_RE.findall(bracket_region(chunk, "sends:"))
        reads = FLD_IN_LIST_RE.findall(bracket_region(chunk, "reads:"))
        if not reads:
            problems.append(
                f"{where}: {ident} reads nothing, so no change to the "
                f"response could ever affect it")
        for named in sends + reads:
            if named not in known:
                problems.append(
                    f"{where}: {ident} names {named}, which no field declares")
        for named in reads:
            if named not in op_fields[uses.group(1)]["response"]:
                problems.append(
                    f"{where}: {ident} reads {named}, which "
                    f"{uses.group(1)} does not return — every change to it "
                    f"would look breaking for a field this consumer never saw")
        for named in sends:
            if named not in op_fields[uses.group(1)]["request"]:
                problems.append(
                    f"{where}: {ident} sends {named}, which "
                    f"{uses.group(1)} does not accept")
        carries = (op_fields[uses.group(1)]["request"] +
                   op_fields[uses.group(1)]["response"])
        consumers.append({"id": ident, "sends": sends, "reads": reads,
                          "carries": carries})

    # --- the changes -------------------------------------------------------
    safe, breaking, request_break = 0, 0, 0
    for ident, chunk in changes:
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        kind = KIND_RE.search(chunk)
        target = TARGET_RE.search(chunk)
        if not kind or not target:
            problems.append(
                f"{where}: {ident} does not declare both a kind and a target "
                f"— who it breaks would be worked out from nothing")
            continue
        if kind.group(1) not in CHANGE_KINDS:
            problems.append(
                f"{where}: {ident} is of kind {kind.group(1)!r}; it must be "
                f"one of {', '.join(CHANGE_KINDS)}")
            continue
        if target.group(1) not in known:
            problems.append(
                f"{where}: {ident} targets {target.group(1)}, which no field "
                f"declares")
            continue
        hurt = [c for c in consumers
                if not contract_survives(c, kind.group(1), target.group(1))]
        if hurt:
            breaking += 1
            if kind.group(1) in REQUEST_KINDS:
                request_break += 1
        else:
            safe += 1

    if SAFE_CHANGE_RE.search(text) and not safe:
        problems.append(
            f"{where}: declares requireSafeChange and every change breaks "
            f"somebody — compatible could never be an answer")
    if not breaking:
        problems.append(
            f"{where}: no change breaks any consumer, so breaking could only "
            f"ever be described")
    if REQUEST_BREAK_RE.search(text) and not request_break:
        problems.append(
            f"{where}: declares requireRequestBreak and every breaking change "
            f"is on the response side — breaking would be learnt as something "
            f"about responses")
    if LONE_READER_RE.search(text):
        counted = {}
        for consumer in consumers:
            for named in consumer["reads"]:
                counted[named] = counted.get(named, 0) + 1
        if not any(n == 1 for n in counted.values()):
            problems.append(
                f"{where}: declares requireLoneReader and every response "
                f"field is read by more than one consumer — who breaks could "
                f"not be shown to be a fact about consumers")

    # --- the situations ----------------------------------------------------
    for ident, chunk in situations:
        for field in ("text", "code", "why"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        cause = CAUSE_RE.search(chunk)
        if not cause:
            problems.append(
                f"{where}: {ident} does not say who can fix it, so its class "
                f"would be worked out from nothing")
        elif cause.group(1) not in CAUSE_CLASS:
            problems.append(
                f"{where}: {ident} is caused by {cause.group(1)!r}; it must "
                f"be one of {', '.join(sorted(CAUSE_CLASS))}")
        else:
            code = re.search(r'\bcode\s*:\s*"(\d)', chunk)
            wanted = CAUSE_CLASS[cause.group(1)][0]
            if code and code.group(1) != wanted:
                problems.append(
                    f"{where}: {ident} answers {code.group(1)}xx and its "
                    f"cause puts it in {CAUSE_CLASS[cause.group(1)]} — the "
                    f"class the learner is asked for would not match the code "
                    f"they are shown")

    # --- every kind used has a sentence ------------------------------------
    at = text.find("breakWhy: {")
    said = text[at:text.find("\n  },", at)] if at != -1 else ""
    for ident, chunk in changes:
        kind = KIND_RE.search(chunk)
        if kind and kind.group(1) in CHANGE_KINDS and \
                f"{kind.group(1)}:" not in said:
            problems.append(
                f"{where}: {ident} is a {kind.group(1)} and nothing says what "
                f"that does to a consumer")

    return ("api-contract",
            [(i, "operation", []) for i in sorted(op_ids)],
            sorted(known | op_ids | {c["id"] for c in consumers}))


# --- claim-decision ----------------------------------------------------------

CLM_ID_RE = re.compile(r'\bid\s*:\s*"(clm-[^"]+)"')
GATE_ID_RE = re.compile(r'\bid\s*:\s*"(gate-[^"]+)"')
SC_ID_RE = re.compile(r'\bid\s*:\s*"(sc-[^"]+)"')
ROLE_ID_RE = re.compile(r'\bid\s*:\s*"(role-[^"]+)"')
PERM_ID_RE = re.compile(r'\bid\s*:\s*"(perm-[^"]+)"')
TOK_ID_RE = re.compile(r'\bid\s*:\s*"(tok-[^"]+)"')
DG_ID_RE = re.compile(r'\bid\s*:\s*"(dg-[^"]+)"')

READS_RE = re.compile(r'\breads\s*:\s*"(clm-[^"]+)"')
NEEDS_RE = re.compile(r'\bneeds\s*:\s*"(sc-[^"]+)"')
PERM_ROLE_RE = re.compile(r'\brole\s*:\s*(null|"(role-[^"]*)")')
NAME_VALUE_RE = re.compile(r'\bname\s*:\s*"([^"]*)"')
SC_IN_LIST_RE = re.compile(r'"(sc-[^"]+)"')
ROLE_IN_LIST_RE = re.compile(r'"(role-[^"]+)"')
TOKEN_ROLES_RE = re.compile(r"\broles\s*:\s*(null|\[([^\]]*)\])")
DG_TOKEN_RE = re.compile(r'\btoken\s*:\s*"(tok-[^"]+)"')
DG_PERM_RE = re.compile(r'\bpermission\s*:\s*"(perm-[^"]+)"')

VALID_BUT_DENIED_RE = re.compile(r"requireValidButDenied\s*:\s*true")
ROLE_GATE_RE = re.compile(r"requireRoleGate\s*:\s*true")
WIDE_SCOPE_RE = re.compile(r"requireWideScope\s*:\s*true")

#: Which claim a gate may read, and what the test on it is. A gate reading
#: anything else has no test, so it would silently always pass.
GATE_CLAIMS = ("clm-iss", "clm-exp", "clm-aud")

#: What the token's own field is called for each of those claims, and what
#: value satisfies the gate. Mirrors activity.js on purpose.
GATE_FIELD = {"clm-iss": "iss", "clm-exp": "exp", "clm-aud": "aud"}


def scope_covers(granted, required):
    """Whether one granted scope name covers one required one.

    Duplicated from activity.js. Equal names, or a granted name ending in
    `.*` whose prefix the required one begins with.
    """
    if granted == required:
        return True
    if not granted.endswith(".*"):
        return False
    return required.startswith(granted[:-1])


def check_claim_decision(text, where, problems):
    """A token, the gates that validate it, and the actions it then opens.

    For an activity that teaches the difference between a token being valid
    and a caller being allowed to do something. Where a run stops is derived
    from the token, so what this checks is that every reference in that chain
    resolves and that the board can actually show all three answers.

    THE SILENT FAILURES THIS EXISTS FOR
      A gate reading a claim nothing declares, or a claim the derivation has
      no test for, always passes: the activity draws a validation step that
      can never stop anything, and every state that asks the learner to stop
      a token there becomes impossible to complete. An action requiring a
      scope no token and no option can ever grant is always denied, so the
      step waiting for it never finishes. A token naming a scope or a role
      nobody declared renders as its own id. And a diagnosis naming a token
      or an action that does not exist cannot be classified at all.

    THE SEMANTIC RULES, AND WHY THEY ARE STRUCTURAL
      Every gate must be failable AND passable from the values the activity
      actually offers — a token's own claim, or a declared option for it.
      A gate that can only ever pass is a station that teaches nothing, and
      one that can only ever fail makes everything downstream unreachable.

      At least one token must pass every gate, or the application decision
      is never reached and half the activity is dead.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Whether the invented API is a good API, how many claims a token ought
      to carry, and whether wildcard scopes are a good idea. Those are the
      activity's own case and its own limits section.
    """
    claims = incident_blocks(bracket_region(text, "claims:"), CLM_ID_RE)
    gates = incident_blocks(bracket_region(text, "gates:"), GATE_ID_RE)
    scopes = incident_blocks(bracket_region(text, "scopes:"), SC_ID_RE)
    roles = incident_blocks(bracket_region(text, "roles:"), ROLE_ID_RE)
    perms = incident_blocks(bracket_region(text, "permissions:"), PERM_ID_RE)
    tokens = incident_blocks(bracket_region(text, "tokens:"), TOK_ID_RE)
    diagnoses = incident_blocks(bracket_region(text, "diagnoses:"), DG_ID_RE)

    if not claims:
        problems.append(
            f"{where}: declares scenario type 'claim-decision' but defines no "
            f"clm- ids — the declaration or the content is wrong")
        return None
    if not gates:
        problems.append(
            f"{where}: defines claims and no gate- ids — nothing would ever "
            f"validate the token")
        return None

    # --- the claims --------------------------------------------------------
    known_claims = set()
    for ident, chunk in claims:
        if ident in known_claims:
            problems.append(f"{where}: two claims share the id {ident!r}")
        known_claims.add(ident)
        for field in ("name", "label", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")

    # --- the scopes and the roles -----------------------------------------
    scope_name, known_scopes = {}, set()
    for ident, chunk in scopes:
        if ident in known_scopes:
            problems.append(f"{where}: two scopes share the id {ident!r}")
        known_scopes.add(ident)
        named = NAME_VALUE_RE.search(chunk)
        if not named:
            problems.append(
                f"{where}: {ident} has no name — a scope with nothing to "
                f"render would reach the page as its own id")
        else:
            scope_name[ident] = named.group(1)

    known_roles = set()
    for ident, chunk in roles:
        known_roles.add(ident)
        if not NAME_VALUE_RE.search(chunk):
            problems.append(f"{where}: {ident} has no name")

    # --- the gates ---------------------------------------------------------
    gate_reads = {}
    for ident, chunk in gates:
        for field in ("name", "asks", "passLine", "stopLine"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        reads = READS_RE.search(chunk)
        if not reads:
            problems.append(
                f"{where}: {ident} does not say which claim it reads, so "
                f"nothing decides whether it passes")
            continue
        if reads.group(1) not in known_claims:
            problems.append(
                f"{where}: {ident} reads {reads.group(1)}, which no claim "
                f"declares")
            continue
        if reads.group(1) not in GATE_CLAIMS:
            problems.append(
                f"{where}: {ident} reads {reads.group(1)}, which the "
                f"derivation has no test for — the gate would always pass")
            continue
        gate_reads[ident] = reads.group(1)

    # --- the tokens --------------------------------------------------------
    parsed_tokens = []
    for ident, chunk in tokens:
        for field in ("name", "holder"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        held = {}
        for field in ("iss", "sub", "aud", "exp"):
            found = re.search(rf'\b{field}\s*:\s*"([^"]*)"', chunk)
            if not found:
                problems.append(
                    f"{where}: {ident} carries no {field} claim, and a gate "
                    f"reading it would have nothing to compare")
            else:
                held[field] = found.group(1)
        scoped = SC_IN_LIST_RE.findall(bracket_region(chunk, "scope:"))
        for named in scoped:
            if named not in known_scopes:
                problems.append(
                    f"{where}: {ident} carries {named}, which no scope "
                    f"declares")
        roled = TOKEN_ROLES_RE.search(chunk)
        if not roled:
            problems.append(
                f"{where}: {ident} does not say whether it carries a roles "
                f"claim — absent and empty are different, and the board "
                f"draws them differently")
            listed = []
        else:
            listed = (ROLE_IN_LIST_RE.findall(roled.group(2) or "")
                      if roled.group(1) != "null" else [])
            for named in listed:
                if named not in known_roles:
                    problems.append(
                        f"{where}: {ident} carries {named}, which no role "
                        f"declares")
        held["scope"] = scoped
        held["roles"] = listed
        held["id"] = ident
        parsed_tokens.append(held)

    if not parsed_tokens:
        problems.append(
            f"{where}: defines gates and no tok- ids — there would be nothing "
            f"to validate")
        return None

    # --- every gate has to be able to go both ways -------------------------
    # The values the activity actually offers: what each token carries, plus
    # every declared option for that claim. A gate nothing can fail teaches
    # nothing; a gate nothing can pass makes everything after it dead.
    options = bracket_region(text, "options:", "{", "}")
    settings = {
        "clm-iss": re.search(r'\bissuer\s*:\s*"([^"]*)"', text),
        "clm-aud": re.search(r'\baudience\s*:\s*"([^"]*)"', text),
    }
    for claim in ("clm-iss", "clm-aud"):
        if settings[claim] is None:
            problems.append(
                f"{where}: nothing says what value the service accepts for "
                f"{claim}, so a gate reading it could not be decided")

    def gate_passes(claim, value):
        if claim == "clm-exp":
            return value == "valid"
        wanted = settings[claim]
        return wanted is not None and value == wanted.group(1)

    for ident, claim in sorted(gate_reads.items()):
        field = GATE_FIELD[claim]
        values = [t[field] for t in parsed_tokens if field in t]
        block = bracket_region(options, f'"{claim}"')
        values.extend(re.findall(r'\bvalue\s*:\s*"([^"]*)"', block))
        if not any(gate_passes(claim, v) for v in values):
            problems.append(
                f"{where}: nothing the activity offers passes {ident} — every "
                f"run would stop there and nothing after it is reachable")
        if not any(not gate_passes(claim, v) for v in values):
            problems.append(
                f"{where}: nothing the activity offers fails {ident} — a gate "
                f"that can only ever pass demonstrates no validation")

    # --- the actions -------------------------------------------------------
    parsed_perms = []
    for ident, chunk in perms:
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        needs = NEEDS_RE.search(chunk)
        if not needs:
            problems.append(
                f"{where}: {ident} does not say which scope it asks for, so "
                f"nothing could decide it")
            continue
        if needs.group(1) not in known_scopes:
            problems.append(
                f"{where}: {ident} asks for {needs.group(1)}, which no scope "
                f"declares")
            continue
        wants_role = PERM_ROLE_RE.search(chunk)
        if not wants_role:
            problems.append(
                f"{where}: {ident} does not say whether it asks for a role — "
                f"write null where it does not")
            continue
        role = wants_role.group(2)
        if role and role not in known_roles:
            problems.append(
                f"{where}: {ident} asks for {role}, which no role declares")
            continue
        parsed_perms.append({"id": ident, "needs": needs.group(1),
                             "role": role})

    if not parsed_perms:
        problems.append(
            f"{where}: defines a token and no perm- ids — nothing would be "
            f"decided after validation")
        return None

    # An action a state ASKS FOR and nothing can satisfy is always denied, so
    # a task waiting for it can never be completed. An action nobody asks for
    # is a legitimate part of the API's surface and is not judged here: an
    # action no token on the board opens is a true thing to show.
    grantable = set()
    for held in parsed_tokens:
        grantable.update(held["scope"])
    for listed in re.findall(r"\bscopeChips\s*:\s*\[([^\]]*)\]", text):
        grantable.update(SC_IN_LIST_RE.findall(listed))
    asked_for = set(re.findall(r'\battempt\s*:\s*"(perm-[^"]+)"', text))
    known_perms = {p["id"] for p in parsed_perms}
    for named in sorted(asked_for - known_perms):
        problems.append(
            f"{where}: a state asks for {named}, which no action declares")
    for perm in parsed_perms:
        if perm["id"] not in asked_for:
            continue
        if not any(scope_covers(scope_name.get(g, ""),
                                scope_name.get(perm["needs"], "?"))
                   for g in grantable):
            problems.append(
                f"{where}: a state asks for {perm['id']} and nothing on any "
                f"token or chip covers the scope {perm['needs']} it wants — "
                f"it could only ever be denied")
        if perm["role"] and not any(
                perm["role"] in t["roles"] for t in parsed_tokens) and \
                not any(perm["role"] in ROLE_IN_LIST_RE.findall(listed)
                        for listed in re.findall(
                            r"\broleChips\s*:\s*\[([^\]]*)\]", text)):
            problems.append(
                f"{where}: a state asks for {perm['id']} and no token carries "
                f"or can be granted the role {perm['role']} it wants — it "
                f"could only ever be denied")

    # --- the three answers all have to be reachable ------------------------
    def run(held):
        for ident, claim in gate_reads.items():
            if not gate_passes(claim, held.get(GATE_FIELD[claim], "")):
                return ident
        return None

    def allows(held, perm):
        if not any(scope_covers(scope_name.get(g, ""),
                                scope_name.get(perm["needs"], "?"))
                   for g in held["scope"]):
            return False
        return not perm["role"] or perm["role"] in held["roles"]

    reaching = [t for t in parsed_tokens if run(t) is None]
    if not reaching:
        problems.append(
            f"{where}: no token passes every gate, so the application "
            f"decision is never reached and nothing after validation is "
            f"demonstrated")
    if VALID_BUT_DENIED_RE.search(text):
        if not any(any(not allows(t, p) for p in parsed_perms)
                   for t in reaching):
            problems.append(
                f"{where}: declares requireValidButDenied and every token "
                f"that passes validation is allowed everything — valid and "
                f"allowed could not be told apart on the board")
    if ROLE_GATE_RE.search(text):
        if not any(p["role"] for p in parsed_perms) or \
                not any(not p["role"] for p in parsed_perms):
            problems.append(
                f"{where}: declares requireRoleGate and its actions do not "
                f"include both one that asks for a role and one that does "
                f"not — a role would read as another word for a scope")
    if WIDE_SCOPE_RE.search(text):
        widest = 0
        for ident in known_scopes:
            widest = max(widest, len([p for p in parsed_perms
                                      if scope_covers(scope_name.get(ident, ""),
                                                      scope_name[p["needs"]])]))
        if widest < 2:
            problems.append(
                f"{where}: declares requireWideScope and no declared scope "
                f"covers more than one action — over-broad could only ever "
                f"be described")

    # --- the diagnoses -----------------------------------------------------
    for ident, chunk in diagnoses:
        if not re.search(r'\btext\s*:\s*"', chunk):
            problems.append(f"{where}: {ident} has no text")
        named = DG_TOKEN_RE.search(chunk)
        asked = DG_PERM_RE.search(chunk)
        if not named or not asked:
            problems.append(
                f"{where}: {ident} does not name both a token and an action, "
                f"so where it ended could not be worked out")
            continue
        if named.group(1) not in {t["id"] for t in parsed_tokens}:
            problems.append(
                f"{where}: {ident} presents {named.group(1)}, which no token "
                f"declares")
        if asked.group(1) not in {p["id"] for p in parsed_perms}:
            problems.append(
                f"{where}: {ident} asks for {asked.group(1)}, which no action "
                f"declares")
    if diagnoses and re.search(r'\b(?:answer|stop|expect)\s*:\s*"stop-',
                               bracket_region(text, "diagnoses:")):
        problems.append(
            f"{where}: a diagnosis declares its own answer — where a call "
            f"ended is derived from the token and the action, and an "
            f"authored answer could silently disagree with the board")

    return ("claim-decision",
            [(i, gate_reads.get(i, "?"), []) for i, _ in gates],
            sorted(known_claims | {t["id"] for t in parsed_tokens} |
                   {p["id"] for p in parsed_perms}))


# --- reachability-map --------------------------------------------------------

NET_ID_RE = re.compile(r'\bid\s*:\s*"(net-[^"]+)"')
END_ID_RE = re.compile(r'\bid\s*:\s*"(end-[^"]+)"')
IDN_ID_RE = re.compile(r'\bid\s*:\s*"(id-[^"]+)"')
RULE_ID_RE = re.compile(r'\bid\s*:\s*"(rule-[^"]+)"')
TRY_ID_RE = re.compile(r'\bid\s*:\s*"(try-[^"]+)"')

NODE_ZONE_RE = re.compile(r'\bin\s*:\s*"(net-[^"]+)"')
LISTENS_RE = re.compile(r"\blistens\s*:\s*(null|\d+)")
NODE_IDENTITY_RE = re.compile(r'\bidentity\s*:\s*(null|"(id-[^"]*)")')
RULE_FROM_RE = re.compile(r'\bfrom\s*:\s*"([^"]+)"')
RULE_TO_RE = re.compile(r'\bto\s*:\s*"(end-[^"]+)"')
RULE_PORT_RE = re.compile(r"\bport\s*:\s*(\d+)")
TRY_FROM_RE = re.compile(r'\bfrom\s*:\s*"(end-[^"]+)"')
TRY_TO_RE = re.compile(r'\bto\s*:\s*"(end-[^"]+)"')
RULE_IN_LIST_RE = re.compile(r'"(rule-[^"]+)"')

PERMITTED_UNREACHABLE_RE = re.compile(r"requirePermittedButUnreachable\s*:\s*true")
WRONG_PORT_RE = re.compile(r"requireWrongPort\s*:\s*true")
WIDE_SOURCE_RE = re.compile(r"requireWideSource\s*:\s*true")

#: The source that covers every zone. Written as a word rather than an address
#: range, because the brief for this shape rules address arithmetic out.
ANY_SOURCE = "any"


def check_reachability_map(text, where, problems):
    """Zones, the machines in them, the rules between them, and what is tried.

    For an activity that teaches network reachability as a control separate
    from identity and from what a destination permits. Every answer is
    derived from the rules that are switched on, so what this checks is that
    every reference resolves and that the board can show all three answers.

    THE SILENT FAILURES THIS EXISTS FOR
      A machine whose zone is mistyped is in no zone, so no rule can ever
      cover it as a source and it renders nowhere on the map. A rule to a
      machine that listens on nothing is a rule to something that is never a
      destination. An attempt naming a machine nobody declared cannot be
      answered at all. And a state whose task asks for a path that none of
      the rules it offers can create can never be completed: the learner
      switches everything on and off and the Continue control never appears.

    THE SEMANTIC RULES, AND WHY THEY ARE STRUCTURAL
      Every attempt has to be reachable under SOME setting of the rules the
      activity declares, or unreachable under some setting — an attempt whose
      network answer can never move is a row that teaches nothing. The one
      exception is deliberate and is opted into below.

      And a state's required outcomes have to be achievable from the rules
      that state offers, checked by trying every combination of them.

    WHAT IS DELIBERATELY NOT CHECKED HERE
      Whether the estate is a sensible estate, whether the rule list should
      have denies and precedence, and whether a wildcard source is a good
      idea. Those are the activity's own case and its own limits section.
    """
    zones = incident_blocks(bracket_region(text, "zones:"), NET_ID_RE)
    nodes = incident_blocks(bracket_region(text, "nodes:"), END_ID_RE)
    identities = incident_blocks(bracket_region(text, "identities:"),
                                 IDN_ID_RE)
    rules = incident_blocks(bracket_region(text, "rules:"), RULE_ID_RE)
    attempts = incident_blocks(bracket_region(text, "attempts:"), TRY_ID_RE)

    if not zones:
        problems.append(
            f"{where}: declares scenario type 'reachability-map' but defines "
            f"no net- ids — the declaration or the content is wrong")
        return None
    if not nodes:
        problems.append(
            f"{where}: defines zones and no end- ids — there would be nothing "
            f"in them")
        return None

    known_zones = set()
    for ident, chunk in zones:
        if ident in known_zones:
            problems.append(f"{where}: two zones share the id {ident!r}")
        known_zones.add(ident)
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")

    known_identities = {i for i, _ in identities}
    for ident, chunk in identities:
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")

    # --- the machines ------------------------------------------------------
    machines = {}
    for ident, chunk in nodes:
        if ident in machines:
            problems.append(f"{where}: two machines share the id {ident!r}")
        for field in ("name", "what"):
            if not re.search(rf'\b{field}\s*:\s*"', chunk):
                problems.append(f"{where}: {ident} has no {field}")
        zone = NODE_ZONE_RE.search(chunk)
        if not zone:
            problems.append(
                f"{where}: {ident} does not say which zone it is in, so no "
                f"rule could ever cover it as a source")
            continue
        if zone.group(1) not in known_zones:
            problems.append(
                f"{where}: {ident} is in {zone.group(1)}, which is not a zone")
            continue
        listens = LISTENS_RE.search(chunk)
        if not listens:
            problems.append(
                f"{where}: {ident} does not say which port it listens on — "
                f"write null where it is only ever a source")
            continue
        who = NODE_IDENTITY_RE.search(chunk)
        if not who:
            problems.append(
                f"{where}: {ident} does not say which identity it calls as — "
                f"write null where it never calls anything")
            continue
        if who.group(2) and who.group(2) not in known_identities:
            problems.append(
                f"{where}: {ident} calls as {who.group(2)}, which no identity "
                f"declares")
        machines[ident] = {
            "in": zone.group(1),
            "listens": None if listens.group(1) == "null"
            else int(listens.group(1)),
            "identity": who.group(2),
        }

    for zone in sorted(known_zones):
        if not any(m["in"] == zone for m in machines.values()):
            problems.append(
                f"{where}: zone {zone} holds no machine — it would be drawn "
                f"empty on every state")

    # --- what each destination permits -------------------------------------
    permits = {}
    permit_region = bracket_region(text, "permits:", "{", "}")
    for match in re.finditer(r'"(end-[^"]+)"\s*:\s*\[([^\]]*)\]',
                             permit_region):
        if match.group(1) not in machines:
            problems.append(
                f"{where}: a permission list is declared for {match.group(1)}, "
                f"which is not a machine")
            continue
        if machines[match.group(1)]["listens"] is None:
            problems.append(
                f"{where}: {match.group(1)} has a permission list and listens "
                f"on nothing — it is never a destination")
        listed = IDN_ID_RE.findall("id: " + match.group(2)) or \
            re.findall(r'"(id-[^"]+)"', match.group(2))
        for named in listed:
            if named not in known_identities:
                problems.append(
                    f"{where}: {match.group(1)} permits {named}, which no "
                    f"identity declares")
        permits[match.group(1)] = listed
    for ident, machine in sorted(machines.items()):
        if machine["listens"] is not None and ident not in permits:
            problems.append(
                f"{where}: {ident} is a destination and has no permission "
                f"list, so the identity column could not be answered for it")

    # --- the rules ---------------------------------------------------------
    parsed_rules = {}
    wrong_port, wide = 0, 0
    for ident, chunk in rules:
        if not re.search(r'\bwhat\s*:\s*"', chunk):
            problems.append(f"{where}: {ident} does not say why it exists")
        source = RULE_FROM_RE.search(chunk)
        target = RULE_TO_RE.search(chunk)
        port = RULE_PORT_RE.search(chunk)
        if not source or not target or not port:
            problems.append(
                f"{where}: {ident} does not declare a source, a destination "
                f"and a port — a rule is all three")
            continue
        if source.group(1) != ANY_SOURCE and source.group(1) not in known_zones:
            problems.append(
                f"{where}: {ident} comes from {source.group(1)!r}, which is "
                f"neither a zone nor {ANY_SOURCE!r}")
            continue
        if target.group(1) not in machines:
            problems.append(
                f"{where}: {ident} goes to {target.group(1)}, which is not a "
                f"machine")
            continue
        if machines[target.group(1)]["listens"] is None:
            problems.append(
                f"{where}: {ident} goes to {target.group(1)}, which listens "
                f"on nothing — no rule to it can ever create a path")
            continue
        parsed_rules[ident] = {"from": source.group(1),
                               "to": target.group(1),
                               "port": int(port.group(1))}
        if int(port.group(1)) != machines[target.group(1)]["listens"]:
            wrong_port += 1
        if source.group(1) == ANY_SOURCE:
            wide += 1

    if not parsed_rules:
        problems.append(
            f"{where}: defines machines and no usable rule- ids — nothing "
            f"could ever reach anything")
        return None

    # --- the attempts ------------------------------------------------------
    parsed_tries = {}
    for ident, chunk in attempts:
        if not re.search(r'\bwhat\s*:\s*"', chunk):
            problems.append(f"{where}: {ident} has no what")
        source = TRY_FROM_RE.search(chunk)
        target = TRY_TO_RE.search(chunk)
        if not source or not target:
            problems.append(
                f"{where}: {ident} does not name both a source and a "
                f"destination")
            continue
        if source.group(1) not in machines:
            problems.append(
                f"{where}: {ident} comes from {source.group(1)}, which is not "
                f"a machine")
            continue
        if target.group(1) not in machines:
            problems.append(
                f"{where}: {ident} goes to {target.group(1)}, which is not a "
                f"machine")
            continue
        if machines[target.group(1)]["listens"] is None:
            problems.append(
                f"{where}: {ident} goes to {target.group(1)}, which listens "
                f"on nothing — nothing could ever reach it")
            continue
        parsed_tries[ident] = {"from": source.group(1), "to": target.group(1)}

    if not parsed_tries:
        problems.append(
            f"{where}: defines rules and no try- ids — nothing on the board "
            f"would ever be attempted")
        return None

    def path_exists(fields, live):
        """Duplicated from activity.js: source zone, destination and port."""
        for ident in live:
            rule = parsed_rules.get(ident)
            if not rule or rule["to"] != fields["to"]:
                continue
            if rule["port"] != machines[fields["to"]]["listens"]:
                continue
            if rule["from"] == ANY_SOURCE or \
                    rule["from"] == machines[fields["from"]]["in"]:
                return True
        return False

    every = list(parsed_rules)

    # An attempt whose network answer cannot move under any setting is a row
    # that teaches nothing: it says the same thing on every state.
    for ident, fields in sorted(parsed_tries.items()):
        if path_exists(fields, every) == path_exists(fields, []):
            problems.append(
                f"{where}: no setting of the rules changes whether {ident} "
                f"has a path — its Network column can never move")

    def permitted(fields):
        return machines[fields["from"]]["identity"] in \
            permits.get(fields["to"], [])

    # THE ROW THE ACTIVITY EXISTS FOR: on some state, as it opens, an attempt
    # the destination permits has no path to it. Checked per state rather than
    # across every rule, because a rule that would give it a path may exist
    # and be switched off — which is the whole point.
    # Split on the opening brace of a state, whether or not the block
    # begins on the next line. A checker that only recognised one
    # formatting would silently check nothing on the other.
    state_blocks = re.split(r"\n    \{", text)
    if PERMITTED_UNREACHABLE_RE.search(text):
        shown = False
        for block in state_blocks:
            found = re.search(r"\bon\s*:\s*\[([^\]]*)\]", block)
            if not found:
                continue
            live = [r for r in RULE_IN_LIST_RE.findall(found.group(1))
                    if r in parsed_rules]
            if any(permitted(f) and not path_exists(f, live)
                   for f in parsed_tries.values()):
                shown = True
                break
        if not shown:
            problems.append(
                f"{where}: declares requirePermittedButUnreachable and on no "
                f"state does an attempt its destination permits arrive "
                f"without a path — identity and reachability could not be "
                f"told apart on the board")

    if WRONG_PORT_RE.search(text) and not wrong_port:
        problems.append(
            f"{where}: declares requireWrongPort and every rule names the "
            f"port its destination listens on — the port could only ever be "
            f"described")
    if WIDE_SOURCE_RE.search(text) and not wide:
        problems.append(
            f"{where}: declares requireWideSource and no rule comes from "
            f"{ANY_SOURCE!r} — over-broad could only ever be described")

    # --- what each state offers, and what it asks for ----------------------
    for listed in re.findall(r"\bon\s*:\s*\[([^\]]*)\]", text) + \
            re.findall(r"\boffer\s*:\s*\[([^\]]*)\]", text):
        for named in RULE_IN_LIST_RE.findall(listed):
            if named not in parsed_rules:
                problems.append(
                    f"{where}: a state names {named}, which is not a usable "
                    f"rule")
    for named in set(re.findall(r'\battempt\s*:\s*"(try-[^"]+)"', text)):
        if named not in parsed_tries:
            problems.append(
                f"{where}: a state makes {named}, which is not an attempt")

    # THE ONE THAT MAKES A STATE IMPOSSIBLE TO COMPLETE. A task states the
    # paths it wants; every combination of the rules that state offers is
    # tried, and one of them has to satisfy all of them at once.
    for block in state_blocks:
        wants = re.findall(r'\battempt\s*:\s*"(try-[^"]+)"\s*,\s*'
                           r"reach\s*:\s*(true|false)", block)
        if not wants:
            continue
        offer = []
        found = re.search(r"\boffer\s*:\s*\[([^\]]*)\]", block)
        if found:
            offer = [r for r in RULE_IN_LIST_RE.findall(found.group(1))
                     if r in parsed_rules]
        wanted = [(t, v == "true") for t, v in wants if t in parsed_tries]
        met = False
        for mask in range(1 << len(offer)):
            live = [offer[at] for at in range(len(offer)) if mask & (1 << at)]
            if all(path_exists(parsed_tries[t], live) == v
                   for t, v in wanted):
                met = True
                break
        if not met:
            problems.append(
                f"{where}: a state asks for paths that no setting of the "
                f"rules it offers can produce — that state could never be "
                f"completed")

    return ("reachability-map",
            [(i, r["from"], [r["to"]]) for i, r in sorted(parsed_rules.items())],
            sorted(set(machines) | known_zones | set(parsed_tries)))


def check_none(text, where, problems):
    """An opt-out has to be true. A graph hiding behind 'none' is an error."""
    if QUESTION_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines q- ids — "
            f"declare 'question-evidence' so the graph is actually checked")
    if HOP_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines hop- ids — "
            f"declare 'hop-graph' so the graph is actually checked")
    if ATTRIBUTE_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines attr- ids — "
            f"declare 'attribute-authority' so the facts are actually checked")
    if STAGE_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines stage- ids — "
            f"declare 'request-trace' so the stages are actually checked")
    if PATTERN_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines pat- ids — "
            f"declare 'pattern-fit' so the choices are actually checked")
    if ACTOR_ANY_ID_RE.search(text) or STEP_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines act- or "
            f"step- ids — declare 'identity-flow' so the flow is actually "
            f"checked")
    if ZONE_ID_RE.search(text) or CMP_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines zone- or "
            f"cmp- ids — declare 'runtime-placement' so the board is "
            f"actually checked")
    if MSG_ID_RE.search(text) or DEL_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines msg- or "
            f"del- ids — declare 'message-delivery' so the arrivals are "
            f"actually checked")
    if FLOW_ID_RE.search(text) or LEG_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines flow- or "
            f"leg- ids — declare 'trust-boundary' so the estate is actually "
            f"checked")
    if PLACE_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines place- ids — "
            f"declare 'data-freshness' so the lineage is actually checked")
    if IFACE_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines if- ids — "
            f"declare 'integration-topology' so the wires are actually "
            f"checked")
    if PZONE_ID_RE.search(text) or PREQ_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines zone- or "
            f"req- ids — declare 'platform-fit' so the placements are "
            f"actually checked")
    if SEG_ID_RE.search(text) or READING_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines seg- or "
            f"read- ids — declare 'latency-waterfall' so the call tree is "
            f"actually checked")
    if FLD_ID_RE.search(text) or CHG_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines fld- or "
            f"chg- ids — declare 'api-contract' so the contract is actually "
            f"checked")
    if NET_ID_RE.search(text) or RULE_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines net- or "
            f"rule- ids — declare 'reachability-map' so the estate is "
            f"actually checked")
    if CLM_ID_RE.search(text) or GATE_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines clm- or "
            f"gate- ids — declare 'claim-decision' so the token is actually "
            f"checked")
    if BIN_ID_RE.search(text) or EST_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines bin- or "
            f"est- ids — declare 'evidence-view' so the board is actually "
            f"checked")
    if SVC_ID_RE.search(text) or INC_ID_RE.search(text):
        problems.append(
            f"{where}: declares scenario type 'none' but defines svc- or "
            f"inc- ids — declare 'incident-evidence' so the console is "
            f"actually checked")
    if (NODE_ID_RE.search(text) or CONN_ID_RE.search(text)
            or INST_ID_RE.search(text)):
        problems.append(
            f"{where}: declares scenario type 'none' but defines node-, conn- "
            f"or inst- ids — declare 'deployment-view' so the containment is "
            f"actually checked")
    return None


CHECKERS = {
    "question-evidence": check_question_evidence,
    "hop-graph": check_hop_graph,
    "attribute-authority": check_attribute_authority,
    "request-trace": check_request_trace,
    "pattern-fit": check_pattern_fit,
    "identity-flow": check_identity_flow,
    "deployment-view": check_deployment_view,
    "trust-boundary": check_trust_boundary,
    "message-delivery": check_message_delivery,
    "runtime-placement": check_runtime_placement,
    "integration-topology": check_integration_topology,
    "data-freshness": check_data_freshness,
    "latency-waterfall": check_latency_waterfall,
    "platform-fit": check_platform_fit,
    "incident-evidence": check_incident_evidence,
    "evidence-view": check_evidence_view,
    "api-contract": check_api_contract,
    "claim-decision": check_claim_decision,
    "reachability-map": check_reachability_map,
    "none": check_none,
}


def check_activity(activity, problems, maps):
    declared = activity.meta["scenario"]["type"]
    path = activity.dir / "copy.js"
    # An activity may keep its data in activity.js when there is no copy.js.
    if not path.exists():
        path = activity.dir / "activity.js"
    if not path.exists():
        if declared != "none":
            problems.append(
                f"{apl.rel(activity.dir)}: declares scenario type {declared!r} "
                f"but has no copy.js or activity.js to check")
        return

    summary = CHECKERS[declared](
        path.read_text(encoding="utf-8"), apl.rel(path), problems)
    if summary:
        maps.append((activity.slug, *summary))


def main():
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--map", action="store_true",
                        help="print each graph")
    args = parser.parse_args()

    problems, maps = [], []
    opted_out = 0
    for activity in apl.activities():
        if activity.meta["scenario"]["type"] == "none":
            opted_out += 1
        check_activity(activity, problems, maps)

    if args.map:
        for slug, kind, blocks, names in maps:
            print(f"{slug} [{kind}]: {len(blocks)} nodes, {len(names)} names")
            for node in blocks:
                if kind == "question-evidence":
                    qid, needs, gives = node
                    gate = (" <- " + ", ".join(needs)) if needs else ""
                    print(f"    {qid:16} -> {gives or '(nothing)'}{gate}")
                else:
                    hid, system, nexts = node
                    print(f"    {hid:16} @{system} -> {', '.join(nexts) or '(end)'}")
            print()

    if problems:
        print(f"scenario: {len(problems)} problem(s):")
        for problem in problems:
            print(f"  {problem}")
        return 1

    nodes = sum(len(b) for _, _, b, _ in maps)
    kinds = ", ".join(sorted({kind for _, kind, _, _ in maps})) or "none"
    print(f"scenario: {len(maps)} graph(s) [{kinds}], {nodes} nodes, all "
          f"reachable and all references resolve; {opted_out} declared no graph.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
