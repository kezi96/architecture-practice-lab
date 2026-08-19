/* =========================================================================
   Inside or outside the platform? — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE ONE COMPUTED THING, DERIVED FROM FOUR FACTS. No verdict on the page is
   authored against a placement. A requirement declares whether the platform
   ships it, whether a published extension point reaches it, whose subject it
   is and how fast it changes, and what a placement IS falls out of those:

       Configure    sound if the platform ships it; otherwise there is
                    nothing to configure at all
       Extend       misplaced if the platform ships it, or if the subject is
                    wider than the platform; unsupported if it is the
                    platform's subject and no seam reaches it; defensible if
                    it changes far faster than the platform is released;
                    otherwise sound
       Externalise  misplaced if the platform already ships it; defensible if
                    a seam already reached it and it moves no faster than the
                    platform; otherwise sound

   WHAT THE RELEASE DOES comes from the same pair, so "the vendor will not
   support this" is read off the data rather than asserted anywhere.

   ONE FACT CHANGES AND THE ANSWER MOVES. State five rewrites `clock` on one
   requirement. Nothing else about it changes, and a placement that was sound
   becomes defensible while another becomes sound. That is the point of the
   state and it is computed, not scripted.

   NO DRAWING, AND NOTHING ARIA-HIDDEN. The cutaway is ordinary HTML: bands
   in depth order, a boundary rule between the one outside and the two
   inside, and cards that are real buttons. It re-flows at 320 pixels without
   a second layout, and there is no text equivalent to keep in step because
   the representation is already text.

   NO ANIMATION AND NO TIMER. There is no setTimeout and no setInterval here.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="inside-or-outside-the-platform"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');
      var estateLabel = shell.$('[data-hook="estate-label"]');
      var vendorLabel = shell.$('[data-hook="vendor-label"]');
      var zonesList = shell.$('[data-hook="zones"]');
      var releaseBlock = shell.$('[data-hook="release-block"]');
      var releaseTitle = shell.$('[data-hook="release-title"]');
      var releaseState = shell.$('[data-hook="release-state"]');
      var releaseRun = shell.$('[data-hook="release-run"]');
      var changeBlock = shell.$('[data-hook="change-block"]');
      var changeTitle = shell.$('[data-hook="change-title"]');
      var changeRun = shell.$('[data-hook="change-run"]');
      var changeState = shell.$('[data-hook="change-state"]');

      var bench = shell.$('[data-hook="bench"]');
      var benchLabel = shell.$('[data-hook="bench-label"]');
      var benchTitle = shell.$('[data-hook="bench-title"]');
      var benchLead = shell.$('[data-hook="bench-lead"]');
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

      var ZONE = {};
      var REQUIREMENT = {};
      COPY.platform.zones.forEach(function (z) { ZONE[z.id] = z; });
      COPY.platform.requirements.forEach(function (r) {
        REQUIREMENT[r.id] = r;
      });
      var CHANGE = COPY.platform.change;

      /* --- state ------------------------------------------------------------ */

      var index = 0;
      var placed = {};        // requirement id -> zone id
      var facts = {};         // requirement id -> the four facts, as they are now
      var selection = null;   // {kind: "requirement"|"zone", id, source}
      var readRequirements = {}; // requirement id -> the line the learner read
      var released = false;
      var changed = false;
      var shown = false;
      var done = {};
      var answered = {};
      var written = {};
      var counted = 0;
      var complete = false;
      var keepFeedback = false;

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }

      /* --- THE ONE COMPUTED THING -------------------------------------------
         What a placement IS, from the four facts and nothing else. */

      function factsFor(id) { return facts[id] || REQUIREMENT[id]; }

      function verdictState(requirementId, zoneId) {
        var fact = factsFor(requirementId);
        if (zoneId === "zone-configure") {
          return fact.shipped ? "sound" : "cannot";
        }
        if (zoneId === "zone-extend") {
          if (fact.shipped) { return "misplaced"; }
          if (!fact.belongs) { return "misplaced"; }
          if (!fact.seam) { return "unsupported"; }
          return fact.clock ? "defensible" : "sound";
        }
        if (fact.shipped) { return "misplaced"; }
        if (fact.belongs && fact.seam && !fact.clock) { return "defensible"; }
        return "sound";
      }

      function verdictFor(requirementId) {
        var zoneId = placed[requirementId];
        if (!zoneId) { return null; }
        var made = verdictState(requirementId, zoneId);
        return {
          zone: zoneId,
          state: made,
          sound: made === "sound",
          pastSeam: zoneId === "zone-extend" && made === "unsupported",
          why: COPY.verdicts[zoneId][made],
          release: COPY.release[zoneId][made]
        };
      }

      /** The zones this requirement could defensibly go in, right now. */
      function soundZones(requirementId) {
        return COPY.platform.zones.filter(function (zone) {
          return verdictState(requirementId, zone.id) === "sound";
        }).map(function (zone) { return zone.id; });
      }

      function inZone(zoneId) {
        return COPY.platform.requirements.filter(function (r) {
          return placed[r.id] === zoneId;
        }).map(function (r) { return r.id; });
      }

      function offered() { return state().offer || []; }

      function placedCount() {
        return offered().filter(function (id) { return placed[id]; }).length;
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

      /* `append` keeps what is already in the block, so a placement's own
         explanation is not written over by the task that completed on the
         same press. */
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

      /* --- the four facts, as words ------------------------------------------- */

      function factLines(requirementId) {
        var fact2 = factsFor(requirementId);
        return [
          COPY.board.factShipped + " " + (fact2.shipped
            ? COPY.board.factShippedYes : COPY.board.factShippedNo),
          COPY.board.factSeam + " " + (fact2.seam
            ? COPY.board.factSeamYes : COPY.board.factSeamNo),
          COPY.board.factBelongs + " " + (fact2.belongs
            ? COPY.board.factBelongsYes : COPY.board.factBelongsNo),
          COPY.board.factClock + " " + (fact2.clock
            ? COPY.board.factClockFast : COPY.board.factClockSlow)
        ];
      }

      /* --- a requirement card -------------------------------------------------- */

      function moveRow(requirementId, current) {
        var row = document.createElement("div");
        row.className = "card__moves";
        var label = document.createElement("p");
        label.className = "card__moves-label";
        label.textContent = current ? COPY.board.moveTo : COPY.board.placeIn;
        row.appendChild(label);
        var options = document.createElement("div");
        options.className = "card__options";
        COPY.platform.zones.forEach(function (zone) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "card__option";
          button.setAttribute("data-put", requirementId + ">" + zone.id);
          button.setAttribute("aria-pressed",
            current === zone.id ? "true" : "false");
          button.textContent = zone.name;
          button.addEventListener("click", function () {
            put(requirementId, zone.id);
          });
          options.appendChild(button);
        });
        row.appendChild(options);
        return row;
      }

      function card(requirementId, movable) {
        var requirement = REQUIREMENT[requirementId];
        var verdict = verdictFor(requirementId);
        var item = document.createElement("li");
        item.className = "card";
        item.setAttribute("data-card", requirementId);
        if (verdict) {
          item.setAttribute("data-verdict", verdict.state);
          item.setAttribute("data-past-seam", verdict.pastSeam ? "yes" : "no");
        }

        var self = document.createElement("button");
        self.type = "button";
        self.className = "card__self";
        span(self, "card__name", requirement.name);
        if (verdict) {
          span(self, "card__verdict", COPY.verdicts[verdict.state]);
          if (verdict.pastSeam) {
            span(self, "card__seam", COPY.board.pastSeam);
          }
          if (released) {
            span(self, "card__release", verdict.release);
          }
        } else {
          span(self, "card__what", requirement.what);
          span(self, "card__state", COPY.board.notPlaced);
        }
        span(self, "card__badge", "").hidden = true;
        self.addEventListener("click", function () {
          selectRequirement(requirementId, "learner");
        });
        item.appendChild(self);

        if (movable) {
          item.appendChild(moveRow(requirementId, placed[requirementId] || null));
        }
        return item;
      }

      /* --- the cutaway ---------------------------------------------------------- */

      function drawZones() {
        estateLabel.textContent = COPY.board.estateLabel;
        vendorLabel.textContent = COPY.board.vendorLabel;
        clear(zonesList);

        COPY.platform.zones.forEach(function (zone, at) {
          var previous = at > 0 ? COPY.platform.zones[at - 1] : null;
          if (previous && previous.side === "outside" &&
              zone.side === "inside") {
            var line = document.createElement("li");
            line.className = "cutaway__boundary";
            line.setAttribute("data-hook", "boundary");
            span(line, "cutaway__boundary-text", COPY.board.boundaryLabel);
            zonesList.appendChild(line);
          }

          var item = document.createElement("li");
          item.className = "zone";
          item.setAttribute("data-zone", zone.id);
          item.setAttribute("data-side", zone.side);
          if (selection && selection.kind === "zone" &&
              selection.id === zone.id) {
            item.setAttribute("data-mark", selection.source);
          }

          var head = document.createElement("button");
          head.type = "button";
          head.className = "zone__self";
          span(head, "zone__name", zone.name);
          span(head, "zone__what", zone.what);
          span(head, "zone__badge", "").hidden = true;
          head.addEventListener("click", function () {
            selectZone(zone.id, "learner");
          });
          item.appendChild(head);

          var holding = document.createElement("ul");
          holding.className = "zone__cards";
          holding.setAttribute("data-holding", zone.id);
          var inside = inZone(zone.id);
          if (!inside.length) {
            var empty = document.createElement("li");
            empty.className = "zone__empty";
            empty.textContent = COPY.board.zoneEmpty;
            holding.appendChild(empty);
          } else {
            inside.forEach(function (id) {
              holding.appendChild(card(id, offered().indexOf(id) !== -1));
            });
          }
          item.appendChild(holding);
          zonesList.appendChild(item);
        });
      }

      function put(requirementId, zoneId) {
        if (placed[requirementId] !== zoneId) {
          delete readRequirements[requirementId];
        }
        placed[requirementId] = zoneId;
        selection = { kind: "requirement", id: requirementId, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.board.placed(REQUIREMENT[requirementId].name,
          ZONE[zoneId].name), { immediate: true });
        var verdict = verdictFor(requirementId);
        block(feedback, {
          cue: COPY.verdicts[verdict.state], body: [verdict.why]
        }, verdict.sound ? "good" : "warn");
        keepFeedback = true;
        checkTasks();
        keepFeedback = false;
        drawFound();
        restore('[data-put="' + requirementId + ">" + zoneId + '"]');
      }

      /** Every list is rebuilt on a change, so put the focus back. */
      function restore(selector) {
        var target = shell.$(selector);
        if (target && target.focus) { target.focus(); }
      }

      /* --- the bench ------------------------------------------------------------- */

      function drawBench() {
        var waiting = offered().filter(function (id) { return !placed[id]; });
        if (!waiting.length) {
          bench.hidden = true;
          clear(benchList);
          return;
        }
        benchLabel.textContent = COPY.tasks.title;
        benchTitle.textContent = COPY.board.trayTitle;
        benchLead.textContent = COPY.board.trayLead;
        clear(benchList);
        waiting.forEach(function (id) {
          benchList.appendChild(card(id, true));
        });
        bench.hidden = false;
      }

      /* --- the vendor's next release ---------------------------------------------- */

      function drawRelease() {
        if (!state().showRelease) {
          releaseBlock.hidden = true;
          return;
        }
        releaseTitle.textContent = COPY.board.releaseTitle;
        releaseRun.textContent = released
          ? COPY.board.releaseAgain : COPY.board.releaseAction;
        releaseState.textContent = released
          ? COPY.board.releaseRan(Object.keys(placed).length)
          : COPY.board.releaseNotRun;
        releaseBlock.setAttribute("data-ran", released ? "yes" : "no");
        releaseBlock.hidden = false;
      }

      releaseRun.addEventListener("click", function () {
        released = true;
        redraw();
        drawReadout();
        shell.announce(COPY.board.releaseRan(Object.keys(placed).length),
          { immediate: true });
        checkTasks();
        drawFound();
        restore('[data-hook="release-run"]');
      });

      /* --- one fact about one requirement changes ----------------------------------- */

      function drawChange() {
        if (!state().offerChange) {
          changeBlock.hidden = true;
          return;
        }
        changeTitle.textContent = COPY.board.changeTitle;
        changeRun.textContent = COPY.board.changeAction(CHANGE.label);
        changeRun.setAttribute("aria-pressed", changed ? "true" : "false");
        changeState.textContent = changed
          ? COPY.board.changeDone : CHANGE.note;
        changeBlock.hidden = false;
      }

      changeRun.addEventListener("click", function () {
        changed = true;
        var current = factsFor(CHANGE.requirement);
        var next = {
          shipped: current.shipped, seam: current.seam,
          belongs: current.belongs, clock: current.clock
        };
        next[CHANGE.field] = CHANGE.to;
        facts[CHANGE.requirement] = next;
        delete readRequirements[CHANGE.requirement];
        selection = { kind: "requirement", id: CHANGE.requirement,
          source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.board.changeDone, { immediate: true });
        checkTasks();
        drawFound();
        restore('[data-hook="change-run"]');
      });

      /* --- marks -------------------------------------------------------------------- */

      function drawMarks() {
        shell.$$("[data-card]").forEach(function (item) {
          var mine = selection && selection.kind === "requirement" &&
            selection.id === item.getAttribute("data-card");
          var badge = item.querySelector(".card__badge");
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
        shell.$$("[data-zone]").forEach(function (item) {
          var mine = selection && selection.kind === "zone" &&
            selection.id === item.getAttribute("data-zone");
          var badge = item.querySelector(".zone__badge");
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
        drawZones();
        drawBench();
        drawRelease();
        drawChange();
        drawMarks();
      }

      /* --- selecting ------------------------------------------------------------------ */

      function selectRequirement(id, source) {
        selection = { kind: "requirement", id: id, source: source };
        drawMarks();
        drawReadout();
        if (source === "learner" && placed[id]) { record(id); }
        shell.announce(COPY.announce.selectedRequirement(REQUIREMENT[id].name,
          REQUIREMENT[id].what), { immediate: true });
        checkTasks();
        drawFound();
      }

      function selectZone(id, source) {
        selection = { kind: "zone", id: id, source: source };
        drawMarks();
        drawReadout();
        shell.announce(COPY.announce.selectedZone(ZONE[id].name,
          ZONE[id].side === "inside"
            ? COPY.readout.zoneInside : COPY.readout.zoneOutside),
          { immediate: true });
      }

      /* A requirement the learner placed and then read for themselves. Moving
         it somewhere else drops the record. */
      function record(requirementId) {
        var verdict = verdictFor(requirementId);
        readRequirements[requirementId] = COPY.found.line(
          REQUIREMENT[requirementId].name, ZONE[verdict.zone].name,
          COPY.verdicts[verdict.state],
          released ? verdict.release : COPY.found.releaseUnknown);
      }

      function foundLines() {
        return COPY.platform.requirements.filter(function (r) {
          return readRequirements[r.id];
        }).map(function (r) { return readRequirements[r.id]; });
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

      /* --- the readout ----------------------------------------------------------------- */

      function drawRequirementReadout(requirement) {
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = requirement.name;
        readoutBody.appendChild(p);
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }
        fact(readoutBody, COPY.readout.whatLabel, requirement.what);
        factList(readoutBody, COPY.readout.factsLabel, factLines(requirement.id));
        var verdict = verdictFor(requirement.id);
        if (!verdict) {
          fact(readoutBody, COPY.readout.placedLabel, COPY.board.notPlaced);
          return;
        }
        fact(readoutBody, COPY.readout.placedLabel, ZONE[verdict.zone].name);
        fact(readoutBody, COPY.readout.verdictLabel,
          COPY.verdicts[verdict.state]);
        fact(readoutBody, COPY.readout.whyLabel, verdict.why);
        fact(readoutBody, COPY.readout.releaseLabel,
          released ? verdict.release : COPY.readout.releaseUnknown);
      }

      function drawZoneReadout(zone) {
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = zone.name;
        readoutBody.appendChild(p);
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }
        fact(readoutBody, COPY.readout.zoneSideLabel, zone.side === "inside"
          ? COPY.readout.zoneInside : COPY.readout.zoneOutside);
        fact(readoutBody, COPY.readout.zoneWhatLabel, zone.what);
        fact(readoutBody, COPY.readout.zoneSupportLabel, zone.support);
        fact(readoutBody, COPY.readout.zoneUpgradeLabel, zone.upgrade);
        var inside = inZone(zone.id);
        if (inside.length) {
          factList(readoutBody, COPY.readout.zoneHolding,
            inside.map(function (id) { return REQUIREMENT[id].name; }));
        } else {
          fact(readoutBody, COPY.readout.zoneHolding, COPY.board.zoneEmpty);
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
        if (selection.kind === "zone") {
          drawZoneReadout(ZONE[selection.id]);
        } else {
          drawRequirementReadout(REQUIREMENT[selection.id]);
        }
      }

      /* --- the tasks --------------------------------------------------------------------- */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown; }

      function taskSatisfied(task) {
        if (task.kind === "placedIn") {
          return placed[task.requirement] === task.zone;
        }
        if (task.kind === "soundFor") {
          var verdict = verdictFor(task.requirement);
          return Boolean(verdict && verdict.sound);
        }
        if (task.kind === "released") { return released; }
        if (task.kind === "changed") { return changed; }
        if (task.kind === "placedAll") {
          return offered().every(function (id) { return placed[id]; });
        }
        if (task.kind === "allSound") {
          return offered().every(function (id) {
            var v = verdictFor(id);
            return v && v.sound;
          });
        }
        if (task.kind === "readAll") {
          return offered().every(function (id) {
            return readRequirements[id];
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
          if (!done[task.id] && task.kind === "placedAll" && placedCount()) {
            word.textContent = COPY.tasks.placedOf(placedCount(),
              offered().length);
          }
          if (!done[task.id] && task.kind === "allSound") {
            var right = offered().filter(function (id) {
              var v = verdictFor(id);
              return v && v.sound;
            }).length;
            if (right) {
              word.textContent = COPY.tasks.soundOf(right, offered().length);
            }
          }
          if (!done[task.id] && task.kind === "readAll") {
            var seen = offered().filter(function (id) {
              return readRequirements[id];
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

      /* --- the retrieval check ------------------------------------------------------------ */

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

      /* --- the pieces of a state ------------------------------------------------------------ */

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

      /* --- the learner's own platform --------------------------------------------------------- */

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

      /* --- rendering one state ------------------------------------------------------------------ */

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
        Object.keys(current.place || {}).forEach(function (id) {
          placed[id] = current.place[id];
        });
        facts = {};
        released = false;
        changed = false;

        if (hasBoard) {
          boardTitle.textContent = COPY.board.title;
          boardNote.textContent = COPY.board.note;
          redraw();
        } else {
          clear(zonesList); clear(benchList);
          boardTitle.textContent = ""; boardNote.textContent = "";
          estateLabel.textContent = ""; vendorLabel.textContent = "";
          bench.hidden = true;
          releaseBlock.hidden = true;
          changeBlock.hidden = true;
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

      /* --- advancing --------------------------------------------------------------------------- */

      function runWorked() {
        var current = state();
        shown = true;
        placed[current.worked.put.requirement] = current.worked.put.zone;
        selection = { kind: "requirement", id: current.worked.select,
          source: "worked" };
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

      /* --- the artefact ------------------------------------------------------------------------- */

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
        if (!lines.length) { parts.push(COPY.artefactNothingPlaced); }
        push(COPY.artefactFoundHeading, lines);
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactOwnHeading, ownSection());
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "inside-or-outside-the-platform",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset --------------------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        selection = null;
        readRequirements = {};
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

      /* Exposed for the headless run, which derives the same verdicts from
         the declaration and compares. Nothing on the page reads it. */
      shell.root.aplVerdictState = verdictState;
      shell.root.aplSoundZones = soundZones;
    });
})();
