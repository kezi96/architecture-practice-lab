# Accessibility

## The commitment

Architecture Practice Lab targets **WCAG 2.2 AA** on every page and every
activity, including exported copies. An activity that cannot be used without
a mouse, without colour vision, or without sight is not finished.

This page says what is implemented, what every activity must do, how it is
checked, and — at the end — what is still missing. The gaps are listed rather
than glossed over.

---

## What the foundation provides

These are built into the shared components, so an activity gets them by
building on the shell rather than by remembering to.

### Structure and semantics

- Native HTML controls throughout. ARIA only where HTML is insufficient.
- Every control has a real `<label>`; related controls sit in a `<fieldset>`
  with a `<legend>`, so the grouping is announced and not merely drawn.
- One `<h1>` per page, headings in order, landmarks (`header`, `nav`, `main`,
  `footer`) on every page.
- A skip link to `#main`.

### Live regions

`shell.announce()` writes to a polite `role="status"` region, with two
details that are easy to get wrong and are handled once:

- **Debounced by 350 ms.** A dragged slider fires dozens of `input` events;
  without a delay a screen reader queues every intermediate value and falls
  behind.
- **Repeats still announce.** Assistive technology reports only *changes* to
  a live region, so re-running the same action would be silent. A trailing
  zero-width space forces the announcement.

### Controls

- Minimum target 44px (`--target`), which clears WCAG 2.2's 24px (2.5.8)
  comfortably.
- `aria-valuetext` on bound ranges via `bindRange`'s `describe`, so a slider
  says "120 requests per second" rather than "120".
- Focus is visible everywhere, with `outline-offset` so the ring is painted
  on the page behind a control rather than on it. That offset is load-bearing:
  the focus ring is cool and several controls are terracotta, and without the
  offset the ring would sit on the fill at 1.46:1.

### Colour

- Every colour is a token, and every token's contrast is **verified on every
  build** by `scripts/check-contrast.py`. A ratio written in a comment that
  nothing checks is a wish.
- Both light and dark palettes are defined and both are checked.
- Colour is never the only carrier of meaning. Every toned feedback box also
  states its verdict in words; every domain is named in text wherever its
  accent appears; chart series differ by stroke as well as by hue and are
  paired with a table.

### Motion and forced colours

- `prefers-reduced-motion` is honoured in the site stylesheet and the shell,
  and `shell.prefersReducedMotion()` lets an activity draw an end state
  instead of animating towards it.
- `@media (forced-colors: active)` blocks in the site stylesheet, the shell
  and the activity kit redraw every boundary that was carried by a background
  tint, because author backgrounds are discarded in that mode.

### Without JavaScript

Every page on this site is readable and every activity is reachable with
scripting disabled. Listings are written into the pages at build time rather
than fetched, so nothing is blank. The activities themselves need scripting,
and each says so in a `<noscript>` block.

---

## What every activity must do

1. **Be fully keyboard operable.** Every control reachable, focus always
   visible, sensible order, no trap. Focus never hidden behind the sticky
   header (2.4.11).
2. **Pair every graphic with a text equivalent** carrying the same numbers,
   visible and not hidden on small screens. A diagram without its readout
   excludes people.
3. **Announce what changed** through `shell.announce()`, in a full sentence.
4. **Move focus deliberately** when a section is revealed — to the new
   heading, which should carry `tabindex="-1"`.
5. **Never depend on colour, hover or timing alone.**
6. **Work at 320px wide and at 400% zoom** with no horizontal page scrolling.
   Wide tables scroll inside their own `.table-scroll` container.
7. **Offer a non-dragging route** to anything draggable (2.5.7).
8. **Reset completely**, so somebody who gets lost can start again.

For a timed task: provide an untimed practice mode, state the keys on screen,
and provide a route to the same idea that is not timed at all.

---

## Text equivalents are not redundant

When editing for concision — and [`../LEARNER_COPY_STYLE.md`](../LEARNER_COPY_STYLE.md)
asks for a lot of it — there is one exception that must not be crossed.

Distinguish:

- **visible prose that narrates a visual**, which may be cut; from
- **text equivalents, tables, captions and `aria` content**, which must
  preserve everything needed to understand the result without seeing it.

Accessibility text is not redundant because a sighted reader can see the same
thing. Never shorten it to reduce apparent word count.

---

## How this is checked

**Automated, on every build** (`scripts/check-all.py`, and CI):

- Contrast for every token pairing, in both themes, plus every domain accent.
- That the shell's fallback literals still match the tokens they duplicate.
- That no id lookup will break under per-instance namespacing.
- That every internal link and asset reference resolves.

These catch a useful minority. They are not sufficient.

**By hand, before publishing an activity:**

- **Keyboard only.** Unplug the mouse and work through the whole thing.
- **Zoom.** 200% and 400%; no horizontal page scrolling, nothing clipped.
- **Narrow viewport.** 320px.
- **Screen reader.** At least one of NVDA, VoiceOver or Orca. Headings form a
  sensible outline, controls announce name and value, status messages are read.
- **No JavaScript.** The page is still readable.
- **Dark mode.** Switch the OS theme and re-check.
- **Forced colours.** Windows High Contrast, if available.
- **Two copies on one page.** Paste `standalone.html` twice into a blank page.
  Each label must still select its own control.

Browser accessibility panels, Lighthouse, axe DevTools and WAVE are all worth
running and none is a substitute for the list above.

---

## Known gaps

Stated plainly, because a gap that is not written down does not get closed.

- No formal third-party audit has been carried out.
- No user testing with disabled practitioners has been carried out. This is
  the most valuable thing missing.
- Not tested with speech-input software (Dragon, Voice Control).
- The forced-colours rules are inherited from a well-tested source and have
  been reviewed for correct targeting, but have **not** been opened in
  Windows High Contrast on a real machine in this repository.
- No activities exist yet, so none of the per-activity manual checks above
  has been run against real content.

If you hit a barrier, please report it. A barrier met in a real session is
the most useful bug report this project can get.

---

## Standards referenced

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — target level AA.
- [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) — used
  sparingly, and only where native HTML does not suffice.
