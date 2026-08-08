#!/usr/bin/env python3
"""Validation, rendering and fingerprinting for the independent review loop.

The loop is driven by REVIEW.json. Free-form prose never controls it. This
module is the only place that decides whether a review is well formed, what
REVIEW.md says, and whether two review rounds found substantively the same
thing.

    review_tools.py hash <path>
    review_tools.py criteria-ids <criteria.md>
    review_tools.py validate --review R --criteria C --expect-hash H
    review_tools.py render --review R --out REVIEW.md
    review_tools.py fingerprint --review R
    review_tools.py repo-state --repo DIR [--exclude PREFIX ...]

Exit codes are the contract: 0 means good, 1 means the caller must stop.
REVIEW.md is GENERATED from REVIEW.json. Nobody authors both, so the human
and machine records cannot drift apart.
"""

import argparse
import hashlib
import json
import pathlib
import re
import subprocess
import sys

#: A criterion ID as written in CRITERIA.md, e.g. APL-PED-03.
CRITERION_RE = re.compile(r"\bAPL-[A-Z]{3}-\d{2}\b")

#: Trailing :line or :line:col on a location, which must not affect identity.
LINE_SUFFIX_RE = re.compile(r":\d+(?::\d+)?$")

REQUIRED_FAILURE_FIELDS = ("criterion", "location", "failure", "evidence")


