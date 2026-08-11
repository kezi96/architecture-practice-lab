/* =========================================================================
   It got slow, not broken — a headless run of the activity

       node scripts/test-it-got-slow-not-broken-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that the response
     time is the sum of the waits, that a caller's bar contains the calls it
     waits for, that a call abandoned at its timeout costs exactly the
     timeout and stops everything after it, that a LARGER added delay can
     produce a FASTER failure, or that reset twice returns the same page.

     THE WALK IS DONE TWICE. The activity walks the call tree; this file
     walks it again from the request declaration, for every reading and for
     every delay the learner can add, and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "reliability", "activities",
  "it-got-slow-not-broken");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: WATERFALL_RULES };")();

const SEGMENT = {};
DATA.COPY.request.segments.forEach((s) => { SEGMENT[s.id] = s; });
const READING = {};
DATA.COPY.request.readings.forEach((r) => { READING[r.id] = r; });

const PARENT = {};
DATA.COPY.request.segments.forEach((s) => {
  (s.calls || []).forEach((id) => { PARENT[id] = s.id; });
});
const ROOT = DATA.COPY.request.segments
  .filter((s) => !PARENT[s.id])[0].id;

const ORDER = [];
(function walk(id) {
  ORDER.push(id);
  (SEGMENT[id].calls || []).forEach(walk);
})(ROOT);

/* --- the call tree, walked independently of the activity ------------------ */

function evaluate(readingId, added) {
  const reading = READING[readingId];
  const rows = {};
  let failure = null;
  ORDER.forEach((id) => {
    rows[id] = { reached: false, cut: false, own: 0, elapsed: 0, start: 0,
      contribution: 0 };
  });

  function prune(id) {
    (SEGMENT[id].calls || []).forEach((child) => {
      rows[child].reached = false;
      rows[child].contribution = 0;
      prune(child);
    });
  }

  function walk(id, start) {
    const own = reading.self[id] + ((added || {})[id] || 0);
    const row = rows[id];
    row.reached = true;
    row.start = start;
    row.own = own;
    row.contribution = own;
    let elapsed = own;
    const calls = SEGMENT[id].calls || [];
    for (let at = 0; at < calls.length; at += 1) {
      const childId = calls[at];
      const took = walk(childId, start + elapsed);
      if (took > SEGMENT[childId].timeout) {
        prune(childId);
        rows[childId].cut = true;
        rows[childId].elapsed = SEGMENT[childId].timeout;
        rows[childId].contribution = SEGMENT[childId].timeout;
        elapsed += SEGMENT[childId].timeout;
        if (!failure) { failure = { caller: id, callee: childId }; }
        break;
      }
      elapsed += took;
    }
    row.elapsed = elapsed;
    return elapsed;
  }

  const total = walk(ROOT, 0);
  return { rows, total, failure };
}

