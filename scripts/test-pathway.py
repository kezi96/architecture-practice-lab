#!/usr/bin/env python3
"""Tests for the guided pathway and everything it is built from.

    python scripts/test-pathway.py

scripts/build-pathway.py already refuses to build a pathway whose stages do
not cover the taxonomy, whose focusLab is not in its own domain, or whose
scenario names a system the estate does not declare. These hold the
INSTRUCTIONAL and STRUCTURAL decisions in place, and then hand off to the
headless run for the behaviour:

  * the pathway sits above the activity system and never inside it — no
    activity reads or writes project state, and none stores anything;
  * the storage claim is split rather than softened, and the split is stated
    wherever the old single claim used to be;
  * nothing reaches the page as HTML;
  * nothing in the new layer makes a network request;
  * Discovery is first and Decisions is second, in the taxonomy rather than
    in a second copy of it;
  * every stage is reachable and nothing is locked;
  * the labs listed on a stage resolve to real activity pages;
  * substantial learner prose is in a COPY block, as everywhere else.

The headless run in scripts/test-pathway-run.js does the project store, every
coherence rule twice, the pressure profile, the canvas geometry and the pack.
"""

import importlib.util
import json
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent


def load(filename, name):
    """Import a script whose filename is not a legal module name."""
    spec = importlib.util.spec_from_file_location(
        name, REPO / "scripts" / filename)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


#: The repository's own string scanner, rather than a second one written
#: here. A regex over quotes cannot tell a string from an apostrophe or from
#: a double quote inside a single-quoted selector, and it produced exactly
#: that false failure before this reused check-copy.py instead.
CHECK_COPY = load("check-copy.py", "apl_check_copy")
PATHWAY_DIR = REPO / "pathway"
HEADLESS = REPO / "scripts" / "test-pathway-run.js"

PASSES, FAILURES = 0, 0


def check(name, condition, detail=""):
    global PASSES, FAILURES
    if condition:
        PASSES += 1
        print(f"  PASS  {name}")
    else:
        FAILURES += 1
        print(f"  FAIL  {name}  {detail}")


def read(path):
    return path.read_text(encoding="utf-8")


def strip_comments(text):
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    return re.sub(r"^\s*//.*$", "", text, flags=re.M)


DOMAINS = json.loads(read(REPO / "data" / "domains.json"))
PATHWAY = json.loads(read(REPO / "data" / "pathway.json"))
PROJECT = json.loads(read(REPO / "data" / "projects" / "retail-guided.json"))
SITE = json.loads(read(REPO / "data" / "site.json"))

PATHWAY_HTML = read(PATHWAY_DIR / "pathway.html")
PATHWAY_JS = read(PATHWAY_DIR / "pathway.js")
STAGES_JS = read(PATHWAY_DIR / "stages.js")
PATHWAY_CSS = read(PATHWAY_DIR / "pathway.css")
PATHWAY_JS_CODE = strip_comments(PATHWAY_JS)
STAGES_JS_CODE = strip_comments(STAGES_JS)

COMPONENTS = {
    name: read(REPO / "components" / name)
    for name in ("project-store.js", "architecture-canvas.js",
                 "architecture-coherence.js", "architecture-profile.js",
                 "project-pack.js")
}


print("\n=== The curriculum order ============================================")

ORDER = [d["slug"] for d in sorted(DOMAINS["domains"], key=lambda d: d["order"])]

check("Discovery comes first", ORDER[0] == "discovery", ", ".join(ORDER))
check("Decisions comes immediately after Discovery", ORDER[1] == "decisions",
      ", ".join(ORDER))
check("the Decisions domain is about trade-offs rather than evolution",
      next(d for d in DOMAINS["domains"] if d["slug"] == "decisions")["name"]
      == "Decisions and Trade-offs")

decisions = next(d for d in DOMAINS["domains"] if d["slug"] == "decisions")
check("its summary names the decision discipline, not migration",
      "revisit" in decisions["summary"].lower()
      and "migration" not in decisions["summary"].lower()
      and "migration" not in decisions["artefact"].lower(),
      decisions["summary"])

