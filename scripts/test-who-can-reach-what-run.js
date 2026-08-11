/* =========================================================================
   Who can reach what? — a headless run of the activity

       node scripts/test-who-can-reach-what-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that whether a path
     exists is derived from the rules rather than authored, that the identity
     answer is reached without reading a rule or a port, that a blocked
     attempt leaves the destination's zone uncrossed, or that reset twice
     returns the same page.

     EVERY ANSWER IS DERIVED TWICE. The activity derives them to draw the
     page; this file derives them again from the declaration, for all six
     attempts under all sixty-four rule settings, and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "identity", "activities",
  "who-can-reach-what");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: REACH_RULES };")();

const MAP = DATA.COPY.map;
const NODE = {};
MAP.nodes.forEach((n) => { NODE[n.id] = n; });
const RULE = {};
MAP.rules.forEach((r) => { RULE[r.id] = r; });
const TRY = {};
MAP.attempts.forEach((t) => { TRY[t.id] = t; });

/* --- the rules, derived independently of the activity -------------------- */

function pathUnder(live, fromId, toId) {
  return live.some((id) => {
    const rule = RULE[id];
    if (!rule || rule.to !== toId) { return false; }
    if (rule.port !== NODE[toId].listens) { return false; }
    return rule.from === "any" || rule.from === NODE[fromId].in;
  });
}

function permitted(fromId, toId) {
  return (MAP.permits[toId] || []).indexOf(NODE[fromId].identity) !== -1;
}

