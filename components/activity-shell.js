/* =========================================================================
   Architecture Practice Lab — activity shell
   -------------------------------------------------------------------------
   Ported from Open Psychology Interactives (components/interactive-shell.js,
   MIT) and extended. The original's job was the repetitive, easy-to-get-wrong
   accessibility plumbing, and that part is kept almost unchanged because it
   was right:

     * announcing changes through a polite live region;
     * keeping a range slider and its <output> in step;
     * wiring the standard Reset button;
     * reporting the reader's reduced-motion preference.

   Three things are new here.

   1. ID NAMESPACING.
      The reference project documented a hard limit: "one copy per page.
      Activities use element IDs internally, and two copies on the same page
      would collide." An exported activity is meant to be pasted into
      somebody else's page, and a trainer who wants the same activity twice —
      two teams, two scenarios, side by side — should not be told no.

      On attach, the shell rewrites every `id` inside the activity, and every
      attribute that references one, with a per-instance prefix. Labels,
      aria-labelledby, aria-controls, <output for>, internal #anchors and so
      on all follow. Nothing else in the product has to know this happened.

      The cost is two rules, both enforced by scripts/check-copy.py rather
      than left to memory:

        * activity code must never look an element up by id. Use the data-*
          hooks and the scoped helpers below.
        * an id CREATED AT RUNTIME must carry `shell.namespace` itself. Only
          the ids present when attach() ran were rewritten; an element built
          afterwards was not there to be renamed, so two copies would mint
          the same id and the second copy's <label for> would bind to the
          first copy's control.

   2. attachAll().
      Namespacing is pointless if the boot code can only ever find the first
      instance. attachAll() is the supported entry point.

   3. SCOPED QUERIES.
      shell.$ and shell.$$ search inside the activity only, which is what
      makes two instances independent.

   Usage:

       <script src="../../../components/activity-shell.js" defer></script>
       <script src="activity.js" defer></script>

       // in activity.js
       ActivityShell.attachAll('[data-activity="seam-finder"]', function (shell) {
         shell.onReset(function () { ...restore defaults...; draw(shell); });
         shell.bindRange('[data-hook="teams"]', { format: function (n) { return n + ' teams'; } });
         shell.announce('Six teams. Two boundaries cross an ownership line.');
       });

   Exposed as a global rather than an ES module, and written in ES5. Both are
   deliberate: an activity folder opened straight from disk over file:// is
   blocked from loading modules by CORS, and the product promises those
   folders keep working. That constraint is the whole reason for the older
   syntax here.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;

  /* Instance counter, kept on `window` rather than in this closure.
     -----------------------------------------------------------------------
     This looks like an odd place for it, and the reason is the export.

     Every standalone.html inlines its own copy of this file. Two exported
     copies of the same activity on one page therefore run this IIFE twice,
     and a counter declared here would be a separate variable each time —
     so both copies would allocate the token "apl1", both would namespace
     their ids identically, and the second copy's <label for> would resolve
     to the FIRST copy's control. Which is precisely the bug the namespacing
     exists to prevent, reintroduced by the mechanism meant to fix it.

     A document-level counter is shared by every copy of this script in the
     page, so tokens stay unique however many times it has been inlined.

     Found by pasting standalone.html into a page twice and reading the ids
     back, which is why that test is in the QA checklist rather than being
     left to reasoning. */
  function nextToken() {
    global.__aplActivityInstances =
      (global.__aplActivityInstances || 0) + 1;
    return "apl" + global.__aplActivityInstances;
  }

  /* Attributes whose value is one or more space-separated IDREFs. `for`,
     `form`, `list` and the single-value aria-* attributes hold exactly one
     token; splitting a single token on whitespace yields that token, so they
     can safely share the token-list path rather than needing a second one. */
  var IDREF_ATTRIBUTES = [
    "for", "form", "list", "headers",
    "aria-labelledby", "aria-describedby", "aria-controls", "aria-owns",
    "aria-flowto", "aria-details", "aria-errormessage", "aria-activedescendant"
  ];

  /* -----------------------------------------------------------------------
     Internal helpers
     --------------------------------------------------------------------- */

  function resolve(target, scope) {
    if (!target) { return null; }
    if (typeof target === "string") {
      return (scope || doc).querySelector(target);
    }
    return target;
  }

  function all(selector, scope) {
    return Array.prototype.slice.call((scope || doc).querySelectorAll(selector));
  }

  /**
   * True when the reader has asked the operating system to reduce motion.
   * Activities should check this before animating — for example by drawing a
   * settled queue rather than animating it filling.
   * @returns {boolean}
   */
  function prefersReducedMotion() {
    return (
      typeof global.matchMedia === "function" &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  /* -----------------------------------------------------------------------
     ID namespacing
     -----------------------------------------------------------------------
     Runs once, before any activity code has had a chance to look at the DOM,
     because attach() is what calls it and the shell script is loaded first.

     Only ids INSIDE the activity are touched. An id on the page around it is
     none of our business, and rewriting one would break the host.
     --------------------------------------------------------------------- */

  /**
   * @param {Element} root
   * @param {string} token  Prefix applied to every id in the subtree.
   * @returns {Object} map of original id -> namespaced id
   */
  function namespaceIds(root, token) {
    var map = {};
    var owned = [root].concat(all("[id]", root));

    owned.forEach(function (node) {
      var original = node.getAttribute("id");
      if (!original || map[original] !== undefined) { return; }
      var namespaced = token + "-" + original;
      map[original] = namespaced;
      node.setAttribute("id", namespaced);
    });

    if (!Object.keys(map).length) { return map; }

    // Re-point every reference. The node set is recomputed rather than reused
    // because an attribute may sit on the root itself.
    IDREF_ATTRIBUTES.forEach(function (attribute) {
      var holders = all("[" + attribute + "]", root);
      if (root.hasAttribute(attribute)) { holders.unshift(root); }
      holders.forEach(function (node) {
        var tokens = node.getAttribute(attribute).split(/\s+/).filter(Boolean);
        var rewritten = tokens.map(function (one) {
          return map[one] !== undefined ? map[one] : one;
        });
        node.setAttribute(attribute, rewritten.join(" "));
      });
    });

    // Internal anchors. An href to an id we did not rename is left alone, so
    // a link out of the activity still works.
    all('a[href^="#"]', root).forEach(function (link) {
      var target = link.getAttribute("href").slice(1);
      if (map[target] !== undefined) { link.setAttribute("href", "#" + map[target]); }
    });

    return map;
  }

  /* -----------------------------------------------------------------------
     Shell controller
     --------------------------------------------------------------------- */

  /**
   * Attach the shell behaviour to one activity root.
   *
   * @param {string|Element} target  Selector or element for the activity root.
   * @returns {object|null}  Controller, or null if the root was not found.
   */
  function attach(target) {
    var root = resolve(target);

    if (!root) {
      if (global.console && console.warn) {
        console.warn("ActivityShell: activity root not found.", target);
      }
      return null;
    }

    /* Already live. Not an error, and deliberately quiet: when two exported
       copies sit on one page, each carries its own inlined activity.js, and
       the first one to run attaches BOTH roots because attachAll searches the
       document. The second copy's boot call then finds everything already
       attached and has nothing to do. Warning here would mean a console
       warning on every correctly working two-copy page. */
    if (root.hasAttribute("data-activity-attached")) {
      return null;
    }
    root.setAttribute("data-activity-attached", "");

    var token = nextToken();
    var idMap = namespaceIds(root, token);

    /* Scoped queries. `within` narrows the search to a element already found
       inside this activity — handy for "the radios in this form" — and
       defaults to the activity root. Neither ever touches `document`, which
       is what keeps two instances independent. */
    function $(selector, within) {
      return (within || root).querySelector(selector);
    }
    function $$(selector, within) {
      return all(selector, within || root);
    }

    var controls = $("[data-activity-controls]");
    var stage = $("[data-activity-stage]");
    var status = $("[data-activity-status]");
    var resetButton = $("[data-activity-reset]");
    var resetHandlers = [];
    /* Every range bound with bindRange() registers its sync function here so
       reset() can refresh the visible values after the activity's own reset
       handlers have restored the inputs. See reset() for why. */
    var rangeSyncs = [];

    /* --- Live region ----------------------------------------------------
       The status element is role="status" (implicitly aria-live="polite").
       Two details matter:

         1. Assistive technology announces only *changes* to a live region,
            so writing the same string twice is silently dropped. A trailing
            zero-width space is added to a repeat so that re-running the same
            action is still announced.
         2. Announcements are debounced. A slider dragged across its range
            fires dozens of input events; without a delay a screen reader
            queues every intermediate value and falls far behind.
       ------------------------------------------------------------------ */

    var announceTimer = null;
    var lastMessage = "";

    /**
     * Announce a short sentence describing what just changed.
     * @param {string} message
     * @param {object} [options]
     * @param {boolean} [options.immediate]  Skip the debounce. Use for
     *   discrete actions (a button press); leave off for continuous input.
     */
    function announce(message, options) {
      if (!status) { return; }

      var text = String(message == null ? "" : message);
      var immediate = Boolean(options && options.immediate);

      if (announceTimer !== null) {
        global.clearTimeout(announceTimer);
        announceTimer = null;
      }

      function write() {
        status.textContent = text === lastMessage ? text + "​" : text;
        lastMessage = text;
      }

      if (immediate) { write(); } else {
        announceTimer = global.setTimeout(write, 350);
      }
    }

    /* --- Reset ----------------------------------------------------------
       Reset must restore the ENTIRE initial state, including anything the
       activity revealed, unlocked or disabled along the way. Partial resets
       are the most common defect in this kind of activity, which is why the
       QA checklist tests reset twice rather than once.
       ------------------------------------------------------------------ */

    function onReset(handler) {
      if (typeof handler === "function") { resetHandlers.push(handler); }
    }

    /**
     * Run the reset handlers, then re-sync every bound range.
     *
     * The re-sync is not optional. A reset handler restores an input by
     * assigning to `input.value`, and assigning to a value in script does not
     * fire an `input` event — so without this the slider would jump back to
     * its default while its <output> went on showing the old number. Doing it
     * here, after the handlers, also means the sync sees restored values
     * whatever order things were registered in.
     *
     * @param {object} [options]
     * @param {boolean} [options.silent]  Suppress the status announcement.
     */
    function reset(options) {
      resetHandlers.forEach(function (handler) { handler(); });
      rangeSyncs.forEach(function (sync) { sync(); });
      if (!options || !options.silent) {
        announce(
          root.getAttribute("data-reset-message") || "Reset to the starting state.",
          { immediate: true }
        );
      }
    }

    if (resetButton) {
      resetButton.addEventListener("click", function (event) {
        // Reset buttons commonly sit inside the controls <form>; stop the
        // browser's own form reset from fighting with ours.
        event.preventDefault();
        reset();
      });
    }

    /* --- Range binding --------------------------------------------------
       Keeps a slider's <output> in step with its value. The <output> must
       carry `for="<input id>"`, which is what associates the two for
       assistive technology; this only handles the visible text. Namespacing
       has already rewritten both sides, so the pairing survives.
       ------------------------------------------------------------------ */

    /**
     * @param {string|Element} inputTarget  The range (or number) input.
     * @param {object} [options]
     * @param {Function} [options.format]  value -> string shown in <output>.
     * @param {Function} [options.describe]  value -> string for
     *   aria-valuetext. Defaults to options.format. This is how a screen
     *   reader says "120 requests per second" instead of a bare "120".
     * @param {Function} [options.onInput]  value -> void, after the display
     *   has updated. Redraw here.
     * @returns {HTMLInputElement|null}
     */
    function bindRange(inputTarget, options) {
      var input = resolve(inputTarget, root);
      if (!input) { return null; }

      var settings = options || {};
      var format = typeof settings.format === "function"
        ? settings.format
        : function (value) { return String(value); };
      var describe = typeof settings.describe === "function"
        ? settings.describe : format;

      var output = input.id
        ? $('output[for~="' + input.id + '"]')
        : null;

      function sync() {
        var value = Number(input.value);
        if (output) { output.textContent = format(value); }
        input.setAttribute("aria-valuetext", describe(value));
        if (typeof settings.onInput === "function") { settings.onInput(value); }
      }

      input.addEventListener("input", sync);
      rangeSyncs.push(sync);
      sync();

      return input;
    }

    /* --- Public surface -------------------------------------------------- */

    return {
      /** The activity root element. */
      root: root,
      /** This instance's id prefix. */
      namespace: token,
      /** Scoped querySelector. Use this instead of document.*. */
      $: $,
      /** Scoped querySelectorAll, returning a real array. */
      $$: $$,
      /** The namespaced form of an id written in this activity's markup. */
      id: function (original) {
        return idMap[original] !== undefined ? idMap[original] : original;
      },
      /** The controls panel, or null. */
      controls: controls,
      /** The stage element where the visualisation is drawn, or null. */
      stage: stage,
      /** The live-region element, or null. */
      status: status,
      announce: announce,
      onReset: onReset,
      reset: reset,
      bindRange: bindRange,
      prefersReducedMotion: prefersReducedMotion
    };
  }

  /**
   * Attach every matching activity in the document and hand each shell to
   * `init`. This is the supported entry point: it is what allows the same
   * activity to appear more than once on a host page.
   *
   * @param {string} selector
   * @param {Function} init  Called once per instance with its shell.
   * @returns {Array} the shells that attached
   */
  function attachAll(selector, init) {
    var nodes = all(selector);
    /* Nothing in the document matches: a genuine mistake, usually a typo in
       the slug. An empty RESULT is not, because the roots may already have
       been attached by another inlined copy of this script. */
    if (!nodes.length && global.console && console.warn) {
      console.warn("ActivityShell: nothing matched.", selector);
    }
    var shells = [];
    nodes.forEach(function (node) {
      var shell = attach(node);
      if (!shell) { return; }
      shells.push(shell);
      if (typeof init === "function") { init(shell); }
    });
    return shells;
  }

  global.ActivityShell = {
    attach: attach,
    attachAll: attachAll,
    prefersReducedMotion: prefersReducedMotion
  };
})(window);