check("every technical domain still declares its group",
      all(d.get("group") for d in DOMAINS["domains"]))


print("\n=== The pathway configuration =======================================")

check("the pathway declares no domain order of its own",
      isinstance(PATHWAY["stages"], dict),
      "stages is a list, which would be a second copy of the taxonomy")
check("every domain has a stage",
      set(PATHWAY["stages"]) == set(ORDER),
      f"missing {set(ORDER) - set(PATHWAY['stages'])}")
check("no domain name is repeated in the pathway configuration",
      not any(d["name"] in json.dumps(PATHWAY) for d in DOMAINS["domains"]),
      "a domain name appears in data/pathway.json")
check("the Studio is not a tenth domain",
      "studio" not in set(ORDER) and "studio" in PATHWAY)
check("the Studio declares the pack it produces",
      len(PATHWAY["studio"]["packSections"]) >= 15)
check("every stage names the section of project state it writes",
      all(stage.get("stateSection") for stage in PATHWAY["stages"].values()))
check("every stage says what it produces",
      all(stage.get("produces") for stage in PATHWAY["stages"].values()))

lenses = {lens["id"] for lens in PATHWAY["lenses"]}
check("the seven architecture lenses are declared once",
      lenses == {"context", "systems", "integration", "identity", "data",
                 "runtime", "reliability"}, ", ".join(sorted(lenses)))


print("\n=== The guided project scenario =====================================")

check("the project references the estate rather than restating it",
      PROJECT["estate"] == "retail-reference")
check("no system's own facts are copied into the project",
      "sourcing" not in json.dumps(PROJECT) and
      "vendorExample" not in json.dumps(PROJECT))

kinds = {item["kind"] for item in PROJECT["evidence"]}
check("the evidence is of several kinds, not all facts",
      {"fact", "assumption", "opinion", "constraint"} <= kinds,
      ", ".join(sorted(kinds)))
check("every piece of evidence says where it came from",
      all(item.get("source") and item.get("provenance")
          for item in PROJECT["evidence"]))
check("some evidence changes the design and some does not",
      {item["changesDesign"] for item in PROJECT["evidence"]} == {True, False})

check("the request contains a solution, so there is something to separate",
      "database" in PROJECT["request"]["quote"].lower())

drivers = {d["id"]: d for d in PROJECT["candidateDrivers"]}
check("the flagship availability driver exists",
      "drv-capture-continues" in drivers)
check("a driver pulling the other way exists, so the decision is a trade-off",
      "drv-no-routine-refunds" in drivers)
check("a mechanism is offered among the drivers, to be caught",
      any(d["kind"] == "mechanism" for d in drivers.values()))

central = next(q for q in PROJECT["decisionQuestions"]
               if q["id"] == "dq-order-acceptance")
check("the first decision is an outcome, not a mechanism",
      not re.search(r"\bqueue\b|\bkafka\b|\brest\b|\bapi\b",
                    json.dumps(central).lower()),
      "a mechanism is named in a decision offered before Integration")
check("every option says what it gives and what it costs",
      all(option.get("gives") and option.get("costs")
          for option in central["options"]))
check("options are offered that support opposite drivers",
      any(o["supports"] for o in central["options"])
      and any(o["opposes"] for o in central["options"]))
check("revisit triggers are offered rather than left blank",
      len(central["revisitTriggers"]) >= 2)

check("decisions are offered at more than one stage, so they accumulate",
      len({q["stage"] for q in PROJECT["decisionQuestions"]}) > 1)

check("nothing in the scenario is presented as a benchmark",
      not re.search(r"\b\d+\s*(ms|milliseconds|seconds|%|percent|rps|tps)\b",
                    json.dumps(PROJECT).lower()),
      "a figure that reads as a measurement is in the scenario")

check("an ownership claim is qualified as a fact about this estate",
      all("estateNote" in c for c in PROJECT["capabilities"]))
check("at least one responsibility has no estate answer at all",
      any(c["estateAuthority"] is None for c in PROJECT["capabilities"]))

check("one platform requirement is beyond the published seam",
      any(r["beyondSeam"] for r in PROJECT["platform"]["requirements"]))
