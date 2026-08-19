#!/usr/bin/env python3
"""Generate every page on the site from one template.

    python scripts/build-pages.py
    python scripts/build-pages.py --check
    python scripts/build-pages.py --preview
    python scripts/build-pages.py --beta        (scripts/build-site.py runs this)

What is generated:

    index.html                                     the home page
    pathway/index.html                             the guided pathway
    domains/<domain>/index.html                    a domain landing page
    domains/<domain>/activities/<slug>/index.html  an activity page

    preview/index.html                             --preview only
    preview/domains/<domain>/index.html            --preview only

    _site/**                                       --beta only

THREE BUILDS, ONE PUBLISHING RULE
    Only `published` activities are listed on the SITE build. That is one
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

    --beta writes the public beta into _site/: the same widening, but as a
    whole self-contained site rather than a set of extra listings, because
    that is what gets uploaded to GitHub Pages. It is git-ignored too. Again
    no status changes: `drafts` is a property of the BUILD, never of the
    activity, so there is exactly one place — SITE, REVIEW and BETA, below —
    where the answer to "does this list unpublished work?" is written down.

    The three differ ONLY in the fields of a Build. Anything that reads
    `if preview` somewhere else is a bug waiting to happen, which is why the
    boolean was replaced by this object.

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
import pathlib
import sys

import aplbuild as apl

#: Where the local review build is written. Ignored by git and never
#: deployed: it exists so that somebody reviewing unfinished work can reach it
#: from a home page, without that work being published to do so.
PREVIEW_DIR = apl.REPO / "preview"

#: Where the public beta deployment artefact is written. Ignored by git and
#: rebuilt from scratch by scripts/build-site.py, which is what GitHub Actions
#: uploads to Pages.
DIST_DIR = apl.REPO / "_site"

#: Review pages are local, but a stray copy on a server should still not be
#: indexed alongside the real one. The beta IS the published site, so it does
#: not carry this.
NOINDEX = '  <meta name="robots" content="noindex, nofollow">'


# ---------------------------------------------------------------------------
# The three builds
# ---------------------------------------------------------------------------

class Build:
    """One of the three builds this script can produce.

    Every difference between them is a field here, and nothing else in this
    file asks which build it is by name. That is the point: "does this list
    unpublished work?" has one answer per build, written once.

    key             'site', 'review' or 'beta', for messages
    out             where pages are written
    root_home       relative path from the home page back to `out`
    root_domain     relative path from a domain page back to `out`
    drafts          list activities that are not published
    badges          'none', 'drafts' or 'all' — which cards carry a status badge
    preview_links   address other pages inside preview/ rather than at the root
    noindex         ask search engines not to index
    banner          None, 'review' or 'beta'
    external_docs   send footer docs links to the repository on GitHub rather
                    than to the Markdown beside the page, for builds that do
                    not ship docs/
    pathway         generate pathway/index.html. The review build does not:
                    it writes listings only, and its "Build an architecture"
                    link resolves to the one committed pathway page, which is
                    the same page a learner would meet
    """

    def __init__(self, key, out, *, root_home, root_domain, drafts, badges,
                 preview_links, noindex, banner, external_docs, pathway=True):
        self.key = key
        self.out = out
        self.root_home = root_home
        self.root_domain = root_domain
        self.drafts = drafts
        self.badges = badges
        self.preview_links = preview_links
        self.noindex = noindex
        self.banner = banner
        self.external_docs = external_docs
        self.pathway = pathway

    @property
    def head_extra(self):
        return NOINDEX if self.noindex else ""


#: The committed public site. Published activities only — this is the one that
#: honours the publishing rule, and it is the one in the repository.
SITE = Build(
    "site", apl.REPO, root_home="", root_domain="../../", drafts=False,
    badges="none", preview_links=False, noindex=False, banner=None,
    external_docs=False)

#: The local review build in preview/. Nested one level inside the repository,
#: hence the deeper roots.
REVIEW = Build(
    "review", PREVIEW_DIR, root_home="../", root_domain="../../../",
    drafts=True, badges="all", preview_links=True, noindex=True,
    banner="review", external_docs=False, pathway=False)

#: The public beta artefact in _site/. Mirrors the site's shape exactly, so
#: its roots are the site's roots; it lists drafts and labels them.
BETA = Build(
    "beta", DIST_DIR, root_home="", root_domain="../../", drafts=True,
    badges="drafts", preview_links=False, noindex=False, banner="beta",
    external_docs=True)


# ---------------------------------------------------------------------------
# Shared fragments
# ---------------------------------------------------------------------------

def count_line(listed, build):
    """The derived count under an 'Activities' heading."""
    if not listed:
        return ""
    drafts = sum(1 for a in listed if not a.published)
    sentence = f"{activity_count(len(listed))} in this domain."
    if len(listed) > 1:
        sentence += (" They are listed in the order to work through them, "
                     "from Foundational to Advanced.")
    if build.drafts and drafts:
        if build.banner == "beta":
            sentence += (f" {apl.number_word(drafts).capitalize()} still in "
                         "draft, and labelled as such on the card.")
        else:
            sentence += (f" {apl.number_word(drafts).capitalize()} still in "
                         "draft, listed here because this is the review build.")
    return f'\n          <p class="prose">{sentence}</p>'


def banner(build, listed, domain=None):
    """The block that says which build a page belongs to.

    Stated in words at the top of the page rather than implied by a colour or
    a URL, because the hazard of any draft-inclusive build is somebody reading
    unfinished work and believing it shipped. The review build says it loudly;
    the beta says it once, quietly, and lets the per-card labels do the rest.
    """
    drafts = sum(1 for a in listed if not a.published)

    if build.banner == "review":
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

    if build.banner == "beta" and drafts:
        where = "here" if domain else "on this site"
        return f"""
    <section class="section">
      <div class="container">
        <p><span class="badge"><span class="badge__dot" aria-hidden="true"></span>Public beta</span></p>
        <p class="text-muted">{apl.number_word(drafts).capitalize()} of the activities {where} are
          still in draft. They are complete and usable; their wording and worked
          examples may still change. Each one is marked Draft where it appears.</p>
      </div>
    </section>
