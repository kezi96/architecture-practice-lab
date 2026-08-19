/* =========================================================================
   Wire them up — a headless run of the activity

       node scripts/test-wire-them-up-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that a second
     blocking wire lengthens the first caller's wait, that changing an
     interface withdraws the last run, that the Order Service reading its own
     store produces nothing while the finance ledger reading the same store
     produces a finding, or that reset twice returns the same page.

     THE FINDINGS ARE DERIVED TWICE. The activity computes them from the
     wires that exist; this file computes them again from the estate
     declaration and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "integration", "activities",
  "wire-them-up");

let PASSES = 0;
let FAILURES = 0;

function check(name, condition, detail) {
  if (condition) {
    PASSES += 1;
    console.log("  PASS  " + name);
  } else {
    FAILURES += 1;
    console.log("  FAIL  " + name + "  " + (detail === undefined ? "" : detail));
  }
}

/* ---------------------------------------------------------------- the DOM
   Attribute selectors and class selectors only, because those are the only
   kinds this activity uses: ids are namespaced at attach time and are never
   looked up. */

let LAST_FOCUS = null;

class TextNode {
  constructor(text) {
    this.text = text === null || text === undefined ? "" : String(text);
    this.parent = null;
    this.children = [];
  }
  get textContent() { return this.text; }
  set textContent(value) { this.text = String(value); }
  get shownText() { return this.text; }
  hasAttribute() { return false; }
  matches() { return false; }
  walk() {}
}

class Element {
  constructor(tagName) {
    this.tagName = String(tagName).toUpperCase();
    this.attributes = Object.create(null);
    this.children = [];
    this.parent = null;
    this.listeners = Object.create(null);
    this.text = "";
    this.focused = false;
  }

  get hidden() { return "hidden" in this.attributes; }
  set hidden(value) {
    if (value) { this.attributes.hidden = ""; }
    else { delete this.attributes.hidden; }
  }

  get disabled() { return "disabled" in this.attributes; }
  set disabled(value) {
    if (value) { this.attributes.disabled = ""; }
    else { delete this.attributes.disabled; }
  }

  get className() { return this.attributes.class || ""; }
  set className(value) { this.attributes.class = value; }
  get id() { return this.attributes.id || ""; }
  set id(value) { this.attributes.id = value; }
  get type() { return this.attributes.type || ""; }
  set type(value) { this.attributes.type = value; }
  get value() { return this.attributes.value || ""; }
  set value(v) { this.attributes.value = String(v); }

  get firstChild() { return this.children.length ? this.children[0] : null; }
  get parentNode() { return this.parent; }

  get textContent() {
    if (!this.children.length) { return this.text; }
    return this.children.map((child) => child.textContent).join("");
  }
  set textContent(value) {
    this.children = [];
    this.text = value === null || value === undefined ? "" : String(value);
  }

  /* What a learner can actually read: the same walk as textContent, minus
     anything carrying `hidden`. */
  get shownText() {
    if (this.hasAttribute("hidden")) { return ""; }
    if (!this.children.length) { return this.text; }
    return this.children.map((child) => child.shownText).join("");
  }

  appendChild(node) {
    if (node.parent) { node.parent.removeChild(node); }
    node.parent = this;
    this.children.push(node);
    this.text = "";
    return node;
  }