check("and it says why",
      all(r.get("beyondReason") for r in PROJECT["platform"]["requirements"]
          if r["beyondSeam"]))

check("the failure scenarios include a slow one, not only a broken one",
      any("slow" in f["name"].lower() for f in PROJECT["failureScenarios"]))
check("every change template names the finding it comes from, or its "
      "prerequisite",
      all(c.get("fromFinding") is not None or c.get("requires")
          for c in PROJECT["changeTemplates"]))


print("\n=== The pathway is above the activities, never inside them ==========")

activity_sources = sorted(REPO.glob("domains/*/activities/*/*.js"))
offenders = [p for p in activity_sources
             if re.search(r"localStorage|sessionStorage|ProjectStore|"
                          r"APL_PATHWAY|ArchitectureCoherence", read(p))]
check("no activity touches storage or the project layer",
      not offenders, ", ".join(str(p.relative_to(REPO)) for p in offenders))

check("no activity page loads a pathway component",
      not any("project-store.js" in read(p)
              for p in REPO.glob("domains/*/activities/*/index.html")))

check("the pathway reads activity metadata rather than restating it",
      '"labs"' in read(REPO / "scripts" / "build-pathway.py")
      and "metadata" in read(REPO / "scripts" / "build-pathway.py"))

data_js = read(PATHWAY_DIR / "pathway-data.js")
check("the generated pathway data is marked generated",
      "GENERATED FILE" in data_js)
hrefs = sorted(set(re.findall(r'"href":\s*"([^"]+)"', data_js)))
check("every lab link resolves on disk", hrefs and all(
    (PATHWAY_DIR / href).resolve().is_file() for href in hrefs),
    ", ".join(h for h in hrefs if not (PATHWAY_DIR / h).resolve().is_file()))
check("every lab link is relative",
      all(not h.startswith("/") and "://" not in h for h in hrefs))


print("\n=== Storage, and the claim made about it ============================")

privacy = SITE["privacy"]
check("the privacy statement is split rather than softened",
      {"shared", "activities", "pathway"} <= set(privacy))
check("the activity claim is still absolute",
      "stores nothing at all" in privacy["activities"])
check("the pathway claim says where the project lives and that it is local",
      "your own browser" in privacy["pathway"]
      and "never sent" in privacy["pathway"])
check("the pathway claim offers export and deletion",
      "export" in privacy["pathway"] and "delete" in privacy["pathway"])
check("the session-only fallback is stated to the learner",
      "session" in privacy["pathway"].lower())

readme = read(REPO / "README.md")
check("the README no longer claims nothing is stored, product-wide",
      "Nothing you\ntype or choose is stored or transmitted" not in readme)
check("the README states the difference between the two",
      "The guided pathway" in readme and "An activity" in readme)

claude = read(REPO / "CLAUDE.md")
check("the working instructions record the one storage exception",
      "Storage has exactly one exception" in claude)

check("only the project store touches storage",
      all("localStorage" not in source
          for name, source in COMPONENTS.items()
          if name != "project-store.js"))
check("the store falls back rather than failing",
      'mode: "session"' in COMPONENTS["project-store.js"])
check("the store refuses a future schema instead of half-reading it",
      "futureVersion" in COMPONENTS["project-store.js"])
check("an unopenable project is kept, not deleted",
      "exportBlocked" in COMPONENTS["project-store.js"])


print("\n=== Nothing is fetched, and nothing becomes markup ==================")

new_sources = dict(COMPONENTS)
new_sources["pathway.js"] = PATHWAY_JS
new_sources["stages.js"] = STAGES_JS

for name, source in sorted(new_sources.items()):
    body = strip_comments(source)
    check(f"{name} makes no network request",
          not re.search(r"\bfetch\s*\(|XMLHttpRequest|WebSocket|"
                        r"navigator\.sendBeacon|EventSource", body))
    check(f"{name} builds no HTML from a string",
          not re.search(r"\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|"
                        r"document\.write", body))
    check(f"{name} evaluates nothing",
          not re.search(r"\beval\s*\(|new\s+Function\s*\(", body))

