#!/usr/bin/env python3
"""Verify the public beta deployment artefact in _site/.

    python scripts/build-site.py && python scripts/check-site.py

scripts/build-site.py decides what goes into the artefact. This decides
whether what came out is a site somebody can actually use, and it asks the
questions a browser would ask rather than the questions the builder already
answered. The two are deliberately separate: a builder that also marks its own
homework is a builder whose bugs are invisible.

What is checked

    1. index.html is at the root of the artefact.
    2. Every domain in data/domains.json has a page, and the home page links
       to it — all eight technical domains and Discovery alike.
    3. Every non-reference activity has a page, and its domain page links to
       it. Drafts included: that is the whole point of the beta.
    3a. The guided pathway is deployed, the home page links to it, its
       runtime data is beside it, and every activity link that data carries
       resolves inside the artefact — those are written by the page rather
       than into it, so scripts/linkcheck.py never sees them.
    4. Every draft is labelled, on the card and on its own page.
    5. No development material is present: scripts/, loop/, docs/, data/,
       templates/, examples/, preview/, .github/, metadata.json,
       teaching-notes.md.
    6. Every internal reference resolves inside the artefact
       (scripts/linkcheck.py --root), and none is absolute — the site is
       served from /architecture-practice-lab/ and never from a domain root.
    7. Nothing hard-codes the base path or the host: a page that names its own
       deployment path works from exactly one URL and breaks on a fork.
    8. Statuses were not changed to produce it. The artefact lists drafts;
       metadata.json still says `draft`; the committed site still lists one
       published activity.

Exit code is non-zero if any of that is untrue.
"""

import re
import subprocess
import sys

import aplbuild as apl

OUT = apl.REPO / "_site"

#: Present in the repository, absent from the artefact.
FORBIDDEN_DIRS = ("scripts", "loop", "docs", "templates", "data", "examples",
                  "preview", ".github", ".claude")

#: Per-activity files that are development material rather than website files.
#: pathway.html is the same idea: it is the fragment the pathway page is
#: generated from, not a page.
FORBIDDEN_FILES = ("metadata.json", "teaching-notes.md", "activity.html",
                   "pathway.html")

HREF_RE = re.compile(r'\bhref\s*=\s*"([^"]*)"', re.I)


def links(path):
    """Every href in one page, as written."""
    return set(HREF_RE.findall(path.read_text(encoding="utf-8")))


def check(problems, condition, message):
    if not condition:
        problems.append(message)
    return condition


# ---------------------------------------------------------------------------

def check_structure(problems):
    """1, 2 and 3: the pages exist and each is reachable from the one above."""
    home = OUT / "index.html"
    if not check(problems, home.is_file(),
                 "no index.html at the root of the artefact — GitHub Pages "
                 "serves the root of the upload, so there would be no home page"):
        return

    home_links = links(home)
    for domain in apl.domains():
        page = OUT / "domains" / domain["slug"] / "index.html"
        check(problems, page.is_file(),
              f"missing page for domain {domain['slug']}: {apl.rel(page)}")
        check(problems, f"domains/{domain['slug']}/index.html" in home_links,
              f"the home page does not link to the {domain['slug']} domain")

    found = [a for a in apl.activities() if a.status != "reference"]
    for activity in found:
        page = OUT / "domains" / activity.domain / "activities" / activity.slug \
            / "index.html"
        if not check(problems, page.is_file(),
                     f"missing page for {activity.domain}/{activity.slug}"):
            continue
        domain_page = OUT / "domains" / activity.domain / "index.html"
        if domain_page.is_file():
            check(problems,
                  f"activities/{activity.slug}/index.html" in links(domain_page),
                  f"the {activity.domain} domain page does not link to "
                  f"{activity.slug} — it would be unreachable")

    drafts = [a for a in found if not a.published]
    print(f"  {len(apl.domains())} domain pages, {len(found)} activity pages "
          f"({len(drafts)} draft, {len(found) - len(drafts)} published)")


def check_pathway(problems):
    """The guided pathway is deployed, reachable, and its labs resolve.

    The lab links on a pathway stage are written by the page at runtime from
    pathway-data.js, so scripts/linkcheck.py — which reads .html — cannot see
    them. An unreachable activity behind a generated link is exactly as broken
    as one behind a written link, so they are resolved here instead.
    """
    page = OUT / "pathway" / "index.html"
    if not check(problems, page.is_file(),
                 "the guided pathway is not in the artefact"):
        return

    home = OUT / "index.html"
    if home.is_file():
        check(problems, "pathway/index.html" in links(home),
              "the home page does not link to the guided pathway")

    data = OUT / "pathway" / "pathway-data.js"
    if not check(problems, data.is_file(),
                 "pathway/pathway-data.js was not deployed, so the pathway "
                 "page would load with no data at all"):
        return

    text = data.read_text(encoding="utf-8")
    hrefs = sorted(set(re.findall(r'"href":\s*"([^"]+)"', text)))
    check(problems, bool(hrefs),
          "pathway-data.js lists no activity links at all")
    for href in hrefs:
        check(problems, not href.startswith("/") and "://" not in href,
              f"pathway-data.js: {href} is not a relative reference")
        target = (OUT / "pathway" / href).resolve()
        check(problems, str(target).startswith(str(OUT.resolve())),
              f"pathway-data.js: {href} escapes the artefact")
        check(problems, target.is_file(),
              f"pathway-data.js: {href} does not resolve inside the artefact")
    print(f"  the guided pathway, and {len(hrefs)} lab links from it")


