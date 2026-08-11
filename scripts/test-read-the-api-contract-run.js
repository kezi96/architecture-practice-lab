/* =========================================================================
   Read the API contract — a headless run of the activity

       node scripts/test-read-the-api-contract-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that the answer to
     a request is derived from what was included rather than authored, that
     every one of the eighteen consumer-against-change verdicts is computed,
     that selecting a contract field marks the matching line of the
     exchange, or that reset twice returns the same page.

     THE VERDICTS ARE DERIVED TWICE. The activity derives them to draw the
     page; this file derives them again from the declaration, for every
     consumer against every change, and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "integration", "activities",
  "read-the-api-contract");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: CONTRACT_RULES };")();

const API = DATA.COPY.contract;
const FIELD = {};
API.fields.forEach((f) => { FIELD[f.id] = f; });
const OP = {};
API.operations.forEach((o) => { OP[o.id] = o; });
const CONSUMER = {};
API.consumers.forEach((c) => { CONSUMER[c.id] = c; });
const CHANGE = {};
API.changes.forEach((c) => { CHANGE[c.id] = c; });

/* --- the rules, derived independently of the activity -------------------- */

function reaches(consumer, change) {
  const op = OP[consumer.uses];
  return op.request.indexOf(change.target) !== -1 ||
    op.response.indexOf(change.target) !== -1;
}

function survives(consumer, change) {
  if (!reaches(consumer, change)) { return true; }
  if (change.kind === "addOptionalResponse" ||
      change.kind === "addOptionalRequest") {
    return true;
  }
  if (change.kind === "makeRequiredRequest") {
    return consumer.sends.indexOf(change.target) !== -1;
  }
  if (change.kind === "renameRequest") {
    return consumer.sends.indexOf(change.target) === -1;
  }
  return consumer.reads.indexOf(change.target) === -1;
}

const CAUSE_CLASS = { nobody: "2xx", caller: "4xx", owner: "5xx" };

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="read-the-api-contract"]');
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

    ops: () => root.querySelectorAll("[data-op]")
      .map((n) => n.getAttribute("data-op")),
    currentOp: () => root.querySelectorAll("[data-op]")
      .filter((n) => n.getAttribute("data-current") === "yes")
      .map((n) => n.getAttribute("data-op"))[0] || null,
    selectOp: function (id) {
      root.querySelector('[data-op="' + id + '"]')
        .querySelector(".op__self").click();
    },

    fields: () => root.querySelectorAll("[data-field]")
      .map((n) => n.getAttribute("data-field")),
    fieldSide: (id) => root.querySelector('[data-field="' + id + '"]')
      .getAttribute("data-side"),
    selectField: function (id) {
      root.querySelector('[data-field="' + id + '"]')
        .querySelector(".field__self").click();
    },
    includeControls: () => root.querySelectorAll("[data-include]")
      .map((n) => n.getAttribute("data-include")),
    toggle: function (id) {
      const control = root.querySelector('[data-include="' + id + '"]');
      if (!control) { throw new Error("no include control " + id); }
      control.click();
    },
    included: () => root.querySelectorAll("[data-include]")
      .filter((n) => n.getAttribute("aria-pressed") === "true")
      .map((n) => n.getAttribute("data-include")),

    wire: () => root.querySelectorAll("[data-wire]")
      .map((n) => n.getAttribute("data-wire")),
    markedWire: () => root.querySelectorAll("[data-wire]")
      .filter((n) => n.getAttribute("data-mark"))
      .map((n) => n.getAttribute("data-wire")),
    status: () => page.shown("exchange-status"),
    statusOk: () => root.querySelector('[data-hook="exchange-status"]')
      .getAttribute("data-ok"),
    responseLines: () => root.querySelector('[data-hook="wire-response"]')
      .querySelectorAll("[data-wire]").map((n) => n.getAttribute("data-wire")),
    requestLines: () => root.querySelector('[data-hook="wire-request"]')
      .querySelectorAll("[data-wire]").map((n) => n.getAttribute("data-wire")),

    consumers: () => root.querySelectorAll("[data-consumer]")
      .map((n) => n.getAttribute("data-consumer")),
    verdict: (id) => root.querySelector('[data-consumer="' + id + '"]')
      .getAttribute("data-verdict"),
    verdictWord: (id) => root.querySelector('[data-consumer="' + id + '"]')
      .querySelector(".consumer__verdict").textContent,
    selectConsumer: function (id) {
      root.querySelector('[data-consumer="' + id + '"]')
        .querySelector(".consumer__self").click();
    },

    changes: () => root.querySelectorAll("[data-change]")
      .map((n) => n.getAttribute("data-change")),
    apply: function (id) {
      const control = root.querySelector('[data-apply="' + id + '"]');
      if (!control) { throw new Error("no apply control " + id); }
      control.click();
    },
    applied: () => root.querySelectorAll("[data-change]")
      .filter((n) => n.getAttribute("data-applied") === "yes")
      .map((n) => n.getAttribute("data-change"))[0] || null,
    changesShown: () =>
      root.querySelector('[data-hook="changes"]').hidden === false,

    situations: () => root.querySelectorAll("[data-situation]")
      .map((n) => n.getAttribute("data-situation")),
    pickClass: function (situationId, classId) {
      root.querySelector('[data-class="' + situationId + ">" + classId + '"]')
        .click();
    },
    situationWhy: (id) => {
      const why = root.querySelector('[data-situation="' + id + '"]')
        .querySelector("[data-why]");
      return why.hidden ? "" : why.textContent;
    },
    situationsShown: () =>
      root.querySelector('[data-hook="situations"]').hidden === false,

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

