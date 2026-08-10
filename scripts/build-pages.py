#!/usr/bin/env python3
"""Generate every page on the site from one template.

    python scripts/build-pages.py
    python scripts/build-pages.py --check

What is generated:

    index.html                                     the home page
    domains/<domain>/index.html                    a domain landing page
    domains/<domain>/activities/<slug>/index.html  an activity page

An activity author writes `activity.html`, which is the contents of <main>
and nothing else. This script wraps it in the shared chrome. So the header,
navigation, breadcrumbs and footer exist once, in templates/page.html, and
adding a navigation item is one edit rather than one edit per page.

That is the single largest structural fix over the reference project, where
the same header, seven-link navigation, breadcrumb trail and three-column
footer were copied verbatim into all seventy-five tool pages.

Two properties worth knowing:

  * The activity listings are written into the pages here, at build time.
    The reference project fetched a catalogue at runtime instead, which meant
    the listing was blank over file://, blank with scripting off, and a
    repository-relative dependency that had to be excluded from every export.

  * Regenerating chrome does NOT staleify any export.
    scripts/build-standalone.py builds from activity.html, which this script
    never touches. A navigation change therefore rewrites every page and no
    exports at all — which is what stops a one-line edit producing a
    multi-megabyte diff nobody reads.
"""

import argparse
import datetime
import sys

import aplbuild as apl


# ---------------------------------------------------------------------------
# Shared fragments
# ---------------------------------------------------------------------------

def nav(root, current):
    """Main navigation. `current` is a domain slug, 'home', or None."""
    items = [('index.html', 'Home', 'home')]
    items += [(f"domains/{d['slug']}/index.html", d['shortName'], d['slug'])
              for d in apl.domains()]

    lines = []
    for href, label, key in items:
        mark = ' aria-current="page"' if key == current else ''
        lines.append(
            f'          <li><a class="site-nav__link" href="{root}{href}"{mark}>'
            f'{apl.escape(label)}</a></li>')
    return "\n".join(lines)


def footer_domains(root):
    return "\n".join(
        f'            <li><a href="{root}domains/{d["slug"]}/index.html">'
        f'{apl.escape(d["name"])}</a></li>'
        for d in apl.domains())


def breadcrumbs(trail):
    """`trail` is a list of (href|None, label). The last entry is the page."""
    if not trail:
        return ""
    items = []
    for href, label in trail[:-1]:
        items.append(f'        <li><a href="{href}">{apl.escape(label)}</a></li>')
    items.append(f'        <li aria-current="page">{apl.escape(trail[-1][1])}</li>')
    return ('\n  <nav class="breadcrumbs container" aria-label="Breadcrumb">\n'
            '    <ol>\n' + "\n".join(items) + '\n    </ol>\n  </nav>\n')


def page(*, path, title, description, canonical_path, root, current,
         main, trail=(), head_extra="", body_scripts="", og_type="website"):
    cfg = apl.site()
    return apl.render(apl.template("page.html"), {
        "generated_banner": apl.GENERATED_BANNER.format(
            source="templates/page.html + " + apl.rel(path).replace("index.html",
                                                                    "").rstrip("/")
            or "data/"),
        "title": apl.escape(title),
        "og_title": apl.escape(title.split(" — ")[0]),
        "description": apl.escape(description),
        "canonical": cfg["site"] + canonical_path,
        "og_type": og_type,
        "site_name": apl.escape(cfg["name"]),
        "tagline": apl.escape(cfg["tagline"]),
        "footer_blurb": apl.escape(
            "Practise technical architecture in the browser. Every activity is "
            "self-contained, openly licensed, and ends with something you can "
            "take to work."),
        "repository": cfg["repository"],
        "root": root,
        "nav": nav(root, current),
        "breadcrumbs": breadcrumbs(trail),
        "main": main,
        "footer_domains": footer_domains(root),
        "head_extra": head_extra,
        "body_scripts": body_scripts,
        "year": datetime.date.today().year,
    })


# ---------------------------------------------------------------------------
# Cards
# ---------------------------------------------------------------------------

def domain_card(domain, root, count):
    if count == 1:
        availability = "1 activity"
    elif count:
        availability = f"{count} activities"
    else:
        availability = "In preparation"
    href = f"{root}domains/{domain['slug']}/index.html"
    return f"""            <li class="card domain--{domain['slug']}">
              <p class="card__eyebrow">{apl.escape(domain['shortName'])}</p>
              <h3 class="card__title"><a href="{href}">{apl.escape(domain['name'])}</a></h3>
              <p class="card__summary">{apl.escape(domain['summary'])}</p>
              <p class="card__question">{apl.escape(domain['practiceQuestion'])}</p>
              <p class="card__meta"><span>{availability}</span><span>Artefact: {apl.escape(domain['artefact'])}</span></p>
            </li>"""


