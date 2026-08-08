/* =========================================================================
   Reference activity — build fixture
   -------------------------------------------------------------------------
   Not teaching content. This exercises every shared component so that the
   build system is tested by something real: the shell, id namespacing, a
   bound range, the live region, a diagram paired with its text equivalent,
   the optional guide, deterministic reset, and the artefact export.

   It is also the worked example of the house conventions, so it is worth
   reading before writing a real activity:

     * every learner-facing sentence is in COPY, never inline in a render
       function — see scripts/check-copy.py for why;
     * nothing is looked up by id. Ids exist for label/for and aria-* and are
       renamed per instance by the shell; JavaScript uses data-hook and the
       scoped shell.$;
     * reset restores the ENTIRE initial state, including what was revealed;
     * every change is announced, and the readout carries the same number as
       the diagram.

   THE MODEL: the figure is the control value times three. There is nothing
   being simulated. Something simply has to change when a control moves.
   ========================================================================= */

(function () {
  "use strict";

  var DEFAULTS = { amount: 4 };
  var MULTIPLIER = 3;

  /* =======================================================================
     COPY — every learner-facing string in this activity.
     -----------------------------------------------------------------------
     Read this block top to bottom and you have read everything the learner
     is ever shown. That is the entire point of the convention: prose that
     lives inside rendering functions gets reviewed as code and stops being
     edited like writing.
     ===================================================================== */

  var COPY = {
    predictMissing: "Choose one before opening the workspace.",

    predictRight: {
      verdict: "Yes.",
      body: "Three times. Now watch which of the two displays tells you so."
    },

    predictWrong: {
      verdict: "Not quite.",
      body: "It moves three times as far. Open the workspace and watch it happen."
    },

    predictSkipped: {
      verdict: "Skipped.",
      body: "The workspace is open."
    },

    ready: "Ready. Answer the question above to open the workspace.",
    opened: "Workspace open. One control, on the left.",

    changed: function (amount, figure) {
      return "Amount " + amount + ". The figure is now " + figure + ".";
    },

    maxed: function (figure) {
      return "Set to the maximum. The figure is " + figure + ".";
    },

    readoutAmount: "Amount",
    readoutFigure: "Figure",

    artefactLead:
      "A real activity would hand you a decision record here. This one hands " +
      "you two lines, so that the path is proven end to end.",

    artefactNotReady:
      "Open the workspace and move the control first — an artefact should " +
      "never be an empty form.",

    artefactTitle: "Reference activity"
  };

  /* =======================================================================
     Boot
     ===================================================================== */

  ActivityShell.attachAll('[data-activity="reference-activity"]', function (shell) {

    var predictForm = shell.$('[data-hook="predict-form"]');
    var predictError = shell.$('[data-hook="predict-error"]');
    var predictFeedback = shell.$('[data-hook="predict-feedback"]');
    var skipButton = shell.$('[data-hook="skip"]');
    var workspace = shell.$('[data-hook="workspace"]');
    var heading = workspace.querySelector("h2");
    var amountInput = shell.$('[data-hook="amount"]');
    var bar = shell.$('[data-hook="bar"]');
    var readout = shell.$('[data-hook="readout"]');
    var maxButton = shell.$('[data-hook="double"]');
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    var opened = false;

    artefactLead.textContent = COPY.artefactLead;

    /* --- Rendering ---------------------------------------------------- */

    function figure() {
      return Number(amountInput.value) * MULTIPLIER;
    }

    function draw() {
      var amount = Number(amountInput.value);
      var value = figure();

      while (bar.firstChild) { bar.removeChild(bar.firstChild); }
      var ns = "http://www.w3.org/2000/svg";
      var track = document.createElementNS(ns, "rect");
      track.setAttribute("x", "0");
      track.setAttribute("y", "18");
      track.setAttribute("width", "320");
      track.setAttribute("height", "24");
      track.setAttribute("class", "chart__track");
      bar.appendChild(track);

      var fill = document.createElementNS(ns, "rect");
      fill.setAttribute("x", "0");
      fill.setAttribute("y", "18");
      fill.setAttribute("width", String((amount / 12) * 320));
      fill.setAttribute("height", "24");
      fill.setAttribute("class", "chart__bar");
      bar.appendChild(fill);

      // The text equivalent. Same numbers as the diagram, never hidden.
      while (readout.firstChild) { readout.removeChild(readout.firstChild); }
      [[COPY.readoutAmount, amount], [COPY.readoutFigure, value]]
        .forEach(function (pair) {
          var cell = document.createElement("div");
          var term = document.createElement("dt");
          var value_ = document.createElement("dd");
          term.textContent = pair[0];
          value_.textContent = String(pair[1]);
          cell.appendChild(term);
          cell.appendChild(value_);
          readout.appendChild(cell);
        });
    }

    function feedback(response, tone) {
      while (predictFeedback.firstChild) {
        predictFeedback.removeChild(predictFeedback.firstChild);
      }
      predictFeedback.setAttribute("data-tone", tone);
      var paragraph = document.createElement("p");
      var verdict = document.createElement("strong");
      verdict.className = "feedback__verdict";
      verdict.textContent = response.verdict;
      paragraph.appendChild(verdict);
      paragraph.appendChild(document.createTextNode(" " + response.body));
      predictFeedback.appendChild(paragraph);
      predictFeedback.hidden = false;
    }

    function lock(form) {
      shell.$$("input, button", form).forEach(function (control) {
        control.disabled = true;
      });
    }

    function openWorkspace() {
      opened = true;
      workspace.hidden = false;
      draw();
      heading.focus();
      shell.announce(COPY.opened, { immediate: true });
    }

    /* --- Controls ------------------------------------------------------ */

    shell.bindRange(amountInput, {
      format: function (value) { return String(value); },
      describe: function (value) { return value + " units"; },
      onInput: function () {
        draw();
        if (opened) { shell.announce(COPY.changed(amountInput.value, figure())); }
      }
    });

    maxButton.addEventListener("click", function () {
      amountInput.value = amountInput.max;
      amountInput.dispatchEvent(new Event("input"));
      shell.announce(COPY.maxed(figure()), { immediate: true });
    });

    predictForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var chosen = predictForm.querySelector('input[name="ref-predict"]:checked');
      if (!chosen) {
        predictError.textContent = COPY.predictMissing;
        predictError.hidden = false;
        return;
      }
      predictError.hidden = true;
      var right = chosen.value === "triple";
      feedback(right ? COPY.predictRight : COPY.predictWrong,
        right ? "affirm" : "caution");
      lock(predictForm);
      openWorkspace();
    });

    skipButton.addEventListener("click", function () {
      predictError.hidden = true;
      feedback(COPY.predictSkipped, "neutral");
      lock(predictForm);
      openWorkspace();
    });

    /* --- The artefact --------------------------------------------------
       Built at press time from current state, never cached. Returning
       ready:false with a reason is the supported way to say "not yet". */

    ArtefactExport.register(shell.root, function () {
      if (!opened) {
        return { ready: false, reason: COPY.artefactNotReady };
      }
      return {
        ready: true,
        filename: "reference-activity",
        markdown:
          "# " + COPY.artefactTitle + "\n\n" +
          "- " + COPY.readoutAmount + ": " + amountInput.value + "\n" +
          "- " + COPY.readoutFigure + ": " + figure() + "\n"
      };
    });

    /* --- Reset ----------------------------------------------------------
       Everything, including what was revealed. A reset that leaves the
       workspace open is the commonest defect in this kind of activity, which
       is why the QA checklist asks for it to be tested twice. */

    shell.onReset(function () {
      opened = false;
      amountInput.value = String(DEFAULTS.amount);
      shell.$$("input, button", predictForm).forEach(function (control) {
        control.disabled = false;
      });
      predictForm.reset();
      predictFeedback.hidden = true;
      predictError.hidden = true;
      workspace.hidden = true;
      draw();
    });

    shell.reset({ silent: true });
    shell.announce(COPY.ready, { immediate: true });
  });
})();
