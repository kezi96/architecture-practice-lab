/* =========================================================================
   What are we actually solving? — behaviour
   -------------------------------------------------------------------------
   Every learner-facing sentence, and the whole scenario, is in copy.js. This
   file contains the state machine and the rendering and no prose of its own.

   THE STATE MODEL
   ---------------
   Deliberately small. Three sets and two maps:

       known    fact ids established by questions already asked
       asked    question ids, in order
       sorted   classification id -> the option chosen
       own      the learner's own-work fields

   A question is available when every id in its `requires` is in `known`.
   That is the entire branching mechanism — there is no tree, no scripting
   language and no interpreter, because thirteen questions do not need one.
   If a later prototype needs more, it can earn it.

   The frame is DERIVED from `known` on every render rather than mutated as
   things happen. That is what makes reset trivially correct and what makes
   the "why did this change?" note attachable to a row rather than to an
   event.

   Each row therefore carries the fact that produced its current wording, and
   what it said before that fact arrived. The disclosure is assembled from
   those two things plus the explanation in copy.js, so it reports the
   transition that actually happened on this path rather than a fixed
   sentence — and a row with no transition behind it has no disclosure at all.

   THE OPENING JUDGEMENT
   ---------------------
   `committed` is the learner's answer to the gate, and the gate is the only
   route into the workspace. There is no skip: everything below the gate is
   the evidence, and evidence reached without a position to hold it against
   is a document being read in order rather than a problem changing shape.

   It is kept, not scored:
   once the frame has changed enough, it is quoted back beside the debrief so
   the reveal corrects a position the learner took rather than one they
   watched somebody else take. Nothing branches on it, and it never reaches
   the artefact — it is a judgement about the fictional case.

   OWN WORK IS NOT PART OF THE CASE
   --------------------------------
   `own` deliberately sits outside everything the shell's reset touches.
   Resetting the case must never delete something the learner typed about
   their own job; that has its own clearing control, with its own
   confirmation.
   ========================================================================= */

