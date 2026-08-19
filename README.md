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
| Discovery and Framing | What are we actually solving? | A discovery and problem-framing note |
| Decisions and Trade-offs | What would you have to believe for the other option to be right? | An architecture decision record with its trade-offs and its revisit trigger |
| Systems and Landscapes | What is this system responsible for, and what stops working without it? | A system responsibility and dependency note |
| Integration and Interfaces | What crosses this interface, and what does the receiver do when it arrives twice? | An interface catalogue with delivery expectations |
| Identity and Security | Who is making this call, and who vouches for them? | A trust boundary and access map |
| Data and Ownership | Which system is authoritative for this field, and how old is the copy you are reading? | A data ownership and flow table |
| Runtime and Infrastructure | Where does this run, and what is able to reach it? | A deployment and reachability view |
| Platforms and Vendors | Does this belong inside the platform, beside it, or outside it altogether? | A platform fit and extension assessment |
| Reliability and Operations | When this degrades rather than dies, what happens next? | An availability and degradation plan |

Discovery comes first, and Decisions immediately after it: recording a choice
with its rationale and its revisit trigger is a discipline you need *before*
you start choosing mechanisms, not a summary of having chosen them. Sequencing
change through an estate that cannot stop is the part that genuinely needs
everything else, and it lives in the Architecture Studio at the end of the
guided pathway rather than in a domain near the beginning.

---

## Two ways in

**Build an architecture.** [`pathway/`](pathway/index.html) is a guided
pathway through all nine domains applied to one fictional retail estate. You
learn a method in a Concept Lab, apply it to the same continuing project, and
watch what an earlier choice costs you three stages later — a driver you keep
at Discovery is what a synchronous connection conflicts with at Integration,
and a placement at Runtime is judged against it again. It ends in the
Architecture Studio: switch lens, stress the design against failure scenarios,
revise it, and export an Architecture Design Pack built from your own work.

**Practise a concept.** The activity library is unchanged. Every activity
still stands entirely on its own, teaches one idea, and can be downloaded and
used without any of the rest of this.

The pathway is a course over the library, not a replacement for it. No
activity reads or writes the pathway's project, which is what keeps a
downloaded copy self-contained.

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
network request of any kind. Nothing you do here is ever transmitted, and
there is no server for it to be transmitted to.

Two different things happen to what you type, and they are worth stating
separately:

| | What is kept |
| --- | --- |
| **An activity** | Nothing. What you type into one is gone when you close the tab, and a downloaded copy behaves the same way. |
| **The guided pathway** | Your architecture project, in your own browser, on your own device — because work that accumulates over nine stages cannot be forgotten at every reload. Export it as a file or delete it entirely, from the pathway page. If the browser will not let the page store anything, the pathway carries on for the session rather than failing. |

That is the whole of the difference. It is stated here rather than softened
into a single sentence because a privacy claim that is nearly true is worse
than one that is longer.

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
Almost every activity is still `draft`, and the beta lists them so that they
can be used and commented on before they are finished. Each one is labelled
Draft on its card and on its own page. The guided pathway is listed too: it is
a property of the build, not of any activity's status, and no status is
changed to expose it.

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
data/pathway.json          what each domain contributes to the guided project
data/projects/             the guided project scenarios
data/estates/              the shared fictional estates
data/catalogue.json        GENERATED from the per-activity metadata
pathway/                   the guided pathway page; pathway-data.js GENERATED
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
| [`docs/CUMULATIVE_LEARNING_ARCHITECTURE.md`](docs/CUMULATIVE_LEARNING_ARCHITECTURE.md) | How the guided pathway, the project state, the coherence rules and the Architecture Studio fit together |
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
