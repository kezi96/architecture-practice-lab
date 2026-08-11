/* =========================================================================
   It got slow, not broken — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE ONE COMPUTED THING, WALKED DOWN THE CALL TREE. No time on the page is
   authored against a state. A segment declares its own work for the request
   being drawn and the calls it makes, in order, and everything else falls out
   of one walk:

       elapsed(segment) = own work
                        + for each call, in order:
                              elapsed(call)      if it answers inside its
                                                 caller's timeout
                              the timeout, and STOP, if it does not

   The end-to-end response time is elapsed(the root). A segment's contribution
   is its own work; a segment whose caller gave up contributes the timeout the
   caller waited; a segment the caller never reached contributes nothing. The
   contributions add up to the total, which is the property that makes a
   waterfall readable rather than decorative.

   A LARGER DELAY IS NOT A WORSE OUTCOME. 4,500 ms added to the payment
   provider ends the request at 3,190 ms with an error. The same 4,500 ms
   added to the order database ends it at 5,055 ms with a confirmation. That
   reversal is state four, and it is read off this walk rather than asserted.

   THE DRAWING SURVIVES 320 PIXELS. Two SVGs are drawn from the same geometry
   with different layout constants — names in a left gutter for wide screens,
   names above their own bar for narrow ones — and CSS shows exactly one.
   Nothing is hidden at a narrow width and nothing is scaled into
   illegibility.

   NO ANIMATION AND NO TIMER. The bars are already durations. There is no
   setTimeout and no setInterval in this file.
   ========================================================================= */

