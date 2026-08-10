#!/usr/bin/env python3
"""Generate a self-contained, embeddable copy of an activity.

    python scripts/build-standalone.py <activity-dir> [<activity-dir> ...]
    python scripts/build-standalone.py --all
    python scripts/build-standalone.py --all --check     # verify, do not write

Ported from Open Psychology Interactives (scripts/build-standalone.py, MIT).
The CSS scoping machinery below is that project's, essentially unchanged,
because it is the hardest-won part of it: every rule of it corresponds to a
bug that shipped once.

A published activity page links out to five shared stylesheets and several
shared scripts. Somebody who wants to reuse one activity on their own page
cannot take those links with them, so this folds everything the activity
needs into one block of HTML and drops everything it does not.

The output is a *fragment*, not a document: one `<div class="apl-activity">`
containing a `<style>`, the activity markup and a `<script>`. It can be
pasted into a blank .html file or straight into a course page beside existing
content.

WHAT THIS EXPORTS, AND WHAT IT DOES NOT
---------------------------------------
This is the ACTIVITY export: a clean, reusable interactive with NO learner
state in it. It is deliberately built offline from committed sources rather
than snapshotted from a live page, so a copy can never carry whatever
somebody happened to have clicked.

The other export in this product is the opposite and lives elsewhere. See
components/artefact-export.js, which hands the LEARNER their own work as
Markdown, built in the browser at press time because capturing that state is
the entire point. The two must never share a code path.

EMBEDDING SAFELY
----------------
Every selector is rewritten to sit under `.apl-activity`, so nothing the copy
carries can restyle the page around it. `:root`, `html` and `body` map onto
the wrapper; bare element selectors become descendants of it. The custom
properties the whole design rests on are declared on the wrapper and inherit
inwards.

Scoping also defends the activity against the host, because a scoped rule
(`.apl-activity button`, 0-1-1) outranks the ordinary host rule (`button`,
0-0-1). Where the design leans on a browser default rather than on a rule of
its own, RESET_CSS restates it.

TWO COPIES ON ONE PAGE
----------------------
Supported, unlike in the reference project, and it needs nothing from this
script. Element ids are namespaced per instance at runtime by
components/activity-shell.js. What this script does is refuse to ship an
activity whose stylesheet contains an id selector, because such a rule would
stop matching the moment the shell renamed the element.

WHAT SURVIVES
    activity.html, plus the full-screen control;
    the shared tokens, layout, component and activity styles, scoped;
    the shell, full-screen, and any conditional component the markup asks for;
    the activity's own script;
    every accessibility affordance — live regions, visually-hidden captions,
    table alternatives, reduced-motion, forced-colours and focus-visible.

WHAT IS NEVER IN IT
    site header, navigation, breadcrumbs and footer;
    Copy and Download activity HTML — controls of this website, which a copy
    must not carry because they point at a file that is not beside it;
    assets/js/site.js, which is navigation and the footer year.

Note that these are not *stripped*. The exporter builds from activity.html,
which never contained them; scripts/build-pages.py adds them to the website
page only. The reference project wrote all three controls into every page and
then deleted two of them by counting nested <div> depth with a regex. Not
having to is better than doing it correctly.

Exports are committed so they can be reviewed in a diff and opened directly.
`--check` exits non-zero if any committed export no longer matches its
sources, which is what makes a stale copy a build failure.
"""

import argparse
import pathlib
import re
import sys

import aplbuild as apl

REPO = apl.REPO

#: The wrapper every exported activity is scoped under.
ROOT = ".apl-activity"

#: Site rules are scoped with the class repeated three times. That costs
#: nothing visually and buys specificity, which is the whole mechanism by
#: which an embedded activity keeps its own appearance. See RESET_CSS for the
#: full ladder and why three.
SITE_ROOT = ROOT * 3

#: The site never sets a root font size, so `rem` resolves against the browser
#: default of 16px in the canonical rendering. A host page very often does set
#: one — `html { font-size: 62.5% }` is a widespread idiom — which would
#: rescale the whole activity. Resolving rem to px at build time reproduces
#: the canonical rendering exactly and makes it immune to that. Browser zoom,
#: which is what WCAG 1.4.4 is tested with, scales px as readily as rem.
REM_BASE_PX = 16

