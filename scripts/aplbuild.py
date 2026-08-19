#!/usr/bin/env python3
"""Shared foundations for the Architecture Practice Lab build scripts.

Nothing here writes anything. It knows where things are, what the taxonomy
is, what a valid activity looks like, and how a generated file is written or
checked. The individual builders do the rest.

Two rules this module exists to enforce.

ONE SOURCE PER FACT
    The taxonomy is data/domains.json and nowhere else. Project identity is
    data/site.json and nowhere else. An activity's record is its own
    metadata.json and nowhere else; data/catalogue.json is generated from
    those and must never be edited by hand.

    The reference project kept a per-tool metadata.json *and* a hand-mirrored
    copy inside a central catalogue, with nothing checking that the two
    agreed. They happened to agree across all seventy-five tools. That was
    luck, and luck is not a mechanism.

EVERY GENERATED FILE IS CHECKABLE
    Each builder takes --check: rebuild in memory, compare with what is
    committed, print what is stale and exit non-zero. That is what makes a
    stale artefact a build failure rather than a surprise, and it is what CI
    runs.
"""

import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent

DOMAINS_FILE = REPO / "data" / "domains.json"
SITE_FILE = REPO / "data" / "site.json"
CATALOGUE_FILE = REPO / "data" / "catalogue.json"
TEMPLATE_DIR = REPO / "templates"

#: Written into every generated file. A reader who opens one should find out
#: within one line that editing it is pointless.
GENERATED_BANNER = (
    "GENERATED FILE — do not edit. Source: {source}. "
    "Rebuild with scripts/check-all.py --fix."
)

#: Fields an activity's metadata.json must carry. Anything missing is a build
#: failure, not a warning: a half-described activity reaches the catalogue,
#: the domain page and the search index, and is hardest to spot there.
REQUIRED_METADATA = (
    "id", "title", "domain", "slug", "summary", "learningObjectives",
    "topics", "interactionTypes", "estimatedMinutes", "difficulty", "status",
    "version", "lastUpdated", "artefact", "accessibilityNotes", "scenario",
)

#: How an activity's interactive graph is checked. Declared, never inferred:
#: a checker that decides for itself whether an activity has a graph will
#: silently pass the one whose graph it does not recognise, which is the
#: failure mode this field exists to remove.
#:
#:   question-evidence   questions gated on facts they reveal
#:   hop-graph           a transaction traced between systems
#:   attribute-authority one entity's facts, and which system owns each
#:   request-trace       ordered stages, and what stops a request at each
#:   pattern-fit         cases, the patterns offered for each, and which fit
#:   trust-boundary      parts of an estate, the flows over them, and what
#:                       protects each leg
#:   message-delivery    messages, the arrivals that carry them, and the key
#:                       a receiver would recognise
#:   runtime-placement   runtime zones, components, and what each needs
#:   integration-topology systems, the interfaces they publish, and the
#:                       requirements a wire over one of them has to carry
#:   data-freshness      places holding one value, what each reads from and
#:                       how it updates, and the readers of it
#:   claim-decision      a token's claims, the gates that validate it, and
#:                       the actions an application then allows or refuses
#:   reachability-map    zones, the machines in them, the rules between them,
#:                       and what each attempt does under those rules
#:   none                no traversable graph; 'reason' must say why
SCENARIO_TYPES = ("question-evidence", "hop-graph", "attribute-authority",
                  "request-trace", "pattern-fit", "identity-flow",
                  "deployment-view", "trust-boundary", "message-delivery",
                  "runtime-placement", "integration-topology",
                  "data-freshness", "latency-waterfall", "platform-fit",
                  "incident-evidence", "evidence-view", "api-contract",
                  "claim-decision", "reachability-map", "none")

#: Values `status` may take. Only "published" reaches the site.
STATUSES = ("planned", "in-progress", "draft", "published", "reference")

#: Values `difficulty` may take, in the order a learner is meant to meet
#: them. The position here is the level's rank: activities_in() lists a
#: domain's activities Foundational first and Advanced last, and the level
#: badge on a card is drawn from the same index, so the order on the page and
#: the mark on the card cannot disagree.
DIFFICULTIES = ("Foundational", "Intermediate", "Advanced")

#: One plain sentence per level, shown wherever the three are listed together
#: so that a learner can tell what the words mean before choosing.
DIFFICULTY_MEANING = {
    "Foundational": "start here; nothing earlier is assumed",
    "Intermediate": "builds on a Foundational activity in the same domain",
    "Advanced": "brings several ideas together on one case",
}


def difficulty_rank(meta):
    """0 for Foundational, 1 for Intermediate, 2 for Advanced."""
    return DIFFICULTIES.index(meta["difficulty"])


