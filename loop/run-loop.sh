#!/usr/bin/env bash
#
# Architecture Practice Lab — autonomous build and independent review loop.
#
#   Claude Code builds  →  deterministic QA  →  Codex reviews  →  Claude repairs
#
# Herdr owns the terminals. This script owns the decisions. Everything the two
# models say to each other passes through files in the repository root, so a
# human can read the whole exchange afterwards without a transcript.
#
#   APL_JOB=<activity-slug> bash loop/run-loop.sh
#   APL_JOB=<slug> APL_MAX_CYCLES=3 bash loop/run-loop.sh
#   APL_JOB=<slug> APL_DRY_RUN=1 bash loop/run-loop.sh   preflight only
#
# Control files live in loop/jobs/<activity-slug>/: GOAL.md, TASKS.md,
# CRITERIA.md, an optional scope.txt, and the REVIEW.md/REVIEW.json this run
# writes. One job per activity, so a new build never overwrites the standard a
# previous activity was judged against.
#
# Every exit is an explicit named state. An unknown Herdr state is never
# treated as success.

set -uo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$REPO/loop/.run"
PROMPTS="$REPO/loop/prompts"
TOOLS="$REPO/loop/review_tools.py"
SCHEMA="$REPO/loop/review-schema.json"
AUDIT="$RUN_DIR/audit.jsonl"

# One job per activity. Each keeps its own control files and its own last
# review, so a new activity never overwrites the standard a previous one was
# judged against.
JOBS_DIR="$REPO/loop/jobs"
JOB="${APL_JOB:-}"
JOB_DIR="$JOBS_DIR/$JOB"
GOAL="$JOB_DIR/GOAL.md"
TASKS="$JOB_DIR/TASKS.md"
CRITERIA="$JOB_DIR/CRITERIA.md"
REVIEW_JSON="$JOB_DIR/REVIEW.json"
REVIEW_MD="$JOB_DIR/REVIEW.md"

MAX_CYCLES="${APL_MAX_CYCLES:-5}"
QA_REPAIR_ATTEMPTS="${APL_QA_REPAIR_ATTEMPTS:-2}"
NO_PROGRESS_LIMIT="${APL_NO_PROGRESS_LIMIT:-2}"
AGENT_START_TIMEOUT_MS="${APL_AGENT_START_TIMEOUT_MS:-90000}"
CONSENT_TRIES="${APL_CONSENT_TRIES:-15}"
BUILDER_TIMEOUT_MS="${APL_BUILDER_TIMEOUT_MS:-3600000}"
QA_TIMEOUT_MS="${APL_QA_TIMEOUT_MS:-900000}"
REVIEW_TIMEOUT_MS="${APL_REVIEW_TIMEOUT_MS:-1800000}"
DRY_RUN="${APL_DRY_RUN:-0}"

# git refuses to operate on this /mnt/c checkout without an ownership
# exception. Supplying it through the environment keeps the user's global
# git configuration untouched.
export GIT_CONFIG_COUNT=1
export GIT_CONFIG_KEY_0=safe.directory
export GIT_CONFIG_VALUE_0="$REPO"

# Paths the reviewer is permitted to affect. Everything else changing across
# the review stage is a mutation. These are exact per-job paths, so a reviewer
# that wrote into a different job's files would still be caught.
PERMITTED=(--exclude "loop/.run/"
           --exclude "loop/jobs/$JOB/REVIEW.md"
           --exclude "loop/jobs/$JOB/REVIEW.json")

WORKSPACE_ID=""
BUILDER_PANE=""
QA_PANE=""
START_COMMIT=""
CRITERIA_SHA=""
CYCLE=0
QA_EXIT=99
FINGERPRINT=""
PREVIOUS_FINGERPRINT=""
SAME_COUNT=0

say() { printf '\n[loop] %s\n' "$*"; }

now() { date +%s; }