check("the pathway looks nothing up by id",
      not re.search(r"getElementById|querySelector\w*\(\s*[\"'`]#",
                    PATHWAY_JS_CODE + STAGES_JS_CODE))
check("no inline event handler is written into the markup",
      not re.search(r"\son[a-z]+\s*=\s*[\"']", PATHWAY_HTML))
check("the learner's own text is written with textContent",
      "textContent" in PATHWAY_JS_CODE)


print("\n=== The page contract ===============================================")

check("there is one pathway root", PATHWAY_HTML.count("data-pathway") == 1)
check("the page says what it needs when scripting is off",
      "<noscript>" in PATHWAY_HTML)
check("there is a polite live region",
      'role="status"' in PATHWAY_HTML)
check("the stage heading is focusable, so a stage change lands somewhere",
      re.search(r'data-hook="stage-heading"[^>]*tabindex="-1"|'
                r'tabindex="-1"[^>]*data-hook="stage-heading"', PATHWAY_HTML)
      is not None)
check("focus is moved when the stage changes",
      "moveFocus" in PATHWAY_JS_CODE and ".focus()" in PATHWAY_JS_CODE)
check("every input has a label",
      len(re.findall(r"<input\b", PATHWAY_HTML)) ==
      len(re.findall(r'<label[^>]*\sfor="', PATHWAY_HTML)),
      f"{len(re.findall(r'<input', PATHWAY_HTML))} inputs, "
      f"{len(re.findall(r'label[^>]*for=', PATHWAY_HTML))} labels")
check("the progress list is a navigation landmark with a name",
      '<nav class="pathway-progress" aria-label=' in PATHWAY_HTML)

check("no stage is locked",
      "Locked" not in PATHWAY_JS and "disabled" not in PATHWAY_JS_CODE)
check("there is a recommended next stage instead",
      "Recommended next" in PATHWAY_JS)
check("every stage is reachable from the progress list",
      "data-stage" in PATHWAY_JS_CODE and "goTo" in PATHWAY_JS_CODE)
check("navigation is by hash on one page, not by a second page",
      "replaceState" in PATHWAY_JS_CODE and "hashchange" in PATHWAY_JS_CODE)

check("the pathway is not built as an activity",
      not (PATHWAY_DIR / "metadata.json").exists()
      and not (PATHWAY_DIR / "standalone.html").exists())


print("\n=== The stage applications ==========================================")

REGISTERED = set(re.findall(r'Pathway\.register\("([^"]+)"', STAGES_JS))
KINDS = {stage["kind"] for stage in PATHWAY["stages"].values()} | {"studio"}
check("every stage kind that is built is registered exactly once",
      len(REGISTERED) == len(re.findall(r"Pathway\.register\(", STAGES_JS)))
check("the registered kinds are kinds the pathway actually declares",
      REGISTERED <= KINDS, ", ".join(sorted(REGISTERED - KINDS)))
check("every stage the pathway declares has an application",
      KINDS <= REGISTERED | {"studio"},
      f"missing {sorted(KINDS - REGISTERED)}")
check("the Studio is built", "studio" in REGISTERED)

# The six stages added after the vertical slice.
check("Integration draws connections rather than describing them",
      "interface-board" in REGISTERED and "wireStyle" in STAGES_JS)
check("Identity derives its crossings from the connections and the zones",
      "trust-board" in REGISTERED and "drawCrossings" in STAGES_JS)
check("Data records an authority, its writers and a freshness expectation",
      "authority-board" in REGISTERED and "dataFreshness" in STAGES_JS)
check("Runtime places components and asks what reaches them",
      "placement-board" in REGISTERED and "runtimeReach" in STAGES_JS)
check("Platforms reports upgrade pressure beside the control that caused it",
      "platform-board" in REGISTERED and "paintPressure" in STAGES_JS)
check("Reliability runs a failure against the learner's own architecture",
      "stress-board" in REGISTERED and
      "ArchitectureCoherence.stress" in STAGES_JS)

