#!/usr/bin/env python3
"""Generate every page on the site from one template.

    python scripts/build-pages.py
    python scripts/build-pages.py --check
    python scripts/build-pages.py --preview

What is generated:

    index.html                                     the home page
    domains/<domain>/index.html                    a domain landing page
    domains/<domain>/activities/<slug>/index.html  an activity page

    preview/index.html                             --preview only
    preview/domains/<domain>/index.html            --preview only

THE PUBLIC SITE AND THE REVIEW BUILD
    Only `published` activities are listed on the public site. That is one
    rule, in aplbuild.activities_in, and this script never works around it.

    But an activity's page is generated whatever its status, so during
    development every draft has a working page that nothing links to. That is
    fine for the site and useless for review: the reviewer's actual job is to
    open the home page, pick a domain and click through to the thing.

    --preview writes a second, git-ignored set of listings into preview/ that
    include drafts and label each one. It links to the same activity pages the
    site would link to. Nothing is duplicated, no status is changed, and the
    directory is never deployed, so the publishing rule holds without the
    reviewer having to fight it.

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

#: Where the local review build is written. Ignored by git and never
#: deployed: it exists so that somebody reviewing unfinished work can reach it
#: from a home page, without that work being published to do so.
PREVIEW_DIR = apl.REPO / "preview"

#: Review pages are local, but a stray copy on a server should still not be
#: indexed alongside the real one.
NOINDEX = '  <meta name="robots" content="noindex, nofollow">'


# ---------------------------------------------------------------------------
# Shared fragments
# ---------------------------------------------------------------------------

def count_line(listed, preview):
    """The derived count under an 'Activities' heading."""
    if not listed:
        return ""
    drafts = sum(1 for a in listed if not a.published)
    sentence = f"{activity_count(len(listed))} in this domain."
    if preview and drafts:
        sentence += (f" {apl.number_word(drafts).capitalize()} still in draft, "
                     "listed here because this is the review build.")
    return f'\n          <p class="prose">{sentence}</p>'


def review_banner(preview, listed, domain=None):
    """The banner that says, on every review page, that this is not the site.

    Stated in words at the top of the page rather than implied by a colour or
    a URL, because the whole hazard of a review build is somebody reading a
    draft and believing it shipped.
    """
    if not preview:
        return ""
    drafts = sum(1 for a in listed if not a.published)
    where = "this domain" if domain else "the repository"
    return f"""
    <section class="section">
      <div class="container">
        <div class="placeholder">
          <h2 class="placeholder__title">Local review build</h2>
          <p class="prose">This is not the public site. It lists every activity in
            {where}, including the {apl.number_word(drafts)} still in draft, so that
            unfinished work can be opened and reviewed without publishing it. Each card
            says which it is. The public site, built from the same files, lists
            published activities only.</p>
        </div>
      </div>
    </section>
