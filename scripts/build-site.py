#!/usr/bin/env python3
"""Build the public beta deployment artefact into _site/.

    python scripts/build-site.py

This is what GitHub Actions uploads to GitHub Pages, and running it locally
produces byte-for-byte the same tree, because it is the same script: the
workflow in .github/workflows/pages.yml has no build logic of its own.

WHAT GOES IN
    Nothing is listed by hand. The pages are generated first
    (scripts/build-pages.py, the BETA build), and then every file those pages
    actually reference — stylesheet, script, per-activity asset, the
    downloadable standalone export — is copied in, transitively, until the
    reference closure is closed.

    So the artefact contains the website and nothing else, and it stays that
    way without anybody maintaining a list. An activity that starts using a
    new shared component is copied because its page links to it. A file that
    stops being referenced stops being deployed.

WHAT STAYS OUT
    scripts/, loop/, docs/, templates/, data/, examples/, preview/, .github/,
    metadata.json, teaching-notes.md, the Markdown at the repository root.

    That is not a filter applied after the fact — it is a REFUSAL. If a
    generated page ever references something under FORBIDDEN, this build
    fails and says so, rather than quietly publishing internal material
    because a link happened to point at it. The one case that came up in
    practice was the footer's links into docs/; those now point at the
    rendered copy on GitHub instead. See build-pages.docs_href.

THE BASE PATH
    The site is served from https://<owner>.github.io/architecture-practice-lab/
    and never from a domain root. Every reference in the artefact is
    relative, so the base path is whatever directory the artefact is served
    from and nothing has to be told what it is. scripts/check-site.py
    enforces that; scripts/linkcheck.py has enforced it repository-wide from
    the first commit.

DRAFTS
    Eighteen of the nineteen activities are `draft` and stay that way. The
    beta lists them because listing unpublished work is a property of the
    BUILD — build-pages.BETA — and not of any activity's metadata. The
    committed site still lists published activities only.
"""

import argparse
import importlib.util
import posixpath
import re
import shutil
import sys

import aplbuild as apl

#: Directories whose contents are development material. A generated page that
#: references one of these is a build failure, not a copy instruction.
FORBIDDEN = ("scripts", "loop", "docs", "templates", "data", "examples",
             "preview", ".github", ".claude", ".git")

#: References that are not files in this repository.
IGNORED_SCHEMES = ("http://", "https://", "mailto:", "data:", "tel:",
                   "javascript:")

ATTR_RE = re.compile(r'\b(?:href|src)\s*=\s*"([^"]*)"', re.I)

#: An exported activity inlines the shared scripts, whose comments contain
#: example <script src="..."> tags. Element content is dropped before
#: scanning, exactly as scripts/linkcheck.py does it, so documentation inside
#: a <script> block is not mistaken for a reference.
INLINE_CONTENT_RE = re.compile(
    r"(<(script|style)\b[^>]*>)(.*?)(</\2\s*>)", re.S | re.I)


def load(filename, name):
    """Import a script whose filename is not a legal module name."""
    spec = importlib.util.spec_from_file_location(
        name, apl.REPO / "scripts" / filename)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


def references(text):
    """Every href/src in one HTML document, in document order."""
    text = INLINE_CONTENT_RE.sub(lambda m: m.group(1) + m.group(4), text)
    for match in ATTR_RE.finditer(text):
        yield match.group(1).strip()


def resolve(owner, reference):
    """A repository-relative POSIX path for `reference` seen in `owner`.

    `owner` is itself repository-relative. Returns None for anything that is
    not a file in this repository — an external URL, a data URI, a pure
    in-page anchor.
    """
    if not reference or reference.lower().startswith(IGNORED_SCHEMES):
        return None
    if reference.startswith("#"):
        return None
    if reference.startswith("/"):
        raise SystemExit(
            f"{owner}: absolute reference {reference}. The site is served "
            "from a sub-path, so every reference has to be relative.")

    target = reference.partition("#")[0]
    if not target:
        return None

    resolved = posixpath.normpath(
        posixpath.join(posixpath.dirname(owner), target))
    if resolved.startswith(".."):
        raise SystemExit(
            f"{owner}: {reference} escapes the site root. Nothing outside "
            "the artefact can be deployed with it.")
    return resolved


def copy_closure(out):
    """Copy every file the generated pages reference, transitively.

    Returns the sorted list of copied paths. Pages already written by the
    page builder are the starting set; anything they reference that is not
    there yet is copied from the repository, and anything IT references is
    then followed too, so a chain such as page -> standalone.html is not cut
    short by the first hop.
    """
    present = {p.relative_to(out).as_posix()
               for p in out.rglob("*") if p.is_file()}
    pending = sorted(p for p in present if p.endswith(".html"))
    copied = []

    while pending:
        owner = pending.pop()
        text = (out / owner).read_text(encoding="utf-8", errors="replace")

        for reference in references(text):
            target = resolve(owner, reference)
            if target is None or target in present:
                continue

            top = target.split("/")[0]
            if top in FORBIDDEN:
                raise SystemExit(
                    f"{owner} references {target}, which is development "
                    f"material: {top}/ is not deployed. Either the reference "
                    "is wrong, or that file has become part of the website "
                    "and scripts/build-site.py should be told so deliberately.")

            source = apl.REPO / target
            if not source.is_file():
                raise SystemExit(
                    f"{owner}: {reference} -> missing {target}. The artefact "
                    "would ship a broken link.")

            destination = out / target
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, destination)
            present.add(target)
            copied.append(target)
            if target.endswith(".html"):
                pending.append(target)

    return sorted(copied)


def main():
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--quiet", action="store_true",
                        help="print the summary only")
    args = parser.parse_args()

    pages = load("build-pages.py", "build_pages")
    out = pages.BETA.out

    # Wiped rather than updated, so the artefact can never carry a file that
    # the current build no longer produces. A deployment that still serves
    # last week's page because nothing deleted it is the failure mode.
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    print(f"Building the public beta artefact in {apl.rel(out)}/\n" + "-" * 60)
    found = apl.activities()
    if pages.build_beta(found):
        return 1

    copied = copy_closure(out)
    if not args.quiet:
        for path in copied:
            print(f"  copied  {path}")

    total = sum(1 for p in out.rglob("*") if p.is_file())
    print("-" * 60)
    print(f"{apl.rel(out)}/: {total} files "
          f"({total - len(copied)} generated, {len(copied)} copied).")
    print("Validate it with: python scripts/check-site.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