# Outcomes only. No conversations, no model reasoning.
audit() {
  python3 - "$AUDIT" "$@" <<'PY'
import json, sys, time
path, *pairs = sys.argv[1:]
record = {"time": time.strftime("%Y-%m-%dT%H:%M:%S")}
for pair in pairs:
    key, _, value = pair.partition("=")
    try:
        value = json.loads(value)
    except Exception:
        pass
    record[key] = value
with open(path, "a", encoding="utf-8") as handle:
    handle.write(json.dumps(record) + "\n")
PY
}

finish() {
  local state="$1" detail="${2:-}"
  audit "stage=terminal" "terminal_state=$state" "cycles=$CYCLE" "detail=$detail"
  say "TERMINAL STATE: $state"
  [ -n "$detail" ] && printf '       %s\n' "$detail"
  if [ "$state" != "PASS" ]; then
    cat <<EOF

  Nothing was committed. The working tree is left exactly as it is.

    workspace : ${WORKSPACE_ID:-<not created>}
    builder   : ${BUILDER_PANE:-<not created>}  (Claude Code)
    reviewer  : ${QA_PANE:-<not created>}  (QA and Codex)

  Inspect a pane:  herdr pane read <pane-id> --source recent-unwrapped --lines 200
  Attach the UI :  herdr
  Audit trail   :  loop/.run/audit.jsonl

  The builder agent is still live and still holds the name 'builder', so the
  next run will refuse to start until you close this workspace:

    herdr workspace close ${WORKSPACE_ID:-<id>}
EOF
    exit 1
  fi

  # A PASS has nothing left to inspect: the commit and the audit trail are the
  # record. Close the workspace so the builder releases the name and the next
  # run can start without a manual step.
  if [ -n "$WORKSPACE_ID" ]; then
    herdr workspace close "$WORKSPACE_ID" >/dev/null 2>&1 \
      && say "closed workspace $WORKSPACE_ID" \
      || say "could not close workspace $WORKSPACE_ID — close it before the next run"
  fi
  exit 0
}

criteria_hash() { python3 "$TOOLS" hash "$CRITERIA"; }

# The activity a job is about, found rather than declared: a job named for a
# slug that has no activity is a job that will review nothing.
activity_dir() {
  local found
  found="$(find "$REPO/domains" -mindepth 3 -maxdepth 3 -type d \
             -path "*/activities/$JOB" -printf '%P\n' 2>/dev/null | head -1)"
  [ -n "$found" ] && printf 'domains/%s\n' "$found"
}

# What APL_DRY_RUN=1 is for: everything the run would resolve, printed, with
# nothing started. Anything wrong here is wrong before a pane exists.
dry_run_report() {
  local dir count
  dir="$(activity_dir)"
  count="$(python3 "$TOOLS" criteria-ids "$CRITERIA" | wc -l | tr -d ' ')"

  say "goal         $(rel_path "$GOAL")"
  say "tasks        $(rel_path "$TASKS")"
  say "criteria     $(rel_path "$CRITERIA")  ($count criteria)"
  say "criteria sha $(criteria_hash)"

  if [ -n "$dir" ]; then
    say "activity     $dir"
  else
    say "activity     NOT FOUND — no domains/*/activities/$JOB"
  fi

  if [ -f "$JOB_DIR/scope.txt" ]; then
    say "scope        $(rel_path "$JOB_DIR/scope.txt")"
    grep -v '^[[:space:]]*#' "$JOB_DIR/scope.txt" | sed '/^$/d' | while read -r line; do
      if [ -e "$REPO/$line" ]; then say "               $line"
      else say "               $line   MISSING"; fi
    done
  else
    say "scope        none declared"
  fi
}

rel_path() { printf '%s\n' "${1#"$REPO"/}"; }

check_criteria_unchanged() {
  local current
  current="$(criteria_hash)"
  if [ "$current" != "$CRITERIA_SHA" ]; then
    audit "stage=criteria-guard" "result=CHANGED" "cycle=$CYCLE"
    finish "CRITERIA_CHANGED" \
      "CRITERIA.md changed during the run (was ${CRITERIA_SHA:0:12}…, now ${current:0:12}…) after $1."
  fi
}

