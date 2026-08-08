# Contributing

Thanks for considering it. This is a small, deliberately low-tech project and
contributing to it should be low-tech too.

## What you need

Python 3 and a browser. There is no `npm install`, no bundler, no lockfile
and nothing to compile. If a change would introduce one, it needs discussing
first — the absence of a build chain is what makes these activities still work
in ten years and work offline.

```sh
git clone https://github.com/utman5454/architecture-practice-lab.git
cd architecture-practice-lab
python scripts/check-all.py        # verify everything
```

## Ways to help

- **Report a barrier.** An accessibility problem met in a real session is the
  most useful thing this project can receive.
- **Report a wrong or misleading claim.** These activities make architectural
  arguments. If one is wrong, say so and say why.
- **Improve copy.** Read [`LEARNER_COPY_STYLE.md`](LEARNER_COPY_STYLE.md)
  first; it is a standard, not a preference.
- **Build an activity.** See
  [`docs/authoring-an-activity.md`](docs/authoring-an-activity.md).
- **Adapt one for your own teaching** and, if it would help others, offer it
  back.

## Ground rules

1. **No dependencies.** Plain HTML, CSS and vanilla JavaScript; ES5 in
   components, because an activity folder opened over `file://` cannot load ES
   modules. Build scripts use the Python standard library only.
2. **Nothing leaves the browser.** No analytics, no external fonts, no CDN, no
   network request of any kind.
3. **Relative paths only.** An absolute path breaks under the Pages sub-path.
4. **No raw colours.** Everything resolves to a token in
   `assets/css/tokens.css`. If you need a new one, add it there with its
   measured contrast, and `check-contrast.py` will hold you to it.
5. **Never edit a generated file.** `index.html`, `standalone.html`,
   `data/catalogue.json` and `assets/css/domains.css` are all built. Edit the
   source and rebuild.
6. **Ids are for accessibility only.** They are namespaced per instance at
   runtime; JavaScript and CSS use `data-hook`.
7. **British English** in learner-facing text.
8. **No copyrighted media, vendor logos or unlicensed diagrams.**

## Building an activity

The folder, the markup contract, the shell API and the checklist are all in
[`docs/authoring-an-activity.md`](docs/authoring-an-activity.md). The short
version:

```
domains/<domain>/activities/<slug>/
├── activity.html      contents of <main> only     ← you write
├── activity.css       activity-specific only      ← you write
├── activity.js        behaviour                   ← you write
├── copy.js            learner-facing prose        ← you write
├── metadata.json      the canonical record        ← you write
├── teaching-notes.md  instructor material         ← you write
├── index.html         generated
└── standalone.html    generated
```

Three things that are easy to get wrong and are checked for you:

- Substantial learner-facing prose belongs in `COPY`, not inside rendering
  functions. `check-copy.py` enforces it.
- Every activity produces an **artefact** the learner exports. One without an
  `artefact` in its metadata will not build.
- The **activity export** carries no learner state; the **artefact export**
  carries nothing but. They are opposites and share no code.

## Before opening a pull request

```sh
python scripts/check-all.py --fix   # regenerate, then verify
```

Commit the regenerated files — they are committed on purpose, so they can be
reviewed in a diff and opened directly. CI runs the same command and fails if
a rebuild would change anything.

Then work through the checklist at the end of
[`docs/authoring-an-activity.md`](docs/authoring-an-activity.md) and **say in
the pull request which parts you actually ran.** "Tested with a screen reader"
is only useful if it names the screen reader. If you did not test something,
say that instead — an honest gap is more useful than an implied check.

Please describe:

- what you changed and why;
- the tests you ran and their results;
- any simplification you made, educational or technical;
- anything still outstanding.

## Reviews

Expect questions about the architecture being taught as much as about the
code. A claim that is technically true but misleading in a teaching context is
a defect here.

Small, focused pull requests are much easier to accept than large ones. If you
are planning something substantial, open an issue first.

## Licence

Code is MIT, activity content is CC BY 4.0. By contributing you agree your
work is released under the same terms.

## Conduct

Be straightforward and courteous. Assume the other person is competent and
acting in good faith. Disagreement about architecture is welcome; contempt is
not.
