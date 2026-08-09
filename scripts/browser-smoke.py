#!/usr/bin/env python3
"""Load a generated activity page in a real browser and assert what rendered.

    python3 scripts/browser-smoke.py <index.html> \
        --visible '[data-hook="scenario"]' \
        --hidden  '[data-hook="send"]' \
        --forbid  'select[disabled]' \
        --present '[data-hook="trace"] > *' --count 5

Exit 0 when every assertion holds, 1 when one does not, and 0 with a SKIP
line when no browser is available — the deterministic build must not gain a
dependency it cannot satisfy.

WHY THIS EXISTS
---------------
The string and DOM-shaped tests cannot see the cascade. `Read the address`
hid its send control with the `hidden` attribute; `.button` sets
`display: inline-flex` in site.css; any author `display` beats the
user-agent `[hidden]` rule, so the control was still on screen. Every
existing test passed. Only an engine that had actually applied the
stylesheets could tell us, and this is the cheapest one available.

The class of defect it catches:

  * `[hidden]` defeated by an author `display` rule;
  * something expected to be absent or hidden rendering anyway;
  * a generated `index.html` whose JavaScript does not run at all — every
    assertion about built content fails at once, which is the signature;
  * an obviously wrong initial affordance, such as a disabled form control
    offered to a learner.

WHAT IT IS NOT
--------------
It is not a substitute for a human opening the page, and it does not prove an
interaction works. It loads the page once, waits, and reads the result. There
are no clicks. An activity whose behaviour matters still needs its headless
JavaScript suite for behaviour and a person for judgement — see
`docs/automated-loop.md`.

NO NEW DEPENDENCIES
-------------------
It drives a browser that is already installed. Under WSL that is the Windows
Edge or Chrome the developer already uses; on Linux it is chromium or chrome
if present. Nothing is downloaded and nothing is installed.

HOW IT READS THE PAGE
---------------------
Chromium's `--dump-dom` prints the DOM after scripts have run, but offers no
way to inject a probe into a page it is loading. So a copy of the page is
written beside the original — relative asset paths therefore still resolve —
with a probe appended, and removed again afterwards. The copy is named so
that a stray one is obvious, and it is deleted in a `finally`.
"""

import argparse
import html
import json
import pathlib
import re
import shutil
import subprocess
import sys

#: Browsers to try, in order. The Windows paths come first because this
#: project is developed under WSL, where they are the ones that exist.
CANDIDATES = [
    "/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/mnt/c/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe",
    "/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe",
]

#: Names to look for on PATH when none of the above exists.
ON_PATH = ["chromium", "chromium-browser", "google-chrome", "chrome"]

PROBE = """
<pre id="apl-smoke">pending</pre>
<script>
window.addEventListener("load", function () {
  setTimeout(function () {
    var spec = %s;
    var report = { visible: {}, hidden: {}, forbidden: {}, counts: {} };
    function shown(el) {
      if (!el) { return false; }
      var style = getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden";
    }
    spec.visible.forEach(function (s) {
      var el = document.querySelector(s);
      report.visible[s] = !el ? "absent" : (shown(el) ? "visible" : "hidden");
    });
    spec.hidden.forEach(function (s) {
      var el = document.querySelector(s);
      report.hidden[s] = !el ? "absent" : (shown(el) ? "visible" : "hidden");
    });
    spec.forbid.forEach(function (s) {
      report.forbidden[s] = document.querySelectorAll(s).length;
    });
    spec.count.forEach(function (pair) {
      report.counts[pair[0]] = document.querySelectorAll(pair[0]).length;
    });
    document.getElementById("apl-smoke").textContent = JSON.stringify(report);
  }, %d);
});
</script>
"""


def find_browser():
    for path in CANDIDATES:
        if pathlib.Path(path).exists():
            return path
    for name in ON_PATH:
        found = shutil.which(name)
        if found:
            return found
    return None


def as_url(path):
    """A file:// URL the browser will accept, from either side of WSL."""
    if str(path).startswith("/mnt/"):
        windows = subprocess.run(["wslpath", "-w", str(path)],
                                 capture_output=True, text=True).stdout.strip()
        if windows:
            return "file:///" + windows.replace("\\", "/")
    return path.resolve().as_uri()