repo_state() { python3 "$TOOLS" repo-state --repo "$REPO" "${PERMITTED[@]}"; }

# ---------------------------------------------------------------- preflight

preflight() {
  available() {
    if [ -d "$JOBS_DIR" ]; then
      find "$JOBS_DIR" -mindepth 1 -maxdepth 1 -type d -printf '  %f\n' 2>/dev/null | sort
    fi
  }

  if [ -z "$JOB" ]; then
    { echo "APL_JOB is not set. Every run names the activity it is building."
      echo
      echo "  APL_JOB=<activity-slug> bash loop/run-loop.sh"
      echo
      echo "Available jobs:"; available; } >&2
    exit 2
  fi

  if [ ! -d "$JOB_DIR" ]; then
    { echo "No job at loop/jobs/$JOB"
      echo
      echo "Available jobs:"; available; } >&2
    exit 2
  fi

  for required in "$GOAL" "$TASKS" "$CRITERIA"; do
    [ -f "$required" ] || {
      echo "job $JOB is missing $(basename "$required") — a job needs GOAL.md, TASKS.md and CRITERIA.md" >&2
      exit 2; }
  done

  # ---- environment gates ----------------------------------------------
  # Everything above this line is about the JOB and is enforced always.
  # Everything below is about the MACHINE, and in a dry run it is reported
  # rather than enforced.
  #
  # A preflight exists to answer "is this job well formed?", and the moment
  # you want to ask that is while writing the job, at an ordinary shell,
  # before opening Herdr at all. Refusing to answer it until you are already
  # inside a Herdr pane made the one flag whose entire purpose is "check
  # without starting anything" the one flag you could not use for that.
  # A real run still refuses to start without every one of them.
  if [ "$DRY_RUN" = "1" ]; then
    local missing=()
    [ "${HERDR_ENV:-}" = "1" ] || missing+=("not inside a Herdr pane")
    herdr workspace list >/dev/null 2>&1 || missing+=("herdr server not reachable")
    command -v claude >/dev/null || missing+=("claude not on PATH")
    command -v codex  >/dev/null || missing+=("codex not on PATH")
    codex login status >/dev/null 2>&1 || missing+=("codex not logged in")
    git -C "$REPO" config --get user.email >/dev/null 2>&1 \
      && git -C "$REPO" config --get user.name >/dev/null 2>&1 \
      || missing+=("git has no author identity here")

    if [ ${#missing[@]} -gt 0 ]; then
      say "environment  NOT ready for a real run:"
      for problem in "${missing[@]}"; do say "               - $problem"; done
    else
      say "environment  ready"
    fi

    dry_run_report
    return 0
  fi

  if [ "${HERDR_ENV:-}" != "1" ]; then
    cat >&2 <<'EOF'
This loop drives Herdr panes and must run inside a Herdr-managed pane.

  Start Herdr:            herdr
  Then, in a Herdr pane:  APL_JOB=<slug> bash loop/run-loop.sh
EOF
    exit 2
  fi

  herdr workspace list >/dev/null 2>&1 || { echo "herdr server is not reachable" >&2; exit 2; }

  # Agent names must be unique among live agents. A previous run that stopped
  # for a human leaves its builder alive, and `agent start` would then fail with
  # agent_name_taken after this script had already built a workspace — reported
  # as "claude did not start", which is not what happened. Catch it here, before
  # any pane exists, and say what to do about it.
  local stale
  stale="$(herdr agent list 2>/dev/null | python3 -c "
import json, sys
try:
    agents = json.load(sys.stdin)['result']['agents']
except Exception:
    agents = []
for a in agents:
    if a.get('name') == 'builder':
        print(f\"{a.get('pane_id','?')} {a.get('workspace_id','?')}\")
        break" 2>/dev/null)"
  if [ -n "$stale" ]; then
    set -- $stale
    cat >&2 <<EOF
An agent named 'builder' is already running in pane $1 (workspace $2).

Herdr requires agent names to be unique, so this run cannot start one. That
agent belongs to an earlier loop run. Close its workspace and try again:

  herdr workspace close $2

Check first that you have finished inspecting it:

  herdr pane read $1 --source recent-unwrapped --lines 200
EOF
    exit 2
  fi
  command -v claude >/dev/null || { echo "claude not on PATH" >&2; exit 2; }
  command -v codex  >/dev/null || { echo "codex not on PATH" >&2; exit 2; }

  if ! codex login status >/dev/null 2>&1; then
    echo "codex is not logged in — run: codex login --device-auth" >&2
    exit 2
  fi

  # A PASS ends in a commit. Finding out that git has no identity after an hour
  # of building is not the moment to find out.
  if ! git -C "$REPO" config --get user.email >/dev/null 2>&1 \
     || ! git -C "$REPO" config --get user.name >/dev/null 2>&1; then
    cat >&2 <<'EOF'
git has no author identity here, so the loop could not make its final commit.

  git config user.email "you@example.com"     # this repository only
  git config user.name  "Your Name"
EOF
    exit 2
  fi

  mkdir -p "$RUN_DIR"
  START_COMMIT="$(git -C "$REPO" rev-parse HEAD)"
  CRITERIA_SHA="$(criteria_hash)"

  say "repository   $REPO"
  say "job          $JOB  (loop/jobs/$JOB)"
  say "start commit ${START_COMMIT:0:12}"
  say "criteria     ${CRITERIA_SHA:0:12}…  ($(python3 "$TOOLS" criteria-ids "$CRITERIA" | wc -l) criteria)"
  audit "stage=start" "job=$JOB" "start_commit=$START_COMMIT" \
        "criteria_sha=$CRITERIA_SHA" "max_cycles=$MAX_CYCLES"
}

# ------------------------------------------------------------------- panes

create_panes() {
  local out="$RUN_DIR/workspace.json"
  herdr workspace create --cwd "$REPO" --label "apl-loop" --no-focus > "$out" 2>&1 || {
    finish "HERDR_AGENT_ERROR" "could not create a workspace"; }

  WORKSPACE_ID="$(python3 -c "import json;print(json.load(open('$out'))['result']['workspace']['workspace_id'])" 2>/dev/null)"
  QA_PANE="$(python3 -c "import json;print(json.load(open('$out'))['result']['root_pane']['pane_id'])" 2>/dev/null)"
  [ -n "$WORKSPACE_ID" ] && [ -n "$QA_PANE" ] || finish "HERDR_AGENT_ERROR" "could not read workspace IDs"

  local split="$RUN_DIR/split.json"
  herdr pane split --pane "$QA_PANE" --direction right --cwd "$REPO" \
    --env GIT_CONFIG_COUNT=1 \
    --env GIT_CONFIG_KEY_0=safe.directory \
    --env GIT_CONFIG_VALUE_0="$REPO" \
    --no-focus > "$split" 2>&1 || finish "HERDR_AGENT_ERROR" "could not split a builder pane"

  BUILDER_PANE="$(python3 -c "import json;print(json.load(open('$split'))['result']['pane']['pane_id'])" 2>/dev/null)"
  [ -n "$BUILDER_PANE" ] || finish "HERDR_AGENT_ERROR" "could not read the builder pane ID"

  say "workspace $WORKSPACE_ID   builder $BUILDER_PANE   reviewer/QA $QA_PANE"
}

start_builder() {
  if ! herdr agent start builder --kind claude --pane "$BUILDER_PANE" \
       --timeout "$AGENT_START_TIMEOUT_MS" -- --dangerously-skip-permissions \
       > "$RUN_DIR/agent-start.json" 2>&1; then
    # Report what actually went wrong. "claude did not start" is wrong when
    # claude was never launched.
    local code
    code="$(python3 -c "
import json
try:
    print(json.load(open('$RUN_DIR/agent-start.json'))['error']['code'])
except Exception:
    print('')" 2>/dev/null)"
    if [ "$code" = "agent_name_taken" ]; then
      finish "HERDR_AGENT_ERROR" \
        "an agent named 'builder' is already live from an earlier run, so claude was never launched in $BUILDER_PANE. Close the old workspace and re-run. See loop/.run/agent-start.json"
    fi
    finish "HERDR_AGENT_ERROR" \
      "claude did not start in $BUILDER_PANE${code:+ ($code)}. See loop/.run/agent-start.json"
  fi

  # `--dangerously-skip-permissions` opens a one-time consent modal. Herdr
  # reports that state as idle with interactive_ready true, so agent start
  # returning success does not mean the agent can take a prompt. Sending a
  # prompt into the modal answers it with the default, which is "No, exit".
  local attempt
  for attempt in $(seq 1 "$CONSENT_TRIES"); do
    if herdr pane read "$BUILDER_PANE" --source recent-unwrapped --lines 40 2>/dev/null \
         | grep -q "Yes, I accept"; then
      say "answering the bypass-permissions consent dialog"
      herdr pane send-keys "$BUILDER_PANE" down  >/dev/null 2>&1
      sleep 1
      herdr pane send-keys "$BUILDER_PANE" enter >/dev/null 2>&1
      sleep 5
      break
    fi
    sleep 1
  done

  herdr agent get builder >/dev/null 2>&1 \
    || finish "BUILDER_BLOCKED" "the builder agent vanished during startup"
  audit "stage=builder-start" "result=ready" "pane=$BUILDER_PANE"
}

# Returns 0 settled, 2 blocked, 3 unknown/other, 1 herdr error.
prompt_builder() {
  local text="$1" out="$RUN_DIR/builder-prompt-$CYCLE.json"
  herdr agent prompt builder "$text" --wait --timeout "$BUILDER_TIMEOUT_MS" > "$out" 2>&1 || return 1
  local status
  status="$(python3 -c "
import json
try:
    d = json.load(open('$out'))
    print(d.get('result', {}).get('agent', {}).get('agent_status', 'unknown'))
except Exception:
    print('unknown')" 2>/dev/null)"
  case "$status" in
    idle|done) return 0 ;;
    blocked)   return 2 ;;
    *)         return 3 ;;
  esac
}