"""

    return ""


def draft_note(activity, build):
    """The label at the top of a draft activity's own page.

    A badge and one sentence. The word 'Draft' carries the meaning; the dot is
    decorative and hidden, so nothing here depends on colour.
    """
    if not (build.banner == "beta" and not activity.published):
        return ""
    return """
    <div class="section">
      <div class="container">
        <p><span class="badge"><span class="badge__dot" aria-hidden="true"></span>Draft — public beta</span></p>
        <p class="text-muted">This activity is complete and usable, but still under
          review. Its wording and worked examples may still change.</p>
      </div>
    </div>
"""


def home_href(root, build):
    return f"{root}preview/index.html" if build.preview_links else f"{root}index.html"


def domain_href(root, slug, build):
    """Where a domain link goes.

    Written once, because every link into a domain — navigation, footer, home
    page card, breadcrumb — has to stay inside whichever build it was
    generated for. A review page linking to the public domain page would drop
    the reviewer back out of the review build at the first click, which is
    exactly the failure this function exists to make impossible.
    """
    if build.preview_links:
        return f"{root}preview/domains/{slug}/index.html"
    return f"{root}domains/{slug}/index.html"


def docs_href(root, name, build):
    """A footer link into docs/.

    docs/ is contributor material, so the deployment artefact does not carry
    it. Rather than leave a dead link, a build that does not ship docs/ points
    at the rendered copy on GitHub — which is also the better read, because a
    server handing a browser a .md file offers a download rather than a page.
    """
    if build.external_docs:
        return f"{apl.site()['repository']}/blob/main/docs/{name}"
    return f"{root}docs/{name}"


def pathway_href(root):
    """Where the guided pathway lives.

    One page, and the same one from every build: the review build writes
    listings rather than a whole site, and sending a reviewer to a pathway
    page that does not exist under preview/ would be worse than sending them
    to the real one.
    """
    return f"{root}pathway/index.html"


def nav(root, current, build):
    """Main navigation. `current` is a domain slug, 'home', 'pathway', or None."""
    items = [(home_href(root, build), 'Home', 'home'),
             (pathway_href(root), 'Pathway', 'pathway')]
    items += [(domain_href(root, d['slug'], build), d['shortName'], d['slug'])
              for d in apl.domains()]

    lines = []
    for href, label, key in items:
        mark = ' aria-current="page"' if key == current else ''
        lines.append(
            f'          <li><a class="site-nav__link" href="{href}"{mark}>'
            f'{apl.escape(label)}</a></li>')
    return "\n".join(lines)


def footer_domains(root, build):
    return "\n".join(
        f'            <li><a href="{domain_href(root, d["slug"], build)}">'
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
         main, build, trail=(), head_extra="", body_scripts="",
         og_type="website"):
    cfg = apl.site()
    # The build contributes its own <head> lines — currently only noindex —
    # so no caller has to remember to ask for them.
    head_extra = "\n".join(x for x in (build.head_extra, head_extra) if x)
    return apl.render(apl.template("page.html"), {
        # Named relative to the build's own root, so a page in the deployment
        # artefact points at the activity folder it came from rather than at
        # its own copy under _site/.
        "generated_banner": apl.GENERATED_BANNER.format(
            source="templates/page.html + "
                   + pathlib.Path(path).relative_to(build.out).as_posix()
                   .replace("index.html", "").rstrip("/")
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
        "home": home_href(root, build),
        "nav": nav(root, current, build),
        "breadcrumbs": breadcrumbs(trail),
        "main": main,
        "footer_domains": footer_domains(root, build),
        "docs_authoring": docs_href(root, "authoring-an-activity.md", build),
        "docs_accessibility": docs_href(root, "accessibility.md", build),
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


def domain_card(domain, root, listed, build):
    """A card on the home page. `listed` is the activities it links to."""
    if listed:
        availability = activity_count(len(listed))
    elif build.drafts:
        availability = "No activities yet"
    else:
        availability = "In preparation"

    drafts = sum(1 for a in listed if not a.published)
    draft_count = f"<span>{drafts} in draft</span>" if build.drafts and drafts else ""

    href = domain_href(root, domain['slug'], build)
    return f"""            <li class="card domain--{domain['slug']}">
              <p class="card__eyebrow">{apl.escape(domain['shortName'])}</p>
              <h3 class="card__title"><a href="{href}">{apl.escape(domain['name'])}</a></h3>
              <p class="card__summary">{apl.escape(domain['summary'])}</p>
              <p class="card__question">{apl.escape(domain['practiceQuestion'])}</p>
              <p class="card__meta"><span>{availability}</span>{draft_count}<span>Artefact: {apl.escape(domain['artefact'])}</span></p>
            </li>"""


def level_badge(meta):
    """The difficulty of an activity, as a mark a learner can read at a glance.

    The word carries the meaning; the three-cell meter beside it is hidden
    from assistive technology and drawn from the same rank, so it can never
    say something the word does not. Nothing here depends on colour.
    """
    rank = apl.difficulty_rank(meta)
    cells = "".join(
        f'<i class="level__cell{" level__cell--on" if i <= rank else ""}"></i>'
        for i in range(len(apl.DIFFICULTIES)))
    return (f'<span class="level" data-level="{rank + 1}">'
            f'<span class="level__meter" aria-hidden="true">{cells}</span>'
            f'{apl.escape(meta["difficulty"])}</span>')


def level_legend(listed):
    """What the levels mean, listed once above a domain's cards.

    Only the levels this domain actually uses. A domain holding one
    Foundational activity explained "builds on a Foundational activity in the
    same domain" for a level no card on the page carried, which reads as a
    gap rather than as a scheme. With one level in use the legend says
    nothing a single badge does not, so it is left off entirely.
    """
    present = [name for name in apl.DIFFICULTIES
               if any(a.meta["difficulty"] == name for a in listed)]
    if len(present) < 2:
        return ""
    items = "".join(
        f'<li>{level_badge({"difficulty": name})} '
        f'<span>{apl.escape(apl.DIFFICULTY_MEANING[name])}</span></li>'
        for name in present)
    return f'<ul class="level-legend" aria-label="Levels">{items}</ul>'


def activity_card(activity, domain, root, build):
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
    if build.preview_links:
        href = (f"{root}domains/{apl.escape(domain['slug'])}/activities/"
                f"{apl.escape(meta['slug'])}/index.html")
    else:
        href = f"activities/{apl.escape(meta['slug'])}/index.html"

    # Status is named in words and never carried by colour. The site lists
    # published activities and nothing else, so a badge there would read
    # "Published" on every card; the beta labels only what is not published,
    # for the same reason; the review build labels everything, because a
    # reviewer is looking at statuses.
    show = build.badges == "all" or (build.badges == "drafts"
                                     and not activity.published)
    badge = ""
    if show:
        badge = ('\n              <p><span class="badge">'
                 '<span class="badge__dot" aria-hidden="true"></span>'
                 f'{apl.escape(meta["status"].capitalize())}</span></p>')

    return f"""            <li class="card domain--{domain['slug']}">
              <p class="card__eyebrow">{apl.escape(domain['shortName'])}</p>
              <h3 class="card__title"><a href="{href}">{apl.escape(meta['title'])}</a></h3>{badge}
              <p class="card__summary">{apl.escape(meta['summary'])}</p>
              <p class="card__meta">{level_badge(meta)}<span>About {meta['estimatedMinutes']} minutes</span><span>Produces: {apl.escape(meta['artefact']['name'])}</span></p>
            </li>"""


# ---------------------------------------------------------------------------
# The three page kinds
# ---------------------------------------------------------------------------

def home(all_activities, build):
    cfg = apl.site()
    root = build.root_home

    groups = apl.domain_groups()
    listings = {d["slug"]: apl.activities_in(d["slug"], all_activities,
                                             include_unpublished=build.drafts)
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
            domain_card(d, root, listings[d["slug"]], build) for d in members)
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

    # The two routes. The guided pathway first, because a learner arriving
    # with no idea where to start needs one obvious door rather than nine.
    # The library stays exactly where it was and keeps working on its own:
    # this product is a course AND a reference, and neither is a mode of the
    # other.
    #
    # Deliberately NO "continue where you left off" here. The pathway's
    # progress lives in the learner's browser storage, and a root page that
    # read it would have to guess before the pathway page had run — over
    # file:// in particular, where a stored project belongs to whatever
    # origin the browser decided the file has. The pathway itself knows
    # whether it is starting or resuming, and says so on arrival.
    pathway_section = f"""
    <section class="section section--route" aria-labelledby="pathway-heading">
      <div class="container">
        <div class="split split--wide">
          <div>
            <p class="hero__eyebrow" style="color: var(--colour-accent)">Start here</p>
            <h2 id="pathway-heading">Build an architecture</h2>
            <p class="prose">Follow one guided pathway through all nine domains, applying each
              method to the same fictional retail estate. Your decisions accumulate: what you
              record at Discovery becomes the thing a connection conflicts with at Integration,
              and a placement at Runtime is judged against a driver you kept in the first ten
              minutes.</p>
            <p class="prose">It finishes in the Architecture Studio, where you can switch lens,
              stress the design, revise it, and export an Architecture Design Pack built from
              your own work.</p>
            <p>
              <a class="button button--primary" href="{pathway_href(root)}">Start architecture pathway</a>
            </p>
            <p class="text-muted">No account. The project is stored in your own browser, never
              sent anywhere, and you can export or delete it whenever you like.</p>
          </div>
          <div class="panel">
            <h3 class="panel__title">What you end up with</h3>
            <ul>
              <li>A problem statement and the drivers behind it</li>
              <li>Decision records with their trade-offs and revisit triggers</li>
              <li>Responsibility, integration, identity, data and runtime views</li>
              <li>A degradation plan tested against failure scenarios</li>
              <li>A coherence review, and an evolution sequence</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
