/* =========================================================================
   Wire them up — behaviour
   -------------------------------------------------------------------------
   An eight-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE FOUR COMPUTED THINGS. No consequence is authored against a pairing.
   Running the estate derives all of them from the wires that exist:

     unmet     requirement.demands.filter(d => !iface.gives.includes(d.tag))
     waiting   the transitive closure over blocking wires, from any system
               nothing blocking arrives at
     reaching  to.kind === "store" && to.owner !== from
     fan-out   one webhook interface carrying more than one wire

   A SYSTEM AND THE STORE IT OWNS ARE ONE UNIT for the waiting chain. The
   Order Service reads its own database with a blocking query, and counting
   that would make every caller wait for the database from the first state —
   true, and nothing this activity is teaching.

   THE ARROW IS DERIVED, NOT DRAWN BY HAND. An interface declares the system
   that publishes it and whether messages arrive there or leave from it, and
   the wire's ends come from that. Choosing the interface is choosing the
   direction, which is the point of state two.

   GEOMETRY, DELIBERATELY DULL. Systems sit in declared cells. A connector is
   one of three cases — along a row, down a column, or through the gutter
   between the rows — and every segment lies in a band that provably holds no
   system. There is no dragging and no physics.

   NO ANSWER LEAKAGE. A wire says nothing about its consequences until the
   estate has been run.
   ========================================================================= */

