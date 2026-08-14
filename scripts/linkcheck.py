#!/usr/bin/env python3
"""Verify every internal link and asset reference in the repository.

    python scripts/linkcheck.py
    python scripts/linkcheck.py --show-external
    python scripts/linkcheck.py --root _site

This is the check the reference project never had. Seventy-five pages, each
four directories deep, every reference relative and hand-maintained: a broken
`../../../../` was invisible until somebody clicked it.

What is checked
    href and src in every .html file, resolved from the file's own directory;
    <link>, <script>, <img>, <a>, and any other attribute pair;
    relative links in Markdown files under docs/ and at the repository root;
    in-page anchors (#something) against the ids in that same document;
    that no reference is absolute — an absolute path breaks the moment the
    site is served from a sub-path, which it is.

What is not checked
    external http(s) links. Nothing in this repository makes a network
    request, and a link checker that does would fail in CI whenever somebody
    else's site was down. They are listed with --show-external so they can be
    eyeballed, and that is all.

Generated pages are checked like any other, which is the point: a template
that emits a wrong path breaks every page at once, and this catches it once.

--root checks some other tree the same way, resolving references against
that tree's root rather than the repository's. scripts/check-site.py uses it
on the deployment artefact, so the artefact is checked as the self-contained
site it has to be — a reference that only resolves because the repository
happens to be around it is exactly the defect worth finding before a deploy.
"""

import argparse
import pathlib
import re
import sys

import aplbuild as apl

REPO = apl.REPO

#: Directories, relative to whichever root is being checked, that never
#: contain checkable sources.
SKIP_DIRS = {
    ".git", ".github", "node_modules", "__pycache__",
    # Templates carry {{placeholders}} rather than paths. The pages generated
    # from them are checked instead, which is the thing that actually ships.
    "templates",
    # Build outputs, neither committed nor part of the repository's own link
    # graph. preview/ is the local review build; _site/ is the deployment
    # artefact, which is checked on its own terms with --root.
    "preview", "_site",
}

#: An exported activity inlines the shared scripts, and their comments contain
#: example `<script src="...">` tags. Those are documentation, not references.
#: Element CONTENT is therefore dropped before scanning, while the opening tag
#: — and so any real src attribute — is kept.
INLINE_CONTENT_RE = re.compile(
    r"(<(script|style)\b[^>]*>)(.*?)(</\2\s*>)", re.S | re.I)

ATTR_RE = re.compile(r'\b(?:href|src)\s*=\s*"([^"]*)"', re.I)
ID_RE = re.compile(r'\bid\s*=\s*"([^"]*)"')
MD_LINK_RE = re.compile(r"\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")

IGNORED_SCHEMES = ("http://", "https://", "mailto:", "data:", "tel:",
                   "javascript:")


def sources(root):
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        # Relative to the root being checked, so that a root whose own name is
        # in SKIP_DIRS — _site, say — does not skip everything inside it.
        if any(part in SKIP_DIRS for part in path.relative_to(root).parts):
            continue
        if path.suffix.lower() in (".html", ".md"):
            yield path


def references(path, text):
    """Yield (raw_reference, kind) for one file."""
    if path.suffix.lower() == ".html":
        text = INLINE_CONTENT_RE.sub(lambda m: m.group(1) + m.group(4), text)
        for match in ATTR_RE.finditer(text):
            yield match.group(1), "attribute"
    else:
        for match in MD_LINK_RE.finditer(text):
            yield match.group(1), "markdown"


def check_file(path, root, problems, external):
    text = path.read_text(encoding="utf-8", errors="replace")
    ids = set(ID_RE.findall(text))
    where = apl.rel(path)

    for raw, kind in references(path, text):
        reference = raw.strip()
        if not reference:
            problems.append(f"{where}: empty reference")
            continue

        if reference.lower().startswith(IGNORED_SCHEMES):
            if reference.lower().startswith(("http://", "https://")):
                external.append((where, reference))
            continue

        if reference.startswith("//"):
            problems.append(f"{where}: protocol-relative reference {reference}")
            continue

        if reference.startswith("/"):
            problems.append(
                f"{where}: absolute path {reference} — use a relative one, or "
                "it breaks when the site is served from a sub-path")
            continue

        target, _, fragment = reference.partition("#")

        if not target:
            # A pure in-page anchor.
            if fragment and fragment not in ids:
                problems.append(f"{where}: #{fragment} matches no id in this file")
            continue

        resolved = (path.parent / target).resolve()
        if not resolved.is_relative_to(root):
            # Only reachable with --root: inside the repository the root is
            # the repository. A deployment artefact that reaches outside
            # itself resolves locally and 404s on the server.
            problems.append(
                f"{where}: {reference} escapes {apl.rel(root)} — it would "
                "resolve here and not on the server")
            continue
        if not resolved.exists():
            problems.append(f"{where}: {reference} -> missing {apl.rel(resolved)}")
            continue

        # An anchor into another local HTML file is resolved too.
        if fragment and resolved.suffix.lower() == ".html":
            other = resolved.read_text(encoding="utf-8", errors="replace")
            if fragment not in set(ID_RE.findall(other)):
                problems.append(
                    f"{where}: {reference} -> {apl.rel(resolved)} has no "
                    f"id=\"{fragment}\"")


def main():
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--show-external", action="store_true",
                        help="list external links (never fetched)")
    parser.add_argument("--root", default=None,
                        help="check this tree instead of the repository, "
                             "resolving references against it. Used by "
                             "scripts/check-site.py on the deployment artefact")
    args = parser.parse_args()

    root = pathlib.Path(args.root).resolve() if args.root else REPO
    if not root.is_dir():
        print(f"linkcheck: {args.root} is not a directory")
        return 1

    problems, external = [], []
    count = 0
    for path in sources(root):
        count += 1
        check_file(path, root, problems, external)

    if args.show_external and external:
        print(f"External links ({len(external)}, not fetched):")
        for where, url in sorted(set(external)):
            print(f"  {where}: {url}")
        print()

    if problems:
        print(f"links: {len(problems)} problem(s) in {count} file(s):")
        for problem in problems:
            print(f"  {problem}")
        return 1

    print(f"links: {count} file(s) checked, all internal references resolve.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
