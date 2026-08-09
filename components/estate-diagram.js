/* =========================================================================
   Architecture Practice Lab — progressive estate diagram
   -------------------------------------------------------------------------
   A diagram the learner builds one system at a time while an activity teaches
   them what each addition means. Every call that changes the picture changes
   the visible trace list in the same breath, so the two cannot disagree.

   WHY THE TABLE IS NOT A FALLBACK
     The trace list is a representation in its own right and is never hidden.
     The SVG is aria-hidden because it is a second view of the same facts, not
     a source of any: a screen-reader user gets the list, which says everything
     the picture says, rather than a pile of unlabelled shapes.

   GEOMETRY, DELIBERATELY DULL
     Nodes are laid out in a serpentine: left to right along a row, then down
     and back along the next.

     An earlier version drew each connector between two node CENTRES. A line
     between two rectangle centres passes through both rectangles and through
     both labels. That was a geometry error, not a spacing preference, which
     is why connectors now run perimeter to perimeter through empty bands.

     The version after that assumed the serpentine made every connector a
     single straight line, on the grounds that consecutive nodes are always
     adjacent. Consecutive nodes are — but a trace is a TREE, not a path, and
     an edge does not have to join consecutive nodes. A system that hands work
     to two others has a second edge that skips a cell, and the assumption
     fails in two ways at once: the line comes out diagonal, and where the two
     nodes share a column it passes straight through whatever sits between
     them. Neither is a rare case. Follow one order hits both, because the
     order service reaches the payment provider AND the warehouse.

     So connectors are ROUTED, orthogonally, through bands that provably hold
     no node:

       * the gutter between two rows, clear across the full width;
       * the channels down each side of the grid, and the gutters between
         columns, clear down the full height.

     A path is therefore some of: leave through the perimeter, run along a row
     gutter, drop down a channel, run along another row gutter, arrive through
     the perimeter. Every segment is axis-aligned and every one lies in an
     empty band, so no connector can cross a node or its label at any column
     count. There is still no physics and no dragging.

     The arrowhead is derived from the FINAL segment of the path — see
     arrowPoints(). Deciding its direction from anything else is what made it
     look detached from the line it belongs to.

   COLUMN COUNT is chosen from the available width — two on a wide screen, one
   below the breakpoint, so a narrow viewport gets a readable vertical trace
   instead of a shrunken estate diagram. The order of nodes is fixed by the
   learner's path; only the geometry adapts, so a reset is still provable.

   Markup contract:

       <div class="estate-diagram" data-estate-diagram>
         <svg data-estate-canvas aria-hidden="true" focusable="false"></svg>
         <p data-estate-empty>…</p>
         <div class="estate-trace">
           <h3>Current trace</h3>
           <ol data-estate-trace></ol>
           <p data-estate-trace-empty>…</p>
         </div>
       </div>

   The activity drives it:

       var diagram = EstateDiagram.control(shell.$('[data-estate-diagram]'));
       diagram.add('sys-web');                    // first system, no interface
       diagram.add('sys-orders', 'sys-web');      // node, connector, trace row
       diagram.active('sys-orders');              // signals the current system
       diagram.trace();                           // [{from: …, to: …}]
       diagram.reset();

   System names and categories come from APL_ESTATE, embedded per activity by
   scripts/build-estates.py. Labels are never truncated: an activity picks
   systems whose names fit, and scripts/test-follow-one-order.py enforces that
   for the one activity that relies on it.

   Nothing is looked up by id — components/activity-shell.js renames every id
   at attach time so an activity can appear twice on one page, and every query
   below is scoped to the root element it was given.

   Exposed as a global rather than an ES module, because an activity folder
   opened over file:// cannot load modules.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;
  var SVG_NS = "http://www.w3.org/2000/svg";

  var NODE_W = 184;
  var NODE_H = 60;
  var GUTTER_X = 56;
  var GUTTER_Y = 46;
  var PAD = 10;
  /* Reserved down each side of the grid. A connector that has to pass a row it
     does not stop at travels one of these, because at one column they are the
     only vertical corridors guaranteed clear of nodes at every row. */
  var CHANNEL = 26;
  var ARROW = 9;

  /** Below this, one column: a vertical trace reads better than a miniature. */
  var TWO_COLUMN_MIN_PX = 620;

  /* -----------------------------------------------------------------------
     Pure geometry
     -----------------------------------------------------------------------
     Everything below this comment is a function of numbers only — no DOM, no
     closure over an instance — so scripts/test-estate-geometry.js can load
     this file and check the real routing rather than a copy of it. It is
     exposed on EstateDiagram.geometry for that purpose.
     -------------------------------------------------------------------- */

  function metrics(cols, count) {
    var rows = Math.max(1, Math.ceil(count / cols));
    return {
      rows: rows,
      width: CHANNEL * 2 + cols * NODE_W + (cols - 1) * GUTTER_X,
      height: PAD * 2 + rows * NODE_H + (rows - 1) * GUTTER_Y
    };
  }

  function position(index, cols) {
    var row = Math.floor(index / cols);
    var column = index % cols;
    if (row % 2 === 1) { column = cols - 1 - column; }   // serpentine
    var x = CHANNEL + column * (NODE_W + GUTTER_X);
    var y = PAD + row * (NODE_H + GUTTER_Y);
    return {
      x: x, y: y, row: row, column: column,
      cx: x + NODE_W / 2, cy: y + NODE_H / 2,
      left: x, right: x + NODE_W, top: y, bottom: y + NODE_H
    };
  }

  /** Midline of the empty band between `row` and the row below it. */
  function rowGutter(row) {
    return PAD + row * (NODE_H + GUTTER_Y) + NODE_H + GUTTER_Y / 2;
  }

  /** Vertical corridors that contain no node at any row. */
  function channels(cols, width) {
    var list = [CHANNEL / 2, width - CHANNEL / 2];
    for (var c = 0; c < cols - 1; c += 1) {
      list.push(CHANNEL + c * (NODE_W + GUTTER_X) + NODE_W + GUTTER_X / 2);
    }
    return list;
  }

  function nearestChannel(cols, width, fromX, toX) {
    var best = null;
    var bestCost = Infinity;
    channels(cols, width).forEach(function (x) {
      var cost = Math.abs(x - fromX) + Math.abs(x - toX);
      if (cost < bestCost) { bestCost = cost; best = x; }
    });
    return best;
  }

  /**
   * An orthogonal path from one node's perimeter to another's, as [x, y]
   * points. Straight where a straight line is safe; routed where it is not.
   * @returns {Array.<Array.<number>>} at least two points.
   */
  function route(from, to, cols, width) {
    // Same row: adjacent columns by construction, so the gutter between them
    // is empty and a straight line through it cannot meet anything.
    if (from.row === to.row) {
      var rightwards = to.x > from.x;
      return [
        [rightwards ? from.right : from.left, from.cy],
        [rightwards ? to.left : to.right, to.cy]
      ];
    }

    var down = to.row > from.row;
    var start = [from.cx, down ? from.bottom : from.top];
    var end = [to.cx, down ? to.top : to.bottom];
    var span = Math.abs(to.row - from.row);

    // Directly above or below, one row apart: nothing can be in the way.
    if (span === 1 && from.column === to.column) {
      return [start, end];
    }

    var leaving = rowGutter(down ? from.row : from.row - 1);

    // One row apart but offset: down into the gutter, along it, and in.
    if (span === 1) {
      return [start, [from.cx, leaving], [to.cx, leaving], end];
    }

    // Two or more rows apart: the same, by way of a side channel, so the
    // rows in between are passed outside the band their nodes occupy.
    var arriving = rowGutter(down ? to.row - 1 : to.row);
    var channel = nearestChannel(cols, width, from.cx, to.cx);
    return [
      start,
      [from.cx, leaving],
      [channel, leaving],
      [channel, arriving],
      [to.cx, arriving],
      end
    ];
  }

  /**
   * The arrowhead for a path, taken from its FINAL segment.
   *
   * The previous version picked between a vertical and a horizontal triangle
   * using the connector's overall orientation. On any path whose last segment
   * disagreed with that — every diagonal one — the triangle pointed one way
   * while the line arrived from another, which is what read as a detached
   * arrowhead floating beside the box. Reading the direction from the path
   * itself is what makes that state unrepresentable.
   *
   * @returns {{tip: Array.<number>, base: Array.<number>, points: Array.<number>}}
   */
  function arrowPoints(path) {
    var tip = path[path.length - 1];
    var prior = path[path.length - 2];
    var dx = tip[0] - prior[0];
    var dy = tip[1] - prior[1];
    var length = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / length;
    var uy = dy / length;
    var size = Math.min(ARROW, length);        // never longer than its segment
    var baseX = tip[0] - ux * size;
    var baseY = tip[1] - uy * size;
    var half = size / 2.2;
    return {
      tip: tip,
      base: [baseX, baseY],
      points: [
        tip[0], tip[1],
        baseX - uy * half, baseY + ux * half,
        baseX + uy * half, baseY - ux * half
      ]
    };
  }

  /** The path with its last point pulled back to where the triangle starts. */
  function strokePath(path, head) {
    return path.slice(0, path.length - 1).concat([head.base]);
  }

  function systemsById() {
    var estate = global.APL_ESTATE;
    var map = {};
    if (estate && estate.systems) {
      estate.systems.forEach(function (system) { map[system.id] = system; });
    }
    return map;
  }

  function element(name, attributes) {
    var node = doc.createElementNS(SVG_NS, name);
    Object.keys(attributes).forEach(function (key) {
      node.setAttribute(key, attributes[key]);
    });
    return node;
  }

  function control(root) {
    if (!root) { return null; }
    if (root.aplEstateDiagram) { return root.aplEstateDiagram; }

    var canvas = root.querySelector("[data-estate-canvas]");
    var empty = root.querySelector("[data-estate-empty]");
    var traceList = root.querySelector("[data-estate-trace]");
    var traceEmpty = root.querySelector("[data-estate-trace-empty]");

    /* One ordered list of steps is the whole state. Everything drawn, and
       every trace row, is derived from it. */
    var steps = [];          // [{ id: 'sys-orders', from: 'sys-web' | null }]
    var activeId = null;

    function columns() {
      var width = root.clientWidth || TWO_COLUMN_MIN_PX;
      return width >= TWO_COLUMN_MIN_PX ? 2 : 1;
    }

    function label(system, index, cols) {
      var at = position(index, cols);
      var group = element("g", { "class": "estate-diagram__group" });

      group.appendChild(element("rect", {
        "class": "estate-diagram__node" +
          (system.id === activeId ? " estate-diagram__node--active" : ""),
        x: at.x, y: at.y, width: NODE_W, height: NODE_H, rx: 6
      }));

      var name = element("text", {
        "class": "estate-diagram__name",
        x: at.x + NODE_W / 2, y: at.y + 25, "text-anchor": "middle"
      });
      name.textContent = system.name || system.id;
      group.appendChild(name);

      var category = element("text", {
        "class": "estate-diagram__category",
        x: at.x + NODE_W / 2, y: at.y + 44, "text-anchor": "middle"
      });
      category.textContent = system.category || "";
      group.appendChild(category);

      return group;
    }

    function draw() {
      if (!canvas) { return; }
      while (canvas.firstChild) { canvas.removeChild(canvas.firstChild); }

      var lookup = systemsById();
      var cols = columns();
      var size = metrics(cols, steps.length);
      canvas.setAttribute("viewBox",
        "0 0 " + size.width + " " + size.height);

      /* Connectors first, so a node always paints over the line that reaches
         it rather than the other way round. Line and arrowhead go into one
         group, from one path, so they cannot be given different directions. */
      steps.forEach(function (step, index) {
        if (!step.from) { return; }
        var fromIndex = -1;
        steps.forEach(function (candidate, at) {
          if (candidate.id === step.from) { fromIndex = at; }
        });
        if (fromIndex === -1) { return; }

        var path = route(position(fromIndex, cols), position(index, cols),
                         cols, size.width);
        var head = arrowPoints(path);
        var group = element("g", { "class": "estate-diagram__connector" });

        group.appendChild(element("polyline", {
          "class": "estate-diagram__edge",
          points: strokePath(path, head).map(function (point) {
            return point[0] + "," + point[1];
          }).join(" ")
        }));
        group.appendChild(element("polygon", {
          "class": "estate-diagram__arrow",
          points: head.points.join(" ")
        }));

        canvas.appendChild(group);
      });

      steps.forEach(function (step, index) {
        canvas.appendChild(label(lookup[step.id] || { id: step.id }, index, cols));
      });

      if (empty) { empty.hidden = steps.length > 0; }
    }

    function tabulate() {
      if (!traceList) { return; }
      while (traceList.firstChild) { traceList.removeChild(traceList.firstChild); }

      var lookup = systemsById();
      function named(id) {
        var system = lookup[id];
        return system ? system.name : id;
      }

      steps.forEach(function (step) {
        if (!step.from) { return; }
        var row = doc.createElement("li");
        row.textContent = named(step.from) + " → " + named(step.id);
        traceList.appendChild(row);
      });

      if (traceEmpty) { traceEmpty.hidden = traceList.childNodes.length > 0; }
    }

    /* The single call. Picture and list are never updated separately, which
       is the whole reason they cannot drift apart. */
    function render() {
      draw();
      tabulate();
    }

    var resizeTimer = null;
    function onResize() {
      if (resizeTimer) { global.clearTimeout(resizeTimer); }
      resizeTimer = global.setTimeout(function () {
        resizeTimer = null;
        draw();
      }, 120);
    }
    if (global.addEventListener) { global.addEventListener("resize", onResize); }

    var api = {
      /** Add a system, optionally reached from one already present. */
      add: function (id, from) {
        if (!id || api.has(id)) { return false; }
        steps.push({ id: id, from: from || null });
        activeId = id;
        render();
        return true;
      },
      has: function (id) {
        var found = false;
        steps.forEach(function (step) { if (step.id === id) { found = true; } });
        return found;
      },
      active: function (id) {
        activeId = id || null;
        draw();
      },
      nodes: function () {
        return steps.map(function (step) { return step.id; });
      },
      trace: function () {
        return steps.filter(function (step) { return step.from; })
          .map(function (step) { return { from: step.from, to: step.id }; });
      },
      system: function (id) { return systemsById()[id] || null; },
      reset: function () {
        steps = [];
        activeId = null;
        render();
      }
    };

    root.aplEstateDiagram = api;
    render();
    return api;
  }

  function initAll() {
    var roots = doc.querySelectorAll("[data-estate-diagram]");
    Array.prototype.forEach.call(roots, control);
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }

  global.EstateDiagram = {
    control: control,
    init: initAll,
    /* Pure, DOM-free, and exposed so the geometry can be tested as the real
       thing rather than as a second implementation of it in the test. */
    geometry: {
      metrics: metrics,
      position: position,
      channels: channels,
      route: route,
      arrowPoints: arrowPoints,
      strokePath: strokePath,
      constants: {
        NODE_W: NODE_W, NODE_H: NODE_H,
        GUTTER_X: GUTTER_X, GUTTER_Y: GUTTER_Y,
        PAD: PAD, CHANNEL: CHANNEL, ARROW: ARROW,
        TWO_COLUMN_MIN_PX: TWO_COLUMN_MIN_PX
      }
    }
  };
})(window);
