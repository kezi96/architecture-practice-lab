#!/usr/bin/env python3
"""Generate data/catalogue.json from the per-activity metadata.

    python scripts/build-catalogue.py
    python scripts/build-catalogue.py --check

There is exactly one canonical record for an activity: the metadata.json in
its own folder, beside the thing it describes. The catalogue is a derived
index — a single machine-readable file for anyone who wants to list, search
or mirror the collection without walking the tree.

The reference project had these the other way round: a per-tool metadata.json
*and* a hand-maintained copy of every field inside the catalogue, with the
catalogue documented as "the single source of truth" while the per-tool files
carried the same data. Across seventy-five tools the two never drifted, which
was luck rather than a mechanism, because nothing checked.

Here the catalogue cannot drift, because nobody writes it.

Note that the site does not read this file. Listings are written into the
pages at build time by scripts/build-pages.py, so the site works over file://
and with scripting disabled. The catalogue is for external consumers.
"""

import argparse
import json
import sys

import aplbuild as apl


def build():
    cfg = apl.site()
    found = apl.activities(include_reference=False)

    modules = []
    for domain in apl.domains():
        listed = [a for a in found if a.domain == domain["slug"]]
        published = [a for a in listed if a.published]
        modules.append({
            "slug": domain["slug"],
            "name": domain["name"],
            "shortName": domain["shortName"],
            "path": f"domains/{domain['slug']}/index.html",
            "activitiesDirectory": f"domains/{domain['slug']}/activities/",
            "summary": domain["summary"],
            "practiceQuestion": domain["practiceQuestion"],
            "artefact": domain["artefact"],
            "accent": domain["accent"],
            "status": "in-preparation" if not published else "active",
            "publishedCount": len(published),
            # Every activity is recorded, including unfinished ones, so the
            # catalogue is an honest picture of the repository. Only
            # "published" reaches the site — see build-pages.py.
            "activities": [dict(a.meta,
                                path=(f"domains/{domain['slug']}/activities/"
                                      f"{a.slug}/index.html"),
                                standalone=(f"domains/{domain['slug']}/activities/"
                                            f"{a.slug}/standalone.html"))
                           for a in listed],
        })

    catalogue = {
        "$comment": [
            apl.GENERATED_BANNER.format(
                source="data/site.json, data/domains.json and each "
                       "activity's metadata.json"),
            "",
            "Derived index of Architecture Practice Lab. Edit an activity's own",
            "metadata.json, or data/domains.json, and rebuild.",
            "",
            "Only activities with status 'published' appear on the site. Every",
            "activity appears here, so this file is an honest picture of the",
            "repository rather than a shop window.",
        ],
        "schemaVersion": 1,
        "generatedFrom": "per-activity metadata.json",
        "project": {
            "name": cfg["name"],
            "tagline": cfg["tagline"],
            "description": cfg["description"],
            "identity": cfg["identity"],
            "repository": cfg["repository"],
            "site": cfg["site"],
            "basePath": cfg["basePath"],
            "licenceCode": cfg["licenceCode"],
            "licenceContent": cfg["licenceContent"],
            "accessibilityTarget": cfg["accessibilityTarget"],
            "privacy": {k: v for k, v in cfg["privacy"].items()
                        if not k.startswith("$")},
        },
        "counts": {
            "domains": len(modules),
            "activities": len(found),
            "published": sum(1 for a in found if a.published),
        },
        "domains": modules,
    }

    return json.dumps(catalogue, indent=2, ensure_ascii=False) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    apl.add_check_argument(parser)
    args = parser.parse_args()

    result = apl.Result(args.check)
    result.emit(apl.CATALOGUE_FILE, build())
    return result.finish("catalogue")


if __name__ == "__main__":
    sys.exit(main())