def run(page, spec, browser, settle_ms, timeout_s):
    """Render `page` with the probe appended and return its report."""
    source = page.read_text(encoding="utf-8")
    probe = PROBE % (json.dumps(spec), settle_ms)
    if "</body>" in source:
        injected = source.replace("</body>", probe + "</body>", 1)
    else:
        injected = source + probe

    temporary = page.with_name("__apl-smoke.tmp.html")
    temporary.write_text(injected, encoding="utf-8")
    try:
        finished = subprocess.run(
            [browser, "--headless=new", "--disable-gpu", "--no-sandbox",
             "--virtual-time-budget=%d" % (settle_ms + 4000),
             "--dump-dom", as_url(temporary)],
            capture_output=True, text=True, timeout=timeout_s)
    finally:
        temporary.unlink(missing_ok=True)

    match = re.search(r'<pre id="apl-smoke">(.*?)</pre>', finished.stdout, re.S)
    if not match or match.group(1).strip() == "pending":
        return None
    # --dump-dom serialises the <pre> as markup, so a selector containing `>`
    # comes back as `&gt;` and no key would ever match the one we asked for.
    return json.loads(html.unescape(match.group(1)))


def main():
    parser = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("page", help="the generated index.html to load")
    parser.add_argument("--visible", action="append", default=[],
                        metavar="SELECTOR",
                        help="must exist and be rendered")
    parser.add_argument("--hidden", action="append", default=[],
                        metavar="SELECTOR",
                        help="may exist, but must not be rendered")
    parser.add_argument("--forbid", action="append", default=[],
                        metavar="SELECTOR",
                        help="must match nothing at all")
    parser.add_argument("--present", action="append", default=[],
                        metavar="SELECTOR",
                        help="must match --count nodes; repeat in step with it")
    parser.add_argument("--count", action="append", default=[], type=int,
                        help="the expected count for each --present")
    parser.add_argument("--settle-ms", type=int, default=500,
                        help="how long to wait after load before reading")
    parser.add_argument("--timeout", type=int, default=120)
    arguments = parser.parse_args()

    # Resolved, not as given: as_url() decides how to address the file from
    # the WSL mount point, and a relative path hides it.
    page = pathlib.Path(arguments.page).resolve()
    if not page.exists():
        print(f"  FAIL  no such page: {page}")
        return 1

    browser = find_browser()
    if not browser:
        print("  SKIP  browser smoke test (no Edge, Chrome or Chromium found)")
        return 0

    if len(arguments.present) != len(arguments.count):
        print("  FAIL  each --present needs one --count")
        return 1

    spec = {
        "visible": arguments.visible,
        "hidden": arguments.hidden,
        "forbid": arguments.forbid,
        "count": [[s, 0] for s in arguments.present],
    }

    report = run(page, spec, browser, arguments.settle_ms, arguments.timeout)
    if report is None:
        # Every assertion would fail together, and the reason is worth saying
        # once rather than fifteen times: the page's scripts did not run.
        print("  FAIL  the page produced no report — its JavaScript did not run")
        return 1

    failures = 0
    for selector, state in report["visible"].items():
        ok = state == "visible"
        failures += 0 if ok else 1
        print(f"  {'PASS' if ok else 'FAIL'}  rendered: {selector}"
              f"{'' if ok else '  (' + state + ')'}")
    for selector, state in report["hidden"].items():
        ok = state in ("hidden", "absent")
        failures += 0 if ok else 1
        print(f"  {'PASS' if ok else 'FAIL'}  not rendered: {selector}"
              f"{'' if ok else '  (' + state + ')'}")
    for selector, found in report["forbidden"].items():
        ok = found == 0
        failures += 0 if ok else 1
        print(f"  {'PASS' if ok else 'FAIL'}  nothing matches: {selector}"
              f"{'' if ok else f'  (found {found})'}")
    for (selector, expected) in zip(arguments.present, arguments.count):
        found = report["counts"].get(selector, 0)
        ok = found == expected
        failures += 0 if ok else 1
        print(f"  {'PASS' if ok else 'FAIL'}  {expected} of {selector}"
              f"{'' if ok else f'  (found {found})'}")

    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