SHARED_CSS = [
    REPO / "assets" / "css" / "tokens.css",
    REPO / "assets" / "css" / "domains.css",
    REPO / "assets" / "css" / "site.css",
    REPO / "components" / "activity-shell.css",
    REPO / "components" / "activity-kit.css",
]

#: Inlined into every export. Full screen travels with a copy — it is a
#: usability control, useful precisely because the copy is embedded in
#: somebody else's page — whereas copy-activity.js does not, because a copy
#: has no committed artefact of its own to fetch.
SHARED_JS = [
    REPO / "components" / "activity-shell.js",
    REPO / "components" / "activity-fullscreen.js",
]

#: Inlined only for activities whose markup asks for them, keyed on the
#: attribute the component binds to. artefact-export.js is here rather than in
#: SHARED_JS because not every activity produces an artefact yet — but when
#: one does, the learner needs it in the copy just as much as on the site.
CONDITIONAL_JS = {
    "data-learner-help": REPO / "components" / "learner-help.js",
    "data-artefact-export": REPO / "components" / "artefact-export.js",
    "data-estate-diagram": REPO / "components" / "estate-diagram.js",
    "data-term-tips": REPO / "components" / "term-tip.js",
}

# Rule blocks whose selectors are *entirely* site chrome. A block is dropped
# only when every one of its selectors matches one of these prefixes, so an
# unrecognised selector is always kept. Keeping a dead rule costs a few bytes;
# dropping a live one breaks the activity, and the asymmetry decides the rule.
CHROME_SELECTORS = (
    ".site-header", ".site-nav", ".site-footer", ".nav-toggle", ".brand",
    ".breadcrumbs", ".skip-link", ".promise", ".card-grid", ".card",
    ".hero__",
)

# `.domain--<slug>` sets a local accent and an activity may carry one on a
# section, so these are kept even though they look like chrome.
CHROME_KEEP = (".domain--",)

# Declarations that belong to a page and must not travel to a wrapper <div>.
# `body` is a flex column that fills the viewport; applied to a div inside
# somebody else's page that would stretch the activity to full screen height
# and re-flow whatever sits beside it.
ROOT_DROP_DECLARATIONS = (
    "margin", "min-height", "height", "display", "flex-direction",
    "scroll-padding-top", "overflow-x", "overflow-y", "overflow",
    "-webkit-text-size-adjust",
)

# Shields the activity from the page around it.
#
# `all: revert` discards every author declaration for an element and falls
# back to the browser's own stylesheet. Applied to each descendant it removes
# the host's rules wholesale, while the activity's own rules — scoped with a
# tripled class and so always outranking this — survive untouched. Inherited
# properties revert to the value they inherit, which is the value the wrapper
# sets, so typography flows from the activity and not from the host.
#
# The specificity ladder this depends on:
#
#     host element rule        td                          (0,0,1)  loses
#     this reset               .apl-activity *             (0,1,0)
#     host themed rule         .theme .content td          (0,2,1)  loses
#     host resistance          .apl-activity ×3 :where(td) (0,3,0)
#     the activity's own rules .apl-activity ×3 .data-table td  (0,4,1)  wins
#
# `revert` alone is not enough, which a real LMS demonstrated for the
# reference project: it sits at (0,1,0) and any themed rule such as
# `.theme .content td { color: #111 }` beats it. HOST_RESISTANCE_CSS states
# the colours the stylesheets otherwise leave to inheritance.
#
# Elements *inside* an <svg> are excluded, because reverting there would drop
# the presentation attributes diagrams are drawn with. The <svg> element
# itself is not excluded: a host page styling `svg { border; background }` is
# ordinary, and the diagrams would otherwise wear it.
RESET_CSS = """/* Defensive baseline. See scripts/build-standalone.py for why this
   is `revert` rather than an enumerated reset, and how the specificity ladder
   keeps the activity's own styling on top of it. */
.apl-activity *:not(svg *) {
  all: revert;
}
.apl-activity, .apl-activity *, .apl-activity *::before, .apl-activity *::after {
  box-sizing: border-box;
}
.apl-activity {
  display: block;
  margin: 0;
  padding: 0;
  text-align: left;
  text-transform: none;
  text-indent: 0;
  font-style: normal;
  font-variant: normal;
  letter-spacing: normal;
  word-spacing: normal;
  white-space: normal;
  visibility: visible;
  float: none;
  max-width: none;
}
.apl-activity svg { max-width: 100%; }
.apl-activity img { max-width: 100%; height: auto; }
.apl-activity [hidden] { display: none !important; }"""


