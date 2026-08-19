#!/usr/bin/env python3
"""Generate the guided pathway's runtime data from the canonical JSON.

    python scripts/build-pathway.py
    python scripts/build-pathway.py --check

Written:

    pathway/pathway-data.js     var APL_PATHWAY = { … }

WHY A GENERATED .js AND NOT A fetch()
    The pathway page has to work when the repository is opened from disk, the
    same as every activity folder does. A browser on file:// will not fetch a
    JSON file beside the page, and this product has no ES modules for the same
    reason. So the canonical JSON is compiled into a plain script that assigns
    one global, exactly as scripts/build-estates.py compiles an estate into
    each activity folder that declares one.

    canonical JSON -> deterministic generated runtime data -> committed and
    --check-ed. Nothing is copied by hand and nothing is fetched.

WHAT IT COMPILES, AND FROM WHERE

    data/pathway.json            what each stage contributes, and the Studio
    data/domains.json            the ORDER of the stages, and every domain name
    data/projects/<id>.json      the guided project: request, evidence, options
    data/estates/<id>.json       the estate the project sits in
    domains/**/metadata.json     the labs listed on each stage

    Five sources, no fact from more than one of them. In particular the stage
    order is read from the taxonomy rather than declared in data/pathway.json,
    and the labs are read from each activity's own metadata rather than listed
    per stage: the failure this avoids is a second catalogue that agrees with
    the first until somebody edits one of them.

WHAT IS CHECKED WHILE BUILDING
    Every domain has a stage and every stage names a domain. Every focusLab
    resolves to an activity in its own domain. Every lens a stage names is
    declared. Every system id the project mentions — in a dependency, a
    capability's candidates, a value's authority, the layout — is a system the
    estate actually declares. A mistyped id in a scenario file is otherwise
    exactly as silent here as it is in an activity's graph, which is what
    scripts/check-scenario.py exists to catch for activities.
"""

import argparse
import json
import sys

import aplbuild as apl

PATHWAY_FILE = apl.REPO / "data" / "pathway.json"
PROJECTS_DIR = apl.REPO / "data" / "projects"
ESTATES_DIR = apl.REPO / "data" / "estates"
OUT = apl.REPO / "pathway" / "pathway-data.js"

HEADER = """/* =========================================================================
   {banner}
   -------------------------------------------------------------------------
   The guided pathway, compiled from the canonical JSON so that the page works
   when it is opened from disk. Read it as APL_PATHWAY.

   It is DATA, never state. Nothing the learner does is written here; their
   project lives in their own browser and is handled by
   components/project-store.js.

   Everything under `scenario` is fictional and belongs to one invented
   organisation. No figure in it is a measurement, and every ownership claim
   is a fact about this estate rather than a property of a product category.
   ========================================================================= */
"""


def strip_notes(value):
    """Drop the $comment and $note keys, recursively."""
    if isinstance(value, dict):
        return {k: strip_notes(v) for k, v in value.items()
                if not k.startswith("$")}
    if isinstance(value, list):
        return [strip_notes(v) for v in value]
    return value


def fail(message):
    raise SystemExit(f"data/pathway.json: {message}")


def collect_system_references(project):
    """Every system id the project data points at, with where it was found."""
    found = []
    for dependency in project.get("dependencies", []):
        found.append((dependency["from"], f"dependency {dependency['id']}"))
        found.append((dependency["to"], f"dependency {dependency['id']}"))
    for capability in project.get("capabilities", []):
        for candidate in capability.get("candidates", []):
            found.append((candidate, f"capability {capability['id']}"))
        if capability.get("estateAuthority"):
            found.append((capability["estateAuthority"],
                          f"capability {capability['id']}"))
    for value in project.get("values", []):
        if value.get("estateAuthority"):
            found.append((value["estateAuthority"], f"value {value['id']}"))
        for reader in value.get("readers", []):
            found.append((reader, f"value {value['id']} reader"))
    for component in project.get("components", []):
        found.append((component["system"], f"component {component['id']}"))
    for scenario in project.get("failureScenarios", []):
        for touched in scenario.get("touches", []):
            found.append((touched, f"failure scenario {scenario['id']}"))
    for system in project.get("estateZones", {}):
        found.append((system, "estateZones"))
    for system in project.get("layout", {}).get("cells", {}):
        found.append((system, "layout"))
    if project.get("platform", {}).get("system"):
        found.append((project["platform"]["system"], "platform"))
    return found


