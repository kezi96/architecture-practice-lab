/* =========================================================================
   Architecture Practice Lab — progressive estate diagram
   -------------------------------------------------------------------------
   A diagram that is built by the learner rather than presented to them. Each
   time they reach a system, a node and an edge appear — and a row appears in
   a visible table at the same moment, from the same call.

   The table is not a fallback and is not hidden on small screens. It is the
   representation; the SVG is a second view of it for people who find a
   picture faster. That is why the SVG is aria-hidden: a screen-reader user
   gets the table, which says everything the picture says, rather than a pile
   of unlabelled shapes. Nothing in this component is available only visually.

   Deliberately not a graph framework. Layout is a fixed grid — node i sits at
   column i % COLUMNS, row i / COLUMNS — so the same sequence of calls always
   produces the same picture, which is what makes a reset provable and a
   screenshot comparable. There is no physics, no dragging and no routing.

   Markup contract:

       <div class="estate-diagram" data-estate-diagram>
         <svg data-estate-canvas aria-hidden="true" focusable="false"></svg>
         <p data-estate-empty>Nothing traced yet.</p>
         <table>
           <caption>…</caption>
           <thead>…</thead>
           <tbody data-estate-rows></tbody>
         </table>
       </div>

   The activity drives it:

       var diagram = EstateDiagram.control(shell.$('[data-estate-diagram]'));
       diagram.add('sys-web');           // node, edge and row, together
       diagram.added();                  // ['sys-web']
       diagram.reset();

   System names come from APL_ESTATE when the activity embeds one (see
   scripts/build-estates.py); an id with no matching system still renders,
   labelled with the id, because a silent blank is worse than a visible one.

   Ids are never used to find anything here — components/activity-shell.js
   renames every id at attach time so an activity can appear twice on one
   page, and everything below is scoped to the root element it was given.

   Exposed as a global rather than an ES module, because an activity folder
   opened over file:// cannot load modules.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;
  var SVG_NS = "http://www.w3.org/2000/svg";

  var COLUMNS = 3;
  var NODE_W = 88;
  var NODE_H = 38;
  var GAP_X = 16;
  var GAP_Y = 26;
  var PAD = 8;

  function systemsById() {
    var estate = global.APL_ESTATE;
    var map = {};
    if (!estate || !estate.systems) {
      return map;
    }
    estate.systems.forEach(function (system) {
      map[system.id] = system;
    });
    return map;
  }

  function position(index) {
    var column = index % COLUMNS;
    var row = Math.floor(index / COLUMNS);
    return {
      x: PAD + column * (NODE_W + GAP_X),
      y: PAD + row * (NODE_H + GAP_Y)
    };
  }

  function element(name, attributes) {
    var node = doc.createElementNS(SVG_NS, name);
    Object.keys(attributes).forEach(function (key) {
      node.setAttribute(key, attributes[key]);
    });
    return node;
  }

  /** Fit a label to the box. Truncating in the picture is acceptable because
      the table beside it always carries the full name. */
  function fit(text) {
    return text.length > 14 ? text.slice(0, 13) + "…" : text;
  }

  function control(root) {
    if (!root) {
      return null;
    }
    if (root.aplEstateDiagram) {
      return root.aplEstateDiagram;
    }

    var canvas = root.querySelector("[data-estate-canvas]");
    var rows = root.querySelector("[data-estate-rows]");
    var empty = root.querySelector("[data-estate-empty]");
    var order = [];

    function draw() {
      if (!canvas) {
        return;
      }
      while (canvas.firstChild) {
        canvas.removeChild(canvas.firstChild);
      }

      var lookup = systemsById();
      var rowCount = Math.max(1, Math.ceil(order.length / COLUMNS));
      var width = PAD * 2 + COLUMNS * NODE_W + (COLUMNS - 1) * GAP_X;
      var height = PAD * 2 + rowCount * NODE_H + (rowCount - 1) * GAP_Y;
      canvas.setAttribute("viewBox", "0 0 " + width + " " + height);

      order.forEach(function (id, index) {
        var here = position(index);

        if (index > 0) {
          var there = position(index - 1);
          canvas.appendChild(element("line", {
            "class": "estate-diagram__edge",
            x1: there.x + NODE_W / 2, y1: there.y + NODE_H / 2,
            x2: here.x + NODE_W / 2, y2: here.y + NODE_H / 2
          }));
        }

        canvas.appendChild(element("rect", {
          "class": "estate-diagram__node",
          x: here.x, y: here.y, width: NODE_W, height: NODE_H, rx: 4
        }));

        var label = element("text", {
          "class": "estate-diagram__label",
          x: here.x + NODE_W / 2,
          y: here.y + NODE_H / 2 + 4,
          "text-anchor": "middle"
        });
        var system = lookup[id];
        label.textContent = fit(system ? system.name : id);
        canvas.appendChild(label);
      });
    }

    function tabulate() {
      if (!rows) {
        return;
      }
      while (rows.firstChild) {
        rows.removeChild(rows.firstChild);
      }

      var lookup = systemsById();
      order.forEach(function (id, index) {
        var system = lookup[id] || {};
        var previous = index > 0 ? lookup[order[index - 1]] : null;
        var line = doc.createElement("tr");

        [
          String(index + 1),
          system.name || id,
          system.category || "—",
          system.sourcing || "—",
          previous ? previous.name : "the start"
        ].forEach(function (value, column) {
          var cell = doc.createElement(column === 0 ? "th" : "td");
          if (column === 0) {
            cell.setAttribute("scope", "row");
          }
          cell.textContent = value;
          line.appendChild(cell);
        });

        rows.appendChild(line);
      });

      if (empty) {
        empty.hidden = order.length > 0;
      }
    }

    function render() {
      draw();
      tabulate();
    }

    var api = {
      /** Add a system. The picture and the table change in the same call, so
          they cannot drift apart. Adding the same system twice is ignored. */
      add: function (id) {
        if (!id || order.indexOf(id) !== -1) {
          return false;
        }
        order.push(id);
        render();
        return true;
      },
      reset: function () {
        order = [];
        render();
      },
      added: function () {
        return order.slice();
      },
      /** What a system is, for an activity that wants to describe it. */
      system: function (id) {
        return systemsById()[id] || null;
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

  global.EstateDiagram = { control: control, init: initAll };
})(window);
