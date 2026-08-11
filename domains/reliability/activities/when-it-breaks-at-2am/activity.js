/* =========================================================================
   When it breaks at 2am — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE ONE COMPUTED THING, DERIVED FROM ONE FAULT. Nothing on the three panes
   is authored against a minute or a request. An incident declares a fault —
   a service, the first minute it misbehaves, and whether it fails or is
   slow — and all three panes fall out of it:

       metric   base until the fault minute, faulted from it, and only for
                a metric that declares it moves at all
       trace    hops answered up to the faulty hop; the fault at the faulty
                hop from the fault minute; never reached after it when the
                fault is an error
       log      the service's routine lines, plus the one line that matters
                only at the faulty hop and only from the fault minute; and
                no lines at all for a hop that was never called

   So the panes cannot disagree with one another. That is the property the
   headless run derives a second time and compares.

   THE PANES OPEN AS THE INVESTIGATION NARROWS. The trace pane needs a
   minute; the log pane needs a hop. On the challenge nothing is open at all
   until a question has been answered with a source. The order is the lesson,
   so it is enforced by the code rather than asked for in prose.

   NO DRAWING, AND NOTHING ARIA-HIDDEN. The chart, the hops and the log are
   ordinary HTML carrying their own figures in words.

   NO ANIMATION AND NO TIMER. There is no setTimeout and no setInterval here.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="when-it-breaks-at-2am"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');

      var alertBlock = shell.$('[data-hook="alert"]');
      var alertLabel = shell.$('[data-hook="alert-label"]');
      var alertTitle = shell.$('[data-hook="alert-title"]');
      var alertText = shell.$('[data-hook="alert-text"]');

      var sources = shell.$('[data-hook="sources"]');
      var sourcesTitle = shell.$('[data-hook="sources-title"]');
      var sourcesLead = shell.$('[data-hook="sources-lead"]');
      var sourcesList = shell.$('[data-hook="sources-list"]');

      var evidence = shell.$('[data-hook="evidence"]');
      var evidenceLabel = shell.$('[data-hook="evidence-label"]');
      var evidenceTitle = shell.$('[data-hook="evidence-title"]');
      var evidenceList = shell.$('[data-hook="evidence-list"]');

      var paneMetrics = shell.$('[data-hook="pane-metrics"]');
      var metricsTitle = shell.$('[data-hook="metrics-title"]');
      var metricsQuestion = shell.$('[data-hook="metrics-question"]');
      var metricPickLabel = shell.$('[data-hook="metric-pick-label"]');
      var metricPick = shell.$('[data-hook="metric-pick"]');
      var chartLead = shell.$('[data-hook="chart-lead"]');
      var chart = shell.$('[data-hook="chart"]');
      var chartScale = shell.$('[data-hook="chart-scale"]');
      var chartWindow = shell.$('[data-hook="chart-window"]');

      var paneTraces = shell.$('[data-hook="pane-traces"]');
      var tracesTitle = shell.$('[data-hook="traces-title"]');
      var tracesQuestion = shell.$('[data-hook="traces-question"]');
      var tracesLead = shell.$('[data-hook="traces-lead"]');
      var tracesList = shell.$('[data-hook="traces-list"]');
      var hopsList = shell.$('[data-hook="hops"]');

      var paneLogs = shell.$('[data-hook="pane-logs"]');
      var logsTitle = shell.$('[data-hook="logs-title"]');
      var logsQuestion = shell.$('[data-hook="logs-question"]');
      var logsLead = shell.$('[data-hook="logs-lead"]');
      var logViews = shell.$('[data-hook="log-views"]');
      var logCount = shell.$('[data-hook="log-count"]');
      var logLines = shell.$('[data-hook="log-lines"]');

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
        shell: shell, glossary: COPY.glossary
      });

      var BUCKETS = COPY.console.buckets;
      var SERVICE = {};
      COPY.console.services.forEach(function (s) { SERVICE[s.id] = s; });
      var INCIDENT = {};
      COPY.console.incidents.forEach(function (i) { INCIDENT[i.id] = i; });
      var PANES = ["metrics", "traces", "logs"];

      /* --- state ----------------------------------------------------------- */

      var index = 0;
      var shown = 0;            // worked stages already run
      var done = {};
      var complete = false;
      var keepFeedback = false;

      var view = null;          // the console: metric, window, trace, span, log
      var selection = null;     // {kind, id, source}
      var openPanes = {};       // challenge only: which panes a choice opened
      var chosen = {};          // question id -> source id
      var metricsRead = {};     // metric id -> true
      var sourcesRead = {};     // pane name -> true
      var logsSeenAll = false;
      var narrowed = {};        // incident id -> the line the learner produced
      var answered = {};
      var written = {};
      var counted = 0;

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }
      function incident() {
        return state().incident ? INCIDENT[state().incident] : null;
      }

      function clear(target) {
        while (target.firstChild) { target.removeChild(target.firstChild); }
      }

      function defined() { return state().keyTerms || []; }

      function taught(target, lines) {
        clear(target);
        (lines || []).forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
      }

      function block(target, content, tone, append) {
        if (!append) { clear(target); }
        if (tone) { target.setAttribute("data-tone", tone); }
        else { target.removeAttribute("data-tone"); }
        if (content.cue) {
          var v = document.createElement("p");
          v.className = "feedback__verdict";
          v.textContent = content.cue;
          target.appendChild(v);
        }
        (content.body || []).forEach(function (line) {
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

      /** Thousands separators, so 41312 reads as a count rather than a code. */
      function figure(n) {
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      }

      function fact(target, label, value) {
        var row = document.createElement("div");
        row.className = "readout__row";
        span(row, "readout__label", label);
        span(row, "readout__value", value);
        target.appendChild(row);
        return row;
      }

      /* =====================================================================
         THE DERIVATION. One fault, three panes.
         ================================================================== */

      function faultIndex(inc) {
        return inc.chain.indexOf(inc.fault.service);
      }

      /** Ten minutes of one metric. Flat unless the metric moves. */
      function series(inc, metric) {
        var out = [];
        for (var at = 0; at < BUCKETS.length; at += 1) {
          out.push(metric.moves && at >= inc.fault.from
            ? metric.faulted : metric.base);
        }
        return out;
      }

      /** What each hop of one request did. */
      function spansFor(inc, trace) {
        var broken = faultIndex(inc);
        var live = trace.bucket >= inc.fault.from;
        return inc.chain.map(function (serviceId, at) {
          var service = SERVICE[serviceId];
          if (at < broken || !live) {
            return { service: serviceId, ms: service.ms, outcome: "ok", at: at };
          }
          if (at === broken) {
            return {
              service: serviceId, ms: inc.fault.ms, outcome: inc.fault.kind,
              at: at
            };
          }
          if (inc.fault.kind === "error") {
            return { service: serviceId, ms: null, outcome: "unreached", at: at };
          }
          return { service: serviceId, ms: service.ms, outcome: "ok", at: at };
        });
      }

      function traceMs(inc, trace) {
        return spansFor(inc, trace).reduce(function (total, hop) {
          return total + (hop.ms || 0);
        }, 0);
      }

      function traceFailed(inc, trace) {
        return spansFor(inc, trace).some(function (hop) {
          return hop.outcome === "error";
        });
      }

      function traceResult(inc, trace) {
        if (traceFailed(inc, trace)) { return COPY.traceOutcome.error; }
        return COPY.traceOutcome.ok(figure(traceMs(inc, trace)));
      }

      function spanOf(inc, trace, serviceId) {
        var wanted = null;
        spansFor(inc, trace).forEach(function (hop) {
          if (hop.service === serviceId) { wanted = hop; }
        });
        return wanted;
      }

      /** Two-digit seconds inside the selected minute. Fixed offsets. */
      function stamp(bucket, at) {
        var seconds = 8 + at * 9;
        return BUCKETS[bucket] + ":" + (seconds < 10 ? "0" : "") + seconds;
      }

      /** The lines one service wrote for one request. */
      function filteredLines(inc, trace, serviceId) {
        var hop = spanOf(inc, trace, serviceId);
        var service = SERVICE[serviceId];
        if (!hop || hop.outcome === "unreached") { return []; }
        var faulty = serviceId === inc.fault.service &&
          trace.bucket >= inc.fault.from;
        var out = [{ text: service.lines[0], key: false }];
        if (faulty) { out.push({ text: inc.fault.event, key: true }); }
        if (!faulty || inc.fault.kind === "slow") {
          out.push({ text: service.lines[1], key: false });
        }
        return out.map(function (line, at) {
          return {
            time: stamp(trace.bucket, at),
            text: line.text,
            key: line.key,
            correlation: trace.correlation
          };
        });
      }

      /** Three lines out of a minute, carrying other requests' identifiers. */
      function sampleLines(inc, trace, serviceId) {
        var service = SERVICE[serviceId];
        var others = inc.traces.filter(function (t) {
          return t.id !== trace.id;
        });
        var out = [];
        for (var at = 0; at < 3; at += 1) {
          out.push({
            time: stamp(trace.bucket, at),
            text: service.lines[at % service.lines.length],
            key: false,
            correlation: others[at % others.length].correlation
          });
        }
        return out;
      }

      /* =====================================================================
         THE CONSOLE
         ================================================================== */

      function blankView(inc) {
        return {
          metric: inc ? inc.metrics[0].id : null,
          window: null,
          trace: null,
          span: null,
          logMode: "none"
        };
      }

      function metricOf(id) {
        var inc = incident();
        var wanted = null;
        if (!inc) { return null; }
        inc.metrics.forEach(function (m) { if (m.id === id) { wanted = m; } });
        return wanted;
      }

      function traceOf(id) {
        var inc = incident();
        var wanted = null;
        if (!inc) { return null; }
        inc.traces.forEach(function (t) { if (t.id === id) { wanted = t; } });
        return wanted;
      }

      function paneOpen(name) {
        if (!state().console) { return false; }
        if (state().challenge && !openPanes[name]) { return false; }
        if (name === "traces") { return view.window !== null; }
        if (name === "logs") { return view.span !== null; }
        return true;
      }

      /* --- the alert --------------------------------------------------------- */

      function drawAlert() {
        var inc = incident();
        if (!inc) { alertBlock.hidden = true; return; }
        alertLabel.textContent = COPY.board.alertLabel;
        alertTitle.textContent = inc.alertTitle;
        alertText.textContent = inc.alertText;
        alertBlock.hidden = false;
      }

      /* --- the three sources, before any of them holds anything -------------- */

      function sourceFacts(name) {
        return {
          title: COPY.board[name + "Title"],
          question: COPY.board[name + "Question"],
          what: COPY.board[name + "What"],
          cannot: COPY.board[name + "Cannot"]
        };
      }

      function drawSources() {
        if (!state().sources) { sources.hidden = true; clear(sourcesList); return; }
        sourcesTitle.textContent = COPY.board.sourcesTitle;
        sourcesLead.textContent = COPY.board.sourcesLead;
        clear(sourcesList);
        PANES.forEach(function (name) {
          var facts = sourceFacts(name);
          var item = document.createElement("li");
          item.className = "source";
          item.setAttribute("data-source", name);
          if (sourcesRead[name]) { item.setAttribute("data-read", "yes"); }
          var self = document.createElement("button");
          self.type = "button";
          self.className = "source__self";
          span(self, "source__name", facts.title);
          span(self, "source__question", facts.question);
          span(self, "source__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectSource(name, "learner");
          });
          item.appendChild(self);
          sourcesList.appendChild(item);
        });
        sources.hidden = false;
      }

      /* --- the challenge's evidence choices ---------------------------------- */

      function questionOrder() {
        return (state().tasks || []).filter(function (task) {
          return task.kind === "chose";
        }).map(function (task) { return task.question; });
      }

      function drawEvidence() {
        if (!state().challenge) {
          evidence.hidden = true; clear(evidenceList); return;
        }
        evidenceLabel.textContent = COPY.tasks.title;
        evidenceTitle.textContent = COPY.board.evidenceTitle;
        clear(evidenceList);
        var order = questionOrder();
        var open = false;
        order.forEach(function (questionId) {
          var ask = COPY.evidenceChoices.questions[questionId];
          var settled = chosen[questionId] === ask.answer;
          if (!settled && open) { return; }
          if (!settled) { open = true; }
          var item = document.createElement("li");
          item.className = "ask";
          item.setAttribute("data-ask", questionId);
          item.setAttribute("data-settled", settled ? "yes" : "no");
          span(item, "ask__prompt", ask.prompt);
          if (settled) {
            span(item, "ask__answer", COPY.evidenceChoices
              .sourceNames[ask.answer] + " — " + COPY.board.evidenceOpen);
            evidenceList.appendChild(item);
            return;
          }
          var options = document.createElement("div");
          options.className = "ask__options";
          PANES.forEach(function (name) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "ask__option";
            button.setAttribute("data-choose", questionId + ">" + name);
            button.textContent = COPY.evidenceChoices.sourceNames[name];
            button.addEventListener("click", function () {
              chooseEvidence(questionId, name);
            });
            options.appendChild(button);
          });
          item.appendChild(options);
          evidenceList.appendChild(item);
        });
        evidence.hidden = false;
      }

      function chooseEvidence(questionId, name) {
        var ask = COPY.evidenceChoices.questions[questionId];
        chosen[questionId] = name;
        if (name === ask.answer) { openPanes[name] = true; }
        redraw();
        block(feedback, { body: [ask.why[name]] },
          name === ask.answer ? "good" : "warn");
        keepFeedback = true;
        checkTasks();
        keepFeedback = false;
        shell.announce(name === ask.answer
          ? COPY.announce.evidenceOpened(COPY.evidenceChoices.sourceNames[name])
          : ask.why[name], { immediate: true });
        restore('[data-choose="' + questionId + ">" + name + '"]');
      }

      /* --- pane 1: the metric chart ------------------------------------------- */

      function drawMetrics() {
        if (!paneOpen("metrics")) {
          paneMetrics.hidden = true;
          clear(metricPick); clear(chart);
          chartLead.textContent = ""; chartScale.textContent = "";
          chartWindow.textContent = "";
          return;
        }
        var inc = incident();
        var facts = sourceFacts("metrics");
        metricsTitle.textContent = facts.title;
        metricsQuestion.textContent = facts.question;
        metricPickLabel.textContent = COPY.board.chartPick;

        clear(metricPick);
        inc.metrics.forEach(function (metric) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "metric-pick__option";
          button.setAttribute("data-metric", metric.id);
          button.setAttribute("aria-pressed",
            view.metric === metric.id ? "true" : "false");
          button.textContent = metric.name;
          button.addEventListener("click", function () {
            selectMetric(metric.id, "learner");
          });
          metricPick.appendChild(button);
        });

        var metric = metricOf(view.metric);
        var values = series(inc, metric);
        var top = values.reduce(function (most, v) {
          return v > most ? v : most;
        }, 0);
        chartLead.textContent = COPY.board.chartLead(metric.name, metric.unit);
        chartScale.textContent = COPY.board.chartScale;

        clear(chart);
        values.forEach(function (value, at) {
          var item = document.createElement("li");
          item.className = "bucket";
          item.setAttribute("data-bucket", String(at));
          if (view.window === at) {
            item.setAttribute("data-window", "yes");
          }
          var button = document.createElement("button");
          button.type = "button";
          button.className = "bucket__self";
          button.setAttribute("aria-pressed",
            view.window === at ? "true" : "false");
          var track = document.createElement("span");
          track.className = "bucket__track";
          var bar = document.createElement("span");
          bar.className = "bucket__bar";
          bar.setAttribute("style",
            "--bar: " + (top ? Math.round(value / top * 100) : 0) + "%");
          track.appendChild(bar);
          button.appendChild(track);
          span(button, "bucket__time", BUCKETS[at]);
          span(button, "bucket__value", figure(value));
          button.addEventListener("click", function () {
            selectBucket(at, "learner");
          });
          item.appendChild(button);
          chart.appendChild(item);
        });

        chartWindow.textContent = view.window === null
          ? COPY.board.noWindow : COPY.board.windowIs(BUCKETS[view.window]);
        paneMetrics.hidden = false;
      }

      /* --- pane 2: the requests ------------------------------------------------ */

      function drawTraces() {
        if (!paneOpen("traces")) {
          paneTraces.hidden = true;
          clear(tracesList); clear(hopsList);
          hopsList.hidden = true;
          tracesLead.textContent = "";
          return;
        }
        var inc = incident();
        var facts = sourceFacts("traces");
        tracesTitle.textContent = facts.title;
        tracesQuestion.textContent = facts.question;
        tracesLead.textContent = COPY.board.tracesLead(BUCKETS[view.window]);

        clear(tracesList);
        inc.traces.forEach(function (trace) {
          var item = document.createElement("li");
          item.className = "trace";
          item.setAttribute("data-trace", trace.id);
          item.setAttribute("data-open", view.trace === trace.id ? "yes" : "no");
          var button = document.createElement("button");
          button.type = "button";
          button.className = "trace__self";
          button.setAttribute("aria-pressed",
            view.trace === trace.id ? "true" : "false");
          span(button, "trace__when", BUCKETS[trace.bucket]);
          span(button, "trace__result", traceResult(inc, trace));
          span(button, "trace__id", COPY.board.traceCorrelation(
            trace.correlation));
          button.addEventListener("click", function () {
            selectTrace(trace.id, "learner");
          });
          item.appendChild(button);
          tracesList.appendChild(item);
        });

        clear(hopsList);
        var open = traceOf(view.trace);
        if (!open) { hopsList.hidden = true; paneTraces.hidden = false; return; }
        var hops = spansFor(inc, open);
        var longest = hops.reduce(function (most, hop) {
          return hop.ms && hop.ms > most ? hop.ms : most;
        }, 1);
        hops.forEach(function (hop) {
          var service = SERVICE[hop.service];
          var item = document.createElement("li");
          item.className = "hop";
          item.setAttribute("data-hop", hop.service);
          item.setAttribute("data-outcome", hop.outcome);
          var button = document.createElement("button");
          button.type = "button";
          button.className = "hop__self";
          button.setAttribute("aria-pressed",
            view.span === hop.service ? "true" : "false");
          span(button, "hop__order", COPY.board.hopLabel(hop.at + 1));
          span(button, "hop__name", service.name);
          var track = document.createElement("span");
          track.className = "hop__track";
          var bar = document.createElement("span");
          bar.className = "hop__bar";
          bar.setAttribute("style", "--bar: " +
            (hop.ms ? Math.max(2, Math.round(hop.ms / longest * 100)) : 0) + "%");
          track.appendChild(bar);
          button.appendChild(track);
          span(button, "hop__ms", hop.ms === null
            ? COPY.board.spanNone : COPY.board.spanMs(figure(hop.ms)));
          span(button, "hop__outcome", COPY.outcomes[hop.outcome]);
          span(button, "hop__badge", "").hidden = true;
          button.addEventListener("click", function () {
            selectSpan(hop.service, "learner");
          });
          item.appendChild(button);
          hopsList.appendChild(item);
        });
        hopsList.hidden = false;
        paneTraces.hidden = false;
      }

      /* --- pane 3: the log ----------------------------------------------------- */

      function logRows() {
        var inc = incident();
        var trace = traceOf(view.trace);
        if (!trace || !view.span) { return []; }
        return view.logMode === "all"
          ? sampleLines(inc, trace, view.span)
          : filteredLines(inc, trace, view.span);
      }

      function drawLogs() {
        if (!paneOpen("logs")) {
          paneLogs.hidden = true;
          clear(logViews); clear(logLines);
          logCount.textContent = ""; logsLead.textContent = "";
          return;
        }
        var inc = incident();
        var facts = sourceFacts("logs");
        var service = SERVICE[view.span];
        var trace = traceOf(view.trace);
        logsTitle.textContent = facts.title;
        logsQuestion.textContent = facts.question;
        logsLead.textContent = service.what;

        clear(logViews);
        [["all", COPY.board.logsAll],
         ["filtered", COPY.board.logsFilter(trace.correlation)]
        ].forEach(function (pair) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "log-views__option";
          button.setAttribute("data-log-view", pair[0]);
          button.setAttribute("aria-pressed",
            view.logMode === pair[0] ? "true" : "false");
          button.textContent = pair[1];
          button.addEventListener("click", function () {
            selectLogView(pair[0]);
          });
          logViews.appendChild(button);
        });

        var rows = logRows();
        clear(logLines);
        if (view.logMode === "none") {
          logCount.textContent = COPY.board.logsNotOpen;
          paneLogs.hidden = false;
          return;
        }
        if (view.logMode === "all") {
          logCount.textContent = COPY.board.logsVolume(service.name,
            BUCKETS[trace.bucket], figure(service.volume));
        } else if (!rows.length) {
          logCount.textContent = COPY.board.logsNoneFiltered;
        } else {
          logCount.textContent = COPY.board.logsFiltered(service.name,
            BUCKETS[trace.bucket], trace.correlation, rows.length);
        }
        rows.forEach(function (row) {
          var item = document.createElement("li");
          item.className = "log__line";
          item.setAttribute("data-key", row.key ? "yes" : "no");
          span(item, "log__time", row.time);
          span(item, "log__service", service.name);
          span(item, "log__correlation", row.correlation);
          span(item, "log__text", row.text);
          if (row.key) { span(item, "log__mark", COPY.board.logKey); }
          logLines.appendChild(item);
        });
        paneLogs.hidden = false;
      }

      /* --- marks --------------------------------------------------------------- */

      function markOne(nodes, attribute, kind) {
        nodes.forEach(function (node) {
          var mine = selection && selection.kind === kind &&
            String(selection.id) === node.getAttribute(attribute);
          var badge = node.querySelector(".source__badge") ||
            node.querySelector(".hop__badge");
          if (mine) {
            node.setAttribute("data-mark", selection.source);
            if (badge) {
              badge.textContent = selection.source === "worked"
                ? COPY.badges.shown : COPY.badges.selected;
              badge.hidden = false;
            }
          } else {
            node.removeAttribute("data-mark");
            if (badge) { badge.textContent = ""; badge.hidden = true; }
          }
        });
      }

      function drawMarks() {
        markOne(shell.$$("[data-source]"), "data-source", "source");
        markOne(shell.$$("[data-bucket]"), "data-bucket", "bucket");
        markOne(shell.$$("[data-trace]"), "data-trace", "trace");
        markOne(shell.$$("[data-hop]"), "data-hop", "span");
      }

      function redraw() {
        drawAlert();
        drawSources();
        drawEvidence();
        drawMetrics();
        drawTraces();
        drawLogs();
        drawMarks();
      }

      function restore(selector) {
        var target = shell.$(selector);
        if (target && target.focus) { target.focus(); }
      }

      /* --- selecting ------------------------------------------------------------ */

      function after(selector) {
        redraw();
        drawReadout();
        checkTasks();
        note();
        drawFound();
        if (selector) { restore(selector); }
      }

      function selectSource(name, source) {
        selection = { kind: "source", id: name, source: source };
        if (source === "learner") { sourcesRead[name] = true; }
        var facts = sourceFacts(name);
        shell.announce(COPY.announce.selectedSource(facts.title,
          facts.question), { immediate: true });
        after('[data-source="' + name + '"] .source__self');
      }

      function selectMetric(id, source) {
        view.metric = id;
        selection = { kind: "metric", id: id, source: source };
        if (source === "learner") { metricsRead[id] = true; }
        var metric = metricOf(id);
        shell.announce(COPY.announce.selectedMetric(metric.name, metric.unit),
          { immediate: true });
        after('[data-metric="' + id + '"]');
      }

      function selectBucket(at, source) {
        view.window = at;
        selection = { kind: "bucket", id: at, source: source };
        var metric = metricOf(view.metric);
        var value = series(incident(), metric)[at];
        shell.announce(COPY.announce.selectedBucket(BUCKETS[at], figure(value),
          metric.unit), { immediate: true });
        after('[data-bucket="' + at + '"] .bucket__self');
      }

      function selectTrace(id, source) {
        var inc = incident();
        view.trace = id;
        view.span = null;
        view.logMode = "none";
        selection = { kind: "trace", id: id, source: source };
        var trace = traceOf(id);
        shell.announce(COPY.announce.selectedTrace(BUCKETS[trace.bucket],
          traceResult(inc, trace)), { immediate: true });
        after('[data-trace="' + id + '"] .trace__self');
      }

      function selectSpan(serviceId, source) {
        var inc = incident();
        view.span = serviceId;
        view.logMode = "none";
        selection = { kind: "span", id: serviceId, source: source };
        var hop = spanOf(inc, traceOf(view.trace), serviceId);
        shell.announce(COPY.announce.selectedSpan(SERVICE[serviceId].name,
          COPY.outcomes[hop.outcome], hop.ms === null
            ? COPY.board.spanNone : COPY.board.spanMs(figure(hop.ms))),
          { immediate: true });
        after('[data-hop="' + serviceId + '"] .hop__self');
      }

      function selectLogView(mode) {
        view.logMode = mode;
        selection = { kind: "log", id: view.span, source: "learner" };
        if (mode === "all") { logsSeenAll = true; }
        var service = SERVICE[view.span];
        var trace = traceOf(view.trace);
        shell.announce(mode === "all"
          ? COPY.announce.logsAll(figure(service.volume))
          : COPY.announce.logsFiltered(logRows().length, trace.correlation),
          { immediate: true });
        after('[data-log-view="' + mode + '"]');
      }

      /* --- what the learner narrowed -------------------------------------------- */

      function note() {
        var inc = incident();
        if (!inc || !state().console || state().worked) { return; }
        if (view.window !== inc.fault.from) { return; }
        if (view.span !== inc.fault.service) { return; }
        narrowed[inc.id] = COPY.found.line(inc.name,
          SERVICE[inc.fault.service].name, BUCKETS[inc.fault.from]);
      }

      function foundLines() {
        return COPY.console.incidents.filter(function (inc) {
          return narrowed[inc.id];
        }).map(function (inc) { return narrowed[inc.id]; });
      }

      function drawFound() {
        var lines = foundLines();
        if (!lines.length) { clear(foundList); found.hidden = true; return; }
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

      /* --- the readout ------------------------------------------------------------ */

      function readoutSource(name) {
        var facts = sourceFacts(name);
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = facts.title;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.sourceAnswers, facts.question);
        fact(readoutBody, COPY.readout.sourceWhat, facts.what);
        fact(readoutBody, COPY.readout.sourceCannot, facts.cannot);
      }

      function readoutMetric(metric) {
        var inc = incident();
        var values = series(inc, metric);
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = metric.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.metricOn, SERVICE[metric.service].name);
        fact(readoutBody, COPY.readout.metricBefore,
          figure(values[0]) + " " + metric.unit);
        fact(readoutBody, COPY.readout.metricAfter,
          figure(values[values.length - 1]) + " " + metric.unit);
        fact(readoutBody, COPY.readout.metricShape, metric.moves
          ? COPY.readout.metricMoved(BUCKETS[inc.fault.from])
          : COPY.readout.metricFlat);
      }

      function readoutBucket(at) {
        var inc = incident();
        var metric = metricOf(view.metric);
        var value = series(inc, metric)[at];
        var here = inc.traces.filter(function (t) { return t.bucket === at; });
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = BUCKETS[at];
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.metricLabel, metric.name);
        fact(readoutBody, COPY.readout.bucketValue,
          figure(value) + " " + metric.unit);
        fact(readoutBody, COPY.readout.bucketRequests, here.length
          ? String(here.length) : COPY.readout.bucketNone);
      }

      function readoutTrace(trace) {
        var inc = incident();
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = BUCKETS[trace.bucket];
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.traceWhen, BUCKETS[trace.bucket]);
        fact(readoutBody, COPY.readout.traceResult, traceResult(inc, trace));
        fact(readoutBody, COPY.readout.traceHops, String(inc.chain.length));
        fact(readoutBody, COPY.readout.traceCorrelation, trace.correlation);
      }

      function readoutSpan(serviceId) {
        var inc = incident();
        var trace = traceOf(view.trace);
        var hop = spanOf(inc, trace, serviceId);
        var service = SERVICE[serviceId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = service.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.spanDoes, service.what);
        fact(readoutBody, COPY.readout.spanTook, hop.ms === null
          ? COPY.board.spanNone : COPY.board.spanMs(figure(hop.ms)));
        fact(readoutBody, COPY.readout.spanOutcome, COPY.outcomes[hop.outcome]);
        fact(readoutBody, COPY.readout.spanMeans, COPY.outcomeWhy[hop.outcome]);
        fact(readoutBody, COPY.readout.traceCorrelation, trace.correlation);
      }

      function readoutLog() {
        var service = SERVICE[view.span];
        var trace = traceOf(view.trace);
        var rows = logRows();
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = service.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.logMinute, BUCKETS[trace.bucket]);
        fact(readoutBody, COPY.readout.logShowing, view.logMode === "all"
          ? COPY.board.logsAll : COPY.board.logsFilter(trace.correlation));
        fact(readoutBody, COPY.readout.logLinesLabel,
          COPY.readout.logLines(rows.length, figure(service.volume)));
        fact(readoutBody, COPY.readout.logService, service.what);
      }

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
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }
        if (selection.kind === "source") { readoutSource(selection.id); }
        else if (selection.kind === "metric") {
          readoutMetric(metricOf(selection.id));
        } else if (selection.kind === "bucket") {
          readoutBucket(selection.id);
        } else if (selection.kind === "trace") {
          readoutTrace(traceOf(selection.id));
        } else if (selection.kind === "span") {
          readoutSpan(selection.id);
        } else { readoutLog(); }
      }

      /* --- the tasks ---------------------------------------------------------------- */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown >= 1; }

      function taskSatisfied(task) {
        var inc = incident();
        if (task.kind === "readSources") {
          return PANES.every(function (name) { return sourcesRead[name]; });
        }
        if (task.kind === "windowAtFault") {
          return view.window === inc.fault.from;
        }
        if (task.kind === "readMetric") {
          return Boolean(metricsRead[task.metric]);
        }
        if (task.kind === "traceAfterFault") {
          var trace = traceOf(view.trace);
          return Boolean(trace) && trace.bucket >= inc.fault.from;
        }
        if (task.kind === "spanIsFault") {
          return view.span === inc.fault.service;
        }
        if (task.kind === "logsAll") { return logsSeenAll; }
        if (task.kind === "logsFiltered") {
          return view.logMode === "filtered";
        }
        if (task.kind === "chose") {
          return chosen[task.question] ===
            COPY.evidenceChoices.questions[task.question].answer;
        }
        if (task.kind === "namedBoth") {
          return view.window === inc.fault.from &&
            view.span === inc.fault.service;
        }
        return false;
      }

      function drawTasks() {
        var list = taskList();
        if (!list.length || !tasksReady()) {
          tasks.hidden = true; clear(tasksList); return;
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
          if (!done[task.id] && task.kind === "readSources") {
            var seen = PANES.filter(function (n) { return sourcesRead[n]; })
              .length;
            if (seen) { word.textContent = COPY.tasks.readOf(seen, 3); }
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

      /* --- the retrieval check --------------------------------------------------------- */

      function drawRetrieval() {
        if (!state().retrieval) {
          retrieval.hidden = true; clear(retrievalList); return;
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

      /* --- the pieces of a state --------------------------------------------------------- */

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

      /* --- the learner's own handoff --------------------------------------------------- */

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

      /* --- rendering one state ------------------------------------------------------------ */

      function markArtefactPhase() {
        var ready = finished();
        artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
        artefactLead.textContent =
          ready ? COPY.artefactLead : COPY.artefactLeadPending;
      }

      function workedStages() {
        return state().worked ? state().worked.stages : [];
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

        var inc = incident();
        var hasBoard = Boolean(inc);
        board.hidden = !hasBoard;
        readout.hidden = !hasBoard;

        view = blankView(inc);
        openPanes = {};
        chosen = {};
        logsSeenAll = false;
        Object.keys(current.set || {}).forEach(function (key) {
          view[key] = current.set[key];
        });

        if (hasBoard) {
          boardTitle.textContent = COPY.board.title;
          boardNote.textContent = COPY.board.note;
          redraw();
        } else {
          clear(sourcesList); clear(evidenceList); clear(chart);
          clear(tracesList); clear(hopsList); clear(logLines);
          boardTitle.textContent = ""; boardNote.textContent = "";
          alertBlock.hidden = true;
          sources.hidden = true;
          evidence.hidden = true;
          paneMetrics.hidden = true;
          paneTraces.hidden = true;
          paneLogs.hidden = true;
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
        } else if (current.worked && shown < workedStages().length) {
          advance.hidden = false;
          advance.textContent = shown === 0
            ? current.workedIntro : workedStages()[shown - 1].next;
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

      /* --- advancing ------------------------------------------------------------------- */

      function runWorked() {
        var stages = workedStages();
        var stage = stages[shown];
        Object.keys(stage.set).forEach(function (key) {
          view[key] = stage.set[key];
        });
        selection = {
          kind: stage.select.kind, id: stage.select.id, source: "worked"
        };
        shown += 1;
        redraw();
        drawReadout();
        block(feedback, stage, null);
        if (shown < stages.length) {
          advance.textContent = stage.next;
          advance.focus();
          return;
        }
        advance.hidden = true;
        if (state().principle) { block(principle, state().principle, null); }
        complete = true;
        offerNext();
      }

      advance.addEventListener("click", function () {
        var current = state();
        if (current.worked && shown < workedStages().length) {
          runWorked();
          return;
        }
        if (finished()) { return; }
        index += 1;
        shown = 0;
        done = {};
        complete = false;
        selection = null;
        metricsRead = {};
        render();
        if (finished()) {
          shell.announce(COPY.announce.finished, { immediate: true });
        }
      });

      /* --- the artefact ---------------------------------------------------------------- */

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
        push(COPY.artefactOwnHeading, ownSection());
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "when-it-breaks-at-2am",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset ----------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        shown = 0;
        done = {};
        complete = false;
        selection = null;
        sourcesRead = {};
        metricsRead = {};
        narrowed = {};
        answered = {};
        written = {};
        counted = 0;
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

      /* Exposed for the headless run, which derives the same three panes from
         the declaration and compares. Nothing on the page reads it. */
      shell.root.aplSeries = series;
      shell.root.aplSpans = spansFor;
      shell.root.aplFilteredLines = filteredLines;
    });
})();