/** The intended route through the seven states. */
function step(page, at) {
  if (at === 0) {
    page.selectOp("op-get");
    page.selectField("fld-orderId-path");
    page.selectField("fld-status");
    page.advance();
    return;
  }
  if (at === 1) { page.advance(); page.advance(); page.advance(); return; }
  if (at === 2) {
    page.toggle("fld-deliveryNote");
    page.toggle("fld-deliveryNote");
    page.toggle("fld-lines");
    page.toggle("fld-lines");
    page.advance();
    return;
  }
  if (at === 3) {
    API.situations.forEach((s) => page.pickClass(s.id, CAUSE_CLASS[s.cause]));
    page.advance();
    return;
  }
  if (at === 4) {
    page.apply("chg-add-channel");
    page.apply("chg-add-channel");
    page.apply("chg-rename-total");
    page.apply("chg-rename-total");
    page.advance();
    return;
  }
  if (at === 5) {
    ["chg-require-date", "chg-optional-status", "chg-remove-created",
      "chg-add-promo"].forEach((id) => {
      page.apply(id);
      if (id !== "chg-add-promo") { page.apply(id); }
    });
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
    ops: page.ops(),
    currentOp: page.currentOp(),
    fields: page.fields(),
    includes: page.includeControls(),
    included: page.included(),
    request: page.requestLines(),
    status: page.status(),
    response: page.responseLines(),
    consumers: page.consumers().map((c) => c + ":" + page.verdict(c)),
    changes: page.changes(),
    applied: page.applied(),
    situations: page.situations(),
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
    own: ["api", "uses", "risk"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The contract, before anything is changed ====================");

{
  const page = fresh();
  check("both operations are on the contract",
    page.ops().join(",") === API.operations.map((o) => o.id).join(","),
    page.ops().join(","));
  check("the first step shows the read operation",
    page.currentOp() === "op-get");
  check("its one request field goes in the address, so it has no toggle",
    page.includeControls().length === 0 &&
    page.fields().indexOf("fld-orderId-path") !== -1);
  check("the response is drawn, because the request meets the contract",
    page.statusOk() === "yes" && page.responseLines().length === 4);
  check("the three consumers are on the board, none of them tested",
    page.consumers().length === 3 &&
    page.consumers().every((c) => page.verdict(c) === "untested"));
  check("no change is offered yet, and no situation",
    page.changesShown() === false && page.situationsShown() === false);
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
}

console.log("\n=== Selecting a field marks it on the exchange too ==============");

{
  const page = fresh();
  page.selectField("fld-status");
  check("the matching line of the response is marked",
    page.markedWire().join(",") === "fld-status", page.markedWire().join(","));
  check("and the readout says who reads it",
    page.readout().indexOf("Despatch service") !== -1, page.readout());
  page.selectField("fld-orderId-path");
  check("selecting another field moves the mark",
    page.markedWire().length === 0 || page.markedWire()[0] !==
      "fld-status");
  check("a path field says it goes in the address",
    page.readout().indexOf("in the address") !== -1, page.readout());
}

console.log("\n=== The answer is derived from what was included ================");

{
  const page = walkTo(fresh(), 2);
  check("the create operation is drawn, with four request fields",
    page.currentOp() === "op-post" && page.includeControls().length === 4);
  check("a complete request is accepted",
    page.statusOk() === "yes" && page.status().indexOf("201") !== -1,
    page.status());

  const optional = API.fields.filter((f) =>
    f.in === "request" && !f.required).map((f) => f.id);
  const required = API.fields.filter((f) =>
    f.in === "request" && f.required).map((f) => f.id);

  optional.forEach((id) => {
    page.toggle(id);
    check("leaving out " + FIELD[id].name + " is still accepted",
      page.statusOk() === "yes", page.status());
    page.toggle(id);
  });

  required.forEach((id) => {
    page.toggle(id);
    check("leaving out " + FIELD[id].name + " is rejected, and it is named",
      page.statusOk() === "no" &&
      page.status().indexOf(FIELD[id].name) !== -1, page.status());
    check("and no response body is drawn at all",
      page.responseLines().length === 0);
    page.toggle(id);
  });

  check("the request drawn is exactly what was included",
    page.requestLines().join(",") === page.included().join(","),
    page.requestLines().join(",") + " / " + page.included().join(","));
}

console.log("\n=== The class comes from who can fix it =========================");

{
  const page = walkTo(fresh(), 3);
  check("four situations are asked", page.situations().length === 4);
  const wrong = [];
  API.situations.forEach((s) => {
    const theirs = page.root.aplClassFor(s.id);
    if (theirs !== CAUSE_CLASS[s.cause]) { wrong.push(s.id + ": " + theirs); }
  });
  check("every class the page derives is the one the cause implies",
    wrong.length === 0, wrong.join(" ; "));

  page.pickClass("sit-database", "4xx");
  check("a wrong class is answered with what that class would have said",
    page.situationWhy("sit-database").indexOf("nothing about the request") !==
      -1, page.situationWhy("sit-database"));
  page.pickClass("sit-database", "5xx");
  check("the right one gives the exact code and why",
    page.situationWhy("sit-database").indexOf("500") !== -1);
  check("two 4xx situations are told apart from each other",
    API.situations.filter((s) => s.cause === "caller").length === 2 &&
    new Set(API.situations.filter((s) => s.cause === "caller")
      .map((s) => s.code)).size === 2);
  page.pickClass("sit-unknown", "4xx");
  check("and the explanation says they are not the same problem",
    page.situationWhy("sit-unknown").indexOf("not the same problem") !== -1,
    page.situationWhy("sit-unknown"));
}

console.log("\n=== Eighteen verdicts, derived twice ============================");

/* THE CENTRAL PROPERTY: for every consumer against every change, what the
   page derives must equal what this file derives from the declaration. */

{
  const page = fresh();
  const theirs = page.root.aplSurvives;
  const wrong = [];
  let checked = 0;
  API.consumers.forEach((consumer) => {
    API.changes.forEach((change) => {
      checked += 1;
      if (theirs(consumer, change) !== survives(consumer, change)) {
        wrong.push(consumer.id + "/" + change.id);
      }
    });
  });
  check("every consumer-against-change verdict agrees",
    wrong.length === 0 && checked === 18,
    wrong.join(" ; ") + " (" + checked + " checked)");
  check("no change declares who it breaks",
    API.changes.every((c) => c.breaks === undefined &&
      c.breaking === undefined && c.safe === undefined));
  check("at least one change breaks nobody",
    API.changes.some((c) => API.consumers.every((n) => survives(n, c))));
  check("at least one breaks on the request side",
    API.changes.some((c) =>
      (c.kind === "makeRequiredRequest" || c.kind === "renameRequest") &&
      API.consumers.some((n) => !survives(n, c))));
  check("and one response field is read by exactly one consumer",
    API.fields.filter((f) => f.in === "response").some((f) =>
      API.consumers.filter((c) => c.reads.indexOf(f.id) !== -1).length === 1));
}

console.log("\n=== A change is breaking for the consumers that use it ==========");

{
  const page = walkTo(fresh(), 4);
  check("two changes are on the table", page.changes().length === 2);
  page.apply("chg-add-channel");
  check("the additive change breaks nobody",
    page.consumers().every((c) => page.verdict(c) === "survives"),
    page.consumers().map((c) => c + ":" + page.verdict(c)).join(","));
  check("and every row says so in words",
    page.consumers().every((c) =>
      page.verdictWord(c) === DATA.COPY.board.survives));
  page.apply("chg-add-channel");
  check("taking it back returns every row to untested",
    page.applied() === null &&
    page.consumers().every((c) => page.verdict(c) === "untested"));

  page.apply("chg-rename-total");
  check("the rename breaks exactly the consumer that reads that field",
    page.consumers().filter((c) => page.verdict(c) === "breaks")
      .join(",") === "con-finance",
    page.consumers().map((c) => c + ":" + page.verdict(c)).join(","));
  check("the panel names it and says why",
    page.feedback().indexOf("Finance export") !== -1 &&
    page.feedback().indexOf("reads the old name") !== -1, page.feedback());
  page.selectConsumer("con-portal");
  check("a consumer that survives says why it does not care",
    page.readout().indexOf("does not read that field") !== -1,
    page.readout());
}

console.log("\n=== The challenge: one of four can ship =========================");

{
  const page = walkTo(fresh(), 5);
  check("four changes are on the table, and no hint",
    page.changes().length === 4 && page.shown("hint") === "");
  const safe = [];
  page.changes().forEach((id) => {
    page.apply(id);
    if (page.consumers().every((c) => page.verdict(c) === "survives")) {
      safe.push(id);
    }
    page.apply(id);
  });
  check("exactly one of the four breaks nobody",
    safe.length === 1 && safe[0] === "chg-add-promo", safe.join(","));
  check("trying all four completes the first task",
    page.tasks()[0].done === "yes", JSON.stringify(page.tasks()));
  page.apply("chg-add-promo");
  check("leaving it applied completes the second",
    page.tasks().every((t) => t.done === "yes"));
  check("and the principle is named", page.hook("principle").hidden === false);
  check("every change tried across the whole run is in the learner's note",
    page.foundLines().length === 6, JSON.stringify(page.foundLines()));
  check("and the one that ships broke nobody",
    page.foundLines().filter((l) => l.indexOf("promotionCode") !== -1)[0]
      .indexOf("nobody") !== -1);
  check("while the one that requires a field breaks only the caller of it",
    page.foundLines().filter((l) => l.indexOf("requestedDate") !== -1)[0]
      .indexOf("Customer portal.") !== -1,
    page.foundLines().filter((l) => l.indexOf("requestedDate") !== -1)[0]);
  check("and each line says who it broke",
    page.foundLines().every((l) => l.indexOf("Breaks:") !== -1));
}

console.log("\n=== The worked example is shown, not asked ======================");

{
  const page = walkTo(fresh(), 1);
  check("the worked step asks for nothing",
    page.hook("tasks").hidden === true && page.asking().length === 0);
  check("its control says what pressing it will do",
    page.advanceLabel().indexOf("complete request") !== -1,
    page.advanceLabel());
  page.advance();
  check("the first move sends everything and is accepted",
    page.statusOk() === "yes" && page.included().length === 4);
  check("and it is marked as shown for you",
    page.readout().indexOf("Shown for you") !== -1);
  page.advance();
  check("the second move takes a required field out and is rejected",
    page.statusOk() === "no" &&
    page.status().indexOf("customerId") !== -1, page.status());
  check("the principle is named only after both moves",
    page.hook("principle").hidden === false);
  check("and nothing on the worked step went into the learner's note",
    page.hook("found").hidden === true);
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
      changes: page.changesShown(),
      situations: page.situationsShown()
    });
    if (at < 6) { step(page, at); }
  }
  const allTerms = seen.reduce((all, s) => all.concat(s.terms), []);
  check("every term is introduced on exactly one step",
    allTerms.length === new Set(allTerms).size, allTerms.join(","));
  check("and all seven are introduced somewhere",
    allTerms.length === Object.keys(DATA.COPY.glossary).length,
    allTerms.join(","));
  check("the hint is on the first step the learner builds a request",
    seen.filter((s) => s.hint.length > 0).length === 1 &&
    seen[2].hint.length > 0);
  check("the changes appear only on the two steps that use them",
    seen.filter((s) => s.changes).length === 2 &&
    seen[4].changes && seen[5].changes);
  check("and the situations only on the one that does",
    seen.filter((s) => s.situations).length === 1 && seen[3].situations);
}

