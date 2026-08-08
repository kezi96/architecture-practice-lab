#!/usr/bin/env bash
#
# Regression tests for loop/run-loop.sh.
#
#   bash loop/selftest.sh
#
# Builds a throwaway repository in a temporary directory and puts stub
# herdr/codex/claude binaries first on PATH, so the real orchestrator runs end
# to end without touching this repository, without starting an agent, and
# without spending a token.
#
# What is being tested is the part that must not be wrong: that every deliberate
# failure reaches the right terminal state, that a bad review cannot pass, and
# that only PASS commits. Run it after changing run-loop.sh or review_tools.py.

set -uo pipefail

REAL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d)"
WORK="$TMP/work"
STUBS="$TMP/stubs"
SEQ="$TMP/seq"          # deliberately outside the work tree: see MAX_LOOPS below
trap 'rm -rf "$TMP"' EXIT

PASSES=0; FAILS=0
result() {
  if [ "$2" = "ok" ]; then PASSES=$((PASSES+1)); printf '  PASS  %-42s %s\n' "$1" "${3:-}"
  else FAILS=$((FAILS+1)); printf '  FAIL  %-42s %s\n' "$1" "${3:-}"; fi
}

# ------------------------------------------------------------------- stubs

mkdir -p "$STUBS"

cat > "$STUBS/herdr" <<'STUB'
#!/usr/bin/env bash
# Executes pane commands synchronously, so wait-output can simply report after.
cmd="${1:-}"; sub="${2:-}"
match=""; prev=""
for a in "$@"; do [ "$prev" = "--match" ] && match="$a"; prev="$a"; done
case "$cmd $sub" in
  "workspace list")   echo '{"result":{"type":"workspace_list","workspaces":[]}}' ;;
  "workspace create") echo '{"result":{"workspace":{"workspace_id":"w1"},"tab":{"tab_id":"w1:t1"},"root_pane":{"pane_id":"w1:p1"}}}' ;;
  "workspace close")
    [ -n "${STUB_CLOSE_LOG:-}" ] && echo "${3:-?}" >> "$STUB_CLOSE_LOG"
    echo '{"result":{"type":"ok"}}' ;;
  "pane split")       echo '{"result":{"pane":{"pane_id":"w1:p2"}}}' ;;
  "agent list")
    if [ "${STUB_EXISTING_BUILDER:-0}" = "1" ]; then
      echo '{"result":{"agents":[{"name":"builder","agent_status":"idle","pane_id":"w9:p2","workspace_id":"w9"}],"type":"agent_list"}}'
    else
      echo '{"result":{"agents":[],"type":"agent_list"}}'
    fi ;;
  "agent start")
    if [ "${STUB_START_ERROR:-}" = "agent_name_taken" ]; then
      echo '{"error":{"code":"agent_name_taken","message":"agent name builder is already used"},"id":"cli:agent:start"}' >&2
      exit 1
    fi
    echo '{"result":{"agent":{"name":"builder","agent_status":"idle"}}}' ;;
  "agent get")
    [ "${STUB_AGENT_GONE:-0}" = "1" ] && { echo '{"error":{"code":"agent_not_found"}}' >&2; exit 1; }
    echo '{"result":{"agent":{"name":"builder","agent_status":"idle"}}}' ;;
  "pane read")        printf '%s\n' "${STUB_PANE_TEXT:-user@host:~$ }" ;;
  "pane send-keys"|"agent send-keys") : ;;
  "agent prompt")
    [ -n "${STUB_BUILDER_HOOK:-}" ] && [ -f "$STUB_BUILDER_HOOK" ] && bash "$STUB_BUILDER_HOOK" >/dev/null 2>&1
    printf '{"result":{"type":"agent_prompted","agent":{"agent_status":"%s"}}}\n' "${STUB_BUILDER_STATUS:-idle}" ;;
  "pane run")
    bash -c "${4:-true}" >/dev/null 2>&1
    echo '{"result":{"type":"ok"}}' ;;
  "pane wait-output")
    case "$match" in
      *REVIEW*) exit "${STUB_REVIEW_WAIT_EXIT:-0}" ;;
      *QA*)     exit "${STUB_QA_WAIT_EXIT:-0}" ;;
    esac
    exit 0 ;;
  *) echo "{\"error\":{\"code\":\"stub_unhandled\",\"message\":\"$cmd $sub\"}}" >&2; exit 1 ;;