"""

def home_href(root, preview):
    return f"{root}preview/index.html" if preview else f"{root}index.html"


def domain_href(root, slug, preview):
    """Where a domain link goes.

    Written once, because every link into a domain — navigation, footer, home
    page card, breadcrumb — has to stay inside whichever build it was
    generated for. A review page linking to the public domain page would drop
    the reviewer back out of the review build at the first click, which is
    exactly the failure this function exists to make impossible.
    """
    if preview:
        return f"{root}preview/domains/{slug}/index.html"
    return f"{root}domains/{slug}/index.html"


def nav(root, current, preview=False):
    """Main navigation. `current` is a domain slug, 'home', or None."""
    items = [(home_href(root, preview), 'Home', 'home')]
    items += [(domain_href(root, d['slug'], preview), d['shortName'], d['slug'])
              for d in apl.domains()]

    lines = []
    for href, label, key in items:
        mark = ' aria-current="page"' if key == current else ''
        lines.append(
            f'          <li><a class="site-nav__link" href="{href}"{mark}>'
            f'{apl.escape(label)}</a></li>')
    return "\n".join(lines)


def footer_domains(root, preview=False):
    return "\n".join(
        f'            <li><a href="{domain_href(root, d["slug"], preview)}">'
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
         main, trail=(), head_extra="", body_scripts="", og_type="website",
         preview=False):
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
        "home": home_href(root, preview),
        "nav": nav(root, current, preview),
        "breadcrumbs": breadcrumbs(trail),
        "main": main,
        "footer_domains": footer_domains(root, preview),
        "head_extra": head_extra,
        "body_scripts": body_scripts,
        "year": datetime.date.today().year,
    })


# ---------------------------------------------------------------------------
# Cards
# ---------------------------------------------------------------------------

def activity_count(count):
    """'4 activities', '1 activity', or '' for none.

    Every count on a card comes through here, from the length of the very
    list that card links to. Nothing counts activities by hand.
    """
    if not count:
        return ""
    return "1 activity" if count == 1 else f"{count} activities"


def domain_card(domain, root, listed, preview=False):
    """A card on the home page. `listed` is the activities it links to."""
    if listed:
        availability = activity_count(len(listed))
    elif preview:
        availability = "No activities yet"
    else:
        availability = "In preparation"

    drafts = sum(1 for a in listed if not a.published)
    draft_note = f"<span>{drafts} in draft</span>" if preview and drafts else ""

    href = domain_href(root, domain['slug'], preview)
    return f"""            <li class="card domain--{domain['slug']}">
              <p class="card__eyebrow">{apl.escape(domain['shortName'])}</p>
              <h3 class="card__title"><a href="{href}">{apl.escape(domain['name'])}</a></h3>
              <p class="card__summary">{apl.escape(domain['summary'])}</p>
              <p class="card__question">{apl.escape(domain['practiceQuestion'])}</p>
              <p class="card__meta"><span>{availability}</span>{draft_note}<span>Artefact: {apl.escape(domain['artefact'])}</span></p>
            </li>"""


def activity_card(activity, domain, root="", preview=False):
    """A card on a domain landing page.

    On the public site the href is `activities/<slug>/`, not `<slug>/`. The
    domain page sits at domains/<domain>/index.html and its activities one
    level below that, in domains/<domain>/activities/<slug>/ — a distinction
    that is invisible until somebody clicks the link, which is what
    scripts/linkcheck.py is for.

    A review page sits outside the domain folder, so it addresses the same
    activity page from the repository root instead. Either way the link lands
    on the one generated index.html: a draft has no second copy of itself.
    """
    meta = activity.meta
    if preview:
        href = (f"{root}domains/{apl.escape(domain['slug'])}/activities/"
                f"{apl.escape(meta['slug'])}/index.html")
    else:
        href = f"activities/{apl.escape(meta['slug'])}/index.html"

    # Status is named in words, never carried by colour, and shown only in the
    # review build — the public site lists published activities and nothing
    # else, so a badge there would read "Published" on every card.
    badge = ""
    if preview:
        badge = ('\n              <p><span class="badge">'
                 '<span class="badge__dot" aria-hidden="true"></span>'
                 f'{apl.escape(meta["status"].capitalize())}</span></p>')

    return f"""            <li class="card domain--{domain['slug']}">
              <p class="card__eyebrow">{apl.escape(domain['shortName'])}</p>
              <h3 class="card__title"><a href="{href}">{apl.escape(meta['title'])}</a></h3>{badge}
              <p class="card__summary">{apl.escape(meta['summary'])}</p>
              <p class="card__meta"><span>{apl.escape(meta['difficulty'])}</span><span>About {meta['estimatedMinutes']} minutes</span><span>Produces: {apl.escape(meta['artefact']['name'])}</span></p>
            </li>"""


# ---------------------------------------------------------------------------
# The three page kinds
# ---------------------------------------------------------------------------

def home(all_activities, preview=False):
    cfg = apl.site()
    root = "../" if preview else ""

    groups = apl.domain_groups()
    listings = {d["slug"]: apl.activities_in(d["slug"], all_activities,
                                             include_unpublished=preview)
                for group in groups for d in group["domains"]}
    promise = "\n".join(f'            <li>{apl.escape(step)}</li>'
                        for step in cfg["identity"]["promise"])

    listed_everywhere = [a for domain_list in listings.values() for a in domain_list]

    # One block per declared group, so the eight technical domains are counted
    # and introduced together and discovery sits below them under its own
    # heading rather than reading as a ninth peer. Both the sentence and the
    # cards under it come from the same group["domains"] list, so a domain
    # added to the taxonomy changes the count by being rendered.
    blocks = []
    for index, group in enumerate(groups):
        members = group["domains"]
        group_cards = "\n".join(
            domain_card(d, root, listings[d["slug"]], preview) for d in members)
        opening = (f"{apl.counted(len(members), group['countNoun'])}. "
                   if group.get("countNoun") else "")
        # The first block keeps #domains: it is what every breadcrumb and the
        # "Domains" nav entry point at, and it is where the list starts.
        anchor = ' id="domains"' if index == 0 else ""
        heading = f"group-{group['slug']}-heading"
        blocks.append(f"""
    <section class="section section--tinted"{anchor} aria-labelledby="{heading}">
      <div class="container">
        <div class="section__header">
          <h2 id="{heading}">{apl.escape(group['title'])}</h2>
          <p class="prose">{opening}{apl.escape(group['blurb'])}</p>
        </div>
        <ul class="card-grid">
{group_cards}
        </ul>
      </div>
    </section>