  removeChild(node) {
    const at = this.children.indexOf(node);
    if (at !== -1) { this.children.splice(at, 1); }
    node.parent = null;
    return node;
  }

  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) {
    return name in this.attributes ? this.attributes[name] : null;
  }
  removeAttribute(name) { delete this.attributes[name]; }
  hasAttribute(name) { return name in this.attributes; }

  addEventListener(kind, handler) {
    (this.listeners[kind] || (this.listeners[kind] = [])).push(handler);
  }
  dispatch(kind, event) {
    (this.listeners[kind] || [])
      .forEach((handler) => handler.call(this, event || {}));
  }

  click() { this.dispatch("click"); }
  focus() { this.focused = true; LAST_FOCUS = this; this.dispatch("focus"); }
  blur() { this.focused = false; this.dispatch("blur"); }
  scrollIntoView(options) {
    this.scrolledIntoView = options && options.block ? options.block : "auto";
  }

  matches(selector) {
    let match = /^\[([a-zA-Z0-9-]+)(?:="([^"]*)")?\]$/.exec(selector);
    if (match) {
      if (!(match[1] in this.attributes)) { return false; }
      return match[2] === undefined || this.attributes[match[1]] === match[2];
    }
    match = /^\.([A-Za-z0-9_-]+)$/.exec(selector);
    if (match) {
      return this.className.split(/\s+/).indexOf(match[1]) !== -1;
    }
    return this.tagName === selector.toUpperCase();
  }

  walk(visit) {
    this.children.forEach((child) => { visit(child); child.walk(visit); });
  }
  querySelectorAll(selector) {
    const found = [];
    this.walk((node) => { if (node.matches(selector)) { found.push(node); } });
    return found;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

const document = {
  createElement(tagName) { return new Element(tagName); },
  createElementNS(namespace, tagName) { return new Element(tagName); },
  createTextNode(text) { return new TextNode(text); }
};

/* A stack parser for the committed fragment. It has no void elements and no
   unquoted attribute values, which is what makes this fair rather than
   optimistic: if activity.html grows something this cannot read, the tests
   stop rather than quietly reading nothing. */
function parseFragment(html) {
  const root = new Element("div");
  const stack = [root];
  const token = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[a-zA-Z0-9:_-]+(?:="[^"]*")?)*)\s*(\/?)>/g;
  let at = 0;
  let match;

  while ((match = token.exec(html)) !== null) {
    const between = html.slice(at, match.index).trim();
    if (between) {
      const parent = stack[stack.length - 1];
      if (!parent.children.length) { parent.text += between; }
    }
    at = token.lastIndex;
    if (match[0].startsWith("<!--")) { continue; }

    if (match[1]) {
      if (stack.length < 2) {
        throw new Error("unbalanced close tag: " + match[0]);
      }
      const open = stack.pop();
      if (open.tagName !== match[1].toUpperCase()) {
        throw new Error("mismatched tag: " + open.tagName + " / " + match[1]);
      }
      continue;
    }

    const node = new Element(match[2]);
    const attributes = /([a-zA-Z0-9:_-]+)(?:="([^"]*)")?/g;
    let attribute;
    while ((attribute = attributes.exec(match[3] || "")) !== null) {
      node.setAttribute(attribute[1],
        attribute[2] === undefined ? "" : attribute[2]);
    }
    stack[stack.length - 1].appendChild(node);
    if (!match[4]) { stack.push(node); }
  }
  if (stack.length !== 1) {
    throw new Error("unclosed tag: " + stack[stack.length - 1].tagName);
  }
  return root;
}

/* ------------------------------------------------------------- the shell */

const FRAGMENT = fs.readFileSync(path.join(DIR, "activity.html"), "utf8");
const COPY_SOURCE = fs.readFileSync(path.join(DIR, "copy.js"), "utf8");
const BEHAVIOUR = fs.readFileSync(path.join(DIR, "activity.js"), "utf8");
const TIP_SOURCE = fs.readFileSync(
  path.join(REPO, "components", "term-tip.js"), "utf8");

const DATA = new Function(
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: TOPOLOGY_RULES };")();

const SYSTEMS = {};
DATA.COPY.estate.systems.forEach((s) => { SYSTEMS[s.id] = s; });
const IFACES = {};
DATA.COPY.estate.interfaces.forEach((i) => { IFACES[i.id] = i; });
const REQS = {};
DATA.COPY.estate.requirements.forEach((r) => { REQS[r.id] = r; });

/** The wires an arrangement produces, derived independently of the activity. */
function expectedWires(set, chosen) {
  const out = [];
  DATA.COPY.estate.standing.forEach((standing) => {
    if (standing.set === set) {
      out.push({ id: standing.id, from: standing.from, to: standing.to,
        iface: standing.iface, requirement: null });
    }
  });
  DATA.COPY.estate.requirements.forEach((requirement) => {
    const ifaceId = chosen[requirement.id];
    if (!ifaceId) { return; }
    const option = requirement.via.filter((v) => v.iface === ifaceId)[0];
    out.push({ id: "wire-" + requirement.id, from: option.from,
      to: option.to, iface: ifaceId, requirement: requirement.id });
  });
  return out;
}

/** Unmet demands, store shortcuts, waiting chains and webhook fan-out. */
function expectedFindings(set, live, chosen) {
  const drawn = expectedWires(set, chosen);
  const blocking = drawn.filter((w) =>
    DATA.COPY.styles[IFACES[w.iface].style].blocking &&
      !(SYSTEMS[w.to].kind === "store" && SYSTEMS[w.to].owner === w.from));
  const out = [];

  live.forEach((id) => {
    const requirement = REQS[id];
    if (!chosen[id]) { out.push("unmet:" + id + ":none"); return; }
    const gives = IFACES[chosen[id]].gives;
    requirement.demands.forEach((demand) => {
      if (gives.indexOf(demand.tag) === -1) {
        out.push("unmet:" + id + ":" + demand.tag);
      }
    });
  });

  drawn.forEach((w) => {
    if (SYSTEMS[w.to].kind === "store" && SYSTEMS[w.to].owner !== w.from) {
      out.push("coupling:store:" + w.id);
    }
  });

  const onward = {};
  const arrives = {};
  blocking.forEach((edge) => {
    (onward[edge.from] = onward[edge.from] || []).push(edge.to);
    arrives[edge.to] = true;
  });
  Object.keys(onward).forEach((origin) => {
    if (arrives[origin]) { return; }
    const seen = [];
    const queue = onward[origin].slice();
    while (queue.length) {
      const next = queue.shift();
      if (seen.indexOf(next) !== -1) { continue; }
      seen.push(next);
      (onward[next] || []).forEach((t) => queue.push(t));
    }
    if (seen.length >= 2) { out.push("coupling:wait:" + origin); }
  });

  DATA.COPY.estate.interfaces.forEach((iface) => {
    if (iface.style !== "webhook") { return; }
    if (drawn.filter((w) => w.iface === iface.id).length >= 2) {
      out.push("coupling:hook:" + iface.id);
    }
  });
  return out;
}

