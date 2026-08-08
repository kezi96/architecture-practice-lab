# Teaching notes — Progressive estate diagram

**This is a build fixture, not teaching material.** It is listed nowhere, it
teaches nothing, and it should not be put in front of a learner. It exists so
that the progressive-estate pattern is exercised by something real on every
build, before a teaching activity depends on it.

## What it proves

- A learner action adds a node, an edge and a table row from one call, so the
  picture and its text equivalent cannot drift apart.
- The table is a visible representation rather than a screen-reader-only
  fallback, and scrolls at narrow widths instead of disappearing.
- The shared estate in `data/estates/retail-reference.json` is embedded into
  the folder by `scripts/build-estates.py`, so the activity works when
  downloaded on its own with no shared runtime import.
- Reset returns it to empty deterministically.
- Ids are namespaced per instance, so two copies on one page stay independent.

## Reference values a maintainer can verify

- Pressing all three buttons gives three rows, numbered 1 to 3, with "Reached
  from" reading `the start`, `Customer website`, `Order service`.
- Pressing the same button twice adds nothing and announces that it changed
  nothing.
- Reset empties both the diagram and the table, and the artefact returns to
  its not-ready state.

## What it deliberately does not have

No commitment gate, no discovery, no problem frame, no interpretation and no
score. Those belong to activities. Adding any of them here would turn a
fixture into a half-built lesson that nobody maintains.
