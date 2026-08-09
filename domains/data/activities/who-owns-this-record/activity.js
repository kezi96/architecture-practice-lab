/* =========================================================================
   Who owns this record? — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js); this file decides only what happens when.

   THE SHAPE, and why each state is the kind it is:

     1 orient        read only        the entity and the disagreement
     2 authority     read only        the one idea state 3 needs
     3 email         WORKED           revealed and explained, never asked
     4 order status  guided choice    three systems, with a hint
     5 consent       choice, no hint  support withdrawn, then the principle
     6 consequence   choice           which source an integration should read
     7 recap         read only        four terms, then it ends

   State 3 is demonstrated rather than requested for the same reason as in
   Follow one order: a learner should never have to infer the interaction
   grammar. The principle in state 5 arrives after the learner has answered
   twice, not before.

   THE TABLE IS THE WORKSPACE. A row is revealed when its state is entered,
   and its cells are marked once the authoritative source is established. Both
   happen in one call — see reveal() and resolveAttribute() — so the table can
   never show a half-updated fact.

   Ids are never used to find anything. The shell renames every id at attach
   time so the activity can appear twice on one page; lookups go through
   shell.$ and data-hook.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="who-owns-this-record"]', function (shell) {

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
    var principle = shell.$('[data-hook="principle"]');
    var terms = shell.$('[data-hook="terms"]');
    var closing = shell.$('[data-hook="closing"]');
    var advance = shell.$('[data-hook="advance"]');
    var progress = shell.$('[data-hook="progress"]');
    var artefactLead = shell.$('[data-hook="artefact-lead"]');
    var artefactBlock = shell.$("[data-artefact-export]");
    var tableCaption = shell.$('[data-hook="table-caption"]');
    var tableHead = shell.$('[data-hook="table-head"]');
    var tableBody = shell.$('[data-hook="table-body"]');
    var tableEmpty = shell.$('[data-hook="table-empty"]');
    var tableScroll = shell.$(".record-scroll");
    var lineage = shell.$('[data-hook="lineage"]');
    var lineageTitle = shell.$('[data-hook="lineage-title"]');
    var lineageSources = shell.$('[data-hook="lineage-sources"]');
    var lineageConsumer = shell.$('[data-hook="lineage-consumer"]');

    /** The consumer in the lineage view. From the estate, like every system. */
    var CONSUMER = "sys-notify";

    var index = 0;
    var settled = false;      // the current state's question has been answered
    var demonstrated = false; // this state's demonstration has already run
    var shown = [];           // attribute ids revealed, in order
    var resolved = {};        // attribute id -> true once authority is marked
    var changed = false;      // the learner has moved the authoritative value
    var source = null;        // which system the consumer reads, or null
    var answered = [];        // the controls of the current question

    /* --- the estate ------------------------------------------------------ */

    /* estate.js declares APL_ESTATE with a top-level `var`, which is a
       property of window in a page and a shared binding when the standalone
       build concatenates every script into one. Read it both ways so the
       lookup cannot depend on which of those it is in. */
    function system(id) {
      var estate = window.APL_ESTATE;
      if (!estate && typeof APL_ESTATE !== "undefined") { estate = APL_ESTATE; }
      var found = null;
      if (estate && estate.systems) {
        estate.systems.forEach(function (each) {
          if (each.id === id) { found = each; }
        });
      }
      return found;
    }

    function named(id) {
      var record = system(id);
      return record ? record.name : id;
    }

    function attribute(id) {
      var found = null;
      ATTRIBUTES.forEach(function (each) {
        if (each.id === id) { found = each; }
      });
      return found;
    }

    function valueFor(entry, systemId) {
      var found = null;
      entry.values.forEach(function (each) {
        if (each.system === systemId) { found = each; }
      });
      return found;
    }

    /* What a system holds NOW. Only the authoritative source moves when the
       learner changes the value; a copy holds what it last received, and this
       activity says nothing at all about when that was. */
    function holdsNow(entry, systemId) {
      var held = valueFor(entry, systemId);
      if (!held) { return null; }
      if (changed && entry.updatedValue && systemId === entry.authoritative) {
        return entry.updatedValue;
      }
      return held.value;
    }

    /* --- small DOM helpers ----------------------------------------------- */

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

    function block(node, content, tone) {
      clear(node);
      if (tone) { node.setAttribute("data-tone", tone); }
      else { node.removeAttribute("data-tone"); }

      if (content.cue) {
        var verdict = document.createElement("p");
        verdict.className = "feedback__verdict";
        verdict.textContent = content.cue;
        node.appendChild(verdict);
      }
      content.body.forEach(function (line) {
        var paragraph = document.createElement("p");
        paragraph.textContent = line;
        node.appendChild(paragraph);
      });
      node.hidden = false;
    }

    /* The mark on the chosen control: a glyph anyone can see, plus its text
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

    /* --- the table -------------------------------------------------------
       Rebuilt from `shown` and `resolved` on every change. Rebuilding is
       cheap at three rows and removes the class of bug where a cell keeps a
       state that no longer applies. */

    function drawTable() {
      clear(tableHead);
      clear(tableBody);

      var corner = document.createElement("th");
      corner.scope = "col";
      corner.textContent = COPY.attributeHeading;
      tableHead.appendChild(corner);

      SYSTEMS.forEach(function (entry) {
        var head = document.createElement("th");
        head.scope = "col";

        var name = document.createElement("span");
        name.className = "record-table__system";
        name.textContent = named(entry.id);
        head.appendChild(name);

        var record = system(entry.id);
        if (record && record.category) {
          var category = document.createElement("span");
          category.className = "record-table__category";
          category.textContent = record.category;
          head.appendChild(category);
        }
        tableHead.appendChild(head);
      });

      shown.forEach(function (id) {
        var entry = attribute(id);
        var row = document.createElement("tr");

        var label = document.createElement("th");
        label.scope = "row";
        label.textContent = entry.name;
        row.appendChild(label);

        SYSTEMS.forEach(function (each) {
          row.appendChild(cellFor(entry, each.id));
        });
        tableBody.appendChild(row);
      });

      tableEmpty.hidden = shown.length > 0;
    }

    function cellFor(entry, systemId) {
      var cell = document.createElement("td");
      var held = valueFor(entry, systemId);
      var isAuthoritative = resolved[entry.id] &&
        entry.authoritative === systemId;

      /* holdsNow(), not the declared value: once the learner has moved the
         email in state six, the recap's table has to agree with the lineage
         view they moved it in. */
      var value = document.createElement("span");
      value.className = "record-cell__value";
      value.textContent = held && held.value !== null
        ? holdsNow(entry, systemId) : COPY.cellStates.absent;
      cell.appendChild(value);

      /* The state is a word in the cell. Nothing here is carried by the
         background colour, which is why the badge is text and not an icon. */
      if (held && held.value !== null && resolved[entry.id]) {
        var badge = document.createElement("span");
        badge.className = "record-cell__badge";
        badge.textContent = isAuthoritative
          ? COPY.cellStates.authoritative : COPY.cellStates.copy;
        cell.appendChild(badge);
        cell.setAttribute("data-cell", isAuthoritative ? "authoritative" : "copy");
      } else if (!held || held.value === null) {
        cell.setAttribute("data-cell", "absent");
      }

      return cell;
    }

    function reveal(id) {
      if (!id || shown.indexOf(id) !== -1) { return; }
      shown.push(id);
      drawTable();
      shell.announce(COPY.announce.revealed(attribute(id).name),
        { immediate: true });
    }

    /* Marks the authoritative source and returns the sentence describing it,
       so a caller that is already announcing can carry it in ONE message.
       Two immediate announcements in the same tick overwrite each other in
       the live region, and the learner hears only the second. */
    function resolveAttribute(id, options) {
      var entry = attribute(id);
      if (!entry || resolved[id]) { return null; }
      resolved[id] = true;
      drawTable();
      var sentence = COPY.announce.resolved(entry.name,
        named(entry.authoritative));
      if (options && options.silent) { return sentence; }
      shell.announce(sentence, { immediate: true });
      return sentence;
    }

    /* --- the lineage view -------------------------------------------------
       Three sources, one consumer, and one arrow that matters. Rebuilt from
       `changed` and `source` on every change, for the same reason the table
       is: at four cards, rebuilding is cheaper than reasoning about which
       badge is now wrong.

       Every state here is a word on the card. The arrow, the tint and the
       rule are all second copies of something already written down. */

    function tag(parent, className, text) {
      var node = document.createElement("span");
      node.className = className;
      node.textContent = text;
      parent.appendChild(node);
      return node;
    }

    function drawLineage(entry) {
      var words = COPY.lineage;
      lineageTitle.textContent = words.title;
      clear(lineageSources);

      SYSTEMS.forEach(function (each) {
        var row = document.createElement("div");
        row.className = "lineage__row";
        row.setAttribute("role", "listitem");

        var card = document.createElement("div");
        card.className = "lineage__card";

        var head = document.createElement("p");
        head.className = "lineage__name";
        head.textContent = named(each.id);
        card.appendChild(head);

        var isAuthoritative = entry.authoritative === each.id;
        tag(card, "lineage__role", isAuthoritative
          ? COPY.cellStates.authoritative : COPY.cellStates.copy);

        /* No value is on screen until the learner has pressed the control.
           The divergence this state teaches has to be THEIRS: printing the
           addresses on arrival would put the disagreement in front of them
           before the action that causes it, and leave them reading a
           before-and-after they never triggered. */
        var value = document.createElement("p");
        value.className = "lineage__value";
        if (changed) {
          value.textContent = words.holdsLabel + ": " + holdsNow(entry, each.id);
        } else {
          value.textContent = words.holdsPending;
          value.setAttribute("data-pending", "true");
        }
        card.appendChild(value);

        /* The cause, in words. Without this the learner is asked to spot a
           string that changed, which is a memory test rather than a lesson. */
        if (changed) {
          tag(card, "lineage__change", isAuthoritative
            ? words.changeMarks.updated : words.changeMarks.unchanged)
            .setAttribute("data-change",
              isAuthoritative ? "updated" : "unchanged");
        }

        row.appendChild(card);

        // Decorative. The connection is stated on the consumer card.
        var arrow = document.createElement("span");
        arrow.className = "lineage__arrow";
        arrow.setAttribute("aria-hidden", "true");
        if (source === each.id) { arrow.setAttribute("data-live", "true"); }
        row.appendChild(arrow);

        lineageSources.appendChild(row);
        row.setAttribute("data-source", each.id);
      });

      drawConsumer(entry);
    }

    function drawConsumer(entry) {
      var words = COPY.lineage;
      clear(lineageConsumer);

      var head = document.createElement("p");
      head.className = "lineage__name";
      head.textContent = named(CONSUMER);
      lineageConsumer.appendChild(head);

      var role = document.createElement("p");
      role.className = "lineage__role-text";
      role.textContent = words.consumerRole;
      lineageConsumer.appendChild(role);

      var reads = document.createElement("p");
      reads.className = "lineage__reads";
      reads.textContent = words.readsFrom + ": " +
        (source ? named(source) : words.noSource);
      lineageConsumer.appendChild(reads);

      var sends = document.createElement("p");
      sends.className = "lineage__sends";
      sends.textContent = words.sends + ": " +
        (source ? holdsNow(entry, source) : words.noValue);
      lineageConsumer.appendChild(sends);

      if (source) {
        var current = holdsNow(entry, source) ===
          holdsNow(entry, entry.authoritative);
        tag(lineageConsumer, "lineage__verdict", current
          ? words.valueStates.current : words.valueStates.stale);
        lineageConsumer.setAttribute("data-value",
          current ? "current" : "stale");
      } else {
        lineageConsumer.removeAttribute("data-value");
      }
    }

    /* Choosing a source changes exactly two things: which arrow is live, and
       what the consumer received. Updating those in place rather than
       redrawing the whole view matters for the keyboard: drawLineage() empties
       the cards, and detaching the button the learner has just pressed blurs
       it and drops focus to <body>. Here the focus ring stays where they put
       it and the next source is one Tab away. */
    function markSource(entry) {
      SYSTEMS.forEach(function (each) {
        var row = shell.$$('[data-source="' + each.id + '"]', lineageSources)[0];
        if (!row) { return; }
        var arrow = shell.$$(".lineage__arrow", row)[0];
        if (!arrow) { return; }
        if (source === each.id) { arrow.setAttribute("data-live", "true"); }
        else { arrow.removeAttribute("data-live"); }
      });
      drawConsumer(entry);
    }

    /* The selection controls live on the source cards rather than in the
       panel, because choosing a source IS the diagram interaction here. */
    function renderLineageChoices(entry, list) {
      answered = [];
      list.forEach(function (choice) {
        var row = shell.$$('[data-source="' + choice.id + '"]', lineageSources)[0];
        if (!row) { return; }
        var card = shell.$$(".lineage__card", row)[0];
        var button = document.createElement("button");
        button.type = "button";
        button.className = "lineage__select";
        button.textContent = COPY.lineage.select;
        button.setAttribute("data-choice", choice.id);
        button.addEventListener("click", function () {
          source = choice.id;
          /* The delivered value is shown BEFORE the feedback says a word.
             Seeing the old address arrive is the teaching here. */
          markSource(entry);
          /* One announcement, not two. Both would be immediate, so the
             second would replace the first in the live region and a screen
             reader would never hear the address that was actually sent. */
          answer(choice, button, deliverySentence(entry));
        });
        card.appendChild(button);
        answered.push({ id: choice.id, button: button });
      });
    }

    /** What the consumer received, in one sentence, for the live region. */
    function deliverySentence(entry) {
      var words = COPY.lineage;
      var delivered = holdsNow(entry, source);
      var current = delivered === holdsNow(entry, entry.authoritative);
      return COPY.announce.delivered(named(source), delivered,
        current ? words.valueStates.current : words.valueStates.stale);
    }

    /* --- the objectives, stated once ------------------------------------- */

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

    /* --- rendering one state --------------------------------------------- */

    function state() { return COPY.states[index]; }

    function finished() { return index >= COPY.states.length - 1; }

    /* Present throughout so the learner can see where this is going, quiet
       until the recap makes taking the note away the remaining step. */
    function markArtefactPhase() {
      var ready = finished();
      artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
      artefactLead.textContent =
        ready ? COPY.artefactLead : COPY.artefactLeadPending;
    }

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
      principle.hidden = true;
      clear(choices);
      terms.hidden = true;
      clear(terms);
      answered = [];

      // The row appears with the state that examines it, so the learner is
      // never looking at a fact nothing has introduced.
      if (current.attribute) { reveal(current.attribute); }

      /* One workspace at a time. The table compares three attributes; the
         lineage follows one of them somewhere. Showing both would ask the
         learner to decide which of the two they are meant to be reading. */
      if (current.lineage) {
        drawLineage(attribute(current.attribute));
        lineage.hidden = false;
        tableScroll.hidden = true;
        tableEmpty.hidden = true;
      } else {
        lineage.hidden = true;
        tableScroll.hidden = false;
        tableEmpty.hidden = shown.length > 0;
      }

      /* A state with a demonstration holds its choices back until the
         demonstration has run: at state six there is nothing to choose
         between until the value has actually moved. */
      if (current.choices && !current.after) { renderChoices(current.choices); }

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
      answered = [];
      list.forEach(function (choice) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = named(choice.id);
        button.setAttribute("data-choice", choice.id);
        button.addEventListener("click", function () {
          answer(choice, button);
        });
        choices.appendChild(button);
        answered.push({ id: choice.id, button: button });
      });
    }

    /** The whole result of one choice, in a single live-region message. */
    function announceOutcome(choice, outcome, resolution) {
      shell.announce(
        COPY.announce.answered(choice.feedback.cue,
          (outcome ? outcome + " " : "") + choice.feedback.body[0] +
          (resolution ? " " + resolution : "")),
        { immediate: true });
    }

    /* A choice that does not fit is answered with the technical reason and
       the question is left open, so the learner corrects a model rather than
       collecting a mark. Nothing is counted.

       A rejected choice is taken out of play with aria-disabled rather than
       the disabled property, as in Follow one order. A disabled element
       cannot hold focus, so setting it on the button the learner has just
       pressed blurs that button and drops focus to <body>: a keyboard learner
       is thrown to the top of the document and has to tab back through the
       whole page to reach the systems they have not tried yet. aria-disabled
       tells assistive technology the same thing and leaves the focus ring
       where the learner put it. The question stays open either way.

       The correct choice still uses the disabled property, because the
       question is finished at that point and focus moves to the advance
       control in offerNext(). */
    function answer(choice, button, outcome) {
      if (settled || button.getAttribute("aria-disabled") === "true") { return; }

      block(feedback, choice.feedback, choice.correct ? "good" : "warn");
      mark(button, choice.correct ? "correct" : "rejected");

      if (!choice.correct) {
        announceOutcome(choice, outcome, null);
        button.setAttribute("aria-disabled", "true");
        return;
      }

      settled = true;
      answered.forEach(function (each) { each.button.disabled = true; });

      /* One announcement carrying the whole outcome: what the consumer
         received, why this system, and which source is now marked. */
      announceOutcome(choice, outcome,
        resolveAttribute(state().attribute, { silent: true }));

      // The general statement, only after the answer that earned it.
      if (state().principle) {
        block(principle, state().principle, null);
      }

      offerNext();
    }

    /* "Continue" on the last teaching state implies another one is coming.
       The control that leads into the recap says Finish instead. */
    function offerNext() {
      if (finished()) { return; }
      advance.hidden = false;
      advance.textContent = index === COPY.states.length - 2
        ? COPY.finishLabel : COPY.continueLabel;
      advance.focus();
    }

    /* --- advancing -------------------------------------------------------- */

    advance.addEventListener("click", function () {
      var current = state();

      /* A state with `after` performs its own demonstration first. State
         three explains and moves on; state six changes the estate and then
         asks a question about what it just did, so its choices appear here
         rather than at render time. */
      if (current.after && !demonstrated) {
        demonstrated = true;

        if (current.lineage) {
          changed = true;
          drawLineage(attribute(current.attribute));
          shell.announce(
            COPY.announce.changed(named(attribute(current.attribute).authoritative),
              holdsNow(attribute(current.attribute),
                attribute(current.attribute).authoritative)),
            { immediate: true });
        } else {
          resolveAttribute(current.attribute);
        }

        block(feedback, current.after, null);

        if (current.choices) {
          renderChoicesFor(current);
          advance.hidden = true;
          return;
        }

        settled = true;
        offerNext();
        return;
      }

      if (finished()) { return; }

      index += 1;
      settled = false;
      demonstrated = false;
      render();

      if (finished()) {
        shell.announce(COPY.announce.finished, { immediate: true });
      }
    });

    function renderChoicesFor(current) {
      if (current.lineage) {
        renderLineageChoices(attribute(current.attribute), current.choices);
      } else {
        renderChoices(current.choices);
      }
    }

    /* --- the artefact ----------------------------------------------------- */

    ArtefactExport.register(shell.root, function () {
      if (!finished()) {
        return { ready: false, reason: COPY.artefactNotReady };
      }

      var rows = ATTRIBUTES.map(function (entry) {
        return "- **" + entry.name + "** — " + named(entry.authoritative) +
          " (" + entry.reason + ")";
      });
      var definitions = COPY.states[COPY.states.length - 1].terms
        .map(function (entry) {
          return "- **" + entry.term + "** — " + entry.meaning;
        });

      return {
        ready: true,
        filename: "who-owns-this-record",
        markdown:
          "# " + COPY.artefactHeading + "\n\n" +
          "Entity: " + ENTITY.name + ", " + ENTITY.description + ".\n\n" +
          "## " + COPY.artefactTableHeading + "\n\n" +
          rows.join("\n") + "\n\n" +
          "## " + COPY.artefactTermsHeading + "\n\n" +
          definitions.join("\n") + "\n\n" +
          "---\n\n" +
          COPY.artefactNote + "\n"
      };
    });

    /* --- reset -----------------------------------------------------------
       Everything, including the state pointer and the table. A reset that
       leaves a row revealed is the commonest defect in this kind of
       activity. */

    shell.onReset(function () {
      index = 0;
      settled = false;
      demonstrated = false;
      shown = [];
      resolved = {};
      changed = false;      // Maya's email goes back to what it was
      source = null;
      answered = [];
      drawTable();
      render({ silent: true });
    });

    lead.textContent = COPY.lead;
    renderObjectives();
    tableCaption.textContent = COPY.tableCaption;
    tableEmpty.textContent = COPY.tableEmpty;

    shell.reset({ silent: true });
    shell.announce(COPY.announce.ready, { immediate: true });
  });
})();