""")
    domain_sections = "".join(blocks)

    main = f"""{review_banner(preview, listed_everywhere)}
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

{domain_sections}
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
        path=(PREVIEW_DIR / "index.html") if preview else (apl.REPO / "index.html"),
        title=(f"Review — {cfg['name']}" if preview
               else f"{cfg['name']} — {cfg['tagline']}"),
        description=cfg["description"],
        canonical_path="",
        root=root,
        current="home",
        main=main,
        head_extra=NOINDEX if preview else "",
        preview=preview,
    )


def domain_page(domain, all_activities, preview=False):
    cfg = apl.site()
    listed = apl.activities_in(domain["slug"], all_activities,
                               include_unpublished=preview)
    root = "../../../" if preview else "../../"

    if listed:
        body = ('        <ul class="card-grid">\n'
                + "\n".join(activity_card(a, domain, root, preview)
                            for a in listed)
                + "\n        </ul>")
    elif preview:
        # Genuinely nothing, rather than nothing that has been published. The
        # distinction matters here: an empty domain page in the review build
        # otherwise looks like the filtering bug it exists to work around.
        body = f"""        <div class="placeholder">
          <h3 class="placeholder__title">Empty</h3>
          <p class="prose">This domain has no activities at all yet — not a draft, not a
            published one. The question it teaches people to ask is
            <em>{apl.escape(domain['practiceQuestion'])}</em>, and the artefact it
            produces is {apl.escape(domain['artefact'].lower())}</p>
        </div>"""
    else:
        body = f"""        <div class="placeholder">
          <h3 class="placeholder__title">In preparation</h3>
          <p class="prose">No activities have been published in this domain yet. The
            question this domain teaches people to ask is
            <em>{apl.escape(domain['practiceQuestion'])}</em>, and the artefact it
            produces is {apl.escape(domain['artefact'].lower())}</p>
        </div>"""

    main = f"""{review_banner(preview, listed, domain)}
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
          <h2 id="activities-heading">Activities</h2>{count_line(listed, preview)}
        </div>
{body}
      </div>
    </section>
"""
    home_page = home_href(root, preview)
    return page(
        path=((PREVIEW_DIR / "domains" / domain["slug"] / "index.html") if preview
              else apl.REPO / "domains" / domain["slug"] / "index.html"),
        title=(f"Review: {domain['name']} — {cfg['name']}" if preview
               else f"{domain['name']} — {cfg['name']}"),
        description=domain["summary"],
        canonical_path=f"domains/{domain['slug']}/",
        root=root,
        current=domain["slug"],
        main=main,
        trail=[(home_page, "Home"),
               (f"{home_page}#domains", "Domains"),
               (None, domain["name"])],
        head_extra=NOINDEX if preview else "",
        preview=preview,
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

def build_preview(found):
    """Write the local review build: a home page and one page per domain.

    Only the listings are rebuilt. An activity's own page is generated for
    every non-reference activity regardless of status and already exists —
    what a draft has never had is anything linking to it. So this adds the
    links and nothing else. There is no second copy of an activity, no second
    catalogue, and no status anywhere is changed to produce it.
    """
    result = apl.Result(check=False)
    result.emit(PREVIEW_DIR / "index.html", home(found, preview=True))
    for domain in apl.domains():
        result.emit(PREVIEW_DIR / "domains" / domain["slug"] / "index.html",
                    domain_page(domain, found, preview=True))
    return result.finish("review build (preview/, not committed)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    apl.add_check_argument(parser)
    parser.add_argument(
        "--preview", action="store_true",
        help="also write the local review build to preview/, which lists "
             "draft activities as well as published ones")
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

    status = result.finish("pages")

    # The review build is written but never checked, because it is never
    # committed: there is nothing for it to be stale against. It is written
    # under --check too, so that `--check --preview` can refresh the review
    # build without rewriting — and so silently un-staleing — the site.
    if args.preview:
        status = build_preview(found) or status

    return status


if __name__ == "__main__":
    sys.exit(main())