# ---------------------------------------------------------------------------
# Loading
# ---------------------------------------------------------------------------

def load_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise SystemExit(f"missing required file: {rel(path)}")
    except json.JSONDecodeError as error:
        raise SystemExit(f"{rel(path)} is not valid JSON: {error}")


def site():
    return load_json(SITE_FILE)


def domains():
    """The taxonomy, in declared order. The single source of domain truth."""
    data = load_json(DOMAINS_FILE)
    listed = sorted(data["domains"], key=lambda d: d.get("order", 0))
    seen = set()
    for domain in listed:
        slug = domain["slug"]
        if slug in seen:
            raise SystemExit(f"data/domains.json: duplicate slug {slug!r}")
        seen.add(slug)
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
            raise SystemExit(
                f"data/domains.json: slug {slug!r} must be lower-case kebab-case")
    return listed


def domain_map():
    return {d["slug"]: d for d in domains()}


def domain_groups():
    """The taxonomy split into its declared groups, in declared order.

    Returns the `groups` entries from data/domains.json, each with a
    `domains` list attached. The home page renders one block per group and
    counts the members of each, so "eight technical domains" is a length
    rather than a word somebody typed — which is exactly how the page came to
    claim six of them above nine cards.

    A domain whose group is missing or unknown is a build failure. The
    failure mode of grouping is a card that renders on no page at all, and
    that is not something to discover in a browser.
    """
    data = load_json(DOMAINS_FILE)
    listed = domains()

    groups = data.get("groups")
    if not groups:
        raise SystemExit(
            "data/domains.json: no 'groups'. Every domain declares a group and "
            "the home page renders one block per group; without them there is "
            "nothing to render.")

    known = [g["slug"] for g in groups]
    for domain in listed:
        if domain.get("group") not in known:
            raise SystemExit(
                f"data/domains.json: domain {domain['slug']!r} has group "
                f"{domain.get('group')!r}, which is not one of "
                f"{', '.join(known)}. A domain in no group appears on no page.")

    resolved = [dict(g, domains=[d for d in listed if d["group"] == g["slug"]])
                for g in groups]

    empty = [g["slug"] for g in resolved if not g["domains"]]
    if empty:
        raise SystemExit(
            f"data/domains.json: group(s) {', '.join(empty)} contain no "
            "domains. Remove the group or give it one.")

    return resolved


# ---------------------------------------------------------------------------
# Activities
# ---------------------------------------------------------------------------

class Activity:
    """One activity folder, with its metadata already validated."""

    def __init__(self, directory, meta):
        self.dir = directory
        self.meta = meta
        self.slug = meta["slug"]
        self.domain = meta["domain"]
        self.status = meta["status"]

    @property
    def fragment(self):
        return self.dir / "activity.html"

    @property
    def page(self):
        return self.dir / "index.html"

    @property
    def standalone(self):
        return self.dir / "standalone.html"

    @property
    def published(self):
        return self.status == "published"

    def __repr__(self):
        return f"<Activity {self.domain}/{self.slug} [{self.status}]>"


def _validate(meta, directory, known_domains):
    where = rel(directory / "metadata.json")
    missing = [f for f in REQUIRED_METADATA if f not in meta]
    if missing:
        raise SystemExit(f"{where}: missing required field(s): {', '.join(missing)}")

    if meta["status"] not in STATUSES:
        raise SystemExit(
            f"{where}: status {meta['status']!r} is not one of {', '.join(STATUSES)}")

    if meta["difficulty"] not in DIFFICULTIES:
        raise SystemExit(
            f"{where}: difficulty {meta['difficulty']!r} is not one of "
            f"{', '.join(DIFFICULTIES)}")

    # A reference activity exists to exercise the build and is deliberately
    # outside the taxonomy, so it is the one status exempt from having a real
    # domain.
    if meta["status"] != "reference" and meta["domain"] not in known_domains:
        raise SystemExit(
            f"{where}: domain {meta['domain']!r} is not in data/domains.json")

    if meta["slug"] != directory.name:
        raise SystemExit(
            f"{where}: slug {meta['slug']!r} does not match its folder "
            f"{directory.name!r}")

    if not isinstance(meta["artefact"], dict) or "name" not in meta["artefact"]:
        raise SystemExit(
            f"{where}: 'artefact' must be an object with at least a 'name'. "
            "Every activity in this product produces something the learner "
            "takes away; if this one does not, it is not finished.")

    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(meta["lastUpdated"])):
        raise SystemExit(f"{where}: lastUpdated must be YYYY-MM-DD")

    scenario = meta["scenario"]
    if not isinstance(scenario, dict) or scenario.get("type") not in SCENARIO_TYPES:
        raise SystemExit(
            f"{where}: 'scenario' must be an object whose 'type' is one of "
            f"{', '.join(SCENARIO_TYPES)}. Declare it — an activity that does "
            "not say how its graph should be checked gets checked by nothing.")
    if scenario["type"] == "none" and not str(scenario.get("reason", "")).strip():
        raise SystemExit(
            f"{where}: scenario type 'none' needs a 'reason'. Opting out of "
            "graph checking is allowed; doing it silently is not.")

    return meta