esac
exit 0
STUB

cat > "$STUBS/codex" <<'STUB'
#!/usr/bin/env bash
[ "${1:-}" = "login" ] && { [ "${STUB_CODEX_LOGGED_IN:-1}" = "1" ] && exit 0 || exit 1; }
out=""; prev=""
for a in "$@"; do [ "$prev" = "-o" ] && out="$a"; prev="$a"; done
# Proves the backstop fires if the read-only sandbox ever fails to hold.
[ -n "${STUB_CODEX_MUTATE:-}" ] && printf '\n// injected by a misbehaving reviewer\n' >> "$STUB_CODEX_MUTATE"
if [ -n "${STUB_CODEX_SEQ:-}" ]; then
  n=$(( $(cat "$STUB_CODEX_SEQ/count" 2>/dev/null || echo 0) + 1 ))
  echo "$n" > "$STUB_CODEX_SEQ/count"
  fixture="$STUB_CODEX_SEQ/fixture-$n.json"
  [ -f "$fixture" ] || fixture="$STUB_CODEX_SEQ/fixture-last.json"
  [ -n "$out" ] && cp "$fixture" "$out"
elif [ -n "${STUB_CODEX_FIXTURE:-}" ] && [ -n "$out" ]; then
  cp "$STUB_CODEX_FIXTURE" "$out"
fi
[ -n "${STUB_CODEX_CALLED:-}" ] && echo called >> "$STUB_CODEX_CALLED"
exit "${STUB_CODEX_EXIT:-0}"
STUB

printf '#!/usr/bin/env bash\nexit 0\n' > "$STUBS/claude"
chmod +x "$STUBS/herdr" "$STUBS/codex" "$STUBS/claude"

# ------------------------------------------------------------------ helpers

TOOLS="$REAL/loop/review_tools.py"
JOB="demo"
JOB_DIR_REL="loop/jobs/$JOB"
JOB_CRITERIA="$WORK/$JOB_DIR_REL/CRITERIA.md"

fresh_repo() {
  rm -rf "$WORK"; mkdir -p "$WORK"
  cp -r "$REAL/loop" "$WORK/loop"; rm -rf "$WORK/loop/.run" "$WORK/loop/jobs"
  mkdir -p "$WORK/loop/jobs/demo"
  cp "$REAL/loop/jobs/what-are-we-actually-solving/CRITERIA.md" "$WORK/loop/jobs/demo/CRITERIA.md"
  cp "$REAL/loop/jobs/what-are-we-actually-solving/GOAL.md"     "$WORK/loop/jobs/demo/GOAL.md"
  cp "$REAL/loop/jobs/what-are-we-actually-solving/TASKS.md"    "$WORK/loop/jobs/demo/TASKS.md"
  mkdir -p "$WORK/scripts" "$WORK/domains/discovery/activities/demo"
  printf 'console.log("implementation");\n' > "$WORK/domains/discovery/activities/demo/activity.js"
  printf 'loop/.run/\n' > "$WORK/.gitignore"
  cat > "$WORK/scripts/check-all.py" <<'PY'
#!/usr/bin/env python3
import os, pathlib, sys
f = os.environ.get("QA_EXIT_FILE", "")
code = int(pathlib.Path(f).read_text().strip() or 0) if f and os.path.exists(f) else 0
print("stub check-all, exiting", code)
sys.exit(code)
PY
  git -C "$WORK" init -q
  git -C "$WORK" config user.email test@example.com
  git -C "$WORK" config user.name "Loop Selftest"
  git -C "$WORK" add -A
  git -C "$WORK" commit -qm base
}

fixture() { # fixture <path> PASS | <path> FAIL <criterion> <location>
  local sha; sha="$(python3 "$TOOLS" hash "$JOB_CRITERIA")"
  if [ "$2" = "PASS" ]; then
    printf '{"status":"PASS","criteria_sha256":"%s","failures":[]}\n' "$sha" > "$1"
  else
    printf '{"status":"FAIL","criteria_sha256":"%s","failures":[{"criterion":"%s","location":"%s","failure":"f","evidence":"e"}]}\n' \
      "$sha" "$3" "$4" > "$1"
  fi
}

