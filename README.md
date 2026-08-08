# Architecture Practice Lab

Free, accessible, self-contained browser activities for practising technical
architecture.

> **Learn the method → Practise on a realistic case → Adapt it to your own
> problem → Export something useful**

That last step is the point. Every activity ends with an artefact — a decision
record, a capacity estimate with its assumptions, a blast-radius map — that you
can paste into a repository, a wiki or a meeting. It is the difference between
reading about architecture and practising it.

**Status: foundation only.** The build system, design system, shared
components and export pipeline are in place and green. No activities are
published yet.

---

## Domains

Six areas of practice. The taxonomy is provisional and lives in
[`data/domains.json`](data/domains.json) — nothing else in the repository
hard-codes it.

| Domain | The question it teaches you to ask | Artefact |
| --- | --- | --- |
| Architectural Decision-Making | What would have to be true for the other option to be right? | A decision record |
| Distributed Behaviour | What happens when that message arrives twice, late, or not at all? | A consistency and failure-behaviour table |
| Scale and Performance | At what load does this stop being slow and start being broken? | A capacity estimate with its assumptions |
| Resilience and Failure | When this fails, who finds out, and what still works? | A blast-radius and degradation map |
| Evolution and Modernisation | What is the first change that is safe, useful and reversible? | A seam analysis and migration sequence |
| Socio-Technical Architecture | Which team has to be in the room for this interface to change? | A boundary and ownership proposal |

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
git clone https://github.com/utman5454/architecture-practice-lab.git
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
