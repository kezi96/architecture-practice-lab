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
    return None


CHECKERS = {
    "question-evidence": check_question_evidence,
    "hop-graph": check_hop_graph,
    "attribute-authority": check_attribute_authority,
    "request-trace": check_request_trace,
    "pattern-fit": check_pattern_fit,
    "identity-flow": check_identity_flow,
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