# The derivation itself lives with the rules, not in the page, so that it can
# be exercised without a browser — see scripts/test-pathway-run.js.
COHERENCE = COMPONENTS["architecture-coherence.js"]
check("and what stops is derived from the learner's connections, not authored",
      'wire.style !== "sync"' in COHERENCE and
      "function responsibilitiesLost" in COHERENCE)
check("a caller that says what it does without the far end is not stopped",
      "behaviour && behaviour.holds" in COHERENCE)
check("the page holds no second copy of the derivation",
      "function stress(failedSystems)" in STAGES_JS and
      'wire.style !== "sync"' not in STAGES_JS)

check("a statement has to be classified before its consequence is offered",
      "if (!ctl.state().discovery.classified[evidence.id]) { return; }"
      in STAGES_JS)
check("provenance is on the card rather than hidden from the learner",
      "provenanceSummary" in STAGES_JS and "evidence.provenance" in STAGES_JS)
check("an option says which of the learner's own drivers it would cost",
      "opposesKept" in STAGES_JS and "supportsKept" in STAGES_JS)
check("the estate's answer is offered after the choice, not before",
      "paintEstate" in STAGES_JS and "answer key" in STAGES_JS)

check("no control rebuilds the section its own focus is in",
      "update: function" not in
      STAGES_JS_CODE.split('Pathway.register("studio"')[0],
      "a stage application rebuilds itself on every change")
check("the Studio's pack is built from the project rather than a template",
      "ProjectPack.build(ctl.state()" in STAGES_JS)
check("the profile meter is hidden from assistive technology",
      'meter.setAttribute("aria-hidden", "true")' in STAGES_JS)
check("the profile's position is written in words beside it",
      "levelLabel" in STAGES_JS)
check("a finding can be jumped to from the Studio",
      "findingCard(review.ordered[i], true)" in STAGES_JS)

# --- the Architecture Studio ---------------------------------------------
check("the Studio can inspect one system across every lens at once",
      "function inspectPanel" in STAGES_JS and
      "inspectDecides" in STAGES_JS and "inspectRuns" in STAGES_JS)
check("and it lists the findings that mention the system being inspected",
      "inspectFindings" in STAGES_JS)
check("the Studio can run a failure without leaving the page",
      "function stressPanel" in STAGES_JS)
check("the Studio sequences changes into waves",
      "function evolutionPanel" in STAGES_JS and "function wavesList" in STAGES_JS)
check("the change cards come from the findings, not from a list",
      "review.changes" in STAGES_JS and "evolutionEmpty" in STAGES_JS)
check("sequencing is a labelled select rather than a drag",
      "COPY.evolutionWhen" in STAGES_JS and
      not re.search(r"dragstart|dragover|draggable", STAGES_JS))
check("the pathway offers all three of the project's own controls",
      all(name in PATHWAY_HTML for name in
          ("export-project", "import-project", "delete-project")))
check("and the pack's copy and print are separate from them",
      "packCopy" in STAGES_JS and "packPrint" in STAGES_JS)

check("clipboard access has a file:// fallback",
      "execCommand" in STAGES_JS and "isSecureContext" in STAGES_JS)


print("\n=== Learner copy ====================================================")

check("substantial prose lives in a COPY block",
      re.search(r"var COPY = \{", PATHWAY_JS) is not None)

copy_region = CHECK_COPY.copy_region(PATHWAY_JS)
check("the COPY block is where the repository's own lint looks for it",
      copy_region is not None)
copy_block = PATHWAY_JS[copy_region[0]:copy_region[1]] if copy_region else ""

long_strings = [
    run for run in CHECK_COPY.merged_runs(PATHWAY_JS)
    if not (copy_region and copy_region[0] <= run["start"] < copy_region[1])
    and CHECK_COPY.words(run["text"]) > CHECK_COPY.DEFAULT_MAX_WORDS]
check("no long learner sentence is stranded outside it",
      not long_strings,
      "; ".join(run["text"][:60] for run in long_strings[:2]))

stages_region = CHECK_COPY.copy_region(STAGES_JS)
check("the stage applications keep their prose in a COPY block too",
      stages_region is not None)
