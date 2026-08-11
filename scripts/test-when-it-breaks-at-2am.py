#!/usr/bin/env python3
"""Regression tests for the teaching shape of When it breaks at 2am.

    python scripts/test-when-it-breaks-at-2am.py

check-scenario.py already proves the incident-evidence console is coherent:
service, incident, metric and request ids are unique, every chain names
declared services, every fault names a service inside its own chain and
begins after the first minute, every metric declares whether it moves, every
incident has a request before and after the fault, correlation ids are
unique, and every hop outcome the derivation can reach has a word and a
meaning written for it. The headless run derives all three panes a second
time. These tests hold the INSTRUCTIONAL and TECHNICAL decisions in place:

  * the three sources are kept apart, and none is ranked above another;
  * an investigation narrows, and the panes open in that order;
  * slow-not-broken is shown rather than warned about;
  * log volume is experienced before a correlation ID is offered;
  * an estate without correlation IDs is answered, not lamented;
  * the rename test holds: no observability product or query language;
  * the trace is NOT the latency waterfall of the previous activity;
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
ACTIVITY = (REPO / "domains" / "reliability" / "activities" /
            "when-it-breaks-at-2am")
HEADLESS = REPO / "scripts" / "test-when-it-breaks-at-2am-run.js"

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

STATE_REGION = bracketed("states: [", copy_code) if "states: [" in copy_code else ""
STATES = [b for b in re.split(r"\n    \{\n", STATE_REGION) if "title:" in b]

CONSOLE_REGION = copy_code[:copy_code.index("\n  title:")]


def field(block, name):
    found = re.search(rf'\b{name}\s*:\s*"([^"]*)"', block)
    return found.group(1) if found else None


print("\n=== State progression ===============================================")

TITLES = [re.search(r'\n      title:\s*"([^"]*)"', b).group(1)
          for b in STATES if re.search(r'\n      title:\s*"', b)]
check("seven states are defined", len(STATES) == 7, f"found {len(STATES)}")
check("every state has its own title",
      len(TITLES) == len(STATES) == len(set(TITLES)), f"{TITLES}")
for title in TITLES:
    check(f"the title names its own subject: {title!r}",
          not re.match(r"^(?:And|But|So|Now|Then|Also|Next|Again)\b", title)
          and len(title.split()) >= 3)

check("the activity declares its interaction as an incident console",
      meta["scenario"]["type"] == "incident-evidence")
check("it is an advanced activity in the reliability domain",
      meta["difficulty"] == "Advanced" and meta["domain"] == "reliability")
check("and it is not marked published before it is finished",
      meta["status"] == "draft")
check("the estimate matches the brief's twelve to sixteen minutes",
      12 <= meta["estimatedMinutes"] <= 16, f"{meta['estimatedMinutes']}")

WORKED = [at for at, b in enumerate(STATES) if "\n      worked:" in b]
check("exactly one state carries a worked example", len(WORKED) == 1)
check("and it comes before every state that asks for a choice",
      WORKED and all(WORKED[0] < at for at, b in enumerate(STATES)
                     if "\n      tasks:" in b and at != 0))
check("the worked state asks for nothing itself",
      WORKED and "\n      tasks:" not in STATES[WORKED[0]])
check("and the challenge has neither a hint nor a demonstration",
      "\n      hint:" not in STATES[5] and "\n      worked:" not in STATES[5])
check("the worked example is paced by the learner, in three moves",
      len(re.findall(r"\n          \{\n            set:", STATES[1])) == 3)
check("every move of it says what the next press will do",
      STATES[1].count("\n            next:") == 3)
check("the first state opens no evidence pane at all",
      "\n      console: true" not in STATES[0] and
      "\n      sources: true" in STATES[0])


print("\n=== The console =====================================================")

SERVICES = re.findall(r'\bid:\s*"(svc-[^"]+)"', CONSOLE_REGION)
INCIDENTS = re.findall(r'\bid:\s*"(inc-[^"]+)"', CONSOLE_REGION)
METRICS = re.findall(r'\bid:\s*"(met-[^"]+)"', CONSOLE_REGION)
TRACES = re.findall(r'\bid:\s*"(tr-[^"]+)"', CONSOLE_REGION)
BUCKETS = re.findall(r'"(\d\d:\d\d)"',
                     re.search(r"buckets:\s*\[([^\]]*)\]",
                               CONSOLE_REGION).group(1))

check("three incidents, so the learner sees one worked, does one and is "
      "left with one", len(INCIDENTS) == 3, f"{INCIDENTS}")
check("ten one-minute buckets", len(BUCKETS) == 10, f"{BUCKETS}")
check("enough services for three separate chains",
      len(SERVICES) >= 9, f"{len(SERVICES)}")
check("three metrics and four requests on each incident",
      len(METRICS) == 3 * len(INCIDENTS) and len(TRACES) == 4 * len(INCIDENTS),
      f"{len(METRICS)} metrics, {len(TRACES)} requests")

# THE GUARDRAILS THAT MATTER MOST, held in the data rather than in prose.
check("one incident is slow rather than broken",
      copy_code.count('kind: "slow"') == 1)
check("and the others fail outright, so an unreached hop can be shown",
      copy_code.count('kind: "error"') == 2)
check("every incident carries a metric that does not move",
      copy_code.count("moves: false") >= len(INCIDENTS))
check("the slow incident's error metric is zero on both sides",
      re.search(r'id: "met-cases-errors".*?base: 0,\s*\n\s*faulted: 0',
                copy_code, re.S) is not None)
check("one service writes enough lines a minute to be unreadable",
      any(int(v) > 40000 for v in re.findall(r"volume:\s*(\d+)", copy_code)))
check("the activity opts in to a quiet metric, a clean request and a slow "
      "incident",
      all(k in copy_code for k in ("requireQuietMetric: true",
                                   "requireCleanTrace: true",
                                   "requireSlowIncident: true")))

# The panes are computed.
check("no request declares its own hops",
      not re.search(r"\n\s+(?:spans|hops|outcome)\s*:", CONSOLE_REGION))
check("no metric declares its own ten minutes",
      not re.search(r"\n\s+(?:series|values|points)\s*:", CONSOLE_REGION))
check("the metric series is worked out from the fault minute",
      "return metric.moves && at >= inc.fault.from" in
      activity_code.replace("\n", " ").replace("  ", " ") or
      "metric.moves && at >= inc.fault.from" in activity_code)
check("a hop after a failed one is never reached",
      'return { service: serviceId, ms: null, outcome: "unreached", at: at };'
      in activity_code)
check("and after a slow one it is reached as usual",
      'if (inc.fault.kind === "error") {' in activity_code)
check("the fault line is written only at the faulty hop, from its minute",
      "var faulty = serviceId === inc.fault.service &&" in activity_code)
check("a request that failed does not also log that it succeeded",
      'if (!faulty || inc.fault.kind === "slow") {' in activity_code)
check("a hop nobody called has no log lines at all",
      'if (!hop || hop.outcome === "unreached") { return []; }'
      in activity_code)


print("\n=== The panes open as the investigation narrows ======================")

check("the trace pane needs a minute and the log pane needs a hop",
      'if (name === "traces") { return view.window !== null; }'
      in activity_code and
      'if (name === "logs") { return view.span !== null; }' in activity_code)
check("the challenge opens nothing until a question has been answered",
      "if (state().challenge && !openPanes[name]) { return false; }"
      in activity_code)
check("and only the source that answers it opens a pane",
      "if (name === ask.answer) { openPanes[name] = true; }" in activity_code)
check("a source that does not answer it explains itself instead",
      "block(feedback, { body: [ask.why[name]] }," in activity_code)
check("opening a different request shuts the log again",
      re.search(r"function selectTrace[^}]*view\.logMode = \"none\";",
                activity_code, re.S) is not None)
check("a pane with nothing to show is emptied as well as hidden",
      activity_code.count("clear(logViews); clear(logLines);") == 1 and
      activity_code.count("clear(tracesList); clear(hopsList);") >= 1)


print("\n=== The guardrails ===================================================")

check("no source is ranked above the others",
      "nothing is ranked here" in lower)
check("the question decides the source, not the other way round",
      "the question you are holding" in lower)
check("what a metric cannot say is stated",
      "a metric cannot tell you which request failed" in lower)
check("what a trace cannot say is stated",
      "a trace cannot tell you why a hop behaved" in lower)
check("what a log cannot say is stated",
      "unreadable until you have narrowed it" in lower)
check("slow is distinguished from broken",
      "slow is not broken" in lower)
check("an estate with no correlation id is answered rather than lamented",
      "many estates do not pass one between services" in lower and
      "a minute of one service is a far smaller haystack" in lower)
check("a single trace is not treated as a pattern",
      "on its own it could be the unlucky one" in lower)
check("the slowest hop is not asserted to be the cause",
      "was queueing for connections; something else may have taken them"
      in lower)
check("an empty log is not read as a clean bill of health",
      "an empty log here means nothing" in lower)
check("the alert is not treated as naming the fault",
      "the alert named a symptom two hops away" in lower)
# The rename test: no product, agent or query language in the learner copy.
for word in ["prometheus", "grafana", "datadog", "splunk", "elastic",
             "kibana", "jaeger", "opentelemetry", "otel", "new relic",
             "cloudwatch", "promql", "dashboard as code", "agent daemon"]:
    check(f"{word!r} is not in the learner copy",
          not re.search(rf"\b{re.escape(word)}", lower))
check("no source is recommended in general",
      not re.search(r"\b(?:always start with|never open the logs|"
                    r"traces are better)\b", lower))


print("\n=== The vocabulary ===================================================")

TERMS = ["alert", "metric", "trace", "log", "correlationId", "runbook"]
GLOSSARY = copy_code.split("glossary: {", 1)[1] if "glossary: {" in copy_code else ""
for term in TERMS:
    check(f"{term!r} has a definition", f"\n    {term}: {{" in GLOSSARY)
DEFS = [re.sub(r'"\s*\+\s*\n?\s*"', "", d).strip().strip('"')
        for d in re.findall(r'definition:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)',
                            GLOSSARY)]
check("every term is defined", len(DEFS) == len(TERMS), f"{len(DEFS)}")
for text in DEFS:
    parts = [s for s in re.split(r"(?<=[.?!])\s+", text.strip()) if s]
    check(f"the definition is at most two sentences: {text[:34]!r}",
          len(parts) <= 2, f"{len(parts)} sentences")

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

CHALLENGE_TASKS = re.findall(
    r'\n          text:\s*((?:\s*"(?:[^"\\]|\\.)*"\s*\+?)+)', STATES[5])
SOURCE_WORDS = ["metrics", "traces", "logs"]
check("no task on the challenge names the source for the learner",
      not any(re.search(rf"\b{word}\b", t.lower())
              for t in CHALLENGE_TASKS for word in SOURCE_WORDS),
      f"{CHALLENGE_TASKS}")
check("and its body does not name the failing service either",
      "search indexer" not in
      " ".join(literals(STATES[5].split("tasks:")[0])).lower())
check("the order of the retrieval options is authored, not shuffled",
      not re.search(r"shuffle|Math\.random", activity_code) and
      "COPY.retrieval.items.forEach" in activity_code)
FITS = [len(re.findall(r"fits:\s*true", b))
        for b in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]]
check("each retrieval item has exactly one option that fits",
      FITS and all(n == 1 for n in FITS), f"{FITS}")
check("four retrieval items", len(FITS) == 4, f"{len(FITS)}")
# Varied deterministic answer positions.
POSITIONS = []
for chunk in re.split(r'\n      \{\n        id: "ret-', copy_code)[1:]:
    options = re.findall(r"fits:\s*(true|false)", chunk)
    POSITIONS.append(options.index("true") + 1)
check("the answer is not always in the same place",
      len(set(POSITIONS)) >= 2, f"{POSITIONS}")


print("\n=== Asking looks different from explaining ===========================")

ASKING = re.findall(r'class="([^"]*\btask-block\b[^"]*)"', html)
check("one reusable treatment marks the blocks that ask",
      len([c for c in ASKING if "task-block__label" not in c]) == 4, f"{ASKING}")
check("and it is the four places the learner acts",
      all(f'{n} task-block"' in html
          for n in ("evidence", "tasks", "retrieval", "own-work")))
check("the treatment is an edge and a border, not a fill",
      re.search(r"\.task-block\s*\{[^}]*border-left:\s*4px solid "
                r"var\(--colour-accent\)", css, re.S) is not None and
      re.search(r"\.task-block\s*\{[^}]*background", css, re.S) is None)

CSS_RULES = re.findall(r"([^{}]+)\{([^{}]*)\}", css)


def styled_by(name):
    return [b for s, b in CSS_RULES if re.search(rf"\.{re.escape(name)}\b", s)]


for name in ["readout", "principle", "objectives", "found", "key-terms",
             "recap", "pane", "chart", "bucket", "hop", "log", "alert",
             "source"]:
    bodies = styled_by(name)
    check(f"{name} is styled at all", len(bodies) > 0)
    check(f"{name} explains, so it carries no accent edge",
          not any(re.search(r"border-left[^;]*--colour-accent", b)
                  for b in bodies))


print("\n=== Read without colour, and without a pointer =======================")

check("a hop says what it did in words",
      'ok: "Answered"' in copy_code and 'error: "Failed"' in copy_code and
      'slow: "Answered, late"' in copy_code and
      'unreached: "Not reached"' in copy_code)
check("and what that means is a sentence, not a mark",
      "outcomeWhy: {" in copy_code and
      "COPY.outcomeWhy[hop.outcome]" in activity_code)
check("the selected minute is named in a sentence under the chart",
      'windowIs: function (time)' in copy_code and
      "chartWindow.textContent" in activity_code)
check("the log line that answers the question says so in words",
      'logKey: "The line that answers it"' in copy_code and
      'span(item, "log__mark", COPY.board.logKey)' in activity_code)
check("a hop that was never reached is drawn differently as well as named",
      re.search(r'\.hop\[data-outcome="unreached"\] \.hop__track\s*\{'
                r"[^}]*border-style:\s*dotted", css, re.S) is not None)
check("a failed hop's bar is hatched as well as labelled",
      re.search(r'\.hop\[data-outcome="error"\] \.hop__bar\s*\{'
                r"[^}]*repeating-linear-gradient", css, re.S) is not None)
check("every bar carries its own figure beside it",
      'span(button, "bucket__value", figure(value));' in activity_code and
      'span(button, "hop__ms"' in activity_code)
check("what is chosen is marked to assistive technology, not only drawn",
      activity_code.count('setAttribute("aria-pressed"') >= 5)
check("every selection mark is a word",
      'selected: "Selected"' in copy_code and 'shown: "Shown for you"'
      in copy_code)
check("forced colours redraws what a tint was carrying",
      "forced-colors: active" in css)
check("everything actionable is a real button",
      'button.type = "button"' in activity_code)
check("nothing is ever disabled",
      ".disabled = true" not in activity_code and
      'setAttribute("disabled"' not in activity_code)
check("a pane with no job on the current state is absent instead",
      "paneMetrics.hidden = true;" in activity_code and
      "paneTraces.hidden = true;" in activity_code and
      "paneLogs.hidden = true;" in activity_code and
      "evidence.hidden = true;" in activity_code)
check("reduced motion has a home, and there is no staged motion to lose",
      "prefers-reduced-motion: reduce" in css and
      "setTimeout" not in activity_code and
      "setInterval" not in activity_code)
check("the activity asks the builders for the defined-term component",
      "data-term-tips" in html)
check("and for the artefact component", "data-artefact-export" in html)


print("\n=== The console is content, not a drawing ============================")

BOARD = html[html.index('class="board"'):html.index('class="found"')]
check("nothing on the console is hidden from assistive technology",
      "aria-hidden" not in BOARD, BOARD[:200])
check("and there is no SVG anywhere in the activity",
      "<svg" not in html and "createElementNS" not in activity_code)
check("the chart is a list, and every minute on it is a control",
      '<ol class="chart" data-hook="chart">' in html and
      'button.className = "bucket__self"' in activity_code)
check("no part of the console is hidden at any width",
      re.search(r"\.(?:chart|bucket|hop|log|pane|trace)[^{]*\{[^}]*"
                r"display:\s*none", css, re.S) is None)
check("the chart is re-laid out at narrow widths rather than withdrawn",
      re.search(r"@media \(min-width: 44rem\)", css) is not None and
      re.search(r"\.bucket__bar\s*\{[^}]*width:\s*var\(--bar\)", css, re.S)
      is not None and
      re.search(r"\.bucket__bar\s*\{[^}]*height:\s*var\(--bar\)", css, re.S)
      is not None)
check("accessibilityNotes records that nothing is withdrawn on a narrow "
      "screen",
      "no part of the console is display:none at any width"
      in meta["accessibilityNotes"])


print("\n=== The layout ========================================================")

check("nothing on the console is given a fixed pixel width",
      re.search(r"\.(?:chart|bucket|hop|trace|pane)[^{]*\{[^}]*[^-]width:"
                r"\s*\d+(?:\.\d+)?(?:px|vw)", css, re.S) is None)
check("everything hidden by attribute is beyond any author display rule",
      re.search(r'\[data-activity="when-it-breaks-at-2am"\] '
                r"\[hidden\]\[hidden\]", css) is not None)
check("every grid child is allowed to shrink",
      re.search(r"\.board-layout\s*>\s*\*\s*\{[^}]*min-width:\s*0", css, re.S)
      is not None)
check("the layout is one column until there is room for two",
      re.search(r"\.board-layout\s*\{[^}]*grid-template-columns:\s*1fr",
                css, re.S) is not None)
check("the readout is drawn inside the teaching panel, beside the console",
      html.index('class="readout"') > html.index('class="estate-panel"') and
      html.count('class="readout"') == 1)


print("\n=== The mechanic was chosen, and the reasoning is recorded ===========")

for mechanic in ["latency waterfall", "single dashboard",
                 "query language", "animated request"]:
    check(f"the header of activity.html records rejecting {mechanic}",
          mechanic in html.lower())
check("and says why the trace is hops rather than nested bars",
      "nesting is deliberately absent" in html.lower())
check("the shorter form of the reasoning is in activity.js",
      "THE ONE COMPUTED THING, DERIVED FROM ONE FAULT" in activity_raw and
      "THE PANES OPEN AS THE INVESTIGATION NARROWS" in activity_raw)


print("\n=== The note, and nothing scored =====================================")

check("the metadata declares an artefact", meta["artefact"].get("name"))
check("and says the note carries only the learner's own work",
      "learner did not produce" in meta["artefact"]["description"].lower())
check("the note is not ready before the recap",
      "if (!finished()) {" in activity_code and
      "COPY.artefactNotReady" in activity_code)
check("the incident that was worked for them is never recorded",
      "if (!inc || !state().console || state().worked) { return; }"
      in activity_code)
check("and only an incident taken to a service and a minute is",
      "if (view.window !== inc.fault.from) { return; }" in activity_code and
      "if (view.span !== inc.fault.service) { return; }" in activity_code)
check("the note says what it is a simplification of",
      "invented example, simplified" in lower)
check("modelNotes says nothing here is measured",
      "nothing here is measured" in meta["modelNotes"].lower())
check("and records the deliberate simplifications",
      "Sampling is absent" in meta["modelNotes"] and
      "Retention, cost and cardinality are absent" in meta["modelNotes"] and
      "exactly one cause" in meta["modelNotes"])
check("and records that no vendor is named",
      "no observability product" in meta["modelNotes"].lower())
check("no timing, no randomness and no model in the behaviour",
      not re.search(r"Math\.random|Date\.now|setInterval|setTimeout",
                    activity_code))
for word in ["score", "you got", "well done", "congratulations", "out of 4"]:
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
check("they say nothing here is measured",
      "nothing here is measured" in notes.lower())
check("they name logs-are-the-real-evidence as one to watch for",
      "logs are the real evidence" in notes.lower())
check("and slow-means-failing too",
      "slow means something is failing" in notes.lower())
check("and the-slowest-hop-is-the-cause",
      "the slowest hop is the cause" in notes.lower())
check("the reference values a facilitator can verify are the three faults",
      "Payment gateway | 01:57" in notes and "Rules service | 01:56" in notes
      and "Search indexer | 01:55" in notes)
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
     "--visible", '[data-hook="alert"]',
     "--visible", '[data-hook="sources"]',
     "--visible", '[data-hook="readout-empty"]',
     "--visible", '[data-hook="advance"]',
     "--hidden", '[data-hook="pane-metrics"]',
     "--hidden", '[data-hook="pane-traces"]',
     "--hidden", '[data-hook="pane-logs"]',
     "--hidden", '[data-hook="evidence"]',
     "--hidden", '[data-hook="retrieval"]',
     "--hidden", '[data-hook="own-work"]',
     "--hidden", '[data-hook="recap"]',
     "--hidden", '[data-hook="readout-body"]',
     "--forbid", "button[disabled]",
     "--forbid", "[data-bucket]",
     "--forbid", "[data-hop]",
     "--present", "[data-source]", "--count", "3"],
    capture_output=True, text=True)
if "SKIP" in opening.stdout:
    print("  SKIP  browser smoke test (no browser found)")
else:
    check("the opening state renders as intended in a real browser",
          opening.returncode == 0, opening.stdout.strip())
    for line in opening.stdout.strip().splitlines():
        print("      " + line.strip())

# The chart is the whole representation on a narrow screen, so this is where
# it has to hold up rather than where something is allowed to disappear.
narrow = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "320", "--no-overflow", "--settle-ms", "700",
     "--timeout", "240",
     "--click", '[data-hook="advance"]',
     "--click", '[data-hook="advance"]',
     "--visible", '[data-hook="pane-metrics"]',
     "--present", "[data-bucket]", "--count", "10"],
    capture_output=True, text=True)
if "SKIP" in narrow.stdout:
    print("  SKIP  narrow-screen smoke test (no browser found)")
else:
    check("the chart holds up on a narrow screen and does not overflow",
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
     "--click", '[data-hook="advance"]',
     "--visible", '[data-hook="pane-traces"]',
     "--visible", '[data-hook="pane-logs"]',
     "--visible", '[data-hook="principle"]',
     "--present", "[data-hop]", "--count", "4"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the worked investigation on a wide screen draws and does not "
          "overflow", wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
