/* =========================================================================
   Progressive estate diagram — build fixture
   -------------------------------------------------------------------------
   Not teaching content. This exercises the pattern the technical-foundation
   activities need, so that the pattern is tested by something real before an
   activity depends on it:

     * an action adds a node, an edge and a table row in ONE call, so the
       picture and its text equivalent cannot drift apart;
     * the table is visible, not screen-reader-only, and scrolls rather than
       disappearing at narrow widths;
     * the estate facts come from the embedded APL_ESTATE, so the folder works
       when downloaded on its own;
     * reset returns it to empty, deterministically, every time;
     * nothing is looked up by id — the shell renames ids per instance so an
       activity can appear twice on one page.

   It teaches nothing, decides nothing, and scores nothing.
   ========================================================================= */

(function () {
  "use strict";

  /* The three systems this fixture offers, in the order the buttons sit.
     Real activities derive their order from the learner's path; a fixture
     does not need to. */
  var BUTTONS = [
    { hook: "add-web", id: "sys-web" },
    { hook: "add-orders", id: "sys-orders" },
    { hook: "add-pay", id: "sys-pay" }
  ];

  /* =======================================================================
     COPY — every learner-facing string in this fixture.
     ===================================================================== */

  var COPY = {
    ready: "Nothing added yet. Three buttons, each adding one system.",

    added: function (name, count) {
      return name + " added. " + count +
        (count === 1 ? " system" : " systems") + " on the diagram.";
    },

    alreadyThere: function (name) {
      return name + " is already on the diagram. Nothing changed.";
    },

    cleared: "Diagram cleared. Nothing has been added.",

    artefactLead:
      "A real activity would hand you a responsibility and dependency note " +
      "here. This one hands you the list you just built, so that the path is " +
      "proven end to end.",

    artefactNotReady:
      "Add at least one system first — an artefact should never be an empty " +
      "form.",

    artefactTitle: "Systems added",

    artefactNote:
      "A build fixture's output, not a discovery document. The ownership " +
      "facts behind it describe one fictional estate and nothing else."
  };

  /* =======================================================================
     Boot
     ===================================================================== */

  ActivityShell.attachAll('[data-activity="progressive-estate"]', function (shell) {

    var diagram = EstateDiagram.control(shell.$("[data-estate-diagram]"));
    var artefactLead = shell.$('[data-hook="artefact-lead"]');

    artefactLead.textContent = COPY.artefactLead;

    function label(id) {
      var system = diagram.system(id);
      return system ? system.name : id;
    }

    BUTTONS.forEach(function (entry) {
      var button = shell.$('[data-hook="' + entry.hook + '"]');
      if (!button) {
        return;
      }
      button.addEventListener("click", function () {
        // One call changes the picture and the table together. Focus is left
        // on the button the learner pressed; nothing moves under them.
        var changed = diagram.add(entry.id);
        shell.announce(
          changed
            ? COPY.added(label(entry.id), diagram.added().length)
            : COPY.alreadyThere(label(entry.id)),
          { immediate: true });
      });
    });

    /* --- The artefact -------------------------------------------------- */

    ArtefactExport.register(shell.root, function () {
      var added = diagram.added();
      if (added.length === 0) {
        return { ready: false, reason: COPY.artefactNotReady };
      }
      var lines = added.map(function (id, index) {
        var system = diagram.system(id) || {};
        return (index + 1) + ". " + (system.name || id) +
          " — " + (system.category || "unknown category") +
          ", " + (system.sourcing || "unknown sourcing");
      });
      return {
        ready: true,
        filename: "progressive-estate",
        markdown:
          "# " + COPY.artefactTitle + "\n\n" +
          lines.join("\n") + "\n\n" +
          "_" + COPY.artefactNote + "_\n"
      };
    });

    /* --- Reset ---------------------------------------------------------- */

    shell.onReset(function () {
      diagram.reset();
    });

    shell.reset({ silent: true });
    shell.announce(COPY.ready, { immediate: true });
  });
})();
