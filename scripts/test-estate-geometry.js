/* =========================================================================
   Connector geometry — regression tests

       node scripts/test-estate-geometry.js

   Run from scripts/test-follow-one-order.py, which skips it when node is
   absent so the Python checks never gain a dependency they cannot satisfy.

   WHY THIS EXISTS
     A connector used to be a single straight line, on the assumption that
     the serpentine layout puts every pair of connected nodes side by side or
     one directly above the other. A trace is a tree, so an edge can skip a
     cell, and the assumption broke in two ways: the line came out diagonal
     while the arrowhead was still drawn pointing straight down — the
     "detached arrowhead" — and where two connected nodes shared a column
     with something between them, the line went through it.

     These tests assert the properties that were violated, against the real
     functions in components/estate-diagram.js rather than a copy of them:

       * every segment is axis-aligned;
       * no segment passes through any node's rectangle;
       * the path starts and ends on a node perimeter;
       * the arrowhead points along the final segment and touches it.

     They are checked at both column counts and for a trace shaped like
     Follow one order's, where the order service reaches two systems.

   The file under test is a browser global with no module system, so it is
   read and evaluated here with the two globals it touches stubbed out.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const REPO = path.resolve(__dirname, "..");
const SOURCE = path.join(REPO, "components", "estate-diagram.js");

let passes = 0;
let failures = 0;

function check(name, condition, detail) {
  if (condition) {
    passes += 1;
    console.log("  PASS  " + name);
  } else {
    failures += 1;
    console.log("  FAIL  " + name + (detail ? "  " + detail : ""));
  }
}

/* --- load the component ------------------------------------------------- */

const sandbox = {
  window: {},
  document: {
    readyState: "complete",
    addEventListener: function () {},
    querySelectorAll: function () { return []; },
    createElementNS: function () { return { setAttribute: function () {} }; }
  },
  console: console
};
sandbox.window.document = sandbox.document;
sandbox.global = sandbox;

vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(SOURCE, "utf8"), sandbox, { filename: SOURCE });

const geometry = sandbox.window.EstateDiagram && sandbox.window.EstateDiagram.geometry;

if (!geometry) {
  console.log("  FAIL  the component exposes its geometry for testing");
  process.exit(1);
}

const { metrics, position, route, arrowPoints, strokePath, constants } = geometry;
const { NODE_W, NODE_H, ARROW } = constants;

/* --- helpers ------------------------------------------------------------ */

/** Does segment a→b pass through the rectangle of node `at`? */
function crossesNode(a, b, at) {
  // Axis-aligned segments only, which is asserted separately.
  const minX = Math.min(a[0], b[0]);
  const maxX = Math.max(a[0], b[0]);
  const minY = Math.min(a[1], b[1]);
  const maxY = Math.max(a[1], b[1]);
  // Strict overlap: touching a perimeter is how a connector starts and ends.
  return maxX > at.left && minX < at.right && maxY > at.top && minY < at.bottom;
}

function onPerimeter(point, at) {
  const withinX = point[0] >= at.left - 0.001 && point[0] <= at.right + 0.001;
  const withinY = point[1] >= at.top - 0.001 && point[1] <= at.bottom + 0.001;
  const onVerticalEdge =
    Math.abs(point[0] - at.left) < 0.001 || Math.abs(point[0] - at.right) < 0.001;
  const onHorizontalEdge =
    Math.abs(point[1] - at.top) < 0.001 || Math.abs(point[1] - at.bottom) < 0.001;
  return (onVerticalEdge && withinY) || (onHorizontalEdge && withinX);
}

function segments(path) {
  const list = [];
  for (let i = 0; i < path.length - 1; i += 1) {
    list.push([path[i], path[i + 1]]);
  }
  return list;
}

/* --- the traces under test ---------------------------------------------
   Follow one order is the shape that broke: the order service (index 1) is
   the source of BOTH the payment provider (2) and the warehouse (3), so the
   1 → 3 edge skips a cell at two columns and skips a whole row at one.
   ---------------------------------------------------------------------- */