def validate(config, project, estate, stages_by_domain, activities):
    lenses = {lens["id"] for lens in config["lenses"]}
    taxonomy = [d["slug"] for d in apl.domains()]

    unknown = sorted(set(stages_by_domain) - set(taxonomy))
    if unknown:
        fail(f"stage(s) {', '.join(unknown)} name no domain in "
             "data/domains.json")
    missing = [slug for slug in taxonomy if slug not in stages_by_domain]
    if missing:
        fail(f"domain(s) {', '.join(missing)} have no pathway stage. The "
             "pathway claims to cover the curriculum; a domain with no stage "
             "would make that untrue.")

    for slug, stage in stages_by_domain.items():
        if stage.get("lens") not in lenses:
            fail(f"stage {slug!r} names lens {stage.get('lens')!r}, which is "
                 f"not declared in `lenses`")
        focus = stage.get("focusLab")
        if focus is None:
            continue
        in_domain = [a.slug for a in activities if a.domain == slug]
        if focus not in in_domain:
            fail(f"stage {slug!r} names focusLab {focus!r}, which is not an "
                 f"activity in domains/{slug}/ (have: "
                 f"{', '.join(sorted(in_domain)) or 'none'})")

    if config["scenarioId"] != project["id"]:
        fail(f"scenarioId {config['scenarioId']!r} does not match the project "
             f"file's own id {project['id']!r}")

    known_systems = {system["id"] for system in estate["systems"]}
    for identifier, where in collect_system_references(project):
        if identifier not in known_systems:
            raise SystemExit(
                f"data/projects/{project['id']}.json: {where} names system "
                f"{identifier!r}, which data/estates/{estate['id']}.json does "
                "not declare. A mistyped system id draws nothing and says "
                "nothing.")

    zones = {zone["id"] for zone in project.get("zones", [])}
    for system, zone in project.get("estateZones", {}).items():
        if zone not in zones:
            raise SystemExit(
                f"data/projects/{project['id']}.json: estateZones puts "
                f"{system} in zone {zone!r}, which is not declared")
    for runtime in project.get("runtimes", []):
        if runtime.get("zone") not in zones:
            raise SystemExit(
                f"data/projects/{project['id']}.json: runtime "
                f"{runtime['id']} is in undeclared zone {runtime.get('zone')!r}")

    drivers = {driver["id"] for driver in project.get("candidateDrivers", [])}
    for question in project.get("decisionQuestions", []):
        for driver in question.get("relatedDrivers", []):
            if driver not in drivers:
                raise SystemExit(
                    f"data/projects/{project['id']}.json: decision "
                    f"{question['id']} relates to undeclared driver {driver!r}")
        for option in question["options"]:
            for driver in option.get("supports", []) + option.get("opposes", []):
                if driver not in drivers:
                    raise SystemExit(
                        f"data/projects/{project['id']}.json: option "
                        f"{option['id']} names undeclared driver {driver!r}")
        if question.get("stage") and question["stage"] not in stages_by_domain:
            raise SystemExit(
                f"data/projects/{project['id']}.json: decision "
                f"{question['id']} is offered at stage "
                f"{question['stage']!r}, which is not a pathway stage")

    evidence = {item["id"] for item in project.get("evidence", [])}
    for group in ("candidateDrivers", "candidateOutcomes",
                  "candidateConstraints", "candidateAssumptions",
                  "candidateQuestions"):
        for item in project.get(group, []):
            for reference in item.get("evidence", []):
                if reference not in evidence:
                    raise SystemExit(
                        f"data/projects/{project['id']}.json: {item['id']} "
                        f"cites undeclared evidence {reference!r}")


def lab(activity):
    """One activity, as the pathway lists it. Nothing here is retyped."""
    meta = activity.meta
    return {
        "slug": activity.slug,
        "domain": activity.domain,
        "title": meta["title"],
        "summary": meta["summary"],
        "difficulty": meta["difficulty"],
        "minutes": meta["estimatedMinutes"],
        "artefact": meta["artefact"]["name"],
        "status": activity.status,
        # Relative, from pathway/index.html. Absolute paths break under the
        # Pages project path, and this product is served from one.
        "href": (f"../domains/{activity.domain}/activities/"
                 f"{activity.slug}/index.html"),
    }


def build():
    config = strip_notes(apl.load_json(PATHWAY_FILE))
    project = strip_notes(
        apl.load_json(PROJECTS_DIR / f"{config['scenarioId']}.json"))
    estate = strip_notes(
        apl.load_json(ESTATES_DIR / f"{project['estate']}.json"))

    activities = [a for a in apl.activities(include_reference=False)]
    stages_by_domain = config["stages"]
    validate(config, project, estate, stages_by_domain, activities)

    domains = {d["slug"]: d for d in apl.domains()}
    stages = []
    for slug in [d["slug"] for d in apl.domains()]:
        stage = dict(stages_by_domain[slug])
        domain = domains[slug]
        # Every activity in the domain, in the order the domain page lists
        # them, drafts included: a lab is a recommendation rather than a
        # publication, and the pathway would otherwise recommend almost
        # nothing while the curriculum is being built.
        listed = apl.activities_in(slug, activities, include_unpublished=True)
        stage.update({
            "id": slug,
            "domain": slug,
            "name": domain["name"],
            "shortName": domain["shortName"],
            "practiceQuestion": domain["practiceQuestion"],
            "labs": [lab(a) for a in listed],
        })
        stages.append(stage)

    payload = {
        "schemaVersion": config["schemaVersion"],
        "lenses": config["lenses"],
        "stages": stages,
        "studio": config["studio"],
        "scenario": project,
        "estate": estate,
        "difficultyMeaning": apl.DIFFICULTY_MEANING,
    }

    return (HEADER.format(banner=apl.GENERATED_BANNER.format(
                source="data/pathway.json + data/projects/"
                       f"{config['scenarioId']}.json + data/domains.json + "
                       "the per-activity metadata"))
            + "\nvar APL_PATHWAY = "
            + json.dumps(payload, indent=2, ensure_ascii=False)
            + ";\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    apl.add_check_argument(parser)
    args = parser.parse_args()

    result = apl.Result(args.check)
    result.emit(OUT, build())
    return result.finish("pathway data")


if __name__ == "__main__":
    sys.exit(main())
