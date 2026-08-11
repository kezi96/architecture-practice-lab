/* =========================================================================
   The message that arrived twice — a headless run of the activity

       node scripts/test-the-message-that-arrived-twice-run.js

   Run from scripts/test-the-message-that-arrived-twice.py, which skips it
   when node is absent.

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that delivering the
     same key twice produces two effects in one mode and one in the other,
     that switching the mode re-derives the whole ledger from the same queue,
     that an arrival says nothing about its outcome before it is handed over,
     or that reset twice returns the same page.

     THE LEDGER IS DERIVED TWICE. The activity computes it from the mode and
     the recorded keys; this file computes the expected ledger again from the
     estate declaration and compares. A test that transcribed the answers
     would agree with a bug that was in both places.

     The DOM double, the fragment parser and the shell stubs are the same
     shape as the other activities' headless suites: shared test scaffolding,
     not shared activity code.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "integration", "activities",
  "the-message-that-arrived-twice");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: DELIVERY_RULES };")();

const MESSAGES = {};
DATA.COPY.estate.messages.forEach((m) => { MESSAGES[m.id] = m; });
const DELIVERIES = {};
DATA.COPY.estate.deliveries.forEach((d) => { DELIVERIES[d.id] = d; });

/** The ledger a queue would produce, derived independently. */
function expectedLedger(queue, mode) {
  const seen = {};
  const effects = [];
  queue.forEach((id) => {
    const message = MESSAGES[DELIVERIES[id].of];
    if (mode === "naive" || !seen[message.key]) {
      effects.push(message.effect);
      if (mode === "keyed") { seen[message.key] = true; }
    }
  });
  return effects;
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="the-message-that-arrived-twice"]');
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

    /* --- the bench ----------------------------------------------------- */

    waiting: () => root.querySelectorAll("[data-token]")
      .map((n) => n.getAttribute("data-token")),
    handled: () => root.querySelectorAll("[data-handled]")
      .map((n) => n.getAttribute("data-handled")),
    outcomes: () => root.querySelectorAll("[data-handled]").map((n) => ({
      id: n.getAttribute("data-handled"),
      outcome: n.getAttribute("data-outcome"),
      word: n.querySelector(".token__outcome").shownText
    })),
    deliverControls: () => root.querySelectorAll("[data-deliver]")
      .map((n) => n.getAttribute("data-deliver")),
    deliver: function (id) {
      const control = root.querySelector('[data-deliver="' + id + '"]');
      if (!control) { throw new Error("nothing to deliver for " + id); }
      control.click();
    },
    selectArrival: function (id) {
      const token = root.querySelector('[data-token="' + id + '"]') ||
        root.querySelector('[data-handled="' + id + '"]');
      if (!token) { throw new Error("no arrival " + id); }
      token.querySelector(".token__self").click();
    },
    selectReceiver: function () {
      root.querySelector('[data-hook="receiver-self"]').click();
    },
    receiverText: () => page.shown("receiver-self"),
    seenKeys: () => root.querySelector('[data-hook="seen"]')
      .children.map((n) => n.textContent),
    seenNote: () => page.shown("seen-empty"),

    ledger: () => root.querySelectorAll(".effect")
      .map((n) => n.querySelector(".effect__text").textContent),
    ledgerCount: () => page.shown("ledger-count"),

    /* --- the mode ------------------------------------------------------ */

    modeOffered: () =>
      root.querySelector('[data-hook="mode"]').hidden === false,
    modeNow: () => {
      const on = root.querySelectorAll("[data-mode-option]")
        .filter((n) => n.checked)[0];
      return on ? on.getAttribute("data-mode-option") : null;
    },
    setMode: function (value) {
      const input = root.querySelector('[data-mode-option="' + value + '"]');
      root.querySelectorAll("[data-mode-option]").forEach((each) => {
        each.checked = each === input;
      });
      input.dispatch("change");
    },

    /* --- the panel ------------------------------------------------------ */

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

    /* --- the rest -------------------------------------------------------- */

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

