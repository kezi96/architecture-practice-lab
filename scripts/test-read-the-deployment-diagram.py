#!/usr/bin/env python3
"""Regression tests for the teaching shape of Read the deployment diagram.

    python scripts/test-read-the-deployment-diagram.py

check-scenario.py already proves the deployment-view graph is coherent: node,
connection and instance ids are unique, every node has a name and a recognised
kind, every `in` resolves, no node contains itself and no chain is a cycle, no
node declares two parents, only an environment is a root and software contains
nothing, every connection endpoint resolves and is software at both ends,
every instance resolves to software and to a place that can hold it, every
piece of software is placed either directly or through its instances, and the
two opt-ins this activity declares — requireInstances and requireNestingDepth
— hold. scripts/test-read-the-deployment-diagram-run.js runs the activity
headless and proves what it does. These tests hold the INSTRUCTIONAL and
TECHNICAL decisions in place, which is a different question and the one that
erodes under later editing:

  * nesting is taught on a three-box case before anything is interpreted;
  * a containment path is worked before one is asked for, and a connection and
    an instance count are each worked before either is read unaided;
  * software and its runtime are named in words on every box, so the
    distinction survives with every colour removed;
  * every statement offered as unsupported is one these views genuinely
    cannot settle, and every one offered as supported is readable off them;
  * no copy anywhere turns two drawn instances into availability, failover,
    load distribution or resilience of any kind;
  * a container is never described as a small virtual machine, and "database"
    is never used without the view saying which sense it means;
  * the deferred subjects stay deferred, and no product is named;
  * the learner is never asked to judge or improve a deployment;
  * every term has a plain definition on the state that first needs it, no
    definition is longer than two sentences, and nothing a learner has to do
    lives only in one;
  * nothing is scored, and the exported note carries only the learner's work.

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
ACTIVITY = REPO / "domains" / "runtime" / "activities" / "read-the-deployment-diagram"
HEADLESS = REPO / "scripts" / "test-read-the-deployment-diagram-run.js"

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


def literals(source):
    """Every string literal, with adjacent concatenation joined."""
    merged = re.sub(r'"\s*\+\s*\n?\s*"', "", source)
    return [strip_markers(found)
            for found in re.findall(r'"((?:[^"\\]|\\.)*)"', merged)]


def learner_strings(source):
    """Every string literal the learner can see, as one body of text."""
    return " ".join(part for part in literals(source) if len(part) >= 4)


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


copy_raw = (ACTIVITY / "copy.js").read_text(encoding="utf-8")
activity_raw = (ACTIVITY / "activity.js").read_text(encoding="utf-8")
copy_code = strip_comments(copy_raw)
activity_code = strip_comments(activity_raw)
html = (ACTIVITY / "activity.html").read_text(encoding="utf-8")
css = (ACTIVITY / "activity.css").read_text(encoding="utf-8")
notes = re.sub(r"\s+", " ", (ACTIVITY / "teaching-notes.md").read_text(encoding="utf-8"))
meta = json.loads((ACTIVITY / "metadata.json").read_text(encoding="utf-8"))

learner_text = learner_strings(copy_code)
lower = learner_text.lower()

def bracketed(key, source, opener="[", closer="]"):
    """The raw text of `key: [ … ]`, bracket-matched rather than guessed."""
    start = source.index(key) + len(key)
    depth, i = 0, start - 1
    while i < len(source):
        if source[i] == opener:
            depth += 1
        elif source[i] == closer:
            depth -= 1
            if depth == 0:
                return source[start:i]
        i += 1
    return ""


STATE_REGION = bracketed("states: [", copy_code) if "states: [" in copy_code else ""
STATE_BLOCKS = re.split(r"\n    \{\n", STATE_REGION)
STATES = [block for block in STATE_BLOCKS if "title:" in block]


# ---------------------------------------------------------------------------
# The views, parsed from the declaration rather than transcribed
# ---------------------------------------------------------------------------

ENTITY_RE = re.compile(r"\{\s*id:\s*\"((?:node|conn|inst)-[^\"]+)\"(.*?)\}",
                       re.S)
FIELD_RE = re.compile(r"\b(name|kind|type|in|from|to|of)\s*:\s*\"([^\"]*)\"")

NODES, CONNECTIONS, INSTANCES = {}, {}, {}
for ident, body in ENTITY_RE.findall(copy_code):
    fields = dict(FIELD_RE.findall(body))
    if ident.startswith("node-"):
        NODES[ident] = fields
    elif ident.startswith("conn-"):
        CONNECTIONS[ident] = fields
    else:
        INSTANCES[ident] = fields


def ancestors(ident):
    """Outermost last: the chain of boxes that contain `ident`."""
    walk, at = [], NODES.get(ident, {}).get("in")
    while at:
        walk.append(at)
        at = NODES.get(at, {}).get("in")
    return walk


def placed_in(ident):
    """Every box that directly holds `ident`, whether or not it has copies."""
    if NODES.get(ident, {}).get("in"):
        return [NODES[ident]["in"]]
    return [each["in"] for each in INSTANCES.values() if each.get("of") == ident]


print("\n=== State progression ===============================================")

TITLES = [re.search(r'\n      title:\s*"([^"]*)"', block).group(1)
          for block in STATES if re.search(r'\n      title:\s*"', block)]

check("ten states are defined", len(STATES) == 10, f"found {len(STATES)}")
check("every state has a title", len(TITLES) == len(STATES), f"{TITLES}")
check("and every title is its own", len(set(TITLES)) == len(TITLES), f"{TITLES}")

# A title that only works if you have just read the one before it is a
# fragment leaning on conversation, and a learner returning to the screen
# after a break gets nothing from it.
for title in TITLES:
    check(f"the title names its own subject: {title!r}",
          not re.match(r"^(?:And|But|So|Now|Then|Also|Next|Again)\b", title) and
          len(title.split()) >= 3,
          "a title that leans on the state before it")

check("the activity declares its interaction as a deployment view",
      meta["scenario"]["type"] == "deployment-view")
check("it is a foundational activity in the runtime domain",
      meta["difficulty"] == "Foundational" and meta["domain"] == "runtime")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")


print("\n=== The views =======================================================")

check("three views are declared",
      len({ident.split("-")[1] for ident in NODES}) == 3,
      f"{ {ident.split('-')[1] for ident in NODES} }")
check("the opt-in for instances is declared and asks for more than none",
      int(re.search(r"requireInstances:\s*(\d+)", copy_code).group(1)) >= 1)
check("the opt-in for nesting asks for at least environment, host, software",
      int(re.search(r"requireNestingDepth:\s*(\d+)", copy_code).group(1)) >= 3)

# APL-TEC-05 and the whole reason a tiny view exists: the pre-teach case is
# genuinely small, and the view the activity teaches on genuinely is not.
TEST_NODES = [i for i in NODES if i.startswith("node-t-")]
PROD_NODES = [i for i in NODES if i.startswith("node-a-")]
CLAIMS_NODES = [i for i in NODES if i.startswith("node-b-")]
check("the pre-teach view is three boxes", len(TEST_NODES) == 3,
      f"{len(TEST_NODES)}")
check("the view the activity teaches on is substantially bigger",
      len(PROD_NODES) >= 10, f"{len(PROD_NODES)}")
check("the challenge view is richer still",
      len(CLAIMS_NODES) > len(PROD_NODES),
      f"{len(CLAIMS_NODES)} against {len(PROD_NODES)}")

# Richer means more to read, not more kinds of thing.
PROD_TYPES = {NODES[i]["type"] for i in PROD_NODES}
CLAIMS_TYPES = {NODES[i]["type"] for i in CLAIMS_NODES}
check("and it holds no kind of box the taught view did not",
      CLAIMS_TYPES <= PROD_TYPES, f"{CLAIMS_TYPES - PROD_TYPES}")

check("a runtime sits inside another runtime, so nesting is worth teaching",
      any(NODES[i]["kind"] == "host" and
          NODES.get(NODES[i].get("in"), {}).get("kind") == "host"
          for i in NODES))
check("the deepest chain runs environment, runtime, runtime, software",
      max(len(ancestors(i)) for i in NODES) >= 3,
      f"{max(len(ancestors(i)) for i in NODES)}")

# THE DATABASE, WHICH IS THE CAREFUL ONE. A host named for the service,
# containing software named for the deployed component, is how the view says
# which sense of the word it means.
db_hosts = [i for i, n in NODES.items()
            if n["kind"] == "host" and "database" in n["name"].lower()]
db_software = [i for i, n in NODES.items()
               if n["kind"] == "software" and "database" in n["name"].lower()]
check("a database service is modelled as a runtime", len(db_hosts) >= 1)
check("and the database itself as software inside it",
      all(any(NODES[s].get("in") == h for s in db_software) for h in db_hosts),
      f"{db_hosts} / {db_software}")

check("every connection joins software to software",
      all(NODES[c["from"]]["kind"] == "software" and
          NODES[c["to"]]["kind"] == "software"
          for c in CONNECTIONS.values()))
check("and no connection reaches a box that contains its other end",
      all(c["to"] not in ancestors(c["from"]) and
          c["from"] not in ancestors(c["to"])
          for c in CONNECTIONS.values()))

check("two components are drawn as more than one running copy",
      len([of for of in {i["of"] for i in INSTANCES.values()}
           if len([x for x in INSTANCES.values() if x["of"] == of]) > 1]) >= 2)
check("and one component is drawn once, so instances are not made a rule",
      any(NODES[i]["kind"] == "software" and NODES[i].get("in") and
          not [x for x in INSTANCES.values() if x["of"] == i]
          for i in NODES))


print("\n=== The vocabulary ==================================================")

TERMS = ["deployment", "environment", "runtime", "server", "virtual machine",
         "container", "managed service", "host", "service", "database",
         "instance"]

GLOSSARY = copy_code.split("glossary: {", 1)[1] if "glossary: {" in copy_code else ""
for term in TERMS:
    check(f"{term!r} has a definition", f'"{term}"' in GLOSSARY or
          f"\n    {term}: {{" in GLOSSARY, "no glossary entry")

DEFINITIONS = re.findall(r'definition:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
                         GLOSSARY)
DEF_TEXT = [re.sub(r'"\s*\+\s*\n?\s*"', "", d).strip().strip('"')
            for d in DEFINITIONS]
check("every term is defined", len(DEF_TEXT) == len(TERMS),
      f"{len(DEF_TEXT)} definitions for {len(TERMS)} terms")
for text in DEF_TEXT:
    sentences = [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]
    check(f"the definition is at most two sentences: {text[:40]!r}",
          len(sentences) <= 2, f"{len(sentences)} sentences")

# APL-LAN-03. Every term is defined on the state that first needs it, and no
# state uses one before the state that defines it.
KEY_TERM_LISTS = [re.findall(r'"([^"]+)"', match.group(1)) if match else []
                  for match in
                  (re.search(r"keyTerms:\s*\[([^\]]*)\]", block)
                   for block in STATES)]
DEFINED_AT = {}
for at, keys in enumerate(KEY_TERM_LISTS):
    for key in keys:
        DEFINED_AT.setdefault(key, at)

check("every term is introduced on exactly one state",
      sorted(DEFINED_AT) == sorted(TERMS),
      f"{sorted(set(TERMS) - set(DEFINED_AT))}")
check("and no term is introduced twice",
      len([k for keys in KEY_TERM_LISTS for k in keys]) == len(TERMS))

for at, block in enumerate(STATES):
    for key in MARKER_RE.findall(block):
        term = key[0]
        check(f"state {at + 1} does not use {term!r} before it is defined",
              DEFINED_AT.get(term, 99) <= at,
              f"defined on state {DEFINED_AT.get(term, 0) + 1}")

# APL-LAN-04. A tooltip is a reminder, never a hiding place: nothing a learner
# has to DO may be marked up as a defined term only.
TASK_TEXTS = re.findall(r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
                        copy_code)
check("no task instruction hides anything behind a definition",
      all("[[" not in text for text in TASK_TEXTS), f"{TASK_TEXTS[:1]}")

# APL-TEC-09. The two definitions most often written wrongly.
container = [t for t in DEF_TEXT if t.startswith("A packaged runtime unit")]
check("a container is described as sharing more of the machine, not as a "
      "small virtual machine",
      container and "shares more of the machine underneath" in container[0],
      f"{container}")
check("and nothing anywhere calls a container a kind of virtual machine",
      not re.search(r"(?:small|light|lightweight|mini)\s+virtual machine",
                    lower))
database = [t for t in DEF_TEXT if "Three things share this word" in t]
check("the three senses of database are named where the word is defined",
      database and "stored data" in database[0] and
      "deployed component" in database[0], f"{database}")

# APL-LAN-03, at the level the review found it: a definition is learner copy
# too, and one that leans on a term defined a state later uses that term
# before it is defined. Names are excluded — "Booking service" is a proper
# noun on a box, not a use of the word.
GLOSSARY_TEXT = {}
for match in re.finditer(
        r'\n    "?([a-z ]+?)"?:\s*\{\s*term:\s*"([^"]+)",\s*definition:'
        r'\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', GLOSSARY):
    GLOSSARY_TEXT[match.group(1)] = re.sub(
        r'"\s*\+\s*\n?\s*"', "", match.group(3)).strip().strip('"')

NAMES_LOWER = [fields.get("name", "").lower() for fields in NODES.values()]


def without_names(text, already=()):
    """The text with every box name, and every term already met, taken out.

    Longest first, so that "managed service" is consumed before anything
    looks for "service" inside it: a two-word term is one term, and the word
    it happens to end with is not a second, earlier use of another one.
    "Booking service" goes the same way — a proper noun on a box is not a use
    of the word it contains.
    """
    stripped = text.lower()
    for phrase in sorted(list(NAMES_LOWER) + list(already), key=len,
                         reverse=True):
        if phrase:
            stripped = stripped.replace(phrase.lower(), " ")
    return stripped


check("every term has its definition read", len(GLOSSARY_TEXT) == len(TERMS),
      f"{sorted(GLOSSARY_TEXT)}")
for term, text in sorted(GLOSSARY_TEXT.items()):
    at = DEFINED_AT.get(term, 99)
    met = [other for other in TERMS if DEFINED_AT.get(other, 99) <= at]
    body = without_names(text, met)
    early = [other for other in TERMS
             if other != term and DEFINED_AT.get(other, 99) > at and
             re.search(rf"\b{re.escape(other)}", body)]
    check(f"the definition of {term!r} uses no term defined after it",
          not early, f"uses {early}")

# And the same rule over the teaching prose of each state.
for at, block in enumerate(STATES):
    met = [term for term in TERMS if DEFINED_AT.get(term, 99) <= at]
    body = without_names(" ".join(literals(block)), met)
    early = [term for term in TERMS
             if DEFINED_AT.get(term, 99) > at and
             re.search(rf"\b{re.escape(term)}", body)]
    check(f"state {at + 1} uses no term defined after it", not early,
          f"uses {early}")


print("\n=== Instances, without the overclaim =================================")

# APL-TEC-07. This is the single easiest sentence in this activity to write
# and get wrong, so the design words for it are absent from the learner copy
# altogether rather than merely used carefully.
FORBIDDEN = ["high availability", "highly available", "failover", "fail over",
             "load balanc", "availability zone", "resilien", "redundan",
             "fault toleran", "disaster recovery", "stays up", "uptime",
             "autoscal", "scale out", "scales out"]
for phrase in FORBIDDEN:
    check(f"no learner copy says {phrase!r}", phrase not in lower)

# The two readings the activity has to REFUSE are said plainly, because a
# refusal of something unsaid teaches nothing. Each of them may appear only as
# an answer the activity rejects or as a statement the view does not settle.
REFUSED = {
    "carries on serving": ["choice-one-stops"],
    "keeps working if one": ["stm-one-stops"],
    "doing the work and the other is a spare": ["choice-b-spare"],
}
for phrase, homes in REFUSED.items():
    holders = [text for text in literals(copy_code) if phrase in text]
    check(f"{phrase!r} is offered exactly once, as a reading to refuse",
          len(holders) == 1, f"{holders}")
    for home in homes:
        check(f"and it is the one at {home}",
              re.search(re.escape(home) + r'"?\s*[:,]', copy_code) is not None)

check("the refusals say what a deployment view cannot carry",
      "no deployment view carries behaviour" in learner_text and
      "how requests are divided" in learner_text)
check("the instance definition keeps the component and the copy apart",
      any(t.startswith("One running copy") and "One component" in t
          for t in DEF_TEXT), f"{DEF_TEXT}")
check("and the limit on a count is taught after the learner answers, not "
      "asserted before",
      "Placement, and only placement" in learner_text and
      "Two instances means two instances" in learner_text)

# APL-INT-05, on the one state where the demonstration sits closest to the
# question it precedes. What the worked example says must not be the answer.
INSTANCE_STATE = [block for block in STATES
                  if "How many copies are running?" in block]
check("the state that asks about instances is found", len(INSTANCE_STATE) == 1)
if INSTANCE_STATE:
    worked = blocks_for("worked", INSTANCE_STATE[0])
    worked_text = " ".join(literals(worked[0])) if worked else ""
    fitting = "Only where the two copies are deployed, and how many there are."
    check("the demonstration does not state the answer to the question after it",
          "how many" not in worked_text.lower() and
          "where they are" not in worked_text.lower() and
          fitting not in worked_text, worked_text)
    check("it demonstrates how a component in two places is read instead",
          "marks every box drawn for it" in worked_text, worked_text)
    check("and the answer that fits is not written anywhere before it is asked",
          learner_text.count(fitting) == 1, f"{learner_text.count(fitting)}")

# APL-OUT-03. The order is authored, so it is the same on every reload; what
# it must not be is the same position twice.
CHOICE_ORDER = []
for block in STATES:
    ids = re.findall(r'id:\s*"(choice-[^"]+)"', block)
    fits = re.findall(r'id:\s*"(choice-[^"]+)",\s*\n\s*correct:\s*true', block)
    if ids and fits:
        CHOICE_ORDER.append(ids.index(fits[0]))
check("both questions have exactly one answer that fits",
      len(CHOICE_ORDER) == 2, f"{CHOICE_ORDER}")
check("and it is not in the same position in both",
      len(set(CHOICE_ORDER)) == len(CHOICE_ORDER), f"{CHOICE_ORDER}")
check("nor first in either of them, where an eye lands by default",
      all(at > 0 for at in CHOICE_ORDER), f"{CHOICE_ORDER}")
check("the order is authored rather than shuffled at run time",
      not re.search(r"sort\(|shuffle|Math\.random", activity_code))


print("\n=== What the views do not settle ====================================")

STATEMENTS = blocks_for("statements", copy_code)
STATEMENT_BLOCK = max(STATEMENTS, key=len) if STATEMENTS else ""
SHOWN = re.findall(r'id:\s*"(stm-[^"]+)"(.*?)(?=id:\s*"stm-|\Z)',
                   copy_code.split("statements: [", 1)[1], re.S) \
    if "statements: [" in copy_code else []
SUPPORTED = [i for i, body in SHOWN if re.search(r"shown:\s*true", body)]
UNSUPPORTED = [i for i, body in SHOWN if re.search(r"shown:\s*false", body)]

check("six statements are offered", len(SHOWN) == 6, f"{len(SHOWN)}")
check("and they are not all of one kind",
      len(SUPPORTED) == 3 and len(UNSUPPORTED) == 3,
      f"{SUPPORTED} / {UNSUPPORTED}")

# THE CHECKER DELIBERATELY CANNOT VALIDATE THIS LIST, so it is validated here,
# against the declaration the activity actually renders.
#
# Each supported statement names a relationship the view records. Each
# unsupported one turns on a property the schema has no field for — and the
# proof of that is the field list itself: a node carries an id, a name, a
# kind, a type and a parent, and nothing else. There is nowhere for a
# schedule, a behaviour under failure or the contents of a store to live.
FIELDS_USED = set()
for ident, body in ENTITY_RE.findall(copy_code):
    FIELDS_USED |= {m for m in re.findall(r"\b([a-zA-Z]+)\s*:", body)}
check("a declared box carries only an id, a name, a kind, a type and a place",
      FIELDS_USED <= {"id", "name", "kind", "type", "in", "from", "to", "of"},
      f"{FIELDS_USED}")

check("the Booking website is inside the Web server, so that is readable",
      NODES["node-a-site"]["in"] == "node-a-web-vm")
check("the database and the report builder are in different runtimes",
      NODES["node-a-db"]["in"] != NODES["node-a-report"]["in"] and
      NODES["node-a-db"]["in"] not in ancestors("node-a-report"))
check("a connection is drawn between the report builder and the database",
      any({c["from"], c["to"]} == {"node-a-report", "node-a-db"}
          for c in CONNECTIONS.values()))

for ident, body in SHOWN:
    if ident in SUPPORTED:
        continue
    missing = re.search(r'missing:\s*"([^"]+)"', body)
    check(f"{ident} says which property the view cannot carry",
          missing is not None, "no `missing` declared")
check("the three unsupported readings are a schedule, a behaviour and "
      "the contents of a store",
      sorted(re.findall(r'missing:\s*"([^"]+)"', copy_code)) ==
      ["behaviour", "contents", "schedule"],
      f"{re.findall(chr(39) + 'missing' + chr(39), copy_code)}")

# Nothing in the declared views could settle any of the three, which is the
# claim the copy makes and the one worth proving.
# A name may suggest any of the three — "Nightly export job" is exactly that
# trap, on purpose — and a name is not a field. What matters is that the
# suggestion lives only in a name, so nothing the view RECORDS could settle it.
SCHEDULE_RE = re.compile(r"nightly|overnight|hourly|daily|every \d", re.I)
named = [ident for ident, fields in NODES.items()
         if SCHEDULE_RE.search(fields.get("name", ""))]
elsewhere = [ident for ident, fields in NODES.items()
             if any(SCHEDULE_RE.search(value)
                    for key, value in fields.items() if key != "name")]
check("a schedule is only ever suggested by a box name",
      named and not elsewhere, f"{elsewhere}")
check("and no box records what a store holds",
      not any("record of" in v.lower() or "all bookings" in v.lower()
              for fields in NODES.values() for v in fields.values()))

check("the recap separates how to read one from what it does not settle",
      "readTitle:" in copy_code and "limitsTitle:" in copy_code and
      len(re.findall(r'"[^"]{10,}"', copy_code.split("limitLines: [", 1)[1]
                     .split("]", 1)[0])) >= 3)


print("\n=== Reading, not designing ==========================================")

# APL-TEC-11. Placement as a decision belongs to Activity 9.
for phrase in ["which is better", "a better", "the best", "best practice",
               "you should deploy", "should run in", "would you deploy",
               "improve this", "recommend"]:
    check(f"the learner is never asked about {phrase!r}", phrase not in lower)
check("and the recap says judging an arrangement is a different question",
      "different question" in learner_text)


print("\n=== The deferred subjects stay deferred =============================")

for word in ["kubernetes", "pod", "cluster", "availability zone", "region",
             "subnet", "firewall", "serverless", "orchestrat", "pipeline",
             "load balancer", "routing"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))

# APL-TEC-12. Named categories only: the views stay correct if any vendor
# renames anything tomorrow.
for product in ["aws", "azure", "amazon", "google cloud", "gcp", "docker",
                "vmware", "oracle", "postgres", "mysql", "sql server",
                "lambda", "nginx", "apache", "heroku", "s3", "ec2", "rds"]:
    check(f"no product named: {product!r}",
          not re.search(rf"\b{re.escape(product)}\b", lower))
check("every runtime is named by its category",
      all(NODES[i]["type"] in ("environment", "software", "server",
                               "virtual machine", "container",
                               "managed service")
          for i in NODES), f"{ {NODES[i]['type'] for i in NODES} }")


print("\n=== Nothing is scored ===============================================")

for word in ["score", "you got", "well done", "congratulations", "points",
             "out of 6", "your mark"]:
    check(f"nothing says {word!r}", word not in lower)
check("no total is computed anywhere in the behaviour",
      not re.search(r"\bscore\b|\bcorrectCount\b|\btally\b", activity_code))
check("a settled statement is recorded in words rather than as a mark",
      "settledShown:" in copy_code and "settledNotShown:" in copy_code)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

# APL-INT-04. The header has to say what the representation is for, and which
# of the five existing mechanics were rejected and why.
for mechanic in ["estate diagram", "comparison", "trace", "workbench",
                 "swimlane"]:
    check(f"the header of activity.html records rejecting the {mechanic}",
          mechanic in html.lower())
check("and it says why nested boxes were chosen instead",
      "by POSITION" in html or "by position" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "WHY NESTED BOXES" in activity_raw and
      "Rejected:" in activity_raw)
check("including why no connector lines are drawn",
      "connector" in html.lower() and "connector" in activity_raw.lower())


print("\n=== Read without colour, and without a pointer =======================")

# APL-ACC-01. The kind of every box is a word before it is anything else.
check("the three kinds are words on the box",
      re.search(r'kindWords:\s*\{[^}]*environment:\s*"Environment"',
                copy_code, re.S) is not None)
check("and every selection mark is a word too",
      all(word in copy_code for word in
          ['selected: "Selected"', 'contains: "Contains it"',
           'endOne: "One end"', 'endTwo: "The other end"',
           'shown: "Shown for you"']))
check("the kinds are drawn with different border styles as well as words",
      re.search(r'\.node\[data-kind="environment"\]\s*\{[^}]*border-style:\s*dashed',
                css, re.S) is not None and
      re.search(r'\.node\[data-kind="software"\]\s*\{[^}]*border-left-width',
                css, re.S) is not None)
check("a contained box and a selected one differ in more than colour",
      re.search(r'data-mark="contains"\]\s*>\s*\.node__self\s*\{[^}]*'
                r'outline-style:\s*dashed', css, re.S) is not None)
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css)
check("everything selectable is a real button",
      'button.type = "button"' in activity_code and
      "createElement(\"button\")" in activity_code)
check("nothing is ever disabled",
      ".disabled = true" not in activity_code and
      'setAttribute("disabled"' not in activity_code)
check("nothing depends on hover or on a drag",
      "mousedown" not in activity_code and "dragstart" not in activity_code and
      "mousemove" not in activity_code)


print("\n=== The layout, and the text equivalent =============================")

check("the view scrolls inside its own frame",
      re.search(r"\.xray__scroll\s*\{[^}]*overflow-x:\s*auto", css, re.S)
      is not None)
check("nothing in the view is given a fixed width",
      re.search(r"\.(?:node|xray__nodes|links)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|rem|em|ch|vw)",
                css, re.S) is None,
      "a fixed width is what overflows a narrow screen")
check("and everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="read-the-deployment-diagram"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.xray-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.xray-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("containment is nested lists, so it reads in order without a stylesheet",
      'createElement("ol")' in activity_code and
      "childBoxes" in activity_code)
check("and each box says which box it runs inside",
      "COPY.insideReading(nameOf(where))" in activity_code and
      "visually-hidden" in activity_code)
check("the arrow between two connected names has a text equivalent",
      'setAttribute("aria-hidden", "true")' in activity_code and
      "COPY.linkReading" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== One step at a time ==============================================")

# From the manual review: the page put too much in front of the learner at
# once, and put the answer to "what did I just select?" below the thing that
# was selected. Both fixes are structural, and both are the kind that erode.

check("the readout is drawn inside the teaching panel",
      html.index('class="readout"') > html.index('class="estate-panel"'),
      "it belongs beside the view, not under it")
check("and it is drawn once, so no second copy of it can drift",
      html.count('class="readout"') == 1, f"{html.count('class=' + chr(34) + 'readout' + chr(34))}")
check("the panel carries it above the task list",
      html.index('class="readout"') < html.index('data-hook="tasks"'))

FOCUS_IDS = [ident for block in re.findall(r"focus:\s*\[([^\]]*)\]", copy_code)
             for ident in re.findall(r'"([^"]+)"', block)]
check("every box a state narrows to is a box that exists",
      all(ident in NODES for ident in FOCUS_IDS),
      f"{[i for i in FOCUS_IDS if i not in NODES]}")
check("three states narrow the view, and the rest do not",
      len(re.findall(r"\n      focus:", copy_code)) == 3,
      f"{len(re.findall(chr(10) + '      focus:', copy_code))}")
check("and the narrowing is declared as data rather than decided in code",
      "focus:" in copy_code and "state().focus" in activity_code)

# THE NARROWING IS AN EMPHASIS, NOT A REMOVAL. Three separate ways it could
# quietly become one, each closed here.
FOCUS_RULES = re.findall(r'\.node\[data-focus="off"\][^{]*\{([^}]*)\}', css)
check("a quietened box is styled at all", len(FOCUS_RULES) >= 2,
      f"{len(FOCUS_RULES)}")
check("it is never hidden and never taken out of the flow",
      not any(re.search(r"display:\s*none|visibility:\s*hidden", rule)
              for rule in FOCUS_RULES))
# APL-ACC-01. Opacity takes text below its measured contrast, and the contrast
# of this page is checked rather than hoped for.
check("it is quietened with a checked token rather than with opacity",
      not any("opacity" in rule for rule in FOCUS_RULES[:2]) and
      any("--colour-text-muted" in rule for rule in FOCUS_RULES),
      f"{FOCUS_RULES}")
check("and its border style is untouched, so its kind survives the step",
      not any(re.search(r"border(?:-\w+)?-style:", rule)
              for rule in FOCUS_RULES))
check("the copy says the quiet boxes are still there and still answer",
      "focusNote:" in copy_code and
      "still answer a click" in learner_text)
check("nothing in the view is ever disabled to narrow it",
      "data-focus" in activity_code and
      ".disabled = true" not in activity_code)

# The connection list is the one thing a step puts away entirely, and only
# where no reading asked for is a connection.
check("the connection list is declared per state rather than always drawn",
      len(re.findall(r"\n      connections:\s*true", copy_code)) == 4,
      f"{len(re.findall(chr(10) + '      connections:' + ' true', copy_code))}")
check("and the statements state keeps it, because one statement is about one",
      re.search(r"What this view does not settle(?:.|\n)*?connections:\s*true",
                copy_code) is not None)

# The key. A key to the drawing convention only: it names no box and makes no
# claim about any estate, which is what keeps it one line rather than a
# paragraph restating the view.
check("a key names the three kinds and what each edge is",
      "key: {" in copy_code and
      all(word in copy_code for word in
          ['"Environment", note: "dashed edge"',
           '"Runtime", note: "solid edge"',
           '"Software", note: "thick left edge"']))
check("and it names no box on any view",
      not any(fields.get("name", "") in
              " ".join(re.findall(r'note:\s*"([^"]*)"', copy_code))
              for fields in NODES.values() if fields.get("name")))


# A DEMONSTRATION MUST NOT STRAND THE LEARNER. Pressing it hides the control
# that was pressed and draws the reading that follows — which took the
# keyboard focus to the body and, on the state whose reading is a choice in
# the panel, put that choice below the fold under a readout that had just
# grown. Neither is visible to a test that presses controls by selector.
check("a demonstration sends the learner to the reading it set up",
      "function focusWork()" in activity_code and
      re.search(r"checkTasks\(\);\s*(?:/\*(?:.|\n)*?\*/\s*)?"
                r"if \(!complete\) \{ focusWork\(\); \}", activity_code)
      is not None)
check("the reading is a place the activity can send them to",
      re.search(r'data-hook="tasks-title"[^>]*\n?[^>]*tabindex="-1"', html)
      is not None)
check("and a question in the panel is centred rather than left to a focus "
      "scroll, which aligns to the nearest edge and hides the rest of it",
      re.search(r'scrollIntoView\(\{ block: "center" \}\)', activity_code)
      is not None)
check("nothing is scrolled where the reading is a selection on the view",
      re.search(r"if \(!choice\) \{\s*tasksTitle\.focus\(\);", activity_code)
      is not None)


print("\n=== Asking looks different from explaining ==========================")

# From the manual review: the panel reads as explanation, so the point where
# it starts asking was read past. One treatment marks every block that asks,
# and what has to hold is that nothing else wears it — the second marker on a
# block that wants nothing is what teaches a learner to ignore the first.
ASKING = re.findall(r'class="([^"]*\btask-block\b[^"]*)"', html)
check("one reusable treatment marks the blocks that ask",
      len([c for c in ASKING if "task-block__label" not in c]) == 3,
      f"{ASKING}")
check("and it is the three places the learner acts",
      all(f'class="{name} task-block"' in html
          for name in ("tasks", "statements", "own-work")),
      "the panel's reading, the six statements, the three closing lines")
check("every one of them carries the marker word",
      html.count('class="task-block__label"') +
      html.count("task-block__label\"") >= 3)

# APL-ACC-01. The word is the carrier; the edge is a second copy of it.
check("the marker is a word before it is anything else",
      re.search(r'tasks:\s*\{(?:.|\n)*?title:\s*"Task"', copy_code)
      is not None and "titleMany:" in copy_code)
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)
check("it is not a warning tone, because nothing has gone wrong",
      re.search(r"\.task-block\s*\{[^}]*--tone-", css, re.S) is None)
check("forced colours keeps both carriers",
      re.search(r"\.task-block\s*\{\s*border-color:\s*CanvasText;\s*"
                r"border-left-color:\s*Highlight", css, re.S) is not None)

# THE ACCENT EDGE IS RESERVED. A block that only explains may not wear one,
# or the treatment stops meaning anything. This is the rule that erodes.
CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    """Every rule body whose selector list names this class."""
    return [body for selector, body in CSS_RULES
            if re.search(rf"\.{re.escape(name)}\b", selector)]


EXPLAINING = ["readout", "principle", "objectives", "xray__focus",
              "key-terms", "reading", "recap"]
for name in EXPLAINING:
    bodies = styled_by(name)
    check(f"{name} is styled at all, so this is checking something",
          len(bodies) > 0, "no rule names it")
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", body)
                  for body in bodies),
          f"{[b[:60] for b in bodies if 'colour-accent' in b]}")

check("the answer controls sit inside the block that asks for them",
      re.search(r'class="tasks task-block"(?:.|\n)*?'
                r'data-hook="choices"(?:.|\n)*?</section>', html) is not None)
check("and a task instruction stays short",
      all(len(strip_markers(re.sub(r'"\s*\+\s*\n?\s*"', "", text))
              .strip().strip('"').split()) <= 14
          for text in TASK_TEXTS),
      f"{[t for t in TASK_TEXTS if len(t.split()) > 14]}")


print("\n=== The three lines answer while they are typed =====================")

# The last task read as inert: it took what was typed and showed nothing.
check("each field says whether it is in the note",
      "fieldSaved:" in copy_code and "fieldEmpty:" in copy_code and
      "data-own-state" in activity_code)
check("a running count says how many lines are",
      "lineCount:" in copy_code and "own-summary" in activity_code)
check("and the note's own lines are drawn as they are written",
      "previewTitle:" in copy_code and "own-preview-list" in activity_code)
check("the preview and the note are built from one function, so the two "
      "cannot disagree",
      activity_code.count("function ownLines()") == 1 and
      "ownLines().map(" in activity_code and
      "var lines = ownLines();" in activity_code)
check("what is typed is in the note without any control being pressed",
      re.search(r'input\.addEventListener\("input",\s*function \(\) \{\s*'
                r'written\[field\.id\] = input\.value;', activity_code)
      is not None)
check("so the control beside them is a route to the note, not a save",
      "own-go" in activity_code and
      re.search(r'ownGo\.addEventListener(?:.|\n)*?written\[', activity_code)
      is None)
check("and it says what will be there on arrival",
      "confirmed:" in copy_code and "in the note below" in learner_text)
check("the learner is told where the lines are kept",
      "Nothing is sent anywhere" in learner_text)
OWN_BLOCK = blocks_for("ownWork", copy_code)
check("nothing they typed is checked, scored or corrected",
      OWN_BLOCK and
      not re.search(r"\bcorrect\b|\bscore\b|\bvalid|\brequired\b",
                    OWN_BLOCK[0]),
      f"{OWN_BLOCK[:1]}")


print("\n=== The note the learner takes away =================================")

check("the metadata declares an artefact", "artefact" in meta and
      meta["artefact"].get("name"))
check("and says the note carries the learner's own reading",
      "learner" in meta["artefact"]["description"].lower() and
      "did not produce" in meta["artefact"]["description"])
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("its not-ready state says what is missing",
      "Work through to the recap first" in learner_text)
check("only what the learner selected themselves is recorded",
      'if (selection.source === "learner") { record(); }' in activity_code)
check("and the note says what it is a simplification of",
      "artefactNote:" in copy_code and
      "invented examples, simplified" in learner_text)
check("the simplification is on the page as well as in the note",
      "viewNote:" in copy_code and "An invented estate" in learner_text)


print("\n=== Nothing simulated, nothing measured =============================")

check("modelNotes records what is simplified",
      "modelNotes" in meta and "simplified" in meta["modelNotes"])
check("and says nothing here is measured",
      "nothing is measured" in meta["modelNotes"].lower())
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval", activity_code))
check("accessibilityNotes covers colour, the keyboard and the narrow width",
      all(word in meta["accessibilityNotes"].lower()
          for word in ["colour", "keyboard", "320px"]))


print("\n=== Teaching notes ==================================================")

for heading in ["Intended level", "Objectives", "Duration", "Preparation",
                "How to run it from the front", "The prediction question",
                "Activity sequence", "Debrief questions",
                "Likely misconceptions", "Limitations", "Accessibility notes",
                "Optional extension",
                "Reference values a facilitator can verify"]:
    check(f"the teaching notes carry: {heading}", f"## {heading}" in notes)
check("they say the views are not a simulation",
      "nothing here is simulated" in notes.lower())
check("they name the instance overclaim as the one to watch for",
      "two instances means it stays up" in notes.lower())
check("and they send design decisions to the activity that owns them",
      "where does it run" in notes.lower())
check("no facilitator material is on the learner page",
      "from the front" not in lower and "debrief" not in lower)


print("\n=== The activity, run ===============================================")

# What the source cannot show: that selecting a box marks everything that
# contains it, that a containment path is complete for every component in
# every view, that a traced connection reports both ends and both places, and
# that reset twice gives the same page.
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

# This activity hides controls by state, so the cascade matters: a control
# hidden by attribute that an author `display` rule still renders would pass
# every assertion above. It skips when no browser is installed — see
# scripts/browser-smoke.py and docs/automated-loop.md.
SMOKE = REPO / "scripts" / "browser-smoke.py"
PAGE = ACTIVITY / "index.html"

opening = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--visible", '[data-hook="view-title"]',
     "--visible", '[data-hook="nodes"]',
     "--visible", '[data-hook="links"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--visible", '[data-hook="objectives"]',
     "--hidden", '[data-hook="emphasis"]',
     "--hidden", '[data-hook="tasks"]',
     "--hidden", '[data-hook="statements"]',
     "--hidden", '[data-hook="key-terms"]',
     "--hidden", '[data-hook="reading"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="feedback"]',
     "--hidden", '[data-hook="principle"]',
     "--hidden", '[data-hook="hint"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "input[disabled]",
     "--forbid", "fieldset[disabled]",
     "--forbid", "[data-choice]",
     "--forbid", ".statement",
     "--forbid", ".task",
     "--present", ".node", "--count", "12",
     "--present", ".link", "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in opening.stdout:
    print("  SKIP  browser smoke test (no browser found — the cascade is "
          "unchecked here)")
else:
    check("the opening state renders as intended in a real browser",
          opening.returncode == 0, opening.stdout.strip())
    for line in opening.stdout.strip().splitlines():
        print("      " + line.strip())

# THE NARROW ONE. Four levels of nesting inside a 320px viewport is the one
# place this representation could push the page sideways, and the whole view
# is on screen from the first state, so nothing has to be pressed to expose
# it. One limit worth stating rather than glossing: the engine's headless
# window floors at about 500 CSS px, so this exercises the same single-column
# regime the layout enters below 62rem rather than 320 exactly, and 320px
# itself is a manual check.
narrow = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--present", ".node", "--count", "12"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the whole view on a narrow screen does not push the page sideways",
          narrow.returncode == 0, narrow.stdout.strip())
    for line in narrow.stdout.strip().splitlines():
        print("      " + line.strip())

# THE WIDE ONE, with a selection made, so the marks, the readout and the path
# list are all drawn when the width is measured.
wide = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "1400", "--no-overflow", "--settle-ms", "900",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--click", '[data-node="node-a-report"] .node__self',
     "--visible", '[data-hook="readout-body"]',
     "--visible", '[data-hook="tasks"]',
     "--visible", '[data-hook="key-terms"]',
     "--present", ".readout__path", "--count", "1",
     "--present", '[data-mark="contains"]', "--count", "3",
     "--present", '[data-mark="learner"]', "--count", "1"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("a selection on a wide screen draws the path and does not overflow",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
