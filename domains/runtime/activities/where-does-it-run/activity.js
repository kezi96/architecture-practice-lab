/* =========================================================================
   Where does it run? — behaviour
   -------------------------------------------------------------------------
   An eight-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE ONE COMPUTED THING. No verdict is authored. Running the day compares
   each placed component's declared needs against what its zone can meet:

       unmet = component.needs.filter(need => zone.meets.indexOf(need.tag) < 0)

   Each unmet need becomes a finding: the moment in the day that tests it, and
   the consequence the component itself declares. Move a component and the
   same day produces different findings.

   THE TWO SERVER-SIDE ZONES MEET THE SAME NEEDS, on purpose. The day cannot
   tell them apart, because the difference between running a thing yourself
   and having it run for you is a division of labour rather than a capability.
   State six is that comparison, and it is read off two lists on the zone.

   NO ANSWER LEAKAGE. A placement says nothing about its consequences until
   the day has been run.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="where-does-it-run"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');
      var trayBlock = shell.$('[data-hook="tray-block"]');
      var trayTitle = shell.$('[data-hook="tray-title"]');
      var trayList = shell.$('[data-hook="tray"]');
      var trayEmpty = shell.$('[data-hook="tray-empty"]');
      var zonesList = shell.$('[data-hook="zones"]');
      var runButton = shell.$('[data-hook="run"]');
      var dayTitle = shell.$('[data-hook="day-title"]');
      var dayNote = shell.$('[data-hook="day-note"]');
      var findingsList = shell.$('[data-hook="findings"]');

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

      var ZONE = {};
      var COMPONENT = {};
      COPY.estate.zones.forEach(function (z) { ZONE[z.id] = z; });
      COPY.estate.components.forEach(function (c) { COMPONENT[c.id] = c; });

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var placed = {};            // component id -> zone id
      var ran = false;
      var findings = [];          // {component, need, moment, severity}
      var selection = null;       // {kind: "component"|"zone", id, source}
      var readPlacements = {};    // component id -> the line the learner read
      var shown = false;
      var done = {};
      var answered = {};
      var written = {};
      var counted = 0;
      var complete = false;

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }

      /* What is on the board for this step: the components it fixes, the
         components it hands over, and — on the states that survey the whole
         system before anything is asked — whatever `show` names. A component
         with no part in the current step is not drawn at all, rather than
         sitting in the tray looking like unfinished business. */
      function onBoard() {
        var current = state();
        var wanted = {};
        Object.keys(current.fixed || {}).forEach(function (id) {
          wanted[id] = true;
        });
        (current.placeable || []).forEach(function (id) { wanted[id] = true; });
        (current.show || []).forEach(function (id) { wanted[id] = true; });
        return COPY.estate.components.filter(function (c) {
          return wanted[c.id];
        });
      }

      function movable(id) {
        return (state().placeable || []).indexOf(id) !== -1;
      }

      /* THE ONE COMPUTED THING. */
      function unmetFor(componentId) {
        var zoneId = placed[componentId];
        if (!zoneId) { return []; }
        var zone = ZONE[zoneId];
        return COMPONENT[componentId].needs.filter(function (need) {
          return zone.meets.indexOf(need.tag) === -1;
        });
      }

      function runFindings() {
        var out = [];
        onBoard().forEach(function (component) {
          if (!placed[component.id]) { return; }
          unmetFor(component.id).forEach(function (need) {
            out.push({ component: component.id, need: need });
          });
        });
        return out;
      }

      function brokeCount() {
        return findings.filter(function (f) {
          return f.need.severity === "breaks";
        }).length;
      }

      function costCount() {
        return findings.filter(function (f) {
          return f.need.severity === "costs";
        }).length;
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

      /* --- the board -------------------------------------------------------- */

      function cardFor(component) {
        var item = document.createElement("li");
        item.className = "piece";
        item.setAttribute("data-piece", component.id);
        if (placed[component.id]) {
          item.setAttribute("data-zone", placed[component.id]);
        }

        var button = document.createElement("button");
        button.type = "button";
        button.className = "piece__self";
        span(button, "piece__name", component.name);
        span(button, "piece__what", component.what);
        /* A reader who cannot see which column it is drawn in. */
        span(button, "piece__where visually-hidden", placed[component.id]
          ? COPY.readout.placedLabel + ": " + ZONE[placed[component.id]].name
          : COPY.readout.notPlaced);
        span(button, "piece__badge", "").hidden = true;
        button.addEventListener("click", function () {
          selectComponent(component.id, "learner");
        });
        item.appendChild(button);

        /* One labelled control per zone it is not already in. No drag: the
           control says where the component is going. */
        if (movable(component.id)) {
          var moves = document.createElement("div");
          moves.className = "piece__moves";
          COPY.estate.zones.forEach(function (zone) {
            if (placed[component.id] === zone.id) { return; }
            var go = document.createElement("button");
            go.type = "button";
            go.className = "piece__move";
            go.setAttribute("data-move", component.id + ">" + zone.id);
            go.textContent = COPY.board.placeIn(zone.name);
            go.addEventListener("click", function () {
              place(component.id, zone.id);
            });
            moves.appendChild(go);
          });
          item.appendChild(moves);
        }
        return item;
      }

      function drawBoard() {
        boardTitle.textContent = COPY.board.title;
        boardNote.textContent = COPY.board.note;
        trayTitle.textContent = COPY.board.trayTitle;

        var loose = onBoard().filter(function (c) { return !placed[c.id]; });
        clear(trayList);
        loose.forEach(function (c) { trayList.appendChild(cardFor(c)); });
        trayEmpty.textContent = COPY.board.trayEmpty;
        trayEmpty.hidden = loose.length > 0;
        /* Absent once everything has been placed, rather than an empty box. */
        trayBlock.hidden = loose.length === 0;

        clear(zonesList);
        COPY.estate.zones.forEach(function (zone) {
          var item = document.createElement("li");
          item.className = "zone";
          item.setAttribute("data-zone-id", zone.id);
          item.setAttribute("data-kind", zone.kind);

          var button = document.createElement("button");
          button.type = "button";
          button.className = "zone__self";
          span(button, "zone__name", zone.name);
          span(button, "zone__note", zone.note);
          button.addEventListener("click", function () {
            selectZone(zone.id, "learner");
          });
          item.appendChild(button);

          var holds = document.createElement("ul");
          holds.className = "zone__holds";
          var mine = onBoard().filter(function (c) {
            return placed[c.id] === zone.id;
          });
          mine.forEach(function (c) { holds.appendChild(cardFor(c)); });
          item.appendChild(holds);

          if (!mine.length) {
            var empty = document.createElement("p");
            empty.className = "zone__empty";
            empty.textContent = COPY.board.zoneEmpty;
            item.appendChild(empty);
          }
          zonesList.appendChild(item);
        });

        drawDay();
        drawMarks();
      }

      function drawDay() {
        dayTitle.textContent = COPY.board.dayTitle;
        runButton.textContent = ran
          ? COPY.board.rerunLabel : COPY.board.runLabel;
        clear(findingsList);

        if (!ran) {
          dayNote.textContent = COPY.board.unrun;
          dayNote.hidden = false;
          return;
        }
        if (!findings.length) {
          dayNote.textContent = COPY.board.dayClean;
          dayNote.hidden = false;
          return;
        }
        dayNote.hidden = true;
        findings.forEach(function (finding) {
          var item = document.createElement("li");
          item.className = "finding";
          item.setAttribute("data-finding", finding.component);
          item.setAttribute("data-severity", finding.need.severity);
          span(item, "finding__severity", finding.need.severity === "breaks"
            ? COPY.board.severityBreaks : COPY.board.severityCosts);
          span(item, "finding__moment", COPY.board.moments[finding.need.tag]);
          span(item, "finding__what", COMPONENT[finding.component].name +
            " — " + finding.need.ifMissing);
          findingsList.appendChild(item);
        });
      }

      function drawMarks() {
        shell.$$("[data-piece]").forEach(function (item) {
          var mine = selection && selection.kind === "component" &&
            selection.id === item.getAttribute("data-piece");
          var badge = item.querySelector(".piece__badge");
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
        shell.$$("[data-zone-id]").forEach(function (item) {
          var mine = selection && selection.kind === "zone" &&
            selection.id === item.getAttribute("data-zone-id");
          if (mine) { item.setAttribute("data-mark", selection.source); }
          else { item.removeAttribute("data-mark"); }
        });
      }

      /* --- placing and running ------------------------------------------------
         Placing invalidates the last run: findings computed against an
         arrangement that no longer exists would be a lie on the page. */

      function place(componentId, zoneId, source) {
        placed[componentId] = zoneId;
        ran = false;
        findings = [];
        selection = { kind: "component", id: componentId,
          source: source || "learner" };
        drawBoard();
        drawReadout();
        shell.announce(COPY.board.placedIn(COMPONENT[componentId].name,
          ZONE[zoneId].name), { immediate: true });
        checkTasks();
      }

      function runDay(source) {
        ran = true;
        findings = runFindings();
        drawBoard();
        drawReadout();
        if (source !== "worked") {
          shell.announce(COPY.board.ran(brokeCount(), costCount()),
            { immediate: true });
        }
        checkTasks();
        drawFound();
      }

      runButton.addEventListener("click", function () { runDay("learner"); });

      /* --- selecting ----------------------------------------------------------- */

      function selectComponent(id, source) {
        selection = { kind: "component", id: id, source: source };
        drawMarks();
        drawReadout();
        if (source === "learner" && ran && placed[id]) { record(id); }
        shell.announce(COPY.announce.selectedComponent(COMPONENT[id].name,
          placed[id] ? ZONE[placed[id]].name : COPY.readout.notPlaced),
          { immediate: true });
        checkTasks();
        drawFound();
      }

      function selectZone(id, source) {
        selection = { kind: "zone", id: id, source: source };
        drawMarks();
        drawReadout();
        shell.announce(COPY.announce.selectedZone(ZONE[id].name,
          ZONE[id].note), { immediate: true });
      }

      /* A placement the learner read for themselves, after the day has said
         what it cost. */
      function record(componentId) {
        var unmet = unmetFor(componentId);
        readPlacements[componentId] = COPY.found.line(
          COMPONENT[componentId].name,
          ZONE[placed[componentId]].name,
          unmet.length ? unmet[0].ifMissing : COPY.board.metWord);
      }

      function foundLines() {
        return Object.keys(readPlacements).map(function (id) {
          return readPlacements[id];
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

      /* --- the readout ---------------------------------------------------------- */

      function drawComponentReadout(component) {
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = component.name;
        readoutBody.appendChild(p);
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }
        fact(readoutBody, COPY.readout.whatLabel, component.what);
        fact(readoutBody, COPY.readout.placedLabel, placed[component.id]
          ? ZONE[placed[component.id]].name : COPY.readout.notPlaced);
        factList(readoutBody, COPY.readout.needsLabel,
          component.needs.map(function (need) {
            return COPY.needWords[need.tag] + " — " + need.why;
          }));
        if (component.caveat) {
          fact(readoutBody, COPY.readout.caveatLabel, component.caveat);
        }
        /* NO ANSWER LEAKAGE: nothing about consequences until the day runs. */
        if (!placed[component.id]) { return; }
        if (!ran) {
          fact(readoutBody, COPY.readout.findingsLabel,
            COPY.readout.unrunLabel);
          return;
        }
        var unmet = unmetFor(component.id);
        if (!unmet.length) {
          fact(readoutBody, COPY.readout.findingsLabel, COPY.board.metWord);
          return;
        }
        factList(readoutBody, COPY.readout.findingsLabel,
          unmet.map(function (need) {
            return COPY.board.moments[need.tag] + " " + need.ifMissing;
          }));
      }

      function drawZoneReadout(zone) {
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = zone.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.whatLabel, zone.note);
        factList(readoutBody, COPY.readout.zoneMeetsLabel,
          zone.meets.map(function (tag) { return COPY.needWords[tag]; }));
        /* Both lists, always. A managed service with an empty "you" column
           would be exactly the claim this activity refuses. */
        factList(readoutBody, COPY.readout.zoneYouLabel, zone.youRun);
        factList(readoutBody, COPY.readout.zoneThemLabel, zone.theyRun);
        var mine = onBoard().filter(function (c) {
          return placed[c.id] === zone.id;
        });
        if (mine.length) {
          factList(readoutBody, COPY.readout.zoneHoldsLabel,
            mine.map(function (c) { return c.name; }));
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
        if (selection.kind === "component") {
          drawComponentReadout(COMPONENT[selection.id]);
        } else {
          drawZoneReadout(ZONE[selection.id]);
        }
      }

      /* --- the tasks ------------------------------------------------------------ */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown; }

      function taskSatisfied(task) {
        if (task.kind === "placedAll") {
          return onBoard().every(function (c) { return placed[c.id]; });
        }
        if (task.kind === "placedIn") {
          return placed[task.component] === task.zone &&
            (!task.needsRun || ran);
        }
        if (task.kind === "ranClean") {
          return ran && onBoard().every(function (c) { return placed[c.id]; })
            && brokeCount() === 0;
        }
        if (task.kind === "readAll") {
          return onBoard().every(function (c) {
            return readPlacements[c.id];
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
          if (!done[task.id] && task.kind === "placedAll") {
            var total = onBoard().length;
            var count = onBoard().filter(function (c) {
              return placed[c.id];
            }).length;
            if (count) { word.textContent = COPY.tasks.placedOf(count, total); }
          }
          if (!done[task.id] && task.kind === "readAll") {
            var all = onBoard().length;
            var seen = onBoard().filter(function (c) {
              return readPlacements[c.id];
            }).length;
            if (seen) { word.textContent = COPY.tasks.readOf(seen, all); }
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

      /* --- the learner's own component --------------------------------------------- */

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

        placed = {};
        Object.keys(current.fixed || {}).forEach(function (id) {
          placed[id] = current.fixed[id];
        });
        ran = false;
        findings = [];

        if (hasBoard) {
          drawBoard();
        } else {
          clear(trayList); clear(zonesList); clear(findingsList);
          boardTitle.textContent = ""; boardNote.textContent = "";
          dayNote.textContent = "";
          trayBlock.hidden = true;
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

      /* --- advancing ------------------------------------------------------------------ */

      function runWorked() {
        var current = state();
        shown = true;
        place(current.worked.place.component, current.worked.place.zone,
          "worked");
        if (current.worked.run) { runDay("worked"); }
        selection = { kind: "component", id: current.worked.place.component,
          source: "worked" };
        drawMarks();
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

      /* --- the artefact ----------------------------------------------------------------- */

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
        push(COPY.artefactPlacementsHeading, lines);
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactOwnHeading, ownSection());
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "where-does-it-run",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset ------------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        selection = null;
        readPlacements = {};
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