# Says out loud what the stylesheets leave to inheritance, so a themed host
# page cannot take it away. Emitted *before* the activity's own rules, so that
# where the two meet at equal specificity the activity's own rule wins on
# order.
#
# `:where()` contributes nothing to specificity, so each of these sits exactly
# on the three repeated classes and no higher: high enough to clear any
# realistic themed selector, low enough that every rule this product actually
# writes still outranks it.
HOST_RESISTANCE_CSS = """/* Host resistance: the colours the stylesheets leave to
   inheritance, stated explicitly. See scripts/build-standalone.py. */
.apl-activity.apl-activity.apl-activity :where(
  table, thead, tbody, tfoot, tr, th, td, caption, colgroup, col,
  p, ul, ol, li, dl, dt, dd, blockquote, figure, figcaption,
  h1, h2, h3, h4, h5, h6, span, strong, b, em, i, small, sub, sup,
  div, section, article, aside, header, footer, main, form, fieldset,
  legend, label, output, details, summary, abbr, cite, q, time, mark
) {
  color: inherit;
}
.apl-activity.apl-activity.apl-activity :where(
  table, thead, tbody, tfoot, tr, th, td, caption,
  p, ul, ol, li, dl, dt, dd, figure, figcaption, legend, label, output,
  h1, h2, h3, h4, h5, h6, div, section, article, aside, header, footer, main
) {
  background-color: transparent;
}
/* Form controls are coloured by class rules throughout this product, which
   outrank this; the fallback matters only for a control no rule reaches. */
.apl-activity.apl-activity.apl-activity :where(button, input, select, textarea) {
  color: inherit;
}"""


# ---------------------------------------------------------------------------
# CSS: lexing
# ---------------------------------------------------------------------------

def strip_comments(text):
    """Remove /* ... */ comments, leaving string literals alone.

    Stripping first is not tidiness. Comments in these stylesheets sit inside
    selector lists and one of them contains a `{`:

        /* :where() keeps this at specificity (0,0,1) so `.some-chart {
           max-width: 30rem }` can still cap an oversized SVG. */

    A brace-counting parser reads that as the start of a rule body and every
    subsequent boundary is wrong. Removing comments makes the grammar regular.
    """
    out = []
    i, n = 0, len(text)
    while i < n:
        ch = text[i]
        if ch in "\"'":
            j = i + 1
            while j < n:
                if text[j] == "\\":
                    j += 2
                    continue
                if text[j] == ch:
                    j += 1
                    break
                j += 1
            out.append(text[i:j])
            i = j
        elif text.startswith("/*", i):
            end = text.find("*/", i + 2)
            i = n if end == -1 else end + 2
        else:
            out.append(ch)
            i += 1
    return "".join(out)


def split_css(text):
    """Split a stylesheet into top-level chunks.

    Yields (kind, prelude, body, raw) where kind is "at-block" (@media and
    friends, body kept for recursion), "at-simple" (@charset and the like) or
    "rule". Expects comments to have been stripped already.
    """
    i, n = 0, len(text)
    while i < n:
        m = re.compile(r"\s+").match(text, i)
        if m:
            i = m.end()
            continue
        if text[i] == "@":
            j = i
            while j < n and text[j] not in "{;":
                j += 1
            if j >= n:
                break
            if text[j] == ";":
                yield ("at-simple", text[i:j].strip(), None, text[i:j + 1])
                i = j + 1
                continue
            prelude = text[i:j].strip()
            k, depth = j + 1, 1
            while k < n and depth:
                if text[k] == "{":
                    depth += 1
                elif text[k] == "}":
                    depth -= 1
                k += 1
            yield ("at-block", prelude, text[j + 1:k - 1], text[i:k])
            i = k
            continue
        j = text.find("{", i)
        if j == -1:
            break
        k, depth = j + 1, 1
        while k < n and depth:
            if text[k] == "{":
                depth += 1
            elif text[k] == "}":
                depth -= 1
            k += 1
        yield ("rule", text[i:j].strip(), text[j + 1:k - 1], text[i:k])
        i = k


def split_selectors(selector_list):
    """Split on top-level commas, ignoring those inside () and []."""
    parts, depth, current = [], 0, []
    for ch in selector_list:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append("".join(current).strip())
            current = []
        else:
            current.append(ch)
    tail = "".join(current).strip()
    if tail:
        parts.append(tail)
    return [p for p in parts if p]


