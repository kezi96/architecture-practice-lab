/* =========================================================================
   Make the trade-off visible — behaviour
   -------------------------------------------------------------------------
   Every learner-facing string is in copy.js. This file decides only what
   happens when.

   THE SHAPE
     gate      which option, before seeing what matters to anybody
     compare   four criteria, weighted by the learner; the ranking, the
               arithmetic and any tie are all derived on every change
     stances   five people saying what matters to them, and which option
               each would end up with
     decide    the learner records an option, a reason and a revisit trigger
     flip      only then: what would have to change for the runner-up to lead
     debrief   what the table showed
     artefact  a decision record with the trade-off in it

   THE ARITHMETIC IS SHOWN. Rating times weight, per criterion, in a table
   beside the ranking. A model the learner cannot inspect is a model they
   have to trust, and this one is a teaching device rather than a measurement
   — which the page says before it is used and again in the working.

   THE FLIP IS COMPUTED, NOT AUTHORED, and it is deliberately withheld until
   the learner has committed. Being told what would change your mind before
   you have made it up is not the same exercise.

   A NARROW LEAD IS REPORTED AS A TIE when it is one. That is the case a
   weighted model is worst at, and the activity would be teaching the model
   rather than the subject if it quietly picked a winner.

   Ids are never used to find anything: the shell renames every id at attach
   time so this can appear twice on one page.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="make-the-trade-off-visible"]',
    function (shell) {

    var gateForm = shell.$('[data-hook="gate-form"]');
    var gateOptions = shell.$('[data-hook="gate-options"]');
    var gateError = shell.$('[data-hook="gate-error"]');
    var gateFeedback = shell.$('[data-hook="gate-feedback"]');
    var workspace = shell.$('[data-hook="workspace"]');
    var workspaceHeading = shell.$('[data-hook="workspace-heading"]');
    var optionList = shell.$('[data-hook="options"]');
    var criteriaList = shell.$('[data-hook="criteria"]');
    var ranking = shell.$('[data-hook="ranking"]');
    var rankingEmpty = shell.$('[data-hook="ranking-empty"]');
    var tie = shell.$('[data-hook="tie"]');
    var working = shell.$('[data-hook="working"]');
    var stanceList = shell.$('[data-hook="stance-list"]');
    var decisionBlock = shell.$('[data-hook="decision-block"]');
    var decisionTitle = shell.$('[data-hook="decision-title"]');
    var decisionOptions = shell.$('[data-hook="decision-options"]');
    var decisionError = shell.$('[data-hook="decision-error"]');
    var rationale = shell.$('[data-hook="rationale"]');
    var trigger = shell.$('[data-hook="trigger"]');
    var confirm = shell.$('[data-hook="confirm"]');
    var flipPanel = shell.$('[data-hook="flip-panel"]');
    var debrief = shell.$('[data-hook="debrief"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    var options = {};
    var ratings = {};
    var weightsById = {};
    var i;
    for (i = 0; i < COPY.patterns.length; i += 1) {
      options[COPY.patterns[i].id] = COPY.patterns[i];
    }
    for (i = 0; i < RATINGS.length; i += 1) {
      ratings[RATINGS[i].id] = RATINGS[i];
    }
    for (i = 0; i < WEIGHTS.length; i += 1) {
      weightsById[WEIGHTS[i].id] = WEIGHTS[i];
    }

    var weights = {};      /* criterion id -> weight id                    */
    var answered = {};     /* stance id -> the option chosen               */
    var gateAnswer = null;
    var decided = null;    /* the option id recorded                       */

    function clear(node) {
      while (node && node.firstChild) { node.removeChild(node.firstChild); }
    }

    function element(tag, className, text) {
      var node = document.createElement(tag);
      if (className) { node.className = className; }
      if (text !== undefined && text !== null) { node.textContent = text; }
      return node;
    }

    function factor(criterionId) {
      var chosen = weights[criterionId];
      return chosen ? weightsById[chosen].factor : 0;
    }

    /* --------------------------------------------------------------------
       The model, in full
       -----------------------------------------------------------------
       total(option) = sum over criteria of rating value times weight factor.
       Nothing else. It is small so that it can be written out beside the
       result, which is the only reason it is defensible at all.
       ------------------------------------------------------------------ */

    function total(optionId) {
      var sum = 0;
      for (var c = 0; c < COPY.criteria.length; c += 1) {
        var criterion = COPY.criteria[c];
        sum += ratings[criterion.ratings[optionId]].value *
          factor(criterion.id);
      }
      return sum;
    }

    function ordered() {
      var out = [];
      for (var p = 0; p < COPY.patterns.length; p += 1) {
        out.push({
          option: COPY.patterns[p],
          total: total(COPY.patterns[p].id)
        });
      }
      out.sort(function (a, b) { return b.total - a.total; });
      return out;
    }

    function anyWeight() {
      for (var c = 0; c < COPY.criteria.length; c += 1) {
        if (factor(COPY.criteria[c].id) > 0) { return true; }
      }
      return false;
    }

    /* --------------------------------------------------------------------
       Furniture
       ------------------------------------------------------------------ */

    function renderFurniture() {
      shell.$('[data-hook="lead"]').textContent = COPY.lead;
      shell.$('[data-hook="scenario-badge"]').textContent = COPY.scenarioBadge;
      shell.$('[data-hook="brief-title"]').textContent = COPY.brief.title;
      var body = shell.$('[data-hook="brief-body"]');
      clear(body);
      for (var b = 0; b < COPY.brief.body.length; b += 1) {
        body.appendChild(element("p", null, COPY.brief.body[b]));
      }
      shell.$('[data-hook="workspace-lead"]').textContent = COPY.workspaceLead;
      shell.$('[data-hook="model-warning"]').textContent = COPY.modelWarning;
      shell.$('[data-hook="options-title"]').textContent = COPY.optionsTitle;
      shell.$('[data-hook="criteria-title"]').textContent = COPY.criteriaTitle;
      shell.$('[data-hook="ranking-title"]').textContent = COPY.rankingTitle;
      shell.$('[data-hook="working-title"]').textContent = COPY.workingTitle;
      shell.$('[data-hook="stances-title"]').textContent = COPY.stancesTitle;
      shell.$('[data-hook="stances-lead"]').textContent = COPY.stancesLead;
      decisionTitle.textContent = COPY.decision.title;
      shell.$('[data-hook="decision-lead"]').textContent = COPY.decision.lead;
      shell.$('[data-hook="decision-legend"]').textContent =
        COPY.decision.legend;
      shell.$('[data-hook="rationale-label"]').textContent =
        COPY.decision.rationaleLabel;
      shell.$('[data-hook="rationale-hint"]').textContent =
        COPY.decision.rationaleHint;
      shell.$('[data-hook="trigger-label"]').textContent =
        COPY.decision.triggerLabel;
      shell.$('[data-hook="trigger-hint"]').textContent =
        COPY.decision.triggerHint;
      confirm.textContent = COPY.decision.confirm;
      decisionError.textContent = COPY.decision.incomplete;
      shell.$('[data-hook="flip-title"]').textContent = COPY.flipTitle;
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
      renderOptions();
      renderCriteria();
      renderStances();
      renderDecisionOptions();
      recompute();
      shell.announce(COPY.announce.opened, { immediate: true });
      if (workspaceHeading && workspaceHeading.focus) {
        workspaceHeading.focus();
      }
    });

    /* --------------------------------------------------------------------
       The options and the criteria
       ------------------------------------------------------------------ */

    function renderOptions() {
      clear(optionList);
      for (var p = 0; p < COPY.patterns.length; p += 1) {
        var option = COPY.patterns[p];
        var card = element("div", "option-card");
        card.appendChild(element("h4", "option-card__name", option.name));
        card.appendChild(element("p", "option-card__what", option.what));
        card.appendChild(element("p", "option-card__for", option.forWhat));
        optionList.appendChild(card);
      }
    }

    function renderCriteria() {
      clear(criteriaList);
      for (var c = 0; c < COPY.criteria.length; c += 1) {
        criteriaList.appendChild(criterionControl(COPY.criteria[c]));
      }
    }

    function criterionControl(criterion) {
      var wrap = element("div", "criterion");
      wrap.appendChild(element("h5", "criterion__name", criterion.name));
      wrap.appendChild(element("p", "criterion__note", criterion.note));

      /* How each option rates, beside the weight rather than in a separate
         table: the judgement is a comparison, and it should not need
         scrolling. */
      var rows = element("dl", "criterion__ratings");
      for (var p = 0; p < COPY.patterns.length; p += 1) {
        var option = COPY.patterns[p];
        rows.appendChild(element("dt", null, option.name));
        var value = element("dd", null,
          ratings[criterion.ratings[option.id]].label + " — " +
          criterion.why[option.id]);
        value.setAttribute("data-rating", criterion.ratings[option.id]);
        rows.appendChild(value);
      }
      wrap.appendChild(rows);

      var group = document.createElement("fieldset");
      var legend = document.createElement("legend");
      legend.textContent = COPY.weightLabel(criterion.name);
      group.appendChild(legend);

      for (var w = 0; w < WEIGHTS.length; w += 1) {
        var weight = WEIGHTS[w];
        var label = element("label", "control--choice");
        var input = document.createElement("input");
        input.type = "radio";
        input.name = shell.namespace + "-" + criterion.id;
        input.value = weight.id;
        if (weights[criterion.id] === weight.id ||
            (!weights[criterion.id] && weight.id === "ignore")) {
          input.checked = true;
        }
        input.addEventListener("change", (function (criterionId, chosen) {
          return function () {
            weights[criterionId] = chosen.id;
            recompute();
            shell.announce(COPY.announce.weighted(criterion.name,
              chosen.label));
          };
        }(criterion.id, weight)));
        label.appendChild(input);
        label.appendChild(document.createTextNode(" " + weight.label));
        group.appendChild(label);
      }
      wrap.appendChild(group);
      return wrap;
    }

    /* --------------------------------------------------------------------
       Everything derived from the weights
       ------------------------------------------------------------------ */

    function recompute() {
      var ranked = ordered();

      clear(ranking);
      if (anyWeight()) {
        for (var r = 0; r < ranked.length; r += 1) {
          var row = element("li", "ranking__row");
          row.appendChild(element("span", "ranking__name",
            ranked[r].option.name));
          row.appendChild(element("span", "ranking__total",
            String(ranked[r].total)));
          ranking.appendChild(row);
        }
        rankingEmpty.textContent = "";
        rankingEmpty.hidden = true;
      } else {
        rankingEmpty.textContent = COPY.noWeights;
        rankingEmpty.hidden = false;
      }

      /* A tie is reported as one. It is the case the model is worst at, and
         quietly picking a winner would teach the model rather than the
         subject. */
      var level = anyWeight() && ranked[0].total === ranked[1].total;
      if (level) {
        clear(tie);
        tie.setAttribute("data-tone", "caution");
        tie.appendChild(element("p", "feedback__verdict", COPY.tieCue));
        tie.appendChild(element("p", null, COPY.tieBody));
        tie.hidden = false;
      } else {
        tie.hidden = true;
      }

      renderWorking();

      if (anyWeight()) {
        if (level) {
          shell.announce(COPY.announce.tied);
        } else {
          shell.announce(COPY.announce.ranked(ranked[0].option.name,
            ranked[0].total));
        }
      }
    }

    function renderWorking() {
      clear(working);
      var head = document.createElement("tr");
      head.appendChild(cell("th", COPY.criteriaTitle));
      for (var p = 0; p < COPY.patterns.length; p += 1) {
        head.appendChild(cell("th", COPY.patterns[p].name));
      }
      var thead = document.createElement("thead");
      thead.appendChild(head);
      working.appendChild(thead);

      var tbody = document.createElement("tbody");
      for (var c = 0; c < COPY.criteria.length; c += 1) {
        var criterion = COPY.criteria[c];
        var row = document.createElement("tr");
        row.appendChild(cell("th", criterion.name + " (" +
          (weights[criterion.id] ? weightsById[weights[criterion.id]].label
            : WEIGHTS[0].label) + ")"));
        for (var o = 0; o < COPY.patterns.length; o += 1) {
          var option = COPY.patterns[o];
          var rating = ratings[criterion.ratings[option.id]];
          row.appendChild(cell("td", rating.value + " × " +
            factor(criterion.id) + " = " +
            (rating.value * factor(criterion.id))));
        }
        tbody.appendChild(row);
      }

      var totals = document.createElement("tr");
      totals.className = "data-table__total";
      totals.appendChild(cell("th", COPY.rankingTitle));
      for (var t = 0; t < COPY.patterns.length; t += 1) {
        totals.appendChild(cell("td", String(total(COPY.patterns[t].id))));
      }
      tbody.appendChild(totals);
      working.appendChild(tbody);
    }

    function cell(tag, text) {
      var node = document.createElement(tag);
      node.textContent = text;
      if (tag === "th") { node.setAttribute("scope", "col"); }
      return node;
    }

    /* --------------------------------------------------------------------
       The five stances
       ------------------------------------------------------------------ */

    function renderStances() {
      clear(stanceList);
      for (var s = 0; s < COPY.requirements.length; s += 1) {
        stanceList.appendChild(stanceRow(COPY.requirements[s]));
      }
    }

    function stanceRow(stance) {
      var wrap = element("div", "stance");
      wrap.appendChild(element("blockquote", "stance__says", stance.statement));
      wrap.appendChild(element("p", "stance__who", stance.source));

      var group = document.createElement("fieldset");
      var legend = document.createElement("legend");
      legend.textContent = COPY.stanceChoose(stance.source);
      group.appendChild(legend);

      var feedback = element("div", "feedback");
      feedback.hidden = true;

      for (var c = 0; c < stance.choices.length; c += 1) {
        var optionId = stance.choices[c];
        var label = element("label", "control--choice");
        var input = document.createElement("input");
        input.type = "radio";
        input.name = shell.namespace + "-" + stance.id;
        input.value = optionId;
        input.addEventListener("change", (function (chosen) {
          return function () { answerStance(stance, chosen, feedback); };
        }(optionId)));
        label.appendChild(input);
        label.appendChild(document.createTextNode(" " +
          options[optionId].name));
        group.appendChild(label);
      }

      wrap.appendChild(group);
      wrap.appendChild(feedback);
      return wrap;
    }

    function answerStance(stance, optionId, feedback) {
      answered[stance.id] = optionId;

      var good = false;
      for (var f = 0; f < stance.fits.length; f += 1) {
        if (stance.fits[f] === optionId) { good = true; }
      }
      var block = good ? stance.onFit
        : (stance.onMiss[optionId] || stance.onFit);

      clear(feedback);
      feedback.setAttribute("data-tone", good ? "good" : "caution");
      feedback.appendChild(element("p", "feedback__verdict", block.cue));
      for (var b = 0; b < block.body.length; b += 1) {
        feedback.appendChild(element("p", null, block.body[b]));
      }
      feedback.hidden = false;

      shell.announce(COPY.announce.stance(block.cue), { immediate: true });
      maybeOpenDecision();
    }

    function maybeOpenDecision() {
      for (var s = 0; s < COPY.requirements.length; s += 1) {
        if (!answered[COPY.requirements[s].id]) { return; }
      }
      if (!decisionBlock.hidden) { return; }
      decisionBlock.hidden = false;
      shell.announce(COPY.stancesDone, { immediate: true });
    }

    /* --------------------------------------------------------------------
       The decision, and only then the flip
       ------------------------------------------------------------------ */

    function renderDecisionOptions() {
      clear(decisionOptions);
      for (var p = 0; p < COPY.patterns.length; p += 1) {
        var option = COPY.patterns[p];
        var label = element("label", "control--choice");
        var input = document.createElement("input");
        input.type = "radio";
        input.name = shell.namespace + "-decision";
        input.value = option.id;
        label.appendChild(input);
        label.appendChild(document.createTextNode(" " + option.name));
        decisionOptions.appendChild(label);
      }
    }

    confirm.addEventListener("click", function () {
      var picked = null;
      var inputs = shell.$$('input[type="radio"]', decisionOptions);
      for (var d = 0; d < inputs.length; d += 1) {
        if (inputs[d].checked) { picked = inputs[d].value; }
      }
      if (!picked || !rationale.value.replace(/\s+/g, "")) {
        decisionError.hidden = false;
        return;
      }
      decisionError.hidden = true;
      decided = picked;
      renderFlip();
      finish();
      shell.announce(COPY.decision.recorded(options[picked].name),
        { immediate: true });
    });

    /**
     * What would have to change for the runner-up to lead.
     *
     * Computed by trying every single weight increase and reporting the ones
     * that would put a different option in front. It is deliberately shown
     * only after the learner has committed: being told what would change
     * your mind before you have made it up is a different exercise.
     */
    function renderFlip() {
      var ranked = ordered();
      var leader = ranked[0];
      var runner = ranked[1];
      var steps = [];

      for (var c = 0; c < COPY.criteria.length; c += 1) {
        var criterion = COPY.criteria[c];
        var was = weights[criterion.id] || "ignore";
        for (var w = 0; w < WEIGHTS.length; w += 1) {
          if (WEIGHTS[w].factor <= weightsById[was].factor) { continue; }
          weights[criterion.id] = WEIGHTS[w].id;
          if (total(runner.option.id) > total(leader.option.id)) {
            steps.push(COPY.flipStep(criterion.name, weightsById[was].label,
              WEIGHTS[w].label));
          }
          weights[criterion.id] = was;
        }
      }

      shell.$('[data-hook="flip-lead"]').textContent = steps.length
        ? COPY.flipLead(leader.option.name, runner.option.name)
        : COPY.flipNone;
      var list = shell.$('[data-hook="flip-steps"]');
      clear(list);
      for (var s = 0; s < steps.length; s += 1) {
        list.appendChild(element("li", null, steps[s]));
      }
      flipPanel.hidden = false;
    }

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
      if (gateAnswer) {
        shell.$('[data-hook="recall-choice"]').textContent =
          COPY.gate.readback(gateAnswer.label);
        shell.$('[data-hook="recall-note"]').textContent = COPY.gate.note;
        shell.$('[data-hook="recall"]').hidden = false;
      }
      debrief.hidden = false;
      markArtefactPhase(true);
    }

    function markArtefactPhase(ready) {
      artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
      artefactLead.textContent = ready
        ? COPY.artefactLead : COPY.artefactLeadPending;
    }

    /* --------------------------------------------------------------------
       The artefact
       ------------------------------------------------------------------ */

    ArtefactExport.register(shell.root, function () {
      if (!decided || !anyWeight()) {
        return { ready: false, reason: COPY.artefactNotReady };
      }
      var lines = ["# " + COPY.artefactHeading, ""];
      if (gateAnswer) {
        lines.push(COPY.artefactPrediction(gateAnswer.label));
        lines.push("");
      }

      lines.push("## " + COPY.artefactOptionsTitle);
      lines.push("");
      for (var p = 0; p < COPY.patterns.length; p += 1) {
        lines.push("- **" + COPY.patterns[p].name + ".** " +
          COPY.patterns[p].what + " " + COPY.patterns[p].forWhat);
      }
      lines.push("");

      lines.push("## " + COPY.artefactPrioritiesTitle);
      lines.push("");
      for (var c = 0; c < COPY.criteria.length; c += 1) {
        var criterion = COPY.criteria[c];
        lines.push("- **" + criterion.name + ":** " +
          (weights[criterion.id] ? weightsById[weights[criterion.id]].label
            : WEIGHTS[0].label));
      }
      lines.push("");
      lines.push(COPY.modelWarning);
      lines.push("");

      lines.push("## " + COPY.artefactDecisionTitle);
      lines.push("");
      lines.push("**" + options[decided].name + "**");
      lines.push("");
      lines.push(rationale.value);
      lines.push("");
      if (trigger.value.replace(/\s+/g, "")) {
        lines.push("**Revisit when.** " + trigger.value);
        lines.push("");
      }

      lines.push("## " + COPY.artefactFlipTitle);
      lines.push("");
      var steps = shell.$$("li", shell.$('[data-hook="flip-steps"]'));
      if (steps.length) {
        lines.push(shell.$('[data-hook="flip-lead"]').textContent);
        lines.push("");
        for (var s = 0; s < steps.length; s += 1) {
          lines.push("- " + steps[s].textContent);
        }
      } else {
        lines.push(COPY.flipNone);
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
        filename: "decision-record-field-jobs",
        markdown: lines.join("\n") + "\n"
      };
    });

    /* --------------------------------------------------------------------
       Reset
       ------------------------------------------------------------------ */

    shell.onReset(function () {
      weights = {};
      answered = {};
      decided = null;
      gateAnswer = null;

      gateForm.reset();
      gateError.hidden = true;
      gateFeedback.hidden = true;
      clear(gateFeedback);

      workspace.hidden = true;
      decisionBlock.hidden = true;
      flipPanel.hidden = true;
      decisionError.hidden = true;
      rationale.value = "";
      trigger.value = "";

      debrief.hidden = true;
      shell.$('[data-hook="recall"]').hidden = true;
      clear(shell.$('[data-hook="debrief-sections"]'));
      clear(shell.$('[data-hook="limits"]'));

      clear(optionList);
      clear(criteriaList);
      clear(ranking);
      clear(working);
      clear(stanceList);
      clear(decisionOptions);
      clear(tie);
      tie.hidden = true;
      markArtefactPhase(false);
    });

    renderFurniture();
    renderGate();
    markArtefactPhase(false);
  });
})();