function ms(value) { return DATA.COPY.board.ms(value); }

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="it-got-slow-not-broken"]');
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

    total: () => page.shown("total"),
    outcome: () => page.shown("outcome-what"),
    outcomeState: () =>
      root.querySelector('[data-hook="outcome-what"]').getAttribute("data-outcome"),
    largestShown: () =>
      root.querySelector('[data-hook="largest"]').hidden === false,
    largestText: () => page.shown("largest"),

    stepRows: () => root.querySelectorAll("[data-step-row]")
      .map((n) => n.getAttribute("data-step-row")),
    stepState: (id) => root.querySelector('[data-step-row="' + id + '"]')
      .getAttribute("data-state"),
    stepText: (id) =>
      root.querySelector('[data-step-row="' + id + '"]').shownText,
    stepShare: (id) => root.querySelector('[data-step-row="' + id + '"]')
      .querySelector(".step__share").textContent,
    selectStep: function (id) {
      root.querySelector('[data-step-row="' + id + '"]')
        .querySelector(".step__self").click();
    },

    delayControls: () => root.querySelectorAll("[data-delay]")
      .map((n) => n.getAttribute("data-delay")),
    slow: function (id, value) {
      const control = root.querySelector(
        '[data-delay="' + id + ">" + value + '"]');
      if (!control) { throw new Error("no delay control " + id + ">" + value); }
      control.click();
    },
    benchShown: () => root.querySelector('[data-hook="bench"]').hidden === false,

    readingControls: () => root.querySelectorAll("[data-reading]")
      .map((n) => n.getAttribute("data-reading")),
    pickReading: function (id) {
      const control = root.querySelector('[data-reading="' + id + '"]');
      if (!control) { throw new Error("no reading control " + id); }
      control.click();
    },
    switcherShown: () =>
      root.querySelector('[data-hook="switcher"]').hidden === false,
    switcherNote: () => page.shown("switcher-note"),

    pickControls: () => root.querySelectorAll("[data-pick]")
      .map((n) => n.getAttribute("data-pick")),
    pick: function (id) {
      const control = root.querySelector('[data-pick="' + id + '"]');
      if (!control) { throw new Error("no first-suspect control " + id); }
      control.click();
    },

    lanes: (which) => root.querySelector('[data-hook="waterfall-' + which + '"]')
      .querySelectorAll("[data-lane]").map((n) => n.getAttribute("data-lane")),
    lane: (which, id) =>
      root.querySelector('[data-hook="waterfall-' + which + '"]')
        .querySelector('[data-lane="' + id + '"]'),
    bar: function (which, id) {
      const lane = page.lane(which, id);
      const span = lane.querySelector(".waterfall__span");
      if (!span) { return null; }
      return {
        x: Number(span.getAttribute("x")),
        width: Number(span.getAttribute("width"))
      };
    },
    ownBar: function (which, id) {
      const own = page.lane(which, id).querySelector(".waterfall__own");
      return own === null ? null : {
        x: Number(own.getAttribute("x")),
        width: Number(own.getAttribute("width"))
      };
    },
    timeoutMarks: (which) =>
      root.querySelector('[data-hook="waterfall-' + which + '"]')
        .querySelectorAll(".waterfall__timeout").length,
    laneTimeouts: (which, id) =>
      page.lane(which, id).querySelectorAll(".waterfall__timeout").length,
    names: (which) =>
      root.querySelector('[data-hook="waterfall-' + which + '"]')
        .querySelectorAll(".waterfall__name").map((n) => n.textContent),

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
    feedback: () => page.shown("feedback"),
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