# ---------------------------------------------------------------------------
# CSS: pruning and scoping
# ---------------------------------------------------------------------------

#: What may follow a chrome class name and still belong to that block. The BEM
#: element suffix `__` is included so `.site-header__inner` goes with
#: `.site-header`; a bare letter or digit is not, so `.card` never claims
#: `.cardigan`.
CHROME_BOUNDARY_RE = re.compile(r"(?:__|[\s>+~:.,\[]|$)")


def is_chrome(selector_list):
    """True when every selector in the list is site chrome."""
    selectors = split_selectors(selector_list)
    if not selectors:
        return False
    for sel in selectors:
        if any(sel.startswith(keep) for keep in CHROME_KEEP):
            return False
        if not any(
            sel.startswith(pre) and CHROME_BOUNDARY_RE.match(sel, len(pre))
            for pre in CHROME_SELECTORS
        ):
            return False
    return True


ROOT_SELECTORS = (":root", "html", "body")


def is_root_selector(sel):
    return sel in ROOT_SELECTORS or any(
        sel.startswith(r) and sel[len(r):len(r) + 1] in (" ", ">", ":", ",")
        for r in ROOT_SELECTORS
    )


def scope_selector(sel, root=SITE_ROOT):
    """Rewrite one selector so it can only match inside the wrapper."""
    sel = sel.strip()
    if not sel or sel.startswith(ROOT):
        return sel

    for r in ROOT_SELECTORS:
        if sel == r:
            return root
        if sel.startswith(r) and sel[len(r):len(r) + 1] in (" ", ">"):
            return root + " " + sel[len(r):].lstrip()
        # `html.foo`, `body:focus-within` and similar: the qualifier applies to
        # the page, not to us, so the wrapper simply takes its place.
        if sel.startswith(r) and sel[len(r):len(r) + 1] in (".", ":", "["):
            return root + sel[len(r):]

    if sel == "*":
        # The wrapper is itself part of "everything inside the activity".
        return root + ", " + root + " *"
    if sel.startswith("*"):
        return root + " " + sel

    return root + " " + sel


REM_RE = re.compile(r"(-?\d*\.?\d+)rem\b")


def rem_to_px(body):
    """Resolve rem lengths against the real root size.

    Only declaration bodies are converted. `rem` inside a media query prelude
    is already immune to a host's root font size — media features always
    resolve against the initial value — so converting there would be wrong.
    """
    def sub(m):
        value = float(m.group(1)) * REM_BASE_PX
        text = f"{value:.4f}".rstrip("0").rstrip(".")
        return (text or "0") + "px"
    return REM_RE.sub(sub, body)


def filter_root_declarations(body):
    """Strip page-layout declarations from a rule mapped onto the wrapper."""
    kept = []
    for decl in body.split(";"):
        name = decl.split(":", 1)[0].strip().lower()
        if name and name in ROOT_DROP_DECLARATIONS:
            continue
        if decl.strip():
            kept.append(decl.strip())
    return ";\n  ".join(kept) + (";" if kept else "")


def scope_rule(prelude, body):
    selectors = split_selectors(prelude)
    if any(is_root_selector(s) for s in selectors):
        body = filter_root_declarations(body)
        if not body.strip():
            return None
    scoped = [scope_selector(s) for s in selectors]
    return ",\n".join(scoped) + " {\n  " + rem_to_px(body.strip()) + "\n}"


def transform_css(text, scope=True):
    """Prune site chrome, then scope everything left under the wrapper."""
    out = []
    for kind, prelude, body, raw in split_css(text):
        if kind == "rule":
            if is_chrome(prelude):
                continue
            out.append(scope_rule(prelude, body) if scope else raw)
        elif kind == "at-block":
            head = prelude.split("{")[0].strip()
            # Keyframe percentages are not selectors and must not be scoped.
            if head.lower().startswith(("@keyframes", "@font-face",
                                        "@counter-style", "@property")):
                out.append(raw)
                continue
            inner = transform_css(body, scope)
            if not inner.strip():
                continue
            out.append(head + " {\n" + inner + "\n}")
        else:
            out.append(raw)
    return "\n".join(x for x in out if x)


