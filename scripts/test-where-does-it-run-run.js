/* =========================================================================
   Where does it run? — a headless run of the activity

       node scripts/test-where-does-it-run-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that moving a
     component changes what the day finds, that a placement says nothing about
     its consequences until the day has been run, that the two server-side
     zones are genuinely indistinguishable to the day, or that reset twice
     returns the same page.

     THE FINDINGS ARE DERIVED TWICE. The activity computes them from needs
     against zone capabilities; this file computes them again from the estate
     declaration and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "runtime", "activities",
  "where-does-it-run");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: PLACEMENT_RULES };")();

const ZONES = {};
DATA.COPY.estate.zones.forEach((z) => { ZONES[z.id] = z; });
const COMPONENTS = {};
DATA.COPY.estate.components.forEach((c) => { COMPONENTS[c.id] = c; });

/** The findings an arrangement would produce, derived independently. */
function expectedFindings(placement) {
  const out = [];
  Object.keys(placement).forEach((id) => {
    const zone = ZONES[placement[id]];
    COMPONENTS[id].needs.forEach((need) => {
      if (zone.meets.indexOf(need.tag) === -1) {
        out.push(id + ":" + need.tag);
      }
    });
  });
  return out;
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="where-does-it-run"]');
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

    pieces: () => root.querySelectorAll("[data-piece]")
      .map((n) => n.getAttribute("data-piece")),
    /** Where each component is drawn, read off the board rather than state. */
    placement: () => {
      const out = {};
      root.querySelectorAll("[data-zone-id]").forEach((zone) => {
        zone.querySelectorAll("[data-piece]").forEach((piece) => {
          out[piece.getAttribute("data-piece")] =
            zone.getAttribute("data-zone-id");
        });
      });
      return out;
    },
    tray: () => root.querySelector('[data-hook="tray"]')
      .querySelectorAll("[data-piece]").map((n) => n.getAttribute("data-piece")),
    trayShown: () =>
      root.querySelector('[data-hook="tray-block"]').hidden === false,
    moveControls: () => root.querySelectorAll("[data-move]")
      .map((n) => n.getAttribute("data-move")),
    move: function (componentId, zoneId) {
      const control = root.querySelector(
        '[data-move="' + componentId + ">" + zoneId + '"]');
      if (!control) {
        throw new Error("no move control " + componentId + ">" + zoneId);
      }
      control.click();
    },
    selectPiece: function (id) {
      const card = root.querySelector('[data-piece="' + id + '"]');
      if (!card) { throw new Error("no card for " + id); }
      card.querySelector(".piece__self").click();
    },
    selectZone: function (id) {
      root.querySelector('[data-zone-id="' + id + '"]')
        .querySelector(".zone__self").click();
    },
    run: function () {
      const button = root.querySelector('[data-hook="run"]');
      if (button.hidden) { throw new Error("no run control"); }
      button.click();
    },
    findings: () => root.querySelectorAll("[data-finding]").map((n) => ({
      component: n.getAttribute("data-finding"),
      severity: n.getAttribute("data-severity"),
      text: n.shownText
    })),
    dayNote: () => page.shown("day-note"),

    readout: () => root.querySelector('[data-hook="readout-body"]').shownText,
    readoutShown: () =>
      root.querySelector('[data-hook="readout-body"]').hidden === false,
    tasksShown: () =>
      root.querySelector('[data-hook="tasks"]').hidden === false,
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
    page.move("cmp-api", "zone-server");
    page.run();
    page.advance();
    return;
  }
  if (at === 3) {
    page.move("cmp-worker", "zone-browser");
    page.run();
    page.move("cmp-worker", "zone-server");
    page.run();
    page.advance();
    return;
  }
  if (at === 4) {
    page.move("cmp-store", "zone-server");
    page.run();
    page.advance();
    return;
  }
  if (at === 5) { page.move("cmp-store", "zone-managed"); page.advance(); return; }
  if (at === 6) {
    page.move("cmp-admin", "zone-browser");
    page.move("cmp-pricing", "zone-server");
    page.move("cmp-recon", "zone-managed");
    page.run();
    ["cmp-admin", "cmp-pricing", "cmp-recon"].forEach((id) =>
      page.selectPiece(id));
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
    placement: page.placement(),
    tray: page.tray(),
    trayShown: page.trayShown(),
    moves: page.moveControls(),
    findings: page.findings(),
    dayNote: page.dayNote(),
    readout: page.readout(),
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
    own: ["component", "need", "cost"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== The board before anything is placed ============================");

{
  const page = fresh();
  check("the four components of the first system are on the board",
    page.pieces().length === 4, page.pieces().join(","));
  check("all of them are in the tray, and none in a zone",
    page.tray().length === 4 &&
    Object.keys(page.placement()).length === 0);
  check("three zones are drawn", 
    page.root.querySelectorAll("[data-zone-id]").length === 3);
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("the move controls are absent where the state hands over nothing",
    page.moveControls().length === 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("no task block is on screen yet", page.asking().length === 0);
  check("the day has not been run, and says so",
    page.findings().length === 0 &&
    page.dayNote() === DATA.COPY.board.unrun);
}

console.log("\n=== Needs and capabilities are two lists ===========================");

{
  const page = fresh();
  page.selectPiece("cmp-api");
  check("a component's readout lists what it needs and why",
    DATA.COPY.estate.components
      .filter((c) => c.id === "cmp-api")[0].needs
      .every((need) => page.readout().indexOf(need.why) !== -1),
    page.readout());
  check("and says nothing about consequences before it is placed",
    page.readout().indexOf(DATA.COPY.readout.findingsLabel) === -1);

  page.selectZone("zone-managed");
  check("a zone's readout lists what it can meet",
    ZONES["zone-managed"].meets.every((tag) =>
      page.readout().indexOf(DATA.COPY.needWords[tag]) !== -1),
    page.readout());
  // The guardrail: managed is a split, and both columns are drawn.
  check("and both responsibility columns, neither of them empty",
    ZONES["zone-managed"].youRun.every((line) =>
      page.readout().indexOf(line) !== -1) &&
    ZONES["zone-managed"].theyRun.every((line) =>
      page.readout().indexOf(line) !== -1), page.readout());
  check("the two server-side zones meet exactly the same needs",
    JSON.stringify(ZONES["zone-server"].meets.slice().sort()) ===
      JSON.stringify(ZONES["zone-managed"].meets.slice().sort()));
}

console.log("\n=== The worked placement ===========================================");

{
  const page = fresh();
  page.advance();
  check("nothing is placed before the demonstration",
    Object.keys(page.placement()).length === 0);
  page.advance();
  check("the demonstration placed the check in the browser and ran the day",
    page.placement()["cmp-check"] === "zone-browser" &&
    page.dayNote() === DATA.COPY.board.dayClean, page.dayNote());
  check("it says the activity did it",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  // The correctness point the brief requires.
  check("and the caveat is on screen: a browser check is not a control",
    page.readout().indexOf(COMPONENTS["cmp-check"].caveat) !== -1);
  check("the principle arrives with a route onward",
    page.hook("principle").hidden === false && page.advanceVisible());
}

console.log("\n=== The day, derived twice =========================================");

/* THE CENTRAL PROPERTY: whatever the arrangement, the findings the activity
   reports are the findings the estate implies. */
{
  const arrangements = [
    { "cmp-api": "zone-browser" },
    { "cmp-api": "zone-server" },
    { "cmp-api": "zone-managed" }
  ];
  arrangements.forEach((want) => {
    const page = walkTo(fresh(), 2);
    Object.keys(want).forEach((id) => page.move(id, want[id]));
    page.run();
    const got = page.findings().map((f) => f.component).sort();
    const full = Object.assign({ "cmp-check": "zone-browser" }, want);
    const expected = expectedFindings(full)
      .map((s) => s.split(":")[0]).sort();
    check("the day reports what " + JSON.stringify(want) + " implies",
      JSON.stringify(got) === JSON.stringify(expected),
      got.join(",") + " wanted " + expected.join(","));
  });
}

{
  const page = walkTo(fresh(), 2);
  page.move("cmp-api", "zone-browser");
  page.run();
  check("the browser breaks all three of the API's needs",
    page.findings().length === 3 &&
    page.findings().every((f) => f.severity === "breaks"),
    JSON.stringify(page.findings().map((f) => f.severity)));
  check("and the state does not complete on a broken day",
    page.tasks()[1].done === "no" && page.advanceVisible() === false);

  page.move("cmp-api", "zone-server");
  check("moving it withdraws the last day, because it described another board",
    page.findings().length === 0 &&
    page.dayNote() === DATA.COPY.board.unrun);
  page.run();
  check("and running again reports a clean day",
    page.findings().length === 0 &&
    page.dayNote() === DATA.COPY.board.dayClean);
  check("which completes the state",
    page.tasks().every((t) => t.done === "yes") && page.advanceVisible());
  check("either server-side zone would have done",
    ZONES["zone-managed"].meets.indexOf("secrets") !== -1);
}

console.log("\n=== Work that has to outlive the visit =============================");

{
  const page = walkTo(fresh(), 3);
  page.move("cmp-worker", "zone-browser");
  page.run();
  check("the nightly worker in a browser breaks on lifetime and sharing",
    page.findings().length === 2 &&
    page.findings().every((f) => f.component === "cmp-worker"),
    JSON.stringify(page.findings()));
  check("the finding names the moment that tests it",
    page.findings()[0].text.indexOf(DATA.COPY.board.moments.survives) !== -1,
    page.findings()[0].text);
  check("putting it in the browser completes the first reading",
    page.tasks()[0].done === "yes");
  page.move("cmp-worker", "zone-server");
  page.run();
  check("and moving it clears the day",
    page.findings().length === 0 &&
    page.tasks().every((t) => t.done === "yes"));
}

console.log("\n=== The responsibility split =======================================");

{
  const page = walkTo(fresh(), 5);
  check("the store starts in the zone the team operates",
    page.placement()["cmp-store"] === "zone-server");
  page.move("cmp-store", "zone-managed");
  check("moving it to the managed service completes the reading",
    page.tasks()[0].done === "yes" &&
    page.placement()["cmp-store"] === "zone-managed");
  page.selectZone("zone-managed");
  check("and the zone shows work in both columns",
    ZONES["zone-managed"].youRun.length > 0 &&
    ZONES["zone-managed"].theyRun.length > 0 &&
    page.readout().indexOf(DATA.COPY.readout.zoneYouLabel) !== -1 &&
    page.readout().indexOf(DATA.COPY.readout.zoneThemLabel) !== -1);
  check("the principle says managed is a split, not a subtraction",
    page.shown("principle").indexOf("not a subtraction") !== -1,
    page.shown("principle"));
}

console.log("\n=== The challenge ==================================================");

{
  const page = walkTo(fresh(), 6);
  check("a different system, with three components and nothing placed",
    page.pieces().length === 3 && page.tray().length === 3);
  check("no hint and no demonstration",
    page.hook("hint").hidden === true && page.advanceVisible() === false);

  page.move("cmp-admin", "zone-browser");
  page.move("cmp-pricing", "zone-browser");
  page.move("cmp-recon", "zone-browser");
  check("the tray disappears once everything is placed",
    page.trayShown() === false && page.tasks()[0].done === "yes");
  page.run();
  check("all in the browser breaks five needs",
    page.findings().filter((f) => f.severity === "breaks").length === 5,
    JSON.stringify(page.findings().map((f) => f.component)));

  page.move("cmp-pricing", "zone-server");
  page.move("cmp-recon", "zone-managed");
  page.run();
  check("a defensible arrangement runs clean",
    page.findings().length === 0 && page.tasks()[1].done === "yes");
  check("reading each placement is still outstanding",
    page.tasks()[2].done === "no" && page.advanceVisible() === false);

  ["cmp-admin", "cmp-pricing", "cmp-recon"].forEach((id) =>
    page.selectPiece(id));
  check("reading all three completes the challenge",
    page.tasks()[2].done === "yes" && page.advanceVisible() &&
    page.advanceLabel() === "Finish");
  check("and they are collected as the learner's own",
    page.foundShown() === true && page.foundLines().length === 3);
}

console.log("\n=== The recap, the checks and the note =============================");

{
  const page = walkTo(fresh(), 7);
  check("the board is gone, because nothing here is about one arrangement",
    page.hook("board").hidden === true && page.pieces().length === 0);
  check("what to ask and what it does not settle are separate lists",
    page.hook("recap-ask").children.length === 4 &&
    page.hook("recap-limits").children.length === 4);
  check("four unscored checks are offered", page.checkIds().length === 4);

  const positions = DATA.COPY.retrieval.items.map((item) =>
    item.options.findIndex((o) => o.fits));
  check("every check has exactly one option that fits",
    DATA.COPY.retrieval.items.every((i) =>
      i.options.filter((o) => o.fits).length === 1));
  check("and the fitting option is not always in the same position",
    new Set(positions).size > 1, positions.join(","));

  const first = DATA.COPY.retrieval.items[1];
  const wrong = first.options.filter((o) => !o.fits)[0];
  page.answer(first.id, wrong.id);
  check("an option that does not follow is answered with the reason",
    page.whyShown(first.id) === wrong.why);
  check("nothing is scored",
    !/score|you got|well done|congratulations/i.test(page.root.shownText));
  check("the recap and the learner's own component are the blocks that ask",
    page.asking().slice().sort().join(",") === "own-work,retrieval");

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it records the placements the learner read",
    artefact.markdown.indexOf("Pricing API") !== -1 &&
    artefact.markdown.indexOf(DATA.COPY.board.metWord) !== -1,
    artefact.markdown);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A component you work on") === -1);
  page.type("component", "  Search indexer  ");
  check("what the learner typed goes in, tidied",
    page.artefact().markdown
      .indexOf("**A component you work on** Search indexer") !== -1);
  page.goToNote();
  check("and the control beside the fields leads to the note",
    page.root.querySelector("[data-artefact-copy]").focused === true);
}

console.log("\n=== Progressive focus, terms and support ===========================");

{
  const page = fresh();
  const moves = [];
  const asking = [];
  const terms = [];
  const hints = [];
  for (let at = 0; at < 8; at += 1) {
    moves.push(page.moveControls().length > 0);
    asking.push(page.asking().join("+") || "-");
    terms.push(page.keyTerms().length);
    hints.push(page.hook("hint").hidden === false);
    if (at < 7) { step(page, at); }
  }
  check("the move controls appear only where the state hands a piece over",
    moves.join(",") === DATA.COPY.states
      .map((s) => (s.placeable || []).length > 0).join(","), moves.join(","));
  check("nothing asks on the orient state or during the demonstration",
    asking[0] === "-" && asking[1] === "-", asking.join(" | "));
  check("the five practice states ask in the panel",
    asking.slice(2, 7).every((a) => a === "tasks"), asking.join(" | "));
  check("and the recap asks in the workspace instead",
    asking[7] === "retrieval+own-work", asking[7]);
  check("exactly three blocks in the activity may ask",
    page.askingMarkup().slice().sort().join(",") ===
      "own-work,retrieval,tasks");
  check("the six terms are defined across three states, and nowhere twice",
    terms.join(",") === "3,0,0,0,2,1,0,0", terms.join(","));
  check("only one state carries a hint, and the challenge carries none",
    hints.filter(Boolean).length === 1 && hints[6] === false,
    hints.join(","));
}

console.log("\n=== Reset ==========================================================");

{
  const page = walkTo(fresh(), 7);
  page.type("component", "something");
  page.answer("ret-check", "ret-check-a");
  page.reset();
  const first = snapshot(page);
  walkTo(page, 3);
  page.move("cmp-worker", "zone-managed");
  page.run();
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 8." &&
    Object.keys(page.placement()).length === 0 &&
    page.findings().length === 0);
  check("nothing the learner read survives a reset",
    page.foundLines().length === 0 && page.hook("found").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="component"]').value === "");
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and reduced motion =================================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 2);
  one.move("cmp-api", "zone-managed");
  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 8.");
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 3 of 8." &&
    one.placement()["cmp-api"] === "zone-managed");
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

console.log("\n=== The whole journey, walked ======================================");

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