"""

    library_intro = """
    <section class="section" aria-labelledby="library-heading">
      <div class="container">
        <div class="section__header">
          <p class="hero__eyebrow">Or</p>
          <h2 id="library-heading">Practise a concept</h2>
          <p class="prose">Jump straight to an individual architecture lab. Each one teaches one
            idea, takes about twenty minutes, stands entirely on its own, and stores nothing.</p>
        </div>
      </div>
    </section>
"""

    main = f"""{banner(build, listed_everywhere)}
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
{pathway_section}{library_intro}{domain_sections}
    <section class="section" aria-labelledby="how-heading">
      <div class="container">
        <div class="section__header">
          <h2 id="how-heading">How these work</h2>
        </div>
        <div class="split">
          <div class="prose">
            <p>Everything runs entirely in your browser. There is no account, no analytics,
              and no network request of any kind &mdash; from an activity or from the pathway.</p>
            <p>An individual activity stores nothing at all: what you type into one is gone
              when you close the tab. The guided pathway is the one exception, and only
              because work has to accumulate across nine stages: it keeps your project in
              your own browser, on your own device, and you can export or delete it from
              the pathway page at any time. Nothing is transmitted either way.</p>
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
        path=build.out / "index.html",
        title=(f"Review — {cfg['name']}" if build.banner == "review"
               else f"{cfg['name']} — {cfg['tagline']}"),
        description=cfg["description"],
        canonical_path="",
        root=root,
        current="home",
        main=main,
        build=build,
    )


