/* =========================================================================
   Architecture Practice Lab — artefact export
   -------------------------------------------------------------------------
   Hands the learner the thing they just made: a decision record, a capacity
   estimate with its assumptions, a blast-radius map, a seam analysis. As
   Markdown, so it pastes into a repository, a wiki, a ticket or a pull
   request without being reformatted first.

   This is the "EXPORT SOMETHING USEFUL" half of the product, and it is NOT
   the same thing as components/copy-activity.js. The two are opposites and
   must never share a code path:

     copy-activity.js   the ACTIVITY, with no learner state. Fetches a
                        committed artefact so a copy can never carry whatever
                        somebody happened to have clicked. For a trainer.
                        Stripped out of an exported copy.

     artefact-export.js the LEARNER'S WORK, with no activity. Built in the
                        browser at press time, because capturing that state
                        is the entire point. For the learner. TRAVELS INTO an
                        exported copy, because a learner meeting this
                        activity embedded in a course page needs it just as
                        much as one meeting it here.

   Markup contract:

       <div class="artefact" data-artefact-export>
         <button type="button" data-artefact-copy>Copy as Markdown</button>
         <button type="button" data-artefact-download>Download .md</button>
         <p class="artefact__note" data-artefact-note>…</p>
       </div>

   The activity supplies the content:

       ArtefactExport.register(shell.root, function () {
         if (!enoughDone()) {
           return { ready: false, reason: 'Record a decision on all four options first.' };
         }
         return {
           ready: true,
           filename: 'adr-cache-invalidation',
           markdown: '# Decision record\n\n…'
         };
       });

   The builder is called at PRESS time, never cached, so it always reflects
   the current state. Returning `ready: false` with a reason is the supported
   way to say "not yet" — the control stays visible and explains itself
   rather than being hidden, because a control that appears only once you
   have done the right thing cannot teach you what the right thing was.

   Nothing is uploaded. The Markdown is assembled in the tab and goes to the
   clipboard or to a local file. There is no network request in this file.

   ES5 and a global, for the same reason as the rest of the components: an
   activity folder opened over file:// cannot load modules.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;

  /** How long a confirmation stays before the label reverts. */
  var FEEDBACK_MS = 2600;

  /* Root element -> builder function. A WeakMap would be tidier; a plain
     array of pairs is used so this file keeps working in older browsers that
     an offline classroom machine may still be running. */
  var registrations = [];

  /**
   * Register the builder for one activity instance.
   * @param {Element} root     The activity root (shell.root).
   * @param {Function} builder Returns {ready, reason} or {ready, filename, markdown}.
   */
  function register(root, builder) {
    if (!root || typeof builder !== "function") { return; }
    for (var i = 0; i < registrations.length; i += 1) {
      if (registrations[i].root === root) {
        registrations[i].builder = builder;
        return;
      }
    }
    registrations.push({ root: root, builder: builder });
    initWithin(root);
  }

  function builderFor(node) {
    for (var i = 0; i < registrations.length; i += 1) {
      if (registrations[i].root.contains(node)) { return registrations[i].builder; }
    }
    return null;
  }

  /* -----------------------------------------------------------------------
     Clipboard
     -----------------------------------------------------------------------
     Two routes, because the modern one is not always available:

       * navigator.clipboard needs a secure context. https and localhost
         qualify; plain http from a LAN address does not, and neither does
         file:// — which is exactly how a downloaded activity folder is
         opened.
       * document.execCommand("copy") is deprecated but works everywhere
         current and has no secure-context requirement. It needs the text
         inside a selected, focused element, hence the temporary textarea.

     The textarea is positioned off-screen rather than hidden, because a
     display:none element cannot hold a selection.
     --------------------------------------------------------------------- */

  function writeToClipboard(text) {
    if (global.navigator && global.navigator.clipboard &&
        global.isSecureContext !== false) {
      return global.navigator.clipboard.writeText(text)
        .catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var area = doc.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.setAttribute("aria-hidden", "true");
      area.setAttribute("tabindex", "-1");
      area.style.cssText =
        "position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;";
      doc.body.appendChild(area);

      var previous = doc.activeElement;
      var ok = false;
      try {
        area.select();
        area.setSelectionRange(0, area.value.length);
        ok = doc.execCommand("copy");
      } catch (error) { ok = false; }
      area.remove();
      if (previous && typeof previous.focus === "function") { previous.focus(); }
      if (ok) { resolve(); } else { reject(new Error("Clipboard unavailable")); }
    });
  }

  /* -----------------------------------------------------------------------
     Download
     -----------------------------------------------------------------------
     A Blob and an object URL. Unlike the activity download — which is a
     plain <a href> to a committed file and needs no script at all — this one
     has to be built, because it does not exist until the learner makes it.
     --------------------------------------------------------------------- */

  function download(filename, text) {
    var blob = new global.Blob([text], { type: "text/markdown;charset=utf-8" });
    var url = global.URL.createObjectURL(blob);
    var link = doc.createElement("a");
    link.href = url;
    link.download = filename + ".md";
    link.style.display = "none";
    doc.body.appendChild(link);
    link.click();
    // Revoking immediately can cancel the download in some browsers.
    global.setTimeout(function () {
      link.remove();
      global.URL.revokeObjectURL(url);
    }, 4000);
  }

  /* -----------------------------------------------------------------------
     Wiring
     --------------------------------------------------------------------- */

  function initBlock(block) {
    if (block.hasAttribute("data-artefact-ready")) { return; }
    block.setAttribute("data-artefact-ready", "");

    var copyButton = block.querySelector("[data-artefact-copy]");
    var downloadButton = block.querySelector("[data-artefact-download]");
    var note = block.querySelector("[data-artefact-note]");
    var defaultNote = note ? note.textContent : "";
    var revertTimer = null;

    /* A polite live region of its own. The label on a button the reader has
       just pressed is announced inconsistently across screen readers, and
       both of these are discrete actions that deserve a reliable one. */
    var live = doc.createElement("p");
    live.className = "visually-hidden";
    live.setAttribute("role", "status");
    block.appendChild(live);

    function say(message, tone) {
      if (note) { note.textContent = message; }
      live.textContent = message;
      if (tone) { block.setAttribute("data-artefact-state", tone); }
      else { block.removeAttribute("data-artefact-state"); }
      if (revertTimer !== null) { global.clearTimeout(revertTimer); }
      revertTimer = global.setTimeout(function () {
        if (note) { note.textContent = defaultNote; }
        live.textContent = "";
        block.removeAttribute("data-artefact-state");
      }, FEEDBACK_MS);
    }

    /**
     * Ask the activity for the current artefact.
     * @returns {object|null} null when there is no builder or it is not ready
     */
    function build(button) {
      var builder = builderFor(button);
      if (!builder) {
        say("This activity has not been wired up to produce an artefact yet.", "error");
        return null;
      }
      var result;
      try {
        result = builder();
      } catch (error) {
        if (global.console && console.error) { console.error(error); }
        say("Something went wrong assembling the artefact.", "error");
        return null;
      }
      if (!result || result.ready === false) {
        say((result && result.reason) ||
          "There is nothing to export yet. Work through the activity first.", "pending");
        return null;
      }
      return result;
    }

    if (copyButton) {
      copyButton.addEventListener("click", function () {
        var artefact = build(copyButton);
        if (!artefact) { return; }
        writeToClipboard(artefact.markdown).then(function () {
          say("Copied as Markdown. Paste it into a repository, a wiki or a ticket.", "ok");
        }).catch(function () {
          say("This browser would not let the page copy for you. Use Download instead.", "error");
        });
      });
    }

    if (downloadButton) {
      downloadButton.addEventListener("click", function () {
        var artefact = build(downloadButton);
        if (!artefact) { return; }
        try {
          download(artefact.filename || "artefact", artefact.markdown);
          say("Saved as " + (artefact.filename || "artefact") + ".md.", "ok");
        } catch (error) {
          say("This browser would not save the file. Use Copy as Markdown instead.", "error");
        }
      });
    }
  }

  function initWithin(root) {
    var blocks = (root || doc).querySelectorAll("[data-artefact-export]");
    Array.prototype.forEach.call(blocks, initBlock);
  }

  function init() { initWithin(doc); }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.ArtefactExport = { register: register, init: init };
})(window);