# ---------------------------------------------------------------- QA gate

run_qa() {
  local tag="$1"
  local script="$RUN_DIR/qa-$tag.sh"
  local log="$RUN_DIR/qa-$tag.log"
  local exitfile="$RUN_DIR/qa-$tag.exit"
  rm -f "$exitfile"

  # The exit code goes to a file and the sentinel only synchronises. Scraping a
  # number out of terminal output is not reliable enough to gate a build on.
  cat > "$script" <<EOF
cd "$REPO" || exit 99
python3 scripts/check-all.py > "$log" 2>&1
echo \$? > "$exitfile"
echo APL_QA_DONE_$tag
EOF

  herdr pane run "$QA_PANE" "bash $script" >/dev/null 2>&1 \
    || finish "HERDR_AGENT_ERROR" "could not run QA in $QA_PANE"
  herdr pane wait-output "$QA_PANE" --match "APL_QA_DONE_$tag" --timeout "$QA_TIMEOUT_MS" >/dev/null 2>&1 \
    || finish "QA_FAILURE_UNRESOLVED" "the QA gate timed out after ${QA_TIMEOUT_MS}ms"

  QA_EXIT="$(cat "$exitfile" 2>/dev/null || echo 99)"
  QA_LOG="$log"
}

qa_gate() {
  local attempt=0
  while : ; do
    run_qa "${CYCLE}-${attempt}"
    audit "stage=qa" "cycle=$CYCLE" "attempt=$attempt" "qa_exit=$QA_EXIT"
    say "deterministic QA exit $QA_EXIT (cycle $CYCLE, attempt $attempt)"
    [ "$QA_EXIT" = "0" ] && return 0
    attempt=$((attempt + 1))
    if [ "$attempt" -gt "$QA_REPAIR_ATTEMPTS" ]; then
      finish "QA_FAILURE_UNRESOLVED" \
        "python3 scripts/check-all.py still fails after $QA_REPAIR_ATTEMPTS repair attempts. See $QA_LOG"
    fi
    say "asking the builder to repair the deterministic failures"
    prompt_builder "The deterministic checks are failing. Read $(basename "$QA_LOG") in loop/.run/ — the full path is $QA_LOG — fix every failure it reports, then run: python3 scripts/check-all.py --fix and python3 scripts/check-all.py. Do not modify CRITERIA.md. Do not commit or push."
    local rc=$?
    [ $rc -eq 2 ] && finish "BUILDER_BLOCKED" "the builder is waiting for human input during QA repair"
    [ $rc -eq 1 ] && finish "HERDR_AGENT_ERROR" "herdr could not prompt the builder"
    [ $rc -eq 3 ] && finish "BUILDER_BLOCKED" "the builder settled in an unrecognised state"
    check_criteria_unchanged "a QA repair"
  done
}