/** The intended route through the seven states. */
function step(page, at) {
  if (at === 0) { page.advance(); return; }
  if (at === 1) { page.advance(); page.advance(); return; }
  if (at === 2) {
    ["del-a1", "del-a2"].forEach((id) => page.deliver(id));
    page.advance();
    return;
  }
  if (at === 3) {
    page.setMode("keyed");
    ["del-a1", "del-a2"].forEach((id) => page.deliver(id));
    page.advance();
    return;
  }
  if (at === 4) {
    ["del-a1", "del-a2", "del-a3"].forEach((id) => page.deliver(id));
    page.advance();
    return;
  }
  if (at === 5) {
    page.setMode("keyed");
    ["del-b1", "del-b2", "del-b3"].forEach((id) => page.deliver(id));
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
    waiting: page.waiting(),
    handled: page.handled(),
    outcomes: page.outcomes(),
    deliverControls: page.deliverControls(),
    ledger: page.ledger(),
    ledgerCount: page.ledgerCount(),
    seen: page.seenKeys(),
    seenNote: page.seenNote(),
    modeHidden: page.hook("mode").hidden,
    mode: page.modeNow(),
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
    own: ["receiver", "key", "risk"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== The bench before anything is delivered =========================");

{
  const page = fresh();

  check("one arrival is waiting and nothing has been handed over",
    page.waiting().join(",") === "del-a1" && page.handled().length === 0,
    page.waiting().join(","));
  check("the ledger is empty and says so rather than being blank",
    page.ledger().length === 0 && page.shown("ledger-empty").length > 0);
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false &&
    page.hook("objectives-list").children.length === 3);
  check("the opening control does not claim to deliver anything",
    page.advanceVisible() && !/^deliver/i.test(page.advanceLabel()),
    page.advanceLabel());
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("the handling control is absent where the state fixes the mode",
    page.modeOffered() === false);
  check("no task block is on screen yet", page.asking().length === 0);

  // NO ANSWER LEAKAGE.
  const before = page.root.textContent;
  check("no outcome is on the page before an arrival is handed over",
    before.indexOf(DATA.COPY.bench.outcomeNew) === -1 &&
    before.indexOf(DATA.COPY.bench.outcomeSkipped) === -1);
  check("a naive receiver will not predict what a delivery would do",
    (function () {
      page.selectArrival("del-a1");
      return page.readout().indexOf(DATA.COPY.readout.unknown) !== -1;
    })(), page.readout());
  check("but it does show the key the arrival carries, which is evidence",
    page.readout().indexOf(MESSAGES["msg-p1"].key) !== -1);
}

console.log("\n=== One delivery, one effect =======================================");

{
  const page = fresh();
  page.advance();                                   // 1 -> 2
  check("nothing has been delivered before the demonstration",
    page.handled().length === 0 && page.ledger().length === 0);
  check("the demonstration is a control that says what it does",
    page.advanceLabel() === "Hand it over");

  page.advance();                                   // the worked example
  check("one arrival was handed over and the ledger has one effect",
    page.handled().join(",") === "del-a1" &&
    page.ledger().length === 1, page.ledger().join(" | "));
  check("the effect is the one the message names",
    page.ledger()[0] === MESSAGES["msg-p1"].effect);
  check("the outcome is a word on the arrival",
    page.outcomes()[0].word === DATA.COPY.bench.outcomeNew,
    page.outcomes()[0].word);
  check("the demonstration says the activity did it",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  check("the principle arrives and a route onward with it",
    page.hook("principle").hidden === false &&
    page.advanceVisible() && page.advanceLabel() === "Continue");
  check("a delivery the activity ran is not the learner's own",
    page.foundLines().length === 0);
}

console.log("\n=== The retry, and two effects =====================================");

{
  const page = walkTo(fresh(), 2);

  check("two arrivals are waiting, and one of them is a retry",
    page.waiting().join(",") === "del-a1,del-a2" &&
    DELIVERIES["del-a2"].cause === "retry");
  check("they carry the same key",
    MESSAGES[DELIVERIES["del-a1"].of].key ===
    MESSAGES[DELIVERIES["del-a2"].of].key);
  check("the retry says why it arrived, so nothing looks broken",
    (function () {
      page.selectArrival("del-a2");
      return page.readout().indexOf("acknowledgement") !== -1;
    })(), page.readout());

  page.deliver("del-a1");
  check("the first delivery records an effect",
    page.ledger().length === 1);
  page.deliver("del-a2");
  check("and the second records another, because nothing recognised it",
    page.ledger().length === 2 &&
    page.ledger()[0] === page.ledger()[1], page.ledger().join(" | "));
  check("which is what the estate says should happen in this mode",
    JSON.stringify(page.ledger()) ===
      JSON.stringify(expectedLedger(["del-a1", "del-a2"], "naive")));
  check("the receiver recorded nothing, and says why",
    page.seenKeys().length === 0 &&
    page.seenNote() === DATA.COPY.bench.seenOff, page.seenNote());
  check("the state completes and names the principle",
    page.tasks()[0].done === "yes" &&
    page.hook("principle").hidden === false && page.advanceVisible());
  check("both deliveries are collected as the learner's own",
    page.foundShown() === true && page.foundLines().length === 2);
}

console.log("\n=== The key, and one effect ========================================");

{
  const page = walkTo(fresh(), 3);

  check("the handling control is offered on this state",
    page.modeOffered() === true && page.modeNow() === "naive");
  check("two readings are asked for, in order",
    page.tasks().length === 2 && page.tasks()[0].done === "no");

  page.setMode("keyed");
  check("switching the handling completes the first reading",
    page.tasks()[0].done === "yes" && page.modeNow() === "keyed");
  check("and clears what the old handling produced",
    page.ledger().length === 0 && page.handled().length === 0 &&
    page.waiting().length === 2);
  check("the receiver now says it records keys",
    page.seenNote() === DATA.COPY.bench.seenEmpty, page.seenNote());

  page.deliver("del-a1");
  check("the first delivery records an effect and the key",
    page.ledger().length === 1 &&
    page.seenKeys().join(",") === MESSAGES["msg-p1"].key,
    page.seenKeys().join(","));

  // The readout is evidence, not the answer: it names the key and whether it
  // has been recorded, and leaves the reading to the learner.
  page.selectArrival("del-a2");
  check("the waiting retry is shown to carry a key already recorded",
    page.readout().indexOf(DATA.COPY.readout.sameKey(MESSAGES["msg-p1"].key))
      !== -1, page.readout());

  page.deliver("del-a2");
  check("delivering it records no second effect",
    page.ledger().length === 1, page.ledger().join(" | "));
  check("and the arrival says so in a word",
    page.outcomes()[1].word === DATA.COPY.bench.outcomeSkipped,
    page.outcomes()[1].word);
  check("which is what the estate says should happen in this mode",
    JSON.stringify(page.ledger()) ===
      JSON.stringify(expectedLedger(["del-a1", "del-a2"], "keyed")));
  check("nothing was rejected — both arrivals were accepted",
    page.handled().length === 2);
  check("the state completes", page.advanceVisible());
}

console.log("\n=== The same ledger, derived twice, for every state ================");

/* THE CENTRAL PROPERTY. Whatever the queue and whatever the mode, the ledger
   the activity builds is the ledger the estate implies. */
{
  DATA.COPY.states.forEach((state, at) => {
    if (!state.queue || !state.queue.length) { return; }
    const page = walkTo(fresh(), at);
    const mode = state.modeTarget || state.mode;
    if (state.modeChoice) { page.setMode(mode); }
    state.queue.forEach((id) => page.deliver(id));
    check("state " + (at + 1) + " builds the ledger its queue implies",
      JSON.stringify(page.ledger()) ===
        JSON.stringify(expectedLedger(state.queue, mode)),
      page.ledger().join(" | "));
    check("and every arrival ends up in the delivered list",
      page.handled().length === state.queue.length &&
      page.waiting().length === 0);
  });
}

console.log("\n=== Recognising a repeat is not refusing work ======================");

{
  const page = walkTo(fresh(), 4);
  check("three arrivals, two of them the pair already seen",
    page.waiting().length === 3);
  ["del-a1", "del-a2", "del-a3"].forEach((id) => page.deliver(id));
  check("three arrivals produce two effects",
    page.ledger().length === 2, page.ledger().join(" | "));
  check("the genuinely new message was acted on",
    page.ledger().indexOf(MESSAGES["msg-p2"].effect) !== -1);
  check("and both keys are recorded",
    page.seenKeys().length === 2, page.seenKeys().join(","));
  check("the principle refuses deduplication-as-ignoring",
    page.shown("principle").indexOf("not refusing work") !== -1,
    page.shown("principle"));
}

console.log("\n=== The challenge ==================================================");

{
  const page = walkTo(fresh(), 5);
  check("a different receiver, and three arrivals",
    page.receiverText().indexOf("Fulfilment") !== -1 &&
    page.waiting().length === 3, page.receiverText());
  check("no hint and no demonstration",
    page.hook("hint").hidden === true && page.advanceVisible() === false);

  // Acting on everything is the wrong answer, and the activity lets it happen.
  ["del-b1", "del-b2", "del-b3"].forEach((id) => page.deliver(id));
  check("acting on every message creates three shipments",
    page.ledger().length === 3, page.ledger().join(" | "));
  check("and the state does not complete on that",
    page.tasks()[0].done === "no" && page.advanceVisible() === false);

  page.setMode("keyed");
  check("switching the handling clears the wrong run",
    page.ledger().length === 0 && page.waiting().length === 3);
  ["del-b1", "del-b2", "del-b3"].forEach((id) => page.deliver(id));
  check("and three arrivals now create two shipments",
    page.ledger().length === 2, page.ledger().join(" | "));
  check("the repeated order goes out once",
    page.ledger().filter((line) => line === MESSAGES["msg-o1"].effect)
      .length === 1);
  check("the other order still goes out",
    page.ledger().indexOf(MESSAGES["msg-o2"].effect) !== -1);
  check("the challenge completes and leads to the recap",
    page.advanceVisible() && page.advanceLabel() === "Finish");
}

console.log("\n=== The recap, the checks and the note =============================");

{
  const page = walkTo(fresh(), 6);

  check("the bench is gone, because nothing here is about one queue",
    page.hook("bench").hidden === true && page.waiting().length === 0);
  check("what to ask, and what it does not give you, are separate lists",
    page.hook("recap").hidden === false &&
    page.hook("recap-ask").children.length === 4 &&
    page.hook("recap-limits").children.length === 4);
  check("four unscored checks are offered", page.checkIds().length === 4);

  const positions = DATA.COPY.retrieval.items.map((item) =>
    item.options.findIndex((option) => option.fits));
  check("every check has exactly one option that fits",
    DATA.COPY.retrieval.items.every((item) =>
      item.options.filter((o) => o.fits).length === 1));
  check("and the fitting option is not always in the same position",
    new Set(positions).size > 1, positions.join(","));
  check("nor first in every one of them",
    positions.some((at) => at > 0), positions.join(","));

  const first = DATA.COPY.retrieval.items[0];
  const wrong = first.options.filter((o) => !o.fits)[0];
  page.answer(first.id, wrong.id);
  check("an option that does not follow is answered with the reason",
    page.whyShown(first.id) === wrong.why);
  check("and it stays pressable",
    page.root.querySelector('[data-option="' + wrong.id + '"]').disabled
      !== true);
  check("nothing is scored",
    !/score|you got|well done|congratulations/i.test(page.root.shownText));
  check("the recap and the learner's own receiver are the blocks that ask",
    page.asking().slice().sort().join(",") === "own-work,retrieval",
    page.asking().join(","));

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it records the deliveries the learner ran",
    artefact.markdown.indexOf(DATA.COPY.bench.outcomeSkipped) !== -1 &&
    artefact.markdown.indexOf("order-8841") !== -1, artefact.markdown);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A receiver you work on") === -1);
  check("and the note says what it is a simplification of",
    artefact.markdown.indexOf(DATA.COPY.artefactNote) !== -1);

  page.type("receiver", "  Billing consumer  ");
  check("what the learner typed goes in, tidied",
    page.artefact().markdown
      .indexOf("**A receiver you work on** Billing consumer") !== -1);
  page.goToNote();
  check("and the control beside the fields leads to the note",
    page.root.querySelector("[data-artefact-copy]").focused === true);
}

console.log("\n=== Progressive focus, terms and support ===========================");

{
  const page = fresh();
  const modes = [];
  const asking = [];
  const terms = [];
  const hints = [];
  for (let at = 0; at < 7; at += 1) {
    modes.push(page.modeOffered());
    asking.push(page.asking().join("+") || "-");
    terms.push(page.keyTerms().length);
    hints.push(page.hook("hint").hidden === false);
    if (at < 6) { step(page, at); }
  }
  check("the handling control appears only where the learner chooses it",
    modes.join(",") === DATA.COPY.states
      .map((s) => Boolean(s.modeChoice)).join(","), modes.join(","));
  check("nothing asks on the orient state or during the demonstration",
    asking[0] === "-" && asking[1] === "-", asking.join(" | "));
  check("the four practice states ask in the panel",
    asking[2] === "tasks" && asking[3] === "tasks" &&
    asking[4] === "tasks" && asking[5] === "tasks", asking.join(" | "));
  check("and the recap asks in the workspace instead",
    asking[6] === "retrieval+own-work", asking[6]);
  check("exactly three blocks in the activity may ask",
    page.askingMarkup().slice().sort().join(",") ===
      "own-work,retrieval,tasks", page.askingMarkup().join(","));
  check("the five terms are defined across three states, and nowhere twice",
    terms.join(",") === "1,0,2,2,0,0,0", terms.join(","));
  check("only one state carries a hint, and the challenge carries none",
    hints.filter(Boolean).length === 1 && hints[5] === false,
    hints.join(","));
}

console.log("\n=== Reset ==========================================================");

{
  const page = walkTo(fresh(), 6);
  page.type("receiver", "something");
  page.answer("ret-cause", "ret-cause-b");

  page.reset();
  const first = snapshot(page);
  walkTo(page, 3);
  page.setMode("keyed");
  page.deliver("del-a1");
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 7." &&
    page.ledger().length === 0 && page.handled().length === 0 &&
    page.readoutShown() === false);
  check("nothing the learner ran survives a reset",
    page.foundLines().length === 0 && page.hook("found").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="receiver"]').value === "");
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and reduced motion =================================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 2);
  one.deliver("del-a1");
  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 7." &&
    two.ledger().length === 0);
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 3 of 7." &&
    one.ledger().length === 1);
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

console.log("\n=== The whole journey, walked ======================================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 7; at += 1) {
    seen.push({
      title: page.hook("panel-title").textContent,
      progress: page.hook("progress").textContent,
      signal: page.hook("signal").hidden
        ? null : page.hook("signal-text").textContent
    });
    if (at < 6) {
      step(page, at);
      seen[at].advanceText = page.hook("advance").textContent;
    }
  }
  check("every state is reached and has its own title",
    seen.length === 7 && new Set(seen.map((s) => s.title)).size === 7,
    seen.map((s) => s.title).join(" | "));
  check("the progress count is truthful",
    seen.every((s, at) => s.progress === "Step " + (at + 1) + " of 7."));
  check("only one control says Finish, and it is the one into the recap",
    seen.filter((s) => s.advanceText === "Finish").length === 1 &&
    seen[5].advanceText === "Finish",
    seen.map((s) => s.advanceText).join(","));
  check("the focus is never left on nothing", page.lastFocusHook() !== null);
}

console.log("\n" + "=".repeat(68));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
