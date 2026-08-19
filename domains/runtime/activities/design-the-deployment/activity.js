/* =========================================================================
   Design the deployment — behaviour
   -------------------------------------------------------------------------
   Every learner-facing string is in copy.js. This file decides only what
   happens when.

   THE SHAPE
     gate     how many components will turn out to have one possible home
     three    steps, each offering two more components to place; everything
              already placed stays movable, because the third step is where
              somebody usually wants to change the first
     debrief  what the finished deployment shows
     artefact the deployment view, as Markdown

   NOTHING IS AUTHORED AS A VERDICT. A placement is judged by comparing what
   the component NEEDS against what the runtime MEETS. Every finding on the
   page is computed from those two lists, which is why the board cannot
   contain a placement the checker thinks is fine and the page thinks is not.

   NOTHING IS REFUSED. A placement that does not meet a need is recorded with
   what the gap would cost, and the learner moves on. Accepting an unmet need
   in writing is a real architectural act; being prevented from making one is
   not teaching.

   NO DRAGGING. Every placement is a labelled select, which is keyboard
   operable by construction rather than by extra handling.

   Ids are never used to find anything: the shell renames every id at attach
   time so this can appear twice on one page.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="design-the-deployment"]',
    function (shell) {

    var gateForm = shell.$('[data-hook="gate-form"]');
    var gateOptions = shell.$('[data-hook="gate-options"]');
    var gateError = shell.$('[data-hook="gate-error"]');
    var gateFeedback = shell.$('[data-hook="gate-feedback"]');
    var workspace = shell.$('[data-hook="workspace"]');
    var workspaceHeading = shell.$('[data-hook="workspace-heading"]');
    var zoneList = shell.$('[data-hook="zones"]');
    var stepTitle = shell.$('[data-hook="step-title"]');
    var stepLead = shell.$('[data-hook="step-lead"]');
    var componentList = shell.$('[data-hook="components"]');
    var findings = shell.$('[data-hook="findings"]');
    var findingsNone = shell.$('[data-hook="findings-none"]');
    var note = shell.$('[data-hook="note"]');
    var operations = shell.$('[data-hook="operations"]');
    var operationsNone = shell.$('[data-hook="operations-none"]');
    var advance = shell.$('[data-hook="advance"]');
    var progress = shell.$('[data-hook="progress"]');
    var debrief = shell.$('[data-hook="debrief"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    var zones = {};
    var components = {};
    var i;
    for (i = 0; i < COPY.zones.length; i += 1) {
      zones[COPY.zones[i].id] = COPY.zones[i];
    }
    for (i = 0; i < COPY.components.length; i += 1) {
      components[COPY.components[i].id] = COPY.components[i];
    }

    var at = 0;
    var placed = {};       /* component id -> zone id */
    var gateAnswer = null;
    var noticed = {};      /* which one-off notes have been shown */

    function clear(node) {
      while (node && node.firstChild) { node.removeChild(node.firstChild); }
    }

    function element(tag, className, text) {
      var node = document.createElement(tag);
      if (className) { node.className = className; }
      if (text !== undefined && text !== null) { node.textContent = text; }
      return node;
    }

    function meets(zoneId, tag) {
      var zone = zones[zoneId];
      if (!zone) { return false; }
      for (var m = 0; m < zone.meets.length; m += 1) {
        if (zone.meets[m] === tag) { return true; }
      }
      return false;
    }

    /** Every need a placement does not meet, computed rather than authored. */
    function unmet() {
      var out = [];
      var ids = Object.keys(placed);
      for (var c = 0; c < ids.length; c += 1) {
        var component = components[ids[c]];
        var zoneId = placed[ids[c]];
        if (!component || !zoneId) { continue; }
        for (var n = 0; n < component.needs.length; n += 1) {
          var need = component.needs[n];
          if (meets(zoneId, need.tag)) { continue; }
          out.push({
            component: component,
            zone: zones[zoneId],
            need: need
          });
        }
      }
      /* Blocking first, then serious, then worth recording: the order a
         reader would want, and stable so a redraw does not shuffle. */
      var rank = { blocking: 0, serious: 1, record: 2 };
      out.sort(function (a, b) {
        return rank[a.need.severity] - rank[b.need.severity];
      });
      return out;
    }

    /* --------------------------------------------------------------------
       Furniture
       ------------------------------------------------------------------ */

    function renderFurniture() {
      shell.$('[data-hook="lead"]').textContent = COPY.lead;
      shell.$('[data-hook="estate-note"]').textContent = COPY.estateNote;
      shell.$('[data-hook="brief-title"]').textContent = COPY.brief.title;
      var body = shell.$('[data-hook="brief-body"]');
      clear(body);
      for (var b = 0; b < COPY.brief.body.length; b += 1) {
        body.appendChild(element("p", null, COPY.brief.body[b]));
      }
      shell.$('[data-hook="workspace-lead"]').textContent = COPY.workspaceLead;
      shell.$('[data-hook="zones-title"]').textContent = COPY.zonesTitle;
      shell.$('[data-hook="components-title"]').textContent =
        COPY.componentsTitle;
      shell.$('[data-hook="findings-title"]').textContent = COPY.findingsTitle;
      shell.$('[data-hook="operations-title"]').textContent =
        COPY.operationsTitle;
      shell.$('[data-hook="debrief-title"]').textContent = COPY.debrief.title;
      shell.$('[data-hook="limits-title"]').textContent =
        COPY.debrief.limits.title;
      shell.$('[data-hook="artefact-title"]').textContent = COPY.artefactTitle;
      shell.$("[data-artefact-note]").textContent = COPY.artefactNote;

      shell.$('[data-hook="objectives-title"]').textContent =
        COPY.objectives.title;
      shell.$('[data-hook="objectives-lead"]').textContent =
        COPY.objectives.lead;
      var list = shell.$('[data-hook="objectives-list"]');
      clear(list);
      for (var o = 0; o < COPY.objectives.items.length; o += 1) {
        list.appendChild(element("li", null, COPY.objectives.items[o]));
      }
      shell.$('[data-hook="objectives"]').hidden = false;
    }

    /* --------------------------------------------------------------------
       The gate
       ------------------------------------------------------------------ */

    function renderGate() {
      shell.$('[data-hook="gate-legend"]').textContent = COPY.gate.legend;
      shell.$('[data-hook="gate-submit"]').textContent = COPY.gate.submit;
      gateError.textContent = COPY.gate.error;
      clear(gateOptions);
      for (var g = 0; g < COPY.gate.options.length; g += 1) {
        var option = COPY.gate.options[g];
        var label = element("label", "control--choice");
        var input = document.createElement("input");
        input.type = "radio";
        input.name = shell.namespace + "-gate";
        input.value = option.value;
        label.appendChild(input);
        label.appendChild(document.createTextNode(" " + option.label));
        gateOptions.appendChild(label);
      }
    }

    gateForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var picked = null;
      var inputs = shell.$$('input[type="radio"]', gateOptions);
      for (var g = 0; g < inputs.length; g += 1) {
        if (inputs[g].checked) { picked = inputs[g].value; }
      }
      if (!picked) {
        gateError.hidden = false;
        return;
      }
      gateError.hidden = true;
      for (var j = 0; j < COPY.gate.options.length; j += 1) {
        if (COPY.gate.options[j].value === picked) {
          gateAnswer = COPY.gate.options[j];
        }
      }
      clear(gateFeedback);
      gateFeedback.appendChild(element("p", "feedback__verdict",
        COPY.gate.readback(gateAnswer.label)));
      gateFeedback.appendChild(element("p", null, COPY.gate.note));
      gateFeedback.hidden = false;

      workspace.hidden = false;
      renderZones();
      renderStep();
      shell.announce(COPY.announce.opened, { immediate: true });
      if (workspaceHeading && workspaceHeading.focus) {
        workspaceHeading.focus();
      }
    });

    /* --------------------------------------------------------------------
       The runtimes — on the page throughout
       ------------------------------------------------------------------ */

    function renderZones() {
      clear(zoneList);
      for (var z = 0; z < COPY.zones.length; z += 1) {
        var zone = COPY.zones[z];
        var card = element("div", "zone");
        card.appendChild(element("h4", "zone__name", zone.name));
        card.appendChild(element("p", "zone__note", zone.note));

        var meetsList = element("ul", "zone__meets");
        for (var m = 0; m < zone.meets.length; m += 1) {
          meetsList.appendChild(element("li", null, tagWord(zone.meets[m])));
        }
        card.appendChild(meetsList);

        card.appendChild(element("p", "zone__runs",
          COPY.operationsYouRun + ": " + zone.youRun.join(", ")));
        card.appendChild(element("p", "zone__runs",
          COPY.operationsTheyRun + ": " + zone.theyRun.join(", ")));
        zoneList.appendChild(card);
      }
    }

    /** A tag as a learner reads it, from the need that declares it. */
    function tagWord(tag) {
      for (var c = 0; c < COPY.components.length; c += 1) {
        var needs = COPY.components[c].needs;
        for (var n = 0; n < needs.length; n += 1) {
          if (needs[n].tag === tag) { return needs[n].why; }
        }
      }
      return tag;
    }

    /* --------------------------------------------------------------------
       One step
       ------------------------------------------------------------------ */

    function renderStep() {
      var state = COPY.states[at];
      stepTitle.textContent = state.title;
      stepLead.textContent = state.lead;
      progress.textContent = COPY.progress(at + 1, COPY.states.length);
      advance.textContent = at + 1 < COPY.states.length
        ? COPY.continueLabel : COPY.finishLabel;
      renderComponents();
      renderBoard();
    }

    /** Every component offered so far, so nothing placed becomes unmovable. */
    function offered() {
      var out = [];
      for (var s = 0; s <= at && s < COPY.states.length; s += 1) {
        for (var p = 0; p < COPY.states[s].placeable.length; p += 1) {
          out.push(COPY.states[s].placeable[p]);
        }
      }
      return out;
    }

    function renderComponents() {
      clear(componentList);
      var ids = offered();
      for (var c = 0; c < ids.length; c += 1) {
        componentList.appendChild(componentControl(components[ids[c]]));
      }
    }

    function componentControl(component) {
      var wrap = element("div", "component");
      wrap.appendChild(element("h5", "component__name", component.name));
      wrap.appendChild(element("p", "component__what", component.what));

      var needList = element("ul", "component__needs");
      for (var n = 0; n < component.needs.length; n += 1) {
        needList.appendChild(element("li", null, component.needs[n].why));
      }
      wrap.appendChild(needList);

      var control = element("div", "control");
      var head = element("div", "control__header");
      var identifier = shell.namespace + "-place-" + component.id;
      var label = element("label", "control__label",
        COPY.placeLegend(component.name));
      label.setAttribute("for", identifier);
      head.appendChild(label);
      control.appendChild(head);

      var select = document.createElement("select");
      select.id = identifier;
      select.setAttribute("data-place", component.id);

      var blank = document.createElement("option");
      blank.value = "";
      blank.textContent = COPY.unplaced;
      select.appendChild(blank);

      for (var z = 0; z < COPY.zones.length; z += 1) {
        var option = document.createElement("option");
        option.value = COPY.zones[z].id;
        option.textContent = COPY.zones[z].name;
        if (placed[component.id] === COPY.zones[z].id) {
          option.selected = true;
        }
        select.appendChild(option);
      }

      select.addEventListener("change", function () {
        if (select.value) { placed[component.id] = select.value; }
        else { delete placed[component.id]; }
        renderBoard();
        shell.announce(select.value
          ? COPY.announce.placed(component.name, zones[select.value].name)
          : component.name + ": " + COPY.unplaced, { immediate: true });
      });

      control.appendChild(select);
      wrap.appendChild(control);
      return wrap;
    }

    /* --------------------------------------------------------------------
       The board — everything derived from the placements
       ------------------------------------------------------------------ */

    function renderBoard() {
      var gaps = unmet();
      clear(findings);
      for (var g = 0; g < gaps.length; g += 1) {
        findings.appendChild(findingRow(gaps[g]));
      }
      findingsNone.textContent = gaps.length ? "" : COPY.findingsNone;
      findingsNone.hidden = gaps.length > 0;

      renderOperations();
      renderNote();
    }

    function findingRow(gap) {
      var row = element("li", "finding");
      row.setAttribute("data-severity", gap.need.severity);
      row.appendChild(element("p", "finding__severity",
        COPY.severityLabels[gap.need.severity]));
      row.appendChild(element("p", "finding__where",
        gap.component.name + " on " + gap.zone.name));
      row.appendChild(element("p", "finding__what", gap.need.why));
      row.appendChild(element("p", "finding__cost", gap.need.ifMissing));
      return row;
    }

    function renderOperations() {
      clear(operations);
      var used = {};
      var ids = Object.keys(placed);
      for (var p = 0; p < ids.length; p += 1) {
        used[placed[ids[p]]] = true;
      }
      var names = Object.keys(used);
      for (var z = 0; z < COPY.zones.length; z += 1) {
        var zone = COPY.zones[z];
        if (!used[zone.id]) { continue; }
        operations.appendChild(element("dt", null, zone.name));
        operations.appendChild(element("dd", null,
          COPY.operationsYouRun + ": " + zone.youRun.join(", ") + ". " +
          COPY.operationsTheyRun + ": " + zone.theyRun.join(", ") + "."));
      }
      operationsNone.textContent = names.length ? "" : COPY.operationsNone;
      operationsNone.hidden = names.length > 0;
    }

    /* The two observations this board exists to produce. Each is shown once,
       when the learner's own placements make it true, and not before. */
    function renderNote() {
      var ids = Object.keys(placed);
      var usedVm = false;
      var usedJobs = false;
      var vendorGap = false;

      for (var p = 0; p < ids.length; p += 1) {
        if (placed[ids[p]] === "zone-vm") { usedVm = true; }
        if (placed[ids[p]] === "zone-jobs") { usedJobs = true; }
      }
      var gaps = unmet();
      for (var g = 0; g < gaps.length; g += 1) {
        if (gaps[g].zone.id === "zone-vendor") { vendorGap = true; }
      }

      var cue = null;
      var body = null;
      if (vendorGap && !noticed.vendor) {
        noticed.vendor = true;
        cue = COPY.vendorCue;
        body = COPY.vendorBody;
      } else if (usedVm && usedJobs && !noticed.split) {
        noticed.split = true;
        cue = COPY.splitCue;
        body = COPY.splitBody;
      }
      if (!cue) { return; }

      clear(note);
      note.setAttribute("data-tone", "caution");
      note.appendChild(element("p", "feedback__verdict", cue));
      for (var i = 0; i < body.length; i += 1) {
        note.appendChild(element("p", null, body[i]));
      }
      note.hidden = false;
    }

    advance.addEventListener("click", function () {
      if (at + 1 < COPY.states.length) {
        at += 1;
        renderStep();
        if (stepTitle.focus) { stepTitle.focus(); }
        return;
      }
      finish();
    });

    /* --------------------------------------------------------------------
       The debrief
       ------------------------------------------------------------------ */

    function finish() {
      var body = shell.$('[data-hook="debrief-sections"]');
      clear(body);
      for (var d = 0; d < COPY.debrief.sections.length; d += 1) {
        var block = COPY.debrief.sections[d];
        body.appendChild(element("h3", null, block.heading));
        for (var j = 0; j < block.body.length; j += 1) {
          body.appendChild(element("p", null, block.body[j]));
        }
      }
      var limits = shell.$('[data-hook="limits"]');
      clear(limits);
      for (var k = 0; k < COPY.debrief.limits.items.length; k += 1) {
        limits.appendChild(element("li", null, COPY.debrief.limits.items[k]));
      }
      debrief.hidden = false;
      markArtefactPhase(true);

      var gaps = unmet();
      shell.announce(gaps.length ? COPY.announce.unmet(gaps.length)
        : COPY.announce.clean, { immediate: true });
    }

    function markArtefactPhase(ready) {
      artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
      artefactLead.textContent = ready
        ? COPY.artefactLead : COPY.artefactLeadPending;
    }

    /* --------------------------------------------------------------------
       The artefact
       ------------------------------------------------------------------ */

    function complete() {
      for (var c = 0; c < COPY.components.length; c += 1) {
        if (!placed[COPY.components[c].id]) { return false; }
      }
      return true;
    }

    ArtefactExport.register(shell.root, function () {
      if (!complete()) {
        return { ready: false, reason: COPY.artefactNotReady };
      }
      var lines = ["# " + COPY.artefactHeading, ""];
      if (gateAnswer) {
        lines.push(COPY.artefactPrediction(gateAnswer.label));
        lines.push("");
      }

      lines.push("## " + COPY.artefactPlacementsTitle);
      lines.push("");
      lines.push("| Component | Runs on |");
      lines.push("| --- | --- |");
      for (var c = 0; c < COPY.components.length; c += 1) {
        var component = COPY.components[c];
        lines.push("| " + component.name + " | " +
          zones[placed[component.id]].name + " |");
      }
      lines.push("");

      lines.push("## " + COPY.artefactFindingsTitle);
      lines.push("");
      var gaps = unmet();
      if (!gaps.length) {
        lines.push(COPY.artefactFindingsNone);
      } else {
        for (var g = 0; g < gaps.length; g += 1) {
          lines.push("- **" + COPY.severityLabels[gaps[g].need.severity] +
            ".** " + gaps[g].component.name + " on " + gaps[g].zone.name +
            " — " + gaps[g].need.why + " " + gaps[g].need.ifMissing);
        }
      }
      lines.push("");

      lines.push("## " + COPY.artefactOperationsTitle);
      lines.push("");
      var used = {};
      for (var u = 0; u < COPY.components.length; u += 1) {
        used[placed[COPY.components[u].id]] = true;
      }
      for (var z = 0; z < COPY.zones.length; z += 1) {
        var zone = COPY.zones[z];
        if (!used[zone.id]) { continue; }
        lines.push("- **" + zone.name + ".** " + COPY.operationsYouRun + ": " +
          zone.youRun.join(", ") + ". " + COPY.operationsTheyRun + ": " +
          zone.theyRun.join(", ") + ".");
      }
      lines.push("");

      lines.push("## " + COPY.artefactNextTitle);
      lines.push("");
      for (var n = 0; n < COPY.artefactNext.length; n += 1) {
        lines.push("- " + COPY.artefactNext[n]);
      }
      lines.push("");
      lines.push("---");
      lines.push("");
      lines.push(COPY.artefactNote);

      return {
        ready: true,
        filename: "deployment-view",
        markdown: lines.join("\n") + "\n"
      };
    });

    /* --------------------------------------------------------------------
       Reset
       ------------------------------------------------------------------ */

    shell.onReset(function () {
      at = 0;
      placed = {};
      noticed = {};
      gateAnswer = null;

      gateForm.reset();
      gateError.hidden = true;
      gateFeedback.hidden = true;
      clear(gateFeedback);

      workspace.hidden = true;
      debrief.hidden = true;
      clear(shell.$('[data-hook="debrief-sections"]'));
      clear(shell.$('[data-hook="limits"]'));

      clear(zoneList);
      clear(componentList);
      clear(findings);
      clear(operations);
      clear(note);
      note.hidden = true;
      stepTitle.textContent = "";
      stepLead.textContent = "";
      progress.textContent = "";
      markArtefactPhase(false);
    });

    renderFurniture();
    renderGate();
    markArtefactPhase(false);
  });
})();