def domain_page(domain, all_activities, build):
    cfg = apl.site()
    listed = apl.activities_in(domain["slug"], all_activities,
                               include_unpublished=build.drafts)
    root = build.root_domain

    if listed:
        body = ('        <ul class="card-grid">\n'
                + "\n".join(activity_card(a, domain, root, build)
                            for a in listed)
                + "\n        </ul>")
    elif build.drafts:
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

    main = f"""{banner(build, listed, domain)}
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
          <h2 id="activities-heading">Activities</h2>{count_line(listed, build)}
          {level_legend(listed)}
        </div>
{body}
      </div>
    </section>
"""
    home_page = home_href(root, build)
    return page(
        path=build.out / "domains" / domain["slug"] / "index.html",
        title=(f"Review: {domain['name']} — {cfg['name']}"
               if build.banner == "review"
               else f"{domain['name']} — {cfg['name']}"),
        description=domain["summary"],
        canonical_path=f"domains/{domain['slug']}/",
        root=root,
        current=domain["slug"],
        main=main,
        build=build,
        trail=[(home_page, "Home"),
               (f"{home_page}#domains", "Domains"),
               (None, domain["name"])],
    )


def activity_facts(meta):
    """Level, length and artefact, under the title of an activity page.

    The card said these on the way in; the page repeats them once, in the same
    words, so a learner arriving from a link elsewhere still knows what they
    have opened before reading further.
    """
    return (f'<p class="activity-facts">{level_badge(meta)}'
            f'<span>About {meta["estimatedMinutes"]} minutes</span>'
            f'<span>Produces: {apl.escape(meta["artefact"]["name"])}</span></p>')