def activity_card(activity, domain):
    """A card on a domain landing page.

    The href is `activities/<slug>/`, not `<slug>/`. The domain page sits at
    domains/<domain>/index.html and its activities one level below that, in
    domains/<domain>/activities/<slug>/ — a distinction that is invisible
    until somebody clicks the link, which is what scripts/linkcheck.py is
    for.
    """
    meta = activity.meta
    return f"""            <li class="card domain--{domain['slug']}">
              <p class="card__eyebrow">{apl.escape(domain['shortName'])}</p>
              <h3 class="card__title"><a href="activities/{apl.escape(meta['slug'])}/index.html">{apl.escape(meta['title'])}</a></h3>
              <p class="card__summary">{apl.escape(meta['summary'])}</p>
              <p class="card__meta"><span>{apl.escape(meta['difficulty'])}</span><span>About {meta['estimatedMinutes']} minutes</span><span>Produces: {apl.escape(meta['artefact']['name'])}</span></p>
            </li>"""


# ---------------------------------------------------------------------------
# The three page kinds
# ---------------------------------------------------------------------------

def home(all_activities):
    cfg = apl.site()
    counts = {d["slug"]: len(apl.activities_in(d["slug"], all_activities))
              for d in apl.domains()}
    cards = "\n".join(domain_card(d, "", counts[d["slug"]]) for d in apl.domains())
    promise = "\n".join(f'            <li>{apl.escape(step)}</li>'
                        for step in cfg["identity"]["promise"])

    main = f"""
    <section class="section" aria-labelledby="page-heading">
      <div class="container">
        <p class="hero__eyebrow" style="color: var(--colour-accent)">Architecture, practised</p>
        <h1 id="page-heading">{apl.escape(cfg['name'])}</h1>
        <p class="hero__lead">{apl.escape(cfg['description'])}</p>
        <ol class="promise">
{promise}
        </ol>
      </div>
    </section>

    <section class="section section--tinted" id="domains" aria-labelledby="domains-heading">
      <div class="container">
        <div class="section__header">
          <h2 id="domains-heading">Domains</h2>
          <p class="prose">Six areas of practice. Each one teaches a method, gives you a
            realistic case to try it on, and ends with an artefact you can take to your
            own system.</p>
        </div>
        <ul class="card-grid">
{cards}
        </ul>
      </div>
    </section>

    <section class="section" aria-labelledby="how-heading">
      <div class="container">
        <div class="section__header">
          <h2 id="how-heading">How these work</h2>
        </div>
        <div class="split">
          <div class="prose">
            <p>Every activity runs entirely in your browser. Nothing is collected, stored
              or sent anywhere, there is no account, and no activity makes a network
              request of any kind.</p>
            <p>Each one can be downloaded as a single self-contained HTML file and used
              offline, embedded in a course page, or adapted for your own teaching. The
              styling is scoped so that an embedded activity cannot disturb the page
              around it.</p>
          </div>
          <div class="panel">
            <h3 class="panel__title">Open and adaptable</h3>
            <p class="text-muted">Code is MIT licensed and the activity content is CC BY 4.0.
              Take an activity, change the scenario to match your own architecture, and
              use it with your team.</p>
          </div>
        </div>
      </div>
    </section>
"""
    return page(
        path=apl.REPO / "index.html",
        title=f"{cfg['name']} — {cfg['tagline']}",
        description=cfg["description"],
        canonical_path="",
        root="",
        current="home",
        main=main,
    )


def domain_page(domain, all_activities):
    cfg = apl.site()
    listed = apl.activities_in(domain["slug"], all_activities)
    root = "../../"

    if listed:
        body = ('        <ul class="card-grid">\n'
                + "\n".join(activity_card(a, domain) for a in listed)
                + "\n        </ul>")
    else:
        body = f"""        <div class="placeholder">
          <h3 class="placeholder__title">In preparation</h3>
          <p class="prose">No activities have been published in this domain yet. The
            question this domain teaches people to ask is
            <em>{apl.escape(domain['practiceQuestion'])}</em>, and the artefact it
            produces is {apl.escape(domain['artefact'].lower())}</p>
        </div>"""

    main = f"""
    <section class="section domain--{domain['slug']}" aria-labelledby="page-heading">
      <div class="container">
        <p class="hero__eyebrow" style="color: var(--card-accent, var(--colour-accent))">{apl.escape(domain['shortName'])}</p>
        <h1 id="page-heading">{apl.escape(domain['name'])}</h1>
        <p class="hero__lead">{apl.escape(domain['summary'])}</p>
      </div>
    </section>

    <section class="section section--tinted" aria-labelledby="activities-heading">
      <div class="container">
        <div class="section__header">
          <h2 id="activities-heading">Activities</h2>
        </div>
{body}
      </div>
    </section>
"""
    return page(
        path=apl.REPO / "domains" / domain["slug"] / "index.html",
        title=f"{domain['name']} — {cfg['name']}",
        description=domain["summary"],
        canonical_path=f"domains/{domain['slug']}/",
        root=root,
        current=domain["slug"],
        main=main,
        trail=[(f"{root}index.html", "Home"),
               (f"{root}index.html#domains", "Domains"),
               (None, domain["name"])],
    )