valid() { python3 "$TOOLS" validate --review "$1" --criteria "$JOB_CRITERIA" --expect-hash "${2:-}" 2>/dev/null; }

run_loop() {
  ( cd "$WORK" && PATH="$STUBS:$PATH" HERDR_ENV=1 APL_CONSENT_TRIES=1 \
      APL_JOB="${APL_JOB_OVERRIDE-$JOB}" \
      QA_EXIT_FILE="$WORK/qa_exit" timeout 120 bash "$WORK/loop/run-loop.sh" \
      > "$WORK/out.txt" 2>&1 )
}

state_of() { grep -o 'TERMINAL STATE: [A-Z_]*' "$WORK/out.txt" | tail -1 | sed 's/TERMINAL STATE: //'; }

# -------------------------------------------------------------------- tests

echo
echo "=== Review contract ================================================="
fresh_repo
SHA="$(python3 "$TOOLS" hash "$JOB_CRITERIA")"
T="$WORK/t.json"

fixture "$T" PASS
valid "$T" "$SHA" && result "structured PASS validates" ok || result "structured PASS validates" no

fixture "$T" FAIL APL-PED-03 "domains/discovery/activities/demo/activity.js"
valid "$T" "$SHA" && result "structured FAIL validates" ok || result "structured FAIL validates" no

fixture "$T" FAIL APL-XXX-99 "a.js"
valid "$T" "$SHA" && result "unknown criterion ID rejected" no || result "unknown criterion ID rejected" ok

printf '{"status":"FAIL", oops\n' > "$T"
valid "$T" "$SHA" && result "malformed JSON rejected" no || result "malformed JSON rejected" ok

printf '' > "$T"
valid "$T" "$SHA" && result "empty review rejected" no || result "empty review rejected" ok

fixture "$T" PASS
python3 - "$T" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
d["failures"] = [{"criterion": "APL-PED-01", "location": "a.js", "failure": "f", "evidence": "e"}]
json.dump(d, open(sys.argv[1], "w"))
PY
valid "$T" "$SHA" && result "PASS-with-failures rejected" no || result "PASS-with-failures rejected" ok

fixture "$T" FAIL APL-PED-01 "a.js"
python3 - "$T" <<'PY'
import json, sys
d = json.load(open(sys.argv[1])); d["failures"][0]["evidence"] = "   "
json.dump(d, open(sys.argv[1], "w"))
PY
valid "$T" "$SHA" && result "empty evidence rejected" no || result "empty evidence rejected" ok

fixture "$T" FAIL APL-PED-01 "a.js"
valid "$T" "deadbeef" && result "criteria hash echo mismatch rejected" no || result "criteria hash echo mismatch rejected" ok

echo
echo "=== Failure fingerprint ============================================="
fixture "$WORK/a.json" FAIL APL-PED-03 "domains/discovery/activities/demo/activity.js:120"
fixture "$WORK/b.json" FAIL APL-PED-03 "./Domains/Discovery/Activities/Demo/activity.js:998#frame"
fixture "$WORK/c.json" FAIL APL-INT-02 "domains/discovery/activities/demo/activity.js"
A="$(python3 "$TOOLS" fingerprint --review "$WORK/a.json")"
B="$(python3 "$TOOLS" fingerprint --review "$WORK/b.json")"
C="$(python3 "$TOOLS" fingerprint --review "$WORK/c.json")"
[ "$A" = "$B" ] && result "survives line, case, ./ and anchor" ok || result "survives line, case, ./ and anchor" no
[ "$A" != "$C" ] && result "distinguishes different criteria" ok || result "distinguishes different criteria" no

echo
echo "=== Mutation detection =============================================="
EXC=(--exclude loop/.run/ --exclude "$JOB_DIR_REL/REVIEW.md" --exclude "$JOB_DIR_REL/REVIEW.json")
BEFORE="$(python3 "$TOOLS" repo-state --repo "$WORK" "${EXC[@]}")"
printf 'x\n' >> "$WORK/domains/discovery/activities/demo/activity.js"
AFTER="$(python3 "$TOOLS" repo-state --repo "$WORK" "${EXC[@]}")"
[ "$BEFORE" != "$AFTER" ] && result "implementation change detected" ok || result "implementation change detected" no
git -C "$WORK" checkout -- domains/discovery/activities/demo/activity.js