# ---------------------------------------------------------------------------
# Inlining text into <script> and <style>
# ---------------------------------------------------------------------------
#
# An HTML parser does not understand JavaScript. Inside <script> it scans raw
# text for `</script`, and the shell's own usage comment contains one:
#
#     <script src="../../../components/activity-shell.js" defer></script>
#
# Inlined unescaped, that string ends the block early and the rest of the file
# is parsed as HTML. `<\/script` is the standard neutralisation and is safe
# everywhere it can legally appear: in a string literal `"<\/script>"` is
# identical to `"</script>"`, and in a regular expression `\/` is an escaped
# solidus. The same reasoning covers `<\!--`.

SCRIPT_CLOSE_RE = re.compile(r"</(script)", re.I)
HTML_COMMENT_OPEN_RE = re.compile(r"<!--")
SCRIPT_OPEN_RE = re.compile(r"<(script)", re.I)


def escape_for_script(text, origin):
    text = SCRIPT_CLOSE_RE.sub(r"<\\/\1", text)
    if HTML_COMMENT_OPEN_RE.search(text):
        text = HTML_COMMENT_OPEN_RE.sub(r"<\\!--", text)
        if SCRIPT_OPEN_RE.search(text):
            print(f"  warning: {origin} contains both '<!--' and '<script'.")
    return text


def escape_for_style(text, origin):
    if re.search(r"</style", text, re.I):
        print(f"  warning: {origin} contains '</style' - escaping it.")
    return re.sub(r"</(style)", r"<\\/\1", text, flags=re.I)


# ---------------------------------------------------------------------------
# Refusals
# ---------------------------------------------------------------------------

def assert_self_contained(css, js, markup, name):
    """Refuse to write a copy that will not parse, will reach for the network,
    will leak styling into the page around it, or will break when the shell
    namespaces its ids."""
    problems = []

    if re.search(r"(?<!\\)</script", js, re.I):
        problems.append("script payload has an unescaped '</script'")
    if re.search(r"(?<!\\)</style", css, re.I):
        problems.append("style payload has an unescaped '</style'")

    # Every selector must be scoped. Checking the payload rather than trusting
    # the transformer is the point: this is what catches a selector shape the
    # scoper did not anticipate.
    for kind, prelude, body, raw in split_css(strip_comments(css)):
        if kind == "rule":
            for sel in split_selectors(prelude):
                if not sel.startswith(ROOT):
                    problems.append(f"unscoped selector: {sel[:60]}")
        elif kind == "at-block":
            head = prelude.split("{")[0].strip().lower()
            if head.startswith(("@keyframes", "@font-face")):
                continue
            for k2, p2, b2, _ in split_css(body):
                if k2 == "rule":
                    for sel in split_selectors(p2):
                        if not sel.startswith(ROOT):
                            problems.append(
                                f"unscoped selector in {head}: {sel[:50]}")

    if re.search(r"<script\b[^>]*\bsrc=", markup, re.I):
        problems.append("markup contains a <script src=...>")
    if re.search(r'<link\b[^>]*rel=["\']?\s*stylesheet', markup, re.I):
        problems.append("markup contains a <link rel=stylesheet>")

    # These are never built into an export, so finding one means the fragment
    # itself has acquired a control that belongs to the website.
    if re.search(r"data-activity-export|data-copy-activity|data-download-activity",
                 markup, re.I):
        problems.append(
            "activity.html contains a trainer control — those are added to the "
            "website page by build-pages.py and must not be in the fragment")

    for m in re.finditer(r'\b(?:src|href)\s*=\s*"([^"]+)"', markup):
        value = m.group(1)
        if value.startswith(("data:", "#", "http://", "https://", "mailto:")):
            continue
        problems.append(f"markup has a relative reference: {value}")

    if problems:
        raise SystemExit(
            f"{name}: export would not be self-contained:\n  - "
            + "\n  - ".join(dict.fromkeys(problems)))


ID_SELECTOR_RE = re.compile(r"(?<![\w\\])#[A-Za-z_][\w-]*")


def assert_no_id_selectors(css_text, origin):
    """An id selector in an activity stylesheet is a latent bug.

    components/activity-shell.js renames every id inside an activity when it
    attaches, so that the same activity can appear twice on one page. A rule
    written against `#seed-input` stops matching at that moment — silently,
    and only once somebody embeds two copies. Catching it here means it can
    never reach a page.
    """
    offenders = []
    for kind, prelude, body, raw in split_css(strip_comments(css_text)):
        preludes = []
        if kind == "rule":
            preludes = [prelude]
        elif kind == "at-block":
            for k2, p2, b2, _ in split_css(body):
                if k2 == "rule":
                    preludes.append(p2)
        for one in preludes:
            for hit in ID_SELECTOR_RE.findall(one):
                offenders.append(hit)
    if offenders:
        raise SystemExit(
            f"{origin}: id selector(s) {', '.join(sorted(set(offenders)))}.\n"
            "  Element ids are namespaced per instance at runtime, so an id "
            "selector will stop matching.\n"
            "  Use a data-* hook instead: [data-hook=\"seed\"].")


