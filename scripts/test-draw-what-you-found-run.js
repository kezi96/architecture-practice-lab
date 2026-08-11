/* =========================================================================
   Draw what you found — a headless run of the activity

       node scripts/test-draw-what-you-found-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that a claim's
     classification comes from its source rather than from an authored
     verdict, that the view really is drawn from what the learner filed and
     WHERE they filed it, that no connector crosses a system at either
     column count, that the claims list says everything the drawing says, or
     that reset twice returns the same page.

     THE GEOMETRY IS CHECKED, NOT ASSUMED. Every connector of every estate is
     routed at both column counts and tested against every system's box.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "decisions", "activities",
  "draw-what-you-found");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: VIEW_RULES };")();

const BOARD = DATA.COPY.board;
const BIN = {};
BOARD.bins.forEach((b) => { BIN[b.id] = b; });
const ESTATE = {};
BOARD.estates.forEach((e) => { ESTATE[e.id] = e; });
const CARD = {};
const NODE = {};
const EDGE = {};
BOARD.estates.forEach((estate) => {
  estate.cards.forEach((c) => { CARD[c.id] = c; });
  estate.nodes.forEach((n) => { NODE[n.id] = n; });
  estate.edges.forEach((e) => { EDGE[e.id] = e; });
});

/* --- the classification, derived independently of the activity ----------- */

const FROM_ORIGIN = {
  checked: "fact",
  remembered: "assumption",
  chosen: "decision",
  unknown: "open"
};

