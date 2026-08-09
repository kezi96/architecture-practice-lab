/* =========================================================================
   Read the address — behaviour
   -------------------------------------------------------------------------
   A ten-state Guided Technical Apprenticeship. Every learner-facing string is
   in COPY (copy.js); this file decides only what happens when.

   WHY A TRACE AND NOT A PICTURE
   A request to an HTTPS URL passes through five stages in a fixed order and
   stops at the first one that does not succeed. That is a list, so the
   workspace is an ordered list: five rows, each with a state word and a line
   of evidence, filling in as the request runs.

   The representation was chosen for one property. A stage after a failure has
   to read as NOT REACHED, which is a different statement from FAILED — a
   stage that never ran has told you nothing, and confusing the two is the
   mistake this activity exists to remove. A row can say "Not reached" in
   words. A diagram would have to say it in a shade.

   THE SHAPE, and why each state is the kind it is:

     1  orient          read only     a request that stopped working
     2  the URL         WORKED        the parts are labelled, never asked for
     3  a working trace WORKED        all five stages succeed, before anything
                                      is asked
     4  DNS             guided, hint  the learner breaks the hostname
     5  the port        guided, hint  and then the port; the contrast is the
                                      point of the state
     6  TLS             guided        the hint is withdrawn
     7  HTTP            guided        then the principle: a status is evidence
     8  application     guided        a 200 above work that did not happen
     9  place it        INDEPENDENT   a symptom, no trace, no hint; then the
                                      learner produces it
    10  recap           read only     five stages, the rule, and its limits

   PRECEDENCE COMES FROM THE DATA. breakingCondition() takes the first entry
   in CONDITIONS whose control is set to its breaking value, and CONDITIONS is
   declared in stage order — so the earliest stage always wins, and breaking
   two things at once shows the later one as Not reached without any special
   case here. scripts/check-scenario.py proves that ordering.

   NOTHING IS SIMULATED BEYOND THAT. No name is resolved, no connection is
   made and no timing is modelled. The trace is a fixed consequence of six
   settings, which is what makes it reproducible and what the recap says.

   Ids are never used to find anything. The shell renames every id at attach
   time so the activity can appear twice on one page; lookups go through
   shell.$ and data-hook, and the one id this file creates carries
   shell.namespace itself.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="read-the-address"]', function (shell) {

    var lead = shell.$('[data-hook="lead"]');
    var objectives = shell.$('[data-hook="objectives"]');
    var objectivesTitle = shell.$('[data-hook="objectives-title"]');
    var objectivesLead = shell.$('[data-hook="objectives-lead"]');
    var objectivesList = shell.$('[data-hook="objectives-list"]');
    var addressTitle = shell.$('[data-hook="address-title"]');
    var url = shell.$('[data-hook="url"]');
    var urlParts = shell.$('[data-hook="url-parts"]');
    var controls = shell.$('[data-hook="controls"]');
    var controlsLegend = shell.$('[data-hook="controls-legend"]');
    var scenario = shell.$('[data-hook="scenario"]');
    var scenarioTitle = shell.$('[data-hook="scenario-title"]');
    var scenarioNote = shell.$('[data-hook="scenario-note"]');
    var scenarioList = shell.$('[data-hook="scenario-list"]');
    var controlsNote = shell.$('[data-hook="controls-note"]');
    var controlList = shell.$('[data-hook="control-list"]');
    var send = shell.$('[data-hook="send"]');
    var traceTitle = shell.$('[data-hook="trace-title"]');
    var trace = shell.$('[data-hook="trace"]');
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

    /** The state the request starts in, and the state Start again returns to. */
    var DEFAULTS = {
      hostname: "known",
      record: "production",
      port: "443",
      path: "order",
      key: "sent",
      pricing: "up"
    };

    /** Milliseconds between stages, so the order is visible. Zero when the
        reader has asked for reduced motion. */
    var STEP_DELAY = 380;

    var settings = {};
    var rows = {};            // stage id -> the elements of its row
    var index = 0;
    var settled = false;      // this state's question has been answered
    var demonstrated = false; // this state's demonstration has already run
    var matched = false;      // this state's expected request has been sent
    var labelled = false;     // the parts of the URL have been labelled
    var running = false;      // a trace is filling in
    var answered = [];        // the controls of the current question
    var timer = null;

    /* --- the model --------------------------------------------------------
       Six settings in, five stage results out. No randomness, no timing, no
       network: the same settings always produce the same trace. */

    function stage(id) {
      var found = null;
      STAGES.forEach(function (each) {
        if (each.id === id) { found = each; }
      });
      return found;
    }

    function stageName(id) {
      var found = stage(id);
      return found ? found.name : id;
    }

    function stagePosition(id) {
      var position = -1;
      STAGES.forEach(function (each, at) {
        if (each.id === id) { position = at; }
      });
      return position;
    }

    /* The first setting that breaks something, in stage order. CONDITIONS is
       declared in that order, which is what makes the earliest stage win. */
    function breakingCondition() {
      var found = null;
      CONDITIONS.forEach(function (condition) {
        if (found) { return; }
        if (settings[condition.control] === condition.value) {
          found = condition;
        }
      });
      return found;
    }

    function hostname() { return REQUEST.hostnames[settings.hostname]; }
    function address() { return REQUEST.addresses[settings.record]; }
    function certificate() { return REQUEST.certificates[settings.record]; }
    function path() { return REQUEST.paths[settings.path]; }

    /** [{ stage, state, evidence }] for the current settings. */
    function traceNow() {
      var stop = breakingCondition();
      var failedAt = stop ? stagePosition(stop.fails) : -1;
      return STAGES.map(function (each, at) {
        var state = failedAt === -1 || at < failedAt ? "succeeded"
          : at === failedAt ? "failed" : "notReached";
        return {
          stage: each,
          state: state,
          status: stop ? stop.status : null,
          evidence: evidenceFor(each, state, stop)
        };
      });
    }

    function evidenceFor(each, state, stop) {
      var words = COPY.evidence;
      if (state === "notReached") { return words.notReached; }
      var failed = state === "failed";

      if (each.id === "stage-dns") {
        return failed ? words.dnsFailed(hostname())
          : words.dnsOk(hostname(), address());
      }
      if (each.id === "stage-connect") {
        return failed ? words.connectFailed(address(), settings.port)
          : words.connectOk(address(), settings.port);
      }
      if (each.id === "stage-tls") {
        return failed ? words.tlsFailed(certificate(), hostname())
          : words.tlsOk(certificate());
      }
      if (each.id === "stage-http") {
        return failed ? words.httpFailed(path(), stop.status)
          : words.httpOk(path());
      }
      return failed ? words.applicationFailed(REQUEST.order)
        : words.applicationOk(REQUEST.order);
    }

    /* What the inspect panel says: what this stage is for, and then what it
       did this time. The purpose is there before any request has been sent,
       because a stage the learner cannot read about is a stage they can only
       guess at. */
    function detailFor(entry) {
      var words = COPY.detail;
      if (!entry) { return [words.notSent]; }
      if (entry.state === "notReached") {
        return [words.notReached(stageName(entry.blocker))];
      }
      var result = words.results[entry.stage.id];
      if (entry.state === "failed") {
        return [typeof result.failed === "function"
          ? result.failed(entry.status) : result.failed];
      }
      return [result.ok];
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

    function tag(parent, className, text) {
      var node = document.createElement("span");
      node.className = className;
      node.textContent = text;
      parent.appendChild(node);
      return node;
    }

    /* --- the address ------------------------------------------------------
       Four segments, each able to carry its own label. The port is in the URL
       only when it is not the one HTTPS uses, which is the whole reason the
       default is worth explaining. */

    function partName(key) {
      var found = "";
      COPY.addressParts.forEach(function (entry) {
        if (entry.key === key) { found = entry.part; }
      });
      return found;
    }

    function segment(key, text) {
      var part = document.createElement("span");
      part.className = "address__part";
      part.setAttribute("data-part", key);
      if (labelled) { tag(part, "address__tag", partName(key)); }
      tag(part, "address__text", text);
      url.appendChild(part);
    }

    /** The address as one string, for the live region. */
    function urlString() {
      var port = settings.port === REQUEST.defaultPort ? "" : ":" + settings.port;
      return REQUEST.scheme + "://" + hostname() + port + path();
    }

    function drawUrl() {
      clear(url);
      segment("scheme", REQUEST.scheme + "://");
      segment("hostname", hostname());
      if (settings.port !== REQUEST.defaultPort) {
        segment("port", ":" + settings.port);
      }
      segment("path", path());
    }

    function drawParts() {
      clear(urlParts);
      COPY.addressParts.forEach(function (entry) {
        var term = document.createElement("dt");
        var meaning = document.createElement("dd");
        term.textContent = entry.part;
        meaning.textContent = entry.meaning;
        urlParts.appendChild(term);
        urlParts.appendChild(meaning);
      });
      urlParts.hidden = false;
    }

    /* --- the controls -----------------------------------------------------
       One select per setting, with a real label. Built from CONTROLS so the
       settings the model reads and the controls the learner sees cannot drift
       apart. */

    function buildControls() {
      clear(controlList);
      CONTROLS.forEach(function (control) {
        var wrapper = document.createElement("div");
        wrapper.className = "control";

        var label = document.createElement("label");
        label.className = "control__label";
        label.textContent = control.label;

        var select = document.createElement("select");
        select.className = "control__select";
        select.setAttribute("data-control", control.id);
        /* The shell renames the ids that were in the markup when it attached.
           This one is created afterwards, so it carries the namespace itself
           or two copies on a page would share it. */
        select.id = shell.namespace + "-control-" + control.id;
        label.setAttribute("for", select.id);

        control.options.forEach(function (option) {
          var node = document.createElement("option");
          node.value = option.value;
          node.textContent = option.text;
          select.appendChild(node);
        });

        select.addEventListener("change", function () {
          settings[control.id] = select.value;
          drawUrl();
          shell.announce(COPY.announce.address(urlString()));
        });

        wrapper.appendChild(label);
        wrapper.appendChild(select);
        controlList.appendChild(wrapper);
      });
    }

    /* The same six settings as read-only values, for the states before the
       learner owns them. A definition list, not a form: there is nothing here
       to press, so nothing here can disappoint. */
    function renderScenario() {
      scenarioTitle.textContent = COPY.scenarioTitle;
      scenarioNote.textContent = COPY.scenarioNote;
      clear(scenarioList);
      CONTROLS.forEach(function (control) {
        var term = document.createElement("dt");
        var value = document.createElement("dd");
        term.textContent = control.label;
        control.options.forEach(function (option) {
          if (option.value === settings[control.id]) {
            value.textContent = option.text;
          }
        });
        scenarioList.appendChild(term);
        scenarioList.appendChild(value);
      });
    }

    function syncControls() {
      shell.$$("[data-control]", controlList).forEach(function (select) {
        select.value = settings[select.getAttribute("data-control")];
      });
    }

    /* --- the trace --------------------------------------------------------
       Built once and updated in place, so a stage a learner has opened stays
       open across requests and the focus ring is never dropped. */

    function buildTrace() {
      clear(trace);
      rows = {};

      STAGES.forEach(function (each, at) {
        var row = document.createElement("li");
        row.className = "trace__stage";
        row.setAttribute("data-stage", each.id);
        row.setAttribute("data-state", "notSent");

        var head = document.createElement("div");
        head.className = "trace__head";
        tag(head, "trace__step", COPY.stepLabel(at + 1));
        tag(head, "trace__name", each.name);
        var glyph = tag(head, "trace__mark", COPY.marks.notSent);
        glyph.setAttribute("aria-hidden", "true");
        var state = tag(head, "trace__state", COPY.stageStates.notSent);
        row.appendChild(head);

        var establishes = document.createElement("p");
        establishes.className = "trace__establishes";
        establishes.textContent = each.establishes;
        row.appendChild(establishes);

        var evidence = document.createElement("p");
        evidence.className = "trace__evidence";
        evidence.textContent = COPY.evidence.notSent;
        row.appendChild(evidence);

        var detail = document.createElement("div");
        detail.className = "trace__detail";
        detail.hidden = true;
        detail.id = shell.namespace + "-detail-" + each.id;

        var inspect = document.createElement("button");
        inspect.type = "button";
        inspect.className = "trace__inspect";
        inspect.textContent = COPY.inspectLabel;
        inspect.setAttribute("aria-expanded", "false");
        inspect.setAttribute("aria-controls", detail.id);
        inspect.addEventListener("click", function () {
          var open = inspect.getAttribute("aria-expanded") === "true";
          inspect.setAttribute("aria-expanded", open ? "false" : "true");
          detail.hidden = open;
        });

        row.appendChild(inspect);
        row.appendChild(detail);
        trace.appendChild(row);

        rows[each.id] = {
          row: row, mark: glyph, state: state, evidence: evidence,
          detail: detail, purpose: COPY.stagePurpose[each.id]
        };
      });

      drawDetails(null);
    }

    /** Paint one row. `entry` is null while the request is still running. */
    function paint(stageId, state, entry) {
      var row = rows[stageId];
      row.row.setAttribute("data-state", state);
      row.mark.textContent = COPY.marks[state];
      row.state.textContent = COPY.stageStates[state];
      if (entry) {
        row.evidence.textContent = entry.evidence;
        drawDetail(stageId, entry);
      } else {
        /* In flight, or never sent. Either way this stage has nothing to
           report, and an open detail must not still be showing what it did
           on the last request. */
        var waiting = state === "waiting";
        row.evidence.textContent = waiting ? "" : COPY.evidence.notSent;
        paragraphs(row.detail, [row.purpose,
          waiting ? COPY.detail.waiting : COPY.detail.notSent]);
      }
    }

    function drawDetail(stageId, entry) {
      var row = rows[stageId];
      var lines = [row.purpose].concat(detailFor(entry));
      paragraphs(row.detail, lines);
    }

    function drawDetails(results) {
      STAGES.forEach(function (each, at) {
        drawDetail(each.id, results ? results[at] : null);
      });
    }

    /* --- sending ---------------------------------------------------------- */

    function stopClock() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function sendRequest() {
      if (running || send.hidden) { return; }

      var results = traceNow();
      var delay = shell.prefersReducedMotion() ? 0 : STEP_DELAY;

      /* Every stage that has not resolved yet says so. "Waiting" is honest
         while the request is in flight; it becomes Succeeded, Failed or Not
         reached as the trace reaches it. */
      STAGES.forEach(function (each) { paint(each.id, "waiting", null); });

      if (!delay) {
        settle(results, 0);
        return;
      }

      running = true;
      send.setAttribute("aria-disabled", "true");
      shell.announce(COPY.announce.sending, { immediate: true });
      settle(results, 0, true);
    }

    /** Resolve the trace from stage `from` onwards, stopping at a failure. */
    function settle(results, from, staggered) {
      var at = from;
      while (at < results.length) {
        var entry = results[at];
        paint(entry.stage.id, entry.state, entry);
        if (entry.state === "failed") {
          markUnreached(results, at + 1);
          finishRun(results);
          return;
        }
        at += 1;
        if (staggered && at < results.length) {
          timer = window.setTimeout(nextStage(results, at), STEP_DELAY);
          return;
        }
      }
      finishRun(results);
    }

    /** A closure per scheduled stage, so the loop variable cannot move under
        the timer. ES5 has no block scope. */
    function nextStage(results, at) {
      return function () { settle(results, at, true); };
    }

    function markUnreached(results, from) {
      var blocker = results[from - 1].stage.id;
      for (var at = from; at < results.length; at += 1) {
        results[at].blocker = blocker;
        paint(results[at].stage.id, "notReached", results[at]);
      }
    }

    function finishRun(results) {
      running = false;
      timer = null;
      send.removeAttribute("aria-disabled");
      judge(results);
    }

    /* --- what the request means for this state ---------------------------- */

    function failedEntry(results) {
      var found = null;
      results.forEach(function (entry) {
        if (!found && entry.state === "failed") { found = entry; }
      });
      return found;
    }

    function outcomeSentence(results) {
      var failure = failedEntry(results);
      if (!failure) { return COPY.announce.completed; }
      var later = [];
      results.forEach(function (entry) {
        if (entry.state === "notReached") { later.push(entry.stage.name); }
      });
      return later.length
        ? COPY.announce.stopped(failure.stage.name, later.join(", "))
        : COPY.announce.stoppedLast(failure.stage.name);
    }

    function matches(expect, results) {
      var failure = failedEntry(results);
      if (!expect.stopsAt) { return !failure; }
      if (!failure || failure.stage.id !== expect.stopsAt) { return false; }
      return !expect.status || failure.status === expect.status;
    }

    /* Said when the learner sends something other than the request this step
       is about. It reports what they actually produced — which the trace has
       already shown — and what the step is waiting for. Nothing is blocked
       and nothing is counted: a request that is not the one asked for is
       still a true trace. */
    function offTargetCopy(expect, results) {
      var words = COPY.offTarget;
      var failure = failedEntry(results);
      var got = !failure ? words.completed
        : failure.status
          ? words.stoppedWith(failure.stage.name, failure.status)
          : words.stopped(failure.stage.name);
      var want = !expect.stopsAt ? words.lookingForSuccess
        : expect.status
          ? words.lookingWith(stageName(expect.stopsAt), expect.status)
          : words.looking(stageName(expect.stopsAt));
      return { cue: words.cue, body: [got, want] };
    }

    function judge(results) {
      var current = state();
      var message = outcomeSentence(results);

      /* A state with a question does not watch the trace until the question
         has been answered: the learner is being asked to place a failure from
         a symptom, and a trace they sent first would answer it for them. */
      var watching = current.expect && !(current.choices && !settled);

      if (watching && !matched) {
        if (matches(current.expect, results)) {
          matched = true;
          block(feedback, current.onExpect, "good");
          if (current.principle) { block(principle, current.principle, null); }
          message += " " + current.onExpect.cue + ".";
          offerNext();
        } else {
          var off = offTargetCopy(current.expect, results);
          block(feedback, off, "caution");
          message += " " + off.body[1];
        }
      }

      shell.announce(message, { immediate: true });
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

    function state() { return COPY.states[index]; }

    function finished() { return index >= COPY.states.length - 1; }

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

      feedback.hidden = true;
      principle.hidden = true;
      clear(choices);
      terms.hidden = true;
      clear(terms);
      closing.hidden = true;
      answered = [];

      /* Send opens at the worked example; the settings open after it. A
         learner who breaks the request before seeing it work has been shown a
         failing trace first, which is the wrong order to meet them in.

         "Before" is shown as read-only values and "after" as live controls,
         and the two swap rather than one being greyed out. Nothing here is
         ever a disabled form control: a control the learner cannot use is a
         question they have to answer by pressing it. */
      var demonstrating = index < 3;

      scenario.hidden = !demonstrating;
      controls.hidden = demonstrating;
      if (demonstrating) { renderScenario(); }
      controlsNote.textContent = COPY.controlsReady;

      // Hidden, not disabled, until there is a request worth sending.
      send.hidden = index < 2;
      send.textContent = index === 2 ? COPY.workedSendLabel : COPY.sendLabel;

      if (current.choices) { renderChoices(current.choices); }

      if (current.recapStages) {
        STAGES.forEach(function (each) {
          var term = document.createElement("dt");
          var meaning = document.createElement("dd");
          term.textContent = each.name;
          meaning.textContent = each.establishes + ". " +
            COPY.artefactSymptomLabel + ": " + each.symptom + ".";
          terms.appendChild(term);
          terms.appendChild(meaning);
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

      progress.textContent = COPY.progress(index + 1, COPY.states.length);
      markArtefactPhase();

      if (focusPanel) { panelTitle.focus(); }
    }

    function renderChoices(list) {
      answered = [];
      list.forEach(function (choice) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = stageName(choice.id);
        button.setAttribute("data-choice", choice.id);
        button.addEventListener("click", function () {
          answer(choice, button);
        });
        choices.appendChild(button);
        answered.push({ id: choice.id, button: button });
      });
    }

    /* The mark on the chosen control: a glyph anyone can see, plus its text
       equivalent for anyone who cannot. */
    function mark(button, kind) {
      var detail = COPY.choiceMarks[kind];
      button.setAttribute("data-state", kind);

      var glyph = document.createElement("span");
      glyph.className = "choice__mark";
      glyph.setAttribute("aria-hidden", "true");
      glyph.textContent = detail.glyph;

      var label = document.createElement("span");
      label.className = "visually-hidden";
      label.textContent = " " + detail.label;

      button.appendChild(glyph);
      button.appendChild(label);
    }

    /* A choice that the evidence rules out is answered with the reason and
       the question is left open, so the learner corrects a model rather than
       collecting a mark. Nothing is counted.

       A rejected choice is taken out of play with aria-disabled rather than
       the disabled property. A disabled element cannot hold focus, so setting
       it on the button the learner has just pressed blurs that button and
       drops focus to <body>: a keyboard learner is thrown to the top of the
       document. aria-disabled tells assistive technology the same thing and
       leaves the focus ring where the learner put it. */
    function answer(choice, button) {
      if (settled || button.getAttribute("aria-disabled") === "true") { return; }

      block(feedback, choice.feedback, choice.correct ? "good" : "warn");
      mark(button, choice.correct ? "correct" : "rejected");
      shell.announce(
        COPY.announce.answered(choice.feedback.cue, choice.feedback.body[0]),
        { immediate: true });

      if (!choice.correct) {
        button.setAttribute("aria-disabled", "true");
        return;
      }

      settled = true;
      answered.forEach(function (each) { each.button.disabled = true; });

      /* The learner has placed the failure; now they produce it. If the
         request they are asked for is already on screen, this state is
         finished and the trace has to be sent again to say so. */
      if (!state().expect) { offerNext(); }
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
      var current = state();

      /* A state with `after` performs its own demonstration first. State two
         labels the parts of the URL and then explains what they decide. */
      if (current.after && !demonstrated) {
        demonstrated = true;
        if (current.parts) {
          labelled = true;
          drawUrl();
          drawParts();
        }
        block(feedback, current.after, null);
        offerNext();
        return;
      }

      if (finished()) { return; }

      index += 1;
      settled = false;
      demonstrated = false;
      matched = false;
      render();

      if (finished()) {
        shell.announce(COPY.announce.finished, { immediate: true });
      }
    });

    send.addEventListener("click", sendRequest);

    /* --- the artefact ------------------------------------------------------
       The five stages, what each establishes, the symptom that places a
       failure there, and the rule. Built from STAGES and COPY: it reads no
       control and reports no value the learner did not see. */

    ArtefactExport.register(shell.root, function () {
      if (!finished()) {
        return { ready: false, reason: COPY.artefactNotReady };
      }

      var stages = STAGES.map(function (each, at) {
        return (at + 1) + ". **" + each.name + "** — " + each.establishes +
          ". " + COPY.artefactSymptomLabel + ": " + each.symptom + ".";
      });

      return {
        ready: true,
        filename: "read-the-address",
        markdown:
          "# " + COPY.artefactHeading + "\n\n" +
          COPY.artefactIntro + "\n\n" +
          "## " + COPY.artefactStagesHeading + "\n\n" +
          stages.join("\n") + "\n\n" +
          "## " + COPY.artefactRuleHeading + "\n\n" +
          COPY.artefactRule.join("\n\n") + "\n\n" +
          "---\n\n" +
          COPY.artefactNote + "\n"
      };
    });

    /* --- reset -------------------------------------------------------------
       Everything: the settings, the trace, the labels on the URL, the opened
       stages and the state pointer. A reset that leaves one stage still
       reading Succeeded is the commonest defect in this kind of activity. */

    shell.onReset(function () {
      stopClock();
      running = false;
      send.removeAttribute("aria-disabled");
      settings = {};
      Object.keys(DEFAULTS).forEach(function (key) {
        settings[key] = DEFAULTS[key];
      });
      index = 0;
      settled = false;
      demonstrated = false;
      matched = false;
      labelled = false;
      answered = [];
      urlParts.hidden = true;
      syncControls();
      drawUrl();
      buildTrace();
      render({ silent: true });
    });

    lead.textContent = COPY.lead;
    renderObjectives();
    addressTitle.textContent = COPY.addressTitle;
    controlsLegend.textContent = COPY.controlsLegend;
    traceTitle.textContent = COPY.traceTitle;
    send.textContent = COPY.sendLabel;
    buildControls();

    shell.reset({ silent: true });
    shell.announce(COPY.announce.ready, { immediate: true });
  });
})();
