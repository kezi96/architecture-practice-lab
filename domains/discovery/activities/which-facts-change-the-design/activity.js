/* =========================================================================
   Which facts change the design? — behaviour
   -------------------------------------------------------------------------
   Every learner-facing string is in copy.js. This file decides only what
   happens when.

   THE SHAPE
     gate        one judgement, recorded, never marked
     nine states one fact each: read it, say which open decision it moves,
                 read why that placement holds or what it misses, continue
     debrief     what the fortnight came to, written in only at the end
     artefact    the triage, as Markdown

   A PLACEMENT IS NOT MARKED RIGHT OR WRONG. One fact bears on two decisions,
   three bear on none, and one is defensible in two places for opposite
   reasons. Every consequence says what the placement gives or what it misses;
   none of them says incorrect, and the learner moves on either way.

   THE THREE OPEN DECISIONS ARE ON THE PAGE THROUGHOUT. The judgement is a
   comparison, and a comparison with half of it off-screen is a memory test.

   THE BOARD IS THE RECORD. It is written on every placement, it is what the
   artefact is built from, and it is never hidden.

   Ids are never used to find anything: components/activity-shell.js renames
   every id at attach time so this can appear twice on one page, and every
   lookup goes through shell.$ and a data-hook.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll(
    '[data-activity="which-facts-change-the-design"]',
    function (shell) {

    var gateForm = shell.$('[data-hook="gate-form"]');
    var gateOptions = shell.$('[data-hook="gate-options"]');
    var gateError = shell.$('[data-hook="gate-error"]');
    var gateFeedback = shell.$('[data-hook="gate-feedback"]');
    var workspace = shell.$('[data-hook="workspace"]');
    var workspaceHeading = shell.$('[data-hook="workspace-heading"]');
    var source = shell.$('[data-hook="source"]');
    var statement = shell.$('[data-hook="statement"]');
    var choiceList = shell.$('[data-hook="choice-list"]');
    var consequence = shell.$('[data-hook="consequence"]');
    var sorted = shell.$('[data-hook="sorted"]');
    var sortedEmpty = shell.$('[data-hook="sorted-empty"]');
    var advance = shell.$('[data-hook="advance"]');
    var progress = shell.$('[data-hook="progress"]');
    var debrief = shell.$('[data-hook="debrief"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    var patterns = index(COPY.patterns);
    var statements = COPY.requirements;

    var at = 0;            /* which statement is on screen                 */
    var filings = {};      /* statement id -> the pattern id chosen        */
    var gateAnswer = null; /* what the learner predicted, kept and quoted  */

    /* --------------------------------------------------------------------
       Small helpers
       ------------------------------------------------------------------ */

    function index(list) {
      var out = {};
      for (var i = 0; i < list.length; i += 1) { out[list[i].id] = list[i]; }
      return out;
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

    function paragraphs(node, lines) {
      clear(node);
      for (var i = 0; i < lines.length; i += 1) {
        node.appendChild(element("p", null, lines[i]));
      }
    }

    function fits(item, patternId) {
      for (var i = 0; i < item.fits.length; i += 1) {
        if (item.fits[i] === patternId) { return true; }
      }
      return false;
    }

    /* --------------------------------------------------------------------
       The page furniture, written from COPY so copy.js is the one file a
       reviewer has to read to see everything a learner is shown.
       ------------------------------------------------------------------ */

    function renderFurniture() {
      shell.$('[data-hook="lead"]').textContent = COPY.lead;
      shell.$('[data-hook="scenario-badge"]').textContent = COPY.scenarioBadge;
      shell.$('[data-hook="brief-title"]').textContent = COPY.brief.title;
      renderOpenDecisions();
      paragraphs(shell.$('[data-hook="brief-body"]'), COPY.brief.body);
      shell.$('[data-hook="workspace-lead"]').textContent = COPY.workspaceLead;
      shell.$('[data-hook="choose-legend"]').textContent = COPY.chooseLegend;
      shell.$('[data-hook="sorted-title"]').textContent = COPY.boardTitle;
      shell.$('[data-hook="debrief-title"]').textContent = COPY.debrief.title;
      shell.$('[data-hook="limits-title"]').textContent =
        COPY.debrief.limits.title;
      shell.$('[data-hook="artefact-title"]').textContent = COPY.artefactTitle;
      shell.$("[data-artefact-note]").textContent = COPY.artefactNote;

      var objectives = shell.$('[data-hook="objectives"]');
      shell.$('[data-hook="objectives-title"]').textContent =
        COPY.objectives.title;
      shell.$('[data-hook="objectives-lead"]').textContent =
        COPY.objectives.lead;
      var list = shell.$('[data-hook="objectives-list"]');
      clear(list);
      for (var i = 0; i < COPY.objectives.items.length; i += 1) {
        list.appendChild(element("li", null, COPY.objectives.items[i]));
      }
      objectives.hidden = false;
    }

    /* The three open decisions, written once and never removed. The
       honest fourth answer — none of them — is a control rather than an
       open decision, so it is not listed here. */
    function renderOpenDecisions() {
      shell.$('[data-hook="open-title"]').textContent = COPY.openTitle;
      var list = shell.$('[data-hook="open-list"]');
      clear(list);
      for (var i = 0; i < COPY.patterns.length; i += 1) {
        if (COPY.patterns[i].id === "pat-none") { continue; }
        list.appendChild(element("dt", null, COPY.patterns[i].name));
        list.appendChild(element("dd", null, COPY.patterns[i].what));
      }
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
      var chosen = null;
      var inputs = shell.$$('input[type="radio"]', gateOptions);
      for (var i = 0; i < inputs.length; i += 1) {
        if (inputs[i].checked) { chosen = inputs[i].value; }
      }
      if (!chosen) {
        gateError.hidden = false;
        return;
      }
      gateError.hidden = true;
      for (var j = 0; j < COPY.gate.options.length; j += 1) {
        if (COPY.gate.options[j].value === chosen) {
          gateAnswer = COPY.gate.options[j];
        }
      }
      clear(gateFeedback);
      gateFeedback.appendChild(
        element("p", "feedback__verdict", COPY.gate.readback(gateAnswer.label)));
      gateFeedback.appendChild(element("p", null, COPY.gate.note));
      gateFeedback.hidden = false;

      workspace.hidden = false;
      shell.announce(COPY.announce.opened, { immediate: true });
      if (workspaceHeading && workspaceHeading.focus) {
        workspaceHeading.focus();
      }
      renderStatement();
    });

    /* --------------------------------------------------------------------
       One statement
       ------------------------------------------------------------------ */

    function renderStatement() {
      var item = statements[at];
      source.textContent = COPY.sourceLabel + " — " + item.source;
      statement.textContent = item.statement;
      progress.textContent = COPY.progress(at + 1, statements.length);

      consequence.hidden = true;
      consequence.removeAttribute("data-tone");
      clear(consequence);
      advance.hidden = true;

      clear(choiceList);
      for (var i = 0; i < item.choices.length; i += 1) {
        choiceList.appendChild(choiceControl(item, item.choices[i]));
      }
      renderSorted();
    }

    function choiceControl(item, patternId) {
      var pattern = patterns[patternId];
      var wrap = element("div", "control--choice__outcome");
      var control = element("button", "button button--secondary", pattern.name);
      control.type = "button";
      control.setAttribute("data-choice", patternId);
      control.addEventListener("click", function () {
        file(item, patternId);
      });
      wrap.appendChild(control);
      wrap.appendChild(element("p", "control__hint", pattern.what));
      return wrap;
    }

    /* A filing. Never marked: the consequence says what this reading gives
       or what it would cost, and the learner moves on either way. */
    function file(item, patternId) {
      filings[item.id] = patternId;
      var good = fits(item, patternId);
      var block = good ? item.onFit : (item.onMiss[patternId] || item.onFit);

      clear(consequence);
      consequence.setAttribute("data-tone", good ? "good" : "caution");
      consequence.appendChild(element("p", "feedback__verdict", block.cue));
      for (var i = 0; i < block.body.length; i += 1) {
        consequence.appendChild(element("p", null, block.body[i]));
      }
      consequence.hidden = false;

      markChoices(item, patternId);
      renderSorted();

      advance.textContent = at + 1 < statements.length
        ? COPY.continueLabel : COPY.finishLabel;
      advance.hidden = false;
      shell.announce(COPY.announce.placed(block.cue), { immediate: true });
    }

    /* The mark on a control is reinforcement only: the sorted list below
       already says what was filed and how, in words. */
    function markChoices(item, patternId) {
      var controls = shell.$$("[data-choice]", choiceList);
      for (var i = 0; i < controls.length; i += 1) {
        var chosen = controls[i].getAttribute("data-choice") === patternId;
        controls[i].setAttribute("aria-pressed", chosen ? "true" : "false");
        controls[i].className = chosen
          ? "button button--primary" : "button button--secondary";
      }
    }

    function renderSorted() {
      clear(sorted);
      var any = false;
      for (var i = 0; i < statements.length; i += 1) {
        var item = statements[i];
        if (!filings[item.id]) { continue; }
        any = true;
        sorted.appendChild(element("dt", null, item.statement));
        sorted.appendChild(element("dd", null,
          patterns[filings[item.id]].name +
          (fits(item, filings[item.id]) ? "" : " — worth another look")));
      }
      sortedEmpty.textContent = any ? "" : COPY.boardEmpty;
      sortedEmpty.hidden = any;
    }

    advance.addEventListener("click", function () {
      if (at + 1 < statements.length) {
        at += 1;
        renderStatement();
        /* Focus lands on the statement that just appeared, so a keyboard
           user reads it where it is rather than hunting for what changed. */
        if (statement.focus) { statement.focus(); }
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
      for (var i = 0; i < statements.length; i += 1) {
        if (!filings[statements[i].id]) { return false; }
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
      lines.push("| --- | --- | --- |");
      for (var i = 0; i < statements.length; i += 1) {
        var item = statements[i];
        var also = [];
        for (var j = 0; j < item.fits.length; j += 1) {
          if (item.fits[j] !== filings[item.id]) {
            also.push(patterns[item.fits[j]].name);
          }
        }
        lines.push("| " + item.statement + " | " +
          patterns[filings[item.id]].name + " | " +
          (also.length ? also.join(", ") : "—") + " |");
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
        filename: "discovery-triage",
        markdown: lines.join("\n") + "\n"
      };
    });

    /* --------------------------------------------------------------------
       Reset — the ENTIRE initial state, including the gate
       ------------------------------------------------------------------ */

    shell.onReset(function () {
      at = 0;
      filings = {};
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
      clear(sorted);
      advance.hidden = true;
      source.textContent = "";
      statement.textContent = "";
      progress.textContent = "";
      markArtefactPhase(false);
    });

    renderFurniture();
    renderGate();
    markArtefactPhase(false);
    renderSorted();
  });
})();
