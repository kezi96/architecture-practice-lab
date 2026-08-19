/* =========================================================================
   Who are you, and who says so? — behaviour
   -------------------------------------------------------------------------
   A ten-state Guided Technical Apprenticeship. Every learner-facing string is
   in COPY (copy.js); this file decides only what happens when.

   WHY A HORIZONTAL SWIMLANE
   The lesson is that two questions are answered in two different places, so
   the representation needs places — and it is a sequence, so it needs time as
   well. The board gives it both: three LANES, one per party, and one COLUMN
   per stage, running left to right. A stage card sits in the lane of the
   party performing it, so "which party checked who she is" and "which party
   decided what she may do" are answered by where the two check cards are. What
   moved is drawn as a labelled chip in the lane it ARRIVED in, so the
   credential going straight from Maya to the identity provider, skipping the
   lane between them, is a fact about the picture rather than a sentence.

   It was the other way round until a learner reported that step four had no
   Continue button. It had one; it was nine hundred pixels below the board,
   which was eight full-width rows tall for one run. Turning the board through
   ninety degrees costs nothing in meaning and makes one run about three
   hundred pixels tall, so on a laptop the whole state is on one screen.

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
   it reproducible and what the recap says. The pause between stages is there
   to make the order visible and is not a latency figure.

   NO STATE CAN BECOME IMPOSSIBLE TO LEAVE. A state declares the OUTCOME it is
   waiting for; a learner has CONTROLS. neededChanges() searches the whole
   setting space for the run the state accepts and reports the fewest control
   moves that reach it, so the answer to a run that was not the one being
   waited for always names a control and a value. It used to be authored per
   state, and state four authored none — see the note above neededChanges().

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
    var stepButton = shell.$('[data-hook="step-through"]');
    var board = shell.$('[data-hook="board"]');
    var scroller = shell.$('[data-hook="scroll"]');
    var boardTitle = shell.$('[data-hook="board-title"]');
    var parties = shell.$('[data-hook="parties"]');
    var flowEmpty = shell.$('[data-hook="flow-empty"]');
    var flow = shell.$('[data-hook="flow"]');
    var verdict = shell.$('[data-hook="verdict"]');
    var verdictMark = shell.$('[data-hook="verdict-mark"]');
    var verdictLine = shell.$('[data-hook="verdict-line"]');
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

    /** How long each stage stays alone on the board before the next arrives.
        Not one number, because the stages are not one kind of event. A stage
        that crosses from one party to another is the moment the whole activity
        is about, and a stage where somebody DECIDES something is the moment
        the learner is being asked to notice — so both are given longer than a
        stage that stays inside a lane and produces nothing.

        The old board gave every step 300ms and finished in 2.4 seconds, which
        was too fast to see the token leave the identity provider. These add up
        to about six and a half seconds for the nine stages, which is long
        enough to follow and short enough to watch twice.

        THIS IS NOT A LATENCY MODEL. Nothing here is measured, and the recap
        says so. The pause exists to make the order visible. */
    var PACE = { cross: 700, decide: 850, settle: 550 };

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

    /* --- what is on the board right now ------------------------------------
       The stages of a run are worked out once, when the run starts, and then
       drawn one at a time. Two things follow, and both are deliberate. A
       setting changed halfway through does not half-apply — the board finishes
       drawing the run it started, and the control says Run the flow again
       rather than Replay. And stepping through by hand and watching it play
       draw exactly the same stages in exactly the same order, which is what
       lets the tests drive the slow path without waiting for timers. */
    var drawn = null;         // the stages of the run being drawn, or null
    var drawnAt = 0;          // how many of them are on the board
    var drawnContext = null;  // the settings that run was worked out from
    var ranKey = null;        // the same, once it has finished drawing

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

    function holds(where, when) {
      var all = true;
      Object.keys(when).forEach(function (key) {
        if (where[key] !== when[key]) { all = false; }
      });
      return all;
    }

    function outcomeIn(where) {
      var found = null;
      var fallback = null;
      COPY.outcomes.forEach(function (each) {
        if (!each.when) {
          if (each.fallback) { fallback = each; }
          return;
        }
        if (!found && holds(where, each.when)) { found = each; }
      });
      return found || fallback;
    }

    function outcomeNow() { return outcomeIn(context()); }

    /* --- what would satisfy this state -------------------------------------
       EVERY COMBINATION, ENUMERATED. Three settings of two values and a
       placement of two: sixteen, and only ever eight of those on a state that
       does not offer the placement control. Small enough to search exactly,
       and searching it exactly is the point.

       A state says which OUTCOME it is waiting for. What a learner has in
       front of them is a set of CONTROLS. Nothing in the data connects the
       two, so the guidance after a run that was not the one being waited for
       used to be authored per state — and state four, which needs three
       settings to line up, authored none of it. A learner who had moved a
       second control was told their run was wrong and never told which control
       to move, and there was no route out of the state except guessing. That
       is what this replaces: the changes are derived, so a state cannot be
       shipped without them, and `noDeadEnds` in the test suite walks every
       combination of every run state to prove it. */

    function combinations(current) {
      var out = [];
      var free = !!current.placement;
      COPY.placement.options.forEach(function (place) {
        if (!free && place.value !== placement) { return; }
        COPY.settings[0].options.forEach(function (first) {
          COPY.settings[1].options.forEach(function (second) {
            COPY.settings[2].options.forEach(function (third) {
              var combo = { placement: place.value };
              combo[COPY.settings[0].id] = first.value;
              combo[COPY.settings[1].id] = second.value;
              combo[COPY.settings[2].id] = third.value;
              out.push(combo);
            });
          });
        });
      });
      return out;
    }

    /** Does this combination produce the run the state is waiting for? */
    function satisfies(current, where) {
      var ending = outcomeIn(where);
      if (!ending || ending.id !== current.expect) { return false; }
      if (current.expectPlacement && where.placement !== current.expectPlacement) {
        return false;
      }
      var ok = true;
      Object.keys(current.expectSettings || {}).forEach(function (key) {
        if (where[key] !== current.expectSettings[key]) { ok = false; }
      });
      return ok;
    }

    function differences(from, to) {
      var out = [];
      COPY.settings.forEach(function (setting) {
        if (from[setting.id] !== to[setting.id]) {
          out.push({
            label: setting.label,
            value: optionText(setting, to[setting.id])
          });
        }
      });
      if (from.placement !== to.placement) {
        out.push({
          label: COPY.placement.label,
          value: optionText(COPY.placement, to.placement)
        });
      }
      return out;
    }

    /** The fewest control moves from what the learner has set to a run this
        state accepts. Empty only if no combination satisfies the state, which
        would be a defect in the state rather than something to phrase around,
        and which the suite fails on. */
    function neededChanges(current) {
      var now = context();
      var best = null;
      combinations(current).forEach(function (combo) {
        if (!satisfies(current, combo)) { return; }
        var diff = differences(now, combo);
        if (!best || diff.length < best.length) { best = diff; }
      });
      return best || [];
    }

    function stopPosition(list, ending) {
      var at = -1;
      if (!ending.stopsAt) { return at; }
      list.forEach(function (each, position) {
        if (each.id === ending.stopsAt) { at = position; }
      });
      return at;
    }

    /** What one stage produced this time, or nothing if it has nothing to add.

        A stage that never ran returns nothing: the card already says Never
        happened, in words and in an unfilled dashed outline, and a line under
        it saying the same thing again is the visible duplication the layer
        rule exists to stop. So does a stage whose result is entirely carried
        by the chip beside it — the action carried out is the Allowed chip and
        the party status line, and does not need a third copy. */
    function lineFor(step, kind) {
      if (kind === "notRun") { return null; }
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
      return null;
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
        /* Named cueLine rather than verdict: the board below has a verdict
           banner of its own, and two things called the same thing in one file
           is how the wrong one gets written to. */
        var cueLine = document.createElement("p");
        cueLine.className = "feedback__verdict";
        tips.write(cueLine, content.cue, shown);
        node.appendChild(cueLine);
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
       The LANES of the board, and the state layer: what each party is
       responsible for, and what is true of it right now. One lane per party,
       stacked; the stages of a run march across them left to right. So a
       card's lane says who did it and its column says when, and neither has to
       be claimed in a sentence.

       THE MARK BESIDE EACH NAME is a quiet outline, not a picture: a person
       for Maya, a window for the application she is using, a card index for
       the service that holds the accounts. It is drawn rather than lettered
       because three lanes of identical grey headings are hard to keep hold of
       while a chip is moving between them, and it is aria-hidden because the
       name beside it already says the same thing. Nothing here is a mascot. */

    /* Primitives with numbers on them rather than one long path string, which
       is both easier to read and the only form scripts/check-copy.py will
       have: a path of fourteen tokens is a fourteen-word string literal
       outside COPY as far as that lint is concerned, and it is right not to
       take my word for which long strings are prose. */
    var SHAPES = {
      "act-user": [
        ["circle", { cx: 12, cy: 8, r: 4 }],
        ["path", { d: "M4 21a8 8 0 0 1 16 0" }]
      ],
      "act-app": [
        ["rect", { x: 3, y: 5, width: 18, height: 14, rx: 2 }],
        ["path", { d: "M3 10h18" }]
      ],
      "act-idp": [
        ["rect", { x: 4, y: 4, width: 16, height: 16, rx: 2 }],
        ["path", { d: "M8 10h8" }],
        ["path", { d: "M8 14h5" }]
      ]
    };

    var partyStatus = {};
    var partyCards = {};

    function shapeFor(id) {
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "party__mark");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      (SHAPES[id] || []).forEach(function (shape) {
        var node = document.createElementNS(
          "http://www.w3.org/2000/svg", shape[0]);
        Object.keys(shape[1]).forEach(function (name) {
          node.setAttribute(name, String(shape[1][name]));
        });
        svg.appendChild(node);
      });
      return svg;
    }

    function buildParties() {
      clear(parties);
      partyStatus = {};
      partyCards = {};
      parties.setAttribute("aria-label", COPY.partiesTitle);
      COPY.actors.forEach(function (each, at) {
        var item = document.createElement("li");
        item.className = "party";
        item.setAttribute("data-party", each.id);
        item.setAttribute("data-lane", String(at + 1));

        var head = document.createElement("p");
        head.className = "party__head";
        head.appendChild(shapeFor(each.id));
        span(head, "party__name", each.name);
        item.appendChild(head);

        span(item, "party__holds", each.holds);
        partyStatus[each.id] = span(item, "party__status", each.resting);

        partyCards[each.id] = item;
        parties.appendChild(item);
      });
    }

    /* How many of the three lanes this state has. Two on the states before the
       identity provider is introduced: its card is the term "identity
       provider" on screen, and a card cannot be on screen two states before
       anything defines it. The count is also the number of lane rows, so the
       two lanes fill the board rather than leaving a gap where the third one
       will be. */
    function showParties(count) {
      var wanted = typeof count === "number" ? count : COPY.actors.length;
      parties.setAttribute("data-count", String(wanted));
      flow.setAttribute("data-count", String(wanted));
      /* The grid owns the lane rows, so it is the one that has to know how
         many there are — otherwise the two lanes leave a third empty row
         underneath them waiting for a party that has not arrived. */
      board.setAttribute("data-count", String(wanted));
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

    function showStatus(ending, where) {
      var key = ending.status;
      if (where.placement !== AT_IDP && key === "allowed") { key = "localAllowed"; }
      var lines = COPY.status[key];
      var done = COPY.actions[where.action].done;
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
          /* The run control has to be told: a setting moved means the next
             press is no longer a replay of what is on the board. */
          refreshRunControls();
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
          refreshRunControls();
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
       ONE COLUMN PER STAGE, LEFT TO RIGHT; one lane per party, top to bottom.
       A stage card sits in the lane of the party performing it and in the
       column of its number, so the picture answers two questions at once —
       who did this, and when — and answers them by position rather than by a
       sentence.

       WHAT MOVES IS DRAWN SEPARATELY FROM WHO MOVED IT. A stage that sends
       something puts a chip in the RECEIVING lane, in the same column, with an
       arrow saying which way it travelled. So the credential chip appears in
       the identity provider's lane with Maya's card two lanes above it and the
       expenses application's lane untouched between them, and a learner who
       reads nothing but the chips still sees that the password did not go
       through the application.

       This replaced a vertical list of eight full-width rows. That list was
       accurate and unreadable: nine hundred pixels of scrolling for one run,
       with the two decisions too far apart to compare. Nothing about the model
       changed here — only where it is drawn. */

    function clearBoard() {
      stopClock();
      clear(flow);
      drawn = null;
      drawnAt = 0;
      drawnContext = null;
      /* Cleared with the board. A run belonging to the state the learner has
         just left must not leave the control on the next state offering to
         replay something that is not on it. */
      ranKey = null;
      hideVerdict();
      flowEmpty.hidden = false;
      restParties();
    }

    function hideVerdict() {
      verdict.hidden = true;
      verdict.removeAttribute("data-result");
      verdictMark.textContent = "";
      verdictLine.textContent = "";
    }

    /** The card for one stage, in its party's lane and its own column. */
    function drawStage(entry, number, total) {
      var step = entry.step;
      var from = lane(step.actor);
      var to = step.to ? lane(step.to) : 0;

      var card = document.createElement("li");
      card.className = "stage";
      card.setAttribute("data-lane", String(from));
      card.setAttribute("data-column", String(number));
      card.setAttribute("data-state", entry.kind);
      card.setAttribute("data-kind", step.kind);

      var head = document.createElement("p");
      head.className = "stage__head";
      var number_ = span(head, "stage__number", COPY.stepLabel(number));
      number_.setAttribute("aria-hidden", "true");
      span(head, "visually-hidden", COPY.stageOf(number, total) + ". ");
      span(head, "stage__actor", actorName(step.actor));
      var mark = span(head, "stage__mark", COPY.marks[entry.kind]);
      mark.setAttribute("aria-hidden", "true");
      span(head, "stage__state", COPY.stepStates[entry.kind]);
      card.appendChild(head);

      var what = document.createElement("p");
      what.className = "stage__what";
      what.textContent = step.what;
      card.appendChild(what);

      if (COPY.decisionLabels[step.kind]) {
        var decision = document.createElement("p");
        decision.className = "stage__decision";
        span(decision, "stage__decision-name", COPY.decisionLabels[step.kind]);
        span(decision, "stage__decision-question",
          COPY.decisionQuestions[step.kind]);
        card.appendChild(decision);
      }

      /* Something a stage produces without sending it anywhere — the session
         — is a badge on the card rather than a chip beside it. It did not
         travel, so drawing it travelling would be a small lie, and it belongs
         to the lane that holds it. */
      if (step.carries && !to && entry.kind === "done") {
        var badge = document.createElement("p");
        badge.className = "stage__badge";
        badge.setAttribute("data-kind", step.kind);
        badge.textContent = step.carries;
        card.appendChild(badge);
      }

      if (entry.line) {
        var line = document.createElement("p");
        line.className = "stage__result";
        line.textContent = entry.line;
        card.appendChild(line);
      }

      flow.appendChild(card);

      if (to && entry.kind !== "notRun") { drawChip(entry, number, from, to); }
    }

    /** The thing that moved, drawn in the lane it arrived in. */
    function drawChip(entry, number, from, to) {
      var step = entry.step;
      var carries = step.carries;
      if (step.kind === "result") {
        carries = COPY.resultCarries[entry.kind === "done" ? "allowed" : "denied"];
      }
      if (!carries) { return; }

      var chip = document.createElement("li");
      chip.className = "chip";
      chip.setAttribute("data-lane", String(to));
      chip.setAttribute("data-column", String(number));
      chip.setAttribute("data-dir", to > from ? "down" : "up");
      chip.setAttribute("data-kind", step.kind);

      var arrow = span(chip, "chip__arrow", to > from ? "↓" : "↑");
      arrow.setAttribute("aria-hidden", "true");
      var label = span(chip, "chip__label", carries);
      label.setAttribute("aria-hidden", "true");
      span(chip, "visually-hidden",
        COPY.chipReading(actorName(step.actor), carries, actorName(step.to)));

      flow.appendChild(chip);
    }

    function stopClock() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    /** How long this stage keeps the board to itself. */
    function paceFor(step) {
      if (COPY.decisionLabels[step.kind]) { return PACE.decide; }
      if (step.to && step.to !== step.actor) { return PACE.cross; }
      return PACE.settle;
    }

    function playing() { return timer !== null; }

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
      startRun();
      if (shell.prefersReducedMotion()) {
        while (drawnAt < drawn.length) { advanceStage(); }
        finishRun();
        return;
      }
      shell.announce(COPY.announce.running, { immediate: true });
      advanceStage();
      schedule();
    }

    /** One stage at a time, on the learner's own press. The same stages in the
        same order as a played run: this is a different pace, not a different
        board. */
    function stepFlow() {
      if (stepButton.hidden) { return; }
      stopClock();
      if (!drawn || drawnAt >= drawn.length) { startRun(); }
      advanceStage();
      if (drawnAt >= drawn.length) { finishRun(); }
      else {
        shell.announce(COPY.announce.stage(drawnAt, drawn.length), { immediate: true });
        refreshRunControls();
      }
    }

    function startRun() {
      stopClock();
      clear(flow);
      hideVerdict();
      restParties();
      /* Back to stage one, because that is where the run is about to start. */
      if (scroller && typeof scroller.scrollLeft === "number") {
        scroller.scrollLeft = 0;
      }
      flowEmpty.hidden = true;
      drawnContext = context();
      drawn = resultsNow();
      drawnAt = 0;
      ranKey = null;
    }

    /** A settings combination as one comparable string, so the run control can
        tell "press this and you get the same board again" from "press this and
        you get a different one". */
    function keyOf(where) {
      if (!where) { return null; }
      return [where.placement, where.credential, where.groups,
              where.action].join("/");
    }

    function advanceStage() {
      drawStage(drawn[drawnAt], drawnAt + 1, drawn.length);
      drawnAt += 1;
      follow();
    }

    /* THE BOARD FOLLOWS THE FLOW. Nine columns do not always fit the space
       they are given, and the two checks the learner is being asked to compare
       are four columns apart — so a board that stayed where it was would put
       the authorisation check off the right-hand edge exactly when it matters.
       Scrolling the container as each stage lands means the learner watches
       the flow travel instead of hunting for where it went.

       ONLY THE CONTAINER MOVES. scrollIntoView would take every ancestor with
       it and throw the page around; setting scrollLeft cannot. And it is a
       no-op when the board already fits, which is the common case on a wide
       screen — nothing moves unless something would otherwise be out of
       sight. */
    function follow() {
      if (!scroller || typeof scroller.scrollLeft !== "number") { return; }
      var card = flow.children[flow.children.length - 1];
      if (!card || typeof card.offsetLeft !== "number") { return; }
      var room = scroller.clientWidth;
      if (scroller.scrollWidth <= room) { return; }

      var left = card.offsetLeft - scroller.offsetLeft;
      var right = left + card.offsetWidth;
      var margin = card.offsetWidth;
      if (right > scroller.scrollLeft + room) {
        scroller.scrollLeft = Math.min(
          right + margin - room, scroller.scrollWidth - room);
      } else if (left < scroller.scrollLeft) {
        scroller.scrollLeft = Math.max(0, left - margin);
      }
    }

    function schedule() {
      if (drawnAt >= drawn.length) { finishRun(); return; }
      timer = window.setTimeout(tick, paceFor(drawn[drawnAt - 1].step));
    }

    function tick() {
      timer = null;
      advanceStage();
      schedule();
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

    /* Said when the learner produces a run other than the one this state is
       waiting for. The heading is what happened, in the words the systems
       would use; the body is the control to move and the value to move it to.
       Nothing is blocked and nothing is scolded: a run that is not the one
       being waited for is still a true run, and the board has just shown it. */
    function offTargetCopy(current, ending) {
      var words = COPY.offTarget;
      var body = neededChanges(current).map(function (each) {
        return words.change(each.label, each.value);
      });
      body.push(words.then);
      return { cue: ending.happened, body: body };
    }

    /* The board finishes drawing the run it started, so everything judged here
       is judged against the settings that run was drawn from — not against
       whatever the controls say by the time the last stage lands. */
    function finishRun() {
      timer = null;
      ranKey = keyOf(drawnContext);
      showVerdict(drawn);
      refreshRunControls();
      judge(drawn);
    }

    /** The one fact the picture is for, named once it has been watched. */
    function showVerdict(results) {
      var stopped = stoppedEntry(results);
      var key = !stopped ? "allowed"
        : stopped.step.kind === "authentication" ? "refused" : "denied";
      var words = COPY.verdicts[key];
      verdict.setAttribute("data-result", key);
      verdictMark.textContent = words.mark;
      verdictLine.textContent = words.line;
      verdict.hidden = false;
    }

    function judge(results) {
      var current = state();
      var ending = outcomeIn(drawnContext);
      var stopped = stoppedEntry(results);

      produced[ending.id] = true;
      showStatus(ending, drawnContext);

      var message = stopped
        ? COPY.announce.stopped(ending.label,
            results.indexOf(stopped) + 1, actorName(stopped.step.actor))
        : COPY.announce.ranTo(ending.label);

      /* A state with a question does not read the board until the question has
         been answered: the learner is being asked to classify an incident, and
         a run they made first would answer it for them. */
      var watching = current.expect && !(current.choices && !settled);

      if (watching && !matched) {
        if (satisfies(current, drawnContext)) {
          matched = true;
          block(feedback, current.onExpect, "good");
          if (current.principle) { block(principle, current.principle, null); }
          message += " " + current.onExpect.cue + ".";
          offerNext();
        } else {
          var off = offTargetCopy(current, ending);
          block(feedback, off, "caution");
          message += " " + off.body[0];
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

    function openNow(current) {
      return !current.opensAfterChoice || settled;
    }

    /* THE TWO RUN CONTROLS, AND WHAT EACH SAYS AT THIS MOMENT.

       Run the flow becomes Replay the flow once a run has finished and nothing
       has been changed since, because that is then what the next press does.
       Move any control and it goes back, because the next press will produce a
       different board and calling that a replay would be a lie.

       Step through is absent in exactly one situation: the board already shows
       a complete run of the settings as they stand, so a press would draw
       nothing. It is there before a run, part-way through one, and again the
       moment a setting moves — because a moved setting means the next press
       starts a fresh run at stage one, which is a thing it can do. A control
       with no job should be gone; a control with a job should be there. */
    function refreshRunControls() {
      var current = state();
      var open = openNow(current);
      var replay = ranKey !== null && ranKey === keyOf(context());
      var partway = drawn && drawnAt > 0 && drawnAt < drawn.length;
      var nothingLeft = drawn && drawnAt >= drawn.length && replay;

      runButton.hidden = !(current.run && open);
      runButton.textContent = replay ? COPY.replayLabel
        : current.run === "worked" ? COPY.workedRunLabel : COPY.runLabel;

      stepButton.hidden = !(current.run && open && !nothingLeft);
      stepButton.textContent =
        partway ? COPY.nextStageLabel : COPY.stepThroughLabel;
    }

    /** The controls, and nothing that is not doing a job on this state. */
    function syncWorkspace() {
      var current = state();
      var open = openNow(current);
      var mode = open ? current.settingsMode : null;

      scenario.hidden = mode !== "values";
      if (mode === "values") { renderScenario(); }

      settingsGroup.hidden = mode !== "controls";
      settingsNote.textContent = COPY.settingsNote;

      placementGroup.hidden = !(current.placement && open);

      refreshRunControls();

      /* The board is the workspace, and an empty one is still the lanes and
         the space between them — so it is on screen from the first state. Two
         states are not about a run and do not carry it: the recap, and the
         first diagnosis, where the whole task is to read a ticket and a board
         inviting a run would offer to answer the question. */
      var showBoard = !current.recap && !current.hideBoard;
      board.hidden = !showBoard;
      flowEmpty.textContent =
        current.run && open ? COPY.flowEmptyReady(runButton.textContent)
                    : COPY.flowEmptyWaiting;
      flowEmpty.hidden = !showBoard || flow.children.length > 0;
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
      finishButton.textContent = COPY.takeAwayLabel;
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
    stepButton.addEventListener("click", stepFlow);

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
    settingsLegend.textContent = COPY.settingsLegend;
    buildParties();
    buildSettings();
    buildPlacement();
    buildOwnWork();

    shell.reset({ silent: true });
    shell.announce(COPY.announce.ready, { immediate: true });
  });
})();
