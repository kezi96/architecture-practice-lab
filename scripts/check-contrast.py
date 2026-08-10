#!/usr/bin/env python3
"""Verify the palette against the contrast ratios it claims.

    python scripts/check-contrast.py
    python scripts/check-contrast.py --table

Colours in this product are chosen against measured targets, and the targets
are written into assets/css/tokens.css as comments. A comment that is not
checked is a wish, so this recomputes every one of them.

Three things are verified:

  1. Each named pairing below meets its WCAG threshold in BOTH themes.
  2. Every domain accent in data/domains.json is legible as label text — the
     domain name is set in its own colour on a card.
  3. The fallback literals in components/activity-shell.css still equal the
     light-theme tokens they duplicate. The shell repeats them so that it
     works on a page that does not load tokens.css; this is what stops the
     two copies drifting apart silently.

Thresholds follow WCAG 2.2: 4.5:1 for body text (1.4.3), 3:1 for large text
and for the boundary of a control you have to be able to find (1.4.11).
"""

import argparse
import re
import sys

import aplbuild as apl

TOKENS = apl.REPO / "assets" / "css" / "tokens.css"
SHELL = apl.REPO / "components" / "activity-shell.css"


def luminance(colour):
    colour = colour.lstrip("#")
    channels = [int(colour[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    channels = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
                for c in channels]
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def ratio(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


TOKEN_RE = re.compile(r"(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*;")
DARK_BLOCK_RE = re.compile(
    r"@media\s*\(prefers-color-scheme:\s*dark\)\s*\{(.*)\}\s*$", re.S)


def palettes():
    """Return (light, dark) token dictionaries from tokens.css."""
    text = TOKENS.read_text(encoding="utf-8")
    dark_match = DARK_BLOCK_RE.search(text)
    if not dark_match:
        raise SystemExit("tokens.css: no dark palette block found")
    light_text = text[:dark_match.start()]

    light = dict(TOKEN_RE.findall(light_text))
    dark = dict(light)
    dark.update(dict(TOKEN_RE.findall(dark_match.group(1))))
    return light, dark


#: (label, foreground token, background token, threshold)
PAIRS = [
    ("body text on page", "--colour-text", "--colour-page", 4.5),
    ("body text on surface", "--colour-text", "--colour-surface", 4.5),
    ("body text on raised", "--colour-text", "--colour-surface-raised", 4.5),
    ("muted text on page", "--colour-text-muted", "--colour-page", 4.5),
    ("muted text on surface", "--colour-text-muted", "--colour-surface", 4.5),
    ("muted text on raised", "--colour-text-muted", "--colour-surface-raised", 4.5),
    ("accent as link text", "--colour-accent", "--colour-page", 4.5),
    ("accent on raised", "--colour-accent", "--colour-surface-raised", 4.5),
    ("on-accent over accent fill", "--colour-on-accent", "--colour-accent", 4.5),
    ("accent-hover as text", "--colour-accent-hover", "--colour-page", 4.5),
    ("chart series A", "--chart-series-a", "--colour-page", 4.5),
    ("chart series B", "--chart-series-b", "--colour-page", 4.5),
    ("control border on page", "--colour-border-strong", "--colour-page", 3.0),
    ("control border on raised", "--colour-border-strong", "--colour-surface-raised", 3.0),
    ("focus ring on page", "--colour-focus", "--colour-page", 3.0),
    ("focus ring on raised", "--colour-focus", "--colour-surface-raised", 3.0),
    ("tone affirm rule", "--tone-affirm", "--colour-page", 3.0),
    ("tone caution rule", "--tone-caution", "--colour-page", 3.0),
    ("tone warn rule", "--tone-warn", "--colour-page", 3.0),
    ("tone neutral rule", "--tone-neutral", "--colour-page", 3.0),
    # The same tones at text strength. A toned status word is body text and
    # needs 4.5:1 (WCAG 1.4.3); the rule tokens above are chosen for a 4px
    # rule and do not reach it. Checked against every surface a status pill
    # can sit on, because the pill has no fill of its own.
    ("tone affirm text on page", "--tone-affirm-text", "--colour-page", 4.5),
    ("tone affirm text on surface", "--tone-affirm-text", "--colour-surface", 4.5),
    ("tone affirm text on raised", "--tone-affirm-text", "--colour-surface-raised", 4.5),
    ("tone caution text on page", "--tone-caution-text", "--colour-page", 4.5),
    ("tone caution text on surface", "--tone-caution-text", "--colour-surface", 4.5),
    ("tone caution text on raised", "--tone-caution-text", "--colour-surface-raised", 4.5),
    ("tone warn text on page", "--tone-warn-text", "--colour-page", 4.5),
    ("tone warn text on surface", "--tone-warn-text", "--colour-surface", 4.5),
    ("tone warn text on raised", "--tone-warn-text", "--colour-surface-raised", 4.5),
    ("tone neutral text on page", "--tone-neutral-text", "--colour-page", 4.5),
    ("tone neutral text on surface", "--tone-neutral-text", "--colour-surface", 4.5),
    ("tone neutral text on raised", "--tone-neutral-text", "--colour-surface-raised", 4.5),
    ("text on amber fill", "--colour-on-amber", "--colour-amber", 4.5),
]

#: Tokens deliberately exempt from a text threshold, with the reason. Each is
#: documented in tokens.css; this list is what stops the exemption being
#: forgotten and the colour quietly used for text later.
GRAPHIC_ONLY = {
    "--colour-accent-warm": "brand graphic only — never text (see tokens.css)",
    "--colour-amber": "fill only; --colour-on-amber over it is checked above",
    "--colour-border": "decorative hairline; --colour-border-strong is the "
                       "one that has to be findable",
    "--colour-accent-soft": "wash behind text that keeps --colour-text",
}


def check_pairs(name, palette, failures, rows):
    for label, fg, bg, need in PAIRS:
        if fg not in palette or bg not in palette:
            failures.append(f"{name}: token {fg} or {bg} missing from tokens.css")
            continue
        value = ratio(palette[fg], palette[bg])
        rows.append((name, label, palette[fg], palette[bg], value, need))
        if value < need:
            failures.append(
                f"{name}: {label} is {value:.2f}:1, needs {need}:1 "
                f"({palette[fg]} on {palette[bg]})")


def check_domains(light, dark, failures, rows):
    page_light = light["--colour-page"]
    page_dark = dark["--colour-page"]
    for domain in apl.domains():
        for theme, accent, page, need in (
            ("light", domain["accent"], page_light, 4.5),
            ("dark", domain["accentDark"], page_dark, 4.5),
        ):
            value = ratio(accent, page)
            rows.append((theme, f"domain {domain['slug']}", accent, page, value, need))
            if value < need:
                failures.append(
                    f"{theme}: domain accent for {domain['slug']} is "
                    f"{value:.2f}:1 against the page, needs {need}:1. "
                    "The domain name is set in this colour on its card.")


FALLBACK_RE = re.compile(r"var\((--colour-[\w-]+|--radius-[\w-]+),\s*([^)]+)\)")


def check_shell_fallbacks(light, failures):
    """The shell duplicates the light tokens as fallbacks. Keep them equal."""
    text = SHELL.read_text(encoding="utf-8")
    for token, fallback in FALLBACK_RE.findall(text):
        fallback = fallback.strip()
        if not fallback.startswith("#"):
            continue
        if token not in light:
            failures.append(
                f"activity-shell.css falls back for {token}, which tokens.css "
                "does not define")
            continue
        if fallback.lower() != light[token].lower():
            failures.append(
                f"activity-shell.css fallback for {token} is {fallback}, but "
                f"tokens.css says {light[token]}. The shell repeats these so it "
                "works without tokens.css; they must not drift.")


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--table", action="store_true",
                        help="print every measured ratio")
    args = parser.parse_args()

    light, dark = palettes()
    failures, rows = [], []

    check_pairs("light", light, failures, rows)
    check_pairs("dark", dark, failures, rows)
    check_domains(light, dark, failures, rows)
    check_shell_fallbacks(light, failures)

    for token, reason in GRAPHIC_ONLY.items():
        if token not in light:
            failures.append(f"tokens.css no longer defines {token} "
                            f"(exempt because: {reason})")

    if args.table:
        for theme, label, fg, bg, value, need in rows:
            mark = "ok " if value >= need else "FAIL"
            print(f"{mark} {theme:5} {label:28} {fg} on {bg}  "
                  f"{value:5.2f}:1 (needs {need})")
        print()

    if failures:
        print(f"contrast: {len(failures)} failure(s):")
        for failure in failures:
            print(f"  {failure}")
        return 1

    print(f"contrast: {len(rows)} pairings verified in both themes, all pass.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