def check_labels(problems):
    """4: a draft says so, on its card and on its own page."""
    for activity in apl.activities():
        if activity.status == "reference" or activity.published:
            continue

        page = OUT / "domains" / activity.domain / "activities" / activity.slug \
            / "index.html"
        if page.is_file():
            check(problems, "Draft — public beta" in page.read_text(encoding="utf-8"),
                  f"{activity.domain}/{activity.slug}: draft activity page "
                  "carries no draft label")

        domain_page = OUT / "domains" / activity.domain / "index.html"
        if domain_page.is_file():
            text = domain_page.read_text(encoding="utf-8")
            card = text.partition(f"activities/{activity.slug}/index.html")[2]
            check(problems, "Draft" in card.partition("</li>")[0],
                  f"{activity.domain}/{activity.slug}: its card on the domain "
                  "page carries no Draft badge")


def check_nothing_internal(problems):
    """5: no development material reached the artefact."""
    for name in FORBIDDEN_DIRS:
        check(problems, not (OUT / name).exists(),
              f"{name}/ is development material and must not be deployed, but "
              f"it is in the artefact")

    for path in sorted(OUT.rglob("*")):
        if not path.is_file():
            continue
        where = path.relative_to(OUT).as_posix()
        check(problems, path.name not in FORBIDDEN_FILES,
              f"{where} is an authoring source, not a website file")
        check(problems, path.suffix not in (".py", ".sh", ".json", ".md"),
              f"{where} is not a website file")


def check_base_path(problems):
    """6 and 7: relative references only, and no hard-coded deployment path."""
    result = subprocess.run(
        [sys.executable, str(apl.REPO / "scripts" / "linkcheck.py"),
         "--root", str(OUT)],
        cwd=apl.REPO, capture_output=True, text=True)
    print("  " + result.stdout.strip().replace("\n", "\n  "))
    if result.returncode:
        problems.append("internal links do not all resolve inside the artefact")

    base = apl.site()["basePath"]
    for path in sorted(OUT.rglob("*.html")):
        where = path.relative_to(OUT).as_posix()
        text = path.read_text(encoding="utf-8")
        for reference in HREF_RE.findall(text) + re.findall(
                r'\bsrc\s*=\s*"([^"]*)"', text):
            check(problems, not reference.startswith(base),
                  f"{where}: {reference} hard-codes the Pages project path. "
                  "It would break on a fork, on a custom domain, and when the "
                  "artefact is opened from disk.")


def check_statuses_unchanged(problems):
    """8: the beta changed no metadata and the committed site is untouched."""
    found = apl.activities()
    published = [a for a in found if a.published]
    check(problems, len(published) == 1,
          f"{len(published)} activities are marked published in metadata.json. "
          "The beta is meant to expose drafts through the BUILD, not by "
          "changing any status.")

    committed_home = (apl.REPO / "index.html").read_text(encoding="utf-8")
    check(problems, "Public beta" not in committed_home,
          "the committed index.html carries the beta banner — the site build "
          "and the beta build have been confused")

    for activity in found:
        if activity.published or activity.status == "reference":
            continue
        page = activity.page
        if page.is_file():
            check(problems, "Draft — public beta" not in
                  page.read_text(encoding="utf-8"),
                  f"{apl.rel(page)}: the committed page carries the beta label")


def main():
    if not OUT.is_dir():
        print(f"{apl.rel(OUT)}/ does not exist. Run: "
              "python scripts/build-site.py")
        return 1

    problems = []
    print(f"Checking the deployment artefact in {apl.rel(OUT)}/")
    for step in (check_structure, check_pathway, check_labels,
                 check_nothing_internal, check_base_path,
                 check_statuses_unchanged):
        step(problems)

    total = sum(1 for p in OUT.rglob("*") if p.is_file())
    if problems:
        print(f"\ndeployment artefact: {len(problems)} problem(s):")
        for problem in problems:
            print(f"  {problem}")
        return 1

    print(f"deployment artefact: {total} files, all checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