function binFor(origin) {
  return BOARD.bins.filter((b) => b.origin === origin)[0].id;
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="draw-what-you-found"]');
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
  const windowStub = {
    document: document,
    console: console,
    addEventListener: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {}
  };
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

    binsShown: () => root.querySelectorAll("[data-bin]")
      .map((n) => n.getAttribute("data-bin")),
    readBin: function (id) {
      root.querySelector('[data-bin="' + id + '"]')
        .querySelector(".bin__self").click();
    },
    holding: (id) => root.querySelector('[data-holding="' + id + '"]')
      .querySelectorAll("[data-card]").map((n) => n.getAttribute("data-card")),

    cards: () => root.querySelectorAll("[data-card]")
      .map((n) => n.getAttribute("data-card")),
    cardStatus: (id) => root.querySelector('[data-card="' + id + '"]')
      .getAttribute("data-status"),
    cardSound: (id) => root.querySelector('[data-card="' + id + '"]')
      .getAttribute("data-sound"),
    selectCard: function (id) {
      root.querySelector('[data-card="' + id + '"]')
        .querySelector(".card__self").click();
    },
    file: function (cardId, binId) {
      const control = root.querySelector(
        '[data-file="' + cardId + ">" + binId + '"]');
      if (!control) {
        throw new Error("no control " + cardId + ">" + binId);
      }
      control.click();
    },
    fileOptions: () => root.querySelectorAll("[data-file]")
      .map((n) => n.getAttribute("data-file")),
    trayShown: () => root.querySelector('[data-hook="tray"]').hidden === false,
    trayCards: () => root.querySelector('[data-hook="tray-list"]')
      .querySelectorAll("[data-card]").map((n) => n.getAttribute("data-card")),

    nodesDrawn: () => root.querySelectorAll("[data-node]")
      .map((n) => n.getAttribute("data-node")),
    edgesDrawn: () => root.querySelectorAll("[data-edge]")
      .map((n) => n.getAttribute("data-edge")),
    edgeStatus: (id) => root.querySelector('[data-edge="' + id + '"]')
      .getAttribute("data-status"),
    viewEmpty: () => root.querySelector('[data-hook="view"]')
      .getAttribute("data-empty") === "yes",
    claims: () => root.querySelectorAll("[data-claim]").map((n) => ({
      edge: n.getAttribute("data-claim"),
      status: n.getAttribute("data-status"),
      number: n.querySelector(".claim__number").textContent,
      text: n.querySelector(".claim__text").textContent
    })),
    selectClaim: function (edgeId) {
      root.querySelector('[data-claim="' + edgeId + '"]')
        .querySelector(".claim__self").click();
    },

    readout: () => root.querySelector('[data-hook="readout-body"]').shownText,
    readoutShown: () =>
      root.querySelector('[data-hook="readout-body"]').hidden === false,
    tasks: () => root.querySelectorAll(".task").map((n) => ({
      id: n.getAttribute("data-task"),
      text: n.querySelector(".task__text").textContent,
      state: n.querySelector(".task__state").textContent,
      done: n.getAttribute("data-done")
    })),
    keyTerms: () => root.querySelectorAll(".key-terms__pair")
      .map((n) => n.querySelector("DT").textContent),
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
    checkIds: () => root.querySelectorAll(".check")
      .map((n) => n.getAttribute("data-check")),
    answer: function (item, option) {
      root.querySelector('[data-check="' + item + '"]')
        .querySelector('[data-option="' + option + '"]').click();
    },
    foundLines: () => root.querySelector('[data-hook="found-list"]')
      .children.map((n) => n.textContent),
    feedback: () => page.shown("feedback"),
    type: function (id, value) {
      const input = root.querySelector('[data-own="' + id + '"]');
      input.value = value;
      input.dispatch("input");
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

/** File every note this state offers where its own source puts it. */
function fileAllSoundly(page, ids) {
  ids.forEach((id) => page.file(id, binFor(CARD[id].origin)));
}

/** The intended route through the seven states. */
function step(page, at) {
  const offer = DATA.COPY.states[at].offer || [];
  if (at === 0) {
    (DATA.COPY.states[0].bins || []).forEach((b) => page.readBin(b));
    page.advance();
    return;
  }
  if (at === 1) { page.advance(); page.advance(); page.advance(); return; }
  fileAllSoundly(page, offer);
  page.advance();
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
    question: page.shown("question-text"),
    bins: page.binsShown(),
    binHolds: page.binsShown().map((b) => b + ":" + page.holding(b).join("+")),
    tray: page.trayShown() ? page.trayCards() : [],
    files: page.fileOptions(),
    nodes: page.nodesDrawn(),
    edges: page.edgesDrawn(),
    claims: page.claims(),
    viewEmpty: page.viewEmpty(),
    readout: page.readout(),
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
    own: ["question", "assumption", "decision"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The board, before anything is filed =========================");

{
  const page = fresh();
  check("three bins are on the board, and the fourth is not yet",
    page.binsShown().join(",") === "bin-fact,bin-assumption,bin-decision",
    page.binsShown().join(","));
  check("the question the view answers is stated first",
    page.shown("question-text").length > 0);
  check("the view is empty and says so",
    page.viewEmpty() && page.nodesDrawn().length === 0 &&
    page.edgesDrawn().length === 0);
  check("and so is the claims list", page.claims().length === 0);
  check("nothing is in the tray on the first step",
    page.trayShown() === false && page.fileOptions().length === 0);
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  page.readBin("bin-assumption");
  check("a bin says what goes in it, and how many it holds",
    page.readout().indexOf("Nothing filed here yet") !== -1, page.readout());
  check("reading one bin does not finish the step",
    page.tasks()[0].done === "no");
  page.readBin("bin-fact");
  page.readBin("bin-decision");
  check("reading all three does", page.tasks()[0].done === "yes");
}

console.log("\n=== What a claim is comes from where it came from ===============");

/* THE CENTRAL PROPERTY: no card declares what it is. For every card of every
   estate, the classification the page derives must equal the one this file
   derives from the origin alone. */

{
  const page = fresh();
  const theirs = page.root.aplCardClass;
  const wrong = [];
  let checked = 0;
  BOARD.estates.forEach((estate) => {
    estate.cards.forEach((c) => {
      checked += 1;
      if (theirs(c.id) !== FROM_ORIGIN[c.origin]) {
        wrong.push(c.id + ": " + theirs(c.id) + " != " + FROM_ORIGIN[c.origin]);
      }
    });
  });
  check("every note classifies from its origin and nothing else",
    wrong.length === 0 && checked >= 10,
    wrong.join(" ; ") + " (" + checked + " checked)");
  check("no card declares a classification of its own",
    BOARD.estates.every((e) => e.cards.every((c) =>
      c.kind === undefined && c.status === undefined &&
      c.correct === undefined)));
  check("every bin claims exactly one of the four",
    new Set(BOARD.bins.map((b) => b.origin)).size === 4);
}

console.log("\n=== The view is drawn from where the LEARNER filed it ===========");

{
  const page = walkTo(fresh(), 2);
  check("the two worked notes are already filed",
    page.holding("bin-fact").join(",") === "card-portal" &&
    page.holding("bin-assumption").join(",") === "card-reporting");
  check("and the view carries their two connections",
    page.edgesDrawn().length === 2 && page.claims().length === 2);
  check("one solid and one dashed, and the words say which",
    page.edgeStatus("edge-portal-orders") === "fact" &&
    page.edgeStatus("edge-warehouse-reporting") === "assumption");
  check("the claims list says what each connection is drawn as",
    page.claims()[0].text.indexOf("Fact") !== -1 &&
    page.claims()[1].text.indexOf("Assumption") !== -1,
    JSON.stringify(page.claims()));

  // A remembered claim put in the fact bin really does draw a solid line.
  page.file("card-payments", "bin-assumption");
  check("filing a checked note as an assumption draws it dashed",
    page.edgeStatus("edge-orders-payments") === "assumption");
  check("and the panel says which source will not hold it up",
    page.feedback().indexOf("can be opened today") !== -1, page.feedback());
  check("the card is marked as not holding, in words on the readout",
    page.cardSound("card-payments") === "no");
  page.file("card-payments", "bin-fact");
  check("moving it draws it solid",
    page.edgeStatus("edge-orders-payments") === "fact" &&
    page.cardSound("card-payments") === "yes");
  check("and the panel explains what a solid line promises",
    page.feedback().indexOf("open the source") !== -1, page.feedback());
}

console.log("\n=== A checked fact that puts nothing on the view ================");

{
  const page = walkTo(fresh(), 2);
  const before = page.edgesDrawn().length;
  page.file("card-contract", "bin-fact");
  check("filing the constraint adds no connection",
    page.edgesDrawn().length === before);
  check("and the card says so in words rather than looking unfiled",
    page.root.querySelector('[data-card="card-contract"]')
      .querySelector(".card__status").textContent
      .indexOf("nothing on the view") !== -1);
  check("the readout says it belongs in the note beside the view",
    page.readout().indexOf("belongs in the note") !== -1, page.readout());
}

console.log("\n=== Every mismatch explains itself, and none is authored ========");

{
  const page = walkTo(fresh(), 2);
  const seen = new Set();
  const missing = [];
  ["card-payments", "card-warehouse", "card-contract"].forEach((id) => {
    BOARD.bins.slice(0, 3).forEach((bin) => {
      page.file(id, bin.id);
      const said = page.feedback();
      if (!said || said.length < 20) { missing.push(id + ">" + bin.id); }
      seen.add(said);
    });
  });
  check("every filing on this step produces its own explanation",
    missing.length === 0, missing.join(","));
  check("and the explanations are not all the same sentence",
    seen.size >= 4, String(seen.size));
  check("no sentence in copy is written against a card id",
    JSON.stringify(DATA.COPY.mismatch).indexOf("card-") === -1);
}

console.log("\n=== The open question, and the decision =========================");

{
  const page = walkTo(fresh(), 3);
  check("a fourth bin opens on the step that introduces it",
    page.binsShown().length === 4 &&
    page.binsShown()[3] === "bin-open");
  page.file("card-direct", "bin-assumption");
  check("calling an unanswered question an assumption is explained",
    page.feedback().indexOf("no answer at all") !== -1, page.feedback());
  page.file("card-direct", "bin-open");
  check("filing it as an open question draws it on the view",
    page.edgeStatus("edge-portal-payments") === "open");
  check("and the claims list says Not known in words",
    page.claims().filter((c) => c.text.indexOf("Not known") !== -1).length === 1,
    JSON.stringify(page.claims()));

  page.advance();
  page.file("card-decision", "bin-fact");
  check("calling a decision a fact is explained by its not being built",
    page.feedback().indexOf("has not been built") !== -1, page.feedback());
  page.file("card-decision", "bin-decision");
  check("filed as a decision it is drawn as decided and not built",
    page.edgeStatus("edge-orders-reporting") === "decision" &&
    page.claims().filter((c) =>
      c.text.indexOf("Decided, not built") !== -1).length === 1);
  check("and the connection it replaces is still on the view",
    page.edgesDrawn().indexOf("edge-warehouse-reporting") !== -1);
}

console.log("\n=== No connector crosses a system, at either column count =======");

/* THE GEOMETRY, CHECKED RATHER THAN ASSUMED. Every connector of every estate
   is routed at both column counts and tested against every system's box. */

{
  const page = fresh();
  const route = page.root.aplRoute;
  const grid = page.root.aplGrid;
  const crossings = [];
  let routed = 0;

  function segments(points) {
    const out = [];
    for (let at = 1; at < points.length; at += 1) {
      out.push([points[at - 1], points[at]]);
    }
    return out;
  }

  /* A segment may touch the box it leaves or arrives at; it may not pass
     through any other. */
  function crosses(seg, box) {
    const lowX = Math.min(seg[0].x, seg[1].x);
    const highX = Math.max(seg[0].x, seg[1].x);
    const lowY = Math.min(seg[0].y, seg[1].y);
    const highY = Math.max(seg[0].y, seg[1].y);
    return lowX < box.x + grid.NODE_W && highX > box.x &&
      lowY < box.y + grid.NODE_H && highY > box.y;
  }

  BOARD.estates.forEach((estate) => {
    [true, false].forEach((wide) => {
      const nodes = estate.nodes;
      const count = estate.edges.length;
      const boxes = {};
      nodes.forEach((n, at) => {
        boxes[n.id] = wide
          ? { x: grid.PAD + n.col * (grid.NODE_W + grid.GUTTER_X),
              y: grid.PAD + n.row * (grid.NODE_H + grid.GUTTER_Y) }
          : { x: grid.PAD + count * grid.LANE + 6,
              y: grid.PAD + at * (grid.NODE_H + grid.GUTTER_Y) };
      });
      estate.edges.forEach((edge, at) => {
        routed += 1;
        const points = route(edge.from, edge.to, nodes, count, wide, at + 1);
        segments(points).forEach((seg) => {
          nodes.forEach((n) => {
            if (n.id === edge.from || n.id === edge.to) { return; }
            if (crosses(seg, boxes[n.id])) {
              crossings.push(edge.id + "/" + n.id +
                (wide ? " (two columns)" : " (one column)"));
            }
          });
        });
      });
    });
  });

  check("every connector is routed at both column counts",
    routed === (BOARD.estates.reduce((n, e) => n + e.edges.length, 0)) * 2,
    String(routed));
  check("and none of them passes through a system it does not join",
    crossings.length === 0, crossings.join(" ; "));
  check("every segment is axis-aligned",
    BOARD.estates.every((estate) => [true, false].every((wide) =>
      estate.edges.every((edge, at) => {
        const points = route(edge.from, edge.to, estate.nodes,
          estate.edges.length, wide, at + 1);
        return segments(points).every((s) =>
          s[0].x === s[1].x || s[0].y === s[1].y);
      }))));
}

console.log("\n=== The claims list says everything the drawing says ============");

{
  const page = walkTo(fresh(), 5);
  fileAllSoundly(page, DATA.COPY.states[5].offer);
  const drawn = page.edgesDrawn();
  const listed = page.claims();
  check("one row for every connector, in the same order",
    listed.map((c) => c.edge).join(",") === drawn.join(","),
    listed.map((c) => c.edge).join(",") + " / " + drawn.join(","));
  check("every connector's number is on its row",
    listed.every((c, at) => c.number === String(at + 1)));
  check("every row names both systems and what the connection is",
    listed.every((c) => c.text.indexOf("→") !== -1 && c.text.length > 30),
    JSON.stringify(listed));
  check("every row says in words what its line style means",
    listed.every((c) => Object.keys(DATA.COPY.statuses)
      .some((k) => c.text.indexOf(DATA.COPY.statuses[k]) !== -1)));
  check("selecting a row selects the connector it belongs to",
    (function () {
      page.selectClaim(listed[0].edge);
      return page.root.querySelector('[data-edge="' + listed[0].edge + '"]')
        .getAttribute("data-mark") === "learner";
    })());
  check("and the readout says what it rests on",
    page.readout().indexOf("Resting on") !== -1, page.readout());
}

console.log("\n=== The challenge, with no worked example and no hint ===========");

{
  const page = walkTo(fresh(), 5);
  check("a different estate, with an empty view",
    page.viewEmpty() && page.shown("question-text").indexOf("payroll") !== -1);
  check("four notes are in the tray", page.trayCards().length === 4);
  check("no hint is offered", page.shown("hint") === "");
  fileAllSoundly(page, DATA.COPY.states[5].offer);
  check("filing all four completes both tasks",
    page.tasks().every((t) => t.done === "yes"), JSON.stringify(page.tasks()));
  check("and three connections are on the view, one of them not built",
    page.edgesDrawn().length === 3 &&
    page.edgeStatus("edge-payroll-identity") === "decision");
  check("the principle is named only afterwards",
    page.hook("principle").hidden === false);
}

console.log("\n=== Nothing the learner did not do is recorded ==================");

{
  const page = walkTo(fresh(), 2);
  check("the two worked notes are not in the learner's note",
    page.hook("found").hidden === true, JSON.stringify(page.foundLines()));
  page.file("card-payments", "bin-assumption");
  check("a note filed where its source does not put it is not recorded",
    page.hook("found").hidden === true, JSON.stringify(page.foundLines()));
  page.file("card-payments", "bin-fact");
  check("filing it soundly records the claim",
    page.foundLines().length === 1 &&
    page.foundLines()[0].indexOf("Fact") !== -1,
    JSON.stringify(page.foundLines()));
}

console.log("\n=== The recap, the checks and the note ==========================");

{
  const page = walkTo(fresh(), 5);
  fileAllSoundly(page, DATA.COPY.states[5].offer);
  page.advance();
  check("the board is gone and the recap is on screen",
    page.hook("board").hidden === true && page.hook("recap").hidden === false);
  check("four retrieval items, in the authored order",
    page.checkIds().join(",") ===
      DATA.COPY.retrieval.items.map((i) => i.id).join(","));
  check("the note is ready only now",
    page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "ready");

  const built = page.artefact();
  check("the note carries the claims the learner put on a view",
    built.ready === true && built.markdown.indexOf("SAML") !== -1);
  check("and the constraint that was kept off one",
    built.markdown.indexOf("50 MB") !== -1);
  check("and not the notes that were filed in the worked example",
    built.markdown.indexOf("HTTPS, synchronous") === -1, built.markdown);

  page.type("question", "How does a claim reach the insurer?");
  const after = page.artefact();
  check("a written line reaches the note",
    after.markdown.indexOf("reach the insurer") !== -1);
  check("and a blank one is dropped",
    after.markdown.indexOf("One decision on it") === -1);
  check("the note says four line styles are not a standard",
    after.markdown.indexOf("not a modelling standard") !== -1);
}

console.log("\n=== Progressive focus, terms and support ========================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 7; at += 1) {
    seen.push({
      terms: page.keyTerms().slice(),
      asking: page.asking().slice(),
      hint: page.shown("hint"),
      bins: page.binsShown().length
    });
    if (at < 6) { step(page, at); }
  }
  const allTerms = seen.reduce((all, s) => all.concat(s.terms), []);
  check("every term is introduced on exactly one step",
    allTerms.length === new Set(allTerms).size, allTerms.join(","));
  check("and all five are introduced somewhere",
    allTerms.length === Object.keys(DATA.COPY.glossary).length,
    allTerms.join(","));
  check("the hint is on the first step the learner works and nowhere else",
    seen.filter((s) => s.hint.length > 0).length === 1 &&
    seen[2].hint.length > 0);
  check("the fourth bin appears only once it is needed",
    seen.slice(0, 3).every((s) => s.bins === 3) &&
    seen.slice(3, 6).every((s) => s.bins === 4),
    JSON.stringify(seen.map((s) => s.bins)));
  check("the worked step asks for nothing",
    seen[1].asking.length === 0, JSON.stringify(seen[1].asking));
}

console.log("\n=== Reset ======================================================");

{
  const page = fresh();
  const first = snapshot(page);
  walkTo(page, 6);
  page.type("question", "something");
  page.answer("ret-source", "ret-source-b");
  page.reset();
  const second = snapshot(page);
  if (first !== second) {
    const a = JSON.parse(first);
    const b = JSON.parse(second);
    Object.keys(a).forEach((k) => {
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
        console.log("        differs: " + k + "\n          was " +
          JSON.stringify(a[k]) + "\n          now " + JSON.stringify(b[k]));
      }
    });
  }
  check("reset returns the opening state exactly", first === second);
  walkTo(page, 6);
  page.reset();
  check("and does it a second time", snapshot(page) === first);
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and no timer ===================================");

{
  const one = makeInstance("apl1", { reducedMotion: false });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 3);
  check("one copy moving does not move the other",
    two.hook("panel-title").textContent === DATA.COPY.states[0].title &&
    one.hook("panel-title").textContent === DATA.COPY.states[3].title);
  const ids = one.root.querySelectorAll("INPUT").map((n) => n.id)
    .filter(Boolean);
  const otherIds = two.root.querySelectorAll("INPUT").map((n) => n.id)
    .filter(Boolean);
  check("ids the activity mints carry their own namespace",
    ids.length > 0 && ids.every((id) => id.indexOf("apl1-") === 0) &&
    otherIds.every((id) => id.indexOf("apl2-") === 0), ids.join(","));
  const code = BEHAVIOUR.replace(/\/\*[\s\S]*?\*\//g, "");
  check("the only timer is the one the layout needs when the box changes",
    code.indexOf("setInterval") === -1 &&
    code.split("setTimeout").length - 1 === 1);
}

console.log("\n=== The whole journey, walked ==================================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 7; at += 1) {
    seen.push({
      title: page.hook("panel-title").textContent,
      progress: page.hook("progress").textContent
    });
    if (at < 6) {
      step(page, at);
      seen[at].advanceText = page.hook("advance").textContent;
    }
  }
  check("every state is reached and has its own title",
    seen.length === 7 && new Set(seen.map((s) => s.title)).size === 7);
  check("the progress count is truthful",
    seen.every((s, at) => s.progress === "Step " + (at + 1) + " of 7."));
  check("only one control says Finish, and it is the one into the recap",
    seen.filter((s) => s.advanceText === "Finish").length === 1 &&
    seen[5].advanceText === "Finish",
    seen.map((s) => s.advanceText).join(","));
  check("the focus is never left on nothing", page.lastFocusHook() !== null);
  check("every announcement is a sentence with something in it",
    page.announcements.length > 10 &&
    page.announcements.every((a) => a.trim().length > 0),
    String(page.announcements.length));
}

console.log("\n" + "=".repeat(64));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