(function () {
  "use strict";

  /* -----------------------------------------------------------------------
     Pure geometry. Numbers only — no DOM — so the focused tests can check
     the drawing rather than a copy of it.

     `wide`   names in a left gutter, one lane per segment
     `narrow` each name above its own bar, so 320 pixels still reads
     -------------------------------------------------------------------- */

  var LAYOUTS = {
    wide: {
      width: 760, gutter: 200, right: 18, top: 30, lane: 44,
      bar: 22, barTop: 8, above: false, labelAll: true, indent: 12
    },
    narrow: {
      width: 360, gutter: 8, right: 10, top: 26, lane: 52,
      bar: 16, barTop: 22, above: true, labelAll: false, indent: 10
    }
  };

  /* Round the axis up to something a person would draw. The steps are close
     together on purpose: a request of 555 ms drawn against a 1,000 ms axis
     leaves the right-hand half of the board empty, and an empty half reads
     as a bar that stopped rather than an axis that is generous. */
  var SCALE_STEPS = [400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000,
    3500, 4000, 5000, 6000, 8000, 10000];

  function trackWidth(layout) {
    return layout.width - layout.gutter - layout.right;
  }

  function xFor(milliseconds, scale, layout) {
    return layout.gutter + (milliseconds / scale) * trackWidth(layout);
  }

  function laneY(index, layout) { return layout.top + index * layout.lane; }

  function barY(index, layout) { return laneY(index, layout) + layout.barTop; }

  function boardHeight(rows, layout) {
    return layout.top + rows * layout.lane + 6;
  }

  function scaleFor(total) {
    for (var at = 0; at < SCALE_STEPS.length; at += 1) {
      if (total <= SCALE_STEPS[at]) { return SCALE_STEPS[at]; }
    }
    return Math.ceil(total / 2000) * 2000;
  }

  /* How many divisions the axis is cut into. Chosen so the number under each
     tick is round: an axis reading 875, 1,750, 2,625 is arithmetically
     correct and nobody can hold it in their head. */
  function divisionsFor(scale) {
    var at;
    for (at = 0; at < 4; at += 1) {
      var many = [5, 4, 3, 2][at];
      if ((scale / many) % 100 === 0) { return many; }
    }
    for (at = 0; at < 3; at += 1) {
      var few = [4, 5, 2][at];
      if ((scale / few) % 50 === 0) { return few; }
    }
    return 4;
  }

  var SVG_NS = "http://www.w3.org/2000/svg";

  ActivityShell.attachAll('[data-activity="it-got-slow-not-broken"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');
      var switcher = shell.$('[data-hook="switcher"]');
      var switcherTitle = shell.$('[data-hook="switcher-title"]');
      var switcherOptions = shell.$('[data-hook="switcher-options"]');
      var switcherNote = shell.$('[data-hook="switcher-note"]');
      var wideSvg = shell.$('[data-hook="waterfall-wide"]');
      var narrowSvg = shell.$('[data-hook="waterfall-narrow"]');
      var outcomeTitle = shell.$('[data-hook="outcome-title"]');
      var totalValue = shell.$('[data-hook="total"]');
      var spokenValue = shell.$('[data-hook="spoken"]');
      var outcomeWhat = shell.$('[data-hook="outcome-what"]');
      var largest = shell.$('[data-hook="largest"]');
      var stepsTitle = shell.$('[data-hook="steps-title"]');
      var stepsList = shell.$('[data-hook="steps"]');

      var bench = shell.$('[data-hook="bench"]');
      var benchLabel = shell.$('[data-hook="bench-label"]');
      var benchTitle = shell.$('[data-hook="bench-title"]');
      var benchList = shell.$('[data-hook="bench-list"]');

      var found = shell.$('[data-hook="found"]');
      var foundTitle = shell.$('[data-hook="found-title"]');
      var foundLead = shell.$('[data-hook="found-lead"]');
      var foundList = shell.$('[data-hook="found-list"]');

      var keyTerms = shell.$('[data-hook="key-terms"]');
      var keyTermsTitle = shell.$('[data-hook="key-terms-title"]');
      var keyTermsList = shell.$('[data-hook="key-terms-list"]');

      var recap = shell.$('[data-hook="recap"]');
      var recapAskTitle = shell.$('[data-hook="recap-ask-title"]');
      var recapAsk = shell.$('[data-hook="recap-ask"]');
      var recapLimitsTitle = shell.$('[data-hook="recap-limits-title"]');
      var recapLimits = shell.$('[data-hook="recap-limits"]');

      var retrieval = shell.$('[data-hook="retrieval"]');
      var retrievalLabel = shell.$('[data-hook="retrieval-label"]');
      var retrievalTitle = shell.$('[data-hook="retrieval-title"]');
      var retrievalLead = shell.$('[data-hook="retrieval-lead"]');
      var retrievalProgress = shell.$('[data-hook="retrieval-progress"]');
      var retrievalList = shell.$('[data-hook="retrieval-list"]');

      var ownWork = shell.$('[data-hook="own-work"]');
      var ownLabel = shell.$('[data-hook="own-label"]');
      var ownTitle = shell.$('[data-hook="own-title"]');
      var ownLead = shell.$('[data-hook="own-lead"]');
      var ownFields = shell.$('[data-hook="own-fields"]');
      var ownSummary = shell.$('[data-hook="own-summary"]');
      var ownPreview = shell.$('[data-hook="own-preview"]');
      var ownPreviewTitle = shell.$('[data-hook="own-preview-title"]');
      var ownPreviewList = shell.$('[data-hook="own-preview-list"]');
      var ownGo = shell.$('[data-hook="own-go"]');
      var ownConfirm = shell.$('[data-hook="own-confirm"]');
      var ownNote = shell.$('[data-hook="own-note"]');

      var signal = shell.$('[data-hook="signal"]');
      var signalText = shell.$('[data-hook="signal-text"]');
      var panelTitle = shell.$('[data-hook="panel-title"]');
      var panelBody = shell.$('[data-hook="panel-body"]');
      var hint = shell.$('[data-hook="hint"]');
      var readout = shell.$('[data-hook="readout"]');
      var readoutTitle = shell.$('[data-hook="readout-title"]');
      var readoutEmpty = shell.$('[data-hook="readout-empty"]');
      var readoutBody = shell.$('[data-hook="readout-body"]');
      var tasks = shell.$('[data-hook="tasks"]');
      var tasksTitle = shell.$('[data-hook="tasks-title"]');
      var tasksList = shell.$('[data-hook="tasks-list"]');
      var feedback = shell.$('[data-hook="feedback"]');
      var principle = shell.$('[data-hook="principle"]');
      var closing = shell.$('[data-hook="closing"]');
      var nextLead = shell.$('[data-hook="next-lead"]');
      var advance = shell.$('[data-hook="advance"]');
      var progress = shell.$('[data-hook="progress"]');

      var artefactLead = shell.$('[data-hook="artefact-lead"]');
      var artefactBlock = shell.$("[data-artefact-export]");

      var tips = TermTips.forActivity({
        glossary: COPY.glossary, namespace: shell.namespace
      });

      /* --- the request, indexed --------------------------------------------- */

      var SEGMENT = {};
      var READING = {};
      COPY.request.segments.forEach(function (s) { SEGMENT[s.id] = s; });
      COPY.request.readings.forEach(function (r) { READING[r.id] = r; });

      var PARENT = {};
      COPY.request.segments.forEach(function (s) {
        (s.calls || []).forEach(function (id) { PARENT[id] = s.id; });
      });

      var ROOT = COPY.request.segments.filter(function (s) {
        return !PARENT[s.id];
      })[0].id;

      /** Depth-first, in call order: the order a waterfall draws its rows. */
      var ORDER = [];
      var DEPTH = {};
      (function walk(id, depth) {
        ORDER.push(id);
        DEPTH[id] = depth;
        (SEGMENT[id].calls || []).forEach(function (child) {
          walk(child, depth + 1);
        });
      })(ROOT, 0);

      /* --- state ------------------------------------------------------------ */

      var index = 0;
      var readingId = COPY.request.readings[0].id;
      var added = {};          // segment id -> milliseconds added
      var selection = null;    // {id, source}
      var visited = {};        // reading id -> true, this state
      var readSelections = {}; // "reading>segment" -> true, this state
      var diagnosed = {};      // reading id -> segment id
      var shown = false;
      var done = {};
      var answered = {};
      var written = {};
      var counted = 0;
      var complete = false;
      var keepFeedback = false;
      var run = null;          // the walk, recomputed on every change

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }

      /* --- THE ONE COMPUTED THING -------------------------------------------
         One walk down the call tree. Everything the page says about this
         request comes through here. */

      function evaluate() {
        var reading = READING[readingId];
        var rows = {};
        var failure = null;

        ORDER.forEach(function (id) {
          rows[id] = {
            reached: false, cut: false, own: 0, elapsed: 0, start: 0,
            contribution: 0
          };
        });

        /* A call that was abandoned cost its caller exactly the timeout, and
           whatever it went on to call reached nobody. */
        function prune(id) {
          (SEGMENT[id].calls || []).forEach(function (child) {
            rows[child].reached = false;
            rows[child].contribution = 0;
            prune(child);
          });
        }

        function walk(id, start) {
          var segment = SEGMENT[id];
          var own = reading.self[id] + (added[id] || 0);
          var row = rows[id];
          row.reached = true;
          row.start = start;
          row.own = own;
          row.contribution = own;
          var elapsed = own;
          var calls = segment.calls || [];
          for (var at = 0; at < calls.length; at += 1) {
            var childId = calls[at];
            var child = SEGMENT[childId];
            var took = walk(childId, start + elapsed);
            if (took > child.timeout) {
              prune(childId);
              rows[childId].cut = true;
              rows[childId].elapsed = child.timeout;
              rows[childId].contribution = child.timeout;
              elapsed += child.timeout;
              if (!failure) { failure = { caller: id, callee: childId }; }
              break;
            }
            elapsed += took;
          }
          row.elapsed = elapsed;
          return elapsed;
        }

        var total = walk(ROOT, 0);
        return { rows: rows, total: total, failure: failure };
      }

      function recompute() { run = evaluate(); }

      /** The step holding most of the response time. */
      function largestId() {
        var best = null;
        ORDER.forEach(function (id) {
          if (!best || run.rows[id].contribution > run.rows[best].contribution) {
            best = id;
          }
        });
        return best;
      }

      function shareOf(id) {
        return COPY.board.percent(run.rows[id].contribution, run.total);
      }

      function callersOf(id) {
        return PARENT[id] ? SEGMENT[PARENT[id]].name : null;
      }

      /* --- small DOM helpers ------------------------------------------------- */

      function clear(target) {
        while (target.firstChild) { target.removeChild(target.firstChild); }
      }

      function defined() { return state().keyTerms || []; }

      function taught(target, lines) {
        clear(target);
        lines.forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
      }

      /* `append` keeps what is already in the block. Naming a first suspect
         writes the reason that choice does or does not follow, and the task
         that completes on the same press writes underneath it rather than
         over the top of it. */
      function block(target, content, tone, append) {
        if (!append) {
          clear(target);
          if (tone) { target.setAttribute("data-tone", tone); }
          else { target.removeAttribute("data-tone"); }
        }
        if (content.cue) {
          var v = document.createElement("p");
          v.className = "feedback__verdict";
          v.textContent = content.cue;
          target.appendChild(v);
        }
        content.body.forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
        target.hidden = false;
      }

      function span(parent, className, text) {
        var el = document.createElement("span");
        el.className = className;
        el.textContent = text;
        parent.appendChild(el);
        return el;
      }

      function fact(target, label, value) {
        var row = document.createElement("div");
        row.className = "readout__fact";
        span(row, "readout__label", label);
        span(row, "readout__value", value);
        target.appendChild(row);
      }

      function factList(target, label, values) {
        var row = document.createElement("div");
        row.className = "readout__fact";
        span(row, "readout__label", label);
        var list = document.createElement("ul");
        list.className = "readout__list";
        values.forEach(function (value) {
          var item = document.createElement("li");
          item.textContent = value;
          list.appendChild(item);
        });
        row.appendChild(list);
        target.appendChild(row);
      }

      function svgNode(name, attributes) {
        var node = document.createElementNS(SVG_NS, name);
        Object.keys(attributes).forEach(function (key) {
          node.setAttribute(key, attributes[key]);
        });
        return node;
      }

      /* --- the waterfall ----------------------------------------------------- */

      /* The axis covers the request. Where timeouts are being shown it also
         stretches to reach any marker that is within half as long again as
         the request, so the call the learner is pushing has its line on the
         drawing. A timeout further out than that would squash every bar into
         the left-hand quarter to draw one line nobody is looking at; those
         rows carry the number in words instead. */
      function axisScale() {
        var want = run.total;
        if (state().showTimeouts) {
          ORDER.forEach(function (id) {
            var row = run.rows[id];
            if (!row.reached || !SEGMENT[id].timeout) { return; }
            var end = row.start + SEGMENT[id].timeout;
            if (end <= run.total * 1.5 && end > want) { want = end; }
          });
        }
        return scaleFor(want);
      }

      function drawWaterfall(target, layout) {
        var scale = axisScale();
        var height = boardHeight(ORDER.length, layout);
        clear(target);
        target.setAttribute("viewBox", "0 0 " + layout.width + " " + height);

        var divisions = divisionsFor(scale);
        for (var tick = 0; tick <= divisions; tick += 1) {
          var at = (scale / divisions) * tick;
          var x = xFor(at, scale, layout);
          target.appendChild(svgNode("line", {
            "class": "waterfall__tick", x1: String(x), y1: String(layout.top - 8),
            x2: String(x), y2: String(height - 4)
          }));
          /* Narrow labels only the two ends: five numbers along 340 pixels
             overlap each other. The grid lines are all drawn either way. */
          if (!layout.labelAll && tick !== 0 && tick !== divisions) {
            continue;
          }
          /* The first and last labels are anchored inwards, because a
             centred one at either end of the narrow layout falls off the
             viewBox and is drawn as half a number. */
          var label = svgNode("text", {
            "class": "waterfall__axis", x: String(x),
            y: String(layout.top - 14),
            "text-anchor": tick === 0
              ? "start" : (tick === divisions ? "end" : "middle")
          });
          label.textContent = COPY.board.ms(at);
          target.appendChild(label);
        }

        ORDER.forEach(function (id, position) {
          var row = run.rows[id];
          var segment = SEGMENT[id];
          var top = barY(position, layout);
          var group = svgNode("g", {
            "data-lane": id,
            "data-state": row.reached ? (row.cut ? "cut" : "answered") : "absent"
          });
          if (selection && selection.id === id) {
            group.setAttribute("data-mark", selection.source);
          }

          /* Wide: the name sits in the left gutter, indented by how deep the
             call is. Narrow: there is no gutter, so it sits above its own
             bar. Either way it is drawn once, in full — a truncated label is
             a defect. */
          var name = svgNode("text", {
            "class": "waterfall__name",
            x: String(layout.above
              ? layout.gutter + DEPTH[id] * layout.indent
              : 8 + DEPTH[id] * layout.indent),
            y: String(layout.above
              ? laneY(position, layout) + 13
              : top + layout.bar - 6),
            "text-anchor": "start"
          });
          name.textContent = segment.name;
          group.appendChild(name);

          if (!row.reached) {
            group.appendChild(svgNode("line", {
              "class": "waterfall__absent",
              x1: String(xFor(0, scale, layout)),
              y1: String(top + layout.bar / 2),
              x2: String(xFor(scale, scale, layout)),
              y2: String(top + layout.bar / 2)
            }));
            target.appendChild(group);
            return;
          }

          var x1 = xFor(row.start, scale, layout);
          var x2 = xFor(row.start + row.elapsed, scale, layout);
          group.appendChild(svgNode("rect", {
            "class": "waterfall__span", x: String(x1), y: String(top),
            width: String(Math.max(1, x2 - x1)), height: String(layout.bar)
          }));

          var ownEnd = xFor(row.start + Math.min(row.own, row.elapsed), scale,
            layout);
          group.appendChild(svgNode("rect", {
            "class": "waterfall__own", x: String(x1), y: String(top),
            width: String(Math.max(1, ownEnd - x1)), height: String(layout.bar)
          }));

          if (state().showTimeouts && segment.timeout) {
            var mark = xFor(row.start + segment.timeout, scale, layout);
            if (mark <= xFor(scale, scale, layout) + 0.5) {
              group.appendChild(svgNode("line", {
                "class": "waterfall__timeout", x1: String(mark),
                y1: String(top - 3), x2: String(mark),
                y2: String(top + layout.bar + 3)
              }));
            }
          }

          if (!layout.above) {
            var time = svgNode("text", {
              "class": "waterfall__time", x: String(x2 + 6),
              y: String(top + layout.bar - 6), "text-anchor": "start"
            });
            time.textContent = COPY.board.ms(row.elapsed);
            group.appendChild(time);
          }

          target.appendChild(group);
        });
      }

      /* --- which request is drawn --------------------------------------------- */

      function drawSwitcher() {
        var offered = state().readings || [];
        if (!offered.length) {
          switcher.hidden = true;
          clear(switcherOptions);
          switcherNote.textContent = "";
          return;
        }
        switcherTitle.textContent = COPY.board.readingSwitchTitle;
        clear(switcherOptions);
        offered.forEach(function (id) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "switcher__option";
          button.setAttribute("data-reading", id);
          button.setAttribute("aria-pressed", id === readingId ? "true" : "false");
          button.textContent = READING[id].name;
          button.addEventListener("click", function () { pickReading(id); });
          switcherOptions.appendChild(button);
        });
        var reading = READING[readingId];
        switcherNote.textContent = reading.complaint
          ? COPY.board.complaintLabel + ": " + reading.complaint
          : reading.note;
        switcher.hidden = false;
      }

      function pickReading(id) {
        readingId = id;
        visited[id] = true;
        selection = null;
        recompute();
        redraw();
        drawReadout();
        shell.announce(COPY.board.readingAnnounce(READING[id].name,
          COPY.board.ms(run.total)), { immediate: true });
        checkTasks();
        restore('[data-reading="' + id + '"]');
      }

      /* --- what the customer got ---------------------------------------------- */

      function drawOutcome() {
        outcomeTitle.textContent = COPY.board.totalLabel;
        totalValue.textContent = COPY.board.ms(run.total);
        spokenValue.textContent =
          COPY.board.waited(COPY.board.spoken(run.total));
        if (run.failure) {
          outcomeWhat.textContent = COPY.board.failedBy(
            SEGMENT[run.failure.caller].name,
            SEGMENT[run.failure.callee].name,
            COPY.board.ms(SEGMENT[run.failure.callee].timeout));
        } else {
          outcomeWhat.textContent = COPY.board.answered;
        }
        outcomeWhat.setAttribute("data-outcome",
          run.failure ? "failed" : "answered");

        if (!state().showLargest) {
          largest.hidden = true;
          largest.textContent = "";
          return;
        }
        var top = largestId();
        largest.textContent = COPY.board.largestLabel + ": " +
          COPY.board.largestIs(SEGMENT[top].name,
            COPY.board.ms(run.rows[top].contribution), shareOf(top));
        largest.hidden = false;
      }

      /* --- where the time went ------------------------------------------------ */

      function stateWords(id) {
        var row = run.rows[id];
        if (!row.reached) { return COPY.board.stateNotCalled; }
        if (row.cut) {
          return COPY.board.stateCut(callersOf(id),
            COPY.board.ms(SEGMENT[id].timeout));
        }
        return COPY.board.stateAnswered;
      }

      function stepRow(id) {
        var segment = SEGMENT[id];
        var row = run.rows[id];
        var item = document.createElement("li");
        item.className = "step";
        item.setAttribute("data-step-row", id);
        item.setAttribute("data-depth", String(DEPTH[id]));
        item.setAttribute("data-state",
          row.reached ? (row.cut ? "cut" : "answered") : "absent");

        var self = document.createElement("button");
        self.type = "button";
        self.className = "step__self";
        span(self, "step__name", segment.name);
        if (segment.role === "external") {
          span(self, "step__role", COPY.board.externalWord);
        }
        span(self, "step__share", COPY.board.ownWork(
          COPY.board.ms(row.contribution), shareOf(id)));
        if (row.reached && (segment.calls || []).length) {
          span(self, "step__span",
            COPY.board.waitedFor(COPY.board.ms(row.elapsed)));
        }
        span(self, "step__state", stateWords(id));
        if (added[id]) {
          span(self, "step__added",
            COPY.board.addedLabel(COPY.board.ms(added[id])));
        }
        if (state().showTimeouts && segment.timeout) {
          span(self, "step__timeout",
            COPY.board.timeoutLabel(COPY.board.ms(segment.timeout)));
        }
        span(self, "step__badge", "").hidden = true;
        self.addEventListener("click", function () { select(id, "learner"); });
        item.appendChild(self);

        if (state().diagnose) {
          var pick = document.createElement("button");
          pick.type = "button";
          pick.className = "step__pick";
          pick.setAttribute("data-pick", id);
          pick.setAttribute("aria-pressed",
            diagnosed[readingId] === id ? "true" : "false");
          pick.textContent = COPY.board.diagnoseLabel;
          pick.addEventListener("click", function () { diagnose(id); });
          item.appendChild(pick);
        }
        return item;
      }

      function drawSteps() {
        stepsTitle.textContent = COPY.board.stepsTitle;
        clear(stepsList);
        ORDER.forEach(function (id) { stepsList.appendChild(stepRow(id)); });
      }

      /* --- the delay bench ----------------------------------------------------- */

      function drawBench() {
        var offered = state().offer || [];
        if (!offered.length) {
          bench.hidden = true;
          clear(benchList);
          return;
        }
        benchLabel.textContent = COPY.tasks.title;
        benchTitle.textContent = COPY.board.delayTitle;
        clear(benchList);
        offered.forEach(function (id) {
          var item = document.createElement("li");
          item.className = "slow";
          item.setAttribute("data-slow-row", id);
          var label = document.createElement("p");
          label.className = "slow__name";
          label.textContent = COPY.board.delayFor(SEGMENT[id].name);
          item.appendChild(label);
          var options = document.createElement("div");
          options.className = "slow__options";
          COPY.request.delays.forEach(function (ms) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "slow__option";
            button.setAttribute("data-delay", id + ">" + ms);
            button.setAttribute("aria-pressed",
              (added[id] || 0) === ms ? "true" : "false");
            button.textContent = ms === 0
              ? COPY.board.delayNone
              : COPY.board.delayPlus(COPY.board.ms(ms));
            button.addEventListener("click", function () { slow(id, ms); });
            options.appendChild(button);
          });
          item.appendChild(options);
          benchList.appendChild(item);
        });
        bench.hidden = false;
      }

      function slow(id, ms) {
        added[id] = ms;
        recompute();
        selection = { id: id, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.board.delayAnnounce(SEGMENT[id].name,
          COPY.board.ms(ms), COPY.board.ms(run.total)), { immediate: true });
        checkTasks();
        restore('[data-delay="' + id + ">" + ms + '"]');
      }

      /** Every list is rebuilt on a change, so put the focus back. */
      function restore(selector) {
        var target = shell.$(selector);
        if (target && target.focus) { target.focus(); }
      }

      /* --- selecting and diagnosing --------------------------------------------- */

      function select(id, source) {
        selection = { id: id, source: source };
        readSelections[readingId + ">" + id] = true;
        drawWaterfalls();
        drawMarks();
        drawReadout();
        shell.announce(COPY.announce.selected(SEGMENT[id].name,
          COPY.board.ownWork(COPY.board.ms(run.rows[id].contribution),
            shareOf(id))), { immediate: true });
        checkTasks();
      }

      function diagnose(id) {
        var reading = READING[readingId];
        diagnosed[readingId] = id;
        selection = { id: id, source: "learner" };
        redraw();
        drawReadout();
        var right = reading.suspect === id;
        block(feedback, {
          cue: right ? COPY.diagnose.rightCue : COPY.diagnose.wrongCue,
          body: [right ? reading.why : reading.misses[id]]
        }, right ? "good" : "warn");
        shell.announce(COPY.board.diagnosed(reading.name, SEGMENT[id].name),
          { immediate: true });
        keepFeedback = true;
        checkTasks();
        keepFeedback = false;
        drawFound();
        restore('[data-pick="' + id + '"]');
      }

      function foundLines() {
        var lines = [];
        COPY.request.readings.forEach(function (reading) {
          var picked = diagnosed[reading.id];
          if (!picked) { return; }
          lines.push(COPY.found.line(reading.complaint,
            SEGMENT[picked].name,
            reading.suspect === picked
              ? reading.why : reading.misses[picked]));
        });
        return lines;
      }

      function drawFound() {
        var lines = foundLines();
        if (!state().collect || !lines.length) {
          clear(foundList);
          found.hidden = true;
          return;
        }
        foundTitle.textContent = COPY.found.title;
        foundLead.textContent = COPY.found.lead;
        clear(foundList);
        lines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          foundList.appendChild(item);
        });
        found.hidden = false;
      }

      /* --- marks ---------------------------------------------------------------- */

      function drawMarks() {
        shell.$$("[data-step-row]").forEach(function (item) {
          var mine = selection &&
            selection.id === item.getAttribute("data-step-row");
          var badge = item.querySelector(".step__badge");
          if (mine) {
            item.setAttribute("data-mark", selection.source);
            badge.textContent = selection.source === "worked"
              ? COPY.badges.shown : COPY.badges.selected;
            badge.hidden = false;
          } else {
            item.removeAttribute("data-mark");
            badge.textContent = "";
            badge.hidden = true;
          }
        });
      }

      function drawWaterfalls() {
        drawWaterfall(wideSvg, LAYOUTS.wide);
        drawWaterfall(narrowSvg, LAYOUTS.narrow);
      }

      function redraw() {
        drawSwitcher();
        drawWaterfalls();
        drawOutcome();
        drawSteps();
        drawBench();
        drawMarks();
      }

      /* --- the readout ---------------------------------------------------------- */

      function drawReadout() {
        readoutTitle.textContent = COPY.readout.title;
        readoutEmpty.textContent = COPY.readout.empty;
        clear(readoutBody);
        if (!selection) {
          readoutEmpty.hidden = false;
          readoutBody.hidden = true;
          return;
        }
        readoutEmpty.hidden = true;
        readoutBody.hidden = false;

        var segment = SEGMENT[selection.id];
        var row = run.rows[selection.id];

        var name = document.createElement("p");
        name.className = "readout__what";
        name.textContent = segment.name;
        readoutBody.appendChild(name);
        if (selection.source === "worked") {
          var mark = document.createElement("p");
          mark.className = "readout__source";
          mark.textContent = COPY.badges.shown;
          readoutBody.appendChild(mark);
        }

        fact(readoutBody, COPY.readout.whatLabel, segment.what);
        fact(readoutBody, COPY.readout.workLabel, segment.work);
        fact(readoutBody, COPY.readout.runLabel, segment.role === "external"
          ? COPY.readout.runExternal : COPY.readout.runOwn);
        if ((segment.calls || []).length) {
          factList(readoutBody, COPY.readout.callsLabel,
            segment.calls.map(function (id) { return SEGMENT[id].name; }));
        } else {
          fact(readoutBody, COPY.readout.callsLabel, COPY.readout.callsNone);
        }
        fact(readoutBody, COPY.readout.calledByLabel,
          callersOf(selection.id) || COPY.readout.calledByNone);
        fact(readoutBody, COPY.readout.timeoutLabel, segment.timeout
          ? COPY.board.ms(segment.timeout) : COPY.readout.timeoutNone);
        fact(readoutBody, COPY.readout.ownLabel, COPY.board.ms(row.own));
        if (added[selection.id]) {
          fact(readoutBody, COPY.readout.addedLabel,
            COPY.board.ms(added[selection.id]));
        }
        fact(readoutBody, COPY.readout.shareLabel, COPY.board.ownWork(
          COPY.board.ms(row.contribution), shareOf(selection.id)));
        if (row.reached && (segment.calls || []).length) {
          fact(readoutBody, COPY.readout.spanLabel,
            COPY.board.ms(row.elapsed));
        }
        fact(readoutBody, COPY.readout.stateLabel, stateWords(selection.id));
      }

      /* --- the tasks ------------------------------------------------------------ */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown; }
      function offeredReadings() { return state().readings || []; }

      function taskSatisfied(task) {
        if (task.kind === "addedIs") {
          return (added[task.segment] || 0) === task.ms;
        }
        /* The payment provider is already the largest contributor in a
           typical request, so "make it the largest" would be true before the
           learner touched anything. What this asks for is a delay they added
           and a total it moved. */
        if (task.kind === "slowedTo") {
          return (added[task.segment] || 0) > 0 && run.total >= task.total;
        }
        if (task.kind === "failed") { return Boolean(run.failure); }
        if (task.kind === "slowNotFailed") {
          return (added[task.segment] || 0) >= task.ms && !run.failure;
        }
        if (task.kind === "readingsSeen") {
          return offeredReadings().every(function (id) { return visited[id]; });
        }
        if (task.kind === "selectedIn") {
          return Boolean(readSelections[task.reading + ">" + task.segment]);
        }
        if (task.kind === "diagnosedAll") {
          return offeredReadings().every(function (id) {
            return diagnosed[id];
          });
        }
        if (task.kind === "diagnosedRight") {
          return offeredReadings().every(function (id) {
            return diagnosed[id] === READING[id].suspect;
          });
        }
        return false;
      }

      function drawTasks() {
        var list = taskList();
        if (!list.length || !tasksReady()) {
          tasks.hidden = true;
          clear(tasksList);
          return;
        }
        tasksTitle.textContent =
          list.length > 1 ? COPY.tasks.titleMany : COPY.tasks.title;
        clear(tasksList);
        list.forEach(function (task) {
          var item = document.createElement("li");
          item.className = "task";
          item.setAttribute("data-task", task.id);
          item.setAttribute("data-done", done[task.id] ? "yes" : "no");
          span(item, "task__text", task.text);
          var word = span(item, "task__state",
            done[task.id] ? COPY.tasks.done : COPY.tasks.todo);
          if (!done[task.id] && task.kind === "diagnosedAll") {
            var named = offeredReadings().filter(function (id) {
              return diagnosed[id];
            }).length;
            if (named) {
              word.textContent = COPY.tasks.diagnosedOf(named,
                offeredReadings().length);
            }
          }
          if (!done[task.id] && task.kind === "diagnosedRight") {
            var right = offeredReadings().filter(function (id) {
              return diagnosed[id] === READING[id].suspect;
            }).length;
            if (right) {
              word.textContent = COPY.tasks.rightOf(right,
                offeredReadings().length);
            }
          }
          tasksList.appendChild(item);
        });
        tasks.hidden = false;
      }

      function checkTasks() {
        if (!tasksReady() || complete) { drawTasks(); return; }
        var list = taskList();
        for (var at = 0; at < list.length; at += 1) {
          var task = list[at];
          if (done[task.id]) { continue; }
          if (!taskSatisfied(task)) { break; }
          done[task.id] = true;
          if (task.done) {
            block(feedback, task.done, "good", keepFeedback);
            shell.announce(COPY.announce.taskDone(task.done.cue,
              TermTips.plain(task.done.body[0])), { immediate: true });
          }
        }
        drawTasks();
        settle();
      }

      function allDone() {
        var list = taskList();
        return list.length > 0 && list.every(function (t) { return done[t.id]; });
      }

      function settle() {
        if (complete || !allDone()) { return; }
        complete = true;
        if (state().principle) { block(principle, state().principle, null); }
        shell.announce(COPY.announce.stateDone);
        offerNext();
      }

      /* --- the retrieval check --------------------------------------------------- */

      function drawRetrieval() {
        if (!state().retrieval) {
          retrieval.hidden = true;
          clear(retrievalList);
          return;
        }
        retrievalLabel.textContent = COPY.tasks.title;
        retrievalTitle.textContent = COPY.retrieval.title;
        retrievalLead.textContent = COPY.retrieval.lead;
        clear(retrievalList);
        COPY.retrieval.items.forEach(function (item) {
          var row = document.createElement("li");
          row.className = "check";
          row.setAttribute("data-check", item.id);
          span(row, "check__text", item.text);
          var options = document.createElement("div");
          options.className = "check__options";
          item.options.forEach(function (option) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "check__option";
            button.setAttribute("data-option", option.id);
            span(button, "check__option-text", option.text);
            button.addEventListener("click", function () {
              answerCheck(item, option, button, row);
            });
            options.appendChild(button);
          });
          row.appendChild(options);
          var why = document.createElement("p");
          why.className = "check__why";
          why.setAttribute("data-why", item.id);
          why.hidden = true;
          row.appendChild(why);
          retrievalList.appendChild(row);
        });
        showRetrievalProgress();
        retrieval.hidden = false;
      }

      function showRetrievalProgress() {
        retrievalProgress.textContent = COPY.retrieval.progress(
          Object.keys(answered).length, COPY.retrieval.items.length);
      }

      function answerCheck(item, option, button, row) {
        var why = row.querySelector("[data-why]");
        why.textContent = option.why;
        why.hidden = false;
        why.setAttribute("data-tone", option.fits ? "good" : "warn");
        if (!button.getAttribute("data-state")) {
          button.setAttribute("data-state", option.fits ? "fits" : "rejected");
          span(button, "check__mark",
            option.fits ? COPY.retrieval.fits : COPY.retrieval.rejected);
        }
        if (option.fits) { answered[item.id] = true; }
        showRetrievalProgress();
        shell.announce(option.why, { immediate: true });
      }

      /* --- the pieces of a state -------------------------------------------------- */

      function renderObjectives() {
        objectivesTitle.textContent = COPY.objectives.title;
        objectivesLead.textContent = COPY.objectives.lead;
        clear(objectivesList);
        COPY.objectives.items.forEach(function (item) {
          var row = document.createElement("li");
          row.textContent = item;
          objectivesList.appendChild(row);
        });
        objectives.hidden = false;
      }

      function renderKeyTerms(current) {
        clear(keyTermsList);
        var wanted = current.keyTerms || [];
        if (!wanted.length) { keyTerms.hidden = true; return; }
        keyTermsTitle.textContent = COPY.keyTermsTitle;
        wanted.forEach(function (key) {
          var entry = COPY.glossary[key];
          var pair = document.createElement("dl");
          pair.className = "key-terms__pair";
          var dt = document.createElement("dt");
          var dd = document.createElement("dd");
          dt.textContent = entry.term;
          dd.textContent = entry.definition;
          pair.appendChild(dt);
          pair.appendChild(dd);
          keyTermsList.appendChild(pair);
        });
        keyTerms.hidden = false;
      }

      function renderRecap() {
        recapAskTitle.textContent = COPY.recap.askTitle;
        recapLimitsTitle.textContent = COPY.recap.limitsTitle;
        clear(recapAsk);
        clear(recapLimits);
        COPY.recap.askLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapAsk.appendChild(item);
        });
        COPY.recap.limitLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapLimits.appendChild(item);
        });
        recap.hidden = false;
      }

      /* --- the learner's own request ----------------------------------------------- */

      function ownLines() {
        var lines = [];
        COPY.ownWork.fields.forEach(function (field) {
          var value = (written[field.id] || "").replace(/\s+/g, " ").trim();
          if (!value) { return; }
          lines.push({ label: field.label, value: value });
        });
        return lines;
      }

      function buildOwnWork() {
        ownLabel.textContent = COPY.tasks.title;
        ownTitle.textContent = COPY.ownWork.title;
        ownLead.textContent = COPY.ownWork.lead;
        ownPreviewTitle.textContent = COPY.ownWork.previewTitle;
        ownNote.textContent = COPY.ownWork.note;
        ownGo.textContent = COPY.ownWork.action;
        clear(ownFields);
        COPY.ownWork.fields.forEach(function (field) {
          var wrapper = document.createElement("div");
          wrapper.className = "control";
          var label = document.createElement("label");
          label.className = "control__label";
          label.textContent = field.label;
          var input = document.createElement("input");
          input.type = "text";
          input.className = "control__text";
          input.setAttribute("data-own", field.id);
          input.id = shell.namespace + "-own-" + field.id;
          label.setAttribute("for", input.id);
          input.addEventListener("input", function () {
            written[field.id] = input.value;
            drawOwnWork();
          });
          var mark = document.createElement("span");
          mark.className = "control__state";
          mark.setAttribute("data-own-state", field.id);
          wrapper.appendChild(label);
          wrapper.appendChild(input);
          wrapper.appendChild(mark);
          ownFields.appendChild(wrapper);
        });
      }

      function drawOwnWork(quiet) {
        var lines = ownLines();
        var total = COPY.ownWork.fields.length;
        shell.$$("[data-own-state]", ownFields).forEach(function (mark) {
          var filled = Boolean(
            (written[mark.getAttribute("data-own-state")] || "").trim());
          mark.textContent = filled
            ? COPY.ownWork.fieldSaved : COPY.ownWork.fieldEmpty;
          mark.setAttribute("data-filled", filled ? "yes" : "no");
        });
        ownSummary.textContent = COPY.ownWork.lineCount(lines.length, total);
        clear(ownPreviewList);
        lines.forEach(function (line) {
          var item = document.createElement("li");
          span(item, "own-work__preview-label", line.label);
          span(item, "own-work__preview-value", line.value);
          ownPreviewList.appendChild(item);
        });
        ownPreview.hidden = lines.length === 0;
        if (!quiet && lines.length !== counted) {
          shell.announce(COPY.ownWork.lineCount(lines.length, total));
        }
        counted = lines.length;
      }

      function syncOwnWork() {
        shell.$$("[data-own]", ownFields).forEach(function (input) {
          input.value = written[input.getAttribute("data-own")] || "";
        });
        drawOwnWork(true);
      }

      ownGo.addEventListener("click", function () {
        var said = COPY.ownWork.confirmed(ownLines().length);
        ownConfirm.textContent = said;
        ownConfirm.hidden = false;
        shell.announce(said, { immediate: true });
        var copyButton = shell.$("[data-artefact-copy]");
        if (copyButton) { copyButton.focus(); }
      });

      /* --- rendering one state ------------------------------------------------------ */

      function markArtefactPhase() {
        var ready = finished();
        artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
        artefactLead.textContent =
          ready ? COPY.artefactLead : COPY.artefactLeadPending;
      }

      function render(options) {
        var current = state();
        var focusPanel = !(options && options.silent);

        if (current.signal) {
          signalText.textContent = current.signal;
          signal.hidden = false;
        } else { signal.hidden = true; }

        panelTitle.textContent = current.title;
        taught(panelBody, current.body);

        if (current.hint) {
          tips.write(hint, current.hint, defined());
          hint.hidden = false;
        } else { hint.hidden = true; clear(hint); }

        feedback.hidden = true; clear(feedback);
        principle.hidden = true; clear(principle);
        closing.hidden = true;
        nextLead.hidden = true;

        var hasBoard = !current.recap;
        board.hidden = !hasBoard;
        readout.hidden = !hasBoard;

        readingId = current.reading;
        added = {};
        Object.keys(current.added || {}).forEach(function (id) {
          added[id] = current.added[id];
        });
        visited = {};
        visited[readingId] = true;
        readSelections = {};
        recompute();

        if (hasBoard) {
          boardTitle.textContent = COPY.board.title;
          boardNote.textContent = COPY.board.note;
          redraw();
        } else {
          clear(wideSvg); clear(narrowSvg); clear(stepsList);
          clear(benchList); clear(switcherOptions);
          boardTitle.textContent = ""; boardNote.textContent = "";
          stepsTitle.textContent = ""; switcherNote.textContent = "";
          switcher.hidden = true;
          bench.hidden = true;
        }

        drawReadout();
        renderKeyTerms(current);
        drawTasks();
        drawRetrieval();
        drawFound();

        recap.hidden = !current.recap;
        if (current.recap) { renderRecap(); }
        ownWork.hidden = !current.ownWork;
        if (current.ownWork) { syncOwnWork(); }
        else { ownConfirm.hidden = true; }

        if (current.closing) {
          taught(closing, current.closing);
          closing.hidden = false;
        }

        advance.hidden = true;
        if (current.action) {
          advance.hidden = false;
          advance.textContent = current.action;
        } else if (current.worked && !shown) {
          advance.hidden = false;
          advance.textContent = current.workedAction;
        }

        progress.textContent = COPY.progress(index + 1, COPY.states.length);
        markArtefactPhase();
        if (focusPanel) { panelTitle.focus(); }
      }

      function offerNext() {
        if (finished()) { return; }
        nextLead.textContent = COPY.advanceLead(COPY.states[index + 1].title);
        nextLead.hidden = false;
        advance.hidden = false;
        advance.textContent = index === COPY.states.length - 2
          ? COPY.finishLabel : COPY.continueLabel;
        advance.focus();
      }

      /* --- advancing ----------------------------------------------------------------- */

      function runWorked() {
        var current = state();
        shown = true;
        added[current.worked.add.segment] = current.worked.add.ms;
        recompute();
        selection = { id: current.worked.select, source: "worked" };
        redraw();
        drawReadout();
        block(feedback, current.worked, null);
        drawTasks();
        if (!taskList().length) {
          if (current.principle) { block(principle, current.principle, null); }
          complete = true;
          offerNext();
        } else {
          advance.hidden = true;
          checkTasks();
          if (!complete) { tasksTitle.focus(); }
        }
      }

      advance.addEventListener("click", function () {
        var current = state();
        if (current.worked && !shown) { runWorked(); return; }
        if (finished()) { return; }
        index += 1;
        shown = false;
        done = {};
        complete = false;
        selection = null;
        render();
        if (finished()) {
          shell.announce(COPY.announce.finished, { immediate: true });
        }
      });

      /* --- the artefact --------------------------------------------------------------- */

      function ownSection() {
        return ownLines().map(function (line) {
          return "- **" + line.label + "** " + line.value;
        });
      }

      ArtefactExport.register(shell.root, function () {
        if (!finished()) {
          return { ready: false, reason: COPY.artefactNotReady };
        }
        var parts = ["# " + COPY.artefactHeading, COPY.artefactIntro];
        function push(heading, rows) {
          if (!rows.length) { return; }
          parts.push("## " + heading, rows.join("\n"));
        }
        var lines = foundLines().map(function (line) { return "- " + line; });
        if (!lines.length) { parts.push(COPY.artefactNothingFound); }
        push(COPY.artefactFoundHeading, lines);
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactOwnHeading, ownSection());
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "it-got-slow-not-broken",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset ----------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        selection = null;
        diagnosed = {};
        shown = false;
        done = {};
        answered = {};
        written = {};
        counted = 0;
        complete = false;
        ownConfirm.hidden = true;
        ownConfirm.textContent = "";
        syncOwnWork();
        render({ silent: true });
      });

      lead.textContent = COPY.lead;
      renderObjectives();
      buildOwnWork();

      shell.reset({ silent: true });
      shell.announce(COPY.announce.ready, { immediate: true });
    });
})();