stages_long = [
    run for run in CHECK_COPY.merged_runs(STAGES_JS)
    if not (stages_region and stages_region[0] <= run["start"] < stages_region[1])
    and CHECK_COPY.words(run["text"]) > CHECK_COPY.DEFAULT_MAX_WORDS]
check("and no long sentence is stranded outside it",
      not stages_long,
      "; ".join(run["text"][:60] for run in stages_long[:2]))

check("the copy explains where the work is kept",
      "storageStored" in copy_block and "storageSession" in copy_block)
check("the copy says nothing is sent anywhere",
      "nothing is sent anywhere" in PATHWAY_JS.lower()
      or "never sent" in PATHWAY_JS.lower())

lower = PATHWAY_JS.lower()
check("nothing is scored",
      not re.search(r"\bscore\b|\bpoints\b|\bbadge you earn\b|\bgrade\b",
                    lower))
check("no copy delivers a verdict on the learner",
      not re.search(r"\bincorrect\b|that is wrong|you are wrong|"
                    r"\bwell done\b|\bcorrect!\b", copy_block.lower()))
check("and the copy says so out loud",
      "marked right or wrong" in copy_block.lower())


print("\n=== Styling =========================================================")

check("the pathway declares no raw colour",
      not re.search(r"#[0-9a-fA-F]{3,8}\b|\brgb\(|\bhsl\(", PATHWAY_CSS))
check("state is never carried by colour alone",
      "pathway-progress__state" in PATHWAY_CSS)
check("forced colours are handled",
      "forced-colors" in PATHWAY_CSS)
# `[hidden]` is a user-agent rule and any author `display` beats it. The
# pathway hides controls by attribute and .button sets display: inline-flex,
# so without this the Back control on the first stage is drawn, focusable and
# unnamed. The rule is the shared one in activity-kit.css, not a private copy.
KIT = read(REPO / "components" / "activity-kit.css")
check("hidden means hidden inside the pathway as well as an activity",
      "[data-pathway] [hidden][hidden]" in KIT)
check("and the pathway keeps no private copy of that rule",
      "[hidden]" not in PATHWAY_CSS)
check("reduced motion is honoured",
      "prefers-reduced-motion" in PATHWAY_CSS)
check("the diagram's two connection kinds differ by more than colour",
      "stroke-dasharray" in PATHWAY_CSS)


print("\n=== The pathway, run ================================================")

node = shutil.which("node") or shutil.which("nodejs")
if not node:
    print("  SKIP  headless run (node not found)")
else:
    finished = subprocess.run([node, str(HEADLESS)],
                              capture_output=True, text=True)
    tail = [l for l in finished.stdout.splitlines() if "passed," in l]
    check("the headless run passes", finished.returncode == 0,
          finished.stdout[-4000:] + finished.stderr[-500:])
    if tail:
        print(f"        {tail[-1].strip()}")


print("\n=== What only an engine can tell us =================================")

SMOKE = REPO / "scripts" / "browser-smoke.py"
PAGE = PATHWAY_DIR / "index.html"

wide = subprocess.run(
    [sys.executable, str(SMOKE), str(PAGE),
     "--width", "1400", "--no-overflow", "--settle-ms", "700",
     "--visible", "[data-pathway]",
     "--visible", '[data-hook="progress-list"]',
     "--visible", '[data-hook="stage-heading"]',
     "--visible", '[data-hook="apply"]',
     "--visible", '[data-hook="project-title"]',
     # One button per stage: the nine domains and the Studio. Counted from
     # the taxonomy rather than typed, so adding a domain changes this by
     # being added rather than by breaking it.
     "--present", ".pathway-progress__button", "--count", str(len(ORDER) + 1),
     "--forbid", "button[disabled]"],
    capture_output=True, text=True)
if "SKIP" in wide.stdout:
    print("  SKIP  wide-screen smoke test (no browser found)")
else:
    check("the pathway renders on a wide screen without overflowing",
          wide.returncode == 0, wide.stdout.strip())
    for line in wide.stdout.strip().splitlines():
        print("      " + line.strip())


print("\n" + "=" * 68)
print(f"  {PASSES} passed, {FAILURES} failed\n")
sys.exit(1 if FAILURES else 0)
