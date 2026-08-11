/* =========================================================================
   Read the deployment diagram — behaviour
   -------------------------------------------------------------------------
   A ten-state Guided Technical Apprenticeship. Every learner-facing string is
   in COPY (copy.js); this file decides only what happens when.

   WHY NESTED BOXES
   Containment is the relationship this activity teaches, and containment has
   a shape: inside. The x-ray draws each view as nested lists, so a box inside
   a box IS the relationship rather than a picture of it, and the nesting
   survives with the stylesheet off and reads correctly to a screen reader
   without being described. Selecting a box marks every box that contains it,
   out to the environment; selecting a connection marks both of its ends where
   they are deployed.

   Rejected: Follow one order's estate diagram (a flat graph has no inside),
   Who owns this record?'s comparison grid (a table has no depth), Read the
   address's staged trace (nothing here happens in an order), Pick the pipe's
   workbench (nothing here moves), Who are you's swimlanes (two levels of
   grouping, and this nests four deep), and drawn connector lines (a line
   between two boxes in different boundaries has to cross those boundaries,
   and a line touching a virtual machine reads as "talks to the virtual
   machine" — the exact misreading this activity removes). The full reasoning
   is in the header of activity.html.

   THE SHAPE, and why each state is the kind it is:

     1  orient            read only     the whole view, nothing asked of it
     2  nesting           WORKED        three boxes, and one path read out
     3  containment path  WORKED, hint  then one four boxes deep
     4  software or host  guided, hint  the two senses of "database"
     5  a connection      WORKED        the hint is withdrawn
     6  the parts         guided        four selections, collected
     7  instances         WORKED        two copies, and what that is not
     8  what it does not  guided        six statements, three of them readable
     9  a new view        INDEPENDENT   no hint, no demonstration
    10  recap             read only     how to read one, what not to conclude

   NOTHING IS SIMULATED. There is no model here at all: the three views are
   fixed data, and every sentence the activity produces is read off them. The
   only numbers are counts of boxes that are on the screen.

   Ids are never used to find anything. The shell renames every id at attach
   time so the activity can appear twice on one page; lookups go through
   shell.$ and data-hook, and every id this file creates carries
   shell.namespace itself.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="read-the-deployment-diagram"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var xray = shell.$('[data-hook="xray"]');
      var viewTitle = shell.$('[data-hook="view-title"]');
      var viewNote = shell.$('[data-hook="view-note"]');
      var keyTitle = shell.$('[data-hook="key-title"]');
      var keyList = shell.$('[data-hook="key"]');
      var focusNote = shell.$('[data-hook="focus-note"]');
      var nodesRoot = shell.$('[data-hook="nodes"]');
      var emphasisGroup = shell.$('[data-hook="emphasis"]');
      var emphasisLegend = shell.$('[data-hook="emphasis-legend"]');
      var emphasisOptions = shell.$('[data-hook="emphasis-options"]');
      var emphasisNote = shell.$('[data-hook="emphasis-note"]');
      var linksBlock = shell.$('[data-hook="links-block"]');
      var linksTitle = shell.$('[data-hook="links-title"]');
      var links = shell.$('[data-hook="links"]');
      var linksEmpty = shell.$('[data-hook="links-empty"]');

      var readout = shell.$('[data-hook="readout"]');
      var readoutTitle = shell.$('[data-hook="readout-title"]');
      var readoutEmpty = shell.$('[data-hook="readout-empty"]');
      var readoutBody = shell.$('[data-hook="readout-body"]');

      var statements = shell.$('[data-hook="statements"]');
      var statementsLabel = shell.$('[data-hook="statements-label"]');
      var statementsTitle = shell.$('[data-hook="statements-title"]');
      var statementsLead = shell.$('[data-hook="statements-lead"]');
      var statementsProgress = shell.$('[data-hook="statements-progress"]');
      var statementsList = shell.$('[data-hook="statements-list"]');

      var keyTerms = shell.$('[data-hook="key-terms"]');
      var keyTermsTitle = shell.$('[data-hook="key-terms-title"]');
      var keyTermsList = shell.$('[data-hook="key-terms-list"]');

      var reading = shell.$('[data-hook="reading"]');
      var readingTitle = shell.$('[data-hook="reading-title"]');
      var readingLead = shell.$('[data-hook="reading-lead"]');
      var readingBody = shell.$('[data-hook="reading-body"]');

      var recap = shell.$('[data-hook="recap"]');
      var recapReadTitle = shell.$('[data-hook="recap-read-title"]');
      var recapRead = shell.$('[data-hook="recap-read"]');
      var recapLimitsTitle = shell.$('[data-hook="recap-limits-title"]');
      var recapLimits = shell.$('[data-hook="recap-limits"]');

      var ownWork = shell.$('[data-hook="own-work"]');
      var ownLabel = shell.$('[data-hook="own-label"]');
      var ownTitle = shell.$('[data-hook="own-title"]');
      var ownLead = shell.$('[data-hook="own-lead"]');
      var ownFields = shell.$('[data-hook="own-fields"]');
      var ownSummary = shell.$('[data-hook="own-summary"]');
      var ownPreview = shell.$('[data-hook="own-preview"]');
      var ownPreviewTitle = shell.$('[data-hook="own-preview-title"]');
      var ownPreviewList = shell.$('[data-hook="own-preview-list"]');
      var ownGo = shell.$('[data-hook="own-go"]');
      var ownConfirm = shell.$('[data-hook="own-confirm"]');
      var ownNote = shell.$('[data-hook="own-note"]');

      var signal = shell.$('[data-hook="signal"]');
      var signalText = shell.$('[data-hook="signal-text"]');
      var panelTitle = shell.$('[data-hook="panel-title"]');
      var panelBody = shell.$('[data-hook="panel-body"]');
      var hint = shell.$('[data-hook="hint"]');
      var tasks = shell.$('[data-hook="tasks"]');
      var tasksTitle = shell.$('[data-hook="tasks-title"]');
      var tasksList = shell.$('[data-hook="tasks-list"]');
      var choices = shell.$('[data-hook="choices"]');
      var feedback = shell.$('[data-hook="feedback"]');
      var principle = shell.$('[data-hook="principle"]');
      var closing = shell.$('[data-hook="closing"]');
      var nextLead = shell.$('[data-hook="next-lead"]');
      var advance = shell.$('[data-hook="advance"]');
      var progress = shell.$('[data-hook="progress"]');

      var artefactLead = shell.$('[data-hook="artefact-lead"]');
      var artefactBlock = shell.$("[data-artefact-export]");

      var tips = TermTips.forActivity({
        glossary: COPY.glossary,
        namespace: shell.namespace
      });

      /* --- the views, indexed once ---------------------------------------
         Everything below asks the same four questions of a view: what is this
         node, what is inside it, what runs it, and which instances belong to
         it. They are answered from these maps rather than by walking the
         arrays each time. */

      var INDEX = {};

      function indexView(view) {
        var byId = {};
        var childrenOf = {};
        var instancesOf = {};
        var instancesIn = {};

        view.nodes.forEach(function (node) {
          byId[node.id] = node;
          childrenOf[node.id] = [];
        });
        view.nodes.forEach(function (node) {
          if (node.in) { childrenOf[node.in].push(node); }
        });
        view.instances.forEach(function (each) {
          (instancesOf[each.of] || (instancesOf[each.of] = [])).push(each);
          (instancesIn[each.in] || (instancesIn[each.in] = [])).push(each);
        });

        return {
          view: view,
          byId: byId,
          childrenOf: childrenOf,
          instancesOf: instancesOf,
          instancesIn: instancesIn,
          /* The boxes drawn at the top of the view. A node with no parent is
             a root UNLESS it is software placed through its instances, which
             is drawn wherever those instances are and nowhere else. */
          roots: view.nodes.filter(function (node) {
            return !node.in && !instancesOf[node.id];
          })
        };
      }

      VIEWS.forEach(function (view) { INDEX[view.id] = indexView(view); });

      /** The view this state is about. */
      function here() { return INDEX[state().view || "production"]; }

      function node(id) { return here().byId[id]; }

      function nameOf(id) {
        var found = node(id);
        return found ? found.name : id;
      }

      /** Outermost first, ending with `id` itself. */
      function chainTo(id) {
        var walk = [];
        var at = node(id);
        var guard = 0;
        while (at && guard < 20) {
          walk.unshift(at);
          at = at.in ? node(at.in) : null;
          guard += 1;
        }
        return walk;
      }

      /** Every place a node is drawn. One entry for a node placed directly,
          one per instance for a component placed through its instances. */
      function placements(id) {
        var found = node(id);
        if (!found) { return []; }
        if (found.in) {
          return [{ host: node(found.in), chain: chainTo(id), instance: null }];
        }
        var copies = here().instancesOf[id] || [];
        return copies.map(function (copy) {
          return {
            host: node(copy.in),
            chain: chainTo(copy.in).concat([found]),
            instance: copy
          };
        });
      }

      function connection(id) {
        var found = null;
        here().view.connections.forEach(function (each) {
          if (each.id === id) { found = each; }
        });
        return found;
      }

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var selection = null;       // {kind, id, source}
      var emphasis = "none";
      var shown = false;          // this state's worked example has run
      var done = {};              // taskId -> true, for this state
      var settled = {};           // statement id -> "shown" | "notShown"
      var answered = false;       // this state's choice question is answered
      var located = {};           // node id -> [lines the learner read]
      var traced = {};            // connection id -> {a, b}
      var written = {};           // own-work field id -> what was typed
      var counted = 0;            // own-work lines the live region last said
      var complete = false;       // every reading on this state is done

      function state() { return COPY.states[index]; }

      function finished() { return index >= COPY.states.length - 1; }

      /* The type word arrives with its definition. On the opening state the
         boxes say only which of the three kinds they are, because the words
         virtual machine, container and managed service are not defined until
         the two states after it. */
      function typesNamed() { return index >= 1; }

      /* --- small DOM helpers ---------------------------------------------- */

      function clear(target) {
        while (target.firstChild) { target.removeChild(target.firstChild); }
      }

      /** Learner prose, with [[term]] markers rendered. A term whose
          definition is visible on this state is written as bold text with
          nothing attached, so no definition is on screen twice. */
      function defined() {
        return state().keyTerms || [];
      }

      function taught(target, lines) {
        clear(target);
        lines.forEach(function (line) {
          var paragraph = document.createElement("p");
          tips.write(paragraph, line, defined());
          target.appendChild(paragraph);
        });
      }

      function plainLines(target, lines) {
        clear(target);
        lines.forEach(function (line) {
          var paragraph = document.createElement("p");
          paragraph.textContent = line;
          target.appendChild(paragraph);
        });
      }

      function block(target, content, tone) {
        clear(target);
        if (tone) { target.setAttribute("data-tone", tone); }
        else { target.removeAttribute("data-tone"); }

        if (content.cue) {
          var verdict = document.createElement("p");
          verdict.className = "feedback__verdict";
          verdict.textContent = content.cue;
          target.appendChild(verdict);
        }
        content.body.forEach(function (line) {
          var paragraph = document.createElement("p");
          tips.write(paragraph, line, defined());
          target.appendChild(paragraph);
        });
        target.hidden = false;
      }

      function span(parent, className, text) {
        var element = document.createElement("span");
        element.className = className;
        element.textContent = text;
        parent.appendChild(element);
        return element;
      }

      function pair(list, term, meaning) {
        var name = document.createElement("dt");
        var value = document.createElement("dd");
        name.textContent = term;
        value.textContent = meaning;
        list.appendChild(name);
        list.appendChild(value);
      }

      /* --- the x-ray -------------------------------------------------------
         One list item per box, and the boxes inside it in a list of their
         own. The nesting in the markup is the containment: nothing else
         carries it, so it cannot drift out of step with the data. */

      /** "Runtime · virtual machine", or "Software", or "Environment". */
      function kindLabel(each) {
        var word = COPY.kindWords[each.kind];
        var type = typesNamed() ? COPY.typeWords[each.type] : "";
        return type ? word + " · " + type : word;
      }

      function boxFor(each, instance, total, at) {
        var item = document.createElement("li");
        item.className = "node";
        item.setAttribute("data-node", each.id);
        item.setAttribute("data-kind", each.kind);
        if (instance) {
          item.className = "node node--instance";
          item.setAttribute("data-instance", instance.id);
        }

        var button = document.createElement("button");
        button.type = "button";
        button.className = "node__self";
        span(button, "node__name", each.name);
        span(button, "node__kind", kindLabel(each));
        if (instance) {
          span(button, "node__instance", COPY.instanceLabel(at, total));
        }

        /* The one thing a reader who cannot see the nesting would otherwise
           have to infer from it. */
        var where = instance ? instance.in : each.in;
        if (where) {
          span(button, "node__where visually-hidden",
            COPY.insideReading(nameOf(where)));
        }

        span(button, "node__badge", "").hidden = true;
        button.addEventListener("click", function () {
          selectNode(each.id, "learner");
        });
        item.appendChild(button);

        var inside = childBoxes(each.id);
        if (inside) { item.appendChild(inside); }
        return item;
      }

      /** The list of boxes drawn inside `id`, or null when it holds none. */
      function childBoxes(id) {
        var children = here().childrenOf[id] || [];
        var copies = here().instancesIn[id] || [];
        if (!children.length && !copies.length) { return null; }

        var list = document.createElement("ol");
        list.className = "xray__nodes";
        children.forEach(function (child) {
          list.appendChild(boxFor(child, null, 0, 0));
        });
        copies.forEach(function (copy) {
          var component = node(copy.of);
          var all = here().instancesOf[copy.of] || [];
          list.appendChild(
            boxFor(component, copy, all.length, all.indexOf(copy) + 1));
        });
        return list;
      }

      /* The key to the drawing convention. Built once: it is the same for
         every view, because it describes the drawing and not the estate. The
         swatch is decoration — the word beside it and the word inside every
         box are what carry the kind. */
      function buildKey() {
        keyTitle.textContent = COPY.key.title;
        clear(keyList);
        COPY.key.items.forEach(function (item) {
          var row = document.createElement("li");
          row.className = "xray__key-item";
          var swatch = span(row, "xray__key-swatch", "");
          swatch.setAttribute("data-key-kind", item.kind);
          swatch.setAttribute("aria-hidden", "true");
          span(row, "xray__key-label", item.label);
          span(row, "xray__key-note", item.note);
          keyList.appendChild(row);
        });
      }

      function drawView() {
        clear(nodesRoot);
        viewTitle.textContent = COPY.viewTitles[here().view.id];
        viewNote.textContent = COPY.viewNote;
        here().roots.forEach(function (root) {
          nodesRoot.appendChild(boxFor(root, null, 0, 0));
        });
        nodesRoot.setAttribute("data-emphasis", emphasis);
        drawFocus();
        drawLinks();
      }

      /* --- what this step is about -----------------------------------------
         The boxes a state names, plus everything that contains one of them,
         because a containment chain with a link missing is not a chain. Every
         other box is drawn quietly: a lighter edge, a flat surface and the
         muted text colour, which is a token that meets 4.5:1 on both
         surfaces. It is never faded to unreadable, never re-labelled, and
         never made unselectable — the only thing that changes is how loudly
         it asks to be looked at. A state that declares nothing is a state
         where reading the whole view is the point. */

      function focusSet() {
        var wanted = state().focus;
        if (!wanted || !wanted.length) { return null; }
        var set = {};
        wanted.forEach(function (id) {
          set[id] = true;
          placements(id).forEach(function (place) {
            place.chain.forEach(function (each) { set[each.id] = true; });
          });
        });
        return set;
      }

      function drawFocus() {
        var set = focusSet();
        focusNote.textContent = set ? COPY.focusNote : "";
        focusNote.hidden = !set;
        shell.$$("[data-node]").forEach(function (item) {
          if (!set) {
            item.removeAttribute("data-focus");
            return;
          }
          item.setAttribute("data-focus",
            set[item.getAttribute("data-node")] ? "on" : "off");
        });
      }

      function drawLinks() {
        clear(links);
        /* Emptied as well as put away, for the same reason the view is on a
           state that draws none: a hidden list of controls is still text a
           curious reader can reach. */
        if (!state().connections) {
          linksBlock.hidden = true;
          linksTitle.textContent = "";
          linksEmpty.hidden = true;
          return;
        }
        linksBlock.hidden = false;
        var list = here().view.connections;
        linksTitle.textContent = COPY.linksTitle;
        linksEmpty.textContent = COPY.linksEmpty;
        linksEmpty.hidden = list.length > 0;
        list.forEach(function (each) {
          var item = document.createElement("li");
          item.className = "link";
          item.setAttribute("data-link", each.id);

          var button = document.createElement("button");
          button.type = "button";
          button.className = "link__self";
          span(button, "link__end", nameOf(each.from));
          /* The arrow is decoration. What is read instead is the word. */
          var mark = span(button, "link__mark", "↔");
          mark.setAttribute("aria-hidden", "true");
          span(button, "link__reading visually-hidden", COPY.linkReading);
          span(button, "link__end", nameOf(each.to));
          span(button, "link__badge", "").hidden = true;

          button.addEventListener("click", function () {
            selectConnection(each.id, "learner");
          });
          item.appendChild(button);
          links.appendChild(item);
        });
      }

      /* --- marking a selection ---------------------------------------------
         Every mark is a word before it is a border: Selected, Shown for you,
         Contains it, One end, The other end. Remove every colour from the
         page and the same reading is still available. */

      function clearMarks() {
        shell.$$("[data-node]").forEach(function (item) {
          item.removeAttribute("data-mark");
          var badge = item.querySelector(".node__badge");
          badge.textContent = "";
          badge.hidden = true;
        });
        shell.$$("[data-link]").forEach(function (item) {
          item.removeAttribute("data-mark");
          var badge = item.querySelector(".link__badge");
          badge.textContent = "";
          badge.hidden = true;
        });
      }

      function markBoxes(id, mark, word) {
        shell.$$('[data-node="' + id + '"]').forEach(function (item) {
          item.setAttribute("data-mark", mark);
          var badge = item.querySelector(".node__badge");
          badge.textContent = word;
          badge.hidden = false;
        });
      }

      function markAncestors(id) {
        placements(id).forEach(function (place) {
          place.chain.forEach(function (each) {
            if (each.id === id) { return; }
            markBoxes(each.id, "contains", COPY.badges.contains);
          });
        });
      }

      function drawMarks() {
        clearMarks();
        if (!selection) { return; }
        var word = selection.source === "worked"
          ? COPY.badges.shown : COPY.badges.selected;

        if (selection.kind === "node") {
          markAncestors(selection.id);
          markBoxes(selection.id, selection.source, word);
          return;
        }

        var edge = connection(selection.id);
        if (!edge) { return; }
        markBoxes(edge.from, "end-one", COPY.badges.endOne);
        markBoxes(edge.to, "end-two", COPY.badges.endTwo);
        var item = shell.$('[data-link="' + selection.id + '"]');
        if (item) {
          item.setAttribute("data-mark", selection.source);
          var badge = item.querySelector(".link__badge");
          badge.textContent = word;
          badge.hidden = false;
        }
      }

      /* --- the readout ------------------------------------------------------
         The layer that IDENTIFIES. What is selected, what kind of thing it
         is, what runs it, and the chain out to the environment. It says
         nothing about why any of that matters. */

      /** "Web server, inside Production" — innermost first, so it reads as
          the answer to "where does it run". */
      function chainWords(chain, upTo) {
        var names = [];
        chain.forEach(function (each) {
          if (each.id !== upTo) { names.push(each.name); }
        });
        return COPY.readout.chain(names.slice().reverse());
      }

      function pathList(place, target, total, at) {
        if (total > 1) {
          var label = document.createElement("p");
          label.className = "readout__path-label";
          label.textContent = COPY.instanceLabel(at, total);
          target.appendChild(label);
        }
        var list = document.createElement("ol");
        list.className = "readout__path";
        place.chain.forEach(function (each) {
          var item = document.createElement("li");
          span(item, "readout__path-name", each.name);
          span(item, "readout__path-kind", kindLabel(each));
          list.appendChild(item);
        });
        target.appendChild(list);
      }

      function sentence(target, className, text) {
        var paragraph = document.createElement("p");
        paragraph.className = className;
        paragraph.textContent = text;
        target.appendChild(paragraph);
        return paragraph;
      }

      function drawNodeReadout(each) {
        var places = placements(each.id);

        sentence(readoutBody, "readout__what",
          each.name + " — " + kindLabel(each));
        if (selection.source === "worked") {
          sentence(readoutBody, "readout__source", COPY.badges.shown);
        }

        if (!each.in && !places.length) {
          sentence(readoutBody, "readout__where", COPY.readout.rootNote);
          return;
        }

        if (places.length > 1) {
          sentence(readoutBody, "readout__where", COPY.readout.drawnTwice(
            each.name, places.length,
            places.map(function (place) { return place.host.name; })
              .join(COPY.readout.andJoin)));
        } else if (each.kind === "software") {
          sentence(readoutBody, "readout__where",
            COPY.readout.runtime(places[0].host.name));
        } else {
          sentence(readoutBody, "readout__where",
            COPY.readout.within(places[0].host.name));
        }

        sentence(readoutBody, "readout__path-title", COPY.readout.pathTitle);
        places.forEach(function (place, at) {
          pathList(place, readoutBody, places.length, at + 1);
        });
      }

      function drawConnectionReadout(edge) {
        sentence(readoutBody, "readout__what",
          COPY.readout.connection(nameOf(edge.from), nameOf(edge.to)));
        if (selection.source === "worked") {
          sentence(readoutBody, "readout__source", COPY.badges.shown);
        }
        sentence(readoutBody, "readout__path-title", COPY.readout.endsTitle);

        var list = document.createElement("ol");
        list.className = "readout__ends";
        [edge.from, edge.to].forEach(function (id) {
          placements(id).forEach(function (place) {
            var item = document.createElement("li");
            item.textContent = COPY.readout.endAt(
              nameOf(id), chainWords(place.chain, id));
            list.appendChild(item);
          });
        });
        readoutBody.appendChild(list);
      }

      function drawReadout() {
        readoutTitle.textContent = COPY.readout.title;
        readoutEmpty.textContent = COPY.readout.empty;
        clear(readoutBody);

        if (!selection) {
          readoutEmpty.hidden = false;
          readoutBody.hidden = true;
          return;
        }
        readoutEmpty.hidden = true;
        readoutBody.hidden = false;

        if (selection.kind === "node") {
          drawNodeReadout(node(selection.id));
        } else {
          drawConnectionReadout(connection(selection.id));
        }
      }

      /** One sentence for the live region, saying the same thing the readout
          shows. */
      function announceSelection() {
        var line;
        if (selection.kind === "node") {
          var each = node(selection.id);
          var places = placements(each.id);
          var where = !places.length ? COPY.readout.rootNote
            : places.length > 1
              ? COPY.readout.drawnTwice(each.name, places.length,
                  places.map(function (place) { return place.host.name; })
                    .join(COPY.readout.andJoin))
              : COPY.insideReading(chainWords(places[0].chain, each.id));
          line = COPY.announce.selectedNode(
            each.name, kindLabel(each), where);
        } else {
          var edge = connection(selection.id);
          line = COPY.announce.selectedConnection(
            COPY.readout.connection(nameOf(edge.from), nameOf(edge.to)));
        }
        shell.announce(selection.source === "worked"
          ? COPY.announce.shownForYou(line) : line, { immediate: true });
      }

      /* --- selecting -------------------------------------------------------
         One selection at a time. Choosing a box clears a chosen connection
         and the other way round, because two things marked at once would
         make the marks unreadable. */

      function selectNode(id, source) {
        selection = { kind: "node", id: id, source: source };
        afterSelection();
      }

      function selectConnection(id, source) {
        selection = { kind: "conn", id: id, source: source };
        afterSelection();
      }

      function afterSelection() {
        drawMarks();
        drawReadout();
        if (selection.source === "learner") { record(); }
        announceSelection();
        checkTasks();
        drawReading();
      }

      /* What the learner read, kept for the note they take away. A box the
         activity selected for them is not their reading and is not recorded
         here. */
      function record() {
        if (selection.kind === "node") {
          var each = node(selection.id);
          var places = placements(each.id);
          if (!places.length) { return; }
          located[each.id] = places.map(function (place) {
            return COPY.reading.componentLine(
              each.name, chainWords(place.chain, each.id));
          });
          return;
        }
        var edge = connection(selection.id);
        traced[edge.id] = COPY.reading.connectionLine(
          nameOf(edge.from), nameOf(edge.to));
      }

      function readingLines() {
        var components = [];
        Object.keys(located).forEach(function (id) {
          located[id].forEach(function (line) { components.push(line); });
        });
        var connections = Object.keys(traced).map(function (id) {
          return traced[id];
        });
        return { components: components, connections: connections };
      }

      function drawReading() {
        var current = state();
        var lines = readingLines();
        var wanted = Boolean(current.collect || current.recap);
        var anything = lines.components.length || lines.connections.length;

        if (!wanted || !anything) {
          /* Emptied as well as hidden: a hidden list still holding what the
             learner read before a reset is a difference two resets would not
             agree on. */
          clear(readingBody);
          reading.hidden = true;
          return;
        }
        readingTitle.textContent = COPY.reading.title;
        readingLead.textContent = COPY.reading.lead;
        clear(readingBody);

        [[COPY.reading.componentsTitle, lines.components],
         [COPY.reading.connectionsTitle, lines.connections]]
          .forEach(function (part) {
            if (!part[1].length) { return; }
            var heading = document.createElement("h4");
            heading.className = "reading__heading";
            heading.textContent = part[0];
            readingBody.appendChild(heading);
            var list = document.createElement("ul");
            list.className = "reading__list";
            part[1].forEach(function (line) {
              var item = document.createElement("li");
              item.textContent = line;
              list.appendChild(item);
            });
            readingBody.appendChild(list);
          });
        reading.hidden = false;
      }

      /* --- the emphasis control --------------------------------------------
         Quietens one group so the other stands out. It changes no word on any
         box, so nothing is ever carried by it. */

      function buildEmphasis() {
        emphasisLegend.textContent = COPY.emphasis.legend;
        emphasisNote.textContent = COPY.emphasis.note;
        clear(emphasisOptions);
        COPY.emphasis.options.forEach(function (option) {
          var label = document.createElement("label");
          label.className = "control control--choice";

          var input = document.createElement("input");
          input.type = "radio";
          input.name = shell.namespace + "-emphasis";
          input.value = option.value;
          input.setAttribute("data-emphasis-option", option.value);
          input.id = shell.namespace + "-emphasis-" + option.value;
          label.setAttribute("for", input.id);
          input.addEventListener("change", function () {
            emphasis = option.value;
            nodesRoot.setAttribute("data-emphasis", emphasis);
            shell.announce(COPY.announce.emphasis(option.label));
          });

          label.appendChild(input);
          span(label, "control__text", option.label);
          emphasisOptions.appendChild(label);
        });
      }

      function syncEmphasis() {
        shell.$$("[data-emphasis-option]", emphasisOptions)
          .forEach(function (input) {
            input.checked = input.getAttribute("data-emphasis-option") === emphasis;
          });
        nodesRoot.setAttribute("data-emphasis", emphasis);
      }

      /* --- the tasks --------------------------------------------------------
         What this state is waiting for. Rendered only once any worked example
         on the state has run, so no unaided reading is asked for before a
         worked one. */

      function taskList() { return state().tasks || []; }

      function tasksReady() { return !state().worked || shown; }

      function drawTasks() {
        var list = taskList();
        if (!list.length || !tasksReady()) {
          tasks.hidden = true;
          clear(tasksList);
          return;
        }
        tasksTitle.textContent =
          list.length > 1 ? COPY.tasks.titleMany : COPY.tasks.title;
        clear(tasksList);
        list.forEach(function (task) {
          var item = document.createElement("li");
          item.className = "task";
          item.setAttribute("data-task", task.id);
          item.setAttribute("data-done", done[task.id] ? "yes" : "no");
          span(item, "task__text", task.text);
          span(item, "task__state",
            done[task.id] ? COPY.tasks.done : COPY.tasks.todo);
          tasksList.appendChild(item);
        });
        tasks.hidden = false;
      }

      function allDone() {
        var list = taskList();
        var everyTask = list.every(function (task) { return done[task.id]; });
        if (!state().statements) { return list.length > 0 && everyTask; }
        return COPY.statements.every(function (each) {
          return settled[each.id];
        });
      }

      function finishTask(task) {
        done[task.id] = true;
        if (task.done) {
          block(feedback, task.done, "good");
          shell.announce(
            COPY.announce.taskDone(task.done.cue,
              TermTips.plain(task.done.body[0])), { immediate: true });
        }
        drawTasks();
        settle();
      }

      /** Called after anything that could complete a task. */
      function checkTasks() {
        if (!tasksReady() || complete) { return; }
        taskList().forEach(function (task) {
          if (done[task.id] || task.kind === "choice") { return; }
          if (!selection || selection.source !== "learner") { return; }
          var wanted = task.kind === "node" ? "node" : "conn";
          if (selection.kind === wanted && selection.id === task.target) {
            finishTask(task);
          }
        });
      }

      /** Every reading on this state is done: name the principle, offer the
          route onward. */
      function settle() {
        if (complete || !allDone()) { return; }
        complete = true;
        if (state().principle) { block(principle, state().principle, null); }
        shell.announce(COPY.announce.stateDone);
        offerNext();
      }

      /* --- the question ------------------------------------------------------
         A choice the view rules out is answered with the reason and the
         question stays open, so the learner corrects a reading rather than
         collecting a mark. Nothing is counted, and nothing is ever put beyond
         use: pressing an answered control again re-reads its reason. */

      function drawChoices() {
        clear(choices);
        var list = state().choices;
        if (!list || !tasksReady()) { return; }
        list.forEach(function (choice) {
          var button = document.createElement("button");
          button.type = "button";
          /* A span rather than textContent: the mark below is appended to
             this button, and a bare text node beside an appended element is
             harder to keep in reading order. */
          span(button, "choice__label", COPY.choiceText[choice.id]);
          button.setAttribute("data-choice", choice.id);
          button.addEventListener("click", function () {
            answer(choice, button);
          });
          choices.appendChild(button);
        });
      }

      function mark(button, kind) {
        var detail = COPY.choiceMarks[kind];
        button.setAttribute("data-state", kind);
        var glyph = span(button, "choice__mark", detail.glyph);
        glyph.setAttribute("aria-hidden", "true");
        span(button, "visually-hidden", " " + detail.label);
      }

      function answer(choice, button) {
        var already = answered;
        block(feedback, choice.feedback, choice.correct ? "good" : "warn");
        if (!button.getAttribute("data-state")) {
          mark(button, choice.correct ? "correct" : "rejected");
        }
        shell.announce(
          COPY.announce.taskDone(choice.feedback.cue,
            TermTips.plain(choice.feedback.body[0])), { immediate: true });

        if (!choice.correct || already) { return; }
        answered = true;
        taskList().forEach(function (task) {
          if (task.kind === "choice" && !done[task.id]) {
            done[task.id] = true;
          }
        });
        drawTasks();
        settle();
      }

      /* --- the six statements ------------------------------------------------
         The one task the scenario checker deliberately cannot validate. Three
         of the six are readable off the view; the other three each turn on
         something a deployment view has no field for. */

      function drawStatements() {
        if (!state().statements) {
          statements.hidden = true;
          clear(statementsList);
          return;
        }
        statementsLabel.textContent = COPY.tasks.title;
        statementsTitle.textContent = COPY.tasks.statementsTitle;
        statementsLead.textContent = COPY.tasks.statementsLead;
        clear(statementsList);

        COPY.statements.forEach(function (each) {
          var item = document.createElement("li");
          item.className = "statement";
          item.setAttribute("data-statement", each.id);
          span(item, "statement__text", each.text);

          var row = document.createElement("div");
          row.className = "statement__controls";
          [["shown", COPY.tasks.shownLabel],
           ["notShown", COPY.tasks.notShownLabel]].forEach(function (option) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "statement__choice";
            button.setAttribute("data-verdict", option[0]);
            span(button, "choice__label", option[1]);
            button.addEventListener("click", function () {
              answerStatement(each, option[0], button);
            });
            row.appendChild(button);
          });
          item.appendChild(row);

          var verdict = span(item, "statement__settled", "");
          verdict.hidden = true;
          statementsList.appendChild(item);
        });

        showStatementProgress();
        statements.hidden = false;
      }

      function showStatementProgress() {
        statementsProgress.textContent = COPY.tasks.statementProgress(
          Object.keys(settled).length, COPY.statements.length);
      }

      /* Settled in place rather than by redrawing the list: the learner has
         just pressed one of these controls, and rebuilding the row would take
         the focus ring off the control they pressed. */
      function answerStatement(each, verdict, button) {
        var right = (verdict === "shown") === Boolean(each.shown);
        var content = right ? each.feedback : each.wrong;
        block(feedback, content, right ? "good" : "warn");
        shell.announce(
          COPY.announce.statement(content.cue,
            TermTips.plain(content.body[0])), { immediate: true });

        if (!button.getAttribute("data-state")) {
          mark(button, right ? "correct" : "rejected");
        }
        if (!right || settled[each.id]) { return; }

        settled[each.id] = verdict;
        var row = shell.$('[data-statement="' + each.id + '"]');
        row.setAttribute("data-settled", verdict);
        var note = row.querySelector(".statement__settled");
        note.textContent = verdict === "shown"
          ? COPY.tasks.settledShown : COPY.tasks.settledNotShown;
        note.hidden = false;
        showStatementProgress();
        settle();
      }

      /* --- the pieces of a state --------------------------------------------- */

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

      function renderKeyTerms(current) {
        clear(keyTermsList);
        var wanted = current.keyTerms || [];
        if (!wanted.length) {
          keyTerms.hidden = true;
          return;
        }
        keyTermsTitle.textContent = COPY.keyTermsTitle;
        wanted.forEach(function (key) {
          var entry = COPY.glossary[key];
          var item = document.createElement("div");
          item.className = "key-terms__item";
          var list = document.createElement("dl");
          list.className = "key-terms__pair";
          pair(list, entry.term, entry.definition);
          item.appendChild(list);
          keyTermsList.appendChild(item);
        });
        keyTerms.hidden = false;
      }

      function renderRecap() {
        recapReadTitle.textContent = COPY.recap.readTitle;
        recapLimitsTitle.textContent = COPY.recap.limitsTitle;
        clear(recapRead);
        clear(recapLimits);
        COPY.recap.readLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapRead.appendChild(item);
        });
        COPY.recap.limitLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapLimits.appendChild(item);
        });
        recap.hidden = false;
      }

      /* --- the learner's own system -----------------------------------------
         Three fields that answer while they are being typed into. Nothing
         here is saved by a control: what is typed is in the note already, so
         the acknowledgement has to say that rather than pretend to perform
         it. Three of them, in the order a doubt arrives: a word beside the
         field, a count under all three, and the note's own lines below that.

         The one control is the route to the note, not the thing that fills
         it, and it says what will be there on arrival. */

      /** The lines the exported note will carry from these fields, tidied.
          One place, so the preview on screen and the note cannot disagree. */
      function ownLines() {
        var lines = [];
        COPY.ownWork.fields.forEach(function (field) {
          var value = (written[field.id] || "").replace(/\s+/g, " ").trim();
          if (!value) { return; }
          lines.push({ label: field.label, value: value });
        });
        return lines;
      }

      function buildOwnWork() {
        ownLabel.textContent = COPY.tasks.title;
        ownTitle.textContent = COPY.ownWork.title;
        ownLead.textContent = COPY.ownWork.lead;
        ownPreviewTitle.textContent = COPY.ownWork.previewTitle;
        ownNote.textContent = COPY.ownWork.note;
        ownGo.textContent = COPY.ownWork.action;
        clear(ownFields);
        COPY.ownWork.fields.forEach(function (field) {
          var wrapper = document.createElement("div");
          wrapper.className = "control";

          var label = document.createElement("label");
          label.className = "control__label";
          label.textContent = field.label;

          var input = document.createElement("input");
          input.type = "text";
          input.className = "control__text";
          input.setAttribute("data-own", field.id);
          input.id = shell.namespace + "-own-" + field.id;
          label.setAttribute("for", input.id);
          input.addEventListener("input", function () {
            written[field.id] = input.value;
            drawOwnWork();
          });

          var mark = document.createElement("span");
          mark.className = "control__state";
          mark.setAttribute("data-own-state", field.id);

          wrapper.appendChild(label);
          wrapper.appendChild(input);
          wrapper.appendChild(mark);
          ownFields.appendChild(wrapper);
        });
      }

      /** Redrawn on every keystroke, announced only when the count changes:
          a live region that spoke on every character would be unusable. */
      function drawOwnWork(quiet) {
        var lines = ownLines();
        var total = COPY.ownWork.fields.length;

        shell.$$("[data-own-state]", ownFields).forEach(function (mark) {
          var filled = Boolean(
            (written[mark.getAttribute("data-own-state")] || "").trim());
          mark.textContent = filled
            ? COPY.ownWork.fieldSaved : COPY.ownWork.fieldEmpty;
          mark.setAttribute("data-filled", filled ? "yes" : "no");
        });

        ownSummary.textContent = COPY.ownWork.lineCount(lines.length, total);

        clear(ownPreviewList);
        lines.forEach(function (line) {
          var item = document.createElement("li");
          span(item, "own-work__preview-label", line.label);
          span(item, "own-work__preview-value", line.value);
          ownPreviewList.appendChild(item);
        });
        ownPreview.hidden = lines.length === 0;

        if (!quiet && lines.length !== counted) {
          shell.announce(COPY.ownWork.lineCount(lines.length, total));
        }
        counted = lines.length;
      }

      function syncOwnWork() {
        shell.$$("[data-own]", ownFields).forEach(function (input) {
          input.value = written[input.getAttribute("data-own")] || "";
        });
        drawOwnWork(true);
      }

      /* Not a save. The lines are in the note already; this says how many of
         them are there and puts the learner in front of it. */
      ownGo.addEventListener("click", function () {
        var said = COPY.ownWork.confirmed(ownLines().length);
        ownConfirm.textContent = said;
        ownConfirm.hidden = false;
        shell.announce(said, { immediate: true });
        var copyButton = shell.$("[data-artefact-copy]");
        if (copyButton) { copyButton.focus(); }
      });

      /* --- rendering one state ------------------------------------------------ */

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
        taught(panelBody, current.body);

        if (current.hint) {
          tips.write(hint, current.hint, defined());
          hint.hidden = false;
        } else {
          hint.hidden = true;
          clear(hint);
        }

        feedback.hidden = true;
        clear(feedback);
        principle.hidden = true;
        clear(principle);
        closing.hidden = true;
        nextLead.hidden = true;

        /* The x-ray is the workspace and is on screen for every state that
           has a view. The recap has none: nothing on it is about a particular
           view, and a diagram with nothing to do on it is a control that does
           nothing. */
        var hasView = !current.recap;
        xray.hidden = !hasView;
        readout.hidden = !hasView;
        if (hasView) {
          drawView();
        } else {
          /* Emptied as well as hidden. A hidden element still holding the
             last view is a difference two resets would not agree on, and it
             is text a reader could still reach. */
          clear(nodesRoot);
          clear(links);
          viewTitle.textContent = "";
          viewNote.textContent = "";
          focusNote.textContent = "";
          focusNote.hidden = true;
          linksBlock.hidden = true;
          linksTitle.textContent = "";
          linksEmpty.hidden = true;
        }
        drawMarks();
        drawReadout();

        /* The emphasis control arrives on the state that teaches the
           distinction it helps with, and stays for every state after it that
           draws a view — an aid that vanished once its lesson was over would
           be a control the learner had to remember rather than reach for.
           Where it is absent the setting goes back to Nothing, because a
           switch the learner can no longer see must not still be changing
           what is drawn. */
        if (!current.emphasis) { emphasis = "none"; }
        emphasisGroup.hidden = !(current.emphasis && hasView);
        syncEmphasis();

        renderKeyTerms(current);
        drawStatements();
        drawTasks();
        drawChoices();
        drawReading();

        recap.hidden = !current.recap;
        if (current.recap) { renderRecap(); }
        ownWork.hidden = !current.ownWork;
        if (current.ownWork) { syncOwnWork(); }
        else { ownConfirm.hidden = true; }

        if (current.closing) {
          taught(closing, current.closing);
          closing.hidden = false;
        }

        /* A state with something still to do has no route onward until it is
           done. Only a state with its own action, or a worked example still
           to run, shows one straight away. */
        advance.hidden = true;
        if (current.action) {
          advance.hidden = false;
          advance.textContent = current.action;
        } else if (current.worked && !shown) {
          advance.hidden = false;
          advance.textContent = current.workedAction;
        }

        progress.textContent = COPY.progress(index + 1, COPY.states.length);
        markArtefactPhase();

        if (focusPanel) { panelTitle.focus(); }
      }

      function offerNext() {
        if (finished()) { return; }
        nextLead.textContent = COPY.advanceLead(COPY.states[index + 1].title);
        nextLead.hidden = false;
        advance.hidden = false;
        advance.textContent = index === COPY.states.length - 2
          ? COPY.finishLabel : COPY.continueLabel;
        advance.focus();
      }

      /* --- advancing ----------------------------------------------------------- */

      /* Where the learner has to act, once a demonstration has finished.
         Pressing the demonstration hides the control that was pressed, which
         takes the keyboard focus to nowhere, and draws the readout, the
         reason and the reading all at once — so the reading can end up below
         the fold with nothing on screen having changed where the learner was
         looking. Both are the same defect: the page moved on and the learner
         was not taken with it.

         WHERE THE READING IS A SELECTION ON THE VIEW, an ordinary focus is
         the whole fix: the view has not moved, and scrolling the panel would
         take the boxes off screen instead.

         WHERE THE READING IS A CHOICE IN THE PANEL, focus alone is not
         enough. A focus scroll aligns to the nearest edge, which puts the
         first control at the bottom of the window and leaves the rest of the
         question under it. So the focus goes to the task, which is the
         sentence to read first, and the question is centred, which is the
         only alignment that puts all of it on screen. */
      function focusWork() {
        var choice = state().choices ? shell.$("[data-choice]") : null;
        if (!choice) {
          tasksTitle.focus();
          return;
        }
        tasksTitle.focus({ preventScroll: true });
        choice.scrollIntoView({ block: "center" });
      }

      /* The worked example. It selects something on the learner's behalf and
         says so, on the box and in the readout, so that a demonstration is
         never mistaken for something they did. */
      function runWorked() {
        var current = state();
        shown = true;
        if (current.worked.select.kind === "node") {
          selectNode(current.worked.select.target, "worked");
        } else {
          selectConnection(current.worked.select.target, "worked");
        }
        block(feedback, current.worked, null);
        drawTasks();
        drawChoices();
        if (!taskList().length) {
          if (current.principle) { block(principle, current.principle, null); }
          complete = true;
          offerNext();
        } else {
          advance.hidden = true;
          checkTasks();
          /* Unless the demonstration itself finished the state, in which
             case offerNext has already taken the focus to the way onward. */
          if (!complete) { focusWork(); }
        }
      }

      advance.addEventListener("click", function () {
        var current = state();

        if (current.worked && !shown) {
          runWorked();
          return;
        }
        if (finished()) { return; }

        index += 1;
        shown = false;
        done = {};
        answered = false;
        complete = false;
        selection = null;
        render();

        if (finished()) {
          shell.announce(COPY.announce.finished, { immediate: true });
        }
      });

      /* --- the artefact ---------------------------------------------------------
         What the learner did: the components they located, the connections
         they traced, how they settled the six statements, and whatever they
         wrote about a system of their own. A box the activity selected for
         them is not in it, and a field left blank is not in it. */

      function statementSection(wanted) {
        var lines = [];
        COPY.statements.forEach(function (each) {
          if (!settled[each.id] || Boolean(each.shown) !== wanted) { return; }
          lines.push("- " + each.text);
        });
        return lines;
      }

      function ownSection() {
        return ownLines().map(function (line) {
          return "- **" + line.label + "** " + line.value;
        });
      }

      ArtefactExport.register(shell.root, function () {
        if (!finished()) {
          return { ready: false, reason: COPY.artefactNotReady };
        }

        var lines = readingLines();
        var parts = ["# " + COPY.artefactHeading, COPY.artefactIntro];

        function push(heading, rows) {
          if (!rows.length) { return; }
          parts.push("## " + heading, rows.join("\n"));
        }

        if (!lines.components.length && !lines.connections.length) {
          parts.push(COPY.artefactNothingRead);
        }
        push(COPY.artefactComponentsHeading,
          lines.components.map(function (line) { return "- " + line; }));
        push(COPY.artefactConnectionsHeading,
          lines.connections.map(function (line) { return "- " + line; }));
        push(COPY.artefactShownHeading, statementSection(true));
        push(COPY.artefactNotShownHeading, statementSection(false));
        push(COPY.artefactOwnHeading, ownSection());
        parts.push("---", COPY.artefactNote);

        return {
          ready: true,
          filename: "read-the-deployment-diagram",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset -----------------------------------------------------------------
         Everything: the state pointer, the selection and every mark it left,
         the emphasis setting, the tasks, the settled statements, what the
         learner read, and what they typed. A reset that leaves one box still
         reading Selected is the commonest defect in this kind of activity. */

      shell.onReset(function () {
        index = 0;
        selection = null;
        emphasis = "none";
        shown = false;
        done = {};
        settled = {};
        answered = false;
        complete = false;
        located = {};
        traced = {};
        written = {};
        counted = 0;
        ownConfirm.hidden = true;
        ownConfirm.textContent = "";
        syncOwnWork();
        render({ silent: true });
      });

      lead.textContent = COPY.lead;
      renderObjectives();
      buildKey();
      buildEmphasis();
      buildOwnWork();

      shell.reset({ silent: true });
      shell.announce(COPY.announce.ready, { immediate: true });
    });
})();