# ---------------------------------------------------------------------------
# Build
# ---------------------------------------------------------------------------

BANNER = """<!-- {title}
     From Architecture Practice Lab - {repo}
     Self-contained: no stylesheets, scripts, fonts, images or network requests.
     Styles are scoped to .apl-activity and do not affect the page around them.
     Nothing is saved, sent or tracked. MIT licensed; please keep this notice.
     Paste anywhere that accepts HTML, or save as a .html file and open it. -->"""


def reindent(markup, spaces):
    lines = markup.split("\n")
    trimmed = [ln[4:] if ln.startswith("    ") else ln for ln in lines]
    pad = " " * spaces
    return "\n".join(pad + ln if ln.strip() else "" for ln in trimmed)


def build(activity):
    name = activity.slug
    fragment = activity.fragment
    if not fragment.exists():
        raise SystemExit(f"{name}: no activity.html")

    activity_css = activity.dir / "activity.css"
    if activity_css.exists():
        assert_no_id_selectors(activity_css.read_text(encoding="utf-8"),
                               apl.rel(activity_css))

    css_parts = [RESET_CSS, HOST_RESISTANCE_CSS]
    for path in SHARED_CSS + [activity_css]:
        if not path.exists():
            continue
        raw = strip_comments(path.read_text(encoding="utf-8"))
        css_parts.append(f"/* {apl.rel(path)} */\n" + transform_css(raw))

    # The full-screen control is appended here rather than being carried in
    # activity.html, so that one definition (aplbuild.fullscreen_control)
    # serves both the website page and the export.
    body = reindent(fragment.read_text(encoding="utf-8").strip("\n"), 2)
    body += ("\n\n" + reindent(
        '<div class="activity-utilities">\n'
        + apl.fullscreen_control(indent="  ") + "\n</div>", 2))

    scripts = list(SHARED_JS)
    for attribute, path in CONDITIONAL_JS.items():
        if attribute in body:
            scripts.append(path)
    for extra in ("estate.js", "copy.js", "activity.js"):
        candidate = activity.dir / extra
        if candidate.exists():
            scripts.append(candidate)

    js_parts = []
    for path in scripts:
        js_parts.append(
            f"/* ---- {apl.rel(path)} ---- */\n"
            + escape_for_script(path.read_text(encoding="utf-8"), apl.rel(path)))

    css_payload = escape_for_style("\n\n".join(css_parts), name)
    js_payload = "\n".join(js_parts)
    assert_self_contained(css_payload, js_payload, body, name)

    banner = BANNER.format(title=activity.meta["title"],
                           repo=apl.site()["repository"])
    return f"""{banner}
<div class="apl-activity">
<style>
{css_payload}
</style>

{body}

<script>
{js_payload}
</script>
</div>
"""


def main():
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("activity", nargs="*", help="activity directory")
    parser.add_argument("--all", action="store_true", help="every activity")
    apl.add_check_argument(parser)
    parser.add_argument("--quiet", action="store_true",
                        help="only report problems")
    args = parser.parse_args()

    found = apl.activities()
    if args.all:
        targets = found
    else:
        wanted = {pathlib.Path(t).resolve() for t in args.activity}
        targets = [a for a in found if a.dir.resolve() in wanted]
        missing = wanted - {a.dir.resolve() for a in targets}
        if missing:
            raise SystemExit("not an activity directory: "
                             + ", ".join(apl.rel(p) for p in sorted(missing)))
    if not targets:
        parser.error("give one or more activity directories, or --all")

    result = apl.Result(args.check)
    for activity in targets:
        document = build(activity)
        changed = result.emit(activity.standalone, document)
        if not args.check and not args.quiet and changed:
            kb = len(document.encode("utf-8")) / 1024
            print(f"  {activity.slug}: {kb:.0f} KB")

    return result.finish("exports")


if __name__ == "__main__":
    sys.exit(main())