def sha256_text(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def sha256_file(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


def criteria_ids(path):
    """Every criterion ID declared in CRITERIA.md, in file order, deduplicated."""
    text = pathlib.Path(path).read_text(encoding="utf-8")
    seen = []
    for match in CRITERION_RE.finditer(text):
        if match.group(0) not in seen:
            seen.append(match.group(0))
    return seen


def load_review(path):
    """Return (review, errors). A review that will not parse is not a FAIL verdict."""
    file = pathlib.Path(path)
    if not file.exists():
        return None, [f"{path}: reviewer produced no output file"]
    raw = file.read_text(encoding="utf-8").strip()
    if not raw:
        return None, [f"{path}: reviewer output is empty"]
    try:
        return json.loads(raw), []
    except json.JSONDecodeError as error:
        return None, [f"{path}: not valid JSON ({error})"]


def validate(review_path, criteria_path, expect_hash):
    """Every rule the machine contract must satisfy. Returns a list of errors."""
    review, errors = load_review(review_path)
    if errors:
        return errors

    if not isinstance(review, dict):
        return [f"{review_path}: top level must be an object"]

    allowed_keys = {"status", "criteria_sha256", "failures"}
    for key in sorted(set(review) - allowed_keys):
        errors.append(f"unexpected key in review: {key}")

    status = review.get("status")
    if status not in ("PASS", "FAIL"):
        errors.append(f"status must be PASS or FAIL, got {status!r}")

    echoed = review.get("criteria_sha256")
    if not isinstance(echoed, str) or not echoed:
        errors.append("criteria_sha256 missing")
    elif expect_hash and echoed.strip().lower() != expect_hash.strip().lower():
        errors.append(
            "criteria_sha256 mismatch: reviewer read "
            f"{echoed[:12]}…, loop recorded {expect_hash[:12]}…")

    failures = review.get("failures")
    if not isinstance(failures, list):
        errors.append("failures must be an array")
        return errors

    if status == "PASS" and failures:
        errors.append("status PASS but failures is not empty")
    if status == "FAIL" and not failures:
        errors.append("status FAIL but no failures were reported")

    known = set(criteria_ids(criteria_path))
    for index, failure in enumerate(failures, start=1):
        where = f"failures[{index}]"
        if not isinstance(failure, dict):
            errors.append(f"{where}: must be an object")
            continue
        for field in REQUIRED_FAILURE_FIELDS:
            value = failure.get(field)
            if not isinstance(value, str) or not value.strip():
                errors.append(f"{where}: {field} missing or empty")
        for key in sorted(set(failure) - set(REQUIRED_FAILURE_FIELDS)):
            errors.append(f"{where}: unexpected key {key}")
        criterion = (failure.get("criterion") or "").strip()
        if criterion and criterion not in known:
            errors.append(
                f"{where}: criterion {criterion} does not exist in CRITERIA.md")

    return errors


def normalise_location(location):
    """Reduce a location to the identity that should survive a repair attempt.

    Line numbers move, anchors get renamed and paths acquire ./ prefixes while
    the same component keeps failing the same criterion. None of that is a new
    finding, so none of it may change the fingerprint.
    """
    text = (location or "").strip().replace("\\", "/")
    text = text.split("#", 1)[0]
    text = LINE_SUFFIX_RE.sub("", text)
    while text.startswith("./"):
        text = text[2:]
    return text.strip().strip("/").lower()


def fingerprint(review_path):
    """A stable hash of the substantive failure set: criterion plus component."""
    review, errors = load_review(review_path)
    if errors or not isinstance(review, dict):
        return None
    keys = sorted({
        f"{(f.get('criterion') or '').strip().upper()}|{normalise_location(f.get('location'))}"
        for f in review.get("failures", []) if isinstance(f, dict)
    })
    if not keys:
        return sha256_text("PASS")
    return sha256_text("\n".join(keys))


def render(review_path, out_path):
    """Write REVIEW.md from REVIEW.json. Deterministic, never hand-authored."""
    review, errors = load_review(review_path)
    if errors or not isinstance(review, dict):
        raise SystemExit("cannot render an unparseable review")

    status = review.get("status", "FAIL")
    failures = review.get("failures", [])
    lines = [
        "# Independent review",
        "",
        "Generated from `REVIEW.json` by `loop/review_tools.py`. Do not edit by hand.",
        "",
        f"STATUS: {status}",
        "",
        f"Criteria hash: `{review.get('criteria_sha256', '')}`",
        f"Failures: {len(failures)}",
        "",
    ]

    if status == "PASS":
        lines += ["Every criterion in `CRITERIA.md` passed.", ""]
    else:
        for number, failure in enumerate(failures, start=1):
            lines += [
                f"## {number}. [{failure.get('criterion', '')}]",
                "",
                f"- Location: `{failure.get('location', '')}`",
                f"- Failure: {failure.get('failure', '')}",
                f"- Evidence: {failure.get('evidence', '')}",
                "",
            ]

    pathlib.Path(out_path).write_text("\n".join(lines), encoding="utf-8")


def repo_state(repo, excludes):
    """A hash of every mutation that is not explicitly permitted.

    Used either side of the reviewer. The reviewer runs in a read-only sandbox,
    so this should never change; it exists to catch that sandbox being wrong,
    which is exactly the failure worth catching.
    """
    root = pathlib.Path(repo)
    result = subprocess.run(
        ["git", "status", "--porcelain=v1", "-uall"],
        cwd=root, capture_output=True, text=True)
    if result.returncode != 0:
        raise SystemExit(f"git status failed: {result.stderr.strip()}")

    entries = []
    for line in result.stdout.splitlines():
        if not line.strip():
            continue
        path = line[3:].strip()
        # A rename reports "old -> new"; the new path is what exists now.
        if " -> " in path:
            path = path.split(" -> ", 1)[1]
        path = path.strip('"')
        if any(path == e.rstrip("/") or path.startswith(e) for e in excludes):
            continue
        target = root / path
        digest = sha256_file(target) if target.is_file() else "ABSENT"
        entries.append(f"{line[:2]}|{path}|{digest}")

    return sha256_text("\n".join(sorted(entries)))


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("hash"); p.add_argument("path")
    p = sub.add_parser("criteria-ids"); p.add_argument("path")

    p = sub.add_parser("validate")
    p.add_argument("--review", required=True)
    p.add_argument("--criteria", required=True)
    p.add_argument("--expect-hash", default="")

    p = sub.add_parser("render")
    p.add_argument("--review", required=True)
    p.add_argument("--out", required=True)

    p = sub.add_parser("fingerprint"); p.add_argument("--review", required=True)

    p = sub.add_parser("repo-state")
    p.add_argument("--repo", required=True)
    p.add_argument("--exclude", action="append", default=[])

    args = parser.parse_args()

    if args.command == "hash":
        print(sha256_file(args.path))
    elif args.command == "criteria-ids":
        for identifier in criteria_ids(args.path):
            print(identifier)
    elif args.command == "validate":
        errors = validate(args.review, args.criteria, args.expect_hash)
        for error in errors:
            print(f"REVIEW INVALID: {error}", file=sys.stderr)
        return 1 if errors else 0
    elif args.command == "render":
        render(args.review, args.out)
    elif args.command == "fingerprint":
        value = fingerprint(args.review)
        if value is None:
            print("cannot fingerprint an unparseable review", file=sys.stderr)
            return 1
        print(value)
    elif args.command == "repo-state":
        print(repo_state(args.repo, args.exclude))
    return 0


if __name__ == "__main__":
    sys.exit(main())
