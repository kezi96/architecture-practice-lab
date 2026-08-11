/* =========================================================================
   Same data, four places — behaviour
   -------------------------------------------------------------------------
   An eight-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE ONE COMPUTED THING, EVALUATED THROUGH A CHAIN. No value on the page is
   authored against a moment. A place declares where it reads from and how it
   updates, and what it holds at a time is derived by walking that chain back
   to the source:

       source      the last recorded change at or before t
       event       what its upstream held at t minus its delay
       poll        what its upstream held at the last tick at or before t
       snapshot    what its upstream held at the last load at or before t

   Everything else on the page falls out of that. How far behind a place is,
   is the time since the source moved away from the value the place still
   holds. What a reader sees is what the place it points at holds. Whether
   that reader is sound is the WORST it gets across the whole day, not the
   reading at this moment — because pointing a reader somewhere is a decision
   about every moment, and a decision judged at one instant is a guess.

   THE APP CACHE READS THE STATUS INDEX, NOT THE SOURCE. Lineage is a chain,
   and the delays add. State six is that, and it is read off the data rather
   than asserted.

   NO ANIMATION. Time is the variable being taught, so the learner holds it.
   Nothing here moves on its own, and there is no timer in this file.
   ========================================================================= */

(function () {
  "use strict";

  /* -----------------------------------------------------------------------
     Pure geometry for the timeline. Numbers only — no DOM — so the focused
     tests can check the drawing rather than a copy of it.
     -------------------------------------------------------------------- */

  var GUTTER = 156;
  var RIGHT = 12;
  var TOP = 30;
  var LANE = 60;
  var BAR = 34;
  var WIDTH = 760;

  function trackWidth() { return WIDTH - GUTTER - RIGHT; }

  function xFor(minute, window2) {
    var span = window2.to - window2.from;
    return GUTTER + ((minute - window2.from) / span) * trackWidth();
  }

  function laneY(index) { return TOP + index * LANE; }

  function timelineHeight(lanes) { return TOP + (lanes - 1) * LANE + BAR + 12; }

  var SVG_NS = "http://www.w3.org/2000/svg";

  function pad(number) { return (number < 10 ? "0" : "") + number; }

  function clockText(minute) {
    var wrapped = ((minute % 1440) + 1440) % 1440;
    return pad(Math.floor(wrapped / 60)) + ":" + pad(wrapped % 60);
  }

  ActivityShell.attachAll('[data-activity="same-data-four-places"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');
      var timelineSvg = shell.$('[data-hook="timeline-svg"]');
      var clockLabel = shell.$('[data-hook="clock-label"]');
      var clockRange = shell.$('[data-hook="clock"]');
      var clockBack = shell.$('[data-hook="clock-back"]');
      var clockForward = shell.$('[data-hook="clock-forward"]');
      var clockNow = shell.$('[data-hook="clock-now"]');
      var changesBlock = shell.$('[data-hook="changes-block"]');
      var changesTitle = shell.$('[data-hook="changes-title"]');
      var changesList = shell.$('[data-hook="changes"]');
      var placesTitle = shell.$('[data-hook="places-title"]');
      var placesList = shell.$('[data-hook="places"]');
      var readersBlock = shell.$('[data-hook="readers-block"]');
      var readersTitle = shell.$('[data-hook="readers-title"]');
      var readersList = shell.$('[data-hook="readers"]');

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

      var PLACE = {};
      var CHANGE = {};
      var CONSUMER = {};
      COPY.estate.places.forEach(function (p) { PLACE[p.id] = p; });
      COPY.estate.changes.forEach(function (c) { CHANGE[c.id] = c; });
      COPY.estate.consumers.forEach(function (c) { CONSUMER[c.id] = c; });
      var WINDOW = COPY.estate.window;

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var now = WINDOW.from;
      var recorded = {};      // change id -> true
      var attached = {};      // consumer id -> place id
      var selection = null;   // {kind: "place"|"consumer", id, source}
      var readConsumers = {}; // consumer id -> the line the learner read
      var shown = false;
      var done = {};
      var answered = {};
      var written = {};
      var counted = 0;
      var complete = false;
      var worst = {};         // place id -> furthest behind today

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }

      /* --- THE ONE COMPUTED THING ------------------------------------------
         Everything the page says about a moment comes through here. */

      function history() {
        return COPY.estate.changes.filter(function (change) {
          return recorded[change.id];
        });
      }

      function sourceAt(t) {
        var value = COPY.estate.initial;
        history().forEach(function (change) {
          if (change.at <= t) { value = change.value; }
        });
        return value;
      }

      function lastTick(place, t) {
        var rule = place.rule;
        if (t < rule.offset) { return null; }
        return Math.floor((t - rule.offset) / rule.every) * rule.every +
          rule.offset;
      }

      function lastLoad(place, t) {
        var at = place.rule.at;
        return Math.floor((t - at) / 1440) * 1440 + at;
      }

      function valueAt(placeId, t) {
        var place = PLACE[placeId];
        var rule = place.rule;
        if (rule.kind === "source") { return sourceAt(t); }
        if (rule.kind === "event") {
          return valueAt(place.from, t - rule.delay);
        }
        if (rule.kind === "poll") {
          var tick = lastTick(place, t);
          return tick === null ? COPY.estate.initial : valueAt(place.from, tick);
        }
        return valueAt(place.from, lastLoad(place, t));
      }

      /** When this place last took a value from what it reads. */
      function refreshedAt(placeId, t) {
        var place = PLACE[placeId];
        var rule = place.rule;
        if (rule.kind === "source") {
          var at = null;
          history().forEach(function (change) {
            if (change.at <= t) { at = change.at; }
          });
          return at;
        }
        if (rule.kind === "event") {
          var when = null;
          history().forEach(function (change) {
            if (change.at + rule.delay <= t) { when = change.at + rule.delay; }
          });
          return when;
        }
        if (rule.kind === "poll") { return lastTick(place, t); }
        return lastLoad(place, t);
      }

      function nextRefresh(placeId, t) {
        var place = PLACE[placeId];
        var rule = place.rule;
        if (rule.kind === "source" || rule.kind === "event") { return null; }
        if (rule.kind === "poll") {
          var tick = lastTick(place, t);
          return (tick === null ? rule.offset : tick + rule.every);
        }
        return lastLoad(place, t) + 1440;
      }

      /** How long the source has held something this place has not got. */
      function behindBy(placeId, t) {
        var held = valueAt(placeId, t);
        var ordered = [{ at: -1, value: COPY.estate.initial }]
          .concat(history());
        var at = -1;
        ordered.forEach(function (entry, position) {
          if (entry.value === held) { at = position; }
        });
        if (at === -1 || at + 1 >= ordered.length) { return 0; }
        var moved = ordered[at + 1].at;
        return moved <= t ? t - moved : 0;
      }

      /** The furthest behind a place gets at any minute of the window. */
      function worstBehind(placeId) {
        var most = 0;
        for (var t = WINDOW.from; t <= WINDOW.to; t += 1) {
          var behind = behindBy(placeId, t);
          if (behind > most) { most = behind; }
        }
        return most;
      }

      function recomputeWorst() {
        worst = {};
        COPY.estate.places.forEach(function (place) {
          worst[place.id] = worstBehind(place.id);
        });
      }

      /* A reader is judged against the whole day, because pointing it
         somewhere is a decision about every moment. */
      function verdictFor(consumerId) {
        var consumer = CONSUMER[consumerId];
        var placeId = attached[consumerId];
        if (!placeId) { return null; }
        var place = PLACE[placeId];
        var tooOld = worst[placeId] > consumer.maxAge;
        var moves = Boolean(consumer.needsStable) && !place.stable;
        return {
          place: placeId,
          reads: valueAt(placeId, now),
          worst: worst[placeId],
          tooOld: tooOld,
          moves: moves,
          sound: !tooOld && !moves
        };
      }

      function lineageOf(placeId) {
        var chain = [];
        var at = placeId;
        while (at) {
          chain.unshift(PLACE[at].name);
          at = PLACE[at].from;
        }
        return chain;
      }

      /* --- small DOM helpers ---------------------------------------------- */

      function clear(t) { while (t.firstChild) { t.removeChild(t.firstChild); } }
      function defined() { return state().keyTerms || []; }

      function taught(target, lines) {
        clear(target);
        lines.forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
      }

      function block(target, content, tone) {
        clear(target);
        if (tone) { target.setAttribute("data-tone", tone); }
        else { target.removeAttribute("data-tone"); }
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

      /* --- the timeline ----------------------------------------------------- */

      /** Where a place's value changes across the window, in order. */
      function segmentsFor(placeId) {
        var out = [];
        var current = valueAt(placeId, WINDOW.from);
        var start = WINDOW.from;
        for (var t = WINDOW.from + 1; t <= WINDOW.to; t += 1) {
          var here = valueAt(placeId, t);
          if (here !== current) {
            out.push({ from: start, to: t, value: current });
            current = here;
            start = t;
          }
        }
        out.push({ from: start, to: WINDOW.to, value: current });
        return out;
      }

      function drawTimeline() {
        var height = timelineHeight(COPY.estate.places.length);
        clear(timelineSvg);
        timelineSvg.setAttribute("viewBox", "0 0 " + WIDTH + " " + height);

        for (var hour = WINDOW.from; hour <= WINDOW.to; hour += 60) {
          var x = xFor(hour, WINDOW);
          timelineSvg.appendChild(svgNode("line", {
            "class": "timeline__tick", x1: String(x), y1: "24",
            x2: String(x), y2: String(height - 8)
          }));
          if ((hour - WINDOW.from) % 120 === 0) {
            var label = svgNode("text", {
              "class": "timeline__hour", x: String(x), y: "16",
              "text-anchor": "middle"
            });
            label.textContent = clockText(hour);
            timelineSvg.appendChild(label);
          }
        }

        COPY.estate.places.forEach(function (place, at) {
          var y = laneY(at);
          var group = svgNode("g", {
            "data-lane": place.id, "data-kind": place.kind
          });
          if (selection && selection.kind === "place" &&
              selection.id === place.id) {
            group.setAttribute("data-mark", selection.source);
          }
          var name = svgNode("text", {
            "class": "timeline__name", x: String(GUTTER - 10),
            y: String(y + 22), "text-anchor": "end"
          });
          name.textContent = place.name;
          group.appendChild(name);

          segmentsFor(place.id).forEach(function (segment, position) {
            var x1 = xFor(segment.from, WINDOW);
            var x2 = xFor(segment.to, WINDOW);
            group.appendChild(svgNode("rect", {
              "class": "timeline__slice", x: String(x1), y: String(y),
              width: String(Math.max(1, x2 - x1)), height: String(BAR),
              "data-step": String(position % 4)
            }));
            if (x2 - x1 > segment.value.length * 6.4 + 12) {
              var value = svgNode("text", {
                "class": "timeline__value", x: String((x1 + x2) / 2),
                y: String(y + 22), "text-anchor": "middle"
              });
              value.textContent = segment.value;
              group.appendChild(value);
            }
          });
          timelineSvg.appendChild(group);
        });

        var at2 = xFor(now, WINDOW);
        timelineSvg.appendChild(svgNode("line", {
          "class": "timeline__now", x1: String(at2), y1: "20",
          x2: String(at2), y2: String(height - 8)
        }));
        timelineSvg.appendChild(svgNode("polygon", {
          "class": "timeline__head",
          points: (at2 - 5) + ",20 " + (at2 + 5) + ",20 " + at2 + ",28"
        }));
      }

      /* --- the clock -------------------------------------------------------- */

      function drawClock() {
        clockLabel.textContent = COPY.board.clockLabel;
        clockBack.textContent = COPY.board.clockBack;
        clockForward.textContent = COPY.board.clockForward;
        clockRange.setAttribute("min", String(WINDOW.from));
        clockRange.setAttribute("max", String(WINDOW.to));
        clockRange.setAttribute("step", String(WINDOW.step));
        clockRange.value = String(now);
        clockRange.setAttribute("aria-valuetext", clockText(now));
        clockNow.textContent = COPY.board.clockAt(clockText(now));
      }

      function moveClock(minute, quiet) {
        var wanted = Math.round(minute / WINDOW.step) * WINDOW.step;
        now = Math.max(WINDOW.from, Math.min(WINDOW.to, wanted));
        redraw();
        drawReadout();
        if (!quiet) {
          shell.announce(COPY.board.moved(clockText(now)), { immediate: true });
        }
        checkTasks();
      }

      clockRange.addEventListener("input", function () {
        moveClock(Number(clockRange.value), true);
        clockNow.textContent = COPY.board.clockAt(clockText(now));
      });
      clockRange.addEventListener("change", function () {
        shell.announce(COPY.board.moved(clockText(now)), { immediate: true });
      });
      clockBack.addEventListener("click", function () {
        moveClock(now - WINDOW.step);
      });
      clockForward.addEventListener("click", function () {
        moveClock(now + WINDOW.step);
      });

      /* --- what has been recorded at the source ------------------------------ */

      function drawChanges() {
        changesTitle.textContent = COPY.board.recordTitle;
        clear(changesList);
        var offered = state().offerRecord || [];
        var listed = COPY.estate.changes.filter(function (change) {
          return recorded[change.id] || offered.indexOf(change.id) !== -1;
        });
        changesBlock.hidden = listed.length === 0;
        listed.forEach(function (change) {
          var item = document.createElement("li");
          item.className = "change";
          item.setAttribute("data-change", change.id);
          item.setAttribute("data-recorded", recorded[change.id] ? "yes" : "no");
          span(item, "change__what", change.value + " — " + change.why);
          if (recorded[change.id]) {
            span(item, "change__when",
              COPY.board.recordedNote(change.value, clockText(change.at)));
          } else {
            span(item, "change__when", COPY.board.notYet);
            var button = document.createElement("button");
            button.type = "button";
            button.className = "change__record";
            button.setAttribute("data-record", change.id);
            button.textContent = COPY.board.recordLabel(change.value,
              clockText(change.at));
            button.addEventListener("click", function () {
              recordChange(change.id);
            });
            item.appendChild(button);
          }
          changesList.appendChild(item);
        });
      }

      function recordChange(id) {
        recorded[id] = true;
        recomputeWorst();
        redraw();
        drawReadout();
        shell.announce(COPY.board.recordedNote(CHANGE[id].value,
          clockText(CHANGE[id].at)), { immediate: true });
        checkTasks();
        drawFound();
      }

      /* --- what each place holds now ----------------------------------------- */

      function nextWords(placeId) {
        var place = PLACE[placeId];
        if (place.rule.kind === "source" || place.rule.kind === "event") {
          return COPY.board.nextOnChange;
        }
        var when = nextRefresh(placeId, now);
        if (when === null || when > WINDOW.to) { return COPY.board.nextTomorrow; }
        return COPY.board.nextAt(clockText(when));
      }

      function refreshedWords(placeId) {
        var when = refreshedAt(placeId, now);
        if (when === null || when < 0) { return COPY.board.refreshedNever; }
        return COPY.board.refreshedAt(clockText(when));
      }

      function drawPlaces() {
        placesTitle.textContent = COPY.board.placesTitle;
        clear(placesList);
        COPY.estate.places.forEach(function (place) {
          var behind = behindBy(place.id, now);
          var item = document.createElement("li");
          item.className = "spot";
          item.setAttribute("data-place-row", place.id);
          item.setAttribute("data-behind", behind ? "yes" : "no");

          var button = document.createElement("button");
          button.type = "button";
          button.className = "spot__self";
          span(button, "spot__name", place.name);
          span(button, "spot__holds",
            COPY.board.holdsLabel + ": " + valueAt(place.id, now));
          span(button, "spot__behind", behind
            ? COPY.board.behindBy(COPY.board.spell(behind))
            : COPY.board.inLine);
          span(button, "spot__when", refreshedWords(place.id) + ". " +
            nextWords(place.id) + ".");
          span(button, "spot__badge", "").hidden = true;
          button.addEventListener("click", function () {
            selectPlace(place.id, "learner");
          });
          item.appendChild(button);
          placesList.appendChild(item);
        });
      }

      /* --- the readers ------------------------------------------------------- */

      function verdictWords(verdict) {
        if (!verdict) { return [COPY.board.notAttached]; }
        var said = [];
        if (verdict.tooOld) { said.push(COPY.board.lateWord); }
        if (verdict.moves) { said.push(COPY.board.movingWord); }
        if (!said.length) { said.push(COPY.board.soundWord); }
        return said;
      }

      function readerRow(consumer, editable) {
        var verdict = verdictFor(consumer.id);
        var item = document.createElement("li");
        item.className = "reader";
        item.setAttribute("data-reader-row", consumer.id);
        if (verdict) {
          item.setAttribute("data-sound", verdict.sound ? "yes" : "no");
        }

        var head = document.createElement("button");
        head.type = "button";
        head.className = "reader__self";
        span(head, "reader__name", consumer.name);
        span(head, "reader__need", COPY.readout.needAge(
          COPY.board.spell(consumer.maxAge)) +
          (consumer.needsStable ? ". " + COPY.readout.needStable : ""));
        if (verdict) {
          span(head, "reader__reads", COPY.board.consumerReads(verdict.reads) +
            " — " + PLACE[verdict.place].name);
          span(head, "reader__verdict", verdictWords(verdict).join(". ") +
            ". " + COPY.board.worstLabel(COPY.board.spell(verdict.worst)));
        } else {
          span(head, "reader__reads", COPY.board.notAttached);
        }
        span(head, "reader__badge", "").hidden = true;
        head.addEventListener("click", function () {
          selectConsumer(consumer.id, "learner");
        });
        item.appendChild(head);

        if (!editable) { return item; }

        var label = document.createElement("p");
        label.className = "reader__label";
        label.textContent = COPY.board.attachTo;
        item.appendChild(label);

        var options = document.createElement("div");
        options.className = "reader__options";
        COPY.estate.places.forEach(function (place) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "reader__option";
          button.setAttribute("data-point", consumer.id + ">" + place.id);
          button.setAttribute("aria-pressed",
            attached[consumer.id] === place.id ? "true" : "false");
          span(button, "reader__option-name", place.name);
          span(button, "reader__option-how", place.how);
          button.addEventListener("click", function () {
            point(consumer.id, place.id);
          });
          options.appendChild(button);
        });
        item.appendChild(options);
        return item;
      }

      function drawReaders() {
        var fixedIds = Object.keys(state().attach || {});
        readersTitle.textContent = COPY.board.consumersTitle;
        clear(readersList);
        fixedIds.forEach(function (id) {
          readersList.appendChild(readerRow(CONSUMER[id], false));
        });
        readersBlock.hidden = fixedIds.length === 0;
      }

      function drawBench() {
        var offered = state().offer || [];
        if (!offered.length) {
          bench.hidden = true;
          clear(benchList);
          return;
        }
        benchLabel.textContent = COPY.tasks.title;
        benchTitle.textContent = COPY.board.consumersTitle;
        clear(benchList);
        offered.forEach(function (id) {
          benchList.appendChild(readerRow(CONSUMER[id], true));
        });
        bench.hidden = false;
      }

      function point(consumerId, placeId) {
        if (attached[consumerId] !== placeId) {
          delete readConsumers[consumerId];
        }
        attached[consumerId] = placeId;
        selection = { kind: "consumer", id: consumerId, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.board.attached(CONSUMER[consumerId].name,
          PLACE[placeId].name), { immediate: true });
        checkTasks();
        drawFound();
        restore('[data-point="' + consumerId + ">" + placeId + '"]');
      }

      /** The reader list is rebuilt on every change, so put the focus back. */
      function restore(selector) {
        var target = shell.$(selector);
        if (target && target.focus) { target.focus(); }
      }

      /* --- marks -------------------------------------------------------------- */

      function drawMarks() {
        shell.$$("[data-place-row]").forEach(function (item) {
          var mine = selection && selection.kind === "place" &&
            selection.id === item.getAttribute("data-place-row");
          var badge = item.querySelector(".spot__badge");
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
        shell.$$("[data-reader-row]").forEach(function (item) {
          var mine = selection && selection.kind === "consumer" &&
            selection.id === item.getAttribute("data-reader-row");
          var badge = item.querySelector(".reader__badge");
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

      function redraw() {
        drawTimeline();
        drawClock();
        drawChanges();
        drawPlaces();
        drawReaders();
        drawBench();
        drawMarks();
      }

      /* --- selecting ---------------------------------------------------------- */

      function selectPlace(id, source) {
        selection = { kind: "place", id: id, source: source };
        drawTimeline();
        drawMarks();
        drawReadout();
        shell.announce(COPY.announce.selectedPlace(PLACE[id].name,
          COPY.board.holdsLabel + " " + valueAt(id, now)), { immediate: true });
      }

      function selectConsumer(id, source) {
        selection = { kind: "consumer", id: id, source: source };
        drawTimeline();
        drawMarks();
        drawReadout();
        if (source === "learner" && attached[id]) { record(id); }
        shell.announce(COPY.announce.selectedConsumer(CONSUMER[id].name,
          CONSUMER[id].what), { immediate: true });
        checkTasks();
        drawFound();
      }

      /* A reader the learner pointed somewhere and then read for themselves.
         Pointing it somewhere else drops the record. */
      function record(consumerId) {
        var verdict = verdictFor(consumerId);
        var consumer = CONSUMER[consumerId];
        readConsumers[consumerId] = COPY.found.line(
          consumer.name, PLACE[verdict.place].name,
          COPY.readout.needAge(COPY.board.spell(consumer.maxAge)),
          verdictWords(verdict).join("; "));
      }

      function foundLines() {
        return Object.keys(readConsumers).map(function (id) {
          return readConsumers[id];
        });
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

      /* --- the readout -------------------------------------------------------- */

      function drawPlaceReadout(place) {
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = place.name;
        readoutBody.appendChild(p);
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }
        fact(readoutBody, COPY.readout.whatLabel, place.what);
        fact(readoutBody, COPY.readout.howLabel, place.how);
        fact(readoutBody, COPY.readout.fromLabel, place.from
          ? PLACE[place.from].name : COPY.readout.fromSource);
        factList(readoutBody, COPY.readout.lineageLabel, lineageOf(place.id));
        fact(readoutBody, COPY.readout.holdsLabel, valueAt(place.id, now));
        var behind = behindBy(place.id, now);
        fact(readoutBody, COPY.readout.behindLabel, behind
          ? COPY.board.behindBy(COPY.board.spell(behind)) : COPY.board.inLine);
        fact(readoutBody, COPY.readout.refreshedLabel, refreshedWords(place.id));
        fact(readoutBody, COPY.readout.nextLabel, nextWords(place.id));
        fact(readoutBody, COPY.readout.worstLabel,
          COPY.board.spell(worst[place.id]));
        fact(readoutBody, COPY.readout.stableLabel,
          place.stable ? COPY.readout.stableYes : COPY.readout.stableNo);
      }

      function drawConsumerReadout(consumer) {
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = consumer.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.consumerWhatLabel, consumer.what);
        fact(readoutBody, COPY.readout.consumerNeedLabel,
          COPY.readout.needAge(COPY.board.spell(consumer.maxAge)) +
          (consumer.needsStable ? ". " + COPY.readout.needStable : ""));
        fact(readoutBody, COPY.readout.consumerWhyLabel, consumer.why);
        var verdict = verdictFor(consumer.id);
        if (!verdict) {
          fact(readoutBody, COPY.readout.consumerReadsLabel,
            COPY.board.notAttached);
          return;
        }
        fact(readoutBody, COPY.readout.consumerReadsLabel,
          verdict.reads + " — " + PLACE[verdict.place].name);
        fact(readoutBody, COPY.readout.worstLabel,
          COPY.board.spell(verdict.worst));
        var said = [];
        if (verdict.tooOld) { said.push(consumer.harm); }
        if (verdict.moves) { said.push(consumer.harmMoving); }
        if (!said.length) { said.push(COPY.readout.consumerFine); }
        factList(readoutBody, COPY.readout.consumerVerdictLabel, said);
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
        if (selection.kind === "place") {
          drawPlaceReadout(PLACE[selection.id]);
        } else {
          drawConsumerReadout(CONSUMER[selection.id]);
        }
      }

      /* --- the tasks ---------------------------------------------------------- */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown; }
      function offered() { return state().offer || []; }

      function taskSatisfied(task) {
        if (task.kind === "attachedTo") {
          return attached[task.consumer] === task.place;
        }
        if (task.kind === "consumerSound") {
          var verdict = verdictFor(task.consumer);
          return Boolean(verdict && verdict.sound);
        }
        if (task.kind === "attachedAll") {
          return offered().every(function (id) { return attached[id]; });
        }
        if (task.kind === "allSound") {
          return offered().every(function (id) {
            var v = verdictFor(id);
            return v && v.sound;
          });
        }
        if (task.kind === "recorded") { return Boolean(recorded[task.change]); }
        if (task.kind === "differ") {
          return valueAt(task.places[0], now) !== valueAt(task.places[1], now);
        }
        if (task.kind === "differConsumers") {
          var one = attached[task.consumers[0]];
          var two = attached[task.consumers[1]];
          return Boolean(one && two) && valueAt(one, now) !== valueAt(two, now);
        }
        if (task.kind === "readAll") {
          return offered().every(function (id) { return readConsumers[id]; });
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
          if (!done[task.id] && task.kind === "attachedAll") {
            var count = offered().filter(function (id) {
              return attached[id];
            }).length;
            if (count) {
              word.textContent = COPY.tasks.attachedOf(count, offered().length);
            }
          }
          if (!done[task.id] && task.kind === "readAll") {
            var seen = offered().filter(function (id) {
              return readConsumers[id];
            }).length;
            if (seen) {
              word.textContent = COPY.tasks.readOf(seen, offered().length);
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
            block(feedback, task.done, "good");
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

      /* --- the retrieval check ------------------------------------------------- */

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

      /* --- the pieces of a state ----------------------------------------------- */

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

      /* --- the learner's own value ---------------------------------------------- */

      function ownLines() {
        var lines = [];
        COPY.ownWork.fields.forEach(function (field2) {
          var value = (written[field2.id] || "").replace(/\s+/g, " ").trim();
          if (!value) { return; }
          lines.push({ label: field2.label, value: value });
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
        COPY.ownWork.fields.forEach(function (field2) {
          var wrapper = document.createElement("div");
          wrapper.className = "control";
          var label = document.createElement("label");
          label.className = "control__label";
          label.textContent = field2.label;
          var input = document.createElement("input");
          input.type = "text";
          input.className = "control__text";
          input.setAttribute("data-own", field2.id);
          input.id = shell.namespace + "-own-" + field2.id;
          label.setAttribute("for", input.id);
          input.addEventListener("input", function () {
            written[field2.id] = input.value;
            drawOwnWork();
          });
          var mark = document.createElement("span");
          mark.className = "control__state";
          mark.setAttribute("data-own-state", field2.id);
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

      /* --- rendering one state --------------------------------------------------- */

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

        now = current.clock;
        recorded = {};
        (current.recorded || []).forEach(function (id) { recorded[id] = true; });
        attached = {};
        Object.keys(current.attach || {}).forEach(function (id) {
          attached[id] = current.attach[id];
        });
        recomputeWorst();

        if (hasBoard) {
          boardTitle.textContent = COPY.board.title;
          boardNote.textContent = COPY.board.note;
          redraw();
        } else {
          clear(timelineSvg); clear(changesList); clear(placesList);
          clear(readersList); clear(benchList);
          boardTitle.textContent = ""; boardNote.textContent = "";
          placesTitle.textContent = ""; changesTitle.textContent = "";
          changesBlock.hidden = true; readersBlock.hidden = true;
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

      /* --- advancing ------------------------------------------------------------- */

      function runWorked() {
        var current = state();
        shown = true;
        recorded[current.worked.record] = true;
        recomputeWorst();
        now = current.worked.clock;
        selection = { kind: current.worked.select.kind,
          id: current.worked.select.target, source: "worked" };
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

      /* --- the artefact ----------------------------------------------------------- */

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
        if (!lines.length) { parts.push(COPY.artefactNothingRead); }
        push(COPY.artefactReadersHeading, lines);
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactOwnHeading, ownSection());
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "same-data-four-places",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset ------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        selection = null;
        readConsumers = {};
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
