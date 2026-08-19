/* =========================================================================
   What fails with it? — behaviour
   -------------------------------------------------------------------------
   Every learner-facing string is in copy.js. This file decides only what
   happens when.

   THE SHAPE
     gate      how far one system's unavailability travels
     three     one failure each: tick which outcomes still happen, check, and
               read what the trace actually does
     debrief   what the three have in common, written in only at the end
     artefact  a blast-radius note

   NOTHING IS SCORED. The four outcomes are reported whatever the learner
   ticked, exactly as Follow one order reports its consequence: this is
   something to understand rather than an answer to be marked. The ticks are
   kept and written into the artefact as what the learner expected, so the
   commitment is on the record without ever being judged.

   REACHABILITY IS DERIVED, NOT AUTHORED. Which systems are still reached is
   worked out by walking TRACE from its start with the failed system removed.
   The four outcomes' own states are authored, because each of them is a
   sentence about the business rather than about a hop — but the trace marks
   beside them are computed, so the picture cannot disagree with the graph.

   Ids are never used to find anything: the shell renames every id at attach
   time so this can appear twice on one page.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="what-fails-with-it"]',
    function (shell) {

    var gateForm = shell.$('[data-hook="gate-form"]');
    var gateOptions = shell.$('[data-hook="gate-options"]');
    var gateError = shell.$('[data-hook="gate-error"]');
    var gateFeedback = shell.$('[data-hook="gate-feedback"]');
    var workspace = shell.$('[data-hook="workspace"]');
    var workspaceHeading = shell.$('[data-hook="workspace-heading"]');
    var signal = shell.$('[data-hook="signal"]');
    var failureTitle = shell.$('[data-hook="failure-title"]');
    var failureBody = shell.$('[data-hook="failure-body"]');
    var outcomes = shell.$('[data-hook="outcomes"]');
    var check = shell.$('[data-hook="check"]');
    var trace = shell.$('[data-hook="trace"]');
    var result = shell.$('[data-hook="result"]');
    var record = shell.$('[data-hook="record"]');
    var recordEmpty = shell.$('[data-hook="record-empty"]');
    var advance = shell.$('[data-hook="advance"]');
    var progress = shell.$('[data-hook="progress"]');
    var debrief = shell.$('[data-hook="debrief"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    var systems = {};
    for (var s = 0; s < APL_ESTATE.systems.length; s += 1) {
      systems[APL_ESTATE.systems[s].id] = APL_ESTATE.systems[s];
    }

    var at = 0;
    var checked = {};      /* failure id -> true, once the trace was run  */
    var ticks = {};        /* failure id -> { outcome id: true }          */
    var gateAnswer = null;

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

    function current() { return COPY.failures[at]; }

    /* --------------------------------------------------------------------
       Which systems are still reached
       -----------------------------------------------------------------
       Walk the trace from its start, refusing to enter the unavailable
       system. Everything not visited is unreached — including systems that
       do not depend on the failure at all and are simply further down a path
       that no longer runs, which is the point of the second failure.
       ------------------------------------------------------------------ */

    function reachable(without) {
      var hops = {};
      for (var i = 0; i < TRACE.hops.length; i += 1) {
        hops[TRACE.hops[i].system] = TRACE.hops[i];
      }
      var seen = {};
      var frontier = TRACE.start === without ? [] : [TRACE.start];
      while (frontier.length) {
        var system = frontier.pop();
        if (seen[system] || system === without) { continue; }
        seen[system] = true;
        var hop = hops[system];
        if (!hop) { continue; }
        for (var n = 0; n < hop.next.length; n += 1) {
          if (!seen[hop.next[n]]) { frontier.push(hop.next[n]); }
        }
      }
      return seen;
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
      shell.$('[data-hook="outcomes-legend"]').textContent =
        COPY.outcomesLegend;
      shell.$('[data-hook="check"]').textContent = COPY.checkLabel;
      shell.$('[data-hook="trace-title"]').textContent = COPY.traceTitle;
      shell.$('[data-hook="trace-lead"]').textContent = COPY.traceLead;
      shell.$('[data-hook="record-title"]').textContent = COPY.recordTitle;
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
      renderFailure();
      shell.announce(COPY.announce.opened, { immediate: true });
      if (workspaceHeading && workspaceHeading.focus) {
        workspaceHeading.focus();
      }
    });

    /* --------------------------------------------------------------------
       One failure
       ------------------------------------------------------------------ */

    function renderFailure() {
      var failure = current();

      failureTitle.textContent = failure.title;
      progress.textContent = COPY.progress(at + 1, COPY.failures.length);
      signal.hidden = true;
      signal.textContent = "";

      clear(failureBody);
      for (var b = 0; b < failure.body.length; b += 1) {
        failureBody.appendChild(element("p", null, failure.body[b]));
      }

      clear(outcomes);
      for (var i = 0; i < failure.outcomes.length; i += 1) {
        outcomes.appendChild(outcomeControl(failure, failure.outcomes[i]));
      }

      check.hidden = false;
      result.hidden = true;
      clear(result);
      advance.hidden = true;

      /* The trace is drawn with nothing failed until the learner checks: the
         failure is a thing they run, not a thing the page has already run
         for them. */
      renderTrace(null);
      renderRecord();
    }

    function outcomeControl(failure, outcome) {
      var wrap = element("div", "outcome");
      var label = element("label", "control--choice");
      var input = document.createElement("input");
      input.type = "checkbox";
      input.value = outcome.id;
      input.setAttribute("data-outcome", outcome.id);
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + outcome.label));
      wrap.appendChild(label);
      wrap.appendChild(element("p", "outcome__state", ""));
      wrap.appendChild(element("p", "outcome__why", ""));
      return wrap;
    }

    /* The trace, marked. `failed` is the unavailable system, or null. */
    function renderTrace(failed) {
      var seen = failed ? reachable(failed) : null;
      var hops = TRACE.hops;
      clear(trace);

      for (var i = 0; i < hops.length; i += 1) {
        var hop = hops[i];
        var row = element("li", "trace__row");
        var state = !seen ? "ready"
          : hop.system === failed ? "unavailable"
            : seen[hop.system] ? "reached" : "unreached";
        row.setAttribute("data-state", state);

        row.appendChild(element("span", "trace__system", named(hop.system)));

        var to = [];
        for (var n = 0; n < hop.next.length; n += 1) {
          to.push(named(hop.next[n]));
        }
        row.appendChild(element("span", "trace__hands",
          to.length ? COPY.traceHandsTo + " " + to.join(", ")
            : COPY.traceHandsToNone));

        /* The state is always written out. The border colour beside it is
           reinforcement and carries nothing on its own. */
        if (seen) {
          row.appendChild(element("span", "trace__state",
            state === "unavailable" ? COPY.stateLabels.stops
              : state === "reached" ? COPY.stateLabels.happens
                : COPY.stateLabels.stops));
        }
        trace.appendChild(row);
      }
    }

    check.addEventListener("click", function () {
      var failure = current();
      var chosen = {};
      var boxes = shell.$$("[data-outcome]", outcomes);
      for (var i = 0; i < boxes.length; i += 1) {
        if (boxes[i].checked) {
          chosen[boxes[i].getAttribute("data-outcome")] = true;
        }
        boxes[i].disabled = true;
      }
      ticks[failure.id] = chosen;
      checked[failure.id] = true;

      /* Each outcome's own state, written beside it, whatever was ticked. */
      var blocks = shell.$$(".outcome", outcomes);
      for (var j = 0; j < failure.outcomes.length; j += 1) {
        var outcome = failure.outcomes[j];
        var block = blocks[j];
        block.setAttribute("data-state", outcome.state);
        block.querySelector(".outcome__state").textContent =
          COPY.stateLabels[outcome.state];
        block.querySelector(".outcome__why").textContent = outcome.why;
      }

      renderTrace(failure.system);

      signal.textContent = failure.signal;
      signal.hidden = false;

      clear(result);
      result.setAttribute("data-tone", "caution");
      result.appendChild(element("p", "feedback__verdict", COPY.resultCue));
      for (var k = 0; k < failure.teaching.length; k += 1) {
        result.appendChild(element("p", null, failure.teaching[k]));
      }
      result.hidden = false;

      check.hidden = true;
      advance.textContent = at + 1 < COPY.failures.length
        ? COPY.continueLabel : COPY.finishLabel;
      advance.hidden = false;

      renderRecord();
      shell.announce(COPY.announce.checked(failure.title), { immediate: true });
    });

    function renderRecord() {
      clear(record);
      var any = false;
      for (var i = 0; i < COPY.failures.length; i += 1) {
        var failure = COPY.failures[i];
        if (!checked[failure.id]) { continue; }
        any = true;
        var stopped = [];
        for (var j = 0; j < failure.outcomes.length; j += 1) {
          if (failure.outcomes[j].state === "stops") {
            stopped.push(failure.outcomes[j].label);
          }
        }
        record.appendChild(element("dt", null, failure.title));
        record.appendChild(element("dd", null,
          stopped.length ? stopped.join("; ")
            : failure.outcomes[failure.outcomes.length - 1].label));
      }
      recordEmpty.textContent = any ? "" : COPY.recordEmpty;
      recordEmpty.hidden = any;
    }

    advance.addEventListener("click", function () {
      if (at + 1 < COPY.failures.length) {
        at += 1;
        renderFailure();
        if (failureTitle.focus) { failureTitle.focus(); }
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
      for (var i = 0; i < COPY.failures.length; i += 1) {
        if (!checked[COPY.failures[i].id]) { return false; }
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

      lines.push("## " + COPY.artefactTraceTitle);
      lines.push("");
      for (var t = 0; t < TRACE.hops.length; t += 1) {
        var hop = TRACE.hops[t];
        var to = [];
        for (var n = 0; n < hop.next.length; n += 1) {
          to.push(named(hop.next[n]));
        }
        lines.push("- " + named(hop.system) + " " +
          (to.length ? COPY.traceHandsTo + " " + to.join(", ")
            : COPY.traceHandsToNone));
      }
      lines.push("");

      for (var i = 0; i < COPY.failures.length; i += 1) {
        var failure = COPY.failures[i];
        lines.push("## " + failure.title);
        lines.push("");
        var expected = ticks[failure.id] || {};
        for (var j = 0; j < failure.outcomes.length; j += 1) {
          var outcome = failure.outcomes[j];
          lines.push("- **" + COPY.stateLabels[outcome.state] + ".** " +
            outcome.label + " — " + outcome.why +
            (expected[outcome.id] ? " " + COPY.artefactExpected : ""));
        }
        lines.push("");
      }

      lines.push("## " + COPY.artefactNextTitle);
      lines.push("");
      for (var m = 0; m < COPY.artefactNext.length; m += 1) {
        lines.push("- " + COPY.artefactNext[m]);
      }
      lines.push("");
      lines.push("---");
      lines.push("");
      lines.push(COPY.artefactNote);

      return {
        ready: true,
        filename: "blast-radius-note",
        markdown: lines.join("\n") + "\n"
      };
    });

    /* --------------------------------------------------------------------
       Reset
       ------------------------------------------------------------------ */

    shell.onReset(function () {
      at = 0;
      checked = {};
      ticks = {};
      gateAnswer = null;

      gateForm.reset();
      gateError.hidden = true;
      gateFeedback.hidden = true;
      clear(gateFeedback);

      workspace.hidden = true;
      debrief.hidden = true;
      clear(shell.$('[data-hook="debrief-sections"]'));
      clear(shell.$('[data-hook="limits"]'));

      clear(outcomes);
      clear(trace);
      clear(record);
      clear(result);
      clear(failureBody);
      result.hidden = true;
      signal.hidden = true;
      check.hidden = false;
      advance.hidden = true;
      failureTitle.textContent = "";
      progress.textContent = "";
      markArtefactPhase(false);
    });

    renderFurniture();
    renderGate();
    markArtefactPhase(false);
    renderRecord();
  });
})();
