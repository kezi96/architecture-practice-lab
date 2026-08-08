# Reference activity — notes

`examples/reference-activity/`

This is a build fixture, not a teaching activity. It is not listed in any
domain, has no page on the site, and should never be put in front of a
learner.

## What it is for

Every shared component in this repository is exercised by this activity on
every build:

| Component | Exercised by |
| --- | --- |
| `activity-shell.js` | attach, id namespacing, `bindRange`, live region, reset |
| `activity-shell.css` | header, controls, stage, readout, status, actions |
| `activity-kit.css` | prediction panel, feedback, artefact block |
| `learner-help.js` | the guide and Key terms |
| `activity-fullscreen.js` | the utilities row added by the page builder |
| `artefact-export.js` | both the ready and the not-ready paths |
| `build-standalone.py` | the whole export, including its refusals |
| `check-copy.py` | the COPY convention and the id rules |

Without it the build system would be untested code that happens to have no
input, which is the condition under which build systems rot.

## What to check by hand after changing a shared component

1. Open `examples/reference-activity/standalone.html` directly from disk. The
   activity should work over `file://` with no console errors.
2. Paste the same file **twice** into one blank HTML page. Both copies must
   work independently — moving one slider must not move the other, and each
   label must still select its own control. This is the id-namespacing test
   and it is the reason the fixture exists in this form.
3. Tab through it. Focus visible throughout, nothing trapped.
4. Reset, then reset again. The workspace must close both times.
5. Press the artefact buttons before opening the workspace: both must explain
   that there is nothing to export yet rather than producing an empty file.

## Deliberately absent

Any teaching content. If this fixture ever starts explaining something, it
has drifted into being an activity and should either become one properly, in
a domain, or be cut back.
