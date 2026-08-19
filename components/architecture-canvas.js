/* =========================================================================
   Architecture Practice Lab — architecture canvas
   -------------------------------------------------------------------------
   One architecture, seven views of it. The learner's cumulative project is
   drawn as a diagram and, in the same breath, written out as text that says
   everything the diagram says.

   ONE ARCHITECTURE, NOT SEVEN DIAGRAMS
     Every system keeps the SAME cell in the grid whatever the lens, because
     that is what makes the picture recognisable as the same estate when the
     lens changes. Switching lens changes what is emphasised, what is written
     on each system, and which connections are drawn — never where anything
     is. The cells come from data/projects/<id>.json, so the layout is
     canonical data rather than a decision buried in this file.

   THE TEXT IS NOT A FALLBACK
     The readout below the diagram is a representation in its own right and is
     never hidden, at any width. The SVG is aria-hidden because it is a second
     view of the same facts rather than the source of any: a screen-reader
     user gets the readout, which names every system, every badge and every
     connection, in the same words.

     Same rule as components/estate-diagram.js, and the same reason.

   NOTHING IS OPERATED BY DRAGGING
     There is no drag, no drop and no free-form modelling. The learner is
     working inside one constrained scenario, and every change to the
     architecture is made through a labelled control in the stage beside the
     canvas. Selecting a system for inspection is a button in the readout, so
     it is keyboard operable by construction rather than by extra handling.

   GEOMETRY, DELIBERATELY DULL
     Nodes sit on a grid. Connections are routed orthogonally through bands
     that provably contain no node:

       * the gutter between two rows, clear across the full width;
       * the corridors between columns and down each side, clear down the
         full height.

     So a connection is some of: leave through the perimeter, run along a row
     gutter, travel a corridor, run along another row gutter, arrive through
     the perimeter. The one shortcut is two systems side by side in the same
     row, which is a single straight segment through the gap between them.

     scripts/test-pathway-run.js routes every connection of every lens at both
     column counts and asserts that no segment enters any node's box. The
     geometry is checked rather than assumed, because a line through a label
     is a defect and not a spacing preference.

   ES5 and a global: the pathway page has to work opened from disk.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;
  var SVG_NS = "http://www.w3.org/2000/svg";

  var NODE_W = 150;
  var NODE_H = 58;
  var GAP_X = 44;
  var GAP_Y = 44;
  var PAD = 8;
  /** Reserved down each side, so a connection that has to pass a row it does
      not stop at always has a vertical corridor available. */
  var CHANNEL = 22;
  var ARROW = 8;

  /** Below this many pixels the grid is folded to two columns. */
  var NARROW_PX = 700;

  /* -----------------------------------------------------------------------
     Pure geometry
     -----------------------------------------------------------------------
     Numbers only: no DOM, no closure over an instance. Exposed on
     ArchitectureCanvas.geometry so the tests check this code rather than a
     copy of it.
     --------------------------------------------------------------------- */

  function metrics(columns, rows) {
    return {
      columns: columns,
      rows: rows,
      width: PAD * 2 + CHANNEL * 2 + columns * NODE_W + (columns - 1) * GAP_X,
      height: PAD * 2 + rows * NODE_H + rows * GAP_Y
    };
  }

  /** Left edge of a column. */
  function nodeX(column) {
    return PAD + CHANNEL + column * (NODE_W + GAP_X);
  }

  /** Top edge of a row. */
  function nodeY(row) {
    return PAD + row * (NODE_H + GAP_Y);
  }

  function box(cell) {
    return {
      x: nodeX(cell[0]), y: nodeY(cell[1]),
      w: NODE_W, h: NODE_H,
      cx: nodeX(cell[0]) + NODE_W / 2,
      cy: nodeY(cell[1]) + NODE_H / 2
    };
  }

  /** The clear horizontal band below a row. */
  function rowGutter(row) {
    return nodeY(row) + NODE_H + GAP_Y / 2;
  }

  /**
   * The clear vertical corridor nearest the two columns given.
   * -1 is the left channel; `columns - 1` is the right channel; anything
   * between is the gap between that column and the next.
   */
  function corridorX(slot, columns) {
    if (slot < 0) { return PAD + CHANNEL / 2; }
    if (slot >= columns - 1) {
      return nodeX(columns - 1) + NODE_W + CHANNEL / 2;
    }
    return nodeX(slot) + NODE_W + GAP_X / 2;
  }

  function corridorFor(fromColumn, toColumn, columns) {
    /* The corridor between the two columns if there is one, otherwise the
       nearer side channel. Deterministic, so a redraw is identical. */
    var low = Math.min(fromColumn, toColumn);
    var high = Math.max(fromColumn, toColumn);
    if (high - low >= 1) { return corridorX(low, columns); }
    if (low === 0) { return corridorX(-1, columns); }
    return corridorX(low, columns);
  }

  /**
   * Route one connection as a list of points.
   *
   * @param {number[]} from  [column, row]
   * @param {number[]} to    [column, row]
   * @param {number} columns
   * @returns {Array<{x: number, y: number}>}
   */
  function route(from, to, columns) {
    var a = box(from);
    var b = box(to);

    /* Side by side in the same row: one straight segment through the gap. */
    if (from[1] === to[1] && Math.abs(from[0] - to[0]) === 1) {
      var goingRight = to[0] > from[0];
      return [
        { x: goingRight ? a.x + a.w : a.x, y: a.cy },
        { x: goingRight ? b.x : b.x + b.w, y: b.cy }
      ];
    }

    /* Directly above or below, one row apart: straight down or up. */
    if (from[0] === to[0] && Math.abs(from[1] - to[1]) === 1) {
      var goingDown = to[1] > from[1];
      return [
        { x: a.cx, y: goingDown ? a.y + a.h : a.y },
        { x: b.cx, y: goingDown ? b.y : b.y + b.h }
      ];
    }

    /* Everything else: down into a row gutter, along it to a corridor, down
       or up the corridor to the target's gutter, along that, and in. */
    var startY = rowGutter(from[1]);
    var endY = to[1] > from[1] ? rowGutter(to[1] - 1) : rowGutter(to[1]);
    var corridor = corridorFor(from[0], to[0], columns);

    var exitY = a.y + a.h;                       /* leave through the bottom */
    var entryFromBelow = endY > b.y;             /* arrive at top or bottom  */
    var entryY = entryFromBelow ? b.y + b.h : b.y;

    var points = [{ x: a.cx, y: exitY }, { x: a.cx, y: startY }];
    if (endY === startY) {
      /* One clear gutter serves both ends: along it and straight back in.
         Detouring to a corridor here would add a kink and nothing else. */
      points.push({ x: b.cx, y: startY });
    } else {
      if (corridor !== a.cx) { points.push({ x: corridor, y: startY }); }
      points.push({ x: corridor, y: endY });
      if (corridor !== b.cx) { points.push({ x: b.cx, y: endY }); }
    }
    points.push({ x: b.cx, y: entryY });
    return points;
  }

  /** Does a segment pass through a node's box? Used by the tests. */
  function segmentHitsBox(p, q, rect) {
    var minX = Math.min(p.x, q.x);
    var maxX = Math.max(p.x, q.x);
    var minY = Math.min(p.y, q.y);
    var maxY = Math.max(p.y, q.y);
    /* Touching an edge is how a connection leaves and arrives, so the test is
       strict overlap of the interiors. */
    return maxX > rect.x && minX < rect.x + rect.w &&
      maxY > rect.y && minY < rect.y + rect.h;
  }

  /** Arrowhead points, derived from the final segment. */
  function arrowPoints(points) {
    var end = points[points.length - 1];
    var before = points[points.length - 2] || end;
    var dx = end.x - before.x;
    var dy = end.y - before.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      var right = dx > 0 ? 1 : -1;
      return [
        [end.x, end.y],
        [end.x - right * ARROW, end.y - ARROW * 0.6],
        [end.x - right * ARROW, end.y + ARROW * 0.6]
      ];
    }
    var down = dy > 0 ? 1 : -1;
    return [
      [end.x, end.y],
      [end.x - ARROW * 0.6, end.y - down * ARROW],
      [end.x + ARROW * 0.6, end.y - down * ARROW]
    ];
  }

  /**
   * Fold a canonical layout into `columns` columns, keeping the declared
   * reading order. Used to make the same architecture legible at 320px
   * without moving anything relative to anything else.
   */
  function fold(order, cells, columns, declared) {
    var folded = {};
    var i;
    if (!columns || columns >= declared) {
      for (i = 0; i < order.length; i += 1) {
        folded[order[i]] = cells[order[i]];
      }
      return folded;
    }
    for (i = 0; i < order.length; i += 1) {
      folded[order[i]] = [i % columns, Math.floor(i / columns)];
    }
    return folded;
  }

  /* -----------------------------------------------------------------------
     The view model
     -----------------------------------------------------------------------
     One function per lens, each turning the project state into nodes, edges
     and a sentence. Nothing here touches the DOM, so the whole model — and
     therefore the readout — is testable.
     --------------------------------------------------------------------- */

  var LENS_COPY = {
    context: {
      empty: "Nothing recorded yet. The Discovery stage is where this starts.",
      legend: ["Every system in the estate, grouped by who runs it."]
    },
    systems: {
      empty: "No responsibilities assigned yet.",
      legend: ["A system with a responsibility on it is answerable for that " +
        "work."]
    },
    integration: {
      empty: "No connections drawn yet.",
      legend: ["waits — the caller cannot finish until the other end answers.",
        "does not wait — the caller hands the work over and continues.",
        "by file — an exchange rather than a call."]
    },
    identity: {
      empty: "No trust zones or crossings recorded yet.",
      legend: ["A connection between two zones is a crossing, and needs " +
        "something that proves who is calling."]
    },
    data: {
      empty: "No authority recorded for any value yet.",
      legend: ["authoritative — this system decides the value.",
        "copy — this system holds one, as old as its last refresh."]
    },
    runtime: {
      empty: "Nothing placed yet.",
      legend: ["Each component says where it runs and what can reach it."]
    },
    reliability: {
      empty: "No failure behaviour recorded yet.",
      legend: ["The behaviour written on a system is what was decided for " +
        "the failure being examined."]
    }
  };

  function index(collection, key) {
    var out = {};
    var items = collection || [];
    for (var i = 0; i < items.length; i += 1) {
      out[items[i][key || "id"]] = items[i];
    }
    return out;
  }

  function has(items, wanted) {
    var list = items || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i] === wanted) { return true; }
    }
    return false;
  }

  function styleWord(style) {
    if (style === "async") { return "does not wait"; }
    if (style === "batch") { return "by file"; }
    return "waits";
  }

  /**
   * @param {string} lens
   * @param {object} state    the learner's project
   * @param {object} pathway  APL_PATHWAY
   * @param {object} [options] {failure: <failure scenario id>}
   * @returns {object} view model
   */
  function model(lens, state, pathway, options) {
    var scenario = pathway.scenario;
    var estate = pathway.estate;
    var settings = options || {};
    var cells = scenario.layout.cells;
    var order = Object.keys(cells);
    var systems = index(estate.systems);
    var zones = index(scenario.zones);

    function zoneOf(identifier) {
      return (state.identity.zones || {})[identifier] ||
        (scenario.estateZones || {})[identifier] || null;
    }

    var nodes = [];
    for (var i = 0; i < order.length; i += 1) {
      var identifier = order[i];
      var system = systems[identifier];
      if (!system) { continue; }
      nodes.push({
        id: identifier,
        name: system.name,
        category: system.category,
        cell: cells[identifier],
        zone: zoneOf(identifier),
        zoneName: zones[zoneOf(identifier)]
          ? zones[zoneOf(identifier)].name : "",
        badges: [],
        emphasis: "muted"
      });
    }
    var byId = index(nodes);

    function mark(identifier, badge, emphasis) {
      var node = byId[identifier];
      if (!node) { return; }
      if (badge) { node.badges.push(badge); }
      if (emphasis === "primary" || node.emphasis === "muted") {
        node.emphasis = emphasis || "secondary";
      }
    }

    var edges = [];
    function connect(from, to, label, kind) {
      if (!byId[from] || !byId[to]) { return; }
      edges.push({
        from: from, to: to, label: label || "", kind: kind || "plain",
        fromName: byId[from].name, toName: byId[to].name
      });
    }

    var summary = "";
    var wires = state.integration.interfaces || [];

    if (lens === "context") {
      summary = state.discovery.problemStatement ||
        LENS_COPY.context.empty;
      for (var c = 0; c < nodes.length; c += 1) {
        var declared = zones[nodes[c].zone];
        nodes[c].badges.push(declared ? declared.name : "zone not recorded");
        nodes[c].emphasis = declared && declared.kind === "external"
          ? "secondary" : "muted";
      }
      var dependencies = scenario.dependencies || [];
      for (var d = 0; d < dependencies.length; d += 1) {
        connect(dependencies[d].from, dependencies[d].to, "", "plain");
      }
      mark("sys-orders", null, "primary");
      mark("sys-web", null, "primary");

    } else if (lens === "systems") {
      var responsibilities = state.systems.responsibilities || {};
      var capabilities = index(scenario.capabilities);
      var assignedCount = 0;
      var capabilityIds = Object.keys(responsibilities);
      for (var r = 0; r < capabilityIds.length; r += 1) {
        var capability = capabilities[capabilityIds[r]];
        if (!capability) { continue; }
        assignedCount += 1;
        mark(responsibilities[capabilityIds[r]], capability.name, "primary");
      }
      var confirmed = state.systems.confirmedDependencies || [];
      var all = scenario.dependencies || [];
      for (var e = 0; e < all.length; e += 1) {
        if (confirmed.length && !has(confirmed, all[e].id)) { continue; }
        connect(all[e].from, all[e].to, "", "plain");
      }
      summary = assignedCount
        ? assignedCount + " of " + (scenario.capabilities || []).length +
          " responsibilities have an owner."
        : LENS_COPY.systems.empty;

    } else if (lens === "integration") {
      for (var w = 0; w < wires.length; w += 1) {
        var wire = wires[w];
        connect(wire.from, wire.to, styleWord(wire.style),
          wire.style === "sync" ? "waits" : "loose");
        mark(wire.from, null, "primary");
        mark(wire.to, null, "secondary");
      }
      var waiting = wires.filter(function (item) {
        return item.style === "sync";
      }).length;
      summary = wires.length
        ? wires.length + " connection" + (wires.length === 1 ? "" : "s") +
          " drawn; " + waiting + (waiting === 1 ? " makes" : " make") +
          " the caller wait."
        : LENS_COPY.integration.empty;

    } else if (lens === "identity") {
      var controls = index(scenario.controls);
      var crossings = state.identity.crossings || {};
      var crossingCount = 0;
      for (var x = 0; x < nodes.length; x += 1) {
        var zone = zones[nodes[x].zone];
        nodes[x].badges.push(zone ? zone.name : "zone not recorded");
      }
      for (var y = 0; y < wires.length; y += 1) {
        var flow = wires[y];
        var fromZone = zoneOf(flow.from);
        var toZone = zoneOf(flow.to);
        var crossesZones = fromZone && toZone && fromZone !== toZone;
        var control = controls[crossings[flow.id]];
        var label = crossesZones
          ? (control ? control.label : "nothing recorded") : "same zone";
        connect(flow.from, flow.to, label,
          crossesZones ? (control && control.protects ? "protected"
            : "unprotected") : "plain");
        if (crossesZones) {
          crossingCount += 1;
          mark(flow.from, null, "primary");
          mark(flow.to, null, "primary");
        }
      }
      summary = wires.length
        ? crossingCount + " of " + wires.length + " connection" +
          (wires.length === 1 ? "" : "s") + " leave one trust zone for another."
        : LENS_COPY.identity.empty;

    } else if (lens === "data") {
      var values = index(scenario.values);
      var authorities = state.data.authorities || [];
      for (var a = 0; a < authorities.length; a += 1) {
        var record = authorities[a];
        var value = values[record.valueId];
        if (!value) { continue; }
        if (record.authority) {
          mark(record.authority, "authoritative for " +
            value.name.toLowerCase(), "primary");
        }
        var writers = record.writers || [];
        for (var wr = 0; wr < writers.length; wr += 1) {
          if (writers[wr] === record.authority) { continue; }
          mark(writers[wr], "writes " + value.name.toLowerCase(), "primary");
        }
        var readers = record.readers || [];
        for (var rd = 0; rd < readers.length; rd += 1) {
          mark(readers[rd], "copy of " + value.name.toLowerCase(),
            "secondary");
          if (record.authority) {
            connect(record.authority, readers[rd],
              record.freshness ? freshnessWord(scenario, record.freshness)
                : "freshness not stated", "flow");
          }
        }
      }
      summary = authorities.length
        ? authorities.length + " value" + (authorities.length === 1 ? "" : "s") +
          " have an authority recorded."
        : LENS_COPY.data.empty;

    } else if (lens === "runtime") {
      var runtimes = index(scenario.runtimes);
      var components = index(scenario.components);
      var placements = state.runtime.placements || {};
      var reachability = state.runtime.reachability || {};
      var placedIds = Object.keys(placements);
      for (var p = 0; p < placedIds.length; p += 1) {
        var component = components[placedIds[p]];
        var runtime = runtimes[placements[placedIds[p]]];
        if (!component || !runtime) { continue; }
        mark(component.system, component.name + " on " + runtime.name,
          "primary");
        var reachZone = reachability[component.id];
        if (reachZone && zones[reachZone]) {
          mark(component.system,
            "reached from " + zones[reachZone].name, "primary");
        }
      }
      var dependenciesR = scenario.dependencies || [];
      for (var q = 0; q < dependenciesR.length; q += 1) {
        connect(dependenciesR[q].from, dependenciesR[q].to, "", "plain");
      }
      summary = placedIds.length
        ? placedIds.length + " of " + (scenario.components || []).length +
          " components placed."
        : LENS_COPY.runtime.empty;

    } else if (lens === "reliability") {
      var failures = index(scenario.failureScenarios);
      var responses = index(state.reliability.responses || [], "scenarioId");
      var responseLabels = index(scenario.responseOptions);
      var chosen = settings.failure && failures[settings.failure]
        ? failures[settings.failure] : null;
      var reported = 0;

      var failureIds = chosen ? [chosen.id] : Object.keys(responses);
      for (var f = 0; f < failureIds.length; f += 1) {
        var failure = failures[failureIds[f]];
        var response = responses[failureIds[f]];
        if (!failure) { continue; }
        var effect = response && responseLabels[response.effect]
          ? responseLabels[response.effect].label : "nobody has said";
        reported += 1;
        var touched = failure.touches || [];
        for (var t = 0; t < touched.length; t += 1) {
          mark(touched[t], "unavailable in this scenario", "primary");
        }
        mark("sys-orders", failure.name + ": " + effect.toLowerCase(),
          "primary");
        mark("sys-web", failure.name + ": " + effect.toLowerCase(),
          "secondary");
      }
      for (var s = 0; s < wires.length; s += 1) {
        connect(wires[s].from, wires[s].to, styleWord(wires[s].style),
          wires[s].style === "sync" ? "waits" : "loose");
      }
      summary = reported
        ? reported + " failure scenario" + (reported === 1 ? "" : "s") +
          " have a recorded behaviour."
        : LENS_COPY.reliability.empty;
    }

    /* Only systems this lens has something to say about are drawn, so the
       picture does not fill with thirteen boxes carrying nothing. Their CELLS
       are unchanged, which is what keeps the architecture recognisable. */
    var drawn = nodes.filter(function (node) {
      return node.badges.length || node.emphasis !== "muted" ||
        edges.some(function (edge) {
          return edge.from === node.id || edge.to === node.id;
        });
    });

    return {
      lens: lens,
      nodes: drawn,
      allNodes: nodes,
      edges: edges,
      summary: summary,
      legend: (LENS_COPY[lens] || {}).legend || [],
      zones: scenario.zones || [],
      cells: cells,
      columns: scenario.layout.columns
    };
  }

  function freshnessWord(scenario, identifier) {
    var levels = index(scenario.freshnessLevels);
    return levels[identifier] ? levels[identifier].label.toLowerCase()
      : identifier;
  }

  /**
   * The whole view model as text, in the same words the diagram uses.
   * @returns {{summary: string, rows: Array, connections: Array}}
   */
  function describe(view) {
    var rows = [];
    for (var i = 0; i < view.nodes.length; i += 1) {
      var node = view.nodes[i];
      rows.push({
        id: node.id,
        name: node.name,
        detail: node.badges.length ? node.badges.join("; ") : node.category
      });
    }
    var connections = [];
    for (var j = 0; j < view.edges.length; j += 1) {
      var edge = view.edges[j];
      connections.push(edge.fromName + " to " + edge.toName +
        (edge.label ? " — " + edge.label : ""));
    }
    return { summary: view.summary, rows: rows, connections: connections };
  }

  /* -----------------------------------------------------------------------
     Drawing
     --------------------------------------------------------------------- */

  function svgNode(name, attributes) {
    var node = doc.createElementNS(SVG_NS, name);
    var names = Object.keys(attributes || {});
    for (var i = 0; i < names.length; i += 1) {
      node.setAttribute(names[i], attributes[names[i]]);
    }
    return node;
  }

  function clear(node) {
    while (node.firstChild) { node.removeChild(node.firstChild); }
  }

  function columnsFor(width, declared) {
    if (!width || width >= NARROW_PX) { return declared; }
    return width >= NARROW_PX / 2 ? 2 : 1;
  }

  /**
   * Attach the canvas behaviour to one root element.
   *
   * Markup contract:
   *
   *   <div class="arch-canvas" data-arch-canvas>
   *     <svg data-arch-svg aria-hidden="true" focusable="false"></svg>
   *     <p data-arch-summary></p>
   *     <ul data-arch-legend></ul>
   *     <dl data-arch-readout></dl>
   *   </div>
   */
  function control(root, options) {
    if (!root) { return null; }
    var settings = options || {};
    var canvas = root.querySelector("[data-arch-svg]");
    var summaryNode = root.querySelector("[data-arch-summary]");
    var legendNode = root.querySelector("[data-arch-legend]");
    var readoutNode = root.querySelector("[data-arch-readout]");
    var view = null;

    function draw() {
      if (!canvas || !view) { return; }
      var declared = view.columns || 4;
      var columns = columnsFor(root.clientWidth || settings.width, declared);
      var order = view.nodes.map(function (node) { return node.id; });
      var cells = fold(order, view.cells, columns, declared);

      var rows = 1;
      for (var k = 0; k < order.length; k += 1) {
        rows = Math.max(rows, cells[order[k]][1] + 1);
      }
      var size = metrics(columns, rows);
      clear(canvas);
      canvas.setAttribute("viewBox", "0 0 " + size.width + " " + size.height);
      canvas.setAttribute("width", "100%");

      /* Connections first, so a node's box is painted over the line that
         arrives at it rather than under it. */
      for (var e = 0; e < view.edges.length; e += 1) {
        var edge = view.edges[e];
        if (!cells[edge.from] || !cells[edge.to]) { continue; }
        var points = route(cells[edge.from], cells[edge.to], columns);
        canvas.appendChild(svgNode("polyline", {
          points: points.map(function (point) {
            return point.x + "," + point.y;
          }).join(" "),
          class: "arch-edge arch-edge--" + edge.kind
        }));
        canvas.appendChild(svgNode("polygon", {
          points: arrowPoints(points).map(function (pair) {
            return pair[0] + "," + pair[1];
          }).join(" "),
          class: "arch-arrow arch-arrow--" + edge.kind
        }));
      }

      for (var n = 0; n < view.nodes.length; n += 1) {
        var node = view.nodes[n];
        var rect = box(cells[node.id]);
        var group = svgNode("g", {
          class: "arch-node arch-node--" + node.emphasis
        });
        group.appendChild(svgNode("rect", {
          x: rect.x, y: rect.y, width: rect.w, height: rect.h,
          rx: 3, class: "arch-node__box"
        }));
        var label = svgNode("text", {
          x: rect.x + rect.w / 2, y: rect.y + 22,
          class: "arch-node__name", "text-anchor": "middle"
        });
        label.appendChild(doc.createTextNode(node.name));
        group.appendChild(label);
        if (node.badges.length) {
          var badge = svgNode("text", {
            x: rect.x + rect.w / 2, y: rect.y + 40,
            class: "arch-node__badge", "text-anchor": "middle"
          });
          badge.appendChild(doc.createTextNode(
            node.badges.length === 1 ? node.badges[0]
              : node.badges.length + " notes"));
          group.appendChild(badge);
        }
        canvas.appendChild(group);
      }
    }

    function writeReadout() {
      var described = describe(view);
      if (summaryNode) { summaryNode.textContent = described.summary; }

      if (legendNode) {
        clear(legendNode);
        for (var i = 0; i < view.legend.length; i += 1) {
          var item = doc.createElement("li");
          item.textContent = view.legend[i];
          legendNode.appendChild(item);
        }
        legendNode.hidden = view.legend.length === 0;
      }

      if (!readoutNode) { return; }
      clear(readoutNode);
      for (var j = 0; j < described.rows.length; j += 1) {
        var term = doc.createElement("dt");
        term.textContent = described.rows[j].name;
        var definition = doc.createElement("dd");
        definition.textContent = described.rows[j].detail;
        readoutNode.appendChild(term);
        readoutNode.appendChild(definition);
      }
      if (described.connections.length) {
        var connectionsTerm = doc.createElement("dt");
        connectionsTerm.textContent = "Connections";
        readoutNode.appendChild(connectionsTerm);
        for (var k = 0; k < described.connections.length; k += 1) {
          var line = doc.createElement("dd");
          line.textContent = described.connections[k];
          readoutNode.appendChild(line);
        }
      }
    }

    function render(lens, state, pathway, viewOptions) {
      view = model(lens, state, pathway, viewOptions);
      root.setAttribute("data-arch-lens", lens);
      writeReadout();
      draw();
      return view;
    }

    if (global.addEventListener) {
      global.addEventListener("resize", function () { draw(); });
    }

    return { render: render, redraw: draw, view: function () { return view; } };
  }

  global.ArchitectureCanvas = {
    control: control,
    model: model,
    describe: describe,
    LENS_COPY: LENS_COPY,
    geometry: {
      NODE_W: NODE_W, NODE_H: NODE_H, GAP_X: GAP_X, GAP_Y: GAP_Y,
      PAD: PAD, CHANNEL: CHANNEL,
      metrics: metrics, box: box, route: route, fold: fold,
      arrowPoints: arrowPoints, segmentHitsBox: segmentHitsBox,
      rowGutter: rowGutter, corridorX: corridorX, nodeX: nodeX, nodeY: nodeY
    }
  };
})(typeof window !== "undefined" ? window : this);
