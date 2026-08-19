#!/usr/bin/env python3
"""Run every build and check in the right order.

    python scripts/check-all.py          # verify; writes nothing; CI runs this
    python scripts/check-all.py --fix    # regenerate everything, then verify
    python scripts/check-all.py --site   # also build and verify _site/, the
                                         # public beta deployment artefact

One command, so that "did I remember to rebuild?" is never a question anybody
has to answer from memory. This is what .github/workflows/checks.yml runs.

ORDER MATTERS, ONCE
    build-domains must run before build-pages, because a page references the
    generated domain classes, and build-pathway must run before it too,
    because the pathway page will not build without its runtime data.
    Everything else is independent — in particular,
    regenerating pages does not staleify a single export, because exports are
    built from activity.html, which the page builder never touches.

EXIT CODE
    Non-zero if anything is stale, broken or missing. That is the whole
    contract: a stale generated file is a build failure, not a surprise
    somebody discovers in a browser three weeks later.
"""

import argparse
import subprocess
import sys

import aplbuild as apl

#: (script, args-when-verifying, args-when-fixing, human label)
#: A step with no fixing form is a check rather than a builder.
STEPS = [
    ("build-domains.py", ["--check"], [], "domain stylesheet"),
    ("build-estates.py", ["--check"], [], "shared estates"),
    # Before build-pages, because the pathway page references the runtime
    # data this generates and refuses to build without it.
    ("build-pathway.py", ["--check"], [], "pathway data"),
    ("build-pages.py", ["--check"], [], "pages"),
    ("build-catalogue.py", ["--check"], [], "catalogue"),
    ("build-standalone.py", ["--all", "--check"], ["--all", "--quiet"], "exports"),
    ("check-contrast.py", [], None, "contrast"),
    ("check-copy.py", [], None, "learner copy"),
    ("check-scenario.py", [], None, "scenario graph"),
    ("linkcheck.py", [], None, "links"),
    # The checks decide whether a build is broken, so a bug in one of them is
    # invisible: everything passes. These test the checkers themselves.
    ("test-checks.py", [], None, "check self-tests"),
    ("test-follow-one-order.py", [], None, "teaching shape"),
    ("test-who-owns-this-record.py", [], None, "teaching shape"),
    ("test-read-the-address.py", [], None, "teaching shape"),
    ("test-pick-the-pipe.py", [], None, "teaching shape"),
    ("test-who-are-you.py", [], None, "teaching shape"),
    ("test-read-the-deployment-diagram.py", [], None, "teaching shape"),
    ("test-draw-the-boundary.py", [], None, "teaching shape"),
    ("test-the-message-that-arrived-twice.py", [], None, "teaching shape"),
    ("test-where-does-it-run.py", [], None, "teaching shape"),
    ("test-wire-them-up.py", [], None, "teaching shape"),
    ("test-same-data-four-places.py", [], None, "teaching shape"),
    ("test-it-got-slow-not-broken.py", [], None, "teaching shape"),
    ("test-inside-or-outside-the-platform.py", [], None, "teaching shape"),
    ("test-when-it-breaks-at-2am.py", [], None, "teaching shape"),
    ("test-draw-what-you-found.py", [], None, "teaching shape"),
    ("test-read-the-api-contract.py", [], None, "teaching shape"),
    ("test-the-token-that-opened-the-wrong-door.py", [], None,
     "teaching shape"),
    ("test-who-can-reach-what.py", [], None, "teaching shape"),
    # The guided pathway: its data, its project store, its coherence rules,
    # its pressure profile, its canvas geometry and its pack.
    ("test-pathway.py", [], None, "guided pathway"),
]


def run(script, arguments):
    return subprocess.run(
        [sys.executable, str(apl.REPO / "scripts" / script)] + arguments,
        cwd=apl.REPO).returncode


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--fix", action="store_true",
                        help="regenerate everything before verifying")
    parser.add_argument("--preview", action="store_true",
                        help="also write the local review build to preview/, "
                             "which lists draft activities as well as "
                             "published ones. Never checked and never "
                             "committed; see scripts/build-pages.py")
    parser.add_argument("--site", action="store_true",
                        help="also build the public beta deployment artefact "
                             "into _site/ and verify it. This is the exact "
                             "command .github/workflows/pages.yml runs, so "
                             "what deploys is what you checked")
    args = parser.parse_args()

    if args.fix:
        print("Rebuilding generated files\n" + "-" * 60)
        for script, _, fix_args, label in STEPS:
            if fix_args is None:
                continue
            print(f"\n> {script} {' '.join(fix_args)}".rstrip())
            if run(script, fix_args):
                print(f"\nFAILED while rebuilding: {label}")
                return 1
        print("\n" + "=" * 60)

    preview_failed = False
    if args.preview:
        print("\nWriting the local review build\n" + "-" * 60)
        # --check as well as --preview: the review build is refreshed, and the
        # committed pages are verified rather than rewritten, so asking for a
        # preview can never quietly hide a stale site page. A failure here is
        # recorded rather than returned, so the checks below still run and say
        # what is actually wrong.
        print("\n> build-pages.py --check --preview")
        preview_failed = bool(run("build-pages.py", ["--check", "--preview"]))
        print("\n" + "=" * 60)

    print("Checking\n" + "-" * 60)
    failed = ["review build"] if preview_failed else []
    for script, check_args, _, label in STEPS:
        print(f"\n> {script} {' '.join(check_args)}".rstrip())
        if run(script, check_args):
            failed.append(label)

    # Last, and only once everything else is green: there is no point
    # validating a deployment artefact built from a repository that does not
    # pass its own checks. The artefact is rebuilt from scratch each time, so
    # this is a build and a check together rather than a --check on something
    # committed — nothing about _site/ is committed.
    if args.site and not failed:
        print("\nBuilding and checking the deployment artefact\n" + "-" * 60)
        print("\n> build-site.py --quiet")
        if run("build-site.py", ["--quiet"]):
            failed.append("deployment artefact (build)")
        else:
            print("\n> check-site.py")
            if run("check-site.py", []):
                failed.append("deployment artefact")

    print("\n" + "=" * 60)
    if failed:
        print(f"FAILED: {', '.join(failed)}")
        if not args.fix:
            print("If a generated file is stale, run: "
                  "python scripts/check-all.py --fix")
        return 1

    extra = " The deployment artefact in _site/ is ready to upload." \
        if args.site else ""
    print(f"All {len(STEPS)} checks passed.{extra}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