(function () {
  "use strict";

  var SLUG = "what-are-we-actually-solving";
  var COPY = (window.APL_COPY || {})[SLUG];
  if (!COPY) { return; }

  /** How long the "press again" state on Clear my notes stays armed. */
  var CONFIRM_MS = 4000;

  ActivityShell.attachAll('[data-activity="' + SLUG + '"]', function (shell) {

    /* --- Elements ------------------------------------------------------- */

    var gateForm = shell.$('[data-hook="gate-form"]');
    var gateError = shell.$('[data-hook="gate-error"]');
    var gateFeedback = shell.$('[data-hook="gate-feedback"]');

    var workspace = shell.$('[data-hook="workspace"]');
    var workspaceHeading = shell.$('[data-hook="workspace"] h2');
    var questionGroups = shell.$('[data-hook="question-groups"]');
    var frameHeading = shell.$('[data-hook="frame-heading"]');
    var frameRows = shell.$('[data-hook="frame-rows"]');
    var checkList = shell.$('[data-hook="check-list"]');

    var sorter = shell.$('[data-hook="sorter"]');
    var sorterItems = shell.$('[data-hook="sorter-items"]');

    var own = shell.$('[data-hook="own"]');
    var ownLocked = shell.$('[data-hook="own-locked"]');
    var ownBody = shell.$('[data-hook="own-body"]');
    var ownOpen = shell.$('[data-hook="own-open"]');
    var ownHeading = shell.$('[data-hook="own-heading"]');
    var ownLead = shell.$('[data-hook="own-lead"]');
    var ownNote = shell.$('[data-hook="own-note"]');
    var ownFields = shell.$('[data-hook="own-fields"]');
    var ownClear = shell.$('[data-hook="own-clear"]');
    var suggestLegend = shell.$('[data-hook="suggest-legend"]');
    var suggestNote = shell.$('[data-hook="suggest-note"]');
    var suggestions = shell.$('[data-hook="suggestions"]');

    var artefactTitle = shell.$('[data-hook="artefact-title"]');
    var artefactLead = shell.$('[data-hook="artefact-lead"]');
    var artefactNote = shell.$('[data-artefact-note]');
    var debrief = shell.$('[data-hook="debrief"]');
    var debriefSections = shell.$('[data-hook="debrief-sections"]');
    var debriefLimits = shell.$('[data-hook="debrief-limits"]');
    var recall = shell.$('[data-hook="recall"]');
    var recallHeading = shell.$('[data-hook="recall-heading"]');
    var recallChoice = shell.$('[data-hook="recall-choice"]');
    var recallNote = shell.$('[data-hook="recall-note"]');

    /* --- State ---------------------------------------------------------- */

    var known = {};
    var asked = [];
    var sorted = {};
    var committed = null;     // {value, label} from the gate, or null
    var ownValues = {};       // survives a case reset, on purpose
    var ownOpened = false;
    var lastRowLines = {};      // row id -> last rendered content
    var confirmTimer = null;

    /* fact id -> the question that establishes it. Built from the same list
       the learner presses, so the disclosure can name what was asked without
       a second copy of the wording to keep in step. */
    var revealedBy = {};
    COPY.questions.forEach(function (question) {
      revealedBy[question.reveals] = question.ask;
    });

    function knows(id) { return known[id] === true; }

    function available(question) {
      if (!question.requires) { return true; }
      for (var i = 0; i < question.requires.length; i += 1) {
        if (!knows(question.requires[i])) { return false; }
      }
      return true;
    }

    function checkMet(item) { return knows(item.when); }

    function allChecksMet() {
      return COPY.checks.items.every(checkMet);
    }

    /* --- Small DOM helpers ---------------------------------------------- */

    function make(tag, className, text) {
      var node = document.createElement(tag);
      if (className) { node.className = className; }
      if (text !== undefined) { node.textContent = text; }
      return node;
    }

    function clear(node) {
      while (node.firstChild) { node.removeChild(node.firstChild); }
    }

    function quote(text) { return "“" + text + "”"; }

    /** Collapse the whitespace in markup-authored text, e.g. a radio label. */
    function tidy(text) { return String(text || "").replace(/\s+/g, " ").trim(); }

    /* --- The frame ------------------------------------------------------
       Derived from `known` every time. Returns a list of plain descriptors
       so that rendering and the change-detection signature read from the
       same source. */

    function frameModel() {
      var rows = [];
      var naive = asked.length === 0;

      rows.push({
        id: "request",
        label: COPY.frame.request.label,
        text: COPY.frame.request.text,
        stated: true
      });

      COPY.frame.rows.forEach(function (row) {
        if (!knows(row.when)) { return; }
        /* `cause` is the fact that produced the wording now on screen, and
           `before` is what the row said before that fact arrived. Both are
           recomputed from `known`, so they describe this learner's path
           rather than the order the data happens to be written in. */
        var text = row.text;
        var why = row.why;
        var cause = row.when;
        var before = null;
        (row.upgrades || []).forEach(function (upgrade) {
          if (knows(upgrade.when)) {
            before = text;
            text = upgrade.text;
            why = upgrade.why;
            cause = upgrade.when;
          }
        });
        if (row.also && knows(row.also)) {
          before = text;
          text = row.alsoText;
          why = row.alsoWhy;
          cause = row.also;
        }
        rows.push({
          id: row.id, label: row.label, text: text,
          why: why, cause: cause, before: before
        });
      });

      var solution = {
        id: "solution",
        label: COPY.frame.solution.label,
        qualifier: COPY.frame.solution.qualifier,
        text: COPY.frame.solution.text,
        solution: true
      };
      COPY.frame.solution.stages.forEach(function (stage) {
        if (knows(stage.when)) {
          /* The solution row is identified by its label — Requirement, then
             Proposed solution, then One possible response — so what it used
             to be is the label rather than the sentence under it. */
          solution.beforeLabel = solution.label + " — " + solution.qualifier;
          solution.label = stage.label;
          solution.qualifier = stage.qualifier;
          solution.text = stage.text;
          solution.why = stage.why;
          solution.cause = stage.when;
        }
      });
      rows.push(solution);

      return { rows: rows, naive: naive };
    }

    function renderFrame() {
      var model = frameModel();
      clear(frameRows);
      frameRows.setAttribute("data-naive", model.naive ? "yes" : "no");
      frameHeading.textContent = COPY.frame.heading;

      model.rows.forEach(function (row, index) {
        var item = make("div", "frame__row");
        item.setAttribute("data-row", row.id);
        if (row.solution) { item.setAttribute("data-solution", ""); }

        var label = make("p", "frame__label", row.label);
        if (row.qualifier) {
          label.appendChild(make("span", "frame__qualifier", " — " + row.qualifier));
        }
        item.appendChild(label);
        item.appendChild(make("p", "frame__text", row.text));

        /* The disclosure exists only where a transition actually happened,
           and it reports that transition: what was asked, what the row said
           before, and why the two differ. The first two are derived from the
           learner's own path; only the third is written down in advance. */
        if (row.why) {
          var why = make("details", "frame__why");
          why.appendChild(make("summary", null, COPY.frame.whyLabel));
          if (revealedBy[row.cause]) {
            /* The question is set apart rather than quoted: two of them
               contain quotation marks of their own, and nesting the two
               kinds is unreadable. What the row said before has no such
               problem and keeps its quotes. */
            var cause = make("p", "frame__cause", COPY.frame.whyAsked + " ");
            cause.appendChild(make("span", "frame__asked", revealedBy[row.cause]));
            why.appendChild(cause);
          }
          if (row.beforeLabel) {
            why.appendChild(make("p", "frame__before",
              COPY.frame.whyBeforeLabel + " " + quote(row.beforeLabel)));
          } else if (row.before) {
            why.appendChild(make("p", "frame__before",
              COPY.frame.whyBefore + " " + quote(row.before)));
          }
          why.appendChild(make("p", null, row.why));
          item.appendChild(why);
        }
        frameRows.appendChild(item);

        /* The connector only exists while the brief is still being taken at
           face value: problem, therefore solution. The moment discovery puts
           anything between the two, the arrow is no longer true and goes. */
        if (model.naive && index === 0) {
          var link = make("p", "frame__link");
          link.setAttribute("aria-hidden", "true");
          link.textContent = "↓";
          frameRows.appendChild(link);
        }
      });

      if (model.naive) {
        frameRows.appendChild(make("p", "frame__note", COPY.frame.naiveNote));
      }

      /* Which rows are new or rewritten since the last render. That is what
         gets announced, so the live region names the change rather than
         repeating that there was one. */
      var moved = [];
      model.rows.forEach(function (r) {
        var line = r.id + "|" + r.label + "|" + r.text;
        if (lastRowLines[r.id] !== line) { moved.push(r.label); }
        lastRowLines[r.id] = line;
      });
      return moved;
    }

    /* --- Checks --------------------------------------------------------- */

    function renderChecks() {
      clear(checkList);
      COPY.checks.items.forEach(function (item) {
        var met = checkMet(item);
        var li = make("li", null,
          item.text + " " + (met ? COPY.checks.met : COPY.checks.notYet));
        li.setAttribute("data-met", met ? "yes" : "no");
        checkList.appendChild(li);
      });
      if (allChecksMet()) {
        checkList.appendChild(make("li", "goal__complete", COPY.checks.complete));
      }
    }

    /* --- Questions ------------------------------------------------------ */

    function renderQuestions() {
      clear(questionGroups);
      var groups = [];
      COPY.questions.forEach(function (question) {
        if (groups.indexOf(question.group) === -1) { groups.push(question.group); }
      });

      groups.forEach(function (groupName) {
        var wrap = make("div", "qgroup");
        wrap.appendChild(make("h5", "qgroup__name", groupName));
        var list = make("ul", "qlist");

        COPY.questions.forEach(function (question) {
          if (question.group !== groupName) { return; }
          var li = make("li", "qlist__item");

          if (asked.indexOf(question.id) !== -1) {
            li.setAttribute("data-state", "asked");
            li.appendChild(make("p", "qlist__asked", question.ask));
            var answer = make("div", "qlist__answer");
            answer.setAttribute("tabindex", "-1");
            answer.setAttribute("data-answer", question.id);
            answer.appendChild(make("p", null, question.answer));
            li.appendChild(answer);
          } else if (available(question)) {
            var button = make("button", "qlist__ask", question.ask);
            button.type = "button";
            button.addEventListener("click", function () { ask(question); });
            li.appendChild(button);
          } else {
            li.setAttribute("data-state", "locked");
            var locked = make("p", "qlist__locked", question.ask);
            li.appendChild(locked);
            li.appendChild(make("p", "qlist__reason", question.locked));
          }

          list.appendChild(li);
        });

        wrap.appendChild(list);
        questionGroups.appendChild(wrap);
      });
    }

    function ask(question) {
      if (asked.indexOf(question.id) !== -1) { return; }
      asked.push(question.id);
      known[question.reveals] = true;

      renderQuestions();
      var moved = renderFrame();
      renderChecks();
      renderSorter();
      var opened = maybeUnlockOwn();
      var appeared = renderDebrief();

      /* The answer takes focus, so it is read where it appeared. The live
         region is reserved for the consequence — otherwise every question
         would announce a paragraph and then the thing that actually
         mattered. One announcement per press, the largest thing first. */
      var landed = shell.$('[data-answer="' + question.id + '"]');
      if (landed) { landed.focus(); }
      if (opened) { shell.announce(COPY.ui.unlocked, { immediate: true }); }
      else if (appeared) { shell.announce(COPY.ui.debriefOpen, { immediate: true }); }
      else if (moved.length) { shell.announce(COPY.ui.frameChanged(moved)); }
    }

    /* --- Classification ---------------------------------------------------
       Nothing here is marked. There is no answer key, no comparison against
       one, and no right or wrong tone, because these five statements are the
       kind that are frequently two things at once and a page that graded
       them would be teaching that they are not.

       What a choice produces instead is the consequence of having made it —
       what calling something a constraint commits you to, and the question
       that commitment now obliges you to ask — followed by an observation
       about the statement itself, which is the same whichever category was
       chosen. The learner puts the two together. That is the work, and it is
       the same work the frame is doing above.
       ------------------------------------------------------------------- */

    function renderSorter() {
      var live = COPY.classify.items.filter(function (item) {
        return knows(item.when);
      });
      sorter.hidden = live.length === 0;
      clear(sorterItems);

      live.forEach(function (item) {
        var wrap = make("div", "sort-item");
        wrap.appendChild(make("p", "sort-item__statement", item.statement));

        var label = make("label", "sort-item__label", COPY.classify.legend);
        var select = document.createElement("select");
        select.id = shell.namespace + "-sort-" + item.id;   // see renderOwnFields
        label.setAttribute("for", select.id);

        var blank = make("option", null, COPY.classify.prompt);
        blank.value = "";
        select.appendChild(blank);
        COPY.classify.options.forEach(function (option) {
          var node = make("option", null, option.label);
          node.value = option.value;
          select.appendChild(node);
        });
        select.value = sorted[item.id] || "";

        var response = make("div", "sort-item__response");

        /** @returns {string} what was said, for the live region. */
        function respond() {
          clear(response);
          if (!select.value) {
            response.removeAttribute("data-answered");
            return "";
          }
          var consequence = COPY.classify.consequences[select.value];
          response.appendChild(make("p", "sort-item__consequence", consequence));
          response.appendChild(make("p", "sort-item__note", item.note));
          response.setAttribute("data-answered", "");
          return consequence + " " + item.note;
        }

        /* The response sits after the select in the DOM, so a screen-reader
           user who has just changed it would not hear the response without
           this. It is short, and it is the whole of what appeared, so it is
           announced whole rather than summarised. */
        select.addEventListener("change", function () {
          sorted[item.id] = select.value;
          var said = respond();
          if (said) { shell.announce(said, { immediate: true }); }
        });
        respond();

        wrap.appendChild(label);
        wrap.appendChild(select);
        wrap.appendChild(response);
        sorterItems.appendChild(wrap);
      });
    }

    /* --- Own work -------------------------------------------------------- */

    function renderOwnFields() {
      clear(ownFields);
      COPY.own.fields.forEach(function (field) {
        var wrap = make("div", "own-field");
        var area = document.createElement("textarea");
        /* Any id CREATED AT RUNTIME has to carry the namespace itself. The
           shell rewrites the ids present in the markup when it attaches, and
           this element did not exist then — so without the prefix two copies
           of this activity on one page would both mint "own-request", and the
           second copy's label would point at the first copy's textarea. */
        area.id = shell.namespace + "-own-" + field.id;
        area.rows = field.list ? 4 : 3;
        if (field.placeholder) { area.placeholder = field.placeholder; }
        area.value = ownValues[field.id] || "";

        var label = make("label", "own-field__label", field.label);
        label.setAttribute("for", area.id);
        var hint = make("p", "own-field__hint", field.hint);
        hint.id = area.id + "-hint";
        area.setAttribute("aria-describedby", hint.id);

        area.addEventListener("input", function () {
          ownValues[field.id] = area.value;
          renderSuggestions();
        });

        wrap.appendChild(label);
        wrap.appendChild(hint);
        wrap.appendChild(area);
        ownFields.appendChild(wrap);
      });
    }

    function filled(id) {
      return String(ownValues[id] || "").trim().length > 0;
    }

    /* The gaps in the frame are the next questions. That is the method the
       learner has just used, applied to their own material, rather than a
       form with a submit button. */
    function renderSuggestions() {
      clear(suggestions);
      COPY.own.fields.forEach(function (field) {
        if (field.id === "request") { return; }
        if (filled(field.id)) { return; }
        var text = COPY.own.suggestions[field.id];
        if (text) { suggestions.appendChild(make("li", null, text)); }
      });
      suggestions.appendChild(make("li", "suggestions__always", COPY.own.always));
    }

    /** @returns {boolean} true if this call is what opened it. */
    function maybeUnlockOwn() {
      if (ownOpened || !allChecksMet()) { return false; }
      openOwn();
      return true;
    }

    function openOwn() {
      if (ownOpened) { return; }
      ownOpened = true;
      ownLocked.hidden = true;
      ownBody.hidden = false;
      ownNote.textContent = COPY.own.unlockedNote;
      renderSuggestions();
    }

    ownOpen.addEventListener("click", function () {
      openOwn();
      if (ownHeading) { ownHeading.focus(); }
      shell.announce(COPY.ui.ownUnlocked, { immediate: true });
    });

    /* --- The debrief, and the opening judgement --------------------------
       The debrief belongs to the fictional case, so it appears when the case
       has been discovered and goes away when the case is reset. Own-work
       notes, which do not belong to the case, stay either way.

       Its prose is WRITTEN INTO the document here rather than hidden in the
       markup. What the case means is what the learner is here to arrive at,
       and a page that carries the answer in its source has handed it to
       anybody willing to look before asking. Hiding a section is a display
       decision; not writing it yet is the honest version.

       The recall is the other end of the gate. It quotes what the learner
       committed to before any of this was visible and asks them to look at
       the frame again; it does not tell them whether the commitment was a
       good one, because all three answers were defensible when they made it.

       @returns {boolean} true if this call is what revealed the debrief. */

    function renderDebrief() {
      var done = allChecksMet();
      var appearing = done && debrief.hidden;
      debrief.hidden = !done;

      clear(debriefSections);
      clear(debriefLimits);
      if (!done) {
        recall.hidden = true;
        return false;
      }

      COPY.debrief.sections.forEach(function (part) {
        debriefSections.appendChild(make("h3", null, part.heading));
        debriefSections.appendChild(make("p", null, part.body));
      });
      if (COPY.debrief.close) {
        var close = make("p", "debrief__close");
        close.appendChild(make("strong", null, COPY.debrief.close));
        debriefSections.appendChild(close);
      }
      COPY.debrief.limits.forEach(function (limit) {
        var item = make("li");
        item.appendChild(make("strong", null, limit.lead));
        item.appendChild(document.createTextNode(" " + limit.body));
        debriefLimits.appendChild(item);
      });

      /* `committed` is set by the only route into the workspace, so this is
         always true here. The guard is there so that a future change which
         opened the workspace some other way would show no recall rather than
         invent one. */
      if (committed) {
        recallHeading.textContent = COPY.gate.recall.heading;
        recallChoice.textContent = quote(committed.label);
        recallNote.textContent = COPY.gate.answers[committed.value].recall;
        recall.hidden = false;
      }
      return appearing;
    }

    function armClear() {
      if (confirmTimer !== null) {
        window.clearTimeout(confirmTimer);
        confirmTimer = null;
        ownClear.textContent = COPY.own.clear;
        ownClear.removeAttribute("data-armed");
        shell.announce(COPY.own.clearAborted, { immediate: true });
        return;
      }
      ownClear.textContent = COPY.own.clearConfirm;
      ownClear.setAttribute("data-armed", "");
      confirmTimer = window.setTimeout(function () {
        confirmTimer = null;
        ownClear.textContent = COPY.own.clear;
        ownClear.removeAttribute("data-armed");
      }, CONFIRM_MS);
    }

    /* Two presses, never a dialog. A confirm() would block every subsequent
       event in an embedded copy, and a single press would throw away
       something the learner wrote about their own job. */
    ownClear.addEventListener("click", function () {
      if (confirmTimer === null) { armClear(); return; }
      window.clearTimeout(confirmTimer);
      confirmTimer = null;
      ownClear.textContent = COPY.own.clear;
      ownClear.removeAttribute("data-armed");
      ownValues = {};
      renderOwnFields();
      renderSuggestions();
      shell.announce(COPY.own.cleared, { immediate: true });
    });

    /* --- The artefact ---------------------------------------------------- */

    function lines(value) {
      return String(value || "").split("\n")
        .map(function (line) { return line.trim(); })
        .filter(function (line) { return line.length > 0; });
    }

    function section(heading, body) {
      return "## " + heading + "\n\n" + body + "\n\n";
    }

    function buildArtefact() {
      var out = "# " + COPY.artefact.heading + "\n\n";

      COPY.own.fields.forEach(function (field) {
        var value = ownValues[field.id];
        var body;
        if (!String(value || "").trim()) {
          body = COPY.artefact.empty;
        } else if (field.list) {
          body = lines(value).map(function (line) { return "- " + line; }).join("\n");
        } else {
          body = String(value).trim();
        }
        out += section(field.artefact, body);
      });

      var open = [];
      COPY.own.fields.forEach(function (field) {
        if (field.id === "request" || filled(field.id)) { return; }
        var text = COPY.own.suggestions[field.id];
        if (text) { open.push("- " + text); }
      });
      open.push("- " + COPY.own.always);
      out += section(COPY.artefact.nextSection, open.join("\n"));

      out += "---\n\n" + COPY.artefact.footer + "\n";
      return out;
    }

    ArtefactExport.register(shell.root, function () {
      if (!filled("request") || !filled("problem")) {
        return { ready: false, reason: COPY.artefact.notReady };
      }
      return {
        ready: true,
        filename: "discovery-problem-framing-note",
        markdown: buildArtefact()
      };
    });

    /* --- Need a hand? ----------------------------------------------------
       Deterministic: the same state always returns the same steps. Nothing
       here clicks anything, sorts anything, or says what will be found. */

    LearnerHelp.provide(shell.root, function () {
      if (allChecksMet()) { return COPY.guide.done; }
      if (!knows("f-symptom")) { return COPY.guide.start; }
      if (!knows("f-numbers")) { return COPY.guide.measured; }
      if (!knows("f-pricing")) { return COPY.guide.caused; }
      if (!knows("f-k8s")) { return COPY.guide.separated; }
      return COPY.guide.unknown;
    });

    /* --- The gate --------------------------------------------------------- */

    function feedback(container, response, tone) {
      clear(container);
      container.setAttribute("data-tone", tone);
      var paragraph = make("p");
      paragraph.appendChild(make("strong", "feedback__verdict", response.verdict));
      paragraph.appendChild(document.createTextNode(" " + response.body));
      container.appendChild(paragraph);
      container.hidden = false;
    }

    function lockGate() {
      shell.$$("input, button", gateForm).forEach(function (control) {
        control.disabled = true;
      });
    }

    function openWorkspace() {
      workspace.hidden = false;
      own.hidden = false;
      renderQuestions();
      renderFrame();
      renderChecks();
      renderSorter();
      if (workspaceHeading) { workspaceHeading.focus(); }
      shell.announce(COPY.ui.opened, { immediate: true });
    }

    gateForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var chosen = shell.$('input[name="gate"]:checked', gateForm);
      if (!chosen) {
        gateError.textContent = COPY.gate.missing;
        gateError.hidden = false;
        return;
      }
      gateError.hidden = true;
      /* The wording is read back off the control the learner pressed rather
         than kept a second time in copy.js. One source, and the quote in the
         debrief is verbatim by construction. */
      committed = {
        value: chosen.value,
        label: tidy(chosen.parentNode ? chosen.parentNode.textContent : "")
      };
      feedback(gateFeedback, COPY.gate.answers[chosen.value], "neutral");
      lockGate();
      openWorkspace();
    });

    /* --- Reset ------------------------------------------------------------
       The CASE only. `ownValues` is untouched, and the reset message says so,
       because somebody who has just typed three paragraphs about their own
       system deserves to know that a button labelled Reset did not eat it. */

    shell.onReset(function () {
      known = {};
      asked = [];
      sorted = {};
      committed = null;
      lastRowLines = {};

      shell.$$("input, button", gateForm).forEach(function (control) {
        control.disabled = false;
      });
      gateForm.reset();
      gateFeedback.hidden = true;
      gateError.hidden = true;
      workspace.hidden = true;
      sorter.hidden = true;
      /* If the learner has already opened their own section, it stays open
         and stays on screen. Telling somebody their notes are untouched and
         then hiding the panel containing them is not reassuring. */
      own.hidden = ownOpened === false;

      renderQuestions();
      renderFrame();
      renderChecks();
      renderSorter();
      /* Hides the debrief and takes its prose back out of the document: it
         interprets a case that no longer has any evidence behind it, and
         leaving it there would put the conclusion in front of the second
         run's opening judgement. */
      renderDebrief();
    });

    /* --- Start-up ---------------------------------------------------------- */

    ownLead.textContent = COPY.own.lead;
    ownNote.textContent = COPY.own.lockedNote;
    ownOpen.textContent = COPY.own.open;
    ownClear.textContent = COPY.own.clear;
    suggestLegend.textContent = COPY.own.suggestLegend;
    suggestNote.textContent = COPY.own.suggestNote;
    artefactTitle.textContent = COPY.artefact.title;
    artefactLead.textContent = COPY.artefact.lead;
    artefactNote.textContent = COPY.artefact.note;

    renderOwnFields();
    renderSuggestions();

    shell.reset({ silent: true });
    shell.announce(COPY.ui.ready, { immediate: true });
  });
})();