BEFORE="$(python3 "$TOOLS" repo-state --repo "$WORK" "${EXC[@]}")"
printf 'anything\n' > "$WORK/$JOB_DIR_REL/REVIEW.md"; printf '{}\n' > "$WORK/$JOB_DIR_REL/REVIEW.json"
AFTER="$(python3 "$TOOLS" repo-state --repo "$WORK" "${EXC[@]}")"
[ "$BEFORE" = "$AFTER" ] && result "permitted review outputs ignored" ok || result "permitted review outputs ignored" no
rm -f "$WORK/$JOB_DIR_REL/REVIEW.md" "$WORK/$JOB_DIR_REL/REVIEW.json"

echo
echo "=== Terminal states ================================================="

fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
BASE="$(git -C "$WORK" rev-parse HEAD)"
STUB_CODEX_FIXTURE="$WORK/fx.json" run_loop
S="$(state_of)"
[ "$S" = "PASS" ] && result "PASS" ok || result "PASS" no "got $S"
N="$(git -C "$WORK" rev-list --count "$BASE"..HEAD 2>/dev/null || echo 0)"
[ "$N" = "1" ] && result "PASS makes exactly one commit" ok || result "PASS makes exactly one commit" no "$N commits"
[ -f "$WORK/$JOB_DIR_REL/REVIEW.md" ] && result "REVIEW.md rendered into the job" ok || result "REVIEW.md rendered into the job" no

fresh_repo; echo 0 > "$WORK/qa_exit"
fixture "$WORK/fx.json" FAIL APL-PED-03 "domains/discovery/activities/demo/activity.js"
BASE="$(git -C "$WORK" rev-parse HEAD)"
STUB_CODEX_FIXTURE="$WORK/fx.json" run_loop
S="$(state_of)"
[ "$S" = "NO_PROGRESS" ] && result "NO_PROGRESS on identical fingerprint" ok || result "NO_PROGRESS on identical fingerprint" no "got $S"
[ "$BASE" = "$(git -C "$WORK" rev-parse HEAD)" ] && result "NO_PROGRESS makes no commit" ok || result "NO_PROGRESS makes no commit" no

fresh_repo; echo 0 > "$WORK/qa_exit"
rm -rf "$SEQ"; mkdir -p "$SEQ"
for i in 1 2 3 4 5 6; do fixture "$SEQ/fixture-$i.json" FAIL APL-PED-03 "domains/discovery/activities/demo/file$i.js"; done
cp "$SEQ/fixture-6.json" "$SEQ/fixture-last.json"
STUB_CODEX_SEQ="$SEQ" APL_MAX_CYCLES=3 run_loop
S="$(state_of)"
[ "$S" = "MAX_LOOPS_REACHED" ] && result "MAX_LOOPS_REACHED" ok || result "MAX_LOOPS_REACHED" no "got $S"

fresh_repo; echo 1 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
CALLED="$TMP/codex-called"; rm -f "$CALLED"
STUB_CODEX_FIXTURE="$WORK/fx.json" STUB_CODEX_CALLED="$CALLED" run_loop
S="$(state_of)"
[ "$S" = "QA_FAILURE_UNRESOLVED" ] && result "QA_FAILURE_UNRESOLVED" ok || result "QA_FAILURE_UNRESOLVED" no "got $S"
[ ! -f "$CALLED" ] && result "QA failure blocks the reviewer" ok || result "QA failure blocks the reviewer" no "codex ran anyway"

fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
printf 'printf "\\nweakened\\n" >> %s/CRITERIA.md\n' "$JOB_DIR_REL" > "$WORK/hook.sh"
STUB_CODEX_FIXTURE="$WORK/fx.json" STUB_BUILDER_HOOK="$WORK/hook.sh" run_loop
S="$(state_of)"
[ "$S" = "CRITERIA_CHANGED" ] && result "CRITERIA_CHANGED" ok || result "CRITERIA_CHANGED" no "got $S"

fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
STUB_CODEX_FIXTURE="$WORK/fx.json" \
  STUB_CODEX_MUTATE="$WORK/domains/discovery/activities/demo/activity.js" run_loop