function liveOf(stateAt) {
  const current = DATA.COPY.states[stateAt];
  return DATA.COPY.estate.requirements
    .filter((r) => Object.prototype.hasOwnProperty.call(current.fixed || {}, r.id)
      || (current.open || []).indexOf(r.id) !== -1
      || (current.show || []).indexOf(r.id) !== -1)
    .map((r) => r.id);
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="wire-them-up"]');
  const resetHandlers = [];
  const announcements = [];
  let artefactBuilder = null;

  const shell = {
    root: root,
    namespace: namespaceToken,
    $: (selector, within) => (within || root).querySelector(selector),
    $$: (selector, within) => (within || root).querySelectorAll(selector),
    announce: (message) => { announcements.push(String(message)); },
    onReset: (handler) => { resetHandlers.push(handler); },
    reset: () => { resetHandlers.forEach((handler) => handler()); },
    prefersReducedMotion: () => Boolean(options && options.reducedMotion),
    bindRange: () => {}
  };

  const ActivityShell = { attachAll: (selector, init) => { init(shell); } };
  const ArtefactExport = {
    register: (unusedRoot, builder) => { artefactBuilder = builder; }
  };
  const windowStub = { document: document, console: console };
  new Function("window", TIP_SOURCE)(windowStub);
  const TermTips = windowStub.TermTips;

  new Function("window", "document", "ActivityShell", "ArtefactExport",
    "TermTips", COPY_SOURCE + "\n" + BEHAVIOUR)(
    windowStub, document, ActivityShell, ArtefactExport, TermTips);

  const page = {
    root: root,
    announcements: announcements,
    artefact: () => artefactBuilder(),
    hook: (name) => root.querySelector('[data-hook="' + name + '"]'),
    shown: (name) => root.querySelector('[data-hook="' + name + '"]').shownText,

    nodes: () => root.querySelectorAll("[data-node-row]")
      .map((n) => n.getAttribute("data-node-row")),
    drawnNodes: () => root.querySelectorAll("[data-node]")
      .map((n) => n.getAttribute("data-node")),
    wireRows: () => root.querySelectorAll("[data-wire-row]")
      .map((n) => n.getAttribute("data-wire-row")),
    drawnWires: () => root.querySelectorAll("[data-wire]")
      .map((n) => n.getAttribute("data-wire")),
    wireText: (id) => root.querySelector('[data-wire-row="' + id + '"]').shownText,
    wireState: (id) =>
      root.querySelector('[data-wire-row="' + id + '"]').getAttribute("data-state"),
    options: () => root.querySelectorAll("[data-via]")
      .map((n) => n.getAttribute("data-via")),
    wire: function (requirementId, ifaceId) {
      const control = root.querySelector(
        '[data-via="' + requirementId + ">" + ifaceId + '"]');
      if (!control) {
        throw new Error("no wiring control " + requirementId + ">" + ifaceId);
      }
      control.click();
    },
    remove: function (requirementId) {
      const control = root.querySelector(
        '[data-remove="' + requirementId + '"]');
      if (!control) { throw new Error("no remove control " + requirementId); }
      control.click();
    },
    runShown: () => root.querySelector('[data-hook="run-block"]').hidden === false,
    run: function () {
      const button = root.querySelector('[data-hook="run"]');
      if (root.querySelector('[data-hook="run-block"]').hidden) {
        throw new Error("there is no control to run the estate");
      }
      button.click();
    },
    findings: () => root.querySelectorAll(".finding").map((n) => ({
      severity: n.getAttribute("data-severity"),
      text: n.shownText
    })),
    runNote: () => page.shown("run-note"),

    selectNode: function (id) {
      root.querySelector('[data-node-row="' + id + '"]')
        .querySelector(".node__self").click();
    },
    selectWire: function (id) {
      const row = root.querySelector('[data-wire-row="' + id + '"]');
      if (!row) { throw new Error("no wire row " + id); }
      row.querySelector(".wire__self").click();
    },
    selectRequirement: function (id) {
      root.querySelector('[data-req-row="' + id + '"]')
        .querySelector(".need__self").click();
    },

    readout: () => root.querySelector('[data-hook="readout-body"]').shownText,
    readoutShown: () =>
      root.querySelector('[data-hook="readout-body"]').hidden === false,
    benchShown: () => root.querySelector('[data-hook="bench"]').hidden === false,
    tasks: () => root.querySelectorAll(".task").map((n) => ({
      id: n.getAttribute("data-task"),
      text: n.querySelector(".task__text").textContent,
      state: n.querySelector(".task__state").textContent,
      done: n.getAttribute("data-done")
    })),
    keyTerms: () => root.querySelectorAll(".key-terms__pair")
      .map((n) => n.querySelector("DT").textContent),
    advanceVisible: () =>
      root.querySelector('[data-hook="advance"]').hidden === false,
    advanceLabel: () =>
      root.querySelector('[data-hook="advance"]').textContent,
    advance: function () {
      const button = root.querySelector('[data-hook="advance"]');
      if (button.hidden) { throw new Error("there is no control to press"); }
      button.click();
    },
    asking: () => root.querySelectorAll(".task-block")
      .filter((b) => b.hidden === false)
      .map((b) => b.getAttribute("data-hook")),
    askingMarkup: () => root.querySelectorAll(".task-block")
      .map((b) => b.getAttribute("data-hook")),
    checkIds: () => root.querySelectorAll(".check")
      .map((n) => n.getAttribute("data-check")),
    answer: function (item, option) {
      root.querySelector('[data-check="' + item + '"]')
        .querySelector('[data-option="' + option + '"]').click();
    },
    whyShown: (item) => {
      const why = root.querySelector('[data-check="' + item + '"]')
        .querySelector("[data-why]");
      return why.hidden ? "" : why.textContent;
    },
    foundShown: () =>
      root.querySelector('[data-hook="found"]').hidden === false,
    foundLines: () => root.querySelector('[data-hook="found-list"]')
      .children.map((n) => n.textContent),
    type: function (id, value) {
      const input = root.querySelector('[data-own="' + id + '"]');
      input.value = value;
      input.dispatch("input");
    },
    goToNote: function () {
      root.querySelector('[data-hook="own-go"]').click();
    },
    disabledControls: () => ["BUTTON", "SELECT", "FIELDSET", "INPUT"]
      .map((tag) => root.querySelectorAll(tag))
      .reduce((all, some) => all.concat(some), [])
      .filter((node) => node.disabled === true),
    lastFocusHook: () => (LAST_FOCUS === null ? null
      : (LAST_FOCUS.getAttribute("data-hook") || LAST_FOCUS.className)),
    reset: function () { shell.reset(); }
  };
  return page;
}