def with_facts(body, activity):
    """Insert the facts strip after the fragment's <h1>.

    Every activity.html opens with a hero whose <h1> is the title. The strip
    goes straight after it, before the lead. An activity without an <h1> is a
    build failure: the strip is part of the page contract now, and a page
    silently missing it is the kind of drift this script exists to prevent.
    """
    close = "</h1>"
    at = body.find(close)
    if at < 0:
        raise SystemExit(
            f"{apl.rel(activity.fragment)}: no <h1>. An activity fragment opens "
            "with its title in an <h1>; the level and length are written in "
            "under it.")
    at += len(close)
    return body[:at] + "\n        " + activity_facts(activity.meta) + body[at:]


def activity_nav(activity, domain, siblings, root, build):
    """Previous and next within the domain, in learning order.

    `siblings` is the domain's listed activities in the order the domain page
    shows them, so "Next" here and the next card there are the same thing.
    After the last activity the link goes to the domain page rather than
    ending in nothing.
    """
    slugs = [a.slug for a in siblings]
    if activity.slug not in slugs:
        return ""
    at = slugs.index(activity.slug)
    before = siblings[at - 1] if at > 0 else None
    after = siblings[at + 1] if at + 1 < len(siblings) else None
    domain_page = domain_href(root, domain["slug"], build)

    def link(target, label, rel):
        href = f"../{apl.escape(target.slug)}/index.html"
        return (f'<a class="activity-nav__link activity-nav__link--{rel}" '
                f'href="{href}" rel="{rel}">'
                f'<span class="activity-nav__label">{label}</span>'
                f'<span class="activity-nav__title">'
                f'{apl.escape(target.meta["title"])}</span></a>')

    parts = []
    # A domain holding one activity has nowhere to go but back, and drawing
    # "Back to" and "Finished this domain" side by side gives two differently
    # worded links to the same page. One link, said once.
    if len(siblings) == 1:
        parts.append(f'<a class="activity-nav__link activity-nav__link--prev" '
                     f'href="{domain_page}">'
                     f'<span class="activity-nav__label">Back to</span>'
                     f'<span class="activity-nav__title">'
                     f'{apl.escape(domain["name"])}</span></a>')
        return f"""
    <div class="section">
      <div class="container">
        <nav class="activity-nav" aria-label="Activities in this domain">
          <div class="activity-nav__links">
            {"".join(parts)}
          </div>
        </nav>
      </div>
    </div>
"""
    if before:
        parts.append(link(before, "Previous in this domain", "prev"))
    else:
        parts.append(f'<a class="activity-nav__link activity-nav__link--prev" '
                     f'href="{domain_page}">'
                     f'<span class="activity-nav__label">Back to</span>'
                     f'<span class="activity-nav__title">'
                     f'{apl.escape(domain["name"])}</span></a>')
    if after:
        parts.append(link(after, "Next in this domain", "next"))
    else:
        parts.append(f'<a class="activity-nav__link activity-nav__link--next" '
                     f'href="{domain_page}">'
                     f'<span class="activity-nav__label">Finished this domain</span>'
                     f'<span class="activity-nav__title">'
                     f'All {apl.escape(domain["name"])} activities</span></a>')
    position = f"Activity {at + 1} of {len(siblings)} in {apl.escape(domain['name'])}"
    return f"""
    <div class="section">
      <div class="container">
        <nav class="activity-nav" aria-label="Activities in this domain">
          <p class="activity-nav__position">{position}</p>
          <div class="activity-nav__links">
            {"".join(parts)}
          </div>
        </nav>
      </div>
    </div>
"""