console.log("\n=== The recap, the checks and the note ==========================");

{
  const page = walkTo(fresh(), 6);
  check("the board is gone and the recap is on screen",
    page.hook("board").hidden === true && page.hook("recap").hidden === false);
  check("four retrieval items, in the authored order",
    page.checkIds().join(",") ===
      DATA.COPY.retrieval.items.map((i) => i.id).join(","));
  check("the note is ready only now",
    page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "ready");

  const built = page.artefact();
  check("the note carries every change the learner applied",
    built.ready === true &&
    built.markdown.indexOf("totalAmount") !== -1 &&
    built.markdown.indexOf("promotionCode") !== -1);
  check("and names who each one broke",
    built.markdown.indexOf("Finance export") !== -1 &&
    built.markdown.indexOf("nobody on this board") !== -1);

  page.type("api", "The despatch API, GET /consignments/{id}.");
  const after = page.artefact();
  check("a written line reaches the note",
    after.markdown.indexOf("consignments") !== -1);
  check("and a blank one is dropped",
    after.markdown.indexOf("One change to it") === -1);
  check("the note says no contract format was taught",
    after.markdown.indexOf("No contract format was taught") !== -1);
}

console.log("\n=== Reset ======================================================");

{
  const page = fresh();
  const first = snapshot(page);
  walkTo(page, 6);
  page.type("api", "something");
  page.answer("ret-required", "ret-required-b");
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
  check("nothing in the source asks for a timer",
    code.indexOf("setTimeout") === -1 && code.indexOf("setInterval") === -1);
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
