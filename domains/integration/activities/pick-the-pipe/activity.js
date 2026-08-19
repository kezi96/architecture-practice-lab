/* =========================================================================
   Pick the pipe — behaviour
   -------------------------------------------------------------------------
   An eleven-state Guided Technical Apprenticeship. Every learner-facing
   string is in COPY (copy.js); this file decides only what happens when.

   WHY AN EXCHANGE BOARD, AND NOT A DIAGRAM OR A TABLE
   The thing this activity teaches is not a shape and not a comparison. It is
   what happens between two systems OVER TIME: who sends the first message,
   what the sender can do while the exchange is under way, and how many
   messages there are before anything useful has moved. So the representation
   has a time axis and nothing else does the work.

   The board is decided by three properties, each chosen to make one part of
   the argument visible rather than stated:

     LANE ORDER IS THE PUSH/PULL AXIS. The system that holds the information
     is always the left lane and the system that wants it is always the right,
     for every mechanism and every case. So a push starts with an arrow
     pointing right and a pull starts with one pointing left, and the learner
     sees the axis before they are told its name.

     THE WAITING COLUMN IS THE SYNC/ASYNC AXIS, and it is a separate column
     on purpose. It reports one thing: what the system that STARTED the
     exchange can do at the end of each tick. Two axes, two places to look,
     and no coordinate that combines them.

     RUN LENGTH IS THE ARGUMENT ABOUT COST. Polling is ten ticks and three of
     them find nothing. A webhook is four. A nightly file is four ticks
     covering eleven hours. None of that can be asserted honestly in a
     sentence, and none of it needs to be once it has been watched.

   The middle lane appears only for the two mechanisms that put something
   between the systems, so "there is a thing in the middle now" is itself
   visible. The file transfer run is the one that refutes a tidy grid without
   any prose at all: the same run pushes to the folder and pulls out of it.

   NOTHING IS SIMULATED BEYOND THAT. No message is sent, no timing is
   modelled and no volume is measured. A run is a fixed consequence of the
   mechanism, the pair of systems, and whether the far side is answering —
   which is what makes it reproducible and what the recap says.

   AFFORDANCE HONESTY, DESIGNED IN RATHER THAN RETROFITTED. Nothing here is
   ever a disabled control. The far-side switch does not exist until the step
   that opens it, and until then the same setting is shown as a read-only
   value. A choice the learner has already tried stays pressable, because
   running the others afterwards is the point. No control here is ever put
   beyond use; what changes is which controls exist.

   TERMS ARE DEFINED WHERE THEY ARE USED. Eleven of them arrive inside twenty
   minutes, so the teaching panel is rendered through components/term-tip.js:
   a word written [[like this]] in COPY becomes a bold word carrying its
   one-line definition from COPY.glossary, shown on hover, on focus and on
   tap. Only the PANEL is rendered that way — the panel is a separate column
   on a wide screen and sits below the workspace on a narrow one, so a
   definition can never open over the bench the learner is looking at. The
   run, the readings, the requirement and the mechanism tiles are plain text
   for the same reason, and because a tile is already a button and cannot
   contain another one.

   Ids are never used to find anything. The shell renames every id at attach
   time so the activity can appear twice on one page; lookups go through
   shell.$ and data-hook, and the ids this file creates carry shell.namespace
   themselves.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="pick-the-pipe"]', function (shell) {

    var lead = shell.$('[data-hook="lead"]');
    var objectives = shell.$('[data-hook="objectives"]');
    var objectivesTitle = shell.$('[data-hook="objectives-title"]');
    var objectivesLead = shell.$('[data-hook="objectives-lead"]');
    var objectivesList = shell.$('[data-hook="objectives-list"]');
    var need = shell.$('[data-hook="need"]');
    var needTitle = shell.$('[data-hook="need-title"]');
    var needBody = shell.$('[data-hook="need-body"]');
    var exchange = shell.$('[data-hook="exchange"]');
    var farValue = shell.$('[data-hook="far-side-value"]');
    var farValueTitle = shell.$('[data-hook="far-side-value-title"]');
    var farValueTerm = shell.$('[data-hook="far-side-value-term"]');
    var farValueState = shell.$('[data-hook="far-side-value-state"]');
    var farValueNote = shell.$('[data-hook="far-side-value-note"]');
    var farGroup = shell.$('[data-hook="far-side"]');
    var farLegend = shell.$('[data-hook="far-side-legend"]');
    var farNote = shell.$('[data-hook="far-side-note"]');
    var farOptions = shell.$('[data-hook="far-side-options"]');
    var exchangeTitle = shell.$('[data-hook="exchange-title"]');
    var transcriptTitle = shell.$('[data-hook="transcript-title"]');
    var lanes = shell.$('[data-hook="lanes"]');
    var bench = shell.$('[data-hook="bench"]');
    var nodeSource = shell.$('[data-hook="node-source"]');
    var nodeTarget = shell.$('[data-hook="node-target"]');
    var sourceName = shell.$('[data-hook="node-source-name"]');
    var sourceRole = shell.$('[data-hook="node-source-role"]');
    var sourceStatus = shell.$('[data-hook="node-source-status"]');
    var targetName = shell.$('[data-hook="node-target-name"]');
    var targetRole = shell.$('[data-hook="node-target-role"]');
    var targetStatus = shell.$('[data-hook="node-target-status"]');
    var pile = shell.$('[data-hook="pile"]');
    var slot = shell.$('[data-hook="slot"]');
    var bay = shell.$('[data-hook="bay"]');
    var bayName = shell.$('[data-hook="bay-name"]');
    var bayItems = shell.$('[data-hook="bay-items"]');
    var payload = shell.$('[data-hook="payload"]');
    var tray = shell.$('[data-hook="tray"]');
    var trayLabel = shell.$('[data-hook="tray-label"]');
    var trayTiles = shell.$('[data-hook="tray-tiles"]');
    var runButton = shell.$('[data-hook="run-button"]');

    /** Which mechanism is on the bench, or null while the slot is empty. */
    var fitted = null;
    var previous = shell.$('[data-hook="previous"]');
    var runEmpty = shell.$('[data-hook="run-empty"]');
    var run = shell.$('[data-hook="run"]');
    var reading = shell.$('[data-hook="reading"]');
    var runNote = shell.$('[data-hook="run-note"]');
    var signal = shell.$('[data-hook="signal"]');
    var signalText = shell.$('[data-hook="signal-text"]');
    var panelTitle = shell.$('[data-hook="panel-title"]');
    var panelBody = shell.$('[data-hook="panel-body"]');
    var hint = shell.$('[data-hook="hint"]');
    var choices = shell.$('[data-hook="choices"]');
    var feedback = shell.$('[data-hook="feedback"]');
    var principle = shell.$('[data-hook="principle"]');
    var closing = shell.$('[data-hook="closing"]');
    var keyTerms = shell.$('[data-hook="key-terms"]');
    var keyTermsTitle = shell.$('[data-hook="key-terms-title"]');
    var keyTermsList = shell.$('[data-hook="key-terms-list"]');
    var nextLead = shell.$('[data-hook="next-lead"]');
    var recap = shell.$('[data-hook="recap"]');
    var recapTitle = shell.$('[data-hook="recap-title"]');
    var recapItems = shell.$('[data-hook="recap-items"]');
    var quiz = shell.$('[data-hook="quiz"]');
    var quizTitle = shell.$('[data-hook="quiz-title"]');
    var quizLead = shell.$('[data-hook="quiz-lead"]');
    var quizProgress = shell.$('[data-hook="quiz-progress"]');
    var quizStem = shell.$('[data-hook="quiz-stem"]');
    var quizOptions = shell.$('[data-hook="quiz-options"]');
    var quizFeedback = shell.$('[data-hook="quiz-feedback"]');
    var quizNext = shell.$('[data-hook="quiz-next"]');
    var quizBack = shell.$('[data-hook="quiz-back"]');
    var advance = shell.$('[data-hook="advance"]');
    var finishButton = shell.$('[data-hook="finish"]');
    var quickCheckButton = shell.$('[data-hook="quick-check"]');
    var replayButton = shell.$('[data-hook="replay"]');
    var progress = shell.$('[data-hook="progress"]');
    var artefactLead = shell.$('[data-hook="artefact-lead"]');
    var artefactBlock = shell.$("[data-artefact-export]");

    /* The defined terms, bound to this instance so two copies of the
       activity on one page mint different ids for their definitions. */
    var tips = TermTips.forActivity({
      glossary: COPY.glossary,
      namespace: shell.namespace
    });

    /** Milliseconds between ticks, so the order of an exchange is visible.
        Zero when the reader has asked for reduced motion, in which case the
        whole run appears at once and reads identically. */
    var STEP_DELAY = 240;

    var ANSWERING = "answering";
    var NOT_ANSWERING = "notAnswering";

    var index = 0;
    var far = ANSWERING;
    var settled = {};       // requirement id -> the pattern the learner chose
    var completed = {};     // state index -> this state has been finished once
    var quizAt = 0;         // the question the quick check is showing
    var counted = {};       // this state: pattern id -> run that counts
    var lastSummary = null; // the run before this one, for the previous line
    var buttons = {};       // this state: pattern id -> its control
    var running = false;
    var timer = null;

    /* --- looking things up ------------------------------------------------ */

    function pattern(id) {
      var found = null;
      COPY.patterns.forEach(function (each) {
        if (each.id === id) { found = each; }
      });
      return found;
    }

    function patternName(id) {
      var found = pattern(id);
      return found ? found.name : id;
    }

    function requirement(id) {
      var found = null;
      COPY.requirements.forEach(function (each) {
        if (each.id === id) { found = each; }
      });
      return found;
    }

    function state() { return COPY.states[index]; }

    /** Whether a state puts any mechanism in front of the learner. */
    function offersMechanisms(current) {
      return Boolean(current.offers || current.demos || current.requirement);
    }

    function finished() { return index >= COPY.states.length - 1; }

    /** The pair of systems and the payload the current state is about. */
    function context() {
      var current = state();
      if (current.requirement) { return requirement(current.requirement); }
      if (current.case) { return COPY.cases[current.case]; }
      return null;
    }

    /** The script for one mechanism, in this context, with the far side in
        whichever state the learner has it. Request and response has two
        variants and the case decides which: when the asker wants something it
        is a pull, and when the holder submits something it is a push. */
    function script(patternId, ctx) {
      var entry = COPY.runs[patternId];
      if (entry.ask || entry.send) {
        entry = ctx.initiator === "source" ? entry.send : entry.ask;
      }
      return far === ANSWERING ? entry.available : entry.unavailable;
    }

    /* --- small DOM helpers ------------------------------------------------ */

    function clear(node) {
      while (node.firstChild) { node.removeChild(node.firstChild); }
    }

    /** Plain paragraphs, for the workspace: the requirement the learner is
        reading while they work. No defined terms here, so nothing can ever
        open a definition over the bench. */
    function paragraphs(node, lines) {
      clear(node);
      lines.forEach(function (line) {
        var paragraph = document.createElement("p");
        paragraph.textContent = line;
        node.appendChild(paragraph);
      });
    }

    /** The glossary keys whose definition is already visible under the
        workbench on THIS state. A term in that list is written into the panel
        as bold text with nothing attached, so no definition is ever on screen
        twice; a term taught on an earlier state keeps its reminder. */
    function defined() {
      var current = state();
      return (current.keyTerms || []).map(function (each) {
        return each.key;
      });
    }

    /** Paragraphs in the TEACHING PANEL, where [[term]] markers are honoured.
        Text with no marker in it costs nothing extra. */
    function taught(node, lines) {
      clear(node);
      var shown = defined();
      lines.forEach(function (line) {
        var paragraph = document.createElement("p");
        tips.write(paragraph, line, shown);
        node.appendChild(paragraph);
      });
    }

    /** @param {string} [tail] one extra paragraph, added after the body —
        what is still to be run, on a step waiting for more than one thing. */
    function block(node, content, tone, tail) {
      clear(node);
      if (tone) { node.setAttribute("data-tone", tone); }
      else { node.removeAttribute("data-tone"); }

      var shown = defined();
      if (content.cue) {
        var verdict = document.createElement("p");
        verdict.className = "feedback__verdict";
        tips.write(verdict, content.cue, shown);
        node.appendChild(verdict);
      }
      content.body.forEach(function (line) {
        var paragraph = document.createElement("p");
        tips.write(paragraph, line, shown);
        node.appendChild(paragraph);
      });
      if (tail) {
        var remaining = document.createElement("p");
        remaining.className = "feedback__remaining";
        tips.write(remaining, tail, shown);
        node.appendChild(remaining);
      }
      node.hidden = false;
    }

    function span(parent, className, text) {
      var node = document.createElement("span");
      node.className = className;
      node.textContent = text;
      parent.appendChild(node);
      return node;
    }

    function pair(list, term, meaning) {
      var name = document.createElement("dt");
      var value = document.createElement("dd");
      name.textContent = term;
      value.textContent = meaning;
      list.appendChild(name);
      list.appendChild(value);
    }

    /* --- the lanes --------------------------------------------------------
       Left holds the information, right needs it, and the middle exists only
       while a mechanism that puts something between them is on screen. */

    function drawLanes(withMiddle) {
      var ctx = context();
      clear(lanes);
      if (!ctx) { return; }

      var keys = withMiddle ? LANES : ["source", "target"];
      keys.forEach(function (key) {
        var lane = document.createElement("li");
        lane.className = "lane";
        lane.setAttribute("data-lane", key);
        span(lane, "lane__name", ctx[key]);
        span(lane, "lane__role", ctx[key + "Role"]);
        lanes.appendChild(lane);
      });
    }

    function usesMiddle(entry) {
      var found = false;
      entry.ticks.forEach(function (tick) {
        if (tick.by === "middle" || tick.to === "middle") { found = true; }
      });
      return found;
    }

    /* --- the bench --------------------------------------------------------
       The spatial half of the workspace. It shows the same ticks the
       transcript lists, as movement: a token that travels between two systems
       and sometimes stops in the space between them, and a status on each
       system saying what it can do while that happens.

       WHY MOVEMENT AND NOT MORE WORDS. Every concept here is about time and
       direction — who starts, who waits, what accumulates, what is still
       sitting somewhere unprocessed. Those are the properties prose is worst
       at and a moving token is best at. See "Interaction variety" in the
       standard: a dynamic concept usually wants a dynamic representation.

       It is aria-hidden throughout, and it never carries anything the
       transcript does not also say in reading order. Under reduced motion the
       token does not slide — it appears at each position in turn, and the
       statuses and the transcript still change in sequence, so the causal
       order survives without any animation at all. */

    var POSITIONS = { source: 0, middle: 1, target: 2 };

    function benchWords() { return COPY.bench; }

    function resetBench() {
      var ctx = context();
      fitted = null;
      payload.hidden = true;
      payload.removeAttribute("data-at");
      payload.textContent = "";
      bay.hidden = true;
      clear(bayItems);
      clear(pile);
      pile.removeAttribute("data-count");
      /* Truthful before Start: no mechanism exists yet to press or drop. */
      slot.textContent = offersMechanisms(state())
        ? benchWords().slotEmpty : benchWords().slotBeforeStart;
      slot.removeAttribute("data-fitted");
      // Nothing in the channel, so nothing to run. Hidden, never disabled.
      runButton.hidden = true;
      shell.$$("[data-choice]", trayTiles).forEach(function (tile) {
        tile.setAttribute("aria-pressed", "false");
      });
      [nodeSource, nodeTarget].forEach(function (node) {
        node.removeAttribute("data-state");
        node.removeAttribute("data-busy");
      });
      if (!ctx) { return; }
      sourceName.textContent = ctx.source;
      sourceRole.textContent = ctx.sourceRole;
      targetName.textContent = ctx.target;
      targetRole.textContent = ctx.targetRole;
      sourceStatus.textContent = benchWords().idle;
      targetStatus.textContent =
        far === NOT_ANSWERING ? benchWords().silent : benchWords().idle;
      nodeTarget.setAttribute("data-state",
        far === NOT_ANSWERING ? "silent" : "idle");
    }

    /** Put a mechanism on the bench. The slot names it; the bay appears for
        the two mechanisms that put something between the systems. */
    function fit(patternId, options) {
      fitted = patternId;
      slot.textContent = patternName(patternId);
      slot.setAttribute("data-fitted", patternId);

      var name = benchWords().bay[patternId];
      if (name) {
        bayName.textContent = name;
        bay.hidden = false;
      } else {
        bay.hidden = true;
      }

      runButton.hidden = false;
      runButton.textContent = benchWords().run(patternName(patternId));
      shell.$$("[data-choice]", trayTiles).forEach(function (tile) {
        tile.setAttribute("aria-pressed",
          tile.getAttribute("data-choice") === patternId ? "true" : "false");
      });
      /* Silent when a run is fitting it on the way past: the run announces
         what it did, and two immediate messages in one tick means a screen
         reader only ever hears the second. */
      if (!(options && options.silent)) {
        shell.announce(COPY.announce.fitted(patternName(patternId)));
      }
    }

    /** One tick, as movement. Called beside drawTick, from the same clock. */
    function benchTick(tick, ctx, patternId) {
      var words = benchWords();

      if (tick.mark === "change") {
        nodeSource.setAttribute("data-state", "changed");
        sourceStatus.textContent = words.changed;
      }

      if (tick.by && !tick.to) {
        var acting = tick.by === "target" ? nodeTarget : nodeSource;
        acting.setAttribute("data-busy", "true");
        window.setTimeout(function () {
          acting.removeAttribute("data-busy");
        }, 260);
        // pat-file writes its records before anything moves: show them pile up.
        if (patternId === "pat-file" && tick.by === "source" && !tick.mark) {
          growPile(ctx);
        }
      }

      if (tick.by && tick.to) {
        payload.hidden = false;
        payload.textContent = words.token[patternId] || words.token["pat-rest"];
        payload.setAttribute("data-at", tick.by);
        payload.setAttribute("data-flow",
          POSITIONS[tick.to] > POSITIONS[tick.by] ? "forward" : "back");
        // A frame at the origin, then the destination, so the browser has two
        // positions to interpolate between rather than one.
        window.setTimeout(function () {
          payload.setAttribute("data-at", tick.to);
        }, 20);

        if (tick.to === "middle") { window.setTimeout(hold, 340); }
        if (tick.by === "middle" && tick.to === "target") { release(); }
        if (tick.by === "target" && tick.to === "middle") {
          window.setTimeout(release, 340);
        }
      }

      // The initiator's status is the sync/async axis, and it is a word.
      if (tick.wait === true || tick.wait === false) {
        var starter = startedBy(ctx);
        starter.node.setAttribute("data-state", tick.wait ? "waiting" : "carrying");
        starter.status.textContent =
          tick.wait ? COPY.runStates.waiting : COPY.runStates.carrying;
      }
    }

    /** Which system started this exchange — the one whose waiting matters. */
    function startedBy() {
      var entry = fitted ? script(fitted, context()) : null;
      var first = entry && entry.ticks.length ? entry.ticks[0] : null;
      var key = first && first.by === "target" ? "target" : "source";
      return key === "target"
        ? { node: nodeTarget, status: targetStatus }
        : { node: nodeSource, status: sourceStatus };
    }

    /** A message arrives in the space between the systems and stays there. */
    function hold() {
      var item = document.createElement("span");
      item.className = "bench__held";
      item.textContent = benchWords().token[fitted] || "";
      bayItems.appendChild(item);
      bay.setAttribute("data-holding", "true");
      payload.hidden = true;
    }

    /** Something takes it out again. */
    function release() {
      if (bayItems.firstChild) { bayItems.removeChild(bayItems.firstChild); }
      if (!bayItems.firstChild) { bay.removeAttribute("data-holding"); }
    }

    function growPile(ctx) {
      var count = Number(pile.getAttribute("data-count") || 0);
      for (var i = 0; i < 6; i += 1) {
        var record = document.createElement("span");
        record.className = "bench__record";
        pile.appendChild(record);
      }
      count += 6;
      pile.setAttribute("data-count", count);
      var note = shell.$$(".bench__pile-note", pile)[0];
      if (!note) {
        note = document.createElement("span");
        note.className = "bench__pile-note";
        pile.appendChild(note);
      }
      note.textContent = ctx.rows || benchWords().pileNote(count);
    }

    /* --- the tray ---------------------------------------------------------
       One tile per mechanism the step offers. Each tile is a real button, so
       the keyboard route is to press it — no dragging is required of anyone.
       Pointer users may also drag a tile into the channel, which is the
       spatial affordance; nothing depends on where it is dropped. */

    function buildTray(current, offered) {
      clear(trayTiles);
      trayLabel.textContent = benchWords().trayLabel(current.runKind);
      runButton.hidden = true;

      offered.forEach(function (id) {
        var each = pattern(id);
        var tile = document.createElement("button");
        tile.type = "button";
        tile.className = "tile";
        /* Still `data-choice`: the tile is the control that chooses this
           mechanism, which is what the attribute has always meant. Only where
           it sits and what pressing it does have changed. */
        tile.setAttribute("data-choice", id);
        tile.setAttribute("aria-pressed", "false");
        tile.setAttribute("draggable", "true");

        if (current.runKind === "choose") {
          span(tile, "tile__name", each.name);
          span(tile, "tile__what", each.what);
        } else {
          span(tile, "tile__name", current.runKind === "demo"
            ? COPY.labels.demo(each.name) : COPY.labels.run(each.name));
        }

        tile.addEventListener("click", function () { fit(id); });
        tile.addEventListener("dragstart", function (event) {
          if (event.dataTransfer) {
            event.dataTransfer.setData("text/plain", id);
            event.dataTransfer.effectAllowed = "copy";
          }
          tile.setAttribute("data-dragging", "true");
        });
        tile.addEventListener("dragend", function () {
          tile.removeAttribute("data-dragging");
        });

        trayTiles.appendChild(tile);
        buttons[id] = tile;
      });

      tray.hidden = offered.length === 0;
    }

    slot.addEventListener("dragover", function (event) {
      event.preventDefault();
      slot.setAttribute("data-over", "true");
    });
    slot.addEventListener("dragleave", function () {
      slot.removeAttribute("data-over");
    });
    slot.addEventListener("drop", function (event) {
      event.preventDefault();
      slot.removeAttribute("data-over");
      var id = event.dataTransfer && event.dataTransfer.getData("text/plain");
      if (id && buttons[id]) { fit(id); }
    });

    runButton.addEventListener("click", function () {
      if (fitted) { runPattern(fitted); }
    });

    /* --- one tick ---------------------------------------------------------
       Clock, who acted, which way the message went, what it was, and what the
       system that started the exchange can do at the end of it. Every one of
       those is text; the alignment and the rule beside it repeat what the
       words already say. */

    function drawTick(tick, ctx) {
      var row = document.createElement("li");
      row.className = "run__tick";
      row.setAttribute("data-by", tick.by || "none");
      if (tick.mark) { row.setAttribute("data-mark", tick.mark); }

      span(row, "run__clock", tick.clock);

      var actor = document.createElement("span");
      actor.className = "run__actor";
      if (tick.by) {
        span(actor, "run__from", ctx[tick.by]);
        if (tick.to) {
          var forward = LANES.indexOf(tick.to) > LANES.indexOf(tick.by);
          var glyph = span(actor, "run__arrow", forward ? "→" : "←");
          glyph.setAttribute("aria-hidden", "true");
          span(actor, "visually-hidden",
            " " + (forward ? COPY.directions.forward : COPY.directions.back) + " ");
          span(actor, "run__to", ctx[tick.to]);
          row.setAttribute("data-flow", forward ? "forward" : "back");
        }
      } else if (tick.mark) {
        span(actor, "run__from", COPY.changeLabel);
      }
      row.appendChild(actor);

      span(row, "run__event", tick.text(ctx));

      if (tick.wait === true || tick.wait === false) {
        var word = tick.wait ? COPY.runStates.waiting : COPY.runStates.carrying;
        var cell = span(row, "run__wait", word);
        cell.setAttribute("data-wait", tick.wait ? "waiting" : "carrying");
      }

      run.appendChild(row);
    }

    function drawReading(entry, ctx) {
      clear(reading);
      pair(reading, COPY.readingLabels.starts, entry.reading.starts(ctx));
      pair(reading, COPY.readingLabels.waits, entry.reading.waits(ctx));
      pair(reading, COPY.readingLabels.note, entry.reading.note(ctx));
      reading.hidden = false;
    }

    /* --- running a mechanism ---------------------------------------------- */

    function stopClock() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    /* A press while a run is under way replaces it rather than being ignored.
       A control that silently does nothing is a control the learner cannot
       tell apart from a broken one. */
    function runPattern(patternId) {
      var ctx = context();
      if (!ctx) { return; }

      stopClock();
      running = true;

      var entry = script(patternId, ctx);

      if (lastSummary) {
        previous.textContent = lastSummary;
        previous.hidden = false;
      }

      clear(run);
      reading.hidden = true;
      runEmpty.hidden = true;
      drawLanes(usesMiddle(entry));

      /* The bench starts each run from the same place, so two runs of the
         same mechanism look the same and two runs of different ones can be
         compared. Fitting it first also means the token knows what it is. */
      resetBench();
      fit(patternId, { silent: true });
      runButton.textContent = benchWords().runAgain(patternName(patternId));

      var delay = shell.prefersReducedMotion() ? 0 : STEP_DELAY;
      if (!delay) {
        /* Reduced motion: no sliding, but the same sequence. Each tick still
           lands in order, the statuses still change, and the transcript still
           fills in — the causal order is in the order of events, not in the
           travel between them. */
        entry.ticks.forEach(function (tick) {
          drawTick(tick, ctx);
          benchTick(tick, ctx, patternId);
        });
        finishRun(patternId, entry, ctx);
        return;
      }
      step(patternId, entry, ctx, 0);
    }

    function step(patternId, entry, ctx, at) {
      drawTick(entry.ticks[at], ctx);
      benchTick(entry.ticks[at], ctx, patternId);
      if (at + 1 >= entry.ticks.length) {
        finishRun(patternId, entry, ctx);
        return;
      }
      timer = window.setTimeout(nextTick(patternId, entry, ctx, at + 1),
        STEP_DELAY);
    }

    /** A closure per scheduled tick, so the loop variable cannot move under
        the timer. ES5 has no block scope. */
    function nextTick(patternId, entry, ctx, at) {
      return function () { step(patternId, entry, ctx, at); };
    }

    function finishRun(patternId, entry, ctx) {
      running = false;
      timer = null;
      drawReading(entry, ctx);
      lastSummary = COPY.previousLine(patternName(patternId), entry.summary);
      shell.announce(
        COPY.announce.ran(patternName(patternId), entry.summary) + " " +
        COPY.announce.reading(entry.reading.starts(ctx), entry.reading.waits(ctx)),
        { immediate: true });
      judge(patternId);
    }

    /* --- what a run means for this state ---------------------------------- */

    function wanted(current, patternId) {
      if (!current.demos) { return false; }
      return current.demos.indexOf(patternId) !== -1;
    }

    function allCounted(current) {
      var done = true;
      current.demos.forEach(function (id) {
        if (!counted[id]) { done = false; }
      });
      return done;
    }

    /** The demonstrations this step still wants, by name.

        This exists because of a real defect. The instruction to run the
        second worked example used to be the last sentence of ONE of the two
        feedback blocks, so a learner who happened to run the other one first
        was told nothing, saw no continue control, and read a paragraph that
        ended like a conclusion. The step looked finished when it was half
        done. Naming what is left, on whichever one was run first, is the
        fix — and it cannot rot, because it is derived from `demos` rather
        than written into a sentence. */
    function remaining(current) {
      var left = [];
      current.demos.forEach(function (id) {
        if (!counted[id]) { left.push(patternName(id)); }
      });
      return left;
    }

    function judge(patternId) {
      var current = state();

      if (current.demos) {
        if (!wanted(current, patternId)) {
          block(feedback, COPY.offTarget, "caution");
          return;
        }
        if (current.requireOutage && far !== NOT_ANSWERING) {
          block(feedback, current.offOutage, "caution");
          return;
        }
        counted[patternId] = true;
        mark(patternId, "ran");
        var left = remaining(current);
        block(feedback, current.demoFeedback[patternId], "good",
          left.length ? COPY.stillToRun(left.join(", ")) : null);
        if (allCounted(current)) {
          block(principle, current.complete || current.principle, null);
          offerNext();
        }
        return;
      }

      if (!current.requirement) { return; }

      var need = requirement(current.requirement);
      var fits = patternId === need.fits;
      mark(patternId, fits ? "fits" : "tried");

      /* Announced without the [[…]] markers: a live region takes text, and a
         definition a learner can open is not something to read out at them. */
      if (fits) {
        settled[need.id] = patternId;
        block(feedback, need.onFit, "good");
        shell.announce(TermTips.plain(
          COPY.announce.answered(need.onFit.cue, need.onFit.body[0])),
          { immediate: true });
        offerNext();
      } else {
        block(feedback, need.onMiss[patternId], "warn");
        shell.announce(TermTips.plain(
          COPY.announce.answered(need.onMiss[patternId].cue,
            need.onMiss[patternId].body[0])),
          { immediate: true });
      }
    }

    /* The mark on a choice that has been run: a glyph anyone can see, plus
       its text equivalent for anyone who cannot, plus the feedback below
       saying the same thing in a sentence. Nothing is taken out of play —
       every choice stays pressable, because running the others after settling
       is how a learner checks the answer they were given. */
    function mark(patternId, kind) {
      var button = buttons[patternId];
      if (!button) { return; }
      var existing = shell.$(".choice__mark", button);
      if (existing) { button.removeChild(existing); }
      var label = shell.$(".choice__mark-label", button);
      if (label) { button.removeChild(label); }

      var detail = COPY.choiceMarks[kind];
      button.setAttribute("data-state", kind);

      var glyph = document.createElement("span");
      glyph.className = "choice__mark";
      glyph.setAttribute("aria-hidden", "true");
      glyph.textContent = detail.glyph;
      button.appendChild(glyph);

      var hidden = document.createElement("span");
      hidden.className = "choice__mark-label visually-hidden";
      hidden.textContent = " " + detail.label;
      button.appendChild(hidden);
    }

    /* --- the controls -----------------------------------------------------
       One button per mechanism this state offers. A demonstration says it is
       one; a run the learner sets up says that instead; a choice carries the
       mechanism's name and one line saying what it IS. What it DOES is only
       ever shown by pressing it. */

    function renderChoices(current) {
      buttons = {};
      clear(choices);

      /* `offers` is what the learner may run; `demos` is what this step is
         waiting for. They differ at the outage step, where every mechanism is
         runnable — a step about what an outage does to each one has to let
         the learner see each one — and only two of them carry the step. */
      var offered = current.offers ? current.offers
        : current.demos ? current.demos
          : current.requirement ? requirement(current.requirement).choices
            : [];

      /* The mechanisms moved out of the panel and onto the bench, as tiles
         the learner fits into the channel. Choosing one and running it are
         now two acts rather than one: you put a mechanism between two
         systems, look at it, and then run it. That is the difference between
         answering a question and building something. */
      buildTray(current, offered);
    }

    /* --- the far side -----------------------------------------------------
       Two real radios in a real fieldset, built once and shown only from the
       state that hands them over. Before that the same setting is a read-only
       value, because a control the learner cannot move reads as a fault. */

    function buildFarSide() {
      farValueTerm.textContent = COPY.farSide.valueTerm;
      farValueNote.textContent = COPY.farSide.valueNote;
      farNote.textContent = COPY.farSide.note;
      clear(farOptions);

      [[ANSWERING, COPY.farSide.answering],
       [NOT_ANSWERING, COPY.farSide.notAnswering]].forEach(function (option) {
        var wrapper = document.createElement("label");
        wrapper.className = "control--choice";

        var input = document.createElement("input");
        input.type = "radio";
        input.setAttribute("data-far", option[0]);
        /* The shell renames the ids that were in the markup when it attached.
           These are created afterwards, so they carry the namespace
           themselves — and so does the radio group's name, or two copies on
           one page would share one group. */
        input.id = shell.namespace + "-far-" + option[0];
        input.name = shell.namespace + "-far-side";
        input.value = option[0];
        input.checked = option[0] === far;
        input.addEventListener("change", function () {
          far = option[0];
          shell.announce(COPY.announce.farSide(option[1]));
        });

        wrapper.setAttribute("for", input.id);
        wrapper.appendChild(input);
        span(wrapper, "control--choice__text", option[1]);
        farOptions.appendChild(wrapper);
      });
    }

    function syncFarSide() {
      shell.$$("[data-far]", farOptions).forEach(function (input) {
        input.checked = input.getAttribute("data-far") === far;
      });
      farValueState.textContent = far === ANSWERING
        ? COPY.farSide.answering : COPY.farSide.notAnswering;
      /* Both forms name the system on the right of the exchange, which is
         the one the bench marks Not answering, so the box is never about an
         abstraction called "the other end". */
      var ctx = context();
      farLegend.textContent = ctx ? COPY.farSide.legend(ctx) : "";
      farValueTitle.textContent = ctx ? COPY.farSide.valueTitle(ctx) : "";
    }

    /* --- key terms, under the workbench -----------------------------------
       The visual demonstrates the behaviour; this names it and defines it, in
       the fewest words that are still true. Only the terms the CURRENT
       interaction needs: a state that introduces a concept carries them, a
       state that practises one carries none. That is the same rule that
       decides whether a state carries a signal, and it is what keeps this
       from becoming a glossary wall.

       A definition here may be written for this pair of systems — "the
       notification service checks the customer platform again and again" —
       or left to the general one in COPY.glossary where naming the systems
       would add nothing. */

    function renderKeyTerms(current) {
      clear(keyTermsList);
      var wanted = current.keyTerms || [];
      if (!wanted.length) {
        keyTerms.hidden = true;
        return;
      }
      keyTermsTitle.textContent = COPY.keyTermsTitle;
      wanted.forEach(function (each) {
        var entry = COPY.glossary[each.key];
        var item = document.createElement("div");
        item.className = "key-terms__item";
        var name = document.createElement("dt");
        name.textContent = entry ? entry.term : each.key;
        var meaning = document.createElement("dd");
        meaning.textContent = each.definition ||
          (entry ? entry.definition : "");
        item.appendChild(name);
        item.appendChild(meaning);
        keyTermsList.appendChild(item);
      });
      keyTerms.hidden = false;
    }

    /* --- the recap, and the quick check ------------------------------------
       The recap is the one state with no pair of systems, so the workspace
       column is free. It carries the six mechanisms, one line each, saying
       what the learner WATCHED rather than defining the term again — the
       general "what it is for" line is what the exported note carries,
       because a note taken away has to stand on its own and this does not.

       The quick check opens in the same column, replacing that list. Five
       questions, one at a time, and nothing is counted: there is no score,
       no total and no badge, because a number changes what the learner is
       answering for. Every option is answered with one technical sentence,
       which is the same rule the activity's own feedback follows. */

    function renderRecap(current) {
      if (!current.recapPatterns) {
        recap.hidden = true;
        clear(recapItems);
        return;
      }
      recapTitle.textContent = COPY.recapMechanismsTitle;
      clear(recapItems);
      COPY.recapMechanisms.forEach(function (each) {
        var row = document.createElement("li");
        var name = document.createElement("strong");
        name.className = "recap-list__name";
        name.textContent = patternName(each.id);
        row.appendChild(name);
        var saw = document.createElement("span");
        saw.className = "recap-list__saw";
        tips.write(saw, " — " + each.saw, defined());
        row.appendChild(saw);
        recapItems.appendChild(row);
      });
      recap.hidden = false;
    }

    function question() { return COPY.quickCheck.questions[quizAt]; }

    function openQuickCheck() {
      quizAt = 0;
      quizTitle.textContent = COPY.quickCheck.title;
      quizLead.textContent = COPY.quickCheck.lead;
      recap.hidden = true;
      quiz.hidden = false;
      quizBack.textContent = COPY.quickCheck.backLabel;
      drawQuestion();
      shell.announce(COPY.announce.quickCheckOpened, { immediate: true });
      quizTitle.focus();
    }

    function closeQuickCheck() {
      quiz.hidden = true;
      recap.hidden = false;
      quickCheckButton.focus();
    }

    function drawQuestion() {
      var current = question();
      quizProgress.textContent =
        COPY.quickCheck.progress(quizAt + 1, COPY.quickCheck.questions.length);
      quizStem.textContent = current.stem;
      clear(quizFeedback);
      quizFeedback.hidden = true;
      quizNext.hidden = true;
      clear(quizOptions);

      current.options.forEach(function (option, at) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "quiz__option";
        button.setAttribute("data-option", String(at));
        button.textContent = option.text;
        button.addEventListener("click", function () { answer(option); });
        quizOptions.appendChild(button);
      });
    }

    /* Nothing is tallied. The option is marked so the learner can see what
       they pressed, the reason is given in one sentence, and every option
       stays pressable so the others can be read as well. */
    function answer(chosen) {
      shell.$$("[data-option]", quizOptions).forEach(function (button) {
        var at = Number(button.getAttribute("data-option"));
        var option = question().options[at];
        if (option !== chosen) { return; }
        button.setAttribute("data-state", option.fits ? "fits" : "tried");
      });
      block(quizFeedback, { cue: null, body: [chosen.why] },
        chosen.fits ? "good" : "warn");
      shell.announce(chosen.why, { immediate: true });

      if (quizAt + 1 < COPY.quickCheck.questions.length) {
        quizNext.textContent = COPY.quickCheck.nextLabel;
        quizNext.hidden = false;
      } else {
        block(quizFeedback, {
          cue: COPY.quickCheck.doneCue,
          body: [chosen.why, COPY.quickCheck.done]
        }, chosen.fits ? "good" : "warn");
      }
    }

    quizNext.addEventListener("click", function () {
      if (quizAt + 1 >= COPY.quickCheck.questions.length) { return; }
      quizAt += 1;
      drawQuestion();
      quizTitle.focus();
    });

    quizBack.addEventListener("click", closeQuickCheck);
    quickCheckButton.addEventListener("click", openQuickCheck);

    /* Back into the activity, without clearing anything. Every settled
       requirement, the far-side setting and the record of which states have
       been completed all survive — so the learner can watch a mechanism
       again and walk forward to the recap in a few presses. */
    replayButton.addEventListener("click", function () {
      var target = replayIndex();
      if (target === -1) { return; }
      quiz.hidden = true;
      index = target;
      render();
      shell.announce(COPY.announce.replayed(COPY.states[target].title),
        { immediate: true });
    });

    function replayIndex() {
      var at = -1;
      COPY.states.forEach(function (each, position) {
        if (at === -1 && each.replayTarget) { at = position; }
      });
      return at;
    }

    /* Finish is the completion of the activity, and what completes it is the
       note. So it says so and moves the learner to it, rather than being a
       control that congratulates and does nothing. */
    finishButton.addEventListener("click", function () {
      block(principle, COPY.finished, "good");
      shell.announce(COPY.announce.exportReady, { immediate: true });
      artefactBlock.setAttribute("tabindex", "-1");
      artefactBlock.focus();
    });

    /* --- the objectives, stated once -------------------------------------- */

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

    /* --- rendering one state ---------------------------------------------- */

    /* Present throughout so the learner can see where this is going, quiet
       until the recap makes taking the note away the remaining step. */
    function markArtefactPhase() {
      var ready = finished();
      artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
      artefactLead.textContent =
        ready ? COPY.artefactLead : COPY.artefactLeadPending;
    }

    function render(options) {
      var current = state();
      var ctx = context();
      var focusPanel = !(options && options.silent);

      if (current.signal) {
        signalText.textContent = current.signal;
        signal.hidden = false;
      } else {
        signal.hidden = true;
      }

      panelTitle.textContent = current.title;
      taught(panelBody, current.body);

      if (current.hint) {
        hint.textContent = current.hint;
        hint.hidden = false;
      } else {
        hint.hidden = true;
      }

      /* Emptied, not merely hidden. A hidden block still holding the last
         step's sentences is a page that has not really gone back. */
      clear(feedback);
      feedback.hidden = true;
      clear(principle);
      principle.hidden = true;
      clear(closing);
      closing.hidden = true;
      counted = {};
      buttons = {};
      clear(choices);
      /* And the tray, which only buildTray used to empty — so a state that
         offers no mechanisms at all, the recap, was still carrying the
         previous step's six tiles inside a hidden container. They could not
         be seen or focused, but the page said six mechanisms were on offer
         when none were, and anything reading the document believed it. */
      clear(trayTiles);

      /* A new pair of systems, so a run from the previous step is no longer
         a comparison. The board goes back to empty. */
      stopClock();
      running = false;
      clear(run);
      clear(reading);
      reading.hidden = true;
      previous.textContent = "";
      previous.hidden = true;
      lastSummary = null;
      runEmpty.hidden = false;
      runEmpty.textContent = COPY.runEmpty;

      /* The recap is about nothing in particular, so it carries no pair of
         systems and no board. Hidden, rather than left showing the last pair
         the learner worked on. */
      need.hidden = !ctx;
      exchange.hidden = !ctx;
      if (ctx) {
        needTitle.textContent = ctx.needLabel;
        paragraphs(needBody, ctx.brief);
      }
      drawLanes(false);

      /* Every state starts with an empty channel. A mechanism left fitted
         from the previous step would answer the next question before it was
         asked. */
      resetBench();
      /* Hidden until buildTray has tiles to put in it. A state that offers no
         mechanisms, the first, must not show an empty tray with a label. */
      tray.hidden = true;

      exchangeTitle.textContent = COPY.exchangeTitle;
      transcriptTitle.textContent = COPY.transcriptTitle;
      runNote.textContent = COPY.runNote;

      /* THE SWITCH BELONGS TO ONE STEP, AND SO DOES THE SETTING.
         ---------------------------------------------------------------
         It used to open at the outage step and stay open for the rest of the
         activity, which was wrong twice over. A control on screen during the
         six requirements implies those requirements are about an outage,
         and they are not. Worse, the SETTING stayed in effect: a learner who
         left it on Not answering got the unavailable variant of every run
         afterwards, with feedback written for the available one and no
         visible cause.

         So the state that teaches the outage owns both. Anywhere else the
         control is absent — not greyed out — and the setting is back to
         Answering, which is what every other step's copy describes. Coming
         back to the step brings the control back with it.

         Before that step the same setting is still shown as a read-only
         VALUE, because the worked examples there only make sense if the
         learner knows the other system is answering. After it there is
         nothing to say, so nothing is said. See "Affordance honesty" in
         docs/interactive-learning-standard.md. */
      var ownsFarSide = Boolean(current.farSide);
      if (!ownsFarSide) { far = ANSWERING; }
      farGroup.hidden = !ownsFarSide || !ctx;
      farValue.hidden = ownsFarSide || !ctx ||
        (openFrom() !== -1 && index > openFrom());
      syncFarSide();

      if (current.demos || current.requirement) { renderChoices(current); }

      /* The six mechanisms moved out of the panel and into the workspace
         column, which the recap leaves empty. Two columns, and neither
         repeats the other. */
      renderRecap(current);
      quiz.hidden = true;

      /* Three controls, and only at the recap. Finish is the completion;
         the other two are ways back in. */
      var atRecap = Boolean(current.recapPatterns);
      finishButton.hidden = !atRecap;
      quickCheckButton.hidden = !atRecap;
      replayButton.hidden = !atRecap || replayIndex() === -1;
      if (atRecap) {
        finishButton.textContent = COPY.finishRecapLabel;
        quickCheckButton.textContent = COPY.quickCheckLabel;
        replayButton.textContent = COPY.replayLabel;
      }

      renderKeyTerms(current);

      // A state with something still to do has no advance control until it is
      // done. Only a state with its own action shows one straight away.
      advance.hidden = !current.action;
      if (current.action) { advance.textContent = current.action; }
      /* Named only when a step has just been COMPLETED — see offerNext. On a
         state that opens with its own action there is nothing behind the
         learner yet, so there is nothing to report as finished. */
      nextLead.hidden = true;
      nextLead.textContent = "";

      if (current.closing) {
        taught(closing, current.closing);
        closing.hidden = false;
      }

      /* Re-entering a settled requirement — after a reset of the panel, or by
         a second pass — must not hide the work that was already done. */
      if (current.requirement && settled[current.requirement]) {
        mark(settled[current.requirement], "fits");
        offerNext();
      }

      /* And a state the learner has already finished once offers its route
         onward straight away. That is what makes "Run another mechanism"
         safe: they go back, watch whatever they wanted to watch, and walk
         forward again without having to redo work they have already done. */
      if (completed[index]) { offerNext(); }

      progress.textContent = COPY.progress(index + 1, COPY.states.length);
      markArtefactPhase();

      if (focusPanel) { panelTitle.focus(); }
    }

    /** The index of the state that hands the far-side switch over. */
    function openFrom() {
      var at = -1;
      COPY.states.forEach(function (each, position) {
        if (at === -1 && each.farSide) { at = position; }
      });
      return at;
    }

    /* "Continue" on the last teaching state implies another one is coming.
       The control that leads into the recap says Finish instead.

       And the line above it NAMES the state this leads to. A learner who has
       just watched two worked examples and been given a two-paragraph
       principle has every reason to think that was the activity; a control
       labelled "Continue" answers what to press, not whether there is more.
       Saying "Step complete. Next: Does the order service have to wait?"
       answers both, and it is read before the button rather than after it. */
    function offerNext() {
      if (finished()) { return; }
      completed[index] = true;
      advance.hidden = false;
      advance.textContent = index === COPY.states.length - 2
        ? COPY.finishLabel : COPY.continueLabel;
      nextLead.textContent = COPY.advanceLead(COPY.states[index + 1].title);
      nextLead.hidden = false;
      advance.focus();
    }

    /* --- advancing --------------------------------------------------------- */

    advance.addEventListener("click", function () {
      if (finished()) { return; }
      index += 1;
      render();
      if (finished()) {
        shell.announce(COPY.announce.finished, { immediate: true });
      }
    });

    /* --- the artefact ------------------------------------------------------
       The learner's own work: what they settled on for each requirement, and
       the property of the requirement that decided it. It reads no control
       and reports no requirement that was not actually settled. */

    ArtefactExport.register(shell.root, function () {
      if (!finished()) {
        return { ready: false, reason: COPY.artefactNotReady };
      }

      var mechanisms = COPY.patterns.map(function (each) {
        return "- **" + each.name + "** — " + each.forWhat;
      });

      var chosen = [];
      COPY.requirements.forEach(function (need) {
        if (!settled[need.id]) { return; }
        chosen.push(COPY.artefactChoiceLine(
          need.brief[0], patternName(settled[need.id]), need.decider));
      });

      return {
        ready: true,
        filename: "pick-the-pipe",
        markdown:
          "# " + COPY.artefactHeading + "\n\n" +
          COPY.artefactIntro + "\n\n" +
          "## " + COPY.artefactAxesHeading + "\n\n" +
          COPY.artefactAxes.join("\n\n") + "\n\n" +
          "## " + COPY.artefactPatternsHeading + "\n\n" +
          mechanisms.join("\n") + "\n\n" +
          "## " + COPY.artefactChoicesHeading + "\n\n" +
          chosen.join("\n") + "\n\n" +
          "## " + COPY.artefactOutageHeading + "\n\n" +
          COPY.artefactOutage.join("\n\n") + "\n\n" +
          "---\n\n" +
          COPY.artefactNote + "\n"
      };
    });

    /* --- reset -------------------------------------------------------------
       Everything: the state pointer, the far-side switch, every settled
       requirement, the run on the board, the reading beside it and the line
       recalling the run before. A reset that leaves one mechanism still
       marked as fitting is the commonest defect in this kind of activity. */

    shell.onReset(function () {
      stopClock();
      running = false;
      index = 0;
      far = ANSWERING;
      settled = {};
      completed = {};
      quizAt = 0;
      counted = {};
      buttons = {};
      fitted = null;
      lastSummary = null;
      resetBench();
      clear(run);
      clear(choices);
      clear(trayTiles);
      clear(reading);
      reading.hidden = true;
      previous.textContent = "";
      previous.hidden = true;
      syncFarSide();
      render({ silent: true });
    });

    lead.textContent = COPY.lead;
    renderObjectives();
    buildFarSide();

    shell.reset({ silent: true });
    shell.announce(COPY.announce.ready, { immediate: true });
  });
})();
