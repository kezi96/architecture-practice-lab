# Architecture Practice Lab

Free, accessible, self-contained browser activities for practising technical
architecture.

> **Learn the method → Practise on a realistic case → Adapt it to your own
> problem → Export something useful**

That last step is the point. Every activity ends with an artefact — a decision
record, a capacity estimate with its assumptions, a blast-radius map — that you
can paste into a repository, a wiki or a meeting. It is the difference between
reading about architecture and practising it.

**Status: activities in build and review.** The build system, design system,
shared components and export pipeline are in place and green. Most activities
are still in draft, and only `published` ones appear on the site — see
**Reviewing unfinished work**, below, for how to open the rest. No count is
repeated here, because a hand-maintained one goes stale.

---

## Domains

Nine areas of practice. The taxonomy is provisional and lives in
[`data/domains.json`](data/domains.json) — nothing else in the repository
hard-codes it. The table below is a convenience copy; that file is the
source, and the site's own listing is generated from it.

| Domain | The question it teaches you to ask | Artefact |
| --- | --- | --- |
| Systems and Landscapes | What is this system responsible for, and what stops working without it? | A system responsibility and dependency note |
| Integration and Interfaces | What crosses this interface, and what does the receiver do when it arrives twice? | An interface catalogue with delivery expectations |
| Identity and Security | Who is making this call, and who vouches for them? | A trust boundary and access map |
| Data and Ownership | Which system is authoritative for this field, and how old is the copy you are reading? | A data ownership and flow table |
| Runtime and Infrastructure | Where does this run, and what is able to reach it? | A deployment and reachability view |
| Platforms and Vendors | Does this belong inside the platform, beside it, or outside it altogether? | A platform fit and extension assessment |
| Reliability and Operations | When this degrades rather than dies, what happens next? | An availability and degradation plan |
| Decisions and Evolution | What would you have to believe for the other option to be right? | An architecture decision record and a migration sequence |
| Discovery and Framing | What are we actually solving? | A discovery and problem-framing note |

---

## What you can do with an activity

Every activity can be taken away as a **single self-contained HTML file** —
markup, styles, script and accessibility text in one block, with no stylesheet
links, no script tags pointing anywhere, no images and no network requests at
all.

Paste it into a course page, a wiki, an internal handbook or a blank `.html`
file. It will not disturb the page you put it into: everything is scoped to a
single wrapper class, and it restates the styling it depends on so a themed
host page cannot flatten it.

You can put the **same activity on one page twice** — two teams, two
scenarios, side by side. Element ids are namespaced per instance at runtime.

Everything is MIT licensed (code) and CC BY 4.0 (activity content). Change the
scenario to match your own architecture and use it with your team.

---

## Nothing leaves your browser

No accounts, no analytics, no external fonts, no CDN, no telemetry, and no
network request of any kind. Activities run entirely in the tab. Nothing you
type or choose is stored or transmitted.

---

## Running it locally

There is no install step, no `npm install` and nothing to compile.

```sh
git clone https://github.com/kezi96/architecture-practice-lab.git
cd architecture-practice-lab
```

Open `index.html` by double-clicking. Everything works from disk over
`file://`, which is a deliberate constraint — it is why the components are
plain scripts rather than ES modules.

To rebuild the generated files you need Python 3 and nothing else:

```sh
python scripts/check-all.py --fix    # regenerate everything, then verify
python scripts/check-all.py          # verify only; this is what CI runs
```

### Reviewing unfinished work

Only activities whose `status` is `published` are listed on the site. An
activity's own page is generated whatever its status, so a draft is always
openable — but nothing links to it, which makes a draft awkward to review in
the way a learner would actually meet it.

```sh
python scripts/check-all.py --fix --preview
```

That additionally writes `preview/`: a home page and one page per domain that
list drafts as well as published activities, label each one, and link to the
same activity pages the site would link to. Open `preview/index.html`.

`preview/` is git-ignored and never deployed. It changes no status, adds no
second catalogue, and does not relax the publishing rule — it is a set of
listings that ignores it, locally, on purpose.

### The public beta, and how it is deployed