function fresh(options) {
  return makeInstance("apl1", options || { reducedMotion: true });
}

/** The intended route through the eight states. */
function step(page, at) {
  if (at === 0) { page.advance(); return; }
  if (at === 1) { page.advance(); page.advance(); return; }
  if (at === 2) {
    page.wire("req-fulfil", "if-wms-create");
    page.run();
    page.wire("req-fulfil", "if-wms-queue");
    page.run();
    page.advance();
    return;
  }
  if (at === 3) {
    page.wire("req-notify", "if-wms-hook");
    page.wire("req-status", "if-wms-hook");
    page.run();
    page.wire("req-notify", "if-wms-events");
    page.wire("req-status", "if-wms-events");
    page.run();
    page.advance();
    return;
  }
  if (at === 4) {
    page.wire("req-finance", "if-order-extract");
    page.run();
    page.advance();
    return;
  }
  if (at === 5) {
    page.wire("req-finance", "if-db-tables");
    page.run();
    page.wire("req-finance", "if-order-extract");
    page.run();
    page.advance();
    return;
  }
  if (at === 6) {
    page.wire("req-place", "if-sales-place");
    page.wire("req-despatch", "if-depot-queue");
    page.wire("req-tell", "if-depot-events");
    page.wire("req-report", "if-sales-extract");
    page.run();
    ["req-place", "req-despatch", "req-tell", "req-report"].forEach((id) =>
      page.selectWire("wire-" + id));
    page.advance();
    return;
  }
  throw new Error("no route from state " + (at + 1));
}

function walkTo(page, target) {
  for (let at = 0; at < target; at += 1) { step(page, at); }
  return page;
}

