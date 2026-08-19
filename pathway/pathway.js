/* =========================================================================
   Architecture Practice Lab — the guided pathway
   -------------------------------------------------------------------------
   Drives pathway/index.html: one page, nine domain stages and the
   Architecture Studio, over one cumulative project.

   WHAT THIS FILE OWNS
     Navigation between stages, the progress list, the stage frame, and the
     controls that export, import and delete the project. The project itself
     belongs to components/project-store.js; the findings to
     components/architecture-coherence.js; the picture to
     components/architecture-canvas.js. This file wires them together and
     writes the words.

   STAGE APPLICATIONS ARE REGISTERED, NOT SWITCHED ON
     Each stage declares a `kind` in data/pathway.json, and an application is
     registered against that kind in APPLICATIONS below. A stage whose kind
     has no application says so plainly rather than rendering an empty box —
     the pathway is built stage by stage, and a half-built stage that looked
     finished would be worse than one that says what it is.

   NOTHING IS LOCKED
     Every stage is reachable from the progress list at any time, in any
     order. One of them is marked "Recommended next", which is a suggestion
     and reads as one. An experienced learner who wants to go straight to
     Identity is not the person this pathway needs to protect.

   NO innerHTML, ANYWHERE
     Every piece of learner text reaches the page through textContent. That
     is the whole of the defence, and it is why nothing typed into a project
     — or imported from a file — can become markup.

   ES5 and globals, like every script in this product: the page has to work
   opened straight from disk.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;
  var PATHWAY = global.APL_PATHWAY;

  /* -----------------------------------------------------------------------
     Learner-facing prose
     -----------------------------------------------------------------------
     All of it, in one place, so it can be read and revised as writing rather
     than found inside a render function. Same convention as every activity;
     see LEARNER_COPY_STYLE.md.
     --------------------------------------------------------------------- */

  var COPY = {
    introLead:
      "One fictional retailer, one piece of work, and nine stages. You learn " +
      "a method, apply it to the same architecture, and watch what an earlier " +
      "choice costs you three stages later.",

    howSteps: [
      "Learn one method in a Concept Lab. Each one is short and stands alone.",
      "Apply it to the Contoso Retail project on this page.",
      "See what changed, and where it now conflicts with something you said earlier.",
      "Finish in the Architecture Studio and export the Architecture Design Pack."
    ],

    storageStored:
      "Your project is stored in this browser, on this device, and nowhere " +
      "else. There is no account and no server: nothing is sent anywhere, " +
      "and no part of this page makes a network request.",
    storageSession:
      "Your project is being held on this page only, because this browser " +
      "will not let the page store anything. Everything works; nothing will " +
      "survive a reload. Export it before you leave.",

    progressLead:
      "Every stage is open. One is marked as the recommended next step, and " +
      "nothing stops you working in another order.",
    progressKey:
      "Applied means you have recorded something for that stage. Nothing is " +
      "marked right or wrong.",

    stateApplied: "Applied",
    stateNext: "Recommended next",
    stateOpen: "Not started",

    labsNote:
      "Short, self-contained, and none of them touches your project. Open " +
      "one in a new tab if you would rather not lose your place.",

    applyHeading: "Apply it to your architecture",
    applyHeadingStudio: "Your architecture, in one place",

    notBuilt: function (title) {
      return "The project work for " + title + " is not built yet. The labs " +
        "above are complete and can be worked through now.";
    },

    changedEmpty:
      "Nothing recorded for this stage yet. What you do above will appear here.",

    canvasLens: function (label, shows) {
      return "You are looking at the " + label.toLowerCase() + " view. " + shows;
    },
    canvasStudio:
      "The same architecture, seven ways. Switching the lens changes what is " +
      "written on each system and which connections are drawn, never where " +
      "anything is.",
    findingsHeading: "Worth looking at, here",
    findingsGood: "Nothing to review at this stage.",
    jumpTo: function (label) { return "Go to " + label; },

    projectLead:
      "Your project is yours. Take it away as a file, bring it back on " +
      "another machine, or delete it entirely.",
    projectTitleHint:
      "Optional, and it stays in this browser. There is no need to name a " +
      "real client, and please do not.",
    projectNoteIdle:
      "The file is the whole project: every driver, decision and placement, " +
      "as JSON.",
    exported: "Saved as architecture-project.json.",
    exportFailed:
      "This browser would not save the file. Copy the page's project from " +
      "the Studio instead.",
    imported: "Project opened. Everything on this page now reflects it.",
    deleteConfirm: "Delete this project",
    deleteAgain: "Press again to delete everything",
    deleted: "Project deleted. This is a fresh start on the same scenario.",

    goToStudio: "Go to the Architecture Studio",
    goPrevious: "Back to",
    goNext: "Next",
    goFirst: "Start with"
  };

  /* -----------------------------------------------------------------------
     Small DOM helpers
     --------------------------------------------------------------------- */

  var root = doc.querySelector("[data-pathway]");

  function $(selector, within) {
    return (within || root).querySelector(selector);
  }

  function hook(name, within) {
    return $('[data-hook="' + name + '"]', within);
  }

  function el(tag, className, textContent) {
    var node = doc.createElement(tag);
    if (className) { node.className = className; }
    if (textContent !== undefined && textContent !== null) {
      node.textContent = textContent;
    }
    return node;
  }

  function clear(node) {
    if (!node) { return; }
    while (node.firstChild) { node.removeChild(node.firstChild); }
  }

  function show(node, visible) {
    if (node) { node.hidden = !visible; }
  }

  /* -----------------------------------------------------------------------
     The stage list
     -----------------------------------------------------------------------
     The nine domain stages, in the taxonomy's order, and the Studio last.
     The Studio is not a tenth domain — it has no activities and no place in
     data/domains.json — so it is added here rather than pretending to be one.
     --------------------------------------------------------------------- */

  var STUDIO_ID = "studio";

  function stageList() {
    var stages = PATHWAY.stages.slice();
    stages.push({
      id: STUDIO_ID,
      domain: null,
      kind: "studio",
      name: PATHWAY.studio.title,
      shortName: PATHWAY.studio.title,
      title: PATHWAY.studio.title,
      lead: PATHWAY.studio.lead,
      produces: "",
      labs: [],
      lens: "context"
    });
    return stages;
  }

  var STAGES = stageList();

  function stageById(identifier) {
    for (var i = 0; i < STAGES.length; i += 1) {
      if (STAGES[i].id === identifier) { return STAGES[i]; }
    }
    return null;
  }

  function stageIndex(identifier) {
    for (var i = 0; i < STAGES.length; i += 1) {
      if (STAGES[i].id === identifier) { return i; }
    }
    return 0;
  }

  /* -----------------------------------------------------------------------
     Applications
     -----------------------------------------------------------------------
     One per stage `kind`. Each is
     {render: function (container, stage, ctx), changed: function (stage, ctx)}
     and returns nothing; `changed` returns the lines for "What changed in my
     architecture". They are registered at the foot of this file and by
     pathway/stages/*.js in later work.
     --------------------------------------------------------------------- */

  var APPLICATIONS = {};

  function register(kind, application) {
    APPLICATIONS[kind] = application;
  }

  /* -----------------------------------------------------------------------
     State
     --------------------------------------------------------------------- */

  var store = null;
  var current = STAGES[0].id;

  function state() { return store.state(); }

  function applied(stageId) {
    var list = state().progress.appliedStages || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i] === stageId) { return true; }
    }
    return false;
  }

  function markApplied(stageId) {
    if (applied(stageId)) { return; }
    store.update(function (project) {
      project.progress.appliedStages.push(stageId);
    }, "applied");
  }

  /** The first stage with nothing recorded. */
  function recommended() {
    for (var i = 0; i < STAGES.length; i += 1) {
      if (!applied(STAGES[i].id)) { return STAGES[i].id; }
    }
    return STUDIO_ID;
  }

  var announceTimer = null;

  function announce(message) {
    var live = hook("live");
    if (!live) { return; }
    if (announceTimer !== null) { global.clearTimeout(announceTimer); }
    announceTimer = global.setTimeout(function () {
      live.textContent = live.textContent === message
        ? message + "​" : message;
    }, 250);
  }

  /* -----------------------------------------------------------------------
     Rendering: the fixed parts
     --------------------------------------------------------------------- */

  function renderIntro() {
    hook("intro-lead").textContent = COPY.introLead;
    var steps = hook("how-steps");
    clear(steps);
    for (var i = 0; i < COPY.howSteps.length; i += 1) {
      steps.appendChild(el("li", null, COPY.howSteps[i]));
    }
    hook("progress-lead").textContent = COPY.progressLead;
    hook("progress-key").textContent = COPY.progressKey;
    hook("project-lead").textContent = COPY.projectLead;
    hook("project-title-hint").textContent = COPY.projectTitleHint;
    hook("project-note").textContent = COPY.projectNoteIdle;
    hook("delete-project").textContent = COPY.deleteConfirm;
  }

  function renderStorage() {
    hook("storage-note").textContent = store.mode === "local"
      ? COPY.storageStored : COPY.storageSession;
    hook("storage-mode").textContent = store.notice();
  }

  function renderProgress() {
    var list = hook("progress-list");
    clear(list);
    var next = recommended();

    for (var i = 0; i < STAGES.length; i += 1) {
      var stage = STAGES[i];
      var done = applied(stage.id);
      var isNext = !done && stage.id === next;

      var item = el("li", "pathway-progress__item");
      var button = el("button", "pathway-progress__button");
      button.type = "button";
      button.setAttribute("data-stage", stage.id);
      button.setAttribute("data-state",
        done ? "applied" : isNext ? "next" : "open");
      if (stage.id === current) {
        button.setAttribute("aria-current", "step");
      }

      /* The mark is decorative and hidden: the state is always written out
         in words beside it, so nothing here depends on a symbol or a
         colour being seen. */
      var mark = el("span", "pathway-progress__mark",
        done ? "✓" : isNext ? "→" : "·");
      mark.setAttribute("aria-hidden", "true");
      button.appendChild(mark);
      button.appendChild(el("span", "pathway-progress__name",
        stage.shortName || stage.title));
      button.appendChild(el("span", "pathway-progress__state",
        done ? COPY.stateApplied
          : isNext ? COPY.stateNext : COPY.stateOpen));

      item.appendChild(button);
      list.appendChild(item);
    }
  }

  function renderLabs(stage) {
    var block = hook("labs-block");
    var listNode = hook("labs-list");
    clear(listNode);

    /* The Studio teaches nothing new: it works on what has already been
       decided. A "Learn the method" heading over an empty list would be a
       section that exists to say it is empty. */
    if (!stage.labs || !stage.labs.length) {
      show(block, false);
      return;
    }

    hook("labs-note").textContent = COPY.labsNote;
    for (var i = 0; i < stage.labs.length; i += 1) {
      var lab = stage.labs[i];
      var item = el("li", "pathway-lab");
      if (lab.slug === stage.focusLab) {
        item.className += " pathway-lab--focus";
      }

      var link = el("a", "pathway-lab__title", lab.title);
      link.href = lab.href;
      var heading = el("h4", "pathway-lab__heading");
      heading.appendChild(link);
      item.appendChild(heading);

      var meta = el("p", "pathway-lab__meta");
      meta.appendChild(el("span", "pathway-lab__level", lab.difficulty));
      meta.appendChild(el("span", null, "About " + lab.minutes + " minutes"));
      meta.appendChild(el("span", null, "Produces: " + lab.artefact));
      if (lab.slug === stage.focusLab) {
        meta.appendChild(el("span", "pathway-lab__flag",
          "Closest to the work below"));
      }
      item.appendChild(meta);
      item.appendChild(el("p", "pathway-lab__summary", lab.summary));
      listNode.appendChild(item);
    }
    show(block, true);
  }

  function renderApply(stage) {
    var container = hook("apply");
    clear(container);
    hook("apply-heading").textContent = stage.id === STUDIO_ID
      ? COPY.applyHeadingStudio : COPY.applyHeading;

    var application = APPLICATIONS[stage.kind];
    if (!application) {
      var placeholder = el("div", "placeholder");
      placeholder.appendChild(el("h4", "placeholder__title", "Being built"));
      placeholder.appendChild(el("p", "prose", COPY.notBuilt(stage.title)));
      container.appendChild(placeholder);
      return;
    }
    application.render(container, stage, controller);
  }

  /* The canvas is created once and re-rendered, rather than rebuilt: it
     listens for resize, and a fresh control per stage change would stack a
     listener each time. */
  var canvas = null;
  var studioLens = PATHWAY.lenses[0].id;

  function lensById(identifier) {
    for (var i = 0; i < PATHWAY.lenses.length; i += 1) {
      if (PATHWAY.lenses[i].id === identifier) { return PATHWAY.lenses[i]; }
    }
    return PATHWAY.lenses[0];
  }

  function currentLens(stage) {
    return stage.id === STUDIO_ID ? studioLens : stage.lens;
  }

  function renderLensButtons(stage) {
    var list = hook("lens-list");
    clear(list);
    if (stage.id !== STUDIO_ID) {
      show(list, false);
      return;
    }
    for (var i = 0; i < PATHWAY.lenses.length; i += 1) {
      var lens = PATHWAY.lenses[i];
      var item = el("li");
      var button = el("button", "arch-lens", lens.label);
      button.type = "button";
      button.setAttribute("data-lens", lens.id);
      button.setAttribute("aria-pressed", lens.id === studioLens
        ? "true" : "false");
      item.appendChild(button);
      list.appendChild(item);
    }
    show(list, true);
  }

  function renderCanvas(stage) {
    if (!canvas) {
      canvas = global.ArchitectureCanvas.control($("[data-arch-canvas]"));
    }
    var lens = lensById(currentLens(stage));
    hook("canvas-lens").textContent = stage.id === STUDIO_ID
      ? COPY.canvasStudio : COPY.canvasLens(lens.label, lens.shows);
    renderLensButtons(stage);
    canvas.render(lens.id, state(), PATHWAY, {
      failure: controller.failure
    });
  }

  /**
   * The findings this stage is responsible for.
   *
   * A finding appears where the choice that raised it was made, not in a
   * report at the end: the tension between an early driver and a synchronous
   * connection belongs on the Integration stage, beside the connection.
   */
  function renderFindings(stage) {
    var block = hook("findings-block");
    var list = hook("findings-list");
    clear(list);

    var review = global.ArchitectureCoherence.review(state(), PATHWAY);
    controller.lastReview = review;

    var mine = stage.id === STUDIO_ID ? [] : review.ordered.filter(
      function (item) {
        return item.stage === stage.id && item.severity !== "good";
      });
    if (!mine.length) {
      show(block, false);
      return;
    }

    hook("findings-heading").textContent = COPY.findingsHeading;
    for (var i = 0; i < mine.length; i += 1) {
      list.appendChild(findingCard(mine[i], false));
    }
    show(block, true);
  }

  /**
   * One finding. The severity is a word before it is a colour, the choices
   * it rests on are listed, and the question is the last thing read.
   */
  function findingCard(item, withJump) {
    var card = el("li", "pathway-finding");
    card.setAttribute("data-severity", item.severity);
    card.appendChild(el("p", "pathway-finding__severity", item.severityLabel));
    card.appendChild(el("h5", "pathway-finding__title", item.title));
    card.appendChild(el("p", "pathway-finding__detail", item.detail));

    var reasons = item.because.filter(Boolean);
    if (reasons.length) {
      var why = el("ul", "pathway-finding__because");
      for (var i = 0; i < reasons.length; i += 1) {
        why.appendChild(el("li", null, reasons[i]));
      }
      card.appendChild(why);
    }
    if (item.question) {
      card.appendChild(el("p", "pathway-finding__question", item.question));
    }
    if (withJump) {
      var target = stageById(item.stage);
      if (target) {
        var jump = el("p", "pathway-finding__jump");
        var button = el("button", "button button--secondary",
          COPY.jumpTo(target.shortName || target.title));
        button.type = "button";
        button.setAttribute("data-stage", item.stage);
        jump.appendChild(button);
        card.appendChild(jump);
      }
    }
    return card;
  }

  function renderChanged(stage) {
    var summary = hook("changed-summary");
    var list = hook("changed-list");
    clear(list);

    var application = APPLICATIONS[stage.kind];
    var lines = application && application.changed
      ? application.changed(stage, controller) : [];

    /* The Studio's whole content IS what changed, so it has no separate
       section for it. */
    if (stage.id === STUDIO_ID) {
      show(hook("changed-block"), false);
      return;
    }
    if (!lines.length) {
      summary.textContent = COPY.changedEmpty;
      show(hook("changed-block"), true);
      return;
    }
    summary.textContent = lines.shift();
    for (var i = 0; i < lines.length; i += 1) {
      list.appendChild(el("li", null, lines[i]));
    }
    show(hook("changed-block"), true);
  }

  function renderMove(stage) {
    var at = stageIndex(stage.id);
    var previous = at > 0 ? STAGES[at - 1] : null;
    var next = at + 1 < STAGES.length ? STAGES[at + 1] : null;

    var back = hook("go-previous");
    var forward = hook("go-next");

    if (previous) {
      back.textContent = COPY.goPrevious + " " +
        (previous.shortName || previous.title);
      back.setAttribute("data-stage", previous.id);
      show(back, true);
    } else {
      show(back, false);
    }

    if (next) {
      forward.textContent = COPY.goNext + ": " +
        (next.shortName || next.title);
      forward.setAttribute("data-stage", next.id);
      show(forward, true);
    } else {
      show(forward, false);
    }
  }

  function renderStage(options) {
    var stage = stageById(current) || STAGES[0];
    var settings = options || {};

    hook("stage-eyebrow").textContent = stage.domain
      ? stage.name : PATHWAY.scenario.title;
    hook("stage-heading").textContent = stage.title;
    hook("stage-lead").textContent = stage.lead;
    hook("stage-produces").textContent = stage.produces || "";

    var section = hook("stage");
    section.setAttribute("data-stage", stage.id);
    if (stage.domain) {
      section.className = "section domain--" + stage.domain;
    } else {
      section.className = "section";
    }

    renderLabs(stage);
    renderApply(stage);
    renderCanvas(stage);
    renderChanged(stage);
    renderFindings(stage);
    renderMove(stage);
    renderProgress();

    if (settings.moveFocus) {
      hook("stage-heading").focus();
    }
  }

  /** Redraw the stage's own work and everything derived from it. */
  function refresh(options) {
    var settings = options || {};
    var stage = stageById(current);
    if (settings.full) {
      renderStage({ moveFocus: false });
    } else {
      var application = APPLICATIONS[stage.kind];
      if (application && application.update) {
        application.update(stage, controller);
      }
      renderCanvas(stage);
      renderChanged(stage);
      renderFindings(stage);
      renderProgress();
    }
    renderStorage();
  }

  function goTo(stageId, options) {
    if (!stageById(stageId)) { return; }
    current = stageId;
    if (global.history && global.history.replaceState) {
      global.history.replaceState(null, "", "#" + stageId);
    } else {
      global.location.hash = stageId;
    }
    renderStage({ moveFocus: !(options && options.quiet) });
  }

  /* -----------------------------------------------------------------------
     The project controls
     --------------------------------------------------------------------- */

  function download(filename, contents, type) {
    var blob = new global.Blob([contents], {
      type: (type || "application/json") + ";charset=utf-8"
    });
    var url = global.URL.createObjectURL(blob);
    var link = doc.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    doc.body.appendChild(link);
    link.click();
    global.setTimeout(function () {
      link.remove();
      global.URL.revokeObjectURL(url);
    }, 4000);
  }

  function wireProject() {
    var title = hook("project-title");
    title.value = state().project.title;
    title.addEventListener("input", function () {
      store.update(function (project) {
        project.project.title = global.ProjectStore.line(title.value, 90);
      }, "title");
      renderStorage();
    });

    hook("export-project").addEventListener("click", function () {
      var note = hook("project-note");
      try {
        download("architecture-project.json", store.exportJSON());
        note.textContent = COPY.exported;
      } catch (error) {
        note.textContent = COPY.exportFailed;
      }
    });

    var importRow = hook("import-row");
    var file = hook("import-file");

    hook("import-project").addEventListener("click", function () {
      show(importRow, true);
      file.focus();
    });

    file.addEventListener("change", function () {
      var chosen = file.files && file.files[0];
      var note = hook("project-note");
      if (!chosen) { return; }
      var reader = new global.FileReader();
      reader.onload = function () {
        var result = store.importJSON(reader.result);
        note.textContent = result.ok ? COPY.imported : result.reason;
        file.value = "";
        if (result.ok) {
          show(importRow, false);
          title.value = state().project.title;
          renderStage({ moveFocus: false });
          announce(COPY.imported);
        }
      };
      reader.onerror = function () {
        note.textContent = global.ProjectStore.MESSAGES.notAProject;
      };
      reader.readAsText(chosen);
    });

    /* Two presses with a changed label, rather than a dialog: a modal would
       trap events in an embedded copy, and this is reversible by walking
       away from it. */
    var remove = hook("delete-project");
    var armed = false;
    remove.addEventListener("click", function () {
      if (!armed) {
        armed = true;
        remove.textContent = COPY.deleteAgain;
        remove.setAttribute("data-armed", "");
        return;
      }
      armed = false;
      remove.textContent = COPY.deleteConfirm;
      remove.removeAttribute("data-armed");
      store.reset();
      title.value = "";
      current = STAGES[0].id;
      hook("project-note").textContent = COPY.deleted;
      renderStage({ moveFocus: false });
      announce(COPY.deleted);
    });
    remove.addEventListener("blur", function () {
      if (!armed) { return; }
      armed = false;
      remove.textContent = COPY.deleteConfirm;
      remove.removeAttribute("data-armed");
    });
  }

  /* -----------------------------------------------------------------------
     What the applications are handed
     --------------------------------------------------------------------- */

  var controller = {
    pathway: PATHWAY,
    scenario: PATHWAY.scenario,
    estate: PATHWAY.estate,
    el: el,
    clear: clear,
    show: show,
    hook: hook,
    announce: announce,
    state: state,
    store: function () { return store; },
    update: function (change, reason) {
      store.update(change, reason);
      refresh({});
    },
    markApplied: markApplied,
    goTo: goTo,
    refresh: refresh,
    register: register,
    findingCard: findingCard,
    /** The last review this page computed, for an application that lists it. */
    lastReview: null,
    /** Which failure scenario the reliability lens is showing, if any. */
    failure: null,
    lens: function (identifier) {
      if (identifier) { studioLens = lensById(identifier).id; }
      return studioLens;
    },
    lenses: PATHWAY.lenses,
    studioId: STUDIO_ID,
    stages: function () { return STAGES; },
    stageById: stageById,
    COPY: COPY
  };

  /* -----------------------------------------------------------------------
     Boot
     --------------------------------------------------------------------- */

  function wireNavigation() {
    root.addEventListener("click", function (event) {
      var lensButton = event.target;
      while (lensButton && lensButton !== root) {
        if (lensButton.getAttribute &&
            lensButton.getAttribute("data-lens")) {
          event.preventDefault();
          studioLens = lensButton.getAttribute("data-lens");
          renderCanvas(stageById(current));
          announce(lensById(studioLens).label + " view. " +
            lensById(studioLens).shows);
          return;
        }
        lensButton = lensButton.parentNode;
      }

      var target = event.target;
      while (target && target !== root && !target.getAttribute) {
        target = target.parentNode;
      }
      while (target && target !== root) {
        var stageId = target.getAttribute("data-stage");
        if (stageId && target.tagName === "BUTTON") {
          event.preventDefault();
          goTo(stageId);
          return;
        }
        target = target.parentNode;
      }
    });
  }

  function openingStage() {
    var hash = (global.location.hash || "").replace(/^#/, "");
    if (hash && stageById(hash)) { return hash; }
    return recommended();
  }

  function init() {
    if (!root || !PATHWAY) { return; }
    store = global.ProjectStore.open({ scenarioId: PATHWAY.scenario.id });
    store.load();

    renderIntro();
    renderStorage();
    wireProject();
    wireNavigation();

    current = openingStage();
    renderStage({ moveFocus: false });

    global.addEventListener("hashchange", function () {
      var hash = (global.location.hash || "").replace(/^#/, "");
      if (hash && stageById(hash) && hash !== current) {
        goTo(hash);
      }
    });
  }

  /* Exposed so stage applications registered from another file can be added
     before or after this one has run. */
  global.Pathway = {
    register: register,
    controller: function () { return controller; },
    COPY: COPY
  };

  /* DOMContentLoaded, not readyState === "loading".
     -----------------------------------------------------------------------
     This script is deferred, so by the time it runs the document has been
     parsed and readyState is already "interactive" — but DOMContentLoaded
     has NOT fired, and the deferred scripts after this one have not run.
     Booting here would render the first stage before pathway/stages.js had
     registered a single application, and every stage would say it was still
     being built. Found in a browser; the symptom was a placeholder on a
     stage whose application was demonstrably loaded. */
  if (doc.readyState === "complete") {
    init();
  } else {
    doc.addEventListener("DOMContentLoaded", init);
  }
})(window);