The site published at
<https://kezi96.github.io/architecture-practice-lab/> is a **public beta**.
Eighteen of the nineteen activities are still `draft`, and the beta lists them
so that they can be used and commented on before they are finished. Each one
is labelled Draft on its card and on its own page.

No status was changed to make that happen. Listing unpublished work is a
property of the *build*, declared once in `scripts/build-pages.py` as `BETA`
beside `SITE` and `REVIEW`. The committed site build still lists published
activities only, and `metadata.json` still says `draft`.

```sh
python scripts/check-all.py --site    # every check, then build and verify _site/
```

That is the whole deployment. `.github/workflows/pages.yml` runs exactly that
one command and uploads `_site/` — it contains no build logic of its own, so
what you check locally is what deploys.

`_site/` holds the website and nothing else: no `scripts/`, no `loop/`, no
`docs/`, no tests, no `metadata.json`, no teaching notes. Nothing lists what
to include. `scripts/build-site.py` generates the pages, then copies every
file those pages actually reference, transitively, and *refuses* to copy
anything from a development directory — so a page that started referring to
internal material fails the build instead of publishing it.

`scripts/check-site.py` then checks the artefact as a browser would: home page
at the root, every domain reachable, every activity reachable, drafts
labelled, no development material present, every reference relative and
resolving inside the artefact. That last one matters because the site is
served from `/architecture-practice-lab/` and never from a domain root.

---

## How the repository is put together

```
assets/css/tokens.css      every colour, size and shape value
assets/css/domains.css     GENERATED from data/domains.json
assets/css/site.css        site chrome, layout, typography
components/                the shared activity engine
data/site.json             project identity
data/domains.json          THE taxonomy — the only place domains are named
data/catalogue.json        GENERATED from the per-activity metadata
templates/page.html        the site chrome, once
scripts/                   build and check scripts, all with --check
scripts/build-site.py      the deployment artefact — _site/, git-ignored
.github/workflows/         CI, and the GitHub Pages deployment
domains/<domain>/activities/<slug>/    an activity
examples/reference-activity/           a build fixture, not content
```

Three ideas hold it together.

**One source per fact.** The taxonomy is in one file. Project identity is in
one file. An activity's record is its own `metadata.json`. The catalogue, the
domain stylesheet and every page are generated from those, so they cannot
drift.

**Every generated file is checkable.** Each builder takes `--check`: rebuild
in memory, compare with what is committed, exit non-zero if stale. CI runs all
of it, so a stale file is a build failure rather than something discovered in
a browser three weeks later.

**Two exports, never confused.** The *activity* export is the interactive with
no learner state in it, built offline and committed. The *artefact* export is
the learner's own work as Markdown, built in the browser at press time. They
are opposites and share no code.

---

## Documentation

| | |
| --- | --- |
| [`docs/authoring-an-activity.md`](docs/authoring-an-activity.md) | The markup contract, the shell API, and how to build or adapt an activity |
| [`LEARNER_COPY_STYLE.md`](LEARNER_COPY_STYLE.md) | The writing standard. Read it before writing any learner-facing prose |
| [`docs/accessibility.md`](docs/accessibility.md) | What is implemented, what every activity must do, and what is still missing |
| [`docs/automated-loop.md`](docs/automated-loop.md) | The optional build-and-independent-review loop: how to start it, watch it, and read where it stopped |
| [`CLAUDE.md`](CLAUDE.md) | Working instructions for this repository |

---

## Lineage

This is a rebranded, extended descendant of
[Open Psychology Interactives](https://github.com/utman5454/open-psychology-interactives),
which solved the hard parts of self-contained, accessible, embeddable
browser activities. The shell, the export pipeline, the learner-help component
and the copy standard are adapted from it, and ported files say so in their
headers.

What is new here is the professional-practice half: the artefact export,
per-instance id namespacing, generated site chrome, a generated catalogue, a
contrast checker, a link checker, a copy lint, and CI from the first commit.

---

## Licence

Code is [MIT](LICENSE). Activity content is CC BY 4.0. Attribution is
appreciated but the licence text travelling with any substantial reuse is the
only requirement.
