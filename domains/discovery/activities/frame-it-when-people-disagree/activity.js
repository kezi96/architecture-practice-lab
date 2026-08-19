/* =========================================================================
   Frame it when people disagree — behaviour
   -------------------------------------------------------------------------
   Every learner-facing string is in copy.js. This file decides only what
   happens when.

   THE SHAPE
     gate       whose description would you design from, before asking
     board      twelve questions, in any order, most available from the start
     frame      rewritten from the set of known facts on every render
     positions  each collects the evidence that bears on it, in either
                direction, as it arrives
     challenge  three framings, unlocked by the frame rather than by a step
                counter, and none of them marked
     debrief    written in only once a framing has been chosen
     artefact   the frame, the positions and the framing, as Markdown

   THE FRAME IS DERIVED, NOT ADVANCED. It is rebuilt from the set of known
   facts every time anything changes, rather than stepped through by a
   counter. Two learners who ask different questions in a different order end
   up with different frames, and the same set of answers always produces the
   same frame.

   NOTHING IS MARKED. A position is never right or wrong; the evidence under
   it says whether it supports, complicates or opposes. A framing is never
   right or wrong; choosing one reports what it would do in the room and
   which positions it leaves unserved.

   Ids are never used to find anything: the shell renames every id at attach
   time so this can appear twice on one page.
   ========================================================================= */

