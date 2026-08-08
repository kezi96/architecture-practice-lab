#!/usr/bin/env python3
"""Copy a shared estate into every activity that declares it.

    python scripts/build-estates.py
    python scripts/build-estates.py --check

Several activities share one fictional estate, so that a learner who meets
Contoso Retail in the first activity recognises it in the fifth and the
curriculum compounds instead of restarting. That creates a tension with a rule
this project will not give up: every activity folder must work when downloaded
on its own, over file://, with no shared runtime import.

Duplicating the facts by hand into six copy.js files would satisfy the second
rule and quietly break the first, because six copies drift. So the facts live
once in data/estates/<id>.json, and this script writes them into an estate.js
inside each activity folder that asks for one:

    "estate": "retail-reference"        in the activity's metadata.json

The generated file is committed like every other generated file here, and
--check fails when it is stale. The activity folder stays self-contained; the
facts stay single-sourced. Nothing is fetched at runtime.

An activity that declares no estate gets no file, and one that stops declaring
one has its estate.js removed.
"""

import argparse
import json
import sys

import aplbuild as apl

ESTATES_DIR = apl.REPO / "data" / "estates"

HEADER = """/* =========================================================================
   {banner}
   -------------------------------------------------------------------------
   The shared estate this activity uses, embedded so the folder works on its
   own. Read it as APL_ESTATE; it is data, never state, and two copies of an
   activity on one page share it harmlessly.

   Everything in `owns` is a fact about THIS estate. It is not a property of
   the product category, and no activity may present it as one.
   ========================================================================= */
"""


def estate(identifier):
    path = ESTATES_DIR / f"{identifier}.json"
    if not path.exists():
        available = sorted(p.stem for p in ESTATES_DIR.glob("*.json"))
        raise SystemExit(
            f"no estate {identifier!r} in data/estates/ "
            f"(have: {', '.join(available) or 'none'})")
    return apl.load_json(path)


def build(identifier):
    data = {k: v for k, v in estate(identifier).items() if k != "$comment"}
    payload = json.dumps(data, indent=2, ensure_ascii=False)
    return (
        HEADER.format(banner=apl.GENERATED_BANNER.format(
            source=f"data/estates/{identifier}.json"))
        + "\nvar APL_ESTATE = " + payload + ";\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    apl.add_check_argument(parser)
    args = parser.parse_args()

    result = apl.Result(args.check)
    written = 0
    for activity in apl.activities():
        target = activity.dir / "estate.js"
        identifier = activity.meta.get("estate")
        if identifier:
            result.emit(target, build(identifier))
            written += 1
        elif target.exists() and not args.check:
            target.unlink()
            print(f"removed {apl.rel(target)} (no estate declared)")

    if written == 0 and not args.check:
        print("estates: no activity declares one yet.")
    return result.finish("estates")


if __name__ == "__main__":
    sys.exit(main())
