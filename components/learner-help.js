/* =========================================================================
   Architecture Practice Lab — optional learner support
   -------------------------------------------------------------------------
   Drives the "Need a hand?" disclosure: a step-at-a-time guide that points a
   learner at the part of the activity they should be looking at, and a short
   glossary. Both are optional and collapsed, so a learner who is not stuck
   sees the page they would have seen anyway.

   This is learner support, not repository furniture, so it travels into an
   exported copy. scripts/build-standalone.py inlines this file for any tool
   whose markup contains data-learner-help.

   What it deliberately does not do
   --------------------------------
     * change a control on the learner's behalf - the steps ask them to do it,
       because the point is that they act and then look;
     * say whether a prediction was right;
     * state the conclusion the activity exists to produce. Step 4 and step 5
       ask what happened; they do not answer it.

   Markup contract:

       <details class="helper" data-learner-help>
         <summary>Need a hand?</summary>
         ...
         <button data-guide-start>Show me what to do</button>
         <div data-guide hidden>
           <p data-guide-progress></p>
           <div data-guide-text tabindex="-1" aria-live="polite"></div>
           <button data-guide-prev>Back</button>
           <button data-guide-next>Next</button>
           <button data-guide-close>Close</button>
         </div>
       </details>

   Steps come from a <script type="application/json" data-guide-steps> block
   inside the disclosure, so the copy is content rather than code: each entry
   is {"text": "...", "target": "<css selector>"} and `target` is optional.

   Exposed as a global rather than an ES module, for the same reason as the
   rest of the collection: a tool folder opened from disk over file:// cannot
   load modules.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;

  /** Marks the element a step is pointing at. Outline, not border: an outline
      is drawn outside the box and shifts nothing. */
  var HIGHLIGHT_ATTRIBUTE = "data-guide-target";

  function parseSteps(root) {
    var holder = root.querySelector("[data-guide-steps]");
    if (!holder) {
      return [];
    }
    try {
      var parsed = JSON.parse(holder.textContent);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (global.console && console.warn) {
        console.warn("learner-help: could not parse the guide steps.", error);
      }
      return [];
    }
  }

  /* -----------------------------------------------------------------------
     Step providers
     -----------------------------------------------------------------------
     An activity with a meaningful state can register a function that returns
     the steps that are useful *now*. The guidance a learner needs three
     questions in is not the guidance they needed at the start, and a static
     list has to be written for whichever moment you guessed.

     Registered by scope element rather than by the disclosure, because an
     activity knows its own root and should not have to know where its helper
     sits inside it.

     The provider is consulted at RENDER time, never captured at init. Script
     order makes that necessary — this component initialises during deferred
     execution, before the activity script that registers the provider has
     run — and it is also what lets the steps change while the guide is open.

     A provider must be deterministic: the same state returns the same steps,
     so the guidance can be reasoned about and tested. The rules in
     docs/authoring-an-activity.md still apply — no step may click a control,
     decide anything, or state the conclusion.
     --------------------------------------------------------------------- */

  var providers = [];

  /**
   * @param {Element} scope   Usually the activity root.
   * @param {Function} fn     () -> [{text, target}]
   */
  function provide(scope, fn) {
    if (!scope || typeof fn !== "function") {
      return;
    }
    for (var i = 0; i < providers.length; i += 1) {
      if (providers[i].scope === scope) {
        providers[i].fn = fn;
        return;
      }
    }
    providers.push({ scope: scope, fn: fn });
  }

  function providerFor(root) {
    for (var i = 0; i < providers.length; i += 1) {
      if (providers[i].scope.contains(root)) {
        return providers[i].fn;
      }
    }
    return null;
  }

  function init(root) {
    var fallbackSteps = parseSteps(root);
    var startButton = root.querySelector("[data-guide-start]");
    var guide = root.querySelector("[data-guide]");
    var textBox = root.querySelector("[data-guide-text]");
    var progress = root.querySelector("[data-guide-progress]");
    var prev = root.querySelector("[data-guide-prev]");
    var next = root.querySelector("[data-guide-next]");
    var close = root.querySelector("[data-guide-close]");

    /* A provider may register after this runs, so the absence of fallback
       steps is not on its own a reason to give up — only the absence of the
       controls is. A disclosure with neither is a glossary, and works
       without any of this. */
    if (!startButton || !guide || !textBox) {
      return;
    }
    if (!fallbackSteps.length && !root.querySelector("[data-guide-steps]")) {
      startButton.hidden = true;
      return;
    }

    var index = 0;
    var highlighted = null;

    /** The steps that apply right now. */
    function steps() {
      var provider = providerFor(root);
      if (!provider) {
        return fallbackSteps;
      }
      var supplied;
      try {
        supplied = provider();
      } catch (error) {
        if (global.console && console.warn) {
          console.warn("learner-help: the step provider threw.", error);
        }
        return fallbackSteps;
      }
      return (Array.isArray(supplied) && supplied.length)
        ? supplied : fallbackSteps;
    }

    function clearHighlight() {
      if (highlighted) {
        highlighted.removeAttribute(HIGHLIGHT_ATTRIBUTE);
        highlighted = null;
      }
    }

    /* The activity this guide belongs to, if any. Steps are resolved inside
       it rather than across the document, so that two copies of the same
       activity on one page each highlight their own controls. */
    var scope = root.closest("[data-activity]") ||
      (root.parentNode && root.parentNode.querySelector("[data-activity]")) ||
      doc;

    /**
     * The highlight is decoration. Every step names its target in words, so a
     * reader who never sees the outline is not missing an instruction.
     *
     * Targets must be data-attribute selectors, never `#id`. The shell
     * rewrites every id in an activity at attach time so that the same
     * activity can appear twice on a page (see components/activity-shell.js),
     * which means an id written into a step here would no longer match
     * anything by the time the guide runs. scripts/check-copy.py rejects a
     * step that uses one; the warning below is the runtime backstop.
     */
    function highlight(selector) {
      clearHighlight();
      if (!selector) {
        return;
      }
      if (selector.indexOf("#") !== -1) {
        if (global.console && console.warn) {
          console.warn(
            "learner-help: step targets must not use an id selector — ids are " +
            "namespaced per instance. Use a data-* hook instead.", selector);
        }
        return;
      }
      var target = scope.querySelector(selector);
      if (!target) {
        return;
      }
      target.setAttribute(HIGHLIGHT_ATTRIBUTE, "");
      highlighted = target;
    }

    function render() {
      var current = steps();
      if (!current.length) {
        return;
      }
      /* The provider may have returned a shorter list than last time, so the
         index is clamped rather than trusted. */
      if (index > current.length - 1) {
        index = current.length - 1;
      }
      var step = current[index];
      textBox.textContent = step.text;
      if (progress) {
        progress.textContent = "Step " + (index + 1) + " of " + current.length;
      }
      if (prev) {
        prev.disabled = index === 0;
      }
      if (next) {
        next.disabled = index === current.length - 1;
      }
      highlight(step.target);
    }

    function open() {
      index = 0;
      guide.hidden = false;
      startButton.hidden = true;
      render();
      // Focus the step itself: the reader hears the step, and the buttons
      // follow it in document order.
      textBox.focus();
    }

    function shut(options) {
      guide.hidden = true;
      startButton.hidden = false;
      clearHighlight();
      if (!options || options.restoreFocus !== false) {
        startButton.focus();
      }
    }

    startButton.addEventListener("click", open);

    if (next) {
      next.addEventListener("click", function () {
        if (index < steps().length - 1) {
          index += 1;
        }
        render();
      });
    }

    if (prev) {
      prev.addEventListener("click", function () {
        if (index > 0) {
          index -= 1;
          render();
        }
      });
    }

    if (close) {
      close.addEventListener("click", function () {
        shut();
      });
    }

    /* Collapsing the disclosure must take the highlight with it, or an outline
       is left sitting on a control with nothing on screen explaining it. */
    root.addEventListener("toggle", function () {
      if (!root.open) {
        shut({ restoreFocus: false });
      }
    });
  }

  function initAll() {
    var roots = doc.querySelectorAll("[data-learner-help]");
    Array.prototype.forEach.call(roots, init);
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }

  global.LearnerHelp = { init: initAll, provide: provide };
})(window);
