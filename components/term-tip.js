/* =========================================================================
   Architecture Practice Lab — technical terms with a nutshell definition
   -------------------------------------------------------------------------
   A learner meets push, pull, polling, webhook, synchronous, asynchronous,
   queue, batch, SFTP, REST and SOAP inside one hour. The standard says to
   keep the real terms and define each one plainly the moment it is needed
   (docs/interactive-learning-standard.md, "Nutshell definitions"). This is
   how a definition is put on screen without interrupting the sentence it is
   in.

   WHAT IT DOES
   An activity writes a marked term into its COPY:

       "Asking again and again is called [[polling]]."
       "The order service [[polling|polls]] finance every minute."

   and renders the line through this component instead of setting
   textContent. `[[key]]` shows the key; `[[key|word]]` shows `word` and looks
   the definition up under `key`, so a term can be inflected without a second
   glossary entry.

   WHAT COMES OUT

       <span class="term">
         <button type="button" class="term__word"
                 aria-describedby="apl1-term-polling-1">polling</button>
         <span class="term__note" id="apl1-term-polling-1" role="tooltip" hidden>
           Polling — Asking again and again, on a timer, whether anything has
           changed.
         </span>
       </span>

   The word is a real button, so it is in the tab order and works from the
   keyboard and from a tap without anything extra. The definition is a real
   element referenced by aria-describedby, so a screen reader announces it on
   focus whether or not the popover was ever drawn.

   WHY NOT title=""
   A title attribute is hover-only in practice, cannot be styled, cannot be
   dismissed, and on touch is usually unreachable. WCAG 2.2 1.4.13 also asks
   that content shown on hover be dismissible and hoverable, which a title
   is not.

   HOW IT OPENS, AND WHY THAT SET
     hover      pointer users, the obvious gesture
     focus      keyboard users, and touch users, because a tap focuses
     Escape     dismisses without moving focus (WCAG 1.4.13 dismissible)
     blur       leaves nothing behind when focus moves on
   Clicking an open term does NOT close it. A toggle makes the first tap open
   it and the same tap's focus close it again on some browsers, which reads
   as a control that does nothing.

   WHAT IT DELIBERATELY DOES NOT DO
     * carry the glossary. The definitions are learner copy and belong in the
       activity's COPY object, where check-copy.py can see them.
     * hold anything the learner needs in order to act. A tooltip is a
       reminder; the sentence around it still has to teach. That rule is in
       the standard and cannot be enforced here.
     * animate. There is nothing to reduce under prefers-reduced-motion,
       which is why this file never mentions it.

   Exposed as a global rather than an ES module, for the same reason as the
   rest of the collection: an activity folder opened from disk over file://
   cannot load modules.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;

  /** [[key]] or [[key|shown text]]. Neither part may contain ] or |. */
  var MARKER = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

  /** Keeps the ids of two copies of one activity on one page apart. */
  var counter = 0;

  /* Only one definition is ever on screen. Opening a second closes the
     first, so a learner reading along cannot end up behind a stack of them.
     The wrapper is held alongside the note rather than reached for through
     parentNode, so nothing here depends on where the note has been put. */
  var open_ = null;

  function closeOpen() {
    if (!open_) { return; }
    open_.note.hidden = true;
    open_.note.removeAttribute("data-open");
    open_.wrapper.removeAttribute("data-open");
    open_ = null;
  }

  /** Keep the popover inside the viewport.

      It is positioned from the left edge of the word, which puts a long
      definition off the right of a narrow screen. Nothing here changes the
      layout: the popover is shifted along its own axis by a custom property,
      so the term, the sentence and everything around it stay where they are.
      Skipped where there is no layout to measure, which is every headless
      environment. */
  function keepOnScreen(note) {
    /* documentElement.clientWidth, NOT window.innerWidth. innerWidth
       includes the vertical scrollbar, so clamping to it leaves the popover
       a scrollbar's width beyond the edge of the content box — which is
       enough to give the whole page a horizontal scrollbar. Found in a real
       engine, at 1400px, seven pixels over. */
    var root = doc.documentElement;
    if (typeof note.getBoundingClientRect !== "function" || !root ||
        typeof root.clientWidth !== "number" || !root.clientWidth) {
      return;
    }
    note.style.setProperty("--term-shift", "0px");
    var box = note.getBoundingClientRect();
    if (!box.width) { return; }
    var margin = 8;
    var shift = 0;
    if (box.right > root.clientWidth - margin) {
      shift = (root.clientWidth - margin) - box.right;
    }
    if (box.left + shift < margin) {
      shift = margin - box.left;
    }
    if (shift) {
      note.style.setProperty("--term-shift", Math.round(shift) + "px");
    }
  }

  function open(wrapper, note) {
    if (open_ && open_.note === note) { return; }
    closeOpen();
    note.hidden = false;
    note.setAttribute("data-open", "true");
    wrapper.setAttribute("data-open", "true");
    open_ = { wrapper: wrapper, note: note };
    keepOnScreen(note);
  }

  function close(note) {
    if (open_ && open_.note === note) { closeOpen(); }
  }

  /** One term: the word, and the definition it is described by. */
  function build(key, shown, entry, namespace) {
    var wrapper = doc.createElement("span");
    wrapper.className = "term";

    counter += 1;
    var id = (namespace || "apl") + "-term-" + key.replace(/[^\w-]/g, "-") +
      "-" + counter;

    var word = doc.createElement("button");
    word.type = "button";
    word.className = "term__word";
    word.setAttribute("data-term", key);
    word.setAttribute("aria-describedby", id);
    word.textContent = shown;

    var note = doc.createElement("span");
    note.className = "term__note";
    /* The id is minted here rather than being in the markup, so it carries
       the instance namespace itself — components/activity-shell.js renames
       only the ids that were present when it attached. */
    note.id = id;
    note.setAttribute("role", "tooltip");
    note.hidden = true;
    /* The term is repeated at the front of the definition. A screen reader
       announces the description straight after the button's own name, and
       "polling, Polling — asking again and again" is where the reader hears
       that the two belong together. */
    note.textContent = entry.term + " — " + entry.definition;

    word.addEventListener("focus", function () { open(wrapper, note); });
    word.addEventListener("blur", function () { close(note); });
    word.addEventListener("click", function () { open(wrapper, note); });
    word.addEventListener("mouseenter", function () { open(wrapper, note); });
    word.addEventListener("keydown", function (event) {
      if (event && (event.key === "Escape" || event.key === "Esc")) {
        close(note);
      }
    });
    /* Hoverable, per WCAG 1.4.13: the pointer may travel from the word onto
       the definition without it disappearing, so the wrapper is what the
       leave is measured against rather than the word. */
    wrapper.addEventListener("mouseleave", function () {
      if (doc.activeElement !== word) { close(note); }
    });

    wrapper.appendChild(word);
    wrapper.appendChild(note);
    return wrapper;
  }

  /**
   * Bind a glossary to one activity.
   *
   * @param {Object} options
   *   glossary   {key: {term, definition}}
   *   namespace  the instance namespace, so two copies mint different ids
   * @returns {{write: Function, terms: Function}}
   */
  function forActivity(options) {
    var settings = options || {};
    var glossary = settings.glossary || {};
    var namespace = settings.namespace;

    /** Look a key up, tolerating case and surrounding space. */
    function lookup(key) {
      var wanted = String(key).trim().toLowerCase();
      var found = null;
      Object.keys(glossary).forEach(function (each) {
        if (each.toLowerCase() === wanted) { found = glossary[each]; }
      });
      return found;
    }

    /**
     * Fill `node` with `text`, turning every [[marker]] into a defined term.
     * Text with no marker in it is set as plain text, so the overwhelming
     * majority of the copy costs nothing.
     *
     * @param {Array<string>} [defined]
     *   Keys whose definition is ALREADY VISIBLE on this screen — a key-terms
     *   block, a table, anything the learner can simply read. Those are
     *   rendered as bold text with nothing attached: the word still stands
     *   out and still matches the definition below it, and the same sentence
     *   is not put on screen twice. A tooltip is a reminder of something
     *   taught earlier; it is not a second copy of what is already there.
     */
    function write(node, text, defined) {
      while (node.firstChild) { node.removeChild(node.firstChild); }

      var source = String(text === null || text === undefined ? "" : text);
      var alreadyShown = {};
      (defined || []).forEach(function (key) {
        alreadyShown[String(key).toLowerCase()] = true;
      });

      MARKER.lastIndex = 0;
      if (source.indexOf("[[") === -1) {
        node.textContent = source;
        return node;
      }

      var at = 0;
      var match;
      while ((match = MARKER.exec(source)) !== null) {
        var key = match[1];
        var shown = match[2] === undefined ? key : match[2];
        var entry = lookup(key);

        if (match.index > at) {
          node.appendChild(doc.createTextNode(source.slice(at, match.index)));
        }
        /* An unknown key is written as the plain word. A missing definition
           is a copy defect and is reported once; it must not take the
           sentence down with it. */
        if (!entry) {
          if (global.console && console.warn) {
            console.warn("term-tip: no definition for " + key);
          }
          node.appendChild(doc.createTextNode(shown));
        } else if (alreadyShown[key.toLowerCase()]) {
          var bold = doc.createElement("strong");
          bold.className = "term-named";
          bold.setAttribute("data-term", key);
          bold.textContent = shown;
          node.appendChild(bold);
        } else {
          node.appendChild(build(key, shown, entry, namespace));
        }
        at = match.index + match[0].length;
      }
      if (at < source.length) {
        node.appendChild(doc.createTextNode(source.slice(at)));
      }
      return node;
    }

    return {
      write: write,
      /** The keys this activity can define, for its own tests. */
      terms: function () { return Object.keys(glossary); }
    };
  }

  /** Strip the markers from a line, for anywhere that needs plain text —
      a live-region announcement, an exported artefact, a title attribute. */
  function plain(text) {
    return String(text === null || text === undefined ? "" : text)
      .replace(MARKER, function (whole, key, shown) {
        return shown === undefined ? key : shown;
      });
  }

  /* Escape anywhere, and a press outside, dismiss the open definition. WCAG
     1.4.13 asks for a dismissal that does not move focus, which the term's
     own keydown cannot provide once focus has gone elsewhere. Guarded,
     because the headless tests supply a document with no event target. */
  if (doc && typeof doc.addEventListener === "function") {
    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" || event.key === "Esc") { closeOpen(); }
    });
    doc.addEventListener("click", function (event) {
      if (!open_) { return; }
      var node = event.target;
      while (node) {
        if (node === open_.wrapper) { return; }
        node = node.parentNode;
      }
      closeOpen();
    });
  }

  global.TermTips = {
    forActivity: forActivity,
    plain: plain,
    marker: MARKER
  };
})(window);
