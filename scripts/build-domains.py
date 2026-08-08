#!/usr/bin/env python3
"""Generate assets/css/domains.css from data/domains.json.

    python scripts/build-domains.py
    python scripts/build-domains.py --check

Domain identity is taxonomy data, not design. Writing it into a stylesheet by
hand would put a domain slug in a second place, and the whole point of
data/domains.json is that there is no second place — rename a domain there,
rebuild, and the colour, the class and the label follow.

The output is two things per domain: a custom property on :root so a colour
can be referenced by name, and a `.domain--<slug>` class that sets the local
--card-accent a card reads. Both light and dark values are emitted.
"""

import argparse
import sys

import aplbuild as apl

HEADER = """/* =========================================================================
   {banner}
   -------------------------------------------------------------------------
   Domain accents. Each is measured: light >= 4.5:1 as label text on
   --colour-page, dark >= 6.5:1 on the dark page, verified by
   scripts/check-contrast.py.

   Colour never carries meaning on its own. Every domain is named in text
   wherever its accent appears, so nothing is lost in greyscale, in forced
   colours, or to a reader who does not distinguish these hues.
   ========================================================================= */
"""


def build():
    domains = apl.domains()

    light = "\n".join(
        f"  --domain-{d['slug']}: {d['accent']};" for d in domains)
    dark = "\n".join(
        f"    --domain-{d['slug']}: {d['accentDark']};" for d in domains)
    classes = "\n\n".join(
        f".domain--{d['slug']} {{\n"
        f"  --card-accent: var(--domain-{d['slug']});\n"
        f"}}"
        for d in domains)

    return (
        HEADER.format(banner=apl.GENERATED_BANNER.format(source="data/domains.json"))
        + "\n:root {\n" + light + "\n}\n"
        + "\n@media (prefers-color-scheme: dark) {\n  :root {\n" + dark
        + "\n  }\n}\n\n" + classes + "\n"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    apl.add_check_argument(parser)
    args = parser.parse_args()

    result = apl.Result(args.check)
    result.emit(apl.REPO / "assets" / "css" / "domains.css", build())
    return result.finish("domains.css")


if __name__ == "__main__":
    sys.exit(main())