def activity_page(activity, domain, build, siblings=()):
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

    body = with_facts(fragment.read_text(encoding="utf-8"), activity)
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
    # An activity page has the same depth in every build, because the beta
    # mirrors the site's shape exactly. Only the output root differs.
    return page(
        path=build.out / apl.rel(activity.page),
        title=f"{activity.meta['title']} — {cfg['name']}",
        description=activity.meta["summary"],
        canonical_path=canonical,
        root=root,
        current=domain["slug"],
        main=(draft_note(activity, build) + body.rstrip("\n") + "\n"
              + activity_nav(activity, domain, siblings, root, build)
              + utilities),
        build=build,
        trail=[(f"{root}index.html", "Home"),
               (f"{root}index.html#domains", "Domains"),
               (f"{root}domains/{domain['slug']}/index.html", domain["name"]),
               (None, activity.meta["title"])],
        head_extra=head_extra,
        body_scripts="\n".join(scripts),
        og_type="article",
    )


# ---------------------------------------------------------------------------
# The guided pathway
# ---------------------------------------------------------------------------

#: The fragment the pathway page is built from — the contents of <main>, in
#: exactly the way an activity's activity.html is.
PATHWAY_FRAGMENT = apl.REPO / "pathway" / "pathway.html"

#: Written by scripts/build-pathway.py from data/pathway.json and the guided
#: project. Referenced here so that the page fails to build when it is
#: missing, rather than loading a page whose data global is undefined.
PATHWAY_DATA = apl.REPO / "pathway" / "pathway-data.js"