S="$(state_of)"
[ "$S" = "REVIEWER_MUTATED_IMPLEMENTATION" ] && result "REVIEWER_MUTATED_IMPLEMENTATION" ok || result "REVIEWER_MUTATED_IMPLEMENTATION" no "got $S"
grep -q "injected by a misbehaving reviewer" "$WORK/domains/discovery/activities/demo/activity.js" \
  && result "mutation evidence left in place" ok || result "mutation evidence left in place" no

fresh_repo; echo 0 > "$WORK/qa_exit"
STUB_CODEX_EXIT=3 run_loop
S="$(state_of)"
[ "$S" = "REVIEWER_BLOCKED" ] && result "REVIEWER_BLOCKED on reviewer error" ok || result "REVIEWER_BLOCKED on reviewer error" no "got $S"

fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
STUB_CODEX_FIXTURE="$WORK/fx.json" STUB_REVIEW_WAIT_EXIT=1 run_loop
S="$(state_of)"
[ "$S" = "REVIEWER_BLOCKED" ] && result "REVIEWER_BLOCKED on timeout" ok || result "REVIEWER_BLOCKED on timeout" no "got $S"

fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" FAIL APL-ZZZ-01 "a.js"
STUB_CODEX_FIXTURE="$WORK/fx.json" run_loop
S="$(state_of)"
[ "$S" = "REVIEWER_BLOCKED" ] && result "invalid review cannot pass" ok || result "invalid review cannot pass" no "got $S"

fresh_repo; echo 0 > "$WORK/qa_exit"
STUB_BUILDER_STATUS=blocked run_loop
S="$(state_of)"
[ "$S" = "BUILDER_BLOCKED" ] && result "BUILDER_BLOCKED" ok || result "BUILDER_BLOCKED" no "got $S"

fresh_repo; echo 0 > "$WORK/qa_exit"
STUB_BUILDER_STATUS=unknown run_loop
S="$(state_of)"
[ "$S" = "BUILDER_BLOCKED" ] && result "unknown state is never success" ok || result "unknown state is never success" no "got $S"

grep -q "builder   : w1:p2" "$WORK/out.txt" && result "a stop prints the pane IDs" ok || result "a stop prints the pane IDs" no

echo
echo "=== Re-runnability ================================================="
# A previous run that stopped for a human leaves its builder alive holding the
# name. The second run must say so before building anything, not report it as
# "claude did not start" after creating a workspace.

fresh_repo; echo 0 > "$WORK/qa_exit"
STUB_EXISTING_BUILDER=1 run_loop; RC=$?
[ "$RC" = "2" ] && result "stale builder fails preflight" ok || result "stale builder fails preflight" no "exit $RC"
grep -q "already running in pane w9:p2" "$WORK/out.txt" \
  && result "stale builder names the pane and workspace" ok || result "stale builder names the pane and workspace" no
grep -q "herdr workspace close w9" "$WORK/out.txt" \
  && result "stale builder gives the fix" ok || result "stale builder gives the fix" no
grep -q "TERMINAL STATE" "$WORK/out.txt" \
  && result "stale builder stops before any workspace" no || result "stale builder stops before any workspace" ok

fresh_repo; echo 0 > "$WORK/qa_exit"
STUB_START_ERROR=agent_name_taken run_loop
S="$(state_of)"
[ "$S" = "HERDR_AGENT_ERROR" ] && result "agent_name_taken is HERDR_AGENT_ERROR" ok || result "agent_name_taken is HERDR_AGENT_ERROR" no "got $S"
grep -q "never launched" "$WORK/out.txt" \
  && result "agent_name_taken is not reported as a start failure" ok \
  || result "agent_name_taken is not reported as a start failure" no

fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
CLOSED="$TMP/closed"; rm -f "$CLOSED"
# The builder edits the activity, so the commit has something to be named after.
printf 'printf "// built\\n" >> domains/discovery/activities/demo/activity.js\n' > "$WORK/hook.sh"
STUB_CODEX_FIXTURE="$WORK/fx.json" STUB_BUILDER_HOOK="$WORK/hook.sh" STUB_CLOSE_LOG="$CLOSED" run_loop
grep -qx "w1" "$CLOSED" 2>/dev/null \
  && result "PASS closes its workspace" ok || result "PASS closes its workspace" no
