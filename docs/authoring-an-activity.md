# Authoring an activity

How to build a new activity, and — because it is the same job — how to adapt
an existing one for your own course.

> **Status.** The foundation is in place; no activities are published yet.
> `examples/reference-activity/` is a working build fixture that exercises
> every shared component, and is the best thing to read alongside this page.

---

## What an activity is

Not a tutorial and not a quiz. An activity takes somebody through four steps:

1. **Learn the method** — the smallest amount of it needed to act.
2. **Practise on a realistic case** — a scenario with enough detail to be
   awkward, and a decision that could reasonably go either way.
3. **Adapt it to your own problem** — change the parameters to look like the
   system you actually work on.
4. **Export something useful** — leave with an artefact you can put in a
   repository, a wiki or a meeting.

Step 4 is not optional and is what separates this product from a tutorial. An
activity whose `metadata.json` has no `artefact` will not build.

The rhythm inside step 2 and 3 is:

> **short setup → do something → notice something → brief explanation → continue**

See [`../LEARNER_COPY_STYLE.md`](../LEARNER_COPY_STYLE.md). Read it before
writing any prose; it is the standard, not a suggestion.

---

## Before you start: what else does this activity need?

Five minutes, before any code, and especially before handing the work to the
loop. Ask whether this activity needs a **new**:

- **scenario type** — does `metadata.json` have an honest `scenario.type`, or
  is its interaction a shape none of the existing checkers understands?
- **deterministic checker** — if the type is new, it needs one, plus an entry
  in `SCENARIO_TYPES` and self-tests in `scripts/test-checks.py`.
- **shared component** — or does an existing one carry this?
- **canonical data structure** — a new estate, or a new field in one.

If the answer to any of them is yes, decide **now** whether that infrastructure
gets built first, as its own piece of work, or inside the activity build.

Either answer can be right. What is not right is discovering it halfway
through: *Read the address* needed a `request-trace` scenario type, its
checker and eleven self-tests, none of which was budgeted, and what was
commissioned as an activity became an activity plus a checker framework plus a
large test suite in one sitting.

This is a two-line note in the job's GOAL, not a design phase. The point is
only that nobody is surprised.

---

## The folder

```
domains/<domain>/activities/<slug>/
├── activity.html        the contents of <main>, and nothing else   ← you write
├── activity.css         only what is specific to this activity     ← you write
├── activity.js          behaviour                                  ← you write
├── copy.js              learner-facing prose (optional)            ← you write
├── metadata.json        the canonical record                       ← you write
├── teaching-notes.md    for whoever runs the session               ← you write
├── index.html           GENERATED — do not edit
└── standalone.html      GENERATED — do not edit
```

`<domain>` must be a slug from [`../data/domains.json`](../data/domains.json).
Nothing else in the repository is allowed to know a domain's name, so adding
or renaming one is an edit to that file plus a rebuild.

**Level and order.** `difficulty` is one of `Foundational`, `Intermediate`
or `Advanced`, and it is what a learner sees on the card and under the title.
A domain page lists its activities Foundational first and Advanced last, and
the previous/next links at the foot of every activity page follow the same
order. Within one level the order is by an optional integer `sequence` in
`metadata.json`, then by `estimatedMinutes`. Set `sequence` only when the
order among activities of the same level matters for the teaching.

Every fragment opens with its title in an `<h1>`; the build writes the level,
the length and the artefact in directly under it, so do not repeat them in
the lead.

**There is no `index.html` to write.** Site chrome — header, navigation,
breadcrumbs, footer, the utility controls — is generated around your fragment
by `scripts/build-pages.py`. That is why the header exists once in this
repository rather than once per page.

---

## The markup contract