(function () {
  "use strict";

  /* How much of the frame has to be established before the framing task is
     offered. Five of the eight conditional rows: enough that the learner has
     met at least one thing complicating each position, and not so much that
     the activity is a completion exercise. */
  var UNLOCK_ROWS = 5;

  ActivityShell.attachAll('[data-activity="frame-it-when-people-disagree"]',
    function (shell) {

    var gateForm = shell.$('[data-hook="gate-form"]');
    var gateOptions = shell.$('[data-hook="gate-options"]');
    var gateError = shell.$('[data-hook="gate-error"]');
    var gateFeedback = shell.$('[data-hook="gate-feedback"]');
    var workspace = shell.$('[data-hook="workspace"]');
    var workspaceHeading = shell.$('[data-hook="workspace-heading"]');
    var questionList = shell.$('[data-hook="questions"]');
    var askedCount = shell.$('[data-hook="asked-count"]');
    var frame = shell.$('[data-hook="frame"]');
    var frameEmpty = shell.$('[data-hook="frame-empty"]');
    var positions = shell.$('[data-hook="positions"]');
    var challenge = shell.$('[data-hook="challenge"]');
    var challengeTitle = shell.$('[data-hook="challenge-title"]');
    var challengeOptions = shell.$('[data-hook="challenge-options"]');
    var challengeFeedback = shell.$('[data-hook="challenge-feedback"]');
    var unservedPanel = shell.$('[data-hook="unserved-panel"]');
    var unserved = shell.$('[data-hook="unserved"]');
    var debrief = shell.$('[data-hook="debrief"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    var known = {};        /* fact id -> true                              */
    var asked = {};        /* question id -> true                          */
    var gateAnswer = null;
    var framing = null;    /* the chosen framing, or null                  */

    /* --------------------------------------------------------------------
       Helpers
       ------------------------------------------------------------------ */

    function clear(node) {
      while (node && node.firstChild) { node.removeChild(node.firstChild); }
    }

    function element(tag, className, text) {
      var node = document.createElement(tag);
      if (className) { node.className = className; }
      if (text !== undefined && text !== null) { node.textContent = text; }
      return node;
    }

    function available(question) {
      var needs = question.requires || [];
      for (var i = 0; i < needs.length; i += 1) {
        if (!known[needs[i]]) { return false; }
      }
      return true;
    }

    /** Which question would make an unavailable one available. */
    function blockedBy(question) {
      var needs = question.requires || [];
      for (var i = 0; i < needs.length; i += 1) {
        if (known[needs[i]]) { continue; }
        for (var j = 0; j < COPY.questions.length; j += 1) {
          if (COPY.questions[j].reveals === needs[i]) {
            return COPY.questions[j].ask.toLowerCase();
          }
        }
      }
      return "";
    }

    function establishedRows() {
      var count = 0;
      for (var i = 0; i < COPY.frameRows.length; i += 1) {
        var row = COPY.frameRows[i];
        if (row.when && known[row.when]) { count += 1; }
      }
      return count;
    }

    /* --------------------------------------------------------------------
       Furniture
       ------------------------------------------------------------------ */

    function renderFurniture() {
      shell.$('[data-hook="lead"]').textContent = COPY.lead;
      shell.$('[data-hook="scenario-badge"]').textContent = COPY.scenarioBadge;
      shell.$('[data-hook="brief-title"]').textContent = COPY.brief.title;
      shell.$('[data-hook="brief-quote"]').textContent = COPY.brief.quote;
      shell.$('[data-hook="brief-attribution"]').textContent =
        COPY.brief.attribution;
      var body = shell.$('[data-hook="brief-body"]');
      clear(body);
      for (var b = 0; b < COPY.brief.body.length; b += 1) {
        body.appendChild(element("p", null, COPY.brief.body[b]));
      }
      shell.$('[data-hook="workspace-lead"]').textContent = COPY.workspaceLead;
      shell.$('[data-hook="questions-title"]').textContent = COPY.questionsTitle;
      shell.$('[data-hook="questions-note"]').textContent = COPY.questionsNote;
      shell.$('[data-hook="frame-title"]').textContent = COPY.frameTitle;
      shell.$('[data-hook="positions-title"]').textContent =
        COPY.positionsTitle;
      shell.$('[data-hook="positions-note"]').textContent = COPY.positionsNote;
      challengeTitle.textContent = COPY.challenge.title;
      shell.$('[data-hook="challenge-lead"]').textContent =
        COPY.challenge.lead;
      shell.$('[data-hook="challenge-legend"]').textContent =
        COPY.challenge.legend;
      shell.$('[data-hook="unserved-title"]').textContent =
        COPY.challenge.unservedLabel;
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
      gateFeedback.appendChild(element("p", "feedback__verdict",
        COPY.gate.readback(gateAnswer.label)));
      gateFeedback.appendChild(element("p", null, COPY.gate.note));
      gateFeedback.hidden = false;

      workspace.hidden = false;
      render();
      shell.announce(COPY.announce.opened, { immediate: true });
      if (workspaceHeading && workspaceHeading.focus) {
        workspaceHeading.focus();
      }
    });

    /* --------------------------------------------------------------------
       The board
       ------------------------------------------------------------------ */

    function renderQuestions() {
      clear(questionList);
      var count = 0;

      for (var i = 0; i < COPY.questions.length; i += 1) {
        var question = COPY.questions[i];
        var row = element("div", "question");

        if (asked[question.id]) {
          count += 1;
          row.setAttribute("data-asked", "");
          row.appendChild(element("p", "question__ask", question.ask));
          var answer = element("p", "question__answer", question.answer);
          /* Focusable, so asking a question can move focus to the answer it
             produced rather than leaving the reader at the top of a list
             that has just changed shape. */
          answer.setAttribute("tabindex", "-1");
          answer.setAttribute("data-ask-answered", question.id);
          row.appendChild(answer);
        } else if (available(question)) {
          row.appendChild(askControl(question));
        } else {
          /* Plain text with a written reason, never a disabled button:
             nothing should look pressable that is not. */
          row.appendChild(element("p", "question__ask", question.ask));
          row.appendChild(element("p", "question__locked",
            COPY.questionsLocked(blockedBy(question))));
        }
        questionList.appendChild(row);
      }
      askedCount.textContent = COPY.askedCount(count, COPY.questions.length);
    }

    function askControl(question) {
      var control = element("button", "button button--secondary", question.ask);
      control.type = "button";
      control.setAttribute("data-ask", question.id);
      control.addEventListener("click", function () { ask(question); });
      return control;
    }

    function ask(question) {
      asked[question.id] = true;
      var before = establishedRows();
      known[question.reveals] = true;
      var after = establishedRows();
      render();

      /* Focus lands on the answer that just appeared, so it is read where it
         is rather than hunted for. */
      var answered = shell.$('[data-ask-answered="' + question.id + '"]');
      if (answered && answered.focus) { answered.focus(); }

      if (after > before) {
        shell.announce(COPY.announce.answered(movedRow(question.reveals)),
          { immediate: true });
      } else {
        shell.announce(COPY.announce.nothingChanged, { immediate: true });
      }
    }

    function movedRow(fact) {
      for (var i = 0; i < COPY.frameRows.length; i += 1) {
        if (COPY.frameRows[i].when === fact) {
          return COPY.frameRows[i].label + " is now in the frame.";
        }
      }
      return COPY.announce.nothingChanged;
    }

    /* --------------------------------------------------------------------
       The frame — derived from the known facts, every time
       ------------------------------------------------------------------ */

    function renderFrame() {
      clear(frame);
      for (var i = 0; i < COPY.frameRows.length; i += 1) {
        var row = COPY.frameRows[i];
        var text = row.always || (row.when && known[row.when] ? row.text : null);
        if (!text) { continue; }
        frame.appendChild(element("dt", null, row.label));
        frame.appendChild(element("dd", null, text));
      }
      /* The note is keyed on what has been ESTABLISHED, not on whether the
         list has rows in it: the first row is always there, because what was
         asked for is on the page whether or not anybody has checked it. A
         frame with only that row in it is an empty frame. */
      var established = establishedRows() > 0;
      frameEmpty.textContent = established ? "" : COPY.frameEmpty;
      frameEmpty.hidden = established;
    }

    /* --------------------------------------------------------------------
       The positions
       ------------------------------------------------------------------ */

    function renderPositions() {
      clear(positions);
      for (var i = 0; i < COPY.positions.length; i += 1) {
        var position = COPY.positions[i];
        var card = element("div", "position");
        card.appendChild(element("h4", "position__who", position.who));
        card.appendChild(element("p", "position__says", position.says));

        var found = element("ul", "position__evidence");
        var any = false;
        for (var j = 0; j < position.evidence.length; j += 1) {
          var item = position.evidence[j];
          if (!known[item.also]) { continue; }
          any = true;
          var row = element("li", "position__item");
          row.setAttribute("data-bears", item.bears);
          row.appendChild(element("span", "position__bears", item.bears));
          row.appendChild(element("span", null, " " + item.text));
          found.appendChild(row);
        }
        if (any) { card.appendChild(found); }
        positions.appendChild(card);
      }
    }

    /* --------------------------------------------------------------------
       The framing
       ------------------------------------------------------------------ */

    function renderChallenge() {
      var open = establishedRows() >= UNLOCK_ROWS;
      challenge.hidden = !open;
      if (!open) { return; }

      if (!challengeOptions.firstChild) {
        for (var i = 0; i < COPY.challenge.options.length; i += 1) {
          var option = COPY.challenge.options[i];
          var label = element("label", "control--choice");
          var input = document.createElement("input");
          input.type = "radio";
          input.name = shell.namespace + "-framing";
          input.value = option.id;
          input.addEventListener("change", (function (chosen) {
            return function () { choose(chosen); };
          }(option)));
          label.appendChild(input);
          label.appendChild(document.createTextNode(" " + option.label));
          challengeOptions.appendChild(label);
        }
        shell.announce(COPY.announce.unlocked, { immediate: true });
      }
    }

    function choose(option) {
      framing = option;
      clear(challengeFeedback);
      challengeFeedback.setAttribute("data-tone", "caution");
      challengeFeedback.appendChild(element("p", "feedback__verdict",
        option.consequence.cue));
      for (var i = 0; i < option.consequence.body.length; i += 1) {
        challengeFeedback.appendChild(
          element("p", null, option.consequence.body[i]));
      }
      challengeFeedback.hidden = false;

      clear(unserved);
      if (option.unserved.length) {
        for (var j = 0; j < option.unserved.length; j += 1) {
          unserved.appendChild(element("li", null,
            whoIs(option.unserved[j])));
        }
      } else {
        unserved.appendChild(element("li", null,
          COPY.challenge.unservedNone));
      }
      unservedPanel.hidden = false;

      finish();
      shell.announce(COPY.announce.chosen(option.consequence.cue),
        { immediate: true });
    }

    function whoIs(positionId) {
      for (var i = 0; i < COPY.positions.length; i += 1) {
        if (COPY.positions[i].id === positionId) {
          return COPY.positions[i].who + " — " + COPY.positions[i].says;
        }
      }
      return positionId;
    }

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

      if (gateAnswer) {
        shell.$('[data-hook="recall-choice"]').textContent =
          COPY.gate.readback(gateAnswer.label);
        shell.$('[data-hook="recall-note"]').textContent = COPY.gate.note;
        shell.$('[data-hook="recall"]').hidden = false;
      }

      debrief.hidden = false;
      markArtefactPhase(true);
      shell.announce(COPY.announce.finished, { immediate: true });
    }

    function markArtefactPhase(ready) {
      artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
      artefactLead.textContent = ready
        ? COPY.artefactLead : COPY.artefactLeadPending;
    }

    /* --------------------------------------------------------------------
       Render everything that is derived
       ------------------------------------------------------------------ */

    function render() {
      renderQuestions();
      renderFrame();
      renderPositions();
      renderChallenge();
    }

    /* --------------------------------------------------------------------
       The artefact
       ------------------------------------------------------------------ */

    ArtefactExport.register(shell.root, function () {
      if (!framing) {
        return { ready: false, reason: COPY.artefactNotReady };
      }
      var lines = ["# " + COPY.artefactHeading, ""];
      if (gateAnswer) {
        lines.push(COPY.artefactPrediction(gateAnswer.label));
        lines.push("");
      }

      lines.push("## " + COPY.artefactFrameTitle);
      lines.push("");
      for (var i = 0; i < COPY.frameRows.length; i += 1) {
        var row = COPY.frameRows[i];
        var text = row.always || (row.when && known[row.when] ? row.text : null);
        if (!text) { continue; }
        lines.push("- **" + row.label + ".** " + text);
      }
      lines.push("");

      lines.push("## " + COPY.artefactPositionsTitle);
      lines.push("");
      for (var p = 0; p < COPY.positions.length; p += 1) {
        var position = COPY.positions[p];
        lines.push("### " + position.who);
        lines.push("");
        lines.push(position.says);
        lines.push("");
        for (var e = 0; e < position.evidence.length; e += 1) {
          var item = position.evidence[e];
          if (!known[item.also]) { continue; }
          lines.push("- _" + item.bears + "_ — " + item.text);
        }
        lines.push("");
      }

      lines.push("## " + COPY.artefactFramingTitle);
      lines.push("");
      lines.push(framing.label);
      lines.push("");
      lines.push("### " + COPY.artefactUnservedTitle);
      lines.push("");
      if (framing.unserved.length) {
        for (var u = 0; u < framing.unserved.length; u += 1) {
          lines.push("- " + whoIs(framing.unserved[u]));
        }
      } else {
        lines.push(COPY.challenge.unservedNone);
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
        filename: "ashcombe-problem-frame",
        markdown: lines.join("\n") + "\n"
      };
    });

    /* --------------------------------------------------------------------
       Reset — everything, including the gate and the framing
       ------------------------------------------------------------------ */

    shell.onReset(function () {
      known = {};
      asked = {};
      gateAnswer = null;
      framing = null;

      gateForm.reset();
      gateError.hidden = true;
      gateFeedback.hidden = true;
      clear(gateFeedback);

      workspace.hidden = true;
      challenge.hidden = true;
      clear(challengeOptions);
      challengeFeedback.hidden = true;
      clear(challengeFeedback);
      unservedPanel.hidden = true;
      clear(unserved);

      debrief.hidden = true;
      shell.$('[data-hook="recall"]').hidden = true;
      clear(shell.$('[data-hook="debrief-sections"]'));
      clear(shell.$('[data-hook="limits"]'));

      clear(questionList);
      clear(frame);
      clear(positions);
      askedCount.textContent = "";
      markArtefactPhase(false);
    });

    renderFurniture();
    renderGate();
    markArtefactPhase(false);
  });
})();
