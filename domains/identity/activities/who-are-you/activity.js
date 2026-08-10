/* =========================================================================
   Who are you, and who says so? — behaviour
   -------------------------------------------------------------------------
   A ten-state Guided Technical Apprenticeship. Every learner-facing string is
   in COPY (copy.js); this file decides only what happens when.

   WHY A SWIMLANE AND NOT A LIST
   The lesson is that two questions are answered in two different places, so
   the representation needs places. The board is three columns — Maya Patel,
   the expenses application, the identity provider — and one row per step. A
   row carrying a message spans from the sender's column to the receiver's; a
   row where somebody DECIDES something sits inside one column. So "which party
   checked who she is" and "which party decided what she may do" are answered
   by where the two decision rows are, not by a sentence claiming it.

   The reasoning behind the choice, and the three representations that were
   rejected, are in the header of activity.html.

   THE SHAPE, and why each state is the kind it is:

     1  orient           read only     two questions, two parties: the
                                       third arrives when it is defined
     2  three words      WORKED        identity, authentication, authorisation
                                       distinguished on one case, before any
                                       flow runs
     3  a sign-in        WORKED        it succeeds, and is watched
     4  refused          guided, hint  signed in, and refused anyway
     5  the rule's home  guided, hint  one fact changed at the identity
                                       provider, and the same action allowed
     6  refused earlier  guided        the hint is withdrawn; the sign-in fails
                                       before there is an identity at all
     7  diagnose         guided, hint  a ticket, and which question failed
     8  diagnose         REDUCED       a second ticket, no hint, and then the
                                       learner produces it
     9  where it lives   guided        the same errand with the application
                                       checking the password itself
    10  recap            read only     the flow, the words, and a quick check

   PRECEDENCE COMES FROM THE DATA. outcomeNow() takes the first entry in
   COPY.outcomes whose conditions all hold, and the outcomes are declared in
   flow order — so the earliest stop always wins, and breaking the sign-in
   while also asking for something she may not do stops at the sign-in without
   any special case here. scripts/check-scenario.py proves that ordering,
   because copy.js declares outcomesInStepOrder.

   NOTHING IS SIMULATED BEYOND THAT. No password is checked and no token is
   issued. A run is a fixed consequence of three settings, which is what makes
   it reproducible and what the recap says.

   Ids are never used to find anything. The shell renames every id at attach
   time so the activity can appear twice on one page; lookups go through
   shell.$ and data-hook, and every id this file creates carries
   shell.namespace itself.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="who-are-you"]', function (shell) {

    var lead = shell.$('[data-hook="lead"]');
    var objectives = shell.$('[data-hook="objectives"]');
    var objectivesTitle = shell.$('[data-hook="objectives-title"]');
    var objectivesLead = shell.$('[data-hook="objectives-lead"]');
    var objectivesList = shell.$('[data-hook="objectives-list"]');
    var note = shell.$('[data-hook="note"]');
    var noteTitle = shell.$('[data-hook="note-title"]');
    var noteBody = shell.$('[data-hook="note-body"]');
    var noteRows = shell.$('[data-hook="note-rows"]');
    var scenario = shell.$('[data-hook="scenario"]');
    var scenarioTitle = shell.$('[data-hook="scenario-title"]');
    var scenarioNote = shell.$('[data-hook="scenario-note"]');
    var scenarioList = shell.$('[data-hook="scenario-list"]');
    var settingsGroup = shell.$('[data-hook="settings"]');
    var settingsLegend = shell.$('[data-hook="settings-legend"]');
    var settingsNote = shell.$('[data-hook="settings-note"]');
    var settingsList = shell.$('[data-hook="settings-list"]');
    var placementGroup = shell.$('[data-hook="placement"]');
    var placementLegend = shell.$('[data-hook="placement-legend"]');
    var placementOptions = shell.$('[data-hook="placement-options"]');
    var runButton = shell.$('[data-hook="run"]');
    var boardTitle = shell.$('[data-hook="board-title"]');
    var parties = shell.$('[data-hook="parties"]');
    var flowEmpty = shell.$('[data-hook="flow-empty"]');
    var flow = shell.$('[data-hook="flow"]');
    var keyTerms = shell.$('[data-hook="key-terms"]');
    var keyTermsTitle = shell.$('[data-hook="key-terms-title"]');
    var keyTermsList = shell.$('[data-hook="key-terms-list"]');
    var recap = shell.$('[data-hook="recap"]');
    var recapTitle = shell.$('[data-hook="recap-title"]');
    var recapFlow = shell.$('[data-hook="recap-flow"]');
    var recapTermsTitle = shell.$('[data-hook="recap-terms-title"]');
    var recapTerms = shell.$('[data-hook="recap-terms"]');
    var ownWork = shell.$('[data-hook="own-work"]');
    var ownTitle = shell.$('[data-hook="own-title"]');
    var ownLead = shell.$('[data-hook="own-lead"]');
    var ownFields = shell.$('[data-hook="own-fields"]');
    var quiz = shell.$('[data-hook="quiz"]');
    var quizTitle = shell.$('[data-hook="quiz-title"]');
    var quizLead = shell.$('[data-hook="quiz-lead"]');
    var quizProgress = shell.$('[data-hook="quiz-progress"]');
    var quizStem = shell.$('[data-hook="quiz-stem"]');
    var quizOptions = shell.$('[data-hook="quiz-options"]');
    var quizFeedback = shell.$('[data-hook="quiz-feedback"]');
    var quizNext = shell.$('[data-hook="quiz-next"]');
    var quizBack = shell.$('[data-hook="quiz-back"]');
    var signal = shell.$('[data-hook="signal"]');
    var signalText = shell.$('[data-hook="signal-text"]');
    var panelTitle = shell.$('[data-hook="panel-title"]');
    var panelBody = shell.$('[data-hook="panel-body"]');
    var hint = shell.$('[data-hook="hint"]');
    var choices = shell.$('[data-hook="choices"]');
    var feedback = shell.$('[data-hook="feedback"]');
    var principle = shell.$('[data-hook="principle"]');
    var closing = shell.$('[data-hook="closing"]');
    var nextLead = shell.$('[data-hook="next-lead"]');
    var advance = shell.$('[data-hook="advance"]');
    var finishButton = shell.$('[data-hook="finish"]');
    var quickCheckButton = shell.$('[data-hook="quick-check"]');
    var progress = shell.$('[data-hook="progress"]');
    var artefactLead = shell.$('[data-hook="artefact-lead"]');
    var artefactBlock = shell.$("[data-artefact-export]");

    /* The defined terms, bound to this instance so two copies of the activity
       on one page mint different ids for their definitions. */
    var tips = TermTips.forActivity({
      glossary: COPY.glossary,
      namespace: shell.namespace
    });

    /** Milliseconds between steps, so the order of the flow is visible. Zero
        when the reader has asked for reduced motion, in which case the whole
        board appears at once and reads identically. */
    var STEP_DELAY = 300;

    /** The settings a run starts from, and the ones Start again returns to. */
    var DEFAULTS = { credential: "current", groups: "staff", action: "submit" };

    var AT_IDP = "idp";

    var index = 0;
    var settings = {};
    var placement = AT_IDP;
    var settled = false;      // this state's question has been answered
    var matched = false;      // this state's expected run has been produced
    var revealed = false;     // this state's demonstration has already run
    var produced = {};        // outcome id -> the learner ran it
    var diagnoses = {};       // state index -> { ticket, verdict }
    var answers = {};         // own-work field id -> what the learner typed
    var quizAt = 0;
    var timer = null;
    var choiceButtons = [];

    /* --- looking things up ------------------------------------------------ */

    function state() { return COPY.states[index]; }

    function finished() { return index >= COPY.states.length - 1; }

    function actor(id) {
      var found = null;
      COPY.actors.forEach(function (each) {
        if (each.id === id) { found = each; }
      });
      return found;
    }

    function actorName(id) {
      var found = actor(id);
      return found ? found.name : id;
    }

    function lane(id) {
      var at = 0;
      LANES.forEach(function (each, position) {
        if (each === id) { at = position + 1; }
      });
      return at;
    }

    function steps() {
      return placement === AT_IDP ? COPY.flow.steps : COPY.flow.local;
    }

    function outcome(id) {
      var found = null;
      COPY.outcomes.forEach(function (each) {
        if (each.id === id) { found = each; }
      });
      return found;
    }

    /* --- the model --------------------------------------------------------
       Three settings and a placement in, one outcome out. The first outcome
       whose conditions all hold wins, and COPY.outcomes is declared in flow
       order, so the earliest stop is the one that happens. */

    function context() {
      return {
        placement: placement,
        credential: settings.credential,
        groups: settings.groups,
        action: settings.action
      };
    }

    function holds(when) {
      var now = context();
      var all = true;
      Object.keys(when).forEach(function (key) {
        if (now[key] !== when[key]) { all = false; }
      });
      return all;
    }

    function outcomeNow() {
      var found = null;
      var fallback = null;
      COPY.outcomes.forEach(function (each) {
        if (!each.when) {
          if (each.fallback) { fallback = each; }
          return;
        }
        if (!found && holds(each.when)) { found = each; }
      });
      return found || fallback;
    }

    function stopPosition(list, ending) {
      var at = -1;
      if (!ending.stopsAt) { return at; }
      list.forEach(function (each, position) {
        if (each.id === ending.stopsAt) { at = position; }
      });
      return at;
    }

    /** What one step produced this time. */
    function lineFor(step, kind) {
      if (kind === "notRun") { return COPY.notRunLine; }
      if (kind === "stopped") { return step.stopped; }
      if (step.ok) { return step.ok; }
      if (step.id === "step-token") {
        return COPY.tokenLine(COPY.groupNames[settings.groups]);
      }
      if (step.kind === "request" && step.to === "act-app" &&
          step.id !== "step-open" && step.id !== "step-local-open") {
        return COPY.actions[settings.action].asked;
      }
      if (step.kind === "authorisation") {
        return COPY.decisions[placement][settings.action];
      }
      return COPY.actions[settings.action].done;
    }

    /** [{ step, kind, line }] for the current settings. */
    function resultsNow() {
      var list = steps();
      var ending = outcomeNow();
      var stopAt = stopPosition(list, ending);
      return list.map(function (step, at) {
        var kind = stopAt === -1 || at < stopAt ? "done"
          : at === stopAt ? "stopped" : "notRun";
        return { step: step, kind: kind, line: lineFor(step, kind) };
      });
    }

    /* --- small DOM helpers ------------------------------------------------ */

    function clear(node) {
      while (node.firstChild) { node.removeChild(node.firstChild); }
    }

    /** The glossary keys whose definition is already visible on THIS state. A
        term in that list is written into the panel as bold text with nothing
        attached, so no definition is ever on screen twice; a term taught on an
        earlier state keeps its reminder. */
    function defined() {
      return (state().keyTerms || []).map(function (each) { return each.key; });
    }

    /** Paragraphs in the teaching panel, where [[term]] markers are honoured. */
    function taught(node, lines) {
      clear(node);
      var shown = defined();
      lines.forEach(function (line) {
        var paragraph = document.createElement("p");
        tips.write(paragraph, line, shown);
        node.appendChild(paragraph);
      });
    }

    function plainParagraphs(node, lines) {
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

    /* --- the parties -------------------------------------------------------
       The columns of the board, and the state layer: what each party is
       responsible for, and what is true of it right now. */

    var partyStatus = {};
    var partyCards = {};

    function buildParties() {
      clear(parties);
      partyStatus = {};
      partyCards = {};
      parties.setAttribute("aria-label", COPY.partiesTitle);
      COPY.actors.forEach(function (each) {
        var item = document.createElement("li");
        item.className = "party";
        item.setAttribute("data-party", each.id);

        span(item, "party__name", each.name);
        span(item, "party__holds", each.holds);
        partyStatus[each.id] = span(item, "party__status", each.resting);

        partyCards[each.id] = item;
        parties.appendChild(item);
      });
    }

    /* How many of the three columns this state has. Two on the states before
       the identity provider is introduced: its card is the term "identity
       provider" on screen, and a card cannot be on screen two states before
       anything defines it. The count is also the number of grid tracks, so the
       two cards fill the board rather than leaving a gap where the third one
       will be. */
    function showParties(count) {
      var wanted = typeof count === "number" ? count : COPY.actors.length;
      parties.setAttribute("data-count", String(wanted));
      flow.setAttribute("data-count", String(wanted));
      COPY.actors.forEach(function (each, at) {
        partyCards[each.id].hidden = at >= wanted;
      });
    }

    function restParties() {
      COPY.actors.forEach(function (each) {
        if (partyStatus[each.id]) {
          partyStatus[each.id].textContent = each.resting;
        }
      });
    }

    function showStatus(ending) {
      var key = ending.status;
      if (placement !== AT_IDP && key === "allowed") { key = "localAllowed"; }
      var lines = COPY.status[key];
      var done = COPY.actions[settings.action].done;
      COPY.actors.forEach(function (each) {
        var line = lines[each.id];
        partyStatus[each.id].textContent =
          typeof line === "function" ? line(done) : line;
      });
    }

    /* --- the settings ------------------------------------------------------
       One select per setting, with a real label, built from COPY.settings so
       the settings a run reads and the controls a learner sees cannot drift
       apart. */

    function buildSettings() {
      clear(settingsList);
      COPY.settings.forEach(function (setting) {
        var wrapper = document.createElement("div");
        wrapper.className = "control";

        var label = document.createElement("label");
        label.className = "control__label";
        label.textContent = setting.label;

        var select = document.createElement("select");
        select.className = "control__select";
        select.setAttribute("data-setting", setting.id);
        /* The shell renames the ids that were in the markup when it attached.
           This one is created afterwards, so it carries the namespace itself
           or two copies on one page would share it. */
        select.id = shell.namespace + "-setting-" + setting.id;
        label.setAttribute("for", select.id);

        setting.options.forEach(function (option) {
          var node = document.createElement("option");
          node.value = option.value;
          node.textContent = option.text;
          select.appendChild(node);
        });

        select.addEventListener("change", function () {
          settings[setting.id] = select.value;
          shell.announce(COPY.announce.setting(
            setting.label, optionText(setting, select.value)));
        });

        wrapper.appendChild(label);
        wrapper.appendChild(select);
        settingsList.appendChild(wrapper);
      });
    }

    function optionText(setting, value) {
      var found = value;
      setting.options.forEach(function (option) {
        if (option.value === value) { found = option.text; }
      });
      return found;
    }

    function syncSettings() {
      shell.$$("[data-setting]", settingsList).forEach(function (select) {
        select.value = settings[select.getAttribute("data-setting")];
      });
      shell.$$("[data-placement]", placementOptions).forEach(function (input) {
        input.checked = input.getAttribute("data-placement") === placement;
      });
    }

    /** Two radios, and they exist only on the state that teaches them. */
    function buildPlacement() {
      clear(placementOptions);
      placementLegend.textContent = COPY.placement.label;
      COPY.placement.options.forEach(function (option) {
        var label = document.createElement("label");
        label.className = "control--choice";

        var input = document.createElement("input");
        input.type = "radio";
        input.setAttribute("data-placement", option.value);
        input.id = shell.namespace + "-placement-" + option.value;
        /* The group name carries the namespace too, or choosing in one copy
           of the activity would clear the choice in the other. */
        input.name = shell.namespace + "-placement";
        label.setAttribute("for", input.id);

        input.addEventListener("change", function () {
          if (!input.checked) { return; }
          placement = option.value;
          clearBoard();
          shell.announce(COPY.announce.setting(COPY.placement.label, option.text));
        });

        label.appendChild(input);
        label.appendChild(document.createTextNode(option.text));
        placementOptions.appendChild(label);
      });
    }

    /* The three settings as read-only values, for the state before the learner
       owns them. A description list, not a form: there is nothing here to
       press, so nothing here can disappoint. */
    function renderScenario() {
      scenarioTitle.textContent = COPY.scenarioTitle;
      scenarioNote.textContent = COPY.scenarioNote;
      clear(scenarioList);
      COPY.settings.forEach(function (setting) {
        pair(scenarioList, setting.label, optionText(setting, settings[setting.id]));
      });
    }

    /* --- the board ---------------------------------------------------------
       One row per step, placed in the column of the party performing it. A row
       that sends something spans two columns; a row where somebody decides
       something occupies one, which is how the board answers "who decided
       this?" without a sentence claiming it. */

    function clearBoard() {
      stopClock();
      clear(flow);
      flowEmpty.hidden = false;
      restParties();
    }

    function drawStep(entry, number) {
      var step = entry.step;
      var from = lane(step.actor);
      var to = step.to ? lane(step.to) : 0;

      var row = document.createElement("li");
      row.className = "flow__step";
      row.setAttribute("data-from", String(from));
      if (to) { row.setAttribute("data-to", String(to)); }
      row.setAttribute("data-state", entry.kind);
      row.setAttribute("data-kind", step.kind);

      var head = document.createElement("p");
      head.className = "flow__head";
      if (to) { head.setAttribute("data-dir", to > from ? "forward" : "back"); }

      span(head, "flow__number", COPY.stepLabel(number));
      span(head, "flow__actor", actorName(step.actor));
      if (to) {
        var arrow = span(head, "flow__arrow", to > from ? "→" : "←");
        arrow.setAttribute("aria-hidden", "true");
        var target = document.createElement("span");
        target.className = "flow__to";
        span(target, "visually-hidden", COPY.sendsTo + " ");
        span(target, "flow__to-name", actorName(step.to));
        head.appendChild(target);
      }
      var mark = span(head, "flow__mark", COPY.marks[entry.kind]);
      mark.setAttribute("aria-hidden", "true");
      span(head, "flow__state", COPY.stepStates[entry.kind]);
      row.appendChild(head);

      var what = document.createElement("p");
      what.className = "flow__what";
      what.textContent = step.what;
      row.appendChild(what);

      if (COPY.decisionLabels[step.kind]) {
        var decision = document.createElement("p");
        decision.className = "flow__decision";
        decision.textContent = COPY.decisionLabels[step.kind];
        row.appendChild(decision);
      }

      var line = document.createElement("p");
      line.className = "flow__result";
      line.textContent = entry.line;
      row.appendChild(line);

      flow.appendChild(row);
    }

    function stopClock() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    /* THE CONTROL DOES WHAT IT SAYS AT EVERY MOMENT IT IS ON SCREEN,
       including while a run is still filling in. A press then starts the flow
       again from the top, with whatever the settings say at that moment —
       which is what "Run the flow" means, and is the only reading that leaves
       the control doing something the whole time it is offered.

       An earlier version ignored a press while a run was in flight and marked
       the button instead. That was a control on screen doing nothing, and it
       hid a real defect with it: change a setting halfway through a run, press
       Run, and the press was swallowed while the board carried on drawing the
       previous settings' result. stopClock() cancels the one outstanding timer,
       so the interrupted chain cannot resume underneath the new one. */
    function runFlow() {
      if (runButton.hidden) { return; }

      var results = resultsNow();
      var delay = shell.prefersReducedMotion() ? 0 : STEP_DELAY;

      stopClock();
      clear(flow);
      flowEmpty.hidden = true;
      restParties();

      if (!delay) {
        results.forEach(function (entry, at) { drawStep(entry, at + 1); });
        finishRun(results);
        return;
      }

      shell.announce(COPY.announce.running, { immediate: true });
      draw(results, 0);
    }

    function draw(results, at) {
      drawStep(results[at], at + 1);
      if (at + 1 >= results.length) {
        finishRun(results);
        return;
      }
      timer = window.setTimeout(nextStep(results, at + 1), STEP_DELAY);
    }

    /** A closure per scheduled step, so the loop variable cannot move under
        the timer. ES5 has no block scope. */
    function nextStep(results, at) {
      return function () { draw(results, at); };
    }

    function finishRun(results) {
      timer = null;
      judge(results);
    }

    /* --- what a run means for this state ---------------------------------- */

    function stoppedEntry(results) {
      var found = null;
      results.forEach(function (entry) {
        if (!found && entry.kind === "stopped") { found = entry; }
      });
      return found;
    }

    function matches(current, ending) {
      if (ending.id !== current.expect) { return false; }
      if (current.expectPlacement && placement !== current.expectPlacement) {
        return false;
      }
      var ok = true;
      Object.keys(current.expectSettings || {}).forEach(function (key) {
        if (settings[key] !== current.expectSettings[key]) { ok = false; }
      });
      return ok;
    }

    /* Said when the learner runs something other than the run this step is
       about. It reports what they actually produced — which the board has
       already shown — and what the step is waiting for. Nothing is blocked:
       a run that is not the one asked for is still a true run. */
    function offTargetCopy(current, ending) {
      var words = COPY.offTarget;
      var wanted = outcome(current.expect);
      var body = [words.got(ending.label)];
      if (current.expectPlacement && placement !== current.expectPlacement) {
        body.push(words.wantLocal);
        return { cue: words.cue, body: body };
      }
      body.push(words.want(wanted.label));
      Object.keys(current.expectSettings || {}).forEach(function (key) {
        if (settings[key] === current.expectSettings[key]) { return; }
        COPY.settings.forEach(function (setting) {
          if (setting.id !== key) { return; }
          body.push(words.wantSetting(
            setting.label, optionText(setting, current.expectSettings[key])));
        });
      });
      return { cue: words.cue, body: body };
    }

    function judge(results) {
      var current = state();
      var ending = outcomeNow();
      var stopped = stoppedEntry(results);

      produced[ending.id] = true;
      showStatus(ending);

      var message = stopped
        ? COPY.announce.stopped(ending.label,
            results.indexOf(stopped) + 1, actorName(stopped.step.actor))
        : COPY.announce.ranTo(ending.label);

      /* A state with a question does not read the board until the question has
         been answered: the learner is being asked to classify an incident, and
         a run they made first would answer it for them. */
      var watching = current.expect && !(current.choices && !settled);

      if (watching && !matched) {
        if (matches(current, ending)) {
          matched = true;
          block(feedback, current.onExpect, "good");
          if (current.principle) { block(principle, current.principle, null); }
          message += " " + current.onExpect.cue + ".";
          offerNext();
        } else {
          var off = offTargetCopy(current, ending);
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

    /* --- the pieces of a state --------------------------------------------- */

    function renderNote(content) {
      if (!content) {
        /* Emptied as well as hidden. A hidden element still holding the last
           state's ticket is a difference two resets would not agree on, and
           it is text a reader could still reach. */
        clear(noteBody);
        clear(noteRows);
        noteTitle.textContent = "";
        noteRows.hidden = true;
        note.hidden = true;
        return;
      }
      noteTitle.textContent = content.title;
      plainParagraphs(noteBody, content.lines || []);
      clear(noteRows);
      (content.rows || []).forEach(function (row) {
        pair(noteRows, row.term, row.meaning);
      });
      noteRows.hidden = !(content.rows && content.rows.length);
      note.hidden = false;
    }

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
        var term = document.createElement("dt");
        var meaning = document.createElement("dd");
        term.textContent = entry.term;
        meaning.textContent = entry.definition;
        item.appendChild(term);
        item.appendChild(meaning);
        keyTermsList.appendChild(item);
      });
      keyTerms.hidden = false;
    }

    function renderRecap() {
      recapTitle.textContent = COPY.recap.flowTitle;
      recapTermsTitle.textContent = COPY.recap.termsTitle;
      clear(recapFlow);
      COPY.recap.lines.forEach(function (line) {
        var item = document.createElement("li");
        item.className = "recap__step";
        span(item, "recap__party", line.party);
        span(item, "recap__text", " " + line.text);
        if (line.decision) {
          var marker = document.createElement("span");
          marker.className = "recap__decision";
          marker.setAttribute("data-decision", line.decision);
          marker.textContent = COPY.recap.decisionNote + ": " + line.decision;
          item.appendChild(marker);
        }
        recapFlow.appendChild(item);
      });
      clear(recapTerms);
      Object.keys(COPY.glossary).forEach(function (key) {
        pair(recapTerms, COPY.glossary[key].term, COPY.glossary[key].definition);
      });
      recap.hidden = false;
    }

    function buildOwnWork() {
      ownTitle.textContent = COPY.ownWork.title;
      ownLead.textContent = COPY.ownWork.lead;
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
          answers[field.id] = input.value;
        });

        wrapper.appendChild(label);
        wrapper.appendChild(input);
        ownFields.appendChild(wrapper);
      });
    }

    function syncOwnWork() {
      shell.$$("[data-own]", ownFields).forEach(function (input) {
        input.value = answers[input.getAttribute("data-own")] || "";
      });
    }

    /* --- the choices -------------------------------------------------------
       A classification the evidence rules out is answered with the reason and
       the question stays open, so the learner corrects a model rather than
       collecting a mark. Nothing is counted. */

    function renderChoices(list) {
      choiceButtons = [];
      list.forEach(function (choice) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = COPY.glossary[choice.id].term;
        button.setAttribute("data-choice", choice.id);
        button.addEventListener("click", function () { answer(choice, button); });
        choices.appendChild(button);
        choiceButtons.push(button);
      });
    }

    /* The mark on the chosen control: a glyph anybody can see, plus its text
       equivalent for anybody who cannot. The feedback below says the same
       thing again in a sentence, so nothing rests on the glyph. */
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

    /* NOTHING HERE IS EVER PUT BEYOND USE. An answered classification keeps
       its mark and stays pressable, so pressing it again re-reads its reason —
       which is a thing a learner may reasonably want and is the only honest
       state for a control that is still on screen. The earlier version
       disabled the whole set once the question was settled, which left three
       dead controls in the panel; a control that no longer does anything
       should be gone, and these still do something.

       Only the first correct press settles the state, so pressing on
       afterwards cannot record a second classification or offer the route
       onward twice. */
    function answer(choice, button) {
      var already = settled;

      block(feedback, choice.feedback, choice.correct ? "good" : "warn");
      if (!button.getAttribute("data-state")) {
        mark(button, choice.correct ? "correct" : "rejected");
      }
      shell.announce(
        COPY.announce.answered(choice.feedback.cue, choice.feedback.body[0]),
        { immediate: true });

      if (!choice.correct || already) { return; }

      settled = true;
      diagnoses[index] = {
        ticket: state().aside.lines[0],
        verdict: choice.id
      };

      syncWorkspace();
      if (!state().expect) { offerNext(); }
    }

    /* --- what is on screen for this state ---------------------------------- */

    /** The controls, and nothing that is not doing a job on this state. */
    function syncWorkspace() {
      var current = state();
      var open = !current.opensAfterChoice || settled;
      var mode = open ? current.settingsMode : null;

      scenario.hidden = mode !== "values";
      if (mode === "values") { renderScenario(); }

      settingsGroup.hidden = mode !== "controls";
      settingsNote.textContent = COPY.settingsNote;

      placementGroup.hidden = !(current.placement && open);

      runButton.hidden = !(current.run && open);
      runButton.textContent =
        current.run === "worked" ? COPY.workedRunLabel : COPY.runLabel;

      /* The board is the workspace, and an empty one is still the three
         parties and the space between them — so it is on screen from the
         first state. The recap is the one state that is not about a run, and
         it takes the column instead. */
      var board = !current.recap;
      boardTitle.hidden = !board;
      parties.hidden = !board;
      flow.hidden = !board;
      flowEmpty.hidden = !board || flow.children.length > 0;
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
      taught(panelBody, current.body);

      if (current.hint) {
        hint.textContent = current.hint;
        hint.hidden = false;
      } else {
        hint.hidden = true;
      }

      feedback.hidden = true;
      principle.hidden = true;
      closing.hidden = true;
      nextLead.hidden = true;
      clear(choices);
      choiceButtons = [];

      renderNote(current.aside || null);
      renderKeyTerms(current);
      showParties(current.parties);
      clearBoard();

      /* One state owns the placement switch. Leaving it puts the setting back,
         because a switch the learner can no longer see must not still be
         changing what a run does. */
      if (!current.placement) { placement = AT_IDP; }
      syncSettings();
      syncWorkspace();

      if (current.choices) { renderChoices(current.choices); }

      recap.hidden = !current.recap;
      if (current.recap) { renderRecap(); }

      ownWork.hidden = !current.ownWork;
      if (current.ownWork) { syncOwnWork(); }

      quiz.hidden = true;

      if (current.closing) {
        taught(closing, current.closing);
        closing.hidden = false;
      }

      advance.hidden = !current.action;
      if (current.action) { advance.textContent = current.action; }
      finishButton.hidden = !finished();
      finishButton.textContent = COPY.finishLabel;
      quickCheckButton.hidden = !finished();
      quickCheckButton.textContent = COPY.quickCheck.title;

      progress.textContent = COPY.progress(index + 1, COPY.states.length);
      markArtefactPhase();

      if (focusPanel) { panelTitle.focus(); }
    }

    /* Present throughout so the learner can see where this is going, quiet
       until the recap makes taking the note away the remaining step. */
    function markArtefactPhase() {
      var ready = finished();
      artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
      artefactLead.textContent =
        ready ? COPY.artefactLead : COPY.artefactLeadPending;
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

    /* --- advancing ---------------------------------------------------------- */

    advance.addEventListener("click", function () {
      var current = state();

      /* A state with a demonstration performs it first. State two splits the
         one question into three before it explains anything. */
      if (current.reveal && !revealed) {
        revealed = true;
        renderNote(current.reveal.aside);
        block(feedback, current.reveal.feedback, null);
        offerNext();
        return;
      }

      if (finished()) { return; }

      index += 1;
      settled = false;
      matched = false;
      revealed = false;
      render();

      if (finished()) {
        shell.announce(COPY.announce.finished, { immediate: true });
      }
    });

    runButton.addEventListener("click", runFlow);

    /* Finish is the end of the teaching and leads to the note the learner takes
       away, which is the one thing left to do. */
    finishButton.addEventListener("click", function () {
      var copyButton = shell.$("[data-artefact-copy]");
      if (copyButton) { copyButton.focus(); }
    });

    /* --- the quick check ----------------------------------------------------
       Retrieval practice, one question at a time, with the technical reason for
       every option. Nothing is counted and the order is authored, so it reads
       the same on a reload and the same for two learners. */

    function question() { return COPY.quickCheck.questions[quizAt]; }

    function openQuickCheck() {
      quizAt = 0;
      quizTitle.textContent = COPY.quickCheck.title;
      quizLead.textContent = COPY.quickCheck.lead;
      quizBack.textContent = COPY.quickCheck.backLabel;
      recap.hidden = true;
      ownWork.hidden = true;
      quiz.hidden = false;
      drawQuestion();
      quizTitle.focus();
    }

    function closeQuickCheck() {
      quiz.hidden = true;
      recap.hidden = false;
      ownWork.hidden = false;
      quickCheckButton.focus();
    }

    function drawQuestion() {
      var current = question();
      quizProgress.textContent = COPY.quickCheck.progress(
        quizAt + 1, COPY.quickCheck.questions.length);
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
        button.addEventListener("click", function () { answerQuestion(option); });
        quizOptions.appendChild(button);
      });
    }

    /* Every option stays pressable after one has been answered, for the same
       reason as the classifications above and for one more: reading why
       another option does not fit is the useful half of retrieval practice,
       and there is nothing to protect here because nothing is counted. */
    function answerQuestion(chosen) {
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

    /* --- the artefact --------------------------------------------------------
       What the learner did: the runs they produced, how they read the two
       tickets, and whatever they wrote about a system of their own. An outcome
       they never produced is not in it, and a field they left blank is not
       in it. */

    function whereItEnded(each) {
      if (!each.stopsAt) { return COPY.artefactRanToEnd; }
      var list = each.stopsAt.indexOf("local") === -1
        ? COPY.flow.steps : COPY.flow.local;
      var stop = null;
      list.forEach(function (step) {
        if (step.id === each.stopsAt) { stop = step; }
      });
      return COPY.artefactStoppedAt(
        actorName(stop.actor), COPY.artefactQuestions[stop.kind]);
    }

    function runsSection() {
      var lines = [];
      COPY.outcomes.forEach(function (each) {
        if (!produced[each.id]) { return; }
        lines.push(COPY.artefactRun(each.label, whereItEnded(each)));
      });
      return lines;
    }

    function diagnosesSection() {
      var lines = [];
      Object.keys(diagnoses).forEach(function (at) {
        var entry = diagnoses[at];
        lines.push("- “" + entry.ticket + "”\n  Read as: **" +
          COPY.artefactVerdicts[entry.verdict] + "**.");
      });
      return lines;
    }

    function ownSection() {
      var lines = [];
      COPY.ownWork.fields.forEach(function (field) {
        var value = (answers[field.id] || "").replace(/\s+/g, " ").trim();
        if (!value) { return; }
        lines.push("- **" + field.label + "** " + value);
      });
      return lines;
    }

    ArtefactExport.register(shell.root, function () {
      if (!finished()) {
        return { ready: false, reason: COPY.artefactNotReady };
      }

      var parts = [
        "# " + COPY.artefactHeading,
        COPY.artefactIntro,
        "## " + COPY.artefactBoundaryHeading,
        COPY.artefactBoundary.join("\n\n")
      ];

      var runs = runsSection();
      if (runs.length) {
        parts.push("## " + COPY.artefactRunsHeading, runs.join("\n"));
      }
      var read = diagnosesSection();
      if (read.length) {
        parts.push("## " + COPY.artefactDiagnosesHeading, read.join("\n"));
      }
      var own = ownSection();
      if (own.length) {
        parts.push("## " + COPY.artefactOwnHeading, own.join("\n"));
      }
      parts.push("---", COPY.artefactNote);

      return {
        ready: true,
        filename: "who-are-you",
        markdown: parts.join("\n\n") + "\n"
      };
    });

    /* --- reset ---------------------------------------------------------------
       Everything: the settings, the placement, the board, the party statuses,
       the classifications, the runs the artefact reports, the quick check, the
       learner's own answers and the state pointer. A reset that leaves one
       party still reading "Signed in" is the commonest defect in this kind of
       activity. */

    shell.onReset(function () {
      stopClock();
      settings = {};
      Object.keys(DEFAULTS).forEach(function (key) {
        settings[key] = DEFAULTS[key];
      });
      placement = AT_IDP;
      index = 0;
      settled = false;
      matched = false;
      revealed = false;
      produced = {};
      diagnoses = {};
      answers = {};
      quizAt = 0;
      syncOwnWork();
      syncSettings();
      render({ silent: true });
    });

    lead.textContent = COPY.lead;
    renderObjectives();
    boardTitle.textContent = COPY.flowTitle;
    flowEmpty.textContent = COPY.flowEmpty;
    settingsLegend.textContent = COPY.settingsLegend;
    buildParties();
    buildSettings();
    buildPlacement();
    buildOwnWork();

    shell.reset({ silent: true });
    shell.announce(COPY.announce.ready, { immediate: true });
  });
})();