```html
<!-- The activity root wraps EVERYTHING the activity owns: the prediction
     gate, the shell frame, the artefact block. The shell namespaces every id
     inside it and scopes its queries to it. -->
<div data-activity="my-activity"
     data-reset-message="Everything cleared. Back to the start.">

  <!-- Optional prediction gate. Reveal the workspace only after a commitment,
       and always offer a skip for whoever is demonstrating. -->
  <form class="panel prediction" data-hook="predict-form">…</form>

  <section class="section" data-hook="workspace" hidden>

    <!-- Optional. Collapsed, and skipped entirely by anybody not stuck. -->
    <details class="helper" data-learner-help>…</details>

    <!-- The shell frame. -->
    <section class="activity">
      <header class="activity__header">
        <h3 class="activity__title">Short, concrete</h3>
        <p class="activity__brief">One sentence. Nothing more.</p>
      </header>

      <div class="activity__body">
        <form class="activity__controls" data-activity-controls>
          <fieldset>
            <legend>Group these</legend>
            <div class="control">
              <div class="control__header">
                <label class="control__label" for="rate">Request rate</label>
                <output class="control__value" for="rate">120</output>
              </div>
              <input type="range" id="rate" data-hook="rate"
                     min="10" max="500" step="10" value="120">
              <p class="control__hint">Per second, steady state.</p>
            </div>
          </fieldset>
        </form>

        <div class="activity__stage" data-activity-stage>
          <svg role="img" aria-hidden="true" focusable="false"></svg>
          <!-- The text equivalent. Not optional, and never hidden on small
               screens: this is what a screen-reader user gets. -->
          <dl class="activity__readout" data-hook="readout"></dl>
        </div>
      </div>

      <!-- Polite live region. Leave it empty; the shell writes into it. -->
      <p class="activity__status" data-activity-status role="status"></p>

      <div class="activity__actions">
        <button type="button" data-hook="run">Run it</button>
        <button type="button" data-variant="secondary" data-activity-reset>Reset</button>
      </div>
    </section>

    <!-- Step 4. -->
    <div class="artefact" data-artefact-export>
      <h3 class="artefact__title">Take this away</h3>
      <div class="artefact__actions">
        <button type="button" data-artefact-copy>Copy as Markdown</button>
        <button type="button" data-variant="secondary" data-artefact-download>Download .md</button>
      </div>
      <p class="artefact__note" data-artefact-note>Markdown, so it pastes anywhere.</p>
    </div>

  </section>
</div>
```

### Two rules about ids

**Ids are for accessibility, never for JavaScript or CSS.**

`components/activity-shell.js` renames every id inside an activity when it
attaches, so that the same activity can be embedded twice on one page.
`<label for>`, `aria-labelledby`, `<output for>` and internal anchors are all
rewritten with it, so accessibility associations keep working.

Anything that looked an element up by id would stop working at that moment.
So:

| Purpose | Use |
| --- | --- |
| Associating a label with its control | `id` / `for` — yes, as normal |
| Finding an element from JavaScript | `data-hook="…"` and `shell.$` |
| Styling | a class, or `[data-hook="…"]` |
| Pointing a guide step at something | `[data-hook="…"]` |

`scripts/check-copy.py` rejects `document.getElementById`, `'#id'` selectors
and id-targeted guide steps. `scripts/build-standalone.py` refuses to export
a stylesheet containing an id selector.

**Ids you create at runtime must carry the namespace yourself.** The shell
renames the ids that were in the markup when it attached; an element you
build afterwards was not there to be renamed:

```js
// wrong — two copies on one page both mint "own-request"
area.id = "own-request";

// right
area.id = shell.namespace + "-own-request";
```

This is checked too, but it is worth understanding rather than obeying: it is
the one sharp edge the namespacing mechanism creates, and it bit the first
activity that generated form controls from data.

---

## The shell API

```js
ActivityShell.attachAll('[data-activity="my-activity"]', function (shell) { … });
```

`attachAll` rather than `attach`, always: it is what makes two instances on
one page independent.