# ----------------------------------------------------------------- review

build_scope() {
  # What changed since the run started, plus anything not yet tracked. This is
  # what stops a regression in a shared component hiding outside the activity
  # folder it was made for.
  { git -C "$REPO" diff --name-only "$START_COMMIT" 2>/dev/null
    git -C "$REPO" ls-files --others --exclude-standard 2>/dev/null; } \
    | grep -v '^loop/' | sort -u > "$RUN_DIR/changed.txt"

  { # the directories under review, plus the job's own declared scope, plus
    # any explicit override. The declared scope matters on a refinement run,
    # where the builder may legitimately change very little.
    awk -F/ '/^domains\/.*\/activities\//{print $1"/"$2"/"$3"/"$4}' "$RUN_DIR/changed.txt"
    grep -E '^(components|data|scripts|templates)/' "$RUN_DIR/changed.txt"
    [ -f "$JOB_DIR/scope.txt" ] && grep -v '^[[:space:]]*#' "$JOB_DIR/scope.txt"
    printf '%s\n' ${APL_SCOPE:-}
  } | sed '/^$/d' | sort -u > "$RUN_DIR/scope.txt"
}

run_review() {
  build_scope

  local prompt="$RUN_DIR/reviewer-prompt-$CYCLE.txt"
  python3 - "$PROMPTS/reviewer.md" "$prompt" <<PY
import pathlib, sys
template, out = sys.argv[1], sys.argv[2]
text = pathlib.Path(template).read_text(encoding="utf-8")
scope = pathlib.Path("$RUN_DIR/scope.txt").read_text(encoding="utf-8").strip() or "(no scope recorded)"
changed = pathlib.Path("$RUN_DIR/changed.txt").read_text(encoding="utf-8").strip() or "(no changes recorded)"
for key, value in {
    "{{REPO}}": "$REPO",
    "{{CRITERIA_SHA}}": "$CRITERIA_SHA",
    "{{JOB}}": "$JOB",
    "{{QA_LOG}}": "$QA_LOG",
    "{{QA_EXIT}}": "$QA_EXIT",
    "{{SCOPE}}": scope,
    "{{CHANGED}}": changed,
}.items():
    text = text.replace(key, value)
pathlib.Path(out).write_text(text, encoding="utf-8")
PY

  local raw="$RUN_DIR/review-raw-$CYCLE.json"
  local log="$RUN_DIR/review-$CYCLE.log"
  local exitfile="$RUN_DIR/review-$CYCLE.exit"
  local script="$RUN_DIR/review-$CYCLE.sh"
  rm -f "$raw" "$exitfile"

  # A fresh process every cycle. The reviewer accumulates no memory of previous
  # rounds, cannot be argued down over time, and runs read-only so it cannot
  # touch the implementation it is judging. stdin is closed because codex exec
  # appends piped stdin to the prompt and will otherwise wait on it forever.
  cat > "$script" <<EOF
cd "$REPO" || exit 99
codex exec -s read-only -C "$REPO" --color never \\
  --output-schema "$SCHEMA" \\
  -o "$raw" \\
  "\$(cat "$prompt")" < /dev/null > "$log" 2>&1
echo \$? > "$exitfile"
echo APL_REVIEW_DONE_$CYCLE
EOF

  local before after
  before="$(repo_state)"

  herdr pane run "$QA_PANE" "bash $script" >/dev/null 2>&1 \
    || finish "HERDR_AGENT_ERROR" "could not start the reviewer in $QA_PANE"
  herdr pane wait-output "$QA_PANE" --match "APL_REVIEW_DONE_$CYCLE" --timeout "$REVIEW_TIMEOUT_MS" >/dev/null 2>&1 \
    || finish "REVIEWER_BLOCKED" "the reviewer timed out after ${REVIEW_TIMEOUT_MS}ms. See $log"

  local rc
  rc="$(cat "$exitfile" 2>/dev/null || echo 99)"
  [ "$rc" = "0" ] || finish "REVIEWER_BLOCKED" "codex exec exited $rc. See $log"

  after="$(repo_state)"
  if [ "$before" != "$after" ]; then
    audit "stage=review" "cycle=$CYCLE" "result=MUTATED"
    finish "REVIEWER_MUTATED_IMPLEMENTATION" \
      "the reviewer changed files outside REVIEW.md, REVIEW.json and loop/.run/. Nothing was restored; inspect with: git -C \"$REPO\" status"
  fi

  check_criteria_unchanged "the review"

  cp "$raw" "$REVIEW_JSON" 2>/dev/null \
    || finish "REVIEWER_BLOCKED" "the reviewer produced no output file. See $log"

  if ! python3 "$TOOLS" validate --review "$REVIEW_JSON" --criteria "$CRITERIA" \
         --expect-hash "$CRITERIA_SHA" 2>"$RUN_DIR/validate-$CYCLE.txt"; then
    cat "$RUN_DIR/validate-$CYCLE.txt"
    finish "REVIEWER_BLOCKED" "the review did not satisfy the machine contract. See loop/.run/validate-$CYCLE.txt"
  fi

  python3 "$TOOLS" render --review "$REVIEW_JSON" --out "$REVIEW_MD"
  FINGERPRINT="$(python3 "$TOOLS" fingerprint --review "$REVIEW_JSON")"
}

