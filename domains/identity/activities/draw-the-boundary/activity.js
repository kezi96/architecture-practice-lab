/* =========================================================================
   Draw the boundary — behaviour
   -------------------------------------------------------------------------
   An eight-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js); this file decides only what happens when.

   THE ONE COMPUTED THING
   Which legs cross is not authored. It is derived, every time, from the
   boundary the learner has drawn:

       crosses(leg) === inside(leg.from) !== inside(leg.to)

   That single line is the activity. Move a card between the regions and the
   answer changes underneath the same flow, which is why the mechanic teaches
   something a diagram of a boundary could not.

   WHY TWO REGIONS AND A LINE
   A trust boundary is a line, and the only question worth asking of a line is
   what crosses it. Two regions with a frontier answer that by position.
   Rejected: nested boxes (a boundary is not containment — the Admin console
   is inside the line and on the public internet), a staged trace (the legs
   never change; the line does), and drawn connectors (a route from one region
   to the other has to be drawn badly at 320px, and the crossing is better
   drawn where it actually happens: on the line). The full reasoning is in the
   header of activity.html.

   NOTHING IS SIMULATED. The estate is fixed data and no number on the page is
   modelled: the only counts are counts of legs that crossed.

   NO ANSWER LEAKAGE. A leg says nothing about whether it crosses until the
   learner has run the flow. The verdict is the consequence of an action, not
   a label sitting on the page waiting to be read.

   Ids are never used to find anything. The shell renames every id at attach
   time so the activity can appear twice on one page; lookups go through
   shell.$ and data-hook, and every id this file creates carries
   shell.namespace itself.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="draw-the-boundary"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var canvas = shell.$('[data-hook="canvas"]');
      var canvasTitle = shell.$('[data-hook="canvas-title"]');
      var canvasNote = shell.$('[data-hook="canvas-note"]');
      var outsideTitle = shell.$('[data-hook="outside-title"]');
      var outsideList = shell.$('[data-hook="outside"]');
      var outsideEmpty = shell.$('[data-hook="outside-empty"]');
      var insideTitle = shell.$('[data-hook="inside-title"]');
      var insideList = shell.$('[data-hook="inside"]');
      var insideEmpty = shell.$('[data-hook="inside-empty"]');
      var crossingsList = shell.$('[data-hook="crossings"]');
      var crossingsTitle = shell.$('[data-hook="crossings-title"]');
      var crossingsNote = shell.$('[data-hook="crossings-note"]');

      var flowBlock = shell.$('[data-hook="flow"]');
      var flowTitle = shell.$('[data-hook="flow-title"]');
      var runButton = shell.$('[data-hook="run"]');
      var legsList = shell.$('[data-hook="legs"]');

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
        glossary: COPY.glossary,
        namespace: shell.namespace
      });

      /* --- the estate, indexed once -------------------------------------- */

      var SYSTEM = {};
      var LEG = {};
      var FLOW = {};

      COPY.estate.systems.forEach(function (each) { SYSTEM[each.id] = each; });
      COPY.estate.flows.forEach(function (each) {
        FLOW[each.id] = each;
        each.legs.forEach(function (leg) { LEG[leg.id] = leg; });
      });

      function nameOf(id) {
        return SYSTEM[id] ? SYSTEM[id].name : id;
      }

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var inside = {};            // system id -> true
      var selection = null;       // {kind: "system"|"leg", id, source}
      var ran = false;            // this state's flow has been run since entry
      var crossed = [];           // leg ids that crossed on the last run
      var readLegs = {};          // leg id -> the line the learner read
      var lastBoundary = null;    // the boundary the learner last had drawn
      var shown = false;          // this state's worked example has run
      var done = {};              // task id -> true, for this state
      var answered = {};          // retrieval item id -> true
      var written = {};           // own-work field id -> what was typed
      var counted = 0;            // own-work lines the live region last said
      var complete = false;

      function state() { return COPY.states[index]; }

      function finished() { return index >= COPY.states.length - 1; }

      function flowNow() {
        return state().flow ? FLOW[state().flow] : null;
      }

      /* THE ONE COMPUTED THING. Everything the activity teaches comes out of
         this comparison, and it is re-asked every time the boundary moves. */
      function isInside(id) { return Boolean(inside[id]); }

      function crosses(leg) {
        return isInside(leg.from) !== isInside(leg.to);
      }

      function crossingLegs() {
        var flow = flowNow();
        if (!flow) { return []; }
        return flow.legs.filter(crosses).map(function (leg) { return leg.id; });
      }

      /* --- small DOM helpers ---------------------------------------------- */

      function clear(target) {
        while (target.firstChild) { target.removeChild(target.firstChild); }
      }

      function defined() { return state().keyTerms || []; }

      function taught(target, lines) {
        clear(target);
        lines.forEach(function (line) {
          var paragraph = document.createElement("p");
          tips.write(paragraph, line, defined());
          target.appendChild(paragraph);
        });
      }

      function block(target, content, tone) {
        clear(target);
        if (tone) { target.setAttribute("data-tone", tone); }
        else { target.removeAttribute("data-tone"); }
        if (content.cue) {
          var verdict = document.createElement("p");
          verdict.className = "feedback__verdict";
          verdict.textContent = content.cue;
          target.appendChild(verdict);
        }
        content.body.forEach(function (line) {
          var paragraph = document.createElement("p");
          tips.write(paragraph, line, defined());
          target.appendChild(paragraph);
        });
        target.hidden = false;
      }

      function span(parent, className, text) {
        var element = document.createElement("span");
        element.className = className;
        element.textContent = text;
        parent.appendChild(element);
        return element;
      }

      function sentence(target, className, text) {
        var paragraph = document.createElement("p");
        paragraph.className = className;
        paragraph.textContent = text;
        target.appendChild(paragraph);
        return paragraph;
      }

      /** A labelled fact in the readout: the label, then the value. */
      function fact(target, label, value) {
        var row = document.createElement("div");
        row.className = "readout__fact";
        span(row, "readout__label", label);
        span(row, "readout__value", value);
        target.appendChild(row);
      }

      /* --- the canvas -------------------------------------------------------
         Two regions and the line between them. Which region a card is drawn in
         IS its membership; the sentence on the card says the same thing for a
         reader who cannot see the layout. */

      function cardFor(each) {
        var item = document.createElement("li");
        item.className = "system";
        item.setAttribute("data-system", each.id);
        item.setAttribute("data-kind", each.kind);
        item.setAttribute("data-side", isInside(each.id) ? "in" : "out");

        var button = document.createElement("button");
        button.type = "button";
        button.className = "system__self";
        span(button, "system__name", each.name);
        span(button, "system__kind", COPY.kindWords[each.kind]);
        span(button, "system__reach", each.reach);
        /* The one thing a reader who cannot see the two regions would
           otherwise have to infer from position. */
        span(button, "system__side visually-hidden",
          isInside(each.id) ? COPY.canvas.sideInside : COPY.canvas.sideOutside);
        span(button, "system__badge", "").hidden = true;
        button.addEventListener("click", function () {
          selectSystem(each.id, "learner");
        });
        item.appendChild(button);

        /* The move control exists only where the state asks for a boundary.
           A control with no job on the current state is absent, not inert. */
        if (state().movable) {
          var move = document.createElement("button");
          move.type = "button";
          move.className = "system__move";
          move.setAttribute("data-move", each.id);
          move.textContent = isInside(each.id)
            ? COPY.canvas.moveOut : COPY.canvas.moveIn;
          move.addEventListener("click", function () {
            moveSystem(each.id);
          });
          item.appendChild(move);
        }
        return item;
      }

      function drawCanvas() {
        canvasTitle.textContent = COPY.canvas.title;
        canvasNote.textContent = COPY.canvas.note;
        outsideTitle.textContent = COPY.canvas.outsideTitle;
        insideTitle.textContent = COPY.canvas.insideTitle;
        clear(outsideList);
        clear(insideList);

        COPY.estate.systems.forEach(function (each) {
          (isInside(each.id) ? insideList : outsideList)
            .appendChild(cardFor(each));
        });

        outsideEmpty.textContent = COPY.canvas.outsideEmpty;
        outsideEmpty.hidden = outsideList.children.length > 0;
        insideEmpty.textContent = COPY.canvas.insideEmpty;
        insideEmpty.hidden = insideList.children.length > 0;

        /* Kept for the note: the boundary the learner last had drawn, before
           the recap took the canvas away. */
        lastBoundary = {
          inside: COPY.estate.systems.filter(function (each) {
            return isInside(each.id);
          }).map(function (each) { return each.name; }),
          outside: COPY.estate.systems.filter(function (each) {
            return !isInside(each.id);
          }).map(function (each) { return each.name; })
        };

        drawCrossings();
      }

      /* The chips that sit across the line. They exist only once the flow has
         been run: a crossing is the consequence of running, not a label the
         page was already showing. */
      function drawCrossings() {
        crossingsTitle.textContent = COPY.canvas.crossingsTitle;
        clear(crossingsList);

        if (!flowNow() || !ran) {
          crossingsNote.textContent = flowNow()
            ? COPY.canvas.crossingsUnrun : "";
          crossingsNote.hidden = !flowNow();
          return;
        }
        if (!crossed.length) {
          crossingsNote.textContent = COPY.canvas.crossingsNone;
          crossingsNote.hidden = false;
          return;
        }
        crossingsNote.hidden = true;
        crossed.forEach(function (id) {
          var leg = LEG[id];
          var item = document.createElement("li");
          item.className = "crossing";
          item.setAttribute("data-crossing", id);

          var button = document.createElement("button");
          button.type = "button";
          button.className = "crossing__self";
          span(button, "crossing__word", COPY.canvas.crossingWord);
          span(button, "crossing__leg",
            COPY.canvas.crossingLabel(nameOf(leg.from), nameOf(leg.to)));
          button.addEventListener("click", function () {
            selectLeg(id, "learner");
          });
          item.appendChild(button);
          crossingsList.appendChild(item);
        });
      }

      /* --- the flow --------------------------------------------------------- */

      function drawFlow() {
        var flow = flowNow();
        flowBlock.hidden = !flow;
        clear(legsList);
        if (!flow) {
          flowTitle.textContent = "";
          return;
        }
        flowTitle.textContent = flow.name;
        runButton.textContent = ran ? COPY.flow.rerunLabel : COPY.flow.runLabel;

        flow.legs.forEach(function (leg, at) {
          var item = document.createElement("li");
          item.className = "leg";
          item.setAttribute("data-leg", leg.id);
          /* On the row itself as well as on its word, so the stylesheet can
             weight a crossing row without needing a parent selector. */
          item.setAttribute("data-verdict", ran ? verdictKind(leg) : "unrun");

          var button = document.createElement("button");
          button.type = "button";
          button.className = "leg__self";
          span(button, "leg__order", COPY.flow.legLabel(at + 1, flow.legs.length));
          span(button, "leg__ends",
            COPY.readout.legTitle(nameOf(leg.from), nameOf(leg.to)));
          span(button, "leg__action", leg.action);

          /* NO ANSWER LEAKAGE. Until the flow has been run, a leg says
             nothing at all about the boundary. */
          var verdict = span(button, "leg__verdict",
            ran ? verdictWord(leg) : COPY.flow.unrun);
          verdict.setAttribute("data-verdict",
            ran ? verdictKind(leg) : "unrun");

          button.addEventListener("click", function () {
            selectLeg(leg.id, "learner");
          });
          item.appendChild(button);
          legsList.appendChild(item);
        });
        markLegs();
      }

      function verdictKind(leg) {
        if (crosses(leg)) { return "crosses"; }
        return isInside(leg.from) ? "inside" : "outside";
      }

      function verdictWord(leg) {
        var kind = verdictKind(leg);
        if (kind === "crosses") { return COPY.flow.crosses; }
        return kind === "inside" ? COPY.flow.inside : COPY.flow.outside;
      }

      function markLegs() {
        shell.$$("[data-leg]").forEach(function (item) {
          var id = item.getAttribute("data-leg");
          var isSelected = selection && selection.kind === "leg" &&
            selection.id === id;
          if (isSelected) { item.setAttribute("data-mark", selection.source); }
          else { item.removeAttribute("data-mark"); }
        });
        shell.$$("[data-crossing]").forEach(function (item) {
          var id = item.getAttribute("data-crossing");
          var isSelected = selection && selection.kind === "leg" &&
            selection.id === id;
          if (isSelected) { item.setAttribute("data-mark", selection.source); }
          else { item.removeAttribute("data-mark"); }
        });
      }

      function markSystems() {
        shell.$$("[data-system]").forEach(function (item) {
          var id = item.getAttribute("data-system");
          var badge = item.querySelector(".system__badge");
          var word = "";
          if (selection && selection.kind === "system" && selection.id === id) {
            word = selection.source === "worked"
              ? COPY.badges.shown : COPY.badges.selected;
            item.setAttribute("data-mark", selection.source);
          } else if (selection && selection.kind === "leg") {
            var leg = LEG[selection.id];
            if (leg.from === id) {
              word = COPY.badges.fromEnd;
              item.setAttribute("data-mark", "end");
            } else if (leg.to === id) {
              word = COPY.badges.toEnd;
              item.setAttribute("data-mark", "end");
            } else {
              item.removeAttribute("data-mark");
            }
          } else {
            item.removeAttribute("data-mark");
          }
          badge.textContent = word;
          badge.hidden = !word;
        });
      }

      /* --- the readout ------------------------------------------------------
         The layer that IDENTIFIES. Three separate facts for a system, because
         keeping them separate is the lesson; for a leg, what protects it and
         — only once the flow has been run — what its crossing has to
         establish. */

      function drawSystemReadout(each) {
        sentence(readoutBody, "readout__what",
          each.name + " — " + COPY.kindWords[each.kind]);
        fact(readoutBody, COPY.readout.operatorLabel, each.operator);
        fact(readoutBody, COPY.readout.reachLabel, each.reach);
        fact(readoutBody, COPY.readout.identityLabel, each.identity);
        fact(readoutBody, COPY.readout.sideLabel, isInside(each.id)
          ? COPY.canvas.sideInside : COPY.canvas.sideOutside);
      }

      function drawLegReadout(leg) {
        sentence(readoutBody, "readout__what",
          COPY.readout.legTitle(nameOf(leg.from), nameOf(leg.to)));
        if (selection.source === "worked") {
          sentence(readoutBody, "readout__source", COPY.badges.shown);
        }

        /* The verdict, and only after the learner has run the flow. */
        if (ran) {
          var note = crosses(leg)
            ? COPY.readout.crossesNote(
                isInside(leg.from) ? COPY.readout.sideIn : COPY.readout.sideOut,
                isInside(leg.to) ? COPY.readout.sideIn : COPY.readout.sideOut)
            : COPY.readout.holdsNote;
          var line = sentence(readoutBody, "readout__verdict", note);
          line.setAttribute("data-verdict", verdictKind(leg));
        }

        fact(readoutBody, COPY.readout.actionLabel, leg.action);
        fact(readoutBody, COPY.readout.controlLabel, leg.control);
        if (ran && crosses(leg)) {
          fact(readoutBody, COPY.readout.raisesLabel, leg.raises);
          fact(readoutBody, COPY.readout.abuseLabel, leg.abuse);
        }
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
        if (selection.kind === "system") {
          drawSystemReadout(SYSTEM[selection.id]);
        } else {
          drawLegReadout(LEG[selection.id]);
        }
      }

      function announceSelection() {
        var line;
        if (selection.kind === "system") {
          var each = SYSTEM[selection.id];
          line = COPY.announce.selectedSystem(each.name,
            COPY.kindWords[each.kind],
            isInside(each.id) ? COPY.canvas.sideInside
              : COPY.canvas.sideOutside);
        } else {
          var leg = LEG[selection.id];
          line = COPY.announce.selectedLeg(
            COPY.readout.legTitle(nameOf(leg.from), nameOf(leg.to)),
            ran ? verdictWord(leg) : COPY.flow.unrun);
        }
        shell.announce(selection.source === "worked"
          ? COPY.badges.shown + ". " + line : line, { immediate: true });
      }

      /* --- selecting --------------------------------------------------------- */

      function selectSystem(id, source) {
        selection = { kind: "system", id: id, source: source };
        afterSelection();
      }

      function selectLeg(id, source) {
        selection = { kind: "leg", id: id, source: source };
        afterSelection();
      }

      function afterSelection() {
        markSystems();
        markLegs();
        drawReadout();
        if (selection.source === "learner") { record(); }
        announceSelection();
        checkTasks();
        drawFound();
      }

      /* A crossing the learner read for themselves. A leg the activity
         selected for them is not their reading, and a leg that is not
         crossing is not a crossing. */
      function record() {
        if (selection.kind !== "leg" || !ran) { return; }
        var leg = LEG[selection.id];
        if (!crosses(leg)) { return; }
        readLegs[leg.id] = COPY.found.line(
          nameOf(leg.from), nameOf(leg.to), leg.control);
      }

      /* The crossings the learner has read, as sentences, without repeating
         one. Two flows can meet the line at the same place — the agent
         reaching the console is a leg of both the lookup and the refund — and
         that is one crossing to a reader even though it is two legs to the
         data. The task counts legs, because a flow has to be read through;
         this list and the note carry crossings. */
      function foundLines() {
        var seen = {};
        var lines = [];
        Object.keys(readLegs).forEach(function (id) {
          var line = readLegs[id];
          if (seen[line]) { return; }
          seen[line] = true;
          lines.push(line);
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

      /* --- moving a part across the line -------------------------------------
         The manipulation this activity exists for. A move invalidates the last
         run, because a result computed against a boundary that no longer
         exists would be a lie sitting on the page. */

      function moveSystem(id) {
        if (inside[id]) { delete inside[id]; }
        else { inside[id] = true; }

        ran = false;
        crossed = [];
        /* The selection survives the move: the learner is usually looking at
           the very thing they moved, and the readout should follow it. */
        drawCanvas();
        drawFlow();
        markSystems();
        markLegs();
        drawReadout();
        shell.announce(isInside(id)
          ? COPY.canvas.movedIn(nameOf(id))
          : COPY.canvas.movedOut(nameOf(id)), { immediate: true });
        checkTasks();
      }

      /* --- running the flow --------------------------------------------------- */

      function runFlow(source) {
        var flow = flowNow();
        if (!flow) { return; }
        ran = true;
        crossed = crossingLegs();
        drawCanvas();
        drawFlow();
        markSystems();
        markLegs();
        drawReadout();
        /* A leg already selected becomes readable the moment the run makes
           its verdict true, so it counts as read without a second press. */
        if (selection && selection.source === "learner") { record(); }
        if (source !== "worked") {
          shell.announce(COPY.flow.ran(flow.name, crossed.length),
            { immediate: true });
        }
        checkTasks();
        drawFound();
      }

      runButton.addEventListener("click", function () { runFlow("learner"); });

      /* --- the tasks -----------------------------------------------------------
         Read in the order they are listed: a task completes only once every
         task above it has. "Run it again" means again, and a run made before
         the boundary was corrected is a comparison rather than an answer. */

      function taskList() { return state().tasks || []; }

      function tasksReady() { return !state().worked || shown; }

      function targetMet() {
        var target = state().target;
        if (!target) { return false; }
        var wanted = {};
        target.forEach(function (id) { wanted[id] = true; });
        return COPY.estate.systems.every(function (each) {
          return Boolean(wanted[each.id]) === isInside(each.id);
        });
      }

      function crossingsRead() {
        return crossed.filter(function (id) { return readLegs[id]; }).length;
      }

      function taskSatisfied(task) {
        if (task.kind === "boundary") { return targetMet(); }
        if (task.kind === "run") { return ran; }
        if (task.kind === "leg") {
          return Boolean(selection && selection.kind === "leg" &&
            selection.source === "learner" && selection.id === task.target);
        }
        if (task.kind === "crossings") {
          return ran && crossed.length > 0 &&
            crossingsRead() === crossed.length;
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
          /* The crossings task is the one whose progress is worth showing,
             and only once running has already revealed how many there are. */
          if (task.kind === "crossings" && ran && crossed.length &&
              !done[task.id]) {
            word.textContent = COPY.tasks.crossingsProgress(
              crossingsRead(), crossed.length);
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
        return list.length > 0 && list.every(function (task) {
          return done[task.id];
        });
      }

      function settle() {
        if (complete || !allDone()) { return; }
        complete = true;
        if (state().principle) { block(principle, state().principle, null); }
        shell.announce(COPY.announce.stateDone);
        offerNext();
      }

      /* --- the retrieval check --------------------------------------------------
         Four items, nothing counted, and nothing put beyond use: an answered
         control stays pressable so its reason can be read again. */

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

      /* Answered in place rather than by redrawing the list: the learner has
         just pressed one of these controls, and rebuilding the row would take
         the focus ring off it. */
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

      /* --- the pieces of a state ------------------------------------------------ */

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
        if (!wanted.length) {
          keyTerms.hidden = true;
          return;
        }
        keyTermsTitle.textContent = COPY.keyTermsTitle;
        wanted.forEach(function (key) {
          var entry = COPY.glossary[key];
          var pair = document.createElement("dl");
          pair.className = "key-terms__pair";
          var name = document.createElement("dt");
          var value = document.createElement("dd");
          name.textContent = entry.term;
          value.textContent = entry.definition;
          pair.appendChild(name);
          pair.appendChild(value);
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

      /* --- the learner's own estate ---------------------------------------------
         The fields answer while they are being typed into. Nothing here is
         saved by a control: what is typed is in the note already, so the
         acknowledgement says that rather than pretending to perform it. */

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
        } else {
          signal.hidden = true;
        }

        panelTitle.textContent = current.title;
        taught(panelBody, current.body);

        if (current.hint) {
          tips.write(hint, current.hint, defined());
          hint.hidden = false;
        } else {
          hint.hidden = true;
          clear(hint);
        }

        feedback.hidden = true;
        clear(feedback);
        principle.hidden = true;
        clear(principle);
        closing.hidden = true;
        nextLead.hidden = true;

        /* The canvas is the workspace and is on screen for every state that
           has one. The recap has none: nothing on it is about a particular
           boundary, and a canvas with nothing to do on it is a control that
           does nothing. */
        var hasCanvas = !current.recap;
        canvas.hidden = !hasCanvas;
        readout.hidden = !hasCanvas;

        /* The boundary this state starts from, restated on every render so
           that two resets agree. */
        inside = {};
        (current.inside || []).forEach(function (id) { inside[id] = true; });

        if (hasCanvas) {
          drawCanvas();
        } else {
          /* Emptied as well as hidden: a hidden canvas still holding the last
             boundary is a difference two resets would not agree on, and it is
             text a reader could still reach. */
          clear(outsideList);
          clear(insideList);
          clear(crossingsList);
          canvasTitle.textContent = "";
          canvasNote.textContent = "";
          crossingsNote.textContent = "";
          crossingsNote.hidden = true;
        }
        drawFlow();
        markSystems();
        markLegs();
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

        /* A state with something still to do has no route onward until it is
           done. Only a state with its own action, or a worked example still
           to run, shows one straight away. */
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

      /* --- advancing -------------------------------------------------------------
         The worked example runs the flow and selects a leg on the learner's
         behalf, and says so on the leg and in the readout, so a demonstration
         is never mistaken for something they did. */

      function runWorked() {
        var current = state();
        shown = true;
        if (current.worked.run) { runFlow("worked"); }
        selectLeg(current.worked.select, "worked");
        block(feedback, current.worked, null);
        drawTasks();
        if (!taskList().length) {
          if (current.principle) { block(principle, current.principle, null); }
          complete = true;
          offerNext();
        } else {
          advance.hidden = true;
          checkTasks();
          /* The control just pressed is gone and the panel has grown above
             the reading: send the learner to what is left to do. */
          if (!complete) { tasksTitle.focus(); }
        }
      }

      advance.addEventListener("click", function () {
        var current = state();
        if (current.worked && !shown) {
          runWorked();
          return;
        }
        if (finished()) { return; }

        index += 1;
        shown = false;
        done = {};
        complete = false;
        selection = null;
        ran = false;
        crossed = [];
        render();

        if (finished()) {
          shell.announce(COPY.announce.finished, { immediate: true });
        }
      });

      /* --- the artefact -----------------------------------------------------------
         What the learner did: the boundary they ended with, the crossings they
         read for themselves, and whatever they wrote about an estate of their
         own. A leg the activity selected for them is not in it, and a blank
         field is not in it. */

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

        if (lastBoundary) {
          parts.push("## " + COPY.artefactBoundaryHeading);
          parts.push("**" + COPY.artefactInsideHeading + ":** " +
            lastBoundary.inside.join(", "));
          parts.push("**" + COPY.artefactOutsideHeading + ":** " +
            lastBoundary.outside.join(", "));
        }

        var lines = foundLines().map(function (line) { return "- " + line; });
        if (!lines.length) { parts.push(COPY.artefactNothingRead); }
        push(COPY.artefactCrossingsHeading, lines);
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (line) { return "- " + line; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (line) { return "- " + line; }));
        push(COPY.artefactOwnHeading, ownSection());
        parts.push("---", COPY.artefactNote);

        return {
          ready: true,
          filename: "draw-the-boundary",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset -------------------------------------------------------------------
         Everything: the state pointer, the boundary, the selection and every
         mark it left, whether the flow has been run, the crossings the learner
         read, the checks they answered and what they typed. */

      shell.onReset(function () {
        index = 0;
        inside = {};
        selection = null;
        ran = false;
        crossed = [];
        readLegs = {};
        lastBoundary = null;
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
