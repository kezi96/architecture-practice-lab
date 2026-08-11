/* =========================================================================
   Draw what you found — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE ONE COMPUTED THING, DERIVED FROM WHERE A CLAIM CAME FROM. No card
   declares whether it is a fact. Each declares an origin, and what it is
   falls out of that:

       checked → fact      remembered → assumption
       chosen  → decision  unknown    → open question

   The view is computed from what the learner filed and WHERE they filed it,
   so a remembered claim put in the fact bin really does draw a solid line.
   Whether that filing holds is worked out by comparing the origin with the
   bin, and the sentence explaining a mismatch is looked up by the pair —
   never authored against a card.

   THE VIEW IS A DRAWING, AND THE CLAIMS LIST IS ITS TEXT EQUIVALENT. Every
   connector carries a number; the list below carries the same number, the
   two systems, what the connection is and what it is drawn as. The list is
   never hidden, and it is what the export is built from.

   THE GEOMETRY IS DELIBERATELY DULL. Nodes sit where the estate declares,
   in a two-column grid on a wide screen. A connector between two nodes in
   the same column runs down the column's centre; between two in the same
   row it runs along the row's centre; otherwise it leaves horizontally,
   turns in the gutter BETWEEN the columns, and arrives horizontally. Every
   segment lies in a band that holds no node, so no connector crosses one.

   Below the breakpoint there is one column and every connector runs down its
   own lane in the left channel, which is clear of every node by
   construction. The view is re-laid out, never withdrawn.

   NO ANIMATION AND NO TIMER beyond the resize debounce the layout needs.
   ========================================================================= */