def pathway_page(build):
    """The one page the guided architecture project lives on.

    It is a site page rather than an activity: it has no prediction gate, no
    standalone export and no artefact block, it is never embedded twice on
    somebody else's page, and it is the only page in the product that stores
    anything. So it is built here, from its own fragment, rather than being
    squeezed into the activity pipeline it does not fit.
    """
    cfg = apl.site()
    root = "../"

    for required in (PATHWAY_FRAGMENT, PATHWAY_DATA,
                     apl.REPO / "pathway" / "stages.js"):
        if not required.exists():
            raise SystemExit(
                f"missing {apl.rel(required)}. Run: python "
                "scripts/build-pathway.py")

    head_extra = "\n".join([
        f'  <link rel="stylesheet" href="{root}components/activity-shell.css">',
        f'  <link rel="stylesheet" href="{root}components/activity-kit.css">',
        '  <link rel="stylesheet" href="pathway.css">',
    ])

    # Order matters: the data global, then the pieces that read it, then the
    # page that wires them together. All deferred, so they run in order after
    # parsing rather than blocking it.
    scripts = "\n".join([
        f'  <script src="{root}components/project-store.js" defer></script>',
        f'  <script src="{root}components/architecture-canvas.js" defer></script>',
        f'  <script src="{root}components/architecture-coherence.js" defer></script>',
        f'  <script src="{root}components/architecture-profile.js" defer></script>',
        f'  <script src="{root}components/project-pack.js" defer></script>',
        '  <script src="pathway-data.js" defer></script>',
        '  <script src="pathway.js" defer></script>',
        # After pathway.js, which exposes the registry it fills. Deferred
        # scripts run in order and before DOMContentLoaded, so every stage
        # application is registered by the time the page boots.
        '  <script src="stages.js" defer></script>',
    ])

    home_page = home_href(root, build)
    return page(
        path=build.out / "pathway" / "index.html",
        title=f"Build an architecture — {cfg['name']}",
        description=(
            "A guided pathway through nine architecture domains, applied to "
            "one fictional retail estate. Your decisions accumulate, earlier "
            "choices become later constraints, and it ends with an "
            "Architecture Design Pack built from your own work."),
        canonical_path="pathway/",
        root=root,
        current="pathway",
        main=PATHWAY_FRAGMENT.read_text(encoding="utf-8"),
        build=build,
        trail=[(home_page, "Home"), (None, "Build an architecture")],
        head_extra=head_extra,
        body_scripts=scripts,
    )


# ---------------------------------------------------------------------------

def listing_pages(found, build, result):
    """The home page and one page per domain, for any build."""
    result.emit(build.out / "index.html", home(found, build))
    if build.pathway:
        result.emit(build.out / "pathway" / "index.html", pathway_page(build))
    for domain in apl.domains():
        result.emit(build.out / "domains" / domain["slug"] / "index.html",
                    domain_page(domain, found, build))


def activity_pages(found, build, result):
    """One page per non-reference activity, for any build.

    A reference activity exercises the export pipeline and is not part of the
    site, so it gets no page and no listing.
    """
    by_slug = apl.domain_map()
    listings = {slug: apl.activities_in(slug, found,
                                        include_unpublished=build.drafts)
                for slug in by_slug}
    for activity in found:
        if activity.status == "reference":
            continue
        result.emit(build.out / apl.rel(activity.page),
                    activity_page(activity, by_slug[activity.domain], build,
                                  listings[activity.domain]))


def build_preview(found):
    """Write the local review build: a home page and one page per domain.

    Only the listings are rebuilt. An activity's own page is generated for
    every non-reference activity regardless of status and already exists —
    what a draft has never had is anything linking to it. So this adds the
    links and nothing else. There is no second copy of an activity, no second
    catalogue, and no status anywhere is changed to produce it.
    """
    result = apl.Result(check=False)
    listing_pages(found, REVIEW, result)
    return result.finish("review build (preview/, not committed)")


def build_beta(found):
    """Write every page of the public beta into _site/.

    Unlike the review build this does need its own activity pages, because
    _site/ is a whole site rather than a set of extra listings beside one:
    nothing outside it is deployed, and a draft page carries a label the
    committed page does not. scripts/build-site.py calls this and then copies
    the stylesheets, scripts and per-activity assets in beside it.
    """
    result = apl.Result(check=False)
    listing_pages(found, BETA, result)
    activity_pages(found, BETA, result)
    return result.finish("public beta pages (_site/, not committed)")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    apl.add_check_argument(parser)
    parser.add_argument(
        "--preview", action="store_true",
        help="also write the local review build to preview/, which lists "
             "draft activities as well as published ones")
    parser.add_argument(
        "--beta", action="store_true",
        help="also write the public beta pages to _site/. Normally reached "
             "through scripts/build-site.py, which also copies the assets in "
             "beside them")
    args = parser.parse_args()

    result = apl.Result(args.check)
    found = apl.activities()

    listing_pages(found, SITE, result)
    activity_pages(found, SITE, result)

    status = result.finish("pages")

    # Neither extra build is ever checked, because neither is ever committed:
    # there is nothing for them to be stale against. Both are written under
    # --check too, so that `--check --beta` can refresh the artefact without
    # rewriting — and so silently un-staleing — the committed site.
    if args.preview:
        status = build_preview(found) or status
    if args.beta:
        status = build_beta(found) or status

    return status


if __name__ == "__main__":
    sys.exit(main())