const TRACES = [
  { name: "Follow one order", count: 4, edges: [[0, 1], [1, 2], [1, 3]] },
  { name: "a straight chain", count: 4, edges: [[0, 1], [1, 2], [2, 3]] },
  { name: "one source, three targets", count: 4, edges: [[0, 1], [0, 2], [0, 3]] },
  { name: "a long chain", count: 7, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6]] }
];

[1, 2].forEach(function (cols) {
  console.log("\n=== " + cols + " column" + (cols === 1 ? "" : "s") +
              " ".repeat(Math.max(0, 44 - String(cols).length)) + "=====");

  TRACES.forEach(function (trace) {
    const size = metrics(cols, trace.count);
    const nodes = [];
    for (let i = 0; i < trace.count; i += 1) { nodes.push(position(i, cols)); }

    trace.edges.forEach(function (edge) {
      const from = nodes[edge[0]];
      const to = nodes[edge[1]];
      const label = trace.name + " " + edge[0] + "→" + edge[1];
      const path = route(from, to, cols, size.width);
      const head = arrowPoints(path);
      const stroke = strokePath(path, head);

      check(label + ": the path has at least two points", path.length >= 2);

      const skewed = segments(path).filter(function (seg) {
        return Math.abs(seg[0][0] - seg[1][0]) > 0.001 &&
               Math.abs(seg[0][1] - seg[1][1]) > 0.001;
      });
      check(label + ": every segment is axis-aligned", skewed.length === 0,
            JSON.stringify(skewed));

      check(label + ": it leaves the source perimeter", onPerimeter(path[0], from));
      check(label + ": it arrives at the target perimeter",
            onPerimeter(path[path.length - 1], to));

      // The whole point: nothing may pass through a node, including the two
      // it joins and every unrelated one on the canvas.
      const through = [];
      segments(path).forEach(function (seg, index) {
        nodes.forEach(function (node, at) {
          if (crossesNode(seg[0], seg[1], node)) {
            through.push("segment " + index + " through node " + at);
          }
        });
      });
      check(label + ": no segment crosses a node", through.length === 0,
            through.join(", "));

      // Arrowhead: along the final segment, and touching the stroke's end.
      const tip = path[path.length - 1];
      const prior = path[path.length - 2];
      const dx = tip[0] - prior[0];
      const dy = tip[1] - prior[1];
      const length = Math.sqrt(dx * dx + dy * dy);
      const along = (head.tip[0] - head.base[0]) * dx +
                    (head.tip[1] - head.base[1]) * dy;
      check(label + ": the arrowhead points along the final segment",
            along > 0, "dot product " + along);

      const gap = Math.hypot(stroke[stroke.length - 1][0] - head.base[0],
                             stroke[stroke.length - 1][1] - head.base[1]);
      check(label + ": the arrowhead is attached to the line", gap < 0.001,
            "gap of " + gap);

      check(label + ": the arrowhead sits on its segment",
            Math.hypot(head.tip[0] - head.base[0], head.tip[1] - head.base[1])
              <= Math.min(ARROW, length) + 0.001);
    });
  });
});

/* --- the canvas holds everything it draws ------------------------------- */

console.log("\n=== The canvas contains the routing ================================");

[1, 2].forEach(function (cols) {
  const size = metrics(cols, 4);
  const nodes = [];
  for (let i = 0; i < 4; i += 1) { nodes.push(position(i, cols)); }
  const path = route(nodes[1], nodes[3], cols, size.width);
  const inside = path.every(function (point) {
    return point[0] >= 0 && point[0] <= size.width &&
           point[1] >= 0 && point[1] <= size.height;
  });
  check("at " + cols + " column(s) a routed path stays inside the viewBox",
        inside, JSON.stringify(path) + " in " + size.width + "x" + size.height);

  const rightmost = Math.max.apply(null, nodes.map(function (n) { return n.right; }));
  check("at " + cols + " column(s) the canvas has room for a side channel",
        size.width > rightmost, size.width + " vs " + rightmost);
});

console.log("\n" + "=".repeat(68));
console.log("  " + passes + " passed, " + failures + " failed\n");
process.exit(failures ? 1 : 0);