# ------------------------------------------------------------------- main

preflight

if [ "$DRY_RUN" = "1" ]; then
  say "preflight only (APL_DRY_RUN=1). Nothing was started."
  exit 0
fi

create_panes
start_builder

say "builder: initial implementation"
INITIAL="$(cat "$PROMPTS/builder-initial.md")"
INITIAL="${INITIAL//\{\{REPO\}\}/$REPO}"
INITIAL="${INITIAL//\{\{JOB\}\}/$JOB}"
prompt_builder "$INITIAL"
case $? in
  2) finish "BUILDER_BLOCKED" "the builder is waiting for human input" ;;
  1) finish "HERDR_AGENT_ERROR" "herdr could not prompt the builder" ;;
  3) finish "BUILDER_BLOCKED" "the builder settled in an unrecognised state" ;;
esac
audit "stage=builder" "cycle=0" "result=completed"
check_criteria_unchanged "the initial build"

while : ; do
  CYCLE=$((CYCLE + 1))
  say "===== cycle $CYCLE of $MAX_CYCLES ====="

  qa_gate
  check_criteria_unchanged "the QA gate"

  say "independent review (fresh codex process, read-only)"
  START_TIME="$(now)"
  run_review
  DURATION=$(( $(now) - START_TIME ))

  STATUS="$(python3 -c "import json;print(json.load(open('$REVIEW_JSON'))['status'])")"
  COUNT="$(python3 -c "import json;print(len(json.load(open('$REVIEW_JSON'))['failures']))")"
  audit "stage=review" "cycle=$CYCLE" "result=$STATUS" "failures=$COUNT" \
        "fingerprint=$FINGERPRINT" "criteria_sha=$CRITERIA_SHA" "duration_s=$DURATION"
  say "review: $STATUS ($COUNT failure(s)) fingerprint ${FINGERPRINT:0:12}…"

  if [ "$STATUS" = "PASS" ]; then
    say "final deterministic QA before committing"
    run_qa "final"
    audit "stage=qa-final" "qa_exit=$QA_EXIT"
    [ "$QA_EXIT" = "0" ] || finish "QA_FAILURE_UNRESOLVED" "final QA failed with exit $QA_EXIT. See $QA_LOG"

    check_criteria_unchanged "the final QA"
    python3 "$TOOLS" validate --review "$REVIEW_JSON" --criteria "$CRITERIA" \
      --expect-hash "$CRITERIA_SHA" || finish "REVIEWER_BLOCKED" "the final review no longer validates"

    git -C "$REPO" add -A ':!loop/.run'
    if git -C "$REPO" diff --cached --quiet; then
      say "nothing to commit"
    else
      # Name what was built, not whatever sorts first — the previous form
      # produced the subject "Build reviewed and passed: REVIEW.json".
      SUBJECT="$(git -C "$REPO" diff --cached --name-only \
        | awk -F/ '/^domains\/[^/]+\/activities\/[^/]+/{print $2"/"$4; exit}')"
      [ -n "$SUBJECT" ] || SUBJECT="$(git -C "$REPO" diff --cached --name-only \
        | grep -v '^REVIEW\.' | head -1 | cut -d/ -f1-2)"
      [ -n "$SUBJECT" ] || SUBJECT="the working tree"
      git -C "$REPO" commit -q -m "$(cat <<EOF