def activities(include_reference=True):
    """Every activity in the repository, validated, in a stable order."""
    known = set(domain_map())
    found = []

    for path in sorted(REPO.glob("domains/*/activities/*/metadata.json")):
        meta = _validate(load_json(path), path.parent, known)
        expected = path.parent.parent.parent.name
        if meta["domain"] != expected:
            raise SystemExit(
                f"{rel(path)}: domain {meta['domain']!r} does not match its "
                f"location under domains/{expected}/")
        found.append(Activity(path.parent, meta))

    if include_reference:
        for path in sorted(REPO.glob("examples/*/metadata.json")):
            meta = _validate(load_json(path), path.parent, known)
            found.append(Activity(path.parent, meta))

    ids = [a.meta["id"] for a in found]
    duplicates = {i for i in ids if ids.count(i) > 1}
    if duplicates:
        raise SystemExit(f"duplicate activity id(s): {', '.join(sorted(duplicates))}")

    return found


def activities_in(domain_slug, all_activities=None, include_unpublished=False):
    """Activities in one domain, in a stable order.

    `include_unpublished` widens this to everything in the domain that is not
    a reference activity. It exists for the local review build
    (scripts/build-pages.py --preview) and for nothing else: the public site
    calls this with the default, so "only published reaches the site" stays a
    single rule in a single place rather than a condition repeated per page.
    """
    source = all_activities if all_activities is not None else activities()
    listed = [a for a in source if a.domain == domain_slug]
    # Foundational before Intermediate before Advanced; within a level an
    # optional `sequence` in metadata.json, then shorter before longer, then
    # slug so the order is stable. This is the order a learner is meant to
    # work through, and it is the order the domain page, the catalogue and
    # the previous/next links all use.
    listed.sort(key=lambda a: (difficulty_rank(a.meta),
                               a.meta.get("sequence", 999),
                               a.meta["estimatedMinutes"], a.slug))
    if include_unpublished:
        return [a for a in listed if a.status != "reference"]
    return [a for a in listed if a.published]


#: Spelled-out numbers for prose. Counts in learner-facing sentences are
#: derived from the same list that generates the thing being counted, so a
#: sentence cannot disagree with the page it introduces.
_NUMBER_WORDS = ("zero", "one", "two", "three", "four", "five", "six", "seven",
                 "eight", "nine", "ten", "eleven", "twelve", "thirteen",
                 "fourteen", "fifteen", "sixteen", "seventeen", "eighteen",
                 "nineteen", "twenty")


def number_word(count):
    """'nine' for 9. Falls back to digits above twenty."""
    return _NUMBER_WORDS[count] if 0 <= count < len(_NUMBER_WORDS) else str(count)


def counted(count, plural_noun):
    """'Eight technical domains' from (8, 'technical domains').

    The singular is the plural without its final 's', which is true of every
    noun this is used with — they are declared in data/domains.json beside
    the group they count — and deliberately not a general rule. Anything
    irregular should be phrased so it does not need one.
    """
    noun = plural_noun
    if count == 1 and noun.endswith("s"):
        noun = noun[:-1]
    return f"{number_word(count).capitalize()} {noun}"


# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------

def rel(path):
    """Repository-relative POSIX path, for messages."""
    path = pathlib.Path(path)
    try:
        return path.resolve().relative_to(REPO).as_posix()
    except ValueError:
        return path.as_posix()


def to_root(from_dir):
    """The relative path back to the repository root, e.g. '../../../'.

    Every href in this product is relative. An absolute path breaks the
    moment the site is served from a sub-path, which it is.
    """
    depth = len(pathlib.Path(from_dir).resolve().relative_to(REPO).parts)
    return "../" * depth if depth else ""


# ---------------------------------------------------------------------------
# Templates
# ---------------------------------------------------------------------------