git -C "$WORK" log -1 --format=%s | grep -q "discovery/demo" \
  && result "commit subject names the activity" ok \
  || result "commit subject names the activity" no "$(git -C "$WORK" log -1 --format=%s)"

fresh_repo; echo 0 > "$WORK/qa_exit"
CLOSED="$TMP/closed2"; rm -f "$CLOSED"
STUB_BUILDER_STATUS=blocked STUB_CLOSE_LOG="$CLOSED" run_loop
[ ! -f "$CLOSED" ] && result "a stop leaves its workspace open" ok || result "a stop leaves its workspace open" no
grep -q "herdr workspace close w1" "$WORK/out.txt" \
  && result "a stop says how to release the name" ok || result "a stop says how to release the name" no
[ -s "$WORK/loop/.run/audit.jsonl" ] && result "audit trail written" ok \
  "$(wc -l < "$WORK/loop/.run/audit.jsonl") records" || result "audit trail written" no

echo
echo "=== Job model ======================================================"
# Every run names the activity it builds. A job keeps its own control files and
# its own last review, so a new activity cannot overwrite the standard a
# previous one was judged against.

fresh_repo; echo 0 > "$WORK/qa_exit"
APL_JOB_OVERRIDE="" run_loop; RC=$?
[ "$RC" = "2" ] && result "missing APL_JOB fails preflight" ok || result "missing APL_JOB fails preflight" no "exit $RC"
grep -q "APL_JOB is not set" "$WORK/out.txt" && result "missing APL_JOB says so" ok || result "missing APL_JOB says so" no
grep -q "  demo" "$WORK/out.txt" && result "missing APL_JOB lists available jobs" ok || result "missing APL_JOB lists available jobs" no

fresh_repo; echo 0 > "$WORK/qa_exit"
APL_JOB_OVERRIDE="nope" run_loop; RC=$?
[ "$RC" = "2" ] && result "unknown job fails preflight" ok || result "unknown job fails preflight" no "exit $RC"
grep -q "No job at loop/jobs/nope" "$WORK/out.txt" && result "unknown job names the path" ok || result "unknown job names the path" no
grep -q "  demo" "$WORK/out.txt" && result "unknown job lists available jobs" ok || result "unknown job lists available jobs" no

fresh_repo; echo 0 > "$WORK/qa_exit"
rm -f "$JOB_CRITERIA"
run_loop; RC=$?
[ "$RC" = "2" ] && result "job without CRITERIA.md fails preflight" ok || result "job without CRITERIA.md fails preflight" no "exit $RC"

# scope.txt travels with the job, so a refinement run with an empty diff still
# gives the reviewer something to look at.
fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
printf '# a comment\ndomains/discovery/activities/demo\n' > "$WORK/$JOB_DIR_REL/scope.txt"
STUB_CODEX_FIXTURE="$WORK/fx.json" run_loop
grep -qx "domains/discovery/activities/demo" "$WORK/loop/.run/scope.txt" 2>/dev/null \
  && result "job scope.txt reaches the reviewer" ok || result "job scope.txt reaches the reviewer" no
grep -q "^#" "$WORK/loop/.run/scope.txt" 2>/dev/null \
  && result "scope.txt comments are stripped" no || result "scope.txt comments are stripped" ok

# The permitted-write exclusion is exact, so a reviewer writing into a
# different job is still a mutation.
fresh_repo; echo 0 > "$WORK/qa_exit"; fixture "$WORK/fx.json" PASS
mkdir -p "$WORK/loop/jobs/other"; printf 'previous\n' > "$WORK/loop/jobs/other/REVIEW.md"
STUB_CODEX_FIXTURE="$WORK/fx.json" \
  STUB_CODEX_MUTATE="$WORK/loop/jobs/other/REVIEW.md" run_loop
S="$(state_of)"
[ "$S" = "REVIEWER_MUTATED_IMPLEMENTATION" ] && result "writing another job's review is a mutation" ok \
  || result "writing another job's review is a mutation" no "got $S"

echo
echo "===================================================================="
printf '  %d passed, %d failed\n\n' "$PASSES" "$FAILS"
[ "$FAILS" -eq 0 ]