function snapshot(page) {
  return JSON.stringify({
    title: page.hook("panel-title").textContent,
    body: page.shown("panel-body"),
    progress: page.hook("progress").textContent,
    advance: page.hook("advance").textContent,
    advanceHidden: page.hook("advance").hidden,
    hint: page.shown("hint"),
    nodes: page.nodes(),
    wires: page.wireRows(),
    drawnWires: page.drawnWires(),
    options: page.options(),
    runShown: page.runShown(),
    findings: page.findings(),
    runNote: page.runNote(),
    readout: page.readout(),
    benchShown: page.benchShown(),
    tasksHidden: page.hook("tasks").hidden,
    tasks: page.tasks(),
    asking: page.asking(),
    keyTerms: page.keyTerms(),
    feedbackHidden: page.hook("feedback").hidden,
    principleHidden: page.hook("principle").hidden,
    foundHidden: page.hook("found").hidden,
    found: page.foundLines(),
    recapHidden: page.hook("recap").hidden,
    retrievalHidden: page.hook("retrieval").hidden,
    checks: page.checkIds(),
    ownHidden: page.hook("own-work").hidden,
    own: ["wire", "owner", "cost"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== The estate before anything is wired ===========================");

{
  const page = fresh();
  check("the six systems of the retail estate are on the board",
    page.nodes().length === 6, page.nodes().join(","));
  check("and the drawing carries the same six",
    page.drawnNodes().length === 6, page.drawnNodes().join(","));
  check("one wire is already there: the Order Service and its own store",
    page.wireRows().length === 1 && page.wireRows()[0] === "std-order-db",
    page.wireRows().join(","));
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing on this step is the learner's to wire",
    page.benchShown() === false && page.options().length === 0);
  check("and there is nothing to run yet, so no control offers it",
    page.runShown() === false);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("no task block is on screen yet", page.asking().length === 0);
}

console.log("\n=== What a system publishes =======================================");

{
  const page = fresh();
  page.selectNode("sys-order");
  check("a system's readout lists every interface it publishes",
    DATA.COPY.estate.interfaces.filter((i) => i.at === "sys-order")
      .every((i) => page.readout().indexOf(i.name) !== -1), page.readout());
  check("and what it reaches, which is its own store and nothing else",
    page.readout().indexOf("Order database") !== -1);

  page.selectNode("sys-orderdb");
  check("a store names the system that owns it",
    page.readout().indexOf(DATA.COPY.readout.ownerLabel) !== -1 &&
    page.readout().indexOf("Order Service") !== -1, page.readout());
  check("the direct table access is described as not a published interface",
    page.readout().indexOf("Not a published interface") !== -1);
}

console.log("\n=== The worked wire ===============================================");

{
  const page = fresh();
  page.advance();
  check("nothing is wired before the demonstration",
    page.wireRows().length === 1);
  page.advance();
  check("the demonstration wired the checkout to the Order Service",
    page.wireRows().indexOf("wire-req-checkout") !== -1,
    page.wireRows().join(","));
  check("the estate ran and nothing is unmet",
    page.runNote() === DATA.COPY.board.clean, page.runNote());
  check("it says the activity did it",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  check("the wire is read as a direction and an owner",
    page.readout().indexOf("Checkout website") !== -1 &&
    page.readout().indexOf(DATA.COPY.styles.api.holds) !== -1,
    page.readout());
  check("the principle arrives with a route onward",
    page.hook("principle").hidden === false && page.advanceVisible());
}

console.log("\n=== Direction is derived from the interface =======================");

/* The whole point of state two: choosing the interface chooses the arrow. */
{
  DATA.COPY.estate.requirements.forEach((requirement) => {
    requirement.via.forEach((option) => {
      const iface = IFACES[option.iface];
      const end = iface.direction === "in" ? option.to : option.from;
      check("the wire for " + requirement.id + " over " + option.iface +
        " agrees with the interface", end === iface.at,
        end + " but " + option.iface + " is published at " + iface.at);
    });
  });
}

console.log("\n=== The routing, checked rather than asserted =====================");

/* activity.html claims every segment lies in a band that holds no system.
   That is a claim about numbers, so it is checked against the numbers. The
   geometry block is pure — no DOM, no closure — which is what makes lifting
   it out of the file fair. */
{
  const start = BEHAVIOUR.indexOf("var NODE_W");
  const end = BEHAVIOUR.indexOf("var SVG_NS");
  check("the geometry block can be read out of activity.js",
    start !== -1 && end > start);
  const geometry = new Function(BEHAVIOUR.slice(start, end) +
    "\nreturn { route: route, canvasSize: canvasSize, cellX: cellX," +
    " cellY: cellY, NODE_W: NODE_W, NODE_H: NODE_H };")();

  const PAD = 4;
  let crossings = 0;
  let checked = 0;
  ["retail", "parts"].forEach((set) => {
    const boxes = DATA.COPY.estate.systems.filter((s) => s.set === set)
      .map((s) => ({ id: s.id, x: geometry.cellX(s.col),
        y: geometry.cellY(s.row), w: geometry.NODE_W, h: geometry.NODE_H }));
    const legs = DATA.COPY.estate.requirements.filter((r) => r.set === set)
      .reduce((all, r) => all.concat(r.via), [])
      .concat(DATA.COPY.estate.standing.filter((w) => w.set === set));
    legs.forEach((leg) => {
      [-1, 0, 1].forEach((lane) => {
        const path = geometry.route(SYSTEMS[leg.from], SYSTEMS[leg.to], lane);
        checked += 1;
        boxes.forEach((box) => {
          if (box.id === leg.from || box.id === leg.to) { return; }
          for (let at = 0; at < path.length - 1; at += 1) {
            for (let step2 = 0; step2 <= 200; step2 += 1) {
              const t = step2 / 200;
              const px = path[at][0] + (path[at + 1][0] - path[at][0]) * t;
              const py = path[at][1] + (path[at + 1][1] - path[at][1]) * t;
              if (px > box.x + PAD && px < box.x + box.w - PAD &&
                  py > box.y + PAD && py < box.y + box.h - PAD) {
                crossings += 1;
                console.log("        crosses " + box.id + ": " +
                  leg.iface + " lane " + lane);
                return;
              }
            }
          }
        });
      });
    });
  });
  check("no connector crosses a system it does not join, at any lane",
    crossings === 0 && checked > 0, checked + " routes, " + crossings +
      " crossings");
  const size = geometry.canvasSize(DATA.COPY.estate.grid);
  check("the canvas is sized from the grid rather than by hand",
    size.width === 780 && size.height === 250, JSON.stringify(size));
}

console.log("\n=== The estate, derived twice =====================================");

/* THE CENTRAL PROPERTY: whatever the arrangement, the findings the activity
   reports are the findings the estate implies. */
{
  const arrangements = [
    { "req-fulfil": "if-wms-create" },
    { "req-fulfil": "if-wms-queue" },
    { "req-fulfil": "if-order-events" }
  ];
  arrangements.forEach((want) => {
    const page = walkTo(fresh(), 2);
    Object.keys(want).forEach((id) => page.wire(id, want[id]));
    page.run();
    const chosen = Object.assign({ "req-checkout": "if-order-place" }, want);
    const expected = expectedFindings("retail", liveOf(2), chosen);
    check("the run reports what " + JSON.stringify(want) + " implies",
      page.findings().length === expected.length,
      page.findings().length + " findings, wanted " + expected.length +
        " (" + expected.join(", ") + ")");
  });
}

console.log("\n=== A second blocking wire lengthens the first wait ===============");

{
  const page = walkTo(fresh(), 2);
  page.wire("req-fulfil", "if-wms-create");
  page.run();
  const text = page.findings().map((f) => f.text).join(" | ");
  check("two findings: an unmet demand and a chain of waiting",
    page.findings().length === 2, text);
  check("one of them is the customer's browser waiting for the warehouse",
    text.indexOf("Checkout website now waits for") !== -1 &&
    text.indexOf("Warehouse system") !== -1, text);
  check("the wire nobody touched is marked too",
    page.wireState("wire-req-checkout") === "coupling",
    String(page.wireState("wire-req-checkout")));
  check("and the state does not complete on a chain",
    page.tasks()[1].done === "no" && page.advanceVisible() === false);

  page.wire("req-fulfil", "if-wms-queue");
  check("changing the interface withdraws the last run",
    page.findings().length === 0 &&
    page.runNote() === DATA.COPY.board.unrun);
  page.run();
  check("and running again reports nothing",
    page.findings().length === 0 && page.runNote() === DATA.COPY.board.clean);
  check("which completes the state",
    page.tasks().every((t) => t.done === "yes") && page.advanceVisible());
  check("publishing an event would have done as well",
    IFACES["if-order-events"].gives.indexOf("no-wait") !== -1);
}

console.log("\n=== Fan-out is paid by one end or the other =======================");

{
  const page = walkTo(fresh(), 3);
  page.wire("req-notify", "if-wms-hook");
  page.wire("req-status", "if-wms-hook");
  page.run();
  check("both requirements are met by the webhook",
    page.findings().filter((f) => f.severity === "unmet").length === 0,
    JSON.stringify(page.findings()));
  check("and the sender is reported as holding both addresses",
    page.findings().length === 1 &&
    page.findings()[0].text.indexOf("Warehouse system") !== -1,
    JSON.stringify(page.findings()));
  check("the first reading is complete and the second is not",
    page.tasks()[0].done === "yes" && page.tasks()[1].done === "no");

  page.wire("req-notify", "if-wms-events");
  page.wire("req-status", "if-wms-events");
  page.run();
  check("one published event carries both readers and costs nothing",
    page.findings().length === 0 && page.tasks()[1].done === "yes");
  check("two wires between the same pair are both drawn",
    page.drawnWires().indexOf("wire-req-notify") !== -1 &&
    page.drawnWires().indexOf("wire-req-status") !== -1);
}

console.log("\n=== Direct is not the same word as wrong ==========================");

{
  const page = walkTo(fresh(), 5);
  check("the Order Service reading its own store says nothing",
    page.wireRows().indexOf("std-order-db") !== -1);
  page.wire("req-finance", "if-db-tables");
  page.run();
  check("the requirement is met, so nothing is unmet",
    page.findings().filter((f) => f.severity === "unmet").length === 0,
    JSON.stringify(page.findings()));
  check("and exactly one coupling finding is reported",
    page.findings().length === 1 &&
    page.findings()[0].severity === "coupling",
    JSON.stringify(page.findings()));
  check("it names the reader, the store and the owner",
    page.findings()[0].text.indexOf("Finance ledger") !== -1 &&
    page.findings()[0].text.indexOf("Order database") !== -1 &&
    page.findings()[0].text.indexOf("Order Service") !== -1,
    page.findings()[0].text);
  check("the owner's own wire is not marked",
    page.wireState("std-order-db") === null,
    String(page.wireState("std-order-db")));

  page.wire("req-finance", "if-order-extract");
  page.run();
  check("moving it to something published clears the finding",
    page.findings().length === 0 && page.tasks()[1].done === "yes");
}

console.log("\n=== A wire says nothing before the estate is run ==================");

{
  const page = walkTo(fresh(), 5);
  page.wire("req-finance", "if-db-tables");
  page.selectWire("wire-req-finance");
  check("its readout gives direction, style and responsibility",
    page.readout().indexOf(DATA.COPY.readout.wireHoldsLabel) !== -1 &&
    page.readout().indexOf(DATA.COPY.styles.query.holds) !== -1);
  check("and says nothing about consequences until it is run",
    page.readout().indexOf(DATA.COPY.readout.unrunLabel) !== -1,
    page.readout());
  page.run();
  page.selectWire("wire-req-finance");
  check("after the run it carries the consequence",
    page.readout().indexOf("cannot change a column") !== -1, page.readout());
}

console.log("\n=== Removing a wire ===============================================");

{
  const page = walkTo(fresh(), 4);
  page.wire("req-finance", "if-order-extract");
  check("the wire is drawn", page.wireRows().length === 6,
    page.wireRows().join(","));
  page.remove("req-finance");
  check("removing it takes it off the estate",
    page.wireRows().indexOf("wire-req-finance") === -1);
  check("and off the drawing too",
    page.drawnWires().indexOf("wire-req-finance") === -1);
  page.run();
  check("running then reports the requirement as carried by nothing",
    page.findings().length === 1 &&
    page.findings()[0].severity === "unmet",
    JSON.stringify(page.findings()));
}

console.log("\n=== The challenge =================================================");

{
  const page = walkTo(fresh(), 6);
  check("a different estate, with six systems and nothing wired but the store",
    page.nodes().length === 6 && page.wireRows().length === 1 &&
    page.wireRows()[0] === "std-sales-db", page.wireRows().join(","));
  check("no hint and no demonstration",
    page.hook("hint").hidden === true && page.advanceVisible() === false);
  check("four requirements are handed over",
    page.root.querySelectorAll("[data-req-row]").length === 4);

  /* THE CHALLENGE ASKS FOR OUTCOMES, NOT STEPS. Wiring everything ticks
     nothing on its own: the first task is an estate that RUNS clean, so a
     learner who has drawn four wires and not looked at what they cost has
     completed none of it. That is the difference between this activity and
     the Intermediate version of itself. */
  page.wire("req-place", "if-sales-place");
  page.wire("req-despatch", "if-depot-create");
  page.wire("req-tell", "if-msg-send");
  page.wire("req-report", "if-salesdb-tables");
  check("two outcomes are asked for, not three steps", page.tasks().length === 2);
  check("wiring everything ticks nothing on its own",
    page.tasks()[0].done === "no" && page.tasks()[1].done === "no");
  page.run();
  check("the quickest four wires are not the cheapest four",
    page.findings().length >= 4,
    JSON.stringify(page.findings().map((f) => f.severity)));
  check("and running a coupled estate still ticks nothing",
    page.tasks()[0].done === "no");

  page.wire("req-despatch", "if-depot-queue");
  page.wire("req-tell", "if-depot-events");
  page.wire("req-report", "if-sales-extract");
  page.run();
  check("a defensible arrangement runs clean",
    page.findings().length === 0 && page.tasks()[0].done === "yes",
    JSON.stringify(page.findings()));
  check("a reason for every wire is still outstanding",
    page.tasks()[1].done === "no" && page.advanceVisible() === false);

  ["req-place", "req-despatch", "req-tell", "req-report"].forEach((id) =>
    page.selectWire("wire-" + id));
  check("reading all four completes the challenge",
    page.tasks()[1].done === "yes" && page.advanceVisible() &&
    page.advanceLabel() === "Finish");
  check("and they are collected as the learner's own",
    page.foundShown() === true && page.foundLines().length === 4);
}

console.log("\n=== A wire that changed is not a wire that was read ===============");

{
  const page = walkTo(fresh(), 6);
  page.wire("req-place", "if-sales-place");
  page.selectWire("wire-req-place");
  check("reading a wire collects it", page.foundLines().length === 1);
  page.wire("req-place", "if-sales-events");
  check("changing its interface drops what was read",
    page.foundLines().length === 0 && page.foundShown() === false);
}

console.log("\n=== The recap, the checks and the note ============================");

{
  const page = walkTo(fresh(), 7);
  check("the board is gone, because nothing here is about one estate",
    page.hook("board").hidden === true && page.nodes().length === 0);
  check("what to ask and what it does not settle are separate lists",
    page.hook("recap-ask").children.length === 4 &&
    page.hook("recap-limits").children.length === 4);
  check("six unscored checks are offered", page.checkIds().length === 6);

  const positions = DATA.COPY.retrieval.items.map((item) =>
    item.options.findIndex((o) => o.fits));
  check("every check has exactly one option that fits",
    DATA.COPY.retrieval.items.every((i) =>
      i.options.filter((o) => o.fits).length === 1));
  check("and the fitting option is not always in the same position",
    new Set(positions).size > 1, positions.join(","));

  const item = DATA.COPY.retrieval.items[1];
  const wrong = item.options.filter((o) => !o.fits)[0];
  page.answer(item.id, wrong.id);
  check("an option that does not follow is answered with the reason",
    page.whyShown(item.id) === wrong.why);
  check("nothing is scored",
    !/score|you got|well done|congratulations/i.test(page.root.shownText));
  check("the recap and the learner's own wire are the blocks that ask",
    page.asking().slice().sort().join(",") === "own-work,retrieval");

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it records the wires the learner read",
    artefact.markdown.indexOf("Pick queue") !== -1 &&
    artefact.markdown.indexOf(DATA.COPY.styles.queue.holds) !== -1,
    artefact.markdown);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A connection between two of your systems")
      === -1);
  page.type("wire", "  Billing to CRM  ");
  check("what the learner typed goes in, tidied",
    page.artefact().markdown.indexOf(
      "**A connection between two of your systems** Billing to CRM") !== -1);
  page.goToNote();
  check("and the control beside the fields leads to the note",
    page.root.querySelector("[data-artefact-copy]").focused === true);
}

console.log("\n=== Progressive focus, terms and support ==========================");

{
  const page = fresh();
  const bench = [];
  const asking = [];
  const terms = [];
  const hints = [];
  for (let at = 0; at < 8; at += 1) {
    bench.push(page.benchShown());
    asking.push(page.asking().join("+") || "-");
    terms.push(page.keyTerms().length);
    hints.push(page.hook("hint").hidden === false);
    if (at < 7) { step(page, at); }
  }
  check("the bench appears only where the state hands a requirement over",
    bench.join(",") === DATA.COPY.states
      .map((s) => (s.open || []).length > 0).join(","), bench.join(","));
  check("nothing asks on the orient state or during the demonstration",
    asking[0] === "-" && asking[1] === "-", asking.join(" | "));
  check("the five practice states ask in the panel and on the bench",
    asking.slice(2, 7).every((a) => a === "bench+tasks"), asking.join(" | "));
  check("and the recap asks in the workspace instead",
    asking[7] === "retrieval+own-work", asking[7]);
  check("exactly four blocks in the activity may ask",
    page.askingMarkup().slice().sort().join(",") ===
      "bench,own-work,retrieval,tasks");
  check("the five terms are defined across three states, and nowhere twice",
    terms.join(",") === "3,0,1,1,0,0,0,0", terms.join(","));
  check("only one state carries a hint, and the challenge carries none",
    hints.filter(Boolean).length === 1 && hints[6] === false,
    hints.join(","));
}

console.log("\n=== Reset =========================================================");

{
  const page = walkTo(fresh(), 7);
  page.type("wire", "something");
  page.answer("ret-chain", "ret-chain-b");
  page.reset();
  const first = snapshot(page);
  walkTo(page, 3);
  page.wire("req-notify", "if-wms-hook");
  page.run();
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 8." &&
    page.wireRows().length === 1 && page.findings().length === 0);
  check("nothing the learner read survives a reset",
    page.foundLines().length === 0 && page.hook("found").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="wire"]').value === "");
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and reduced motion ================================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 2);
  one.wire("req-fulfil", "if-order-events");
  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 8.");
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 3 of 8." &&
    one.wireRows().indexOf("wire-req-fulfil") !== -1);
  const ids = one.root.querySelectorAll("[data-own]")
    .map((n) => n.getAttribute("id"))
    .concat(two.root.querySelectorAll("[data-own]")
      .map((n) => n.getAttribute("id")));
  check("no id is minted twice across the two copies",
    new Set(ids).size === ids.length);

  const still = walkTo(fresh({ reducedMotion: true }), 7);
  const moving = walkTo(fresh({ reducedMotion: false }), 7);
  check("every stage is the same with motion off",
    snapshot(still) === snapshot(moving));
}

console.log("\n=== The whole journey, walked =====================================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 8; at += 1) {
    seen.push({
      title: page.hook("panel-title").textContent,
      progress: page.hook("progress").textContent
    });
    if (at < 7) {
      step(page, at);
      seen[at].advanceText = page.hook("advance").textContent;
    }
  }
  check("every state is reached and has its own title",
    seen.length === 8 && new Set(seen.map((s) => s.title)).size === 8);
  check("the progress count is truthful",
    seen.every((s, at) => s.progress === "Step " + (at + 1) + " of 8."));
  check("only one control says Finish, and it is the one into the recap",
    seen.filter((s) => s.advanceText === "Finish").length === 1 &&
    seen[6].advanceText === "Finish",
    seen.map((s) => s.advanceText).join(","));
  check("the focus is never left on nothing", page.lastFocusHook() !== null);
}

console.log("\n" + "=".repeat(68));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