(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  /* --- the grid, in user units. The SVG scales to its box. --------------- */
  var NODE_W = 168;
  var NODE_H = 58;
  var GUTTER_X = 76;
  var GUTTER_Y = 56;
  var PAD = 10;
  var LANE = 14;       // one connector's lane in the narrow channel
  var ARROW = 8;

  /** Below this the view is one column and connectors use the channel. */
  var TWO_COLUMN_MIN_PX = 560;

  ActivityShell.attachAll('[data-activity="draw-what-you-found"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');
      var questionLabel = shell.$('[data-hook="question-label"]');
      var questionText = shell.$('[data-hook="question-text"]');

      var view = shell.$('[data-hook="view"]');
      var canvas = shell.$('[data-hook="canvas"]');
      var viewEmpty = shell.$('[data-hook="view-empty"]');
      var claimsTitle = shell.$('[data-hook="claims-title"]');
      var claimsLead = shell.$('[data-hook="claims-lead"]');
      var claimsList = shell.$('[data-hook="claims-list"]');

      var bins = shell.$('[data-hook="bins"]');
      var binsList = shell.$('[data-hook="bins-list"]');

      var tray = shell.$('[data-hook="tray"]');
      var trayLabel = shell.$('[data-hook="tray-label"]');
      var trayTitle = shell.$('[data-hook="tray-title"]');
      var trayLead = shell.$('[data-hook="tray-lead"]');
      var trayList = shell.$('[data-hook="tray-list"]');

      var found = shell.$('[data-hook="found"]');
      var foundTitle = shell.$('[data-hook="found-title"]');
      var foundLead = shell.$('[data-hook="found-lead"]');
      var foundList = shell.$('[data-hook="found-list"]');

      var keyTerms = shell.$('[data-hook="key-terms"]');
      var keyTermsTitle = shell.$('[data-hook="key-terms-title"]');
      var keyTermsList = shell.$('[data-hook="key-terms-list"]');

      var recap = shell.$('[data-hook="recap"]');
      var recapAskTitle = shell.$('[data-hook="recap-ask-title"]');
      var recapAsk = shell.$('[data-hook="recap-ask"]');
      var recapLimitsTitle = shell.$('[data-hook="recap-limits-title"]');
      var recapLimits = shell.$('[data-hook="recap-limits"]');

      var retrieval = shell.$('[data-hook="retrieval"]');
      var retrievalLabel = shell.$('[data-hook="retrieval-label"]');
      var retrievalTitle = shell.$('[data-hook="retrieval-title"]');
      var retrievalLead = shell.$('[data-hook="retrieval-lead"]');
      var retrievalProgress = shell.$('[data-hook="retrieval-progress"]');
      var retrievalList = shell.$('[data-hook="retrieval-list"]');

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
      var readout = shell.$('[data-hook="readout"]');
      var readoutTitle = shell.$('[data-hook="readout-title"]');
      var readoutEmpty = shell.$('[data-hook="readout-empty"]');
      var readoutBody = shell.$('[data-hook="readout-body"]');
      var tasks = shell.$('[data-hook="tasks"]');
      var tasksTitle = shell.$('[data-hook="tasks-title"]');
      var tasksList = shell.$('[data-hook="tasks-list"]');
      var feedback = shell.$('[data-hook="feedback"]');
      var principle = shell.$('[data-hook="principle"]');
      var closing = shell.$('[data-hook="closing"]');
      var nextLead = shell.$('[data-hook="next-lead"]');
      var advance = shell.$('[data-hook="advance"]');
      var progress = shell.$('[data-hook="progress"]');

      var artefactLead = shell.$('[data-hook="artefact-lead"]');
      var artefactBlock = shell.$("[data-artefact-export]");

      var tips = TermTips.forActivity({
        shell: shell, glossary: COPY.glossary
      });

      var BIN = {};
      COPY.board.bins.forEach(function (b) { BIN[b.id] = b; });
      var ESTATE = {};
      COPY.board.estates.forEach(function (e) { ESTATE[e.id] = e; });
      var CARD = {};
      var NODE = {};
      var EDGE = {};
      COPY.board.estates.forEach(function (estate) {
        estate.cards.forEach(function (c) { CARD[c.id] = c; });
        estate.nodes.forEach(function (n) { NODE[n.id] = n; });
        estate.edges.forEach(function (e) { EDGE[e.id] = e; });
      });

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var shown = 0;
      var done = {};
      var complete = false;
      var keepFeedback = false;

      var filed = {};        // card id -> bin id
      var selection = null;  // {kind, id, source}
      var readBins = {};     // bin id -> true
      var claimed = {};      // card id -> the claim line the learner produced
      var kept = {};         // card id -> the constraint line, kept off a view
      var answered = {};
      var written = {};
      var counted = 0;

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }
      function estate() {
        return state().estate ? ESTATE[state().estate] : null;
      }

      function clear(target) {
        while (target.firstChild) { target.removeChild(target.firstChild); }
      }

      function defined() { return state().keyTerms || []; }

      function taught(target, lines) {
        clear(target);
        (lines || []).forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
      }

      function block(target, content, tone, append) {
        if (!append) { clear(target); }
        if (tone) { target.setAttribute("data-tone", tone); }
        else { target.removeAttribute("data-tone"); }
        if (content.cue) {
          var v = document.createElement("p");
          v.className = "feedback__verdict";
          v.textContent = content.cue;
          target.appendChild(v);
        }
        (content.body || []).forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
        target.hidden = false;
      }

      function span(parent, className, text) {
        var el = document.createElement("span");
        el.className = className;
        el.textContent = text;
        parent.appendChild(el);
        return el;
      }

      function fact(target, label, value) {
        var row = document.createElement("div");
        row.className = "readout__row";
        span(row, "readout__label", label);
        span(row, "readout__value", value);
        target.appendChild(row);
        return row;
      }

      /* =====================================================================
         THE DERIVATION. Where the claim came from decides what it is.
         ================================================================== */

      var FROM_ORIGIN = {
        checked: "fact",
        remembered: "assumption",
        chosen: "decision",
        unknown: "open"
      };

      /** What a bin claims about anything filed in it. */
      function binClass(binId) {
        return FROM_ORIGIN[BIN[binId].origin];
      }

      /** What a card actually is, from its source. */
      function cardClass(cardId) {
        return FROM_ORIGIN[CARD[cardId].origin];
      }

      function soundlyFiled(cardId) {
        var binId = filed[cardId];
        return Boolean(binId) && binClass(binId) === cardClass(cardId);
      }

      /** Why a filing does not hold. Looked up by the pair, never authored. */
      function mismatchWhy(cardId) {
        var binId = filed[cardId];
        if (!binId || soundlyFiled(cardId)) { return null; }
        return COPY.mismatch[CARD[cardId].origin][binClass(binId)];
      }

      function offered() { return state().offer || []; }

      /** Cards of this estate that have been filed. */
      function filedHere() {
        var here = estate();
        if (!here) { return []; }
        return here.cards.filter(function (c) { return filed[c.id]; });
      }

      /** The connections on the view: every filed card that supports one. */
      function drawnEdges() {
        return filedHere().filter(function (c) { return c.supports; })
          .map(function (c) {
            return {
              edge: EDGE[c.supports],
              card: c,
              status: binClass(filed[c.id]),
              detail: c.detail
            };
          });
      }

      /** The systems on the view: every endpoint of a drawn connection. */
      function drawnNodes() {
        var seen = {};
        var order = [];
        var here = estate();
        drawnEdges().forEach(function (drawn) {
          [drawn.edge.from, drawn.edge.to].forEach(function (id) {
            if (!seen[id]) { seen[id] = true; }
          });
        });
        if (!here) { return []; }
        here.nodes.forEach(function (n) { if (seen[n.id]) { order.push(n); } });
        return order;
      }

      function claimLines() {
        return drawnEdges().map(function (drawn, at) {
          return {
            at: at + 1,
            edge: drawn.edge,
            text: COPY.view.claimLine(NODE[drawn.edge.from].name,
              NODE[drawn.edge.to].name, drawn.detail,
              COPY.statuses[drawn.status]),
            status: drawn.status
          };
        });
      }

      /* =====================================================================
         THE DRAWING. Pure geometry, then one pass of elements.
         ================================================================== */

      function svg(name, attributes) {
        var node = document.createElementNS(SVG_NS, name);
        Object.keys(attributes).forEach(function (key) {
          node.setAttribute(key, String(attributes[key]));
        });
        return node;
      }

      function twoColumn() {
        var width = view.clientWidth || 0;
        return width === 0 || width >= TWO_COLUMN_MIN_PX;
      }

      /** Where every drawn system sits, and how big the canvas has to be. */
      function layout(nodes, edgeCount, wide) {
        var places = {};
        if (wide) {
          var cols = 0;
          var rows = 0;
          nodes.forEach(function (n) {
            cols = Math.max(cols, n.col + 1);
            rows = Math.max(rows, n.row + 1);
          });
          nodes.forEach(function (n) {
            places[n.id] = {
              x: PAD + n.col * (NODE_W + GUTTER_X),
              y: PAD + n.row * (NODE_H + GUTTER_Y),
              col: n.col, row: n.row
            };
          });
          return {
            places: places, wide: true,
            width: PAD * 2 + cols * NODE_W + (cols - 1) * GUTTER_X,
            height: PAD * 2 + rows * NODE_H + (rows - 1) * GUTTER_Y
          };
        }
        var channel = PAD + edgeCount * LANE + 6;
        nodes.forEach(function (n, at) {
          places[n.id] = {
            x: channel,
            y: PAD + at * (NODE_H + GUTTER_Y),
            col: 0, row: at
          };
        });
        return {
          places: places, wide: false, channel: channel,
          width: channel + NODE_W + PAD,
          height: PAD * 2 + nodes.length * NODE_H +
            Math.max(0, nodes.length - 1) * GUTTER_Y
        };
      }

      /** An orthogonal path from one system to another, in empty bands. */
      function route(from, to, plan, lane) {
        var a = plan.places[from];
        var b = plan.places[to];
        var midA = { x: a.x + NODE_W / 2, y: a.y + NODE_H / 2 };
        var midB = { x: b.x + NODE_W / 2, y: b.y + NODE_H / 2 };

        if (plan.wide && a.col === b.col && Math.abs(a.row - b.row) === 1) {
          var down = b.row > a.row;
          return [
            { x: midA.x, y: down ? a.y + NODE_H : a.y },
            { x: midA.x, y: down ? b.y : b.y + NODE_H }
          ];
        }
        if (plan.wide && a.row === b.row && a.col !== b.col) {
          var right = b.col > a.col;
          return [
            { x: right ? a.x + NODE_W : a.x, y: midA.y },
            { x: right ? b.x : b.x + NODE_W, y: midB.y }
          ];
        }
        if (plan.wide) {
          // Turn in the gutter between the two columns: no node lives there.
          var lower = Math.min(a.col, b.col);
          var turn = PAD + (lower + 1) * NODE_W + lower * GUTTER_X +
            GUTTER_X / 2;
          var leaveRight = b.col > a.col;
          return [
            { x: leaveRight ? a.x + NODE_W : a.x, y: midA.y },
            { x: turn, y: midA.y },
            { x: turn, y: midB.y },
            { x: leaveRight ? b.x : b.x + NODE_W, y: midB.y }
          ];
        }
        // One column: out to the left, down its own lane, back in.
        var laneX = PAD + lane * LANE;
        return [
          { x: a.x, y: midA.y },
          { x: laneX, y: midA.y },
          { x: laneX, y: midB.y },
          { x: b.x, y: midB.y }
        ];
      }

      function pathData(points) {
        return points.map(function (p, at) {
          return (at === 0 ? "M" : "L") + p.x + " " + p.y;
        }).join(" ");
      }

      /** The arrowhead comes from the last segment, so it never detaches. */
      function arrow(points) {
        var end = points[points.length - 1];
        var before = points[points.length - 2];
        var dx = end.x - before.x;
        var dy = end.y - before.y;
        if (Math.abs(dx) >= Math.abs(dy)) {
          var sx = dx >= 0 ? -1 : 1;
          return [end.x, end.y, end.x + sx * ARROW, end.y - ARROW / 1.6,
            end.x + sx * ARROW, end.y + ARROW / 1.6];
        }
        var sy = dy >= 0 ? -1 : 1;
        return [end.x, end.y, end.x - ARROW / 1.6, end.y + sy * ARROW,
          end.x + ARROW / 1.6, end.y + sy * ARROW];
      }

      function drawView() {
        clear(canvas);
        var lines = claimLines();
        var nodes = drawnNodes();
        viewEmpty.textContent = COPY.view.empty;
        if (!nodes.length) {
          viewEmpty.hidden = false;
          canvas.setAttribute("viewBox", "0 0 10 10");
          view.setAttribute("data-empty", "yes");
          return;
        }
        viewEmpty.hidden = true;
        view.removeAttribute("data-empty");

        var plan = layout(nodes, lines.length, twoColumn());
        canvas.setAttribute("viewBox",
          "0 0 " + plan.width + " " + plan.height);
        canvas.setAttribute("preserveAspectRatio", "xMinYMin meet");
        canvas.setAttribute("data-columns", plan.wide ? "2" : "1");

        lines.forEach(function (line, at) {
          var points = route(line.edge.from, line.edge.to, plan, at + 1);
          var group = svg("g", { class: "edge", "data-edge": line.edge.id });
          group.setAttribute("data-status", line.status);
          group.appendChild(svg("path", {
            class: "edge__line", d: pathData(points), fill: "none"
          }));
          var head = arrow(points);
          group.appendChild(svg("polygon", {
            class: "edge__head",
            points: head[0] + "," + head[1] + " " + head[2] + "," + head[3] +
              " " + head[4] + "," + head[5]
          }));
          var badgeAt = points[Math.floor(points.length / 2) - 1];
          group.appendChild(svg("circle", {
            class: "edge__badge", cx: badgeAt.x, cy: badgeAt.y, r: 10
          }));
          var number = svg("text", {
            class: "edge__number", x: badgeAt.x, y: badgeAt.y + 4,
            "text-anchor": "middle"
          });
          number.textContent = String(line.at);
          group.appendChild(number);
          canvas.appendChild(group);
        });

        nodes.forEach(function (node) {
          var at = plan.places[node.id];
          var group = svg("g", { class: "node", "data-node": node.id });
          group.appendChild(svg("rect", {
            class: "node__box", x: at.x, y: at.y,
            width: NODE_W, height: NODE_H, rx: 4
          }));
          var name = svg("text", {
            class: "node__name", x: at.x + NODE_W / 2, y: at.y + NODE_H / 2 + 5,
            "text-anchor": "middle"
          });
          name.textContent = node.name;
          group.appendChild(name);
          canvas.appendChild(group);
        });
      }

      function drawClaims() {
        claimsTitle.textContent = COPY.view.claimsTitle;
        claimsLead.textContent = COPY.view.claimsLead;
        clear(claimsList);
        var lines = claimLines();
        lines.forEach(function (line) {
          var item = document.createElement("li");
          item.className = "claim";
          item.setAttribute("data-claim", line.edge.id);
          item.setAttribute("data-status", line.status);
          var self = document.createElement("button");
          self.type = "button";
          self.className = "claim__self";
          span(self, "claim__number", String(line.at));
          span(self, "claim__text", line.text);
          span(self, "claim__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectEdge(line.edge.id, "learner");
          });
          item.appendChild(self);
          claimsList.appendChild(item);
        });
      }

      /* --- the bins ---------------------------------------------------------- */

      function offeredBins() { return state().bins || []; }

      function inBin(binId) {
        return filedHere().filter(function (c) {
          return filed[c.id] === binId;
        });
      }

      function moveRow(cardId, current) {
        var row = document.createElement("div");
        row.className = "card__moves";
        var label = document.createElement("p");
        label.className = "card__moves-label";
        label.textContent = current ? COPY.view.moveTo : COPY.view.fileIn;
        row.appendChild(label);
        var options = document.createElement("div");
        options.className = "card__options";
        offeredBins().forEach(function (binId) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "card__option";
          button.setAttribute("data-file", cardId + ">" + binId);
          button.setAttribute("aria-pressed",
            current === binId ? "true" : "false");
          button.textContent = BIN[binId].name;
          button.addEventListener("click", function () {
            file(cardId, binId);
          });
          options.appendChild(button);
        });
        row.appendChild(options);
        return row;
      }

      function card(cardId, movable) {
        var data = CARD[cardId];
        var item = document.createElement("li");
        item.className = "card";
        item.setAttribute("data-card", cardId);
        if (filed[cardId]) {
          item.setAttribute("data-status", binClass(filed[cardId]));
          item.setAttribute("data-sound", soundlyFiled(cardId) ? "yes" : "no");
        }

        var self = document.createElement("button");
        self.type = "button";
        self.className = "card__self";
        span(self, "card__claim", data.claim);
        if (filed[cardId]) {
          span(self, "card__status", data.supports
            ? COPY.statuses[binClass(filed[cardId])]
            : COPY.view.offTheView);
        } else {
          span(self, "card__source", data.source);
          span(self, "card__state", COPY.view.notFiled);
        }
        span(self, "card__badge", "").hidden = true;
        self.addEventListener("click", function () {
          selectCard(cardId, "learner");
        });
        item.appendChild(self);
        if (movable) { item.appendChild(moveRow(cardId, filed[cardId] || null)); }
        return item;
      }

      function drawBins() {
        if (!offeredBins().length) {
          bins.hidden = true; clear(binsList); return;
        }
        clear(binsList);
        offeredBins().forEach(function (binId) {
          var data = BIN[binId];
          var item = document.createElement("li");
          item.className = "bin";
          item.setAttribute("data-bin", binId);
          item.setAttribute("data-class", binClass(binId));

          var head = document.createElement("button");
          head.type = "button";
          head.className = "bin__self";
          span(head, "bin__name", data.name);
          span(head, "bin__what", data.what);
          span(head, "bin__badge", "").hidden = true;
          head.addEventListener("click", function () {
            selectBin(binId, "learner");
          });
          item.appendChild(head);

          var holding = document.createElement("ul");
          holding.className = "bin__cards";
          holding.setAttribute("data-holding", binId);
          var here = inBin(binId);
          if (!here.length) {
            var empty = document.createElement("li");
            empty.className = "bin__empty";
            empty.textContent = COPY.view.binEmpty;
            holding.appendChild(empty);
          } else {
            here.forEach(function (c) {
              holding.appendChild(card(c.id, offered().indexOf(c.id) !== -1));
            });
          }
          item.appendChild(holding);
          binsList.appendChild(item);
        });
        bins.hidden = false;
      }

      function drawTray() {
        var waiting = offered().filter(function (id) { return !filed[id]; });
        if (!waiting.length) { tray.hidden = true; clear(trayList); return; }
        trayLabel.textContent = COPY.tasks.title;
        trayTitle.textContent = COPY.view.trayTitle;
        trayLead.textContent = COPY.view.trayLead;
        clear(trayList);
        waiting.forEach(function (id) { trayList.appendChild(card(id, true)); });
        tray.hidden = false;
      }

      function file(cardId, binId) {
        filed[cardId] = binId;
        selection = { kind: "card", id: cardId, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.announce.filed(CARD[cardId].claim,
          BIN[binId].name), { immediate: true });
        var why = mismatchWhy(cardId);
        block(feedback, {
          cue: soundlyFiled(cardId)
            ? COPY.statuses[binClass(binId)] : BIN[binId].name,
          body: [why || COPY.statusWhy[binClass(binId)]]
        }, why ? "warn" : "good");
        keepFeedback = true;
        checkTasks();
        keepFeedback = false;
        note();
        drawFound();
        restore('[data-file="' + cardId + ">" + binId + '"]');
      }

      function restore(selector) {
        var target = shell.$(selector);
        if (target && target.focus) { target.focus(); }
      }

      /* --- marks ---------------------------------------------------------------- */

      function markOne(nodes, attribute, kind) {
        nodes.forEach(function (node) {
          var mine = selection && selection.kind === kind &&
            selection.id === node.getAttribute(attribute);
          var badge = node.querySelector(".card__badge") ||
            node.querySelector(".bin__badge") ||
            node.querySelector(".claim__badge");
          if (mine) {
            node.setAttribute("data-mark", selection.source);
            if (badge) {
              badge.textContent = selection.source === "worked"
                ? COPY.badges.shown : COPY.badges.selected;
              badge.hidden = false;
            }
          } else {
            node.removeAttribute("data-mark");
            if (badge) { badge.textContent = ""; badge.hidden = true; }
          }
        });
      }

      function drawMarks() {
        markOne(shell.$$("[data-card]"), "data-card", "card");
        markOne(shell.$$("[data-bin]"), "data-bin", "bin");
        markOne(shell.$$("[data-claim]"), "data-claim", "edge");
        shell.$$("[data-edge]").forEach(function (node) {
          var mine = selection && selection.kind === "edge" &&
            selection.id === node.getAttribute("data-edge");
          if (mine) { node.setAttribute("data-mark", selection.source); }
          else { node.removeAttribute("data-mark"); }
        });
      }

      function redraw() {
        drawView();
        drawClaims();
        drawBins();
        drawTray();
        drawMarks();
      }

      /* --- selecting -------------------------------------------------------------- */

      function after(selector) {
        redraw();
        drawReadout();
        checkTasks();
        if (selector) { restore(selector); }
      }

      function selectBin(binId, source) {
        selection = { kind: "bin", id: binId, source: source };
        if (source === "learner") { readBins[binId] = true; }
        shell.announce(COPY.announce.selectedBin(BIN[binId].name,
          BIN[binId].what), { immediate: true });
        after('[data-bin="' + binId + '"] .bin__self');
      }

      function selectCard(cardId, source) {
        selection = { kind: "card", id: cardId, source: source };
        shell.announce(COPY.announce.selectedCard(CARD[cardId].claim,
          CARD[cardId].source), { immediate: true });
        after(null);
        drawMarks();
      }

      function selectEdge(edgeId, source) {
        selection = { kind: "edge", id: edgeId, source: source };
        var edge = EDGE[edgeId];
        var drawn = drawnEdges().filter(function (d) {
          return d.edge.id === edgeId;
        })[0];
        shell.announce(COPY.announce.selectedEdge(NODE[edge.from].name,
          NODE[edge.to].name, COPY.statuses[drawn.status]),
          { immediate: true });
        after(null);
        drawMarks();
      }

      /* --- what the learner put on a view ------------------------------------------- */

      /* Only what THIS step handed the learner, and only while it is still
         filed where its own source puts it. A note the state filed for them
         is never in `offer`, so the worked example produces nothing. */
      function note() {
        var here = estate();
        if (!here || state().worked) { return; }
        offered().forEach(function (id) {
          var data = CARD[id];
          if (!soundlyFiled(id)) {
            delete claimed[id];
            delete kept[id];
            return;
          }
          if (data.supports) {
            claimed[id] = COPY.found.line(here.name,
              COPY.view.claimLine(NODE[EDGE[data.supports].from].name,
                NODE[EDGE[data.supports].to].name, data.detail,
                COPY.statuses[cardClass(id)]));
          } else {
            kept[id] = COPY.found.constraintLine(here.name, data.claim,
              data.source);
          }
        });
      }

      function inOrder(record) {
        var lines = [];
        COPY.board.estates.forEach(function (e) {
          e.cards.forEach(function (c) {
            if (record[c.id]) { lines.push(record[c.id]); }
          });
        });
        return lines;
      }

      function foundLines() { return inOrder(claimed); }
      function keptLines() { return inOrder(kept); }

      function drawFound() {
        var lines = foundLines();
        if (!lines.length) { clear(foundList); found.hidden = true; return; }
        foundTitle.textContent = COPY.found.title;
        foundLead.textContent = COPY.found.lead;
        clear(foundList);
        lines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          foundList.appendChild(item);
        });
        found.hidden = false;
      }

      /* --- the readout ---------------------------------------------------------------- */

      function readoutCard(cardId) {
        var data = CARD[cardId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.claim;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.cardSource, data.source);
        fact(readoutBody, COPY.readout.cardSupports, data.supports
          ? NODE[EDGE[data.supports].from].name + " → " +
            NODE[EDGE[data.supports].to].name
          : COPY.view.supportsNothing);
        if (!filed[cardId]) {
          fact(readoutBody, COPY.readout.cardFiled, COPY.view.notFiled);
          return;
        }
        fact(readoutBody, COPY.readout.cardFiled, BIN[filed[cardId]].name);
        var why = mismatchWhy(cardId);
        fact(readoutBody, COPY.readout.cardStatus, data.supports
          ? COPY.statuses[binClass(filed[cardId])] : COPY.view.offTheView);
        fact(readoutBody, COPY.readout.edgeWhy,
          why || COPY.statusWhy[binClass(filed[cardId])]);
      }

      function readoutBin(binId) {
        var data = BIN[binId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.binWhat, data.what);
        var here = inBin(binId);
        fact(readoutBody, COPY.readout.binHolding, here.length
          ? COPY.view.binHolds(here.length) : COPY.view.binEmpty);
      }

      function readoutEdge(edgeId) {
        var edge = EDGE[edgeId];
        var drawn = drawnEdges().filter(function (d) {
          return d.edge.id === edgeId;
        })[0];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = NODE[edge.from].name + " → " + NODE[edge.to].name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.edgeDetail, drawn.detail);
        fact(readoutBody, COPY.readout.edgeStatus, COPY.statuses[drawn.status]);
        fact(readoutBody, COPY.readout.edgeWhy, COPY.statusWhy[drawn.status]);
        fact(readoutBody, COPY.readout.edgeSource, drawn.card.source);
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
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }
        if (selection.kind === "bin") { readoutBin(selection.id); }
        else if (selection.kind === "edge") { readoutEdge(selection.id); }
        else { readoutCard(selection.id); }
      }

      /* --- the tasks ------------------------------------------------------------------- */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown >= 1; }

      function taskSatisfied(task) {
        if (task.kind === "readBins") {
          return offeredBins().every(function (b) { return readBins[b]; });
        }
        if (task.kind === "filedAll") {
          return offered().every(function (id) { return filed[id]; });
        }
        if (task.kind === "filedIn") {
          return filed[task.card] === task.bin;
        }
        if (task.kind === "allSound") {
          return offered().every(function (id) { return soundlyFiled(id); });
        }
        return false;
      }

      function drawTasks() {
        var list = taskList();
        if (!list.length || !tasksReady()) {
          tasks.hidden = true; clear(tasksList); return;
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
          var word = span(item, "task__state",
            done[task.id] ? COPY.tasks.done : COPY.tasks.todo);
          if (!done[task.id] && task.kind === "filedAll") {
            var made = offered().filter(function (id) { return filed[id]; })
              .length;
            if (made) {
              word.textContent = COPY.tasks.filedOf(made, offered().length);
            }
          }
          if (!done[task.id] && task.kind === "readBins") {
            var seen = offeredBins().filter(function (b) { return readBins[b]; })
              .length;
            if (seen) {
              word.textContent = COPY.tasks.filedOf(seen, offeredBins().length);
            }
          }
          tasksList.appendChild(item);
        });
        tasks.hidden = false;
      }

      function checkTasks() {
        if (!tasksReady() || complete) { drawTasks(); return; }
        var list = taskList();
        for (var at = 0; at < list.length; at += 1) {
          var task = list[at];
          if (done[task.id]) { continue; }
          if (!taskSatisfied(task)) { break; }
          done[task.id] = true;
          if (task.done) {
            block(feedback, task.done, "good", keepFeedback);
            shell.announce(COPY.announce.taskDone(task.done.cue,
              TermTips.plain(task.done.body[0])), { immediate: true });
          }
        }
        drawTasks();
        settle();
      }

      function allDone() {
        var list = taskList();
        return list.length > 0 && list.every(function (t) { return done[t.id]; });
      }

      function settle() {
        if (complete || !allDone()) { return; }
        complete = true;
        if (state().principle) { block(principle, state().principle, null); }
        shell.announce(COPY.announce.stateDone);
        offerNext();
      }

      /* --- the retrieval check ------------------------------------------------------------ */

      function drawRetrieval() {
        if (!state().retrieval) {
          retrieval.hidden = true; clear(retrievalList); return;
        }
        retrievalLabel.textContent = COPY.tasks.title;
        retrievalTitle.textContent = COPY.retrieval.title;
        retrievalLead.textContent = COPY.retrieval.lead;
        clear(retrievalList);
        COPY.retrieval.items.forEach(function (item) {
          var row = document.createElement("li");
          row.className = "check";
          row.setAttribute("data-check", item.id);
          span(row, "check__text", item.text);
          var options = document.createElement("div");
          options.className = "check__options";
          item.options.forEach(function (option) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "check__option";
            button.setAttribute("data-option", option.id);
            span(button, "check__option-text", option.text);
            button.addEventListener("click", function () {
              answerCheck(item, option, button, row);
            });
            options.appendChild(button);
          });
          row.appendChild(options);
          var why = document.createElement("p");
          why.className = "check__why";
          why.setAttribute("data-why", item.id);
          why.hidden = true;
          row.appendChild(why);
          retrievalList.appendChild(row);
        });
        showRetrievalProgress();
        retrieval.hidden = false;
      }

      function showRetrievalProgress() {
        retrievalProgress.textContent = COPY.retrieval.progress(
          Object.keys(answered).length, COPY.retrieval.items.length);
      }

      function answerCheck(item, option, button, row) {
        var why = row.querySelector("[data-why]");
        why.textContent = option.why;
        why.hidden = false;
        why.setAttribute("data-tone", option.fits ? "good" : "warn");
        if (!button.getAttribute("data-state")) {
          button.setAttribute("data-state", option.fits ? "fits" : "rejected");
          span(button, "check__mark",
            option.fits ? COPY.retrieval.fits : COPY.retrieval.rejected);
        }
        if (option.fits) { answered[item.id] = true; }
        showRetrievalProgress();
        shell.announce(option.why, { immediate: true });
      }

      /* --- the pieces of a state ------------------------------------------------------------ */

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
        if (!wanted.length) { keyTerms.hidden = true; return; }
        keyTermsTitle.textContent = COPY.keyTermsTitle;
        wanted.forEach(function (key) {
          var entry = COPY.glossary[key];
          var pair = document.createElement("dl");
          pair.className = "key-terms__pair";
          var dt = document.createElement("dt");
          var dd = document.createElement("dd");
          dt.textContent = entry.term;
          dd.textContent = entry.definition;
          pair.appendChild(dt);
          pair.appendChild(dd);
          keyTermsList.appendChild(pair);
        });
        keyTerms.hidden = false;
      }

      function renderRecap() {
        recapAskTitle.textContent = COPY.recap.askTitle;
        recapLimitsTitle.textContent = COPY.recap.limitsTitle;
        clear(recapAsk);
        clear(recapLimits);
        COPY.recap.askLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapAsk.appendChild(item);
        });
        COPY.recap.limitLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapLimits.appendChild(item);
        });
        recap.hidden = false;
      }

      /* --- the learner's own view ------------------------------------------------------------- */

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

      function drawOwnWork(quiet) {
        var lines = ownLines();
        var total = COPY.ownWork.fields.length;
        shell.$$("[data-own-state]", ownFields).forEach(function (mark) {
          var filledIn = Boolean(
            (written[mark.getAttribute("data-own-state")] || "").trim());
          mark.textContent = filledIn
            ? COPY.ownWork.fieldSaved : COPY.ownWork.fieldEmpty;
          mark.setAttribute("data-filled", filledIn ? "yes" : "no");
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

      ownGo.addEventListener("click", function () {
        var said = COPY.ownWork.confirmed(ownLines().length);
        ownConfirm.textContent = said;
        ownConfirm.hidden = false;
        shell.announce(said, { immediate: true });
        var copyButton = shell.$("[data-artefact-copy]");
        if (copyButton) { copyButton.focus(); }
      });

      /* --- rendering one state ---------------------------------------------------------------- */

      function markArtefactPhase() {
        var ready = finished();
        artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
        artefactLead.textContent =
          ready ? COPY.artefactLead : COPY.artefactLeadPending;
      }

      function workedStages() {
        return state().worked ? state().worked.stages : [];
      }

      function render(options) {
        var current = state();
        var focusPanel = !(options && options.silent);

        if (current.signal) {
          signalText.textContent = current.signal;
          signal.hidden = false;
        } else { signal.hidden = true; }

        panelTitle.textContent = current.title;
        taught(panelBody, current.body);

        if (current.hint) {
          tips.write(hint, current.hint, defined());
          hint.hidden = false;
        } else { hint.hidden = true; clear(hint); }

        feedback.hidden = true; clear(feedback);
        principle.hidden = true; clear(principle);
        closing.hidden = true;
        nextLead.hidden = true;

        var here = estate();
        board.hidden = !here;
        readout.hidden = !here;

        filed = {};
        Object.keys(current.file || {}).forEach(function (id) {
          filed[id] = current.file[id];
        });

        if (here) {
          boardTitle.textContent = COPY.view.title;
          boardNote.textContent = COPY.view.note;
          questionLabel.textContent = COPY.view.questionLabel;
          questionText.textContent = here.question;
          redraw();
        } else {
          clear(binsList); clear(trayList); clear(claimsList); clear(canvas);
          boardTitle.textContent = ""; boardNote.textContent = "";
          questionLabel.textContent = ""; questionText.textContent = "";
          bins.hidden = true;
          tray.hidden = true;
        }

        drawReadout();
        renderKeyTerms(current);
        drawTasks();
        drawRetrieval();
        drawFound();

        recap.hidden = !current.recap;
        if (current.recap) { renderRecap(); }
        ownWork.hidden = !current.ownWork;
        if (current.ownWork) { syncOwnWork(); }
        else { ownConfirm.hidden = true; }

        if (current.closing) {
          taught(closing, current.closing);
          closing.hidden = false;
        }

        advance.hidden = true;
        if (current.action) {
          advance.hidden = false;
          advance.textContent = current.action;
        } else if (current.worked && shown < workedStages().length) {
          advance.hidden = false;
          advance.textContent = shown === 0
            ? current.workedIntro : workedStages()[shown - 1].next;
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

      /* --- advancing -------------------------------------------------------------------------- */

      function runWorked() {
        var stages = workedStages();
        var stage = stages[shown];
        filed[stage.file.card] = stage.file.bin;
        selection = {
          kind: stage.select.kind, id: stage.select.id, source: "worked"
        };
        shown += 1;
        redraw();
        drawReadout();
        block(feedback, stage, null);
        if (shown < stages.length) {
          advance.textContent = stage.next;
          advance.focus();
          return;
        }
        advance.hidden = true;
        if (state().principle) { block(principle, state().principle, null); }
        complete = true;
        offerNext();
      }

      advance.addEventListener("click", function () {
        var current = state();
        if (current.worked && shown < workedStages().length) {
          runWorked();
          return;
        }
        if (finished()) { return; }
        index += 1;
        shown = 0;
        done = {};
        complete = false;
        selection = null;
        readBins = {};
        render();
        if (finished()) {
          shell.announce(COPY.announce.finished, { immediate: true });
        }
      });

      /* --- the view is re-laid out when the box changes ---------------------------------------- */

      var resizeTimer = null;
      if (window.addEventListener) {
        window.addEventListener("resize", function () {
          if (resizeTimer) { window.clearTimeout(resizeTimer); }
          resizeTimer = window.setTimeout(function () {
            resizeTimer = null;
            if (estate()) { drawView(); drawMarks(); }
          }, 120);
        });
      }

      /* --- the artefact ------------------------------------------------------------------------ */

      function ownSection() {
        return ownLines().map(function (line) {
          return "- **" + line.label + "** " + line.value;
        });
      }

      ArtefactExport.register(shell.root, function () {
        if (!finished()) {
          return { ready: false, reason: COPY.artefactNotReady };
        }
        var parts = ["# " + COPY.artefactHeading, COPY.artefactIntro];
        function push(heading, rows) {
          if (!rows.length) { return; }
          parts.push("## " + heading, rows.join("\n"));
        }
        var lines = foundLines().map(function (line) { return "- " + line; });
        if (!lines.length) { parts.push(COPY.artefactNothingFiled); }
        push(COPY.artefactViewHeading, lines);
        push(COPY.artefactConstraintHeading,
          keptLines().map(function (l) { return "- " + l; }));
        push(COPY.artefactOwnHeading, ownSection());
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "draw-what-you-found",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset -------------------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        shown = 0;
        done = {};
        complete = false;
        selection = null;
        readBins = {};
        claimed = {};
        kept = {};
        answered = {};
        written = {};
        counted = 0;
        ownConfirm.hidden = true;
        ownConfirm.textContent = "";
        syncOwnWork();
        render({ silent: true });
      });

      lead.textContent = COPY.lead;
      renderObjectives();
      buildOwnWork();

      shell.reset({ silent: true });
      shell.announce(COPY.announce.ready, { immediate: true });

      /* Exposed for the headless run, which derives the same classifications
         and the same geometry and compares. Nothing on the page reads it. */
      shell.root.aplCardClass = cardClass;
      shell.root.aplBinClass = binClass;
      shell.root.aplRoute = function (fromId, toId, nodes, count, wide, lane) {
        return route(fromId, toId, layout(nodes, count, wide), lane);
      };
      shell.root.aplGrid = {
        NODE_W: NODE_W, NODE_H: NODE_H,
        GUTTER_X: GUTTER_X, GUTTER_Y: GUTTER_Y, PAD: PAD, LANE: LANE
      };
    });
})();