/** The intended route through the seven states. */
function step(page, at) {
  if (at === 0) { page.advance(); return; }
  if (at === 1) { page.advance(); page.advance(); return; }
  if (at === 2) {
    page.slow("seg-db", 0);
    page.slow("seg-payment", 1800);
    page.advance();
    return;
  }
  if (at === 3) {
    page.slow("seg-payment", 4500);
    page.slow("seg-payment", 0);
    page.slow("seg-db", 4500);
    page.advance();
    return;
  }
  if (at === 4) {
    page.pickReading("read-slow");
    page.selectStep("seg-payment");
    page.advance();
    return;
  }
  if (at === 5) {
    page.pick("seg-db");
    page.pickReading("read-b");
    page.pick("seg-api");
    page.pickReading("read-c");
    page.pick("seg-payment");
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
    total: page.total(),
    outcome: page.outcome(),
    largest: page.largestShown() ? page.largestText() : "-",
    steps: page.stepRows().map((id) => page.stepState(id) + "/" +
      page.stepShare(id)),
    delays: page.delayControls(),
    readings: page.readingControls(),
    switcher: page.switcherNote(),
    picks: page.pickControls(),
    wide: page.lanes("wide"),
    narrow: page.lanes("narrow"),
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
    own: ["request", "path", "first"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== One request, five systems, 555 ms =============================");

{
  const page = fresh();
  const walked = evaluate("read-typical", {});
  check("five steps are on the board",
    page.stepRows().join(",") === ORDER.join(","), page.stepRows().join(","));
  check("and both drawings carry the same five lanes, in call order",
    page.lanes("wide").join(",") === ORDER.join(",") &&
    page.lanes("narrow").join(",") === ORDER.join(","));
  check("the end-to-end response time is 555 ms",
    page.total() === ms(555) && walked.total === 555,
    page.total() + " / " + walked.total);
  check("the contributions add up to it",
    ORDER.reduce((sum, id) => sum + walked.rows[id].contribution, 0) === 555);
  check("nothing failed", page.outcomeState() === "answered");
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing on this step is the learner's to slow",
    page.benchShown() === false && page.delayControls().length === 0);
  check("and there is no request to switch and nothing to diagnose",
    page.switcherShown() === false && page.pickControls().length === 0);
  check("no timeout marker is drawn yet",
    page.timeoutMarks("wide") === 0 && page.timeoutMarks("narrow") === 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("no task block is on screen yet", page.asking().length === 0);
  check("the payment provider is named as holding most of the time",
    page.largestShown() &&
    page.largestText().indexOf("Payment provider") !== -1,
    page.largestText());
}

console.log("\n=== The call tree, walked twice ==================================");

/* THE CENTRAL PROPERTY: for every reading, and for every delay the learner
   can add to every segment, what the page says each step contributed is what
   the request declaration implies it contributed. */
{
  let wrong = 0;
  let checked = 0;
  DATA.COPY.request.readings.forEach((reading) => {
    ORDER.forEach((target) => {
      DATA.COPY.request.delays.forEach((delay) => {
        const added = {};
        added[target] = delay;
        const walked = evaluate(reading.id, added);
        const sum = ORDER.reduce(
          (total, id) => total + walked.rows[id].contribution, 0);
        checked += 1;
        if (sum !== walked.total) {
          wrong += 1;
          if (wrong < 4) {
            console.log("        " + reading.id + " +" + delay + " on " +
              target + ": parts " + sum + ", total " + walked.total);
          }
        }
      });
    });
  });
  check("the parts always add up to the whole",
    wrong === 0 && checked > 0, checked + " walks, " + wrong + " wrong");
}

{
  const totals = {};
  DATA.COPY.request.readings.forEach((reading) => {
    totals[reading.id] = evaluate(reading.id, {}).total;
  });
  check("the five recorded requests come to the numbers the copy states",
    totals["read-typical"] === 555 && totals["read-slow"] === 2950 &&
    totals["read-a"] === 2835 && totals["read-b"] === 1920 &&
    totals["read-c"] === 3205, JSON.stringify(totals));
  check("only the third complaint ends in a failure",
    DATA.COPY.request.readings.every((r) =>
      Boolean(evaluate(r.id, {}).failure) === (r.id === "read-c")));
}

console.log("\n=== A caller's bar contains what it waits for =====================");

{
  const page = fresh();
  ["wide", "narrow"].forEach((which) => {
    const web = page.bar(which, "seg-web");
    const api = page.bar(which, "seg-api");
    const payment = page.bar(which, "seg-payment");
    check("the " + which + " drawing nests the order API inside the web front end",
      api.x >= web.x - 0.01 &&
      api.x + api.width <= web.x + web.width + 0.01,
      JSON.stringify([web, api]));
    check("and the payment provider inside the order API",
      payment.x >= api.x - 0.01 &&
      payment.x + payment.width <= api.x + api.width + 0.01);
    check("the " + which + " drawing starts the order API after its own work",
      api.x > web.x, JSON.stringify([web.x, api.x]));
    const own = page.ownBar(which, "seg-web");
    check("the web front end's own work is a fraction of its bar, in " + which,
      own.width < web.width / 4, own.width + " of " + web.width);
    check("every system name is drawn in full in " + which,
      page.names(which).slice().sort().join(",") ===
        DATA.COPY.request.segments.map((s) => s.name).sort().join(","),
      page.names(which).join(","));
  });
}

console.log("\n=== The worked slowdown ==========================================");

{
  const page = fresh();
  page.advance();
  check("the order database is still 45 ms",
    page.stepShare("seg-db").indexOf(ms(45)) === 0, page.stepShare("seg-db"));
  page.advance();
  check("the demonstration added 1,800 ms and the total is 2,355 ms",
    page.total() === ms(2355), page.total());
  check("the order database now holds most of the time",
    page.largestText().indexOf("Order database") !== -1, page.largestText());
  check("nothing failed", page.outcomeState() === "answered");
  check("nothing else moved",
    page.stepShare("seg-payment").indexOf(ms(320)) === 0 &&
    page.stepShare("seg-stock").indexOf(ms(90)) === 0,
    page.stepShare("seg-payment"));
  check("it says the activity did the selecting",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  check("the readout names what the order database is called by",
    page.readout().indexOf("Order API") !== -1, page.readout());
  check("the principle arrives with a route onward",
    page.hook("principle").hidden === false && page.advanceVisible());
  check("nothing on this step was the learner's to slow",
    page.delayControls().length === 0);
}

console.log("\n=== Taking the delay back out ====================================");

{
  const page = walkTo(fresh(), 2);
  check("two dependencies are handed over, with four delays each",
    page.delayControls().length === 8, page.delayControls().join(","));
  check("the order database is still slow from the demonstration",
    page.total() === ms(2355), page.total());
  page.slow("seg-db", 0);
  check("putting it back returns the total exactly",
    page.total() === ms(555) && page.tasks()[0].done === "yes", page.total());
  check("and the state does not complete on it",
    page.tasks()[1].done === "no" && page.advanceVisible() === false);
  page.slow("seg-payment", 400);
  check("400 ms is not two seconds, so the second task is still open",
    page.total() === ms(955) && page.tasks()[1].done === "no", page.total());
  page.slow("seg-payment", 1800);
  check("slowing the payment provider makes it the largest contributor",
    page.largestText().indexOf("Payment provider") !== -1 &&
    page.tasks()[1].done === "yes", page.largestText());
  check("the total is the same 2,355 ms, from a different step",
    page.total() === ms(2355) && page.advanceVisible());
}

console.log("\n=== A bigger delay, a faster failure =============================");

{
  const page = walkTo(fresh(), 3);
  check("the payment provider's timeout is drawn on both drawings now",
    page.laneTimeouts("wide", "seg-payment") === 1 &&
    page.laneTimeouts("narrow", "seg-payment") === 1,
    page.timeoutMarks("wide") + " / " + page.timeoutMarks("narrow"));
  check("the order API's 10,000 ms is off the scale, and stated in words",
    page.laneTimeouts("wide", "seg-api") === 0 &&
    page.stepText("seg-api").indexOf(ms(10000)) !== -1,
    page.stepText("seg-api"));
  check("the payment provider carries 1,800 ms and nothing has failed",
    page.total() === ms(2355) && page.outcomeState() === "answered");

  page.slow("seg-payment", 4500);
  const failed = evaluate("read-typical", { "seg-payment": 4500 });
  check("the order API gives up and the request ends at 3,190 ms",
    page.total() === ms(3190) && failed.total === 3190, page.total());
  check("the page says which caller stopped waiting for which call",
    page.outcomeState() === "failed" &&
    page.outcome().indexOf("Order API") !== -1 &&
    page.outcome().indexOf("Payment provider") !== -1, page.outcome());
  check("the payment provider contributed the timeout, not what it took",
    page.stepShare("seg-payment").indexOf(ms(3000)) === 0,
    page.stepShare("seg-payment"));
  check("the order database was never called",
    page.stepState("seg-db") === "absent" &&
    failed.rows["seg-db"].reached === false);
  check("and its row says so rather than showing a time",
    page.stepText("seg-db").indexOf(DATA.COPY.board.stateNotCalled) !== -1,
    page.stepText("seg-db"));
  check("the first task is done and the second is not",
    page.tasks()[0].done === "yes" && page.tasks()[1].done === "no");

  page.slow("seg-payment", 0);
  page.slow("seg-db", 4500);
  const slow = evaluate("read-typical", { "seg-db": 4500 });
  check("the same 4,500 ms on the order database answers at 5,055 ms",
    page.total() === ms(5055) && slow.total === 5055, page.total());
  check("the successful request is slower than the failed one",
    slow.total > failed.total, slow.total + " vs " + failed.total);
  check("nothing failed, and the state completes",
    page.outcomeState() === "answered" &&
    page.tasks()[1].done === "yes" && page.advanceVisible());
}

console.log("\n=== The slow one in twenty =======================================");

{
  const page = walkTo(fresh(), 4);
  check("two requests are offered and neither is the learner's to slow",
    page.readingControls().join(",") === "read-typical,read-slow" &&
    page.delayControls().length === 0);
  check("the largest contributor is not handed to the learner here",
    page.largestShown() === false);
  check("the typical request is drawn first",
    page.total() === ms(555) && page.tasks()[0].done === "no");
  page.pickReading("read-slow");
  check("the slow one is 2,950 ms and still answered",
    page.total() === ms(2950) && page.outcomeState() === "answered");
  check("looking at both completes the first reading",
    page.tasks()[0].done === "yes" && page.tasks()[1].done === "no");
  page.selectStep("seg-payment");
  check("selecting the step that grew completes the second",
    page.tasks()[1].done === "yes" && page.advanceVisible());
  check("the payment provider grew by 2,280 ms and the rest by tens",
    evaluate("read-slow", {}).rows["seg-payment"].own -
      evaluate("read-typical", {}).rows["seg-payment"].own === 2280 &&
    evaluate("read-slow", {}).rows["seg-stock"].own -
      evaluate("read-typical", {}).rows["seg-stock"].own === 50);
}

console.log("\n=== Three complaints, diagnosed ==================================");

{
  const page = walkTo(fresh(), 5);
  check("three complaints are offered and none is the learner's to slow",
    page.readingControls().join(",") === "read-a,read-b,read-c" &&
    page.delayControls().length === 0);
  check("every step can be named as a first suspect",
    page.pickControls().join(",") === ORDER.join(","));
  check("the complaint is stated beside the drawing",
    page.switcherNote().indexOf("Checkout has been slow") !== -1,
    page.switcherNote());
  check("no hint and no demonstration",
    page.hook("hint").hidden === true && page.advanceVisible() === false);

  page.pick("seg-web");
  check("the longest bar is answered with why it is longest",
    page.feedback().indexOf("contains every call") !== -1, page.feedback());
  check("and it is recorded rather than refused",
    page.tasks()[0].done === "no" && page.foundLines().length === 1);
  page.pick("seg-db");
  check("the order database is where the evidence points in complaint one",
    page.feedback().indexOf(DATA.COPY.diagnose.rightCue) !== -1);

  page.pickReading("read-b");
  check("switching complaint redraws the request",
    page.total() === ms(1920), page.total());
  page.pick("seg-web");
  check("the web front end is answered with its own work, not its bar",
    page.feedback().indexOf("45 ms of it is its own work") !== -1,
    page.feedback());
  page.pick("seg-api");
  page.pickReading("read-c");
  check("the third complaint fails",
    page.total() === ms(3205) && page.outcomeState() === "failed");
  page.pick("seg-db");
  check("a step with no bar is answered with why it has none",
    page.feedback().indexOf("never") !== -1 &&
    page.feedback().indexOf("not a step that is fast") !== -1,
    page.feedback());
  check("all three are named, and not all three are defensible",
    page.tasks()[0].done === "yes" && page.tasks()[1].done === "no");
  page.pick("seg-payment");
  check("three defensible suspects complete the challenge",
    page.tasks()[1].done === "yes" && page.advanceVisible() &&
    page.advanceLabel() === "Finish");
  check("and they are collected as the learner's own",
    page.foundShown() === true && page.foundLines().length === 3);
  check("the three answers are three different steps",
    new Set(DATA.COPY.request.readings
      .filter((r) => r.suspect).map((r) => r.suspect)).size === 3);
}

console.log("\n=== The recap, the checks and the note ===========================");

{
  const page = walkTo(fresh(), 6);
  check("the board is gone, because nothing here is about one request",
    page.hook("board").hidden === true && page.stepRows().length === 0);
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

  const item = DATA.COPY.retrieval.items[0];
  const wrong = item.options.filter((o) => !o.fits)[0];
  page.answer(item.id, wrong.id);
  check("an option that does not follow is answered with the reason",
    page.whyShown(item.id) === wrong.why);
  check("nothing is scored",
    !/score|you got|well done|congratulations/i.test(page.root.shownText));
  check("the recap and the learner's own request are the blocks that ask",
    page.asking().slice().sort().join(",") === "own-work,retrieval");

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it records the complaints the learner diagnosed",
    artefact.markdown.indexOf("Order database") !== -1 &&
    artefact.markdown.indexOf("Payment provider") !== -1 &&
    artefact.markdown.indexOf("Order API") !== -1, artefact.markdown);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A request your users call slow") === -1);
  page.type("request", "  The overnight billing run  ");
  check("what the learner typed goes in, tidied",
    page.artefact().markdown.indexOf(
      "**A request your users call slow** The overnight billing run") !== -1);
  page.goToNote();
  check("and the control beside the fields leads to the note",
    page.root.querySelector("[data-artefact-copy]").focused === true);
}

console.log("\n=== Progressive focus, terms and support =========================");

{
  const page = fresh();
  const bench = [];
  const asking = [];
  const terms = [];
  const hints = [];
  const largest = [];
  for (let at = 0; at < 7; at += 1) {
    bench.push(page.benchShown());
    asking.push(page.asking().join("+") || "-");
    terms.push(page.keyTerms().length);
    hints.push(page.hook("hint").hidden === false);
    largest.push(page.largestShown());
    if (at < 6) { step(page, at); }
  }
  check("the bench appears only where the state hands a dependency over",
    bench.join(",") === DATA.COPY.states
      .map((s) => (s.offer || []).length > 0).join(","), bench.join(","));
  check("nothing asks on the orient state or during the demonstration",
    asking[0] === "-" && asking[1] === "-", asking.join(" | "));
  check("and the recap asks in the workspace instead",
    asking[6] === "retrieval+own-work", asking[6]);
  check("exactly four blocks in the activity may ask",
    page.askingMarkup().slice().sort().join(",") ===
      "bench,own-work,retrieval,tasks");
  check("the six terms are defined across four states, and nowhere twice",
    terms.join(",") === "3,0,1,1,1,0,0", terms.join(","));
  check("only one state carries a hint, and the challenge carries none",
    hints.filter(Boolean).length === 1 && hints[5] === false,
    hints.join(","));
  check("the largest contributor is withdrawn once it is the learner's job",
    largest.join(",") === "true,true,true,true,false,false,false",
    largest.join(","));
}

console.log("\n=== Reset =======================================================");

{
  const page = walkTo(fresh(), 6);
  page.type("request", "something");
  page.answer("ret-cut", "ret-cut-b");
  page.reset();
  const first = snapshot(page);
  walkTo(page, 3);
  page.slow("seg-payment", 4500);
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 7." &&
    page.total() === ms(555));
  check("nothing the learner diagnosed survives a reset",
    page.foundLines().length === 0 && page.hook("found").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="request"]').value === "");
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and reduced motion ==============================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 2);
  one.slow("seg-db", 0);
  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 7." &&
    two.total() === ms(555));
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 3 of 7." &&
    one.total() === ms(555));
  const ids = one.root.querySelectorAll("[data-own]")
    .map((n) => n.getAttribute("id"))
    .concat(two.root.querySelectorAll("[data-own]")
      .map((n) => n.getAttribute("id")));
  check("no id is minted twice across the two copies",
    new Set(ids).size === ids.length);

  const still = walkTo(fresh({ reducedMotion: true }), 6);
  const moving = walkTo(fresh({ reducedMotion: false }), 6);
  check("every stage is the same with motion off",
    snapshot(still) === snapshot(moving));
}

console.log("\n=== The whole journey, walked ===================================");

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
}

console.log("\n" + "=".repeat(64));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
