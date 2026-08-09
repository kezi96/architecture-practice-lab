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
    var lanes = shell.$('[data-hook="lanes"]');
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
    var terms = shell.$('[data-hook="terms"]');
    var closing = shell.$('[data-hook="closing"]');
    var advance = shell.$('[data-hook="advance"]');
    var progress = shell.$('[data-hook="progress"]');
    var artefactLead = shell.$('[data-hook="artefact-lead"]');
    var artefactBlock = shell.$("[data-artefact-export]");

    /** Milliseconds between ticks, so the order of an exchange is visible.
        Zero when the reader has asked for reduced motion, in which case the
        whole run appears at once and reads identically. */
    var STEP_DELAY = 240;

    var ANSWERING = "answering";
    var NOT_ANSWERING = "notAnswering";

    var index = 0;
    var far = ANSWERING;
    var settled = {};       // requirement id -> the pattern the learner chose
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

    function paragraphs(node, lines) {
      clear(node);
      lines.forEach(function (line) {
        var paragraph = document.createElement("p");
        paragraph.textContent = line;
        node.appendChild(paragraph);
      });
    }

    function block(node, content, tone) {
      clear(node);
      if (tone) { node.setAttribute("data-tone", tone); }
      else { node.removeAttribute("data-tone"); }

      if (content.cue) {
        var verdict = document.createElement("p");
        verdict.className = "feedback__verdict";
        verdict.textContent = content.cue;
        node.appendChild(verdict);
      }
      content.body.forEach(function (line) {
        var paragraph = document.createElement("p");
        paragraph.textContent = line;
        node.appendChild(paragraph);
      });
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

      var delay = shell.prefersReducedMotion() ? 0 : STEP_DELAY;
      if (!delay) {
        entry.ticks.forEach(function (tick) { drawTick(tick, ctx); });
        finishRun(patternId, entry, ctx);
        return;
      }
      step(patternId, entry, ctx, 0);
    }

    function step(patternId, entry, ctx, at) {
      drawTick(entry.ticks[at], ctx);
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
        block(feedback, current.demoFeedback[patternId], "good");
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

      if (fits) {
        settled[need.id] = patternId;
        block(feedback, need.onFit, "good");
        shell.announce(COPY.announce.answered(need.onFit.cue, need.onFit.body[0]),
          { immediate: true });
        offerNext();
      } else {
        block(feedback, need.onMiss[patternId], "warn");
        shell.announce(
          COPY.announce.answered(need.onMiss[patternId].cue,
            need.onMiss[patternId].body[0]),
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

      offered.forEach(function (id) {
        var each = pattern(id);
        var button = document.createElement("button");
        button.type = "button";
        button.setAttribute("data-choice", id);

        if (current.runKind === "choose") {
          span(button, "choice__name", each.name);
          span(button, "choice__what", each.what);
        } else {
          var label = current.runKind === "demo"
            ? COPY.labels.demo(each.name) : COPY.labels.run(each.name);
          span(button, "choice__name", label);
        }

        button.addEventListener("click", function () { runPattern(id); });
        choices.appendChild(button);
        buttons[id] = button;
      });
    }

    /* --- the far side -----------------------------------------------------
       Two real radios in a real fieldset, built once and shown only from the
       state that hands them over. Before that the same setting is a read-only
       value, because a control the learner cannot move reads as a fault. */

    function buildFarSide() {
      farLegend.textContent = COPY.farSide.legend;
      farNote.textContent = COPY.farSide.note;
      farValueTitle.textContent = COPY.farSide.valueTitle;
      farValueTerm.textContent = COPY.farSide.valueTerm;
      farValueNote.textContent = COPY.farSide.valueNote;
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
    }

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
      paragraphs(panelBody, current.body);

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
      terms.hidden = true;
      clear(terms);
      clear(closing);
      closing.hidden = true;
      counted = {};
      buttons = {};
      clear(choices);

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

      exchangeTitle.textContent = COPY.exchangeTitle;
      runNote.textContent = COPY.runNote;

      /* The far side opens at the outage step and stays open. Before it, the
         value is shown and no control is offered; the two swap rather than
         one being greyed out. */
      var handedOver = openFrom() !== -1 && index >= openFrom();
      farGroup.hidden = !handedOver || !ctx;
      farValue.hidden = handedOver || !ctx;
      syncFarSide();

      if (current.demos || current.requirement) { renderChoices(current); }

      if (current.recapPatterns) {
        COPY.patterns.forEach(function (each) {
          pair(terms, each.name, each.forWhat);
        });
        terms.hidden = false;
      }

      // A state with something still to do has no advance control until it is
      // done. Only a state with its own action shows one straight away.
      advance.hidden = !current.action;
      if (current.action) { advance.textContent = current.action; }

      if (current.closing) {
        paragraphs(closing, current.closing);
        closing.hidden = false;
      }

      /* Re-entering a settled requirement — after a reset of the panel, or by
         a second pass — must not hide the work that was already done. */
      if (current.requirement && settled[current.requirement]) {
        mark(settled[current.requirement], "fits");
        offerNext();
      }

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
       The control that leads into the recap says Finish instead. */
    function offerNext() {
      if (finished()) { return; }
      advance.hidden = false;
      advance.textContent = index === COPY.states.length - 2
        ? COPY.finishLabel : COPY.continueLabel;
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
      counted = {};
      buttons = {};
      lastSummary = null;
      clear(run);
      clear(choices);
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