(function () {
  "use strict";

  /* -----------------------------------------------------------------------
     Pure geometry. Numbers only — no DOM — so the focused tests can check the
     routing rather than a copy of it.
     -------------------------------------------------------------------- */

  var NODE_W = 200;
  var NODE_H = 74;
  var GAP_X = 74;
  var GAP_Y = 70;
  var PAD = 16;
  var LANE = 13;
  var ARROW = 8;

  function cellX(col) { return PAD + col * (NODE_W + GAP_X); }
  function cellY(row) { return PAD + row * (NODE_H + GAP_Y); }
  function midX(col) { return cellX(col) + NODE_W / 2; }
  function midY(row) { return cellY(row) + NODE_H / 2; }

  /* Clear across the full width: no system occupies it at any column. */
  function gutterY(rowA, rowB) {
    return cellY(Math.max(rowA, rowB)) - GAP_Y / 2;
  }

  function canvasSize(grid) {
    return {
      width: PAD * 2 + grid.cols * NODE_W + (grid.cols - 1) * GAP_X,
      height: PAD * 2 + grid.rows * NODE_H + (grid.rows - 1) * GAP_Y
    };
  }

  /** The three cases, and nothing else. Returns [[x, y], …]. */
  function route(a, b, lane) {
    var shift = lane * LANE;
    if (a.row === b.row) {
      var y = midY(a.row) + shift;
      return [
        [a.col < b.col ? cellX(a.col) + NODE_W : cellX(a.col), y],
        [b.col < a.col ? cellX(b.col) + NODE_W : cellX(b.col), y]
      ];
    }
    if (a.col === b.col) {
      var x = midX(a.col) + shift;
      return [
        [x, a.row < b.row ? cellY(a.row) + NODE_H : cellY(a.row)],
        [x, b.row < a.row ? cellY(b.row) + NODE_H : cellY(b.row)]
      ];
    }
    var band = gutterY(a.row, b.row);
    return [
      [midX(a.col) + shift, a.row < b.row ? cellY(a.row) + NODE_H : cellY(a.row)],
      [midX(a.col) + shift, band],
      [midX(b.col) + shift, band],
      [midX(b.col) + shift, b.row < a.row ? cellY(b.row) + NODE_H : cellY(b.row)]
    ];
  }

  /** An arrowhead on the final segment, so it always sits on its own line. */
  function arrowPoints(path) {
    var end = path[path.length - 1];
    var before = path[path.length - 2];
    var dx = end[0] - before[0];
    var dy = end[1] - before[1];
    if (Math.abs(dx) > Math.abs(dy)) {
      var sx = dx > 0 ? -1 : 1;
      return [[end[0], end[1]],
        [end[0] + sx * ARROW, end[1] - ARROW * 0.7],
        [end[0] + sx * ARROW, end[1] + ARROW * 0.7]];
    }
    var sy = dy > 0 ? -1 : 1;
    return [[end[0], end[1]],
      [end[0] - ARROW * 0.7, end[1] + sy * ARROW],
      [end[0] + ARROW * 0.7, end[1] + sy * ARROW]];
  }

  /** The middle of the longest segment: always clear of both systems. */
  function badgeAt(path) {
    var best = 0;
    var at = 0;
    for (var i = 0; i < path.length - 1; i += 1) {
      var span2 = Math.abs(path[i + 1][0] - path[i][0]) +
        Math.abs(path[i + 1][1] - path[i][1]);
      if (span2 > best) { best = span2; at = i; }
    }
    return {
      x: (path[at][0] + path[at + 1][0]) / 2,
      y: (path[at][1] + path[at + 1][1]) / 2
    };
  }

  function points(path) {
    return path.map(function (p) { return p[0] + "," + p[1]; }).join(" ");
  }

  var SVG_NS = "http://www.w3.org/2000/svg";

  /* Enough to tell the styles apart without colour. The wire list names each
     style in words, so this is a second channel rather than the only one. */
  var DASHES = {
    api: "",
    query: "2 3",
    queue: "11 6",
    event: "4 5",
    webhook: "13 4 3 4",
    file: "1 7"
  };

  ActivityShell.attachAll('[data-activity="wire-them-up"]', function (shell) {

    var lead = shell.$('[data-hook="lead"]');
    var objectives = shell.$('[data-hook="objectives"]');
    var objectivesTitle = shell.$('[data-hook="objectives-title"]');
    var objectivesLead = shell.$('[data-hook="objectives-lead"]');
    var objectivesList = shell.$('[data-hook="objectives-list"]');

    var board = shell.$('[data-hook="board"]');
    var boardTitle = shell.$('[data-hook="board-title"]');
    var boardNote = shell.$('[data-hook="board-note"]');
    var canvasSvg = shell.$('[data-hook="canvas-svg"]');
    var nodesTitle = shell.$('[data-hook="nodes-title"]');
    var nodesList = shell.$('[data-hook="nodes"]');
    var wiresTitle = shell.$('[data-hook="wires-title"]');
    var wiresList = shell.$('[data-hook="wires"]');
    var wiresEmpty = shell.$('[data-hook="wires-empty"]');
    var runBlock = shell.$('[data-hook="run-block"]');
    var runButton = shell.$('[data-hook="run"]');
    var runTitle = shell.$('[data-hook="run-title"]');
    var runNote = shell.$('[data-hook="run-note"]');
    var findingsList = shell.$('[data-hook="findings"]');

    var bench = shell.$('[data-hook="bench"]');
    var benchLabel = shell.$('[data-hook="bench-label"]');
    var benchTitle = shell.$('[data-hook="bench-title"]');
    var benchList = shell.$('[data-hook="bench-list"]');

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
      glossary: COPY.glossary, namespace: shell.namespace
    });

    var SYSTEM = {};
    var IFACE = {};
    var REQUIREMENT = {};
    COPY.estate.systems.forEach(function (s) { SYSTEM[s.id] = s; });
    COPY.estate.interfaces.forEach(function (i) { IFACE[i.id] = i; });
    COPY.estate.requirements.forEach(function (r) { REQUIREMENT[r.id] = r; });

    /* --- state ---------------------------------------------------------- */

    var index = 0;
    var chosen = {};        // requirement id -> interface id
    var ran = false;
    var findings = [];
    var selection = null;   // {kind: "system"|"wire"|"requirement", id, source}
    var readWires = {};     // requirement id -> the line the learner read
    var shown = false;
    var done = {};
    var answered = {};
    var written = {};
    var counted = 0;
    var complete = false;

    function state() { return COPY.states[index]; }
    function finished() { return index >= COPY.states.length - 1; }

    /* --- the estate this step is about ---------------------------------- */

    function systems() {
      return COPY.estate.systems.filter(function (s) {
        return s.set === state().set;
      });
    }

    /* Fixed, open and shown, in declared order. A requirement with no part in
       the current step is not on the page at all. */
    function liveRequirements() {
      var current = state();
      return COPY.estate.requirements.filter(function (r) {
        return Object.prototype.hasOwnProperty.call(current.fixed || {}, r.id) ||
          (current.open || []).indexOf(r.id) !== -1 ||
          (current.show || []).indexOf(r.id) !== -1;
      });
    }

    function openRequirements() {
      return (state().open || []).map(function (id) { return REQUIREMENT[id]; });
    }

    function viaFor(requirement, ifaceId) {
      var match = null;
      requirement.via.forEach(function (option) {
        if (option.iface === ifaceId) { match = option; }
      });
      return match;
    }

    /** Standing wires first, then one per wired requirement, in order. */
    function wires() {
      var out = [];
      COPY.estate.standing.forEach(function (standing) {
        if (standing.set !== state().set) { return; }
        out.push({
          id: standing.id, from: standing.from, to: standing.to,
          iface: standing.iface, requirement: null
        });
      });
      liveRequirements().forEach(function (requirement) {
        var ifaceId = chosen[requirement.id];
        if (!ifaceId) { return; }
        var option = viaFor(requirement, ifaceId);
        if (!option) { return; }
        out.push({
          id: "wire-" + requirement.id, from: option.from, to: option.to,
          iface: ifaceId, requirement: requirement.id
        });
      });
      return out;
    }

    function styleOf(wireRow) { return COPY.styles[IFACE[wireRow.iface].style]; }

    function ownsStore(from, to) {
      return SYSTEM[to].kind === "store" && SYSTEM[to].owner === from;
    }

    /* --- THE FOUR COMPUTED THINGS --------------------------------------- */

    function unmetFor(requirement) {
      var ifaceId = chosen[requirement.id];
      if (!ifaceId) { return null; }
      var gives = IFACE[ifaceId].gives;
      return requirement.demands.filter(function (demand) {
        return gives.indexOf(demand.tag) === -1;
      });
    }

    function blockingWires(drawn) {
      return drawn.filter(function (wireRow) {
        return styleOf(wireRow).blocking && !ownsStore(wireRow.from, wireRow.to);
      });
    }

    /** Every system reachable from an origin along blocking wires. */
    function waitingChains(drawn) {
      var edges = blockingWires(drawn);
      var onward = {};
      var arrives = {};
      edges.forEach(function (edge) {
        (onward[edge.from] = onward[edge.from] || []).push(edge.to);
        arrives[edge.to] = true;
      });
      var out = [];
      Object.keys(onward).forEach(function (origin) {
        if (arrives[origin]) { return; }
        var seen = [];
        var queue = onward[origin].slice();
        while (queue.length) {
          var next = queue.shift();
          if (seen.indexOf(next) !== -1) { continue; }
          seen.push(next);
          (onward[next] || []).forEach(function (t) { queue.push(t); });
        }
        if (seen.length >= 2) { out.push({ origin: origin, chain: seen }); }
      });
      return out;
    }

    function runFindings() {
      var drawn = wires();
      var out = [];

      liveRequirements().forEach(function (requirement) {
        var unmet = unmetFor(requirement);
        if (unmet === null) {
          out.push({
            severity: "unmet",
            moment: COPY.board.noWire(requirement.name),
            text: requirement.need,
            wires: []
          });
          return;
        }
        unmet.forEach(function (demand) {
          out.push({
            severity: "unmet",
            moment: requirement.name + " — " + COPY.needWords[demand.tag],
            text: demand.ifMissing,
            wires: ["wire-" + requirement.id]
          });
        });
      });

      drawn.forEach(function (wireRow) {
        if (SYSTEM[wireRow.to].kind !== "store") { return; }
        if (SYSTEM[wireRow.to].owner === wireRow.from) { return; }
        out.push({
          severity: "coupling",
          moment: COPY.board.reachesMoment,
          text: COPY.board.reachesStore(SYSTEM[wireRow.from].name,
            SYSTEM[wireRow.to].name, SYSTEM[SYSTEM[wireRow.to].owner].name),
          wires: [wireRow.id]
        });
      });

      waitingChains(drawn).forEach(function (chain) {
        out.push({
          severity: "coupling",
          moment: COPY.board.waitsMoment,
          text: COPY.board.waitsFor(SYSTEM[chain.origin].name,
            chain.chain.map(function (id) { return SYSTEM[id].name; })),
          wires: blockingWires(drawn).map(function (w) { return w.id; })
        });
      });

      COPY.estate.interfaces.forEach(function (iface) {
        if (iface.style !== "webhook") { return; }
        var carried = drawn.filter(function (wireRow) {
          return wireRow.iface === iface.id;
        });
        if (carried.length < 2) { return; }
        out.push({
          severity: "coupling",
          moment: COPY.board.sharedMoment,
          text: COPY.board.sharedHook(SYSTEM[iface.at].name, carried.length),
          wires: carried.map(function (w) { return w.id; })
        });
      });

      return out;
    }

    function countOf(severity) {
      return findings.filter(function (f) { return f.severity === severity; })
        .length;
    }

    function flagged(wireId) {
      var mark = null;
      findings.forEach(function (finding) {
        if (finding.wires.indexOf(wireId) === -1) { return; }
        if (finding.severity === "unmet") { mark = "unmet"; }
        else if (mark !== "unmet") { mark = "coupling"; }
      });
      return mark;
    }

    /* --- small DOM helpers ---------------------------------------------- */

    function clear(t) { while (t.firstChild) { t.removeChild(t.firstChild); } }
    function defined() { return state().keyTerms || []; }

    function taught(target, lines) {
      clear(target);
      lines.forEach(function (line) {
        var p = document.createElement("p");
        tips.write(p, line, defined());
        target.appendChild(p);
      });
    }

    function block(target, content, tone) {
      clear(target);
      if (tone) { target.setAttribute("data-tone", tone); }
      else { target.removeAttribute("data-tone"); }
      if (content.cue) {
        var v = document.createElement("p");
        v.className = "feedback__verdict";
        v.textContent = content.cue;
        target.appendChild(v);
      }
      content.body.forEach(function (line) {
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
      row.className = "readout__fact";
      span(row, "readout__label", label);
      span(row, "readout__value", value);
      target.appendChild(row);
    }

    function factList(target, label, values) {
      var row = document.createElement("div");
      row.className = "readout__fact";
      span(row, "readout__label", label);
      var list = document.createElement("ul");
      list.className = "readout__list";
      values.forEach(function (value) {
        var item = document.createElement("li");
        item.textContent = value;
        list.appendChild(item);
      });
      row.appendChild(list);
      target.appendChild(row);
    }

    function svgNode(name, attributes) {
      var node = document.createElementNS(SVG_NS, name);
      Object.keys(attributes).forEach(function (key) {
        node.setAttribute(key, attributes[key]);
      });
      return node;
    }

    /* --- the canvas ------------------------------------------------------ */

    /** Two wires between the same pair of cells sit either side of centre. */
    function lanes(drawn) {
      var byPair = {};
      drawn.forEach(function (wireRow) {
        var key = [wireRow.from, wireRow.to].sort().join("|");
        (byPair[key] = byPair[key] || []).push(wireRow.id);
      });
      var out = {};
      Object.keys(byPair).forEach(function (key) {
        var group = byPair[key];
        group.forEach(function (id, at) {
          out[id] = group.length === 1 ? 0 : (at === 0 ? -1 : 1);
        });
      });
      return out;
    }

    function drawCanvas() {
      var size = canvasSize(COPY.estate.grid);
      clear(canvasSvg);
      canvasSvg.setAttribute("viewBox", "0 0 " + size.width + " " + size.height);

      var drawn = wires();
      var lane = lanes(drawn);

      drawn.forEach(function (wireRow, at) {
        var iface = IFACE[wireRow.iface];
        var path = route(SYSTEM[wireRow.from], SYSTEM[wireRow.to],
          lane[wireRow.id]);
        var group = svgNode("g", {
          "data-wire": wireRow.id, "data-style": iface.style
        });
        var mark = ran ? flagged(wireRow.id) : null;
        if (mark) { group.setAttribute("data-state", mark); }
        if (selection && selection.kind === "wire" &&
            selection.id === wireRow.id) {
          group.setAttribute("data-mark", selection.source);
        }

        var line = svgNode("polyline", {
          "class": "canvas__wire", points: points(path), fill: "none",
          "stroke-linejoin": "round"
        });
        if (DASHES[iface.style]) {
          line.setAttribute("stroke-dasharray", DASHES[iface.style]);
        }
        group.appendChild(line);
        group.appendChild(svgNode("polygon", {
          "class": "canvas__arrow", points: points(arrowPoints(path))
        }));

        var spot = badgeAt(path);
        group.appendChild(svgNode("circle", {
          "class": "canvas__badge", cx: String(spot.x), cy: String(spot.y),
          r: "10"
        }));
        var number = svgNode("text", {
          "class": "canvas__number", x: String(spot.x),
          y: String(spot.y + 4), "text-anchor": "middle"
        });
        number.textContent = String(at + 1);
        group.appendChild(number);
        canvasSvg.appendChild(group);
      });

      systems().forEach(function (system) {
        var group = svgNode("g", {
          "data-node": system.id, "data-kind": system.kind
        });
        if (selection && selection.kind === "system" &&
            selection.id === system.id) {
          group.setAttribute("data-mark", selection.source);
        }
        group.appendChild(svgNode("rect", {
          "class": "canvas__box", x: String(cellX(system.col)),
          y: String(cellY(system.row)), width: String(NODE_W),
          height: String(NODE_H), rx: "6"
        }));
        var name = svgNode("text", {
          "class": "canvas__name", x: String(midX(system.col)),
          y: String(cellY(system.row) + 31), "text-anchor": "middle"
        });
        name.textContent = system.name;
        group.appendChild(name);
        var kind = svgNode("text", {
          "class": "canvas__kind", x: String(midX(system.col)),
          y: String(cellY(system.row) + 52), "text-anchor": "middle"
        });
        kind.textContent = COPY.kindWords[system.kind];
        group.appendChild(kind);
        canvasSvg.appendChild(group);
      });
    }

    /* --- the systems and the wires, as text ------------------------------
       The drawing is aria-hidden. These two lists say everything it says, in
       reading order, and they are the only representation on a narrow
       screen. They also carry the controls, because an SVG shape is a poor
       button and this activity has no need of one. */

    function drawNodes() {
      nodesTitle.textContent = COPY.board.nodesTitle;
      clear(nodesList);
      systems().forEach(function (system) {
        var item = document.createElement("li");
        item.className = "node";
        item.setAttribute("data-node-row", system.id);
        var button = document.createElement("button");
        button.type = "button";
        button.className = "node__self";
        span(button, "node__name", system.name);
        span(button, "node__kind", COPY.kindWords[system.kind]);
        button.addEventListener("click", function () {
          selectSystem(system.id, "learner");
        });
        item.appendChild(button);
        nodesList.appendChild(item);
      });
    }

    function drawWires() {
      wiresTitle.textContent = COPY.board.wiresTitle;
      wiresEmpty.textContent = COPY.board.wiresEmpty;
      clear(wiresList);
      var drawn = wires();
      wiresEmpty.hidden = drawn.length > 0;

      drawn.forEach(function (wireRow, at) {
        var iface = IFACE[wireRow.iface];
        var item = document.createElement("li");
        item.className = "wire";
        item.setAttribute("data-wire-row", wireRow.id);
        var mark = ran ? flagged(wireRow.id) : null;
        if (mark) { item.setAttribute("data-state", mark); }

        var button = document.createElement("button");
        button.type = "button";
        button.className = "wire__self";
        span(button, "wire__line", COPY.board.wireLine(at + 1,
          SYSTEM[wireRow.from].name, SYSTEM[wireRow.to].name, iface.name));
        span(button, "wire__style", COPY.styles[iface.style].name);
        if (!wireRow.requirement) {
          span(button, "wire__note", COPY.board.standingNote);
        }
        if (mark) {
          span(button, "wire__state", mark === "unmet"
            ? COPY.board.severityUnmet : COPY.board.severityCoupling);
        }
        span(button, "wire__badge", "").hidden = true;
        button.addEventListener("click", function () {
          selectWire(wireRow.id, "learner");
        });
        item.appendChild(button);
        wiresList.appendChild(item);
      });
    }

    function drawRun() {
      var wired = wires().filter(function (w) { return w.requirement; });
      runBlock.hidden = wired.length === 0;
      runTitle.textContent = COPY.board.resultTitle;
      runButton.textContent = ran ? COPY.board.rerunLabel : COPY.board.runLabel;
      clear(findingsList);

      if (!ran) {
        runNote.textContent = COPY.board.unrun;
        runNote.hidden = false;
        return;
      }
      if (!findings.length) {
        runNote.textContent = COPY.board.clean;
        runNote.hidden = false;
        return;
      }
      runNote.hidden = true;
      findings.forEach(function (finding) {
        var item = document.createElement("li");
        item.className = "finding";
        item.setAttribute("data-severity", finding.severity);
        span(item, "finding__severity", finding.severity === "unmet"
          ? COPY.board.severityUnmet : COPY.board.severityCoupling);
        span(item, "finding__moment", finding.moment);
        span(item, "finding__what", finding.text);
        findingsList.appendChild(item);
      });
    }

    /* --- the bench, where a requirement is given a wire ------------------ */

    function drawBench() {
      var open = openRequirements();
      if (!open.length) {
        bench.hidden = true;
        clear(benchList);
        return;
      }
      benchLabel.textContent = COPY.tasks.title;
      benchTitle.textContent = COPY.board.benchTitle;
      clear(benchList);

      open.forEach(function (requirement) {
        var item = document.createElement("li");
        item.className = "need";
        item.setAttribute("data-req-row", requirement.id);

        var head = document.createElement("button");
        head.type = "button";
        head.className = "need__self";
        span(head, "need__name", requirement.name);
        span(head, "need__text", requirement.need);
        head.addEventListener("click", function () {
          selectRequirement(requirement.id, "learner");
        });
        item.appendChild(head);

        var label = document.createElement("p");
        label.className = "need__label";
        label.textContent = COPY.board.carriedBy;
        item.appendChild(label);

        var options = document.createElement("div");
        options.className = "need__options";
        requirement.via.forEach(function (option) {
          var iface = IFACE[option.iface];
          var button = document.createElement("button");
          button.type = "button";
          button.className = "need__option";
          button.setAttribute("data-via", requirement.id + ">" + option.iface);
          button.setAttribute("aria-pressed",
            chosen[requirement.id] === option.iface ? "true" : "false");
          span(button, "need__option-name",
            COPY.board.optionLabel(iface.name, SYSTEM[iface.at].name));
          span(button, "need__option-style", COPY.styles[iface.style].name);
          button.addEventListener("click", function () {
            wireUp(requirement.id, option.iface);
          });
          options.appendChild(button);
        });
        item.appendChild(options);

        var status = document.createElement("p");
        status.className = "need__status";
        var ifaceId = chosen[requirement.id];
        if (ifaceId) {
          var via = viaFor(requirement, ifaceId);
          status.textContent = COPY.board.wiredAs(SYSTEM[via.from].name,
            SYSTEM[via.to].name, IFACE[ifaceId].name);
        } else {
          status.textContent = COPY.board.unwired;
        }
        item.appendChild(status);

        /* Absent until there is a wire to take away, rather than an inert
           control that promises something it cannot do. */
        if (ifaceId) {
          var remove = document.createElement("button");
          remove.type = "button";
          remove.className = "need__remove";
          remove.setAttribute("data-remove", requirement.id);
          remove.textContent = COPY.board.remove;
          remove.addEventListener("click", function () {
            unwire(requirement.id);
          });
          item.appendChild(remove);
        }

        benchList.appendChild(item);
      });
      bench.hidden = false;
    }

    /* --- marks ------------------------------------------------------------
       Selection never rebuilds a control, so the keyboard focus survives it. */

    function drawMarks() {
      shell.$$("[data-node-row]").forEach(function (item) {
        var mine = selection && selection.kind === "system" &&
          selection.id === item.getAttribute("data-node-row");
        if (mine) { item.setAttribute("data-mark", selection.source); }
        else { item.removeAttribute("data-mark"); }
      });
      shell.$$("[data-wire-row]").forEach(function (item) {
        var mine = selection && selection.kind === "wire" &&
          selection.id === item.getAttribute("data-wire-row");
        var badge = item.querySelector(".wire__badge");
        if (mine) {
          item.setAttribute("data-mark", selection.source);
          badge.textContent = selection.source === "worked"
            ? COPY.badges.shown : COPY.badges.selected;
          badge.hidden = false;
        } else {
          item.removeAttribute("data-mark");
          badge.textContent = "";
          badge.hidden = true;
        }
      });
      shell.$$("[data-req-row]").forEach(function (item) {
        var mine = selection && selection.kind === "requirement" &&
          selection.id === item.getAttribute("data-req-row");
        if (mine) { item.setAttribute("data-mark", selection.source); }
        else { item.removeAttribute("data-mark"); }
      });
    }

    function redrawEstate() {
      drawCanvas();
      drawNodes();
      drawWires();
      drawRun();
      drawBench();
      drawMarks();
    }

    /* --- wiring, and running ---------------------------------------------
       Wiring withdraws the last run: findings computed against a topology
       that no longer exists would be a lie on the page. */

    function wireUp(requirementId, ifaceId) {
      if (chosen[requirementId] !== ifaceId) {
        delete readWires[requirementId];
      }
      chosen[requirementId] = ifaceId;
      ran = false;
      findings = [];
      selection = { kind: "wire", id: "wire-" + requirementId,
        source: "learner" };
      redrawEstate();
      drawReadout();
      var option = viaFor(REQUIREMENT[requirementId], ifaceId);
      shell.announce(COPY.board.drew(REQUIREMENT[requirementId].name,
        SYSTEM[option.from].name, SYSTEM[option.to].name,
        IFACE[ifaceId].name), { immediate: true });
      checkTasks();
      drawFound();
      restore('[data-via="' + requirementId + ">" + ifaceId + '"]');
    }

    function unwire(requirementId) {
      delete chosen[requirementId];
      delete readWires[requirementId];
      ran = false;
      findings = [];
      selection = { kind: "requirement", id: requirementId, source: "learner" };
      redrawEstate();
      drawReadout();
      shell.announce(COPY.board.removed(REQUIREMENT[requirementId].name),
        { immediate: true });
      checkTasks();
      drawFound();
      restore('[data-req-row="' + requirementId + '"] .need__self');
    }

    /** The bench is rebuilt on every change, so put the focus back. */
    function restore(selector) {
      var target = shell.$(selector);
      if (target && target.focus) { target.focus(); }
    }

    function runEstate(source) {
      ran = true;
      findings = runFindings();
      redrawEstate();
      drawReadout();
      if (source !== "worked") {
        shell.announce(COPY.board.ran(countOf("unmet"), countOf("coupling")),
          { immediate: true });
      }
      checkTasks();
      drawFound();
    }

    runButton.addEventListener("click", function () { runEstate("learner"); });

    /* --- selecting ------------------------------------------------------- */

    function selectSystem(id, source) {
      selection = { kind: "system", id: id, source: source };
      drawCanvas();
      drawMarks();
      drawReadout();
      shell.announce(COPY.announce.selectedSystem(SYSTEM[id].name,
        SYSTEM[id].what), { immediate: true });
    }

    function wireById(id) {
      var match = null;
      wires().forEach(function (row) { if (row.id === id) { match = row; } });
      return match;
    }

    function selectWire(id, source) {
      var target = wireById(id);
      if (!target) { return; }
      selection = { kind: "wire", id: id, source: source };
      drawCanvas();
      drawMarks();
      drawReadout();
      if (source === "learner" && target.requirement) { record(target); }
      shell.announce(COPY.announce.selectedWire(SYSTEM[target.from].name,
        SYSTEM[target.to].name, IFACE[target.iface].name), { immediate: true });
      checkTasks();
      drawFound();
    }

    function selectRequirement(id, source) {
      selection = { kind: "requirement", id: id, source: source };
      drawCanvas();
      drawMarks();
      drawReadout();
      var ifaceId = chosen[id];
      shell.announce(COPY.announce.selectedRequirement(REQUIREMENT[id].name,
        ifaceId ? IFACE[ifaceId].name : COPY.board.unwired),
        { immediate: true });
    }

    /* A wire the learner read for themselves. Changing the wire drops the
       record, because they have not read the new one. */
    function record(target) {
      readWires[target.requirement] = COPY.found.line(
        SYSTEM[target.from].name, SYSTEM[target.to].name,
        IFACE[target.iface].name,
        COPY.styles[IFACE[target.iface].style].holds);
    }

    function foundLines() {
      return Object.keys(readWires).map(function (id) { return readWires[id]; });
    }

    function drawFound() {
      var lines = foundLines();
      if (!state().collect || !lines.length) {
        clear(foundList);
        found.hidden = true;
        return;
      }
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

    /* --- the readout ----------------------------------------------------- */

    function reaches(id) {
      return wires().filter(function (row) { return row.from === id; })
        .map(function (row) {
          return SYSTEM[row.to].name + " — " + IFACE[row.iface].name;
        });
    }

    function reachedBy(id) {
      return wires().filter(function (row) { return row.to === id; })
        .map(function (row) {
          return SYSTEM[row.from].name + " — " + IFACE[row.iface].name;
        });
    }

    function drawSystemReadout(system) {
      var p = document.createElement("p");
      p.className = "readout__what";
      p.textContent = system.name;
      readoutBody.appendChild(p);
      fact(readoutBody, COPY.readout.kindLabel, COPY.kindWords[system.kind]);
      fact(readoutBody, COPY.readout.whatLabel, system.what);
      if (system.owner) {
        fact(readoutBody, COPY.readout.ownerLabel, SYSTEM[system.owner].name);
      }
      var published = COPY.estate.interfaces.filter(function (iface) {
        return iface.at === system.id;
      });
      if (published.length) {
        factList(readoutBody, COPY.readout.publishesLabel,
          published.map(function (iface) {
            return iface.name + " — " + COPY.styles[iface.style].name +
              " — " + iface.note;
          }));
      }
      var out = reaches(system.id);
      var into = reachedBy(system.id);
      factList(readoutBody, COPY.readout.reachesLabel,
        out.length ? out : [COPY.readout.nothingReaches]);
      factList(readoutBody, COPY.readout.reachedLabel,
        into.length ? into : [COPY.readout.nothingReached]);
    }

    function drawWireReadout(target) {
      var iface = IFACE[target.iface];
      var style = COPY.styles[iface.style];
      var p = document.createElement("p");
      p.className = "readout__what";
      p.textContent = iface.name;
      readoutBody.appendChild(p);
      if (selection.source === "worked") {
        var s = document.createElement("p");
        s.className = "readout__source";
        s.textContent = COPY.badges.shown;
        readoutBody.appendChild(s);
      }
      fact(readoutBody, COPY.readout.wireFromLabel,
        COPY.readout.directionLine(SYSTEM[target.from].name,
          SYSTEM[target.to].name));
      fact(readoutBody, COPY.readout.wireStyleLabel,
        style.name + " — " + style.note);
      fact(readoutBody, COPY.readout.wireHoldsLabel, style.holds);
      factList(readoutBody, COPY.readout.wireGivesLabel,
        iface.gives.map(function (tag) { return COPY.needWords[tag]; }));
      fact(readoutBody, COPY.readout.wireForLabel, target.requirement
        ? REQUIREMENT[target.requirement].name : COPY.board.standingNote);
      /* NO ANSWER LEAKAGE: nothing about consequences until the run. */
      if (!ran) {
        fact(readoutBody, COPY.readout.wireCostLabel, COPY.readout.unrunLabel);
        return;
      }
      var mine = findings.filter(function (finding) {
        return finding.wires.indexOf(target.id) !== -1;
      });
      if (!mine.length) {
        fact(readoutBody, COPY.readout.wireCostLabel, COPY.board.metWord);
        return;
      }
      factList(readoutBody, COPY.readout.wireCostLabel,
        mine.map(function (finding) { return finding.text; }));
    }

    function drawRequirementReadout(requirement) {
      var p = document.createElement("p");
      p.className = "readout__what";
      p.textContent = requirement.name;
      readoutBody.appendChild(p);
      fact(readoutBody, COPY.readout.reqNeedLabel, requirement.need);
      factList(readoutBody, COPY.readout.reqDemandsLabel,
        requirement.demands.map(function (demand) {
          return COPY.needWords[demand.tag] + " — " + demand.why;
        }));
      var ifaceId = chosen[requirement.id];
      if (!ifaceId) {
        fact(readoutBody, COPY.readout.reqWiredLabel, COPY.board.unwired);
        return;
      }
      var option = viaFor(requirement, ifaceId);
      fact(readoutBody, COPY.readout.reqWiredLabel,
        COPY.board.wiredAs(SYSTEM[option.from].name, SYSTEM[option.to].name,
          IFACE[ifaceId].name));
    }

    function drawReadout() {
      readoutTitle.textContent = COPY.readout.title;
      readoutEmpty.textContent = COPY.readout.empty;
      clear(readoutBody);
      if (selection && selection.kind === "wire" && !wireById(selection.id)) {
        selection = null;
      }
      if (!selection) {
        readoutEmpty.hidden = false;
        readoutBody.hidden = true;
        return;
      }
      readoutEmpty.hidden = true;
      readoutBody.hidden = false;
      if (selection.kind === "system") {
        drawSystemReadout(SYSTEM[selection.id]);
      } else if (selection.kind === "wire") {
        drawWireReadout(wireById(selection.id));
      } else {
        drawRequirementReadout(REQUIREMENT[selection.id]);
      }
    }

    /* --- the tasks -------------------------------------------------------- */

    function taskList() { return state().tasks || []; }
    function tasksReady() { return !state().worked || shown; }

    function taskSatisfied(task) {
      if (task.kind === "wiredVia") {
        var ok = chosen[task.requirement] === task.iface;
        if (ok && task.also) {
          ok = chosen[task.also.requirement] === task.also.iface;
        }
        return ok && (!task.needsRun || ran);
      }
      if (task.kind === "wiredAll") {
        return openRequirements().every(function (r) { return chosen[r.id]; });
      }
      if (task.kind === "ranClean") {
        return ran && findings.length === 0 &&
          liveRequirements().every(function (r) { return chosen[r.id]; });
      }
      if (task.kind === "readAll") {
        return openRequirements().every(function (r) { return readWires[r.id]; });
      }
      return false;
    }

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
        var word = span(item, "task__state",
          done[task.id] ? COPY.tasks.done : COPY.tasks.todo);
        if (!done[task.id] && task.kind === "wiredAll") {
          var total = openRequirements().length;
          var count = openRequirements().filter(function (r) {
            return chosen[r.id];
          }).length;
          if (count) { word.textContent = COPY.tasks.wiredOf(count, total); }
        }
        if (!done[task.id] && task.kind === "readAll") {
          var all = openRequirements().length;
          var seen = openRequirements().filter(function (r) {
            return readWires[r.id];
          }).length;
          if (seen) { word.textContent = COPY.tasks.readOf(seen, all); }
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
          block(feedback, task.done, "good");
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

    /* --- the retrieval check ---------------------------------------------- */

    function drawRetrieval() {
      if (!state().retrieval) {
        retrieval.hidden = true;
        clear(retrievalList);
        return;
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

    /* --- the learner's own wire --------------------------------------------- */

    function ownLines() {
      var lines = [];
      COPY.ownWork.fields.forEach(function (field2) {
        var value = (written[field2.id] || "").replace(/\s+/g, " ").trim();
        if (!value) { return; }
        lines.push({ label: field2.label, value: value });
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
      COPY.ownWork.fields.forEach(function (field2) {
        var wrapper = document.createElement("div");
        wrapper.className = "control";
        var label = document.createElement("label");
        label.className = "control__label";
        label.textContent = field2.label;
        var input = document.createElement("input");
        input.type = "text";
        input.className = "control__text";
        input.setAttribute("data-own", field2.id);
        input.id = shell.namespace + "-own-" + field2.id;
        label.setAttribute("for", input.id);
        input.addEventListener("input", function () {
          written[field2.id] = input.value;
          drawOwnWork();
        });
        var mark = document.createElement("span");
        mark.className = "control__state";
        mark.setAttribute("data-own-state", field2.id);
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

    ownGo.addEventListener("click", function () {
      var said = COPY.ownWork.confirmed(ownLines().length);
      ownConfirm.textContent = said;
      ownConfirm.hidden = false;
      shell.announce(said, { immediate: true });
      var copyButton = shell.$("[data-artefact-copy]");
      if (copyButton) { copyButton.focus(); }
    });

    /* --- rendering one state ------------------------------------------------ */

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

      var hasBoard = !current.recap;
      board.hidden = !hasBoard;
      readout.hidden = !hasBoard;

      chosen = {};
      Object.keys(current.fixed || {}).forEach(function (id) {
        chosen[id] = current.fixed[id];
      });
      ran = false;
      findings = [];

      if (hasBoard) {
        boardTitle.textContent = COPY.board.title;
        boardNote.textContent = COPY.board.note;
        redrawEstate();
      } else {
        clear(canvasSvg); clear(nodesList); clear(wiresList);
        clear(findingsList); clear(benchList);
        boardTitle.textContent = ""; boardNote.textContent = "";
        nodesTitle.textContent = ""; wiresTitle.textContent = "";
        runNote.textContent = ""; wiresEmpty.hidden = true;
        bench.hidden = true; runBlock.hidden = true;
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

    /* --- advancing ---------------------------------------------------------- */

    function runWorked() {
      var current = state();
      shown = true;
      chosen[current.worked.wire.requirement] = current.worked.wire.iface;
      ran = false;
      findings = [];
      if (current.worked.run) {
        ran = true;
        findings = runFindings();
      }
      selection = { kind: "wire",
        id: "wire-" + current.worked.wire.requirement, source: "worked" };
      redrawEstate();
      drawReadout();
      block(feedback, current.worked, null);
      drawTasks();
      if (!taskList().length) {
        if (current.principle) { block(principle, current.principle, null); }
        complete = true;
        offerNext();
      } else {
        advance.hidden = true;
        checkTasks();
        if (!complete) { tasksTitle.focus(); }
      }
    }

    advance.addEventListener("click", function () {
      var current = state();
      if (current.worked && !shown) { runWorked(); return; }
      if (finished()) { return; }
      index += 1;
      shown = false;
      done = {};
      complete = false;
      selection = null;
      render();
      if (finished()) {
        shell.announce(COPY.announce.finished, { immediate: true });
      }
    });

    /* --- the artefact -------------------------------------------------------- */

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
      if (!lines.length) { parts.push(COPY.artefactNothingRead); }
      push(COPY.artefactWiresHeading, lines);
      push(COPY.artefactAskHeading,
        COPY.recap.askLines.map(function (l) { return "- " + l; }));
      push(COPY.artefactLimitsHeading,
        COPY.recap.limitLines.map(function (l) { return "- " + l; }));
      push(COPY.artefactOwnHeading, ownSection());
      parts.push("---", COPY.artefactNote);
      return {
        ready: true,
        filename: "wire-them-up",
        markdown: parts.join("\n\n") + "\n"
      };
    });

    /* --- reset ---------------------------------------------------------------- */

    shell.onReset(function () {
      index = 0;
      selection = null;
      readWires = {};
      shown = false;
      done = {};
      answered = {};
      written = {};
      counted = 0;
      complete = false;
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
  });
})();