| Member | What it does |
| --- | --- |
| `shell.root` | The activity root element. |
| `shell.$(sel[, within])` | Scoped `querySelector`. Never use `document`. |
| `shell.$$(sel[, within])` | Scoped `querySelectorAll`, as a real array. |
| `shell.id(name)` | The namespaced form of an id you wrote in the markup. |
| `shell.namespace` | This instance's prefix, e.g. `apl1`. |
| `shell.controls` / `shell.stage` / `shell.status` | The marked elements, or `null`. |
| `shell.announce(msg, opts)` | Write to the live region. Debounced 350 ms; pass `{immediate: true}` for a button press. Repeats are still announced. |
| `shell.onReset(fn)` | Register a reset callback. Several may be registered. |
| `shell.reset(opts)` | Run the handlers, then re-sync bound ranges. `{silent: true}` for the initial draw. |
| `shell.bindRange(input, opts)` | Keep a range's `<output>` in step. |
| `shell.prefersReducedMotion()` | `true` if the reader asked for reduced motion. |

`bindRange` options: `format(v) → string` for the `<output>`; `describe(v) →
string` for `aria-valuetext`, which is how a screen reader says "120 requests
per second" rather than "120"; `onInput(v)` to redraw.

### Reset

Reset must restore the **entire** initial state, including anything the
activity revealed, unlocked or disabled. A reset that leaves the workspace
open is the commonest defect in this kind of activity — test it twice.

You only need to restore `input.value`; `shell.reset()` re-syncs every bound
range afterwards, because assigning to `.value` in script fires no `input`
event.

---

## Where the prose lives

Substantial learner-facing prose goes in a `COPY` object — in `copy.js`, or
in a clearly delimited block at the top of `activity.js` — and never inline
in a rendering function.

```js
var COPY = {
  tooEarly: "Small sample. Do not diagnose the shape yet.",
  result: function (p99) {
    return "The median barely moved. The 99th percentile is now " + p99 + " ms.";
  }
};
```

This is enforced: `scripts/check-copy.py` fails on any string literal longer
than twelve words outside the `COPY` block. Short labels and units stay where
they are.

The reason is not tidiness. The reference project had an excellent copy
standard and quietly stopped following it in exactly one place — strings
assembled inside render functions, which get reviewed as code rather than as
writing. One of its best tools generated a 180-word paragraph that way,
against its own stated limit of fifty.

---

## Optional learner support: when to add it

Neither of these is house style. Both are collapsed, both are skipped
entirely by anybody who does not need them, and **neither is added
automatically**.

### Need a hand?

> Add it when the learner may understand the task perfectly well but needs
> help **directing their attention** or **deciding what to examine next**.

That is a different problem from not understanding the instructions. If the
instructions are the problem, fix the instructions.

A guide is warranted where the learner has to hold two or more live things
against each other — what they did and what changed — and the page does not
already say which two. It is not warranted merely because an activity is
sophisticated, has many controls, or covers difficult material.

A guide step may direct attention, ask for a manipulation, ask for a
comparison, or ask what changed. A step **never**:

- moves a control on the learner's behalf;
- classifies or decides anything for them;
- says whether they were right;
- states the conclusion the activity exists to produce.

Where an activity has a meaningful state, prefer **context-sensitive**
guidance: the step that is useful depends on what the learner has already
done. Keep it deterministic — the same state always produces the same step —
so it can be reasoned about and tested.

### Key terms

> Add it when understanding the activity **genuinely depends** on technical
> vocabulary the learner may not have.

Not because the activity contains professional terminology. It will. These
are practising architects, and a glossary of words they use daily is
condescending and adds noise.

A term earns a place only if not knowing it would stop somebody **using or
reading this particular activity**. Ordinary words are not defined. Anything
already stated plainly beside the interaction is not restated.

The default is stronger than a glossary: **teach a necessary term plainly
once, in place, then use it normally.** See §3 of
[`../LEARNER_COPY_STYLE.md`](../LEARNER_COPY_STYLE.md). A glossary is what you
add when a term is needed in several places and defining it in each would
interrupt the work every time.

There is no quota. Three entries is not a deficiency; six is usually too many.

One trap specific to this product: a definition must not give away what the
activity exists to reveal. Naming the parts is fair; reporting what the
learner will find is not.