def activity_page(activity, domain):
    cfg = apl.site()
    root = apl.to_root(activity.dir)
    fragment = activity.fragment
    if not fragment.exists():
        raise SystemExit(
            f"{apl.rel(activity.dir)}: no activity.html. An activity folder holds "
            "activity.html (the contents of <main>), activity.css, activity.js, "
            "metadata.json and teaching-notes.md; index.html is generated.")

    head_extra = "\n".join([
        f'  <link rel="stylesheet" href="{root}components/activity-shell.css">',
        f'  <link rel="stylesheet" href="{root}components/activity-kit.css">',
        '  <link rel="stylesheet" href="activity.css">',
    ])

    body = fragment.read_text(encoding="utf-8")
    scripts = [
        f'  <script src="{root}components/activity-shell.js" defer></script>',
        f'  <script src="{root}components/activity-fullscreen.js" defer></script>',
        f'  <script src="{root}components/copy-activity.js" defer></script>',
    ]
    # Conditional components, decided from the markup rather than declared, so
    # a page cannot ask for a component it does not use or forget one it does.
    if "data-learner-help" in body:
        scripts.append(f'  <script src="{root}components/learner-help.js" defer></script>')
    if "data-artefact-export" in body:
        scripts.append(f'  <script src="{root}components/artefact-export.js" defer></script>')
    if "data-estate-diagram" in body:
        scripts.append(f'  <script src="{root}components/estate-diagram.js" defer></script>')
    if "data-term-tips" in body:
        scripts.append(f'  <script src="{root}components/term-tip.js" defer></script>')
    # A shared estate, embedded by build-estates.py. Loads before copy.js
    # because the copy refers to it.
    if (activity.dir / "estate.js").exists():
        scripts.append('  <script src="estate.js" defer></script>')
    if (activity.dir / "copy.js").exists():
        scripts.append('  <script src="copy.js" defer></script>')
    scripts.append('  <script src="activity.js" defer></script>')

    utilities = f"""
    <!-- Utility controls, last inside <main> so they do not sit in a section
         that starts hidden: somebody reusing this should not have to work
         through the activity to expand or copy it. Full screen travels into an
         exported copy; Copy and Download do not. Both blocks are generated —
         see scripts/aplbuild.py. -->
    <div class="section" data-activity-utilities>
      <div class="container">
        <div class="activity-utilities">
{apl.fullscreen_control()}
{apl.trainer_controls(activity.slug)}
        </div>
      </div>
    </div>
"""

    canonical = f"domains/{domain['slug']}/activities/{activity.slug}/"
    return page(
        path=activity.page,
        title=f"{activity.meta['title']} — {cfg['name']}",
        description=activity.meta["summary"],
        canonical_path=canonical,
        root=root,
        current=domain["slug"],
        main=body.rstrip("\n") + "\n" + utilities,
        trail=[(f"{root}index.html", "Home"),
               (f"{root}index.html#domains", "Domains"),
               (f"{root}domains/{domain['slug']}/index.html", domain["name"]),
               (None, activity.meta["title"])],
        head_extra=head_extra,
        body_scripts="\n".join(scripts),
        og_type="article",
    )


# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    apl.add_check_argument(parser)
    args = parser.parse_args()

    result = apl.Result(args.check)
    found = apl.activities()
    by_slug = apl.domain_map()

    result.emit(apl.REPO / "index.html", home(found))

    for domain in apl.domains():
        result.emit(apl.REPO / "domains" / domain["slug"] / "index.html",
                    domain_page(domain, found))

    for activity in found:
        if activity.status == "reference":
            # A reference activity exercises the export pipeline and is not
            # part of the site, so it gets no page and no listing.
            continue
        result.emit(activity.page, activity_page(activity, by_slug[activity.domain]))

    return result.finish("pages")


if __name__ == "__main__":
    sys.exit(main())