function resultUnder(live, tryId) {
  const each = TRY[tryId];
  if (!pathUnder(live, each.from, each.to)) { return "blocked"; }
  return permitted(each.from, each.to) ? "allowed" : "refused";
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="who-can-reach-what"]');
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

    zones: () => root.querySelectorAll("[data-zone]")
      .map((n) => n.getAttribute("data-zone")),
    crossed: (id) => root.querySelector('[data-zone="' + id + '"]')
      .getAttribute("data-crossed"),
    machines: () => root.querySelectorAll("[data-node]")
      .map((n) => n.getAttribute("data-node")),
    role: (id) => root.querySelector('[data-node="' + id + '"]')
      .getAttribute("data-role"),
    selectNode: function (id) {
      root.querySelector('[data-node="' + id + '"]')
        .querySelector(".machine__self").click();
    },
    result: () => page.shown("estate-result"),
    outcome: () => root.querySelector('[data-hook="estate-result"]')
      .getAttribute("data-outcome"),

    exposure: (id) => Number(root.querySelector('[data-exposure="' + id + '"]')
      .getAttribute("data-open")),
    markedExposure: () => root.querySelectorAll("[data-exposure]")
      .filter((n) => n.getAttribute("data-mark"))
      .map((n) => n.getAttribute("data-exposure")),

    rules: () => root.querySelectorAll("[data-rule]")
      .map((n) => n.getAttribute("data-rule")),
    ruleOn: (id) => root.querySelector('[data-rule="' + id + '"]')
      .getAttribute("data-on") === "yes",
    switches: () => root.querySelectorAll("[data-switch]")
      .map((n) => n.getAttribute("data-switch")),
    flip: function (id) {
      const control = root.querySelector('[data-switch="' + id + '"]');
      if (!control) { throw new Error("no switch for " + id); }
      control.click();
    },
    selectRule: function (id) {
      root.querySelector('[data-rule="' + id + '"]')
        .querySelector(".rule__self").click();
    },
    on: () => root.querySelectorAll("[data-rule]")
      .filter((n) => n.getAttribute("data-on") === "yes")
      .map((n) => n.getAttribute("data-rule")),

    tries: () => root.querySelectorAll("[data-try]")
      .map((n) => n.getAttribute("data-try")),
    tryResult: (id) => root.querySelector('[data-try="' + id + '"]')
      .getAttribute("data-result"),
    cell: (id, which) => root.querySelector('[data-try="' + id + '"]')
      .querySelectorAll('[data-cell="' + which + '"]')[0]
      .querySelector(".try__cell-value").textContent,
    go: function (id) {
      root.querySelector('[data-go="' + id + '"]').click();
    },
    trying: () => root.querySelectorAll("[data-try]")
      .filter((n) => n.getAttribute("data-trying") === "yes")
      .map((n) => n.getAttribute("data-try"))[0] || null,
    selectTry: function (id) {
      root.querySelector('[data-try="' + id + '"]')
        .querySelector(".try__self").click();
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

/** The intended route through the seven states. */
function step(page, at) {
  if (at === 0) {
    page.selectNode("end-db");
    page.selectRule("rule-public-web");
    page.selectTry("try-browser-web");
    page.advance();
    return;
  }
  if (at === 1) { page.advance(); page.advance(); page.advance(); return; }
  if (at === 2) {
    page.flip("rule-web-api-8080");
    page.flip("rule-web-api-443");
    page.advance();
    return;
  }
  if (at === 3) {
    page.go("try-sam-db");
    page.flip("rule-office-api");
    page.go("try-sam-api");
    page.advance();
    return;
  }
  if (at === 4) {
    page.flip("rule-any-db");
    page.flip("rule-any-db");
    page.flip("rule-private-db");
    page.advance();
    return;
  }
  if (at === 5) {
    page.flip("rule-any-db");
    page.flip("rule-web-api-8080");
    page.flip("rule-web-api-443");
    page.flip("rule-private-db");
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
    zones: page.zones().map((z) => z + ":" + page.crossed(z)),
    machines: page.machines().map((m) => m + ":" + page.role(m)),
    result: page.result(),
    outcome: page.outcome(),
    exposure: MAP.nodes.filter((n) => n.listens !== null)
      .map((n) => n.id + ":" + page.exposure(n.id)),
    rules: page.rules().map((r) => r + ":" + page.ruleOn(r)),
    switches: page.switches(),
    tries: page.tries().map((t) => t + ":" + page.tryResult(t)),
    trying: page.trying(),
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
    own: ["path", "who", "wide"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The map, before anything is switched ========================");

{
  const page = fresh();
  check("four zones are drawn, in the declared order",
    page.zones().join(",") === MAP.zones.map((z) => z.id).join(","),
    page.zones().join(","));
  check("every machine is drawn inside its own zone",
    MAP.nodes.every((node) => {
      const zone = page.root.querySelector('[data-zone="' + node.in + '"]');
      return zone.querySelector('[data-node="' + node.id + '"]') !== null;
    }));
  check("one rule is on and the other five are off",
    page.on().join(",") === "rule-public-web", page.on().join(","));
  check("no rule carries a switch on the first step",
    page.switches().length === 0);
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("the database can be reached by nothing at all",
    page.exposure("end-db") === 0);
  check("and the shop web app by every machine that can call out",
    page.exposure("end-web") === 4, String(page.exposure("end-web")));
}

console.log("\n=== The three columns are three different answers ===============");

{
  const page = fresh();
  check("the browser's attempt on the shop reaches and is permitted",
    page.cell("try-browser-web", "network") === DATA.COPY.board.reaches &&
    page.cell("try-browser-web", "identity") === DATA.COPY.board.permitted &&
    page.tryResult("try-browser-web") === "allowed");
  check("Sam is permitted by the database and has no path to it",
    page.cell("try-sam-db", "network") === DATA.COPY.board.noPath &&
    page.cell("try-sam-db", "identity") === DATA.COPY.board.permitted &&
    page.tryResult("try-sam-db") === "blocked");
  check("and the browser is not permitted by the database either way",
    page.cell("try-browser-db", "identity") === DATA.COPY.board.notPermitted);
  page.selectTry("try-sam-db");
  check("the readout says no rule names the three things together",
    page.readout().indexOf("No rule that is switched on") !== -1,
    page.readout());
  page.selectNode("end-db");
  check("selecting a destination marks its reachability line",
    page.markedExposure().join(",") === "end-db",
    page.markedExposure().join(","));
}

console.log("\n=== A rule is a source, a destination and a port ================");

{
  const page = walkTo(fresh(), 2);
  check("two rules carry a switch here and four do not",
    page.switches().length === 2 &&
    page.switches().indexOf("rule-web-api-8080") !== -1,
    page.switches().join(","));
  check("the rule that is on names the wrong port, so there is no path",
    page.ruleOn("rule-web-api-8080") === true &&
    page.tryResult("try-web-api") === "blocked");
  page.selectRule("rule-web-api-8080");
  check("and the readout says why that rule cannot make anything reachable",
    page.readout().indexOf("does not answer on this port") !== -1,
    page.readout());
  page.flip("rule-web-api-443");
  check("adding the rule on 443 creates the path",
    page.tryResult("try-web-api") === "allowed");
  check("the destination's zone says something crossed it",
    page.crossed("net-private") === "yes");
  page.flip("rule-web-api-8080");
  check("and switching the wrong-port rule off changes nothing",
    page.tryResult("try-web-api") === "allowed" &&
    page.tasks()[0].done === "yes", JSON.stringify(page.tasks()));
}

console.log("\n=== Identity and reachability come apart ========================");

{
  const page = walkTo(fresh(), 3);
  page.go("try-sam-db");
  check("Sam's attempt on the database is the one being made",
    page.trying() === "try-sam-db");
  check("it is blocked, and the database's zone says nothing crossed",
    page.outcome() === "blocked" && page.crossed("net-private") === "no");
  check("the sentence says nothing at the database was asked",
    page.result().indexOf("was asked anything") !== -1, page.result());
  check("and the Identity column still says permitted",
    page.cell("try-sam-db", "identity") === DATA.COPY.board.permitted);

  page.flip("rule-office-api");
  page.go("try-sam-api");
  check("one rule from the office network makes the API attempt work",
    page.tryResult("try-sam-api") === "allowed" &&
    page.outcome() === "allowed");
  check("and Sam's database row has not moved",
    page.tryResult("try-sam-db") === "blocked");
  check("both tasks are done and the principle is named",
    page.tasks().every((t) => t.done === "yes") &&
    page.hook("principle").hidden === false);
}

console.log("\n=== One wide source, and what it opened =========================");

{
  const page = walkTo(fresh(), 4);
  check("nothing reaches the database when the step opens",
    page.exposure("end-db") === 0);
  page.flip("rule-any-db");
  check("Anywhere lets every machine on the board reach it",
    page.exposure("end-db") === 4, String(page.exposure("end-db")));
  check("the browser now reaches the database and is refused by it",
    page.tryResult("try-browser-db") === "refused" &&
    page.cell("try-browser-db", "network") === DATA.COPY.board.reaches);
  check("so reaching something is not permission to use it",
    page.cell("try-browser-db", "identity") ===
      DATA.COPY.board.notPermitted);
  page.flip("rule-any-db");
  page.flip("rule-private-db");
  check("the private rule opens it to one machine",
    page.exposure("end-db") === 1, String(page.exposure("end-db")));
  check("and that machine is the Order API",
    page.tryResult("try-api-db") === "allowed" &&
    page.tryResult("try-browser-db") === "blocked");
  check("the shop front is still reachable from anywhere, which is right",
    page.exposure("end-web") === 4);
}

console.log("\n=== Every answer, derived twice =================================");

/* THE CENTRAL PROPERTY: for every attempt under every setting of the six
   rules, what the page derives must equal what this file derives. */

{
  const page = fresh();
  const wrong = [];
  let checked = 0;
  const ids = MAP.rules.map((r) => r.id);
  for (let mask = 0; mask < (1 << ids.length); mask += 1) {
    const live = ids.filter((id, at) => mask & (1 << at));
    page.root.aplSetOn(live);
    MAP.attempts.forEach((each) => {
      checked += 1;
      const theirs = page.root.aplResultOf(each.id).state;
      if (theirs !== resultUnder(live, each.id)) {
        wrong.push(each.id + "@" + mask);
      }
    });
  }
  check("every attempt under every rule setting agrees",
    wrong.length === 0 && checked === 384,
    wrong.slice(0, 6).join(" ; ") + " (" + checked + " checked)");
  check("no attempt declares its own answer",
    MAP.attempts.every((t) => t.result === undefined &&
      t.reaches === undefined && t.permitted === undefined));
  check("identity is answered without reading a rule or a port",
    permitted("end-laptop", "end-db") === true &&
    page.root.aplPermits("end-laptop", "end-db") === true);
  check("one rule names a port its destination does not answer on",
    MAP.rules.some((r) => r.port !== NODE[r.to].listens));
  check("and one rule comes from anywhere",
    MAP.rules.some((r) => r.from === "any"));
  check("more than one rule set meets the challenge's four requirements",
    (function () {
      const ids2 = MAP.rules.map((r) => r.id);
      let met = 0;
      for (let mask = 0; mask < (1 << ids2.length); mask += 1) {
        const live = ids2.filter((id, at) => mask & (1 << at));
        if (pathUnder(live, "end-browser", "end-web") &&
            pathUnder(live, "end-web", "end-api") &&
            pathUnder(live, "end-api", "end-db") &&
            !pathUnder(live, "end-browser", "end-db")) { met += 1; }
      }
      return met > 1;
    })());
}

console.log("\n=== The challenge ==============================================");

{
  const page = walkTo(fresh(), 5);
  check("the estate arrives misconfigured, and there is no hint",
    page.tryResult("try-web-api") === "blocked" &&
    page.exposure("end-db") === 4 && page.shown("hint") === "");
  check("every rule carries a switch now",
    page.switches().length === MAP.rules.length);
  page.flip("rule-any-db");
  page.flip("rule-web-api-443");
  page.flip("rule-private-db");
  check("three moves meet all four requirements",
    page.tasks()[0].done === "yes", JSON.stringify(page.tasks()));
  check("the shop works and the database is not reachable from the internet",
    page.tryResult("try-browser-web") === "allowed" &&
    page.tryResult("try-web-api") === "allowed" &&
    page.tryResult("try-api-db") === "allowed" &&
    page.tryResult("try-browser-db") === "blocked");
  check("the rule on the wrong port is still on, and it changed nothing",
    page.ruleOn("rule-web-api-8080") === true);
  check("and the principle is named", page.hook("principle").hidden === false);
}

console.log("\n=== The worked example is shown, not asked ======================");

{
  const page = walkTo(fresh(), 1);
  check("the worked step asks for nothing",
    page.hook("tasks").hidden === true && page.asking().length === 0);
  check("its control says what pressing it will do",
    page.advanceLabel().indexOf("Load the shop") !== -1,
    page.advanceLabel());
  page.advance();
  check("the first move arrives and is allowed",
    page.trying() === "try-browser-web" && page.outcome() === "allowed");
  check("and it is marked as shown for you",
    page.readout().indexOf("Shown for you") !== -1);
  page.advance();
  check("the second move never crosses the private subnet",
    page.trying() === "try-browser-db" && page.outcome() === "blocked" &&
    page.crossed("net-private") === "no");
  check("the principle is named only after both moves",
    page.hook("principle").hidden === false);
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
      switches: page.switches().slice()
    });
    if (at < 6) { step(page, at); }
  }
  const allTerms = seen.reduce((all, s) => all.concat(s.terms), []);
  check("every term is introduced on exactly one step",
    allTerms.length === new Set(allTerms).size, allTerms.join(","));
  check("and all seven are introduced somewhere",
    allTerms.length === Object.keys(DATA.COPY.glossary).length,
    allTerms.join(","));
  check("switches appear only on the four steps that offer them",
    seen.filter((s) => s.switches.length > 0).length === 4,
    seen.map((s) => s.switches.length).join(" "));
  check("and the challenge is the only step that offers all six",
    seen[5].switches.length === MAP.rules.length);
  check("the hints are on the two guided steps only",
    seen.filter((s) => s.hint.length > 0).length === 2 &&
    seen[2].hint.length > 0 && seen[3].hint.length > 0);
}

console.log("\n=== The recap, the checks and the note ==========================");

{
  const page = walkTo(fresh(), 6);
  check("the board is gone and the recap is on screen",
    page.hook("board").hidden === true && page.hook("recap").hidden === false);
  check("five retrieval items, in the authored order",
    page.checkIds().join(",") ===
      DATA.COPY.retrieval.items.map((i) => i.id).join(","));
  check("the note is ready only now",
    page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "ready");

  const built = page.artefact();
  check("the note carries the rules that were left switched on",
    built.ready === true &&
    built.markdown.indexOf("Private subnet → Orders database : 5432") !== -1);
  check("and what every attempt does under exactly those rules",
    built.markdown.indexOf(DATA.COPY.board.resultAllowed) !== -1 &&
    built.markdown.indexOf(DATA.COPY.board.resultBlocked) !== -1);

  page.type("path", "The payments gateway on 443 from the checkout subnet.");
  const after = page.artefact();
  check("a written line reaches the note",
    after.markdown.indexOf("checkout subnet") !== -1);
  check("and a blank one is dropped",
    after.markdown.indexOf("wider than it needs to be") === -1);
  check("the note says no address ranges were taught",
    after.markdown.indexOf("No address ranges") !== -1);
}

console.log("\n=== Reset ======================================================");

{
  const page = fresh();
  const first = snapshot(page);
  walkTo(page, 6);
  page.type("path", "something");
  page.answer("ret-timeout", "ret-timeout-b");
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