---

## The two exports

They are opposites, and conflating them is the mistake to avoid.

| | **Activity export** | **Artefact export** |
| --- | --- | --- |
| Contains | the activity, **no learner state** | the learner's work, **no activity** |
| Built | offline, committed, diffable | in the browser, at press time |
| For | somebody reusing the activity | the learner, taking it to work |
| Format | self-contained HTML fragment | Markdown |
| Controls | Copy / Download activity HTML | Copy as Markdown / Download .md |
| In an exported copy? | no — they point at a file that is not there | **yes** — the learner needs it wherever they meet the activity |

Register your artefact builder with the shell root. It is called at press
time, never cached:

```js
ArtefactExport.register(shell.root, function () {
  if (!enough()) {
    return { ready: false, reason: COPY.artefactNotReady };
  }
  return { ready: true, filename: 'adr-cache-invalidation', markdown: build() };
});
```

Returning `ready: false` with a reason is the supported way to say "not yet".
The control stays visible and explains itself — a control that appears only
once you have done the right thing cannot teach you what the right thing was.

---

## Building and checking

```sh
python scripts/check-all.py --fix    # regenerate everything, then verify
python scripts/check-all.py          # verify only; this is what CI runs
```

Individual steps, all of which take `--check`:

| Script | Generates / checks |
| --- | --- |
| `build-domains.py` | `assets/css/domains.css` from the taxonomy |
| `build-pages.py` | every `index.html` |
| `build-catalogue.py` | `data/catalogue.json` from the per-activity metadata |
| `build-standalone.py` | every `standalone.html` |
| `check-contrast.py` | the palette against its documented ratios |
| `check-copy.py` | the COPY convention and the id rules |
| `linkcheck.py` | every internal link and asset reference |

Rebuild after changing an activity, **and** after changing anything shared —
those are inlined into every export. `--check` is what stops that going
unnoticed.

Regenerating pages does **not** staleify exports: exports are built from
`activity.html`, which the page builder never touches.

---

## Rules worth keeping

- **No dependencies.** Plain HTML, CSS and JavaScript. No framework, no
  bundler, no CDN. This is what makes an activity still work in a decade and
  work offline.
- **Relative paths only.** An absolute path breaks under a project sub-path,
  which is where this is hosted.
- **Nothing leaves the browser.** No analytics, no external fonts, no fetches.
- **No raw colours.** Everything resolves to a token in `assets/css/tokens.css`.
- **Keep the text equivalent.** If you change a diagram, change the readout.
- **One idea per activity.** The temptation when adapting is to add one more
  control. Resist it, or build a second activity.

---

## Checklist before you call it done

**Function**
- [ ] Works opened directly from disk (`file://`), not just from a server.
- [ ] Works in two browsers, one not Chromium-based.
- [ ] Reset restores everything — tested twice.
- [ ] The prediction gate behaves on a second run.
- [ ] The artefact export is correct, and says something useful when not ready.
- [ ] Two copies of `standalone.html` on one page work independently.
- [ ] No console errors.

**Accessibility** — fuller list in [`accessibility.md`](accessibility.md)
- [ ] Fully keyboard operable; focus always visible; sensible order.
- [ ] Every diagram has a visible text equivalent with the same numbers.
- [ ] Changes announced through `shell.announce()`.
- [ ] Every control has a real `<label>`; groups use `<fieldset>`/`<legend>`.
- [ ] Nothing depends on colour, hover or timing alone.
- [ ] Usable at 320px and at 400% zoom, with no horizontal page scrolling.
- [ ] `prefers-reduced-motion` honoured.
- [ ] Checked with a screen reader — say which.

**Content**
- [ ] The architecture is correct, and any simplification is stated on the
      page as well as in `modelNotes`.
- [ ] Simulated numbers are labelled as simulated and are not presented as
      benchmarks.
- [ ] No causal claim the model does not support.
- [ ] Where practice is genuinely contested, it is presented as contested.