def render(template, values):
    """Substitute {{key}} placeholders.

    A deliberately tiny substitution rather than a templating library: this
    product has no dependencies, and the one thing a template engine would
    add here — auto-escaping — would be wrong, because most of what is
    substituted is markup this build generated itself.

    An unresolved placeholder is an error rather than an empty string. A
    silently blank <title> is exactly the sort of defect that reaches
    production.
    """
    def replace(match):
        key = match.group(1).strip()
        if key not in values:
            raise SystemExit(f"template placeholder {{{{{key}}}}} has no value")
        value = values[key]
        return "" if value is None else str(value)

    out = re.sub(r"\{\{([^}]+)\}\}", replace, template)
    left = re.findall(r"\{\{([^}]+)\}\}", out)
    if left:
        raise SystemExit(f"unresolved template placeholders: {', '.join(left)}")
    return out


def template(name):
    path = TEMPLATE_DIR / name
    if not path.exists():
        raise SystemExit(f"missing template: {rel(path)}")
    return path.read_text(encoding="utf-8")


def escape(text):
    """Escape text for use in HTML content or a double-quoted attribute."""
    return (str(text)
            .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


# ---------------------------------------------------------------------------
# The utility controls
# ---------------------------------------------------------------------------
#
# Defined once, emitted into two different places, which is the whole reason
# it lives here.
#
#   * build-pages.py puts the full row at the end of <main> on the website:
#     Full screen, Copy activity HTML, Download activity HTML.
#   * build-standalone.py emits ONLY the full-screen control into an export.
#
# The reference project did this the other way round — it wrote all three
# controls into every page and then had the exporter find and delete two of
# them by counting nested <div> depth. That worked, but it meant the
# exporter's correctness depended on a regex over hand-written markup. Here
# the export simply never contains them, so there is nothing to strip and
# nothing to get wrong.

def fullscreen_control(indent="        "):
    """The full-screen control. Travels INTO an export: it is a usability
    control, and most useful precisely once an activity has been embedded in
    somebody else's busy page."""
    return "\n".join(indent + line for line in [
        '<div class="activity-utilities__viewing" data-activity-fullscreen>',
        '  <button type="button" data-fullscreen-toggle aria-pressed="false">',
        '    Full screen',
        '  </button>',
        '</div>',
    ])


def trainer_controls(slug, indent="        "):
    """Copy and Download. Controls of this website, for somebody reusing the
    activity elsewhere. Never emitted into an export — a copy carrying them
    would be offering a file that is not beside it."""
    return "\n".join(indent + line for line in [
        '<div class="activity-utilities__trainer" data-activity-export>',
        '  <button type="button" data-copy-activity="standalone.html">',
        '    Copy activity HTML',
        '  </button>',
        '  <!-- A plain link, deliberately. The browser fetches the committed',
        '       artefact itself, so this needs no script, keeps working with',
        '       scripting unavailable, and cannot drift from what Copy puts on',
        '       the clipboard, because there is no second code path. -->',
        f'  <a class="activity-utilities__download" href="standalone.html"',
        f'     download="{escape(slug)}.html" data-download-activity>',
        '    Download activity HTML',
        '  </a>',
        '  <p class="activity-utilities__note" data-copy-activity-note>',
        '    Reusing this elsewhere? Take the activity as one self-contained',
        '    block of HTML, on the clipboard or as a file. Either way it is',
        '    scoped so it will not disturb the page you put it into.',
        '  </p>',
        '</div>',
    ])


# ---------------------------------------------------------------------------
# Writing
# ---------------------------------------------------------------------------

class Result:
    """Accumulates what a builder did, so every builder reports the same way."""

    def __init__(self, check):
        self.check = check
        self.stale = []
        self.written = 0
        self.current = 0

    def emit(self, path, content):
        path = pathlib.Path(path)
        existing = (path.read_text(encoding="utf-8")
                    if path.exists() else None)
        if existing == content:
            self.current += 1
            return False
        if self.check:
            self.stale.append(path)
            print(f"STALE: {rel(path)}")
            return True
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8", newline="\n")
        self.written += 1
        return True

    def finish(self, label):
        total = self.current + self.written + len(self.stale)
        if self.check:
            if self.stale:
                print(f"{label}: {len(self.stale)} of {total} stale. "
                      f"Run scripts/check-all.py --fix.")
                return 1
            print(f"{label}: all {total} up to date.")
            return 0
        print(f"{label}: {self.written} written, {self.current} already current.")
        return 0


def add_check_argument(parser):
    parser.add_argument(
        "--check", action="store_true",
        help="report what is stale and exit non-zero; write nothing")
    return parser


if __name__ == "__main__":
    print(__doc__)
    print(f"repository: {REPO}")
    print(f"domains:    {', '.join(d['slug'] for d in domains())}")
    found = activities()
    print(f"activities: {len(found)}")
    for activity in found:
        print(f"  {activity!r}")
    sys.exit(0)