Build reviewed and passed: $SUBJECT

Independent review PASS against CRITERIA.md ($CRITERIA_SHA).
Deterministic checks: python3 scripts/check-all.py exit 0.
Review cycles: $CYCLE.

Co-Authored-By: Claude Opus 5 (1M context) <noreply@anthropic.com>
EOF
)"
      say "committed $(git -C "$REPO" rev-parse --short HEAD) — not pushed"
    fi
    finish "PASS"
  fi

  # No-progress detection compares the substantive failure set, never the
  # reviewer's wording, which can change while the finding does not.
  if [ "$FINGERPRINT" = "$PREVIOUS_FINGERPRINT" ]; then
    SAME_COUNT=$((SAME_COUNT + 1))
  else
    SAME_COUNT=0
  fi
  PREVIOUS_FINGERPRINT="$FINGERPRINT"
  if [ "$SAME_COUNT" -ge "$NO_PROGRESS_LIMIT" ]; then
    finish "NO_PROGRESS" \
      "the same failure set survived $NO_PROGRESS_LIMIT consecutive repair attempts. Read REVIEW.md and decide."
  fi

  if [ "$CYCLE" -ge "$MAX_CYCLES" ]; then
    finish "MAX_LOOPS_REACHED" "$MAX_CYCLES cycles without a PASS. Read REVIEW.md."
  fi

  say "builder: repair cycle $CYCLE"
  REPAIR="$(cat "$PROMPTS/builder-repair.md")"
  REPAIR="${REPAIR//\{\{CYCLE\}\}/$CYCLE}"
  REPAIR="${REPAIR//\{\{MAX_CYCLES\}\}/$MAX_CYCLES}"
  REPAIR="${REPAIR//\{\{JOB\}\}/$JOB}"
  prompt_builder "$REPAIR"
  case $? in
    2) finish "BUILDER_BLOCKED" "the builder is waiting for human input" ;;
    1) finish "HERDR_AGENT_ERROR" "herdr could not prompt the builder" ;;
    3) finish "BUILDER_BLOCKED" "the builder settled in an unrecognised state" ;;
  esac
  audit "stage=builder" "cycle=$CYCLE" "result=repaired"
  check_criteria_unchanged "a repair cycle"
done
