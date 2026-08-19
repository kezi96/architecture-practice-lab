/* =========================================================================
   Who owns the work? — behaviour
   -------------------------------------------------------------------------
   Every learner-facing string is in copy.js. This file decides only what
   happens when.

   THE SHAPE
     gate      how many systems will turn out to be answerable
     six       one piece of work each: read what every system does towards
               it, choose who is answerable, read what that means and what
               stops without them
     debrief   what the map shows, written in only once it is complete
     artefact  the responsibility map, as Markdown

   NOTHING IS MARKED. Choosing a system other than the one Contoso settled on
   produces the estate's answer as a FACT ABOUT CONTOSO, followed by what the
   learner's choice would cost. Moving a responsibility is a decision, not a
   mistake, and the activity says so in those words.

   WHAT STOPS is shown for the piece of work being examined, whichever system
   the learner made answerable. It is a property of the work, not a reward
   for the right answer.

   Ids are never used to find anything: the shell renames every id at attach
   time so this can appear twice on one page.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="who-owns-the-work"]',
    function (shell) {

    var gateForm = shell.$('[data-hook="gate-form"]');
    var gateOptions = shell.$('[data-hook="gate-options"]');
    var gateError = shell.$('[data-hook="gate-error"]');
    var gateFeedback = shell.$('[data-hook="gate-feedback"]');
    var workspace = shell.$('[data-hook="workspace"]');
    var workspaceHeading = shell.$('[data-hook="workspace-heading"]');
    var workName = shell.$('[data-hook="work-name"]');
    var hint = shell.$('[data-hook="hint"]');
    var takesPart = shell.$('[data-hook="takes-part"]');
    var choiceList = shell.$('[data-hook="choice-list"]');
    var consequence = shell.$('[data-hook="consequence"]');
    var map = shell.$('[data-hook="map"]');
    var mapEmpty = shell.$('[data-hook="map-empty"]');
    var advance = shell.$('[data-hook="advance"]');
    var progress = shell.$('[data-hook="progress"]');
    var debrief = shell.$('[data-hook="debrief"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    var work = {};        /* attribute id -> the record                    */
    var systems = {};     /* system id -> the estate's record              */
    var at = 0;
    var chosen = {};      /* attribute id -> the system the learner picked */
    var gateAnswer = null;

    for (var a = 0; a < COPY.attributes.length; a += 1) {
      work[COPY.attributes[a].id] = COPY.attributes[a];
    }
    for (var s = 0; s < APL_ESTATE.systems.length; s += 1) {
      systems[APL_ESTATE.systems[s].id] = APL_ESTATE.systems[s];
    }

    function named(id) {
      return systems[id] ? systems[id].name : id;
    }

    function clear(node) {
      while (node && node.firstChild) { node.removeChild(node.firstChild); }
    }

    function element(tag, className, text) {
      var node = document.createElement(tag);
      if (className) { node.className = className; }
      if (text !== undefined && text !== null) { node.textContent = text; }
      return node;
    }

    function current() { return work[COPY.states[at].attribute]; }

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
      shell.$('[data-hook="takes-part-title"]').textContent =
        COPY.takesPartTitle;
      shell.$('[data-hook="choose-legend"]').textContent = COPY.chooseLegend;
      shell.$('[data-hook="map-title"]').textContent = COPY.mapTitle;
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
      for (var i = 0; i < COPY.objectives.items.length; i += 1) {
        list.appendChild(element("li", null, COPY.objectives.items[i]));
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
      for (var i = 0; i < COPY.gate.options.length; i += 1) {
        var option = COPY.gate.options[i];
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
      for (var i = 0; i < inputs.length; i += 1) {
        if (inputs[i].checked) { picked = inputs[i].value; }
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
      renderWork();
      shell.announce(COPY.announce.opened, { immediate: true });
      if (workspaceHeading && workspaceHeading.focus) {
        workspaceHeading.focus();
      }
    });

    /* --------------------------------------------------------------------
       One piece of work
       ------------------------------------------------------------------ */

    function renderWork() {
      var item = current();
      var state = COPY.states[at];

      workName.textContent = item.name;
      progress.textContent = COPY.progress(at + 1, COPY.states.length);

      if (state.hint) {
        hint.textContent = state.hint;
        hint.hidden = false;
      } else {
        hint.hidden = true;
        hint.textContent = "";
      }

      /* What each system does towards this work, including the one that does
         nothing: playing no part is a fact worth showing, and it is what
         makes the list a comparison rather than a menu. */
      clear(takesPart);
      for (var i = 0; i < item.values.length; i += 1) {
        var entry = item.values[i];
        takesPart.appendChild(element("dt", null, named(entry.system)));
        var detail = element("dd", null,
          entry.value === null ? COPY.takesPartNone : entry.value);
        if (entry.value === null) { detail.setAttribute("data-none", ""); }
        takesPart.appendChild(detail);
      }

      /* Only systems that take part are offered. A system that plays no part
         cannot be answerable for work it does not do, and offering it would
         be offering an answer with no meaning. */
      clear(choiceList);
      for (var j = 0; j < item.values.length; j += 1) {
        if (item.values[j].value === null) { continue; }
        choiceList.appendChild(choiceControl(item, item.values[j].system));
      }

      consequence.hidden = true;
      clear(consequence);
      advance.hidden = true;
      renderMap();
    }

    function choiceControl(item, systemId) {
      var wrap = element("div", "control--choice__outcome");
      var control = element("button", "button button--secondary",
        named(systemId));
      control.type = "button";
      control.setAttribute("data-choice", systemId);
      control.addEventListener("click", function () {
        assign(item, systemId);
      });
      wrap.appendChild(control);
      wrap.appendChild(element("p", "control__hint",
        systems[systemId] ? systems[systemId].category : ""));
      return wrap;
    }

    function assign(item, systemId) {
      chosen[item.id] = systemId;
      var matches = systemId === item.authoritative;

      clear(consequence);
      consequence.setAttribute("data-tone", matches ? "good" : "caution");
      consequence.appendChild(element("p", "feedback__verdict",
        matches ? COPY.onEstate.cue : COPY.onOther.cue));

      if (matches) {
        consequence.appendChild(element("p", null,
          COPY.onEstate.lead(named(item.authoritative))));
        consequence.appendChild(element("p", null, item.reason));
      } else {
        consequence.appendChild(element("p", null,
          COPY.onOther.lead(named(systemId), named(item.authoritative))));
        consequence.appendChild(element("p", null, item.reason));
        for (var i = 0; i < COPY.onOther.body.length; i += 1) {
          consequence.appendChild(element("p", null, COPY.onOther.body[i]));
        }
      }

      /* Shown whichever system was chosen: what stops is a property of the
         work rather than a reward for agreeing with the estate. */
      consequence.appendChild(element("p", "feedback__verdict",
        COPY.stopsLabel));
      consequence.appendChild(element("p", null, item.stops));

      /* The one case where a system that owns nothing is answerable. Shown
         once the learner has decided, because it is the point rather than a
         hint. */
      if (item.id === "attr-telling") {
        consequence.appendChild(element("p", "feedback__verdict",
          COPY.ownsNothingCue));
        for (var k = 0; k < COPY.ownsNothingBody.length; k += 1) {
          consequence.appendChild(element("p", null, COPY.ownsNothingBody[k]));
        }
      }

      consequence.hidden = false;
      markChoices(systemId);
      renderMap();

      advance.textContent = at + 1 < COPY.states.length
        ? COPY.continueLabel : COPY.finishLabel;
      advance.hidden = false;
      shell.announce(COPY.announce.assigned(item.name, named(systemId)),
        { immediate: true });
    }

    /* The mark on a control is reinforcement: the map beside it already says
       what was assigned, in words. */
    function markChoices(systemId) {
      var controls = shell.$$("[data-choice]", choiceList);
      for (var i = 0; i < controls.length; i += 1) {
        var picked = controls[i].getAttribute("data-choice") === systemId;
        controls[i].setAttribute("aria-pressed", picked ? "true" : "false");
        controls[i].className = picked
          ? "button button--primary" : "button button--secondary";
      }
    }

    function renderMap() {
      clear(map);
      var any = false;
      for (var i = 0; i < COPY.states.length; i += 1) {
        var item = work[COPY.states[i].attribute];
        if (!chosen[item.id]) { continue; }
        any = true;
        map.appendChild(element("dt", null, item.name));
        map.appendChild(element("dd", null, named(chosen[item.id])));
      }
      mapEmpty.textContent = any ? "" : COPY.mapEmpty;
      mapEmpty.hidden = any;
    }

    advance.addEventListener("click", function () {
      if (at + 1 < COPY.states.length) {
        at += 1;
        renderWork();
        if (workName.focus) { workName.focus(); }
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
      for (var i = 0; i < COPY.debrief.sections.length; i += 1) {
        var block = COPY.debrief.sections[i];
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
      advance.hidden = true;
      markArtefactPhase(true);
      shell.announce(COPY.announce.finished, { immediate: true });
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
      for (var i = 0; i < COPY.states.length; i += 1) {
        if (!chosen[COPY.states[i].attribute]) { return false; }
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
      lines.push(COPY.artefactTableHead);
      lines.push("| --- | --- | --- | --- |");
      for (var i = 0; i < COPY.states.length; i += 1) {
        var item = work[COPY.states[i].attribute];
        var others = [];
        for (var j = 0; j < item.values.length; j += 1) {
          var entry = item.values[j];
          if (entry.value === null) { continue; }
          if (entry.system === chosen[item.id]) { continue; }
          others.push(named(entry.system));
        }
        lines.push("| " + item.name + " | " + named(chosen[item.id]) + " | " +
          others.join(", ") + " | " + item.stops + " |");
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
        filename: "responsibility-map",
        markdown: lines.join("\n") + "\n"
      };
    });

    /* --------------------------------------------------------------------
       Reset
       ------------------------------------------------------------------ */

    shell.onReset(function () {
      at = 0;
      chosen = {};
      gateAnswer = null;

      gateForm.reset();
      gateError.hidden = true;
      gateFeedback.hidden = true;
      clear(gateFeedback);

      workspace.hidden = true;
      debrief.hidden = true;
      clear(shell.$('[data-hook="debrief-sections"]'));
      clear(shell.$('[data-hook="limits"]'));

      consequence.hidden = true;
      clear(consequence);
      clear(choiceList);
      clear(takesPart);
      clear(map);
      advance.hidden = true;
      hint.hidden = true;
      workName.textContent = "";
      progress.textContent = "";
      markArtefactPhase(false);
    });

    renderFurniture();
    renderGate();
    markArtefactPhase(false);
    renderMap();
  });
})();
