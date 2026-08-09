/* =========================================================================
   Follow one order — behaviour
   -------------------------------------------------------------------------
   An eight-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js); this file decides only what happens when.

   THE SHAPE, and why each state is the kind it is:

     1 orient       read only        no interaction yet
     2 system       one action       adds the first system
     3 interface    WORKED           the first interface is shown, not asked
     4 dependency   guided choice    three systems, with a hint
     5 name it      read only        the principle, after it was felt
     6 repeat       choice, no hint  the support is withdrawn
     7 consequence  check several    an unavailable system stops the trace
     8 recap        read only        four terms, then it ends

   State 3 is demonstrated rather than requested on purpose: a learner should
   never have to infer the interaction grammar. State 6 repeats state 4 without
   the hint, which is what "less support" means here and is asserted by
   scripts/test-follow-one-order.py.

   Ids are never used to find anything. The shell renames every id at attach
   time so the activity can appear twice on one page; lookups go through
   shell.$ and data-hook.
   ========================================================================= */

(function () {
  "use strict";

  /* Which system each state adds to the diagram once it is satisfied, and
     which system it is reached from. A state with no entry adds nothing. */
  var ADDS = {
    1: { id: "sys-web", from: null },
    2: { id: "sys-orders", from: "sys-web" },
    3: { id: "sys-pay", from: "sys-orders" },
    5: { id: "sys-warehouse", from: "sys-orders" }
  };

  ActivityShell.attachAll('[data-activity="follow-one-order"]', function (shell) {

    var diagram = EstateDiagram.control(shell.$("[data-estate-diagram]"));

    var lead = shell.$('[data-hook="lead"]');
    var objectives = shell.$('[data-hook="objectives"]');
    var objectivesTitle = shell.$('[data-hook="objectives-title"]');
    var objectivesLead = shell.$('[data-hook="objectives-lead"]');
    var objectivesList = shell.$('[data-hook="objectives-list"]');
    var signal = shell.$('[data-hook="signal"]');
    var signalText = shell.$('[data-hook="signal-text"]');
    var panelTitle = shell.$('[data-hook="panel-title"]');
    var panelBody = shell.$('[data-hook="panel-body"]');
    var hint = shell.$('[data-hook="hint"]');
    var choices = shell.$('[data-hook="choices"]');
    var feedback = shell.$('[data-hook="feedback"]');
    var terms = shell.$('[data-hook="terms"]');
    var closing = shell.$('[data-hook="closing"]');
    var advance = shell.$('[data-hook="advance"]');
    var progress = shell.$('[data-hook="progress"]');
    var artefactLead = shell.$('[data-hook="artefact-lead"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var traceTitle = shell.$('[data-hook="trace-title"]');
    var diagramEmpty = shell.$("[data-estate-empty]");
    var traceEmpty = shell.$("[data-estate-trace-empty]");

    var index = 0;
    var settled = false;      // the current state's question has been answered

    lead.textContent = COPY.lead;
    renderObjectives();
    traceTitle.textContent = COPY.traceTitle;
    diagramEmpty.textContent = COPY.diagramEmpty;
    traceEmpty.textContent = COPY.traceEmpty;

    /* Stated once, before the activity starts, and never again. It is built
       from COPY rather than written into activity.html so that copy.js stays
       the one place a reviewer has to read to see everything a learner is
       shown. Hidden until it is filled, so it is not an empty box with
       JavaScript off. */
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

    function state() { return COPY.states[index]; }

    function finished() { return index >= COPY.states.length - 1; }

    /* The export is not hidden — pressing it early is how a learner finds out
       what it will contain, and artefact-export.js answers with a reason. It
       is only quietened, so it stops competing with the panel until the recap
       makes it the last thing left to do. */
    function markArtefactPhase() {
      var ready = finished();
      artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
      artefactLead.textContent =
        ready ? COPY.artefactLead : COPY.artefactLeadPending;
    }

    function named(id) {
      var system = diagram.system(id);
      return system ? system.name : id;
    }

    function clear(node) {
      while (node.firstChild) { node.removeChild(node.firstChild); }
    }

    function paragraphs(node, lines) {
      clear(node);
      lines.forEach(function (line) {
        var paragraph = document.createElement("p");
        paragraph.textContent = line;
        node.appendChild(paragraph);
      });
    }

    /* WHAT HAPPENED, then WHY. The cue is a heading in its own right rather
       than the first sentence of the explanation, so the outcome is legible
       before any of the reasoning is read.

       The tone values are the ones activity-kit.css actually defines. An
       earlier version passed "affirm" and "neutral", which match no rule, so
       every feedback box — right or wrong — drew the same grey border and the
       distinction the learner was meant to see did not exist. */
    function say(cue, lines, tone) {
      clear(feedback);
      // No tone at all for a demonstration: it is neither a result nor a
      // judgement, and a coloured rule would imply one.
      if (tone) { feedback.setAttribute("data-tone", tone); }
      else { feedback.removeAttribute("data-tone"); }

      if (cue) {
        var verdict = document.createElement("p");
        verdict.className = "feedback__verdict";
        verdict.textContent = cue;
        feedback.appendChild(verdict);
      }

      lines.forEach(function (line) {
        var paragraph = document.createElement("p");
        paragraph.textContent = line;
        feedback.appendChild(paragraph);
      });
      feedback.hidden = false;
    }

    /* The mark on the chosen button: a glyph anyone can see, plus its text
       equivalent for anyone who cannot. */
    function mark(button, kind) {
      var detail = COPY.marks[kind];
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

    /* --- rendering one state -------------------------------------------- */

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
      paragraphs(panelBody, current.body);

      if (current.hint) {
        hint.textContent = current.hint;
        hint.hidden = false;
      } else {
        hint.hidden = true;
      }

      feedback.hidden = true;
      clear(choices);
      terms.hidden = true;
      clear(terms);

      if (current.choices) {
        renderChoices(current.choices);
      } else if (current.options) {
        renderOptions(current.options);
      }

      if (current.terms) {
        current.terms.forEach(function (entry) {
          var term = document.createElement("dt");
          var meaning = document.createElement("dd");
          term.textContent = entry.term;
          meaning.textContent = entry.meaning;
          terms.appendChild(term);
          terms.appendChild(meaning);
        });
        terms.hidden = false;
      }

      // A state with a question has no advance button until it is answered.
      advance.hidden = !current.action;
      if (current.action) { advance.textContent = current.action; }

      progress.textContent = COPY.progress(index + 1, COPY.states.length);
      markArtefactPhase();

      if (current.closing) {
        paragraphs(closing, current.closing);
        closing.hidden = false;
      } else {
        closing.hidden = true;
      }

      if (focusPanel) { panelTitle.focus(); }
    }

    function renderChoices(list) {
      list.forEach(function (choice) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = choice.label;
        button.setAttribute("data-choice", choice.id);
        button.addEventListener("click", function () {
          answer(choice, button);
        });
        choices.appendChild(button);
      });
    }

    /* A choice that does not fit is answered with the technical reason and
       the question is left open, so the learner corrects a model rather than
       collecting a mark. The state on the button is diagnostic, not a score:
       nothing is counted and nothing is held against them.

       A rejected choice is taken out of play with aria-disabled rather than
       the disabled property. A disabled element cannot hold focus, so setting
       it on the button the learner has just pressed blurs that button and
       drops focus to <body>: a keyboard learner is thrown to the top of the
       document and has to tab back through the whole page to reach the
       systems they have not tried yet. aria-disabled tells assistive
       technology the same thing and leaves the focus ring where the learner
       put it, so the next system is one Tab away. The question stays open
       either way, which is the part that was approved.

       The correct choice still uses the disabled property, because the
       question is finished at that point and focus moves to the advance
       control in offerNext(). */
    function answer(choice, button) {
      if (settled || button.getAttribute("aria-disabled") === "true") { return; }

      say(choice.feedback.cue, choice.feedback.body,
          choice.correct ? "good" : "warn");
      mark(button, choice.correct ? "correct" : "rejected");
      shell.announce(
        COPY.announce.answered(choice.feedback.cue, choice.feedback.body[0]),
        { immediate: true });

      if (!choice.correct) {
        button.setAttribute("aria-disabled", "true");
        return;
      }

      settled = true;
      shell.$$("button", choices).forEach(function (each) {
        each.disabled = true;
      });
      applyAdd();
      offerNext();
    }

    function renderOptions(list) {
      list.forEach(function (option) {
        var label = document.createElement("label");
        label.className = "control--choice";
        var box = document.createElement("input");
        box.type = "checkbox";
        box.value = option.id;
        box.setAttribute("data-option", option.id);
        label.appendChild(box);
        label.appendChild(document.createTextNode(" " + option.label));
        choices.appendChild(label);
      });
    }

    /* State seven. The resolution is the same whatever was ticked: this is a
       consequence to understand, not an answer to score. What the learner
       selected is deliberately not compared against anything — each option is
       simply labelled with what the trace actually does, which is the thing
       worth taking away. */
    function resolve() {
      settled = true;
      var current = state();

      shell.$$('input[type="checkbox"]', choices).forEach(function (box) {
        box.disabled = true;
      });

      current.options.forEach(function (option, at) {
        var label = shell.$$(".control--choice", choices)[at];
        if (!label) { return; }
        label.setAttribute("data-outcome", option.holds ? "holds" : "stops");
        var tag = document.createElement("span");
        tag.className = "control--choice__outcome";
        tag.textContent = option.outcome;
        label.appendChild(tag);
      });

      say(current.resolutionCue, current.resolution, "caution");
      offerNext();
    }

    function applyAdd() {
      var addition = ADDS[index];
      if (!addition) { return; }
      diagram.add(addition.id, addition.from);
      if (addition.from) {
        shell.announce(
          COPY.announce.interface_(named(addition.from), named(addition.id)),
          { immediate: true });
      } else {
        shell.announce(COPY.announce.added(named(addition.id)),
          { immediate: true });
      }
    }

    /* "Continue" on the last teaching state implies another one is coming.
       The control that leads into the recap says Finish instead. */
    function offerNext() {
      if (index >= COPY.states.length - 1) { return; }
      advance.hidden = false;
      advance.textContent = index === COPY.states.length - 2
        ? COPY.finishLabel : COPY.continueLabel;
      advance.focus();
    }

    /* --- advancing ------------------------------------------------------- */

    advance.addEventListener("click", function () {
      var current = state();

      // A question state's button either checks the answer or, once answered,
      // moves on.
      if (current.options && !settled) {
        resolve();
        return;
      }

      // A worked state performs its own demonstration, then explains it.
      if (current.after && !settled) {
        settled = true;
        applyAdd();
        say(null, current.after, null);
        offerNext();
        return;
      }

      if (index >= COPY.states.length - 1) { return; }

      // States that simply add on the way past.
      if (!current.choices && !current.options && !current.after) {
        applyAdd();
      }

      index += 1;
      settled = false;
      render();

      if (index === COPY.states.length - 1) {
        diagram.active(null);
        shell.announce(COPY.announce.finished, { immediate: true });
      }
    });

    /* --- the artefact ---------------------------------------------------- */

    ArtefactExport.register(shell.root, function () {
      if (index < COPY.states.length - 1) {
        return { ready: false, reason: COPY.artefactNotReady };
      }

      var lines = diagram.trace().map(function (hop) {
        return named(hop.from) + " → " + named(hop.to);
      });
      var definitions = COPY.states[COPY.states.length - 1].terms
        .map(function (entry) {
          return "- **" + entry.term + "** — " + entry.meaning;
        });

      return {
        ready: true,
        filename: "follow-one-order",
        markdown:
          "# " + COPY.artefactHeading + "\n\n" +
          "## " + COPY.artefactTraceHeading + "\n\n" +
          lines.join("\n") + "\n\n" +
          "## " + COPY.artefactTermsHeading + "\n\n" +
          definitions.join("\n") + "\n\n" +
          "---\n\n" +
          COPY.artefactNote + "\n"
      };
    });

    /* --- reset -----------------------------------------------------------
       Everything, including the state pointer. A reset that leaves the
       learner mid-trace is the commonest defect in this kind of activity. */

    shell.onReset(function () {
      index = 0;
      settled = false;
      diagram.reset();
      render({ silent: true });
    });

    shell.reset({ silent: true });
    shell.announce(COPY.announce.ready, { immediate: true });
  });
})();
