/* =========================================================================
   Draw the boundary — a headless run of the activity

       node scripts/test-draw-the-boundary-run.js

   Run from scripts/test-draw-the-boundary.py, which skips it when node is
   absent so the Python checks never gain a dependency they cannot satisfy.

   WHY THIS EXISTS
     The Python tests read the source. They can prove that a control is
     declared on every leg and that a term is defined before it is used; they
     cannot prove that moving a part across the line recomputes which legs
     cross, that a leg says nothing about the boundary until the flow has been
     run, that the question shown for a crossing is that crossing's own, or
     that reset twice returns the same page. Those are properties of the
     running activity, and this file runs it.

     THE CROSSINGS ARE DERIVED TWICE. The activity computes them from the
     boundary; this file computes them again from the estate declaration, and
     compares. A test that transcribed the expected answers would agree with a
     bug that was in both places.

     It builds a very small DOM — enough to parse the committed activity.html,
     create elements, set text and dispatch events — and then concatenates
     copy.js and activity.js into one function body, which is what the
     standalone build does to the same two files. ActivityShell and
     ArtefactExport are stubbed: they are shared components with their own
     tests, and what is under test here is this activity's own behaviour.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "identity", "activities",
  "draw-the-boundary");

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

/** The estate and the copy, as data, so every expectation below is computed
    from the same declaration the activity renders rather than transcribed. */
const DATA = new Function(
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: BOUNDARY_RULES };")();

const SYSTEMS = {};
DATA.COPY.estate.systems.forEach((each) => { SYSTEMS[each.id] = each; });
const LEGS = {};
DATA.COPY.estate.flows.forEach((flow) => {
  flow.legs.forEach((leg) => { LEGS[leg.id] = leg; });
});

function flowOf(id) {
  return DATA.COPY.estate.flows.filter((flow) => flow.id === id)[0];
}

/** The crossings, derived independently of the activity. */
function expectedCrossings(flowId, insideList) {
  const within = {};
  insideList.forEach((id) => { within[id] = true; });
  return flowOf(flowId).legs
    .filter((leg) => Boolean(within[leg.from]) !== Boolean(within[leg.to]))
    .map((leg) => leg.id);
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="draw-the-boundary"]');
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

  /* The real shared component, not a stub: what the defined terms produce is
     part of what some of these tests are about. */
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

    /* --- the canvas ---------------------------------------------------- */

    systems: () => root.querySelectorAll(".system")
      .map((n) => n.getAttribute("data-system")),
    insideIds: () => root.querySelector('[data-hook="inside"]')
      .querySelectorAll(".system").map((n) => n.getAttribute("data-system")),
    outsideIds: () => root.querySelector('[data-hook="outside"]')
      .querySelectorAll(".system").map((n) => n.getAttribute("data-system")),
    cardText: (id) => root.querySelector('[data-system="' + id + '"]')
      .querySelector(".system__self").textContent,
    cardShown: (id) => root.querySelector('[data-system="' + id + '"]')
      .querySelector(".system__self").shownText,
    marks: () => root.querySelectorAll(".system").map((n) => ({
      id: n.getAttribute("data-system"),
      mark: n.getAttribute("data-mark"),
      badge: n.querySelector(".system__badge").shownText
    })),
    moveControls: () => root.querySelectorAll("[data-move]")
      .map((n) => n.getAttribute("data-move")),
    move: function (id) {
      const control = root.querySelector('[data-move="' + id + '"]');
      if (!control) { throw new Error("no move control for " + id); }
      control.click();
    },
    selectSystem: function (id) {
      const card = root.querySelector('[data-system="' + id + '"]');
      if (!card) { throw new Error("no card for " + id); }
      card.querySelector(".system__self").click();
    },

    /* --- the crossings drawn on the line -------------------------------- */

    crossings: () => root.querySelectorAll("[data-crossing]")
      .map((n) => n.getAttribute("data-crossing")),
    crossingText: () => root.querySelectorAll("[data-crossing]")
      .map((n) => n.shownText),
    selectCrossing: function (id) {
      const chip = root.querySelector('[data-crossing="' + id + '"]');
      if (!chip) { throw new Error("no crossing chip for " + id); }
      chip.querySelector(".crossing__self").click();
    },
    crossingsNote: () => page.shown("crossings-note"),

    /* --- the flow -------------------------------------------------------- */

    flowShown: () =>
      root.querySelector('[data-hook="flow"]').hidden === false,
    flowName: () => page.shown("flow-title"),
    legIds: () => root.querySelectorAll(".leg")
      .map((n) => n.getAttribute("data-leg")),
    verdicts: () => root.querySelectorAll(".leg").map((n) => ({
      id: n.getAttribute("data-leg"),
      verdict: n.getAttribute("data-verdict"),
      word: n.querySelector(".leg__verdict").shownText
    })),
    run: function () {
      const button = root.querySelector('[data-hook="run"]');
      if (button.hidden) { throw new Error("there is no run control"); }
      button.click();
    },
    runLabel: () => root.querySelector('[data-hook="run"]').textContent,
    selectLeg: function (id) {
      const row = root.querySelector('[data-leg="' + id + '"]');
      if (!row) { throw new Error("no leg row for " + id); }
      row.querySelector(".leg__self").click();
    },

    /* --- the readout ------------------------------------------------------ */

    readout: () => root.querySelector('[data-hook="readout-body"]').shownText,
    readoutShown: () =>
      root.querySelector('[data-hook="readout-body"]').hidden === false,
    readoutLabels: () => root.querySelectorAll(".readout__label")
      .map((n) => n.textContent),

    /* --- the panel -------------------------------------------------------- */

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
    lastFocusHook: () => (LAST_FOCUS === null ? null
      : (LAST_FOCUS.getAttribute("data-hook") || LAST_FOCUS.className)),

    /* --- blocks that ask -------------------------------------------------- */

    asking: () => root.querySelectorAll(".task-block")
      .filter((block) => block.hidden === false)
      .map((block) => block.getAttribute("data-hook")),
    askingMarkup: () => root.querySelectorAll(".task-block")
      .map((block) => block.getAttribute("data-hook")),

    /* --- the retrieval check ---------------------------------------------- */

    checkIds: () => root.querySelectorAll(".check")
      .map((n) => n.getAttribute("data-check")),
    optionIds: (item) =>
      root.querySelector('[data-check="' + item + '"]')
        .querySelectorAll("[data-option]")
        .map((n) => n.getAttribute("data-option")),
    answer: function (item, option) {
      root.querySelector('[data-check="' + item + '"]')
        .querySelector('[data-option="' + option + '"]').click();
    },
    whyShown: (item) => {
      const why = root.querySelector('[data-check="' + item + '"]')
        .querySelector("[data-why]");
      return why.hidden ? "" : why.textContent;
    },

    /* --- the rest ---------------------------------------------------------- */

    foundShown: () =>
      root.querySelector('[data-hook="found"]').hidden === false,
    foundLines: () => root.querySelector('[data-hook="found-list"]')
      .children.map((item) => item.textContent),
    type: function (id, value) {
      const input = root.querySelector('[data-own="' + id + '"]');
      if (!input) { throw new Error("no own-work field " + id); }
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
  if (at === 2) { page.selectLeg("leg-b3"); page.advance(); return; }
  if (at === 3) {
    ["sys-console", "sys-api", "sys-db"].forEach((id) => page.move(id));
    page.run();
    page.advance();
    return;
  }
  if (at === 4) {
    page.run();
    page.selectLeg("leg-a1");
    page.advance();
    return;
  }
  if (at === 5) { page.move("sys-db"); page.run(); page.advance(); return; }
  if (at === 6) {
    page.move("sys-pay");
    page.run();
    page.selectCrossing("leg-r1");
    page.selectCrossing("leg-r3");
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
    inside: page.insideIds(),
    outside: page.outsideIds(),
    moves: page.moveControls(),
    marks: page.marks(),
    crossings: page.crossings(),
    crossingsNote: page.crossingsNote(),
    flowHidden: page.hook("flow").hidden,
    legs: page.legIds(),
    verdicts: page.verdicts(),
    runLabel: page.runLabel(),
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
    own: ["estate", "crossing", "evidence"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    artefact: page.hook("artefact-lead").textContent,
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== The estate before a line is drawn ==============================");

{
  const page = fresh();

  check("every part of the estate is a card",
    page.systems().length === DATA.COPY.estate.systems.length,
    String(page.systems().length));
  check("no boundary is drawn yet, so everything is outside",
    page.insideIds().length === 0 &&
    page.outsideIds().length === DATA.COPY.estate.systems.length);
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false &&
    page.hook("objectives-list").children.length === 3);
  check("the opening state has an action, and it says what it does",
    page.advanceVisible() && page.advanceLabel() === "Place the first boundary");
  check("nothing is selected, and the readout says so rather than being blank",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("no flow is on screen, because none has been introduced",
    page.flowShown() === false && page.legIds().length === 0);
  check("no crossing is drawn",
    page.crossings().length === 0);
  check("the simplification is stated beside the canvas",
    page.shown("canvas-note") === DATA.COPY.canvas.note);

  // APL-INT-06. Nothing offered inert, and no control without a job.
  check("nothing on the page is a disabled form control",
    page.disabledControls().length === 0);
  check("the move controls are absent where the state asks for no boundary",
    page.moveControls().length === 0);
  check("no task block is on screen yet", page.asking().length === 0);

  // APL-INT-05. Nothing about a reading the learner will be asked for.
  const before = page.root.textContent;
  check("no crossing question is in the document yet",
    before.indexOf("What proves who sent this") === -1 &&
    before.indexOf(DATA.COPY.flow.crosses) === -1, before.slice(0, 120));
  check("no recap, retrieval or own-work block is on screen yet",
    page.hook("recap").hidden === true &&
    page.hook("retrieval").hidden === true &&
    page.hook("own-work").hidden === true);
}

console.log("\n=== Three separate facts, on every card ============================");

{
  const page = fresh();
  page.selectSystem("sys-api");

  // The whole reason the estate has three fields rather than one.
  check("the readout keeps operator, reachability and identity apart",
    page.readoutLabels().join("|") ===
      [DATA.COPY.readout.operatorLabel, DATA.COPY.readout.reachLabel,
        DATA.COPY.readout.identityLabel, DATA.COPY.readout.sideLabel].join("|"),
    page.readoutLabels().join("|"));
  check("a part on a private network still demands evidence",
    /private/i.test(SYSTEMS["sys-api"].reach) &&
    /token/i.test(SYSTEMS["sys-api"].identity),
    SYSTEMS["sys-api"].reach + " / " + SYSTEMS["sys-api"].identity);
  check("and the readout shows both without merging them",
    page.readout().indexOf(SYSTEMS["sys-api"].reach) !== -1 &&
    page.readout().indexOf(SYSTEMS["sys-api"].identity) !== -1);

  // APL-ACC-02. A reader who cannot see the two regions still has to be able
  // to answer which side a part is on.
  const missing = DATA.COPY.estate.systems.filter((each) =>
    page.cardText(each.id).indexOf(DATA.COPY.canvas.sideOutside) === -1);
  check("every card says which side of the line it is on, in a sentence",
    missing.length === 0, missing.map((n) => n.name).join(", "));
  check("and says what kind of thing it is, in a word",
    DATA.COPY.estate.systems.every((each) =>
      page.cardShown(each.id)
        .indexOf(DATA.COPY.kindWords[each.kind]) !== -1));
}

console.log("\n=== The worked crossing ============================================");

{
  const page = fresh();
  page.advance();                                   // 1 -> 2

  check("the boundary is drawn for the learner on the worked state",
    page.insideIds().slice().sort().join(",") ===
      DATA.COPY.states[1].inside.slice().sort().join(","),
    page.insideIds().join(","));
  check("and it cannot be moved, because it was not the learner's to draw",
    page.moveControls().length === 0);
  check("the flow is named and its legs are listed",
    page.flowShown() === true && page.legIds().length === 3 &&
    page.flowName() === flowOf("flow-book").name);

  // NO ANSWER LEAKAGE, and it is the whole reason running is an action.
  check("before it is run, no leg says anything about the boundary",
    page.verdicts().every((each) => each.verdict === "unrun" &&
      each.word === DATA.COPY.flow.unrun),
    JSON.stringify(page.verdicts()));
  check("and no crossing is drawn on the line",
    page.crossings().length === 0 &&
    page.crossingsNote() === DATA.COPY.canvas.crossingsUnrun);
  check("the demonstration is a control that says what it does",
    page.advanceLabel() === "Read the guest flow".replace("Read", "Run"),
    page.advanceLabel());

  page.advance();                                   // the worked example

  const wanted = expectedCrossings("flow-book", DATA.COPY.states[1].inside);
  check("running it marks exactly the legs that cross",
    page.crossings().join(",") === wanted.join(","),
    page.crossings().join(",") + " wanted " + wanted.join(","));
  check("and there is exactly one of them on this boundary",
    wanted.length === 1 && wanted[0] === "leg-b1", wanted.join(","));
  check("the crossing chip carries the word before it is a chip",
    page.crossingText()[0].indexOf(DATA.COPY.canvas.crossingWord) !== -1,
    page.crossingText().join(" | "));
  check("the demonstration says the activity did it",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  check("the principle is named once the demonstration has been watched",
    page.hook("principle").hidden === false);
  check("and only then is there a route onward",
    page.advanceVisible() && page.advanceLabel() === "Continue");
  check("a worked selection is not recorded as the learner's own reading",
    page.foundLines().length === 0);
}

console.log("\n=== The crossing computed, for every boundary the states ask =======");

/* THE CENTRAL PROPERTY. Whatever the boundary, the legs the activity marks
   are exactly the legs the estate says cross it — derived here a second time
   rather than transcribed. */
{
  DATA.COPY.states.forEach((state, at) => {
    if (!state.flow) { return; }
    const page = walkTo(fresh(), at);
    page.run();
    const wanted = expectedCrossings(state.flow, state.inside);
    check("state " + (at + 1) + " marks the crossings its boundary implies",
      page.crossings().join(",") === wanted.join(","),
      page.crossings().join(",") + " wanted " + wanted.join(","));

    const words = {};
    page.verdicts().forEach((each) => { words[each.id] = each.word; });
    const wrong = flowOf(state.flow).legs.filter((leg) =>
      words[leg.id] !== (wanted.indexOf(leg.id) !== -1
        ? DATA.COPY.flow.crosses
        : words[leg.id]));
    check("and every leg row says which of the three it is",
      wrong.length === 0 &&
      flowOf(state.flow).legs.every((leg) =>
        [DATA.COPY.flow.crosses, DATA.COPY.flow.inside,
          DATA.COPY.flow.outside].indexOf(words[leg.id]) !== -1),
      JSON.stringify(words));
  });
}

console.log("\n=== Inside the line, and still controlled ==========================");

{
  const page = walkTo(fresh(), 2);
  const legB3 = LEGS["leg-b3"];

  check("both ends of the leg are inside the boundary this state draws",
    DATA.COPY.states[2].inside.indexOf(legB3.from) !== -1 &&
    DATA.COPY.states[2].inside.indexOf(legB3.to) !== -1);
  check("one reading is asked for, and the block says so",
    page.tasksShown() === true && page.tasks().length === 1 &&
    page.asking().join(",") === "tasks");
  check("there is no route onward while it is outstanding",
    page.advanceVisible() === false);

  page.selectLeg("leg-b3");
  check("selecting it completes the reading",
    page.tasks()[0].done === "yes" && page.advanceVisible());
  check("and the leg still carries a control",
    page.readout().indexOf(legB3.control) !== -1, page.readout());
  check("the feedback says the line did not remove it",
    page.shown("feedback").indexOf("still carries") !== -1,
    page.shown("feedback"));

  // APL-TEC. The misreading this activity exists to remove.
  check("no copy anywhere says inside the boundary is trusted",
    !/inside[^.]{0,40}(?:is|means)[^.]{0,20}(?:trusted|safe|secure)\b/i
      .test(page.root.shownText), page.root.shownText.slice(0, 200));
  check("and the principle says the questions change rather than stop",
    page.shown("principle").indexOf("not where they stop") !== -1 ||
    page.shown("principle").indexOf("not a place where trust is granted")
      !== -1, page.shown("principle"));
}

console.log("\n=== Moving a part moves the crossings ==============================");

{
  const page = walkTo(fresh(), 3);

  check("the boundary starts around one part only",
    page.insideIds().join(",") === "sys-site", page.insideIds().join(","));
  check("and now the move controls exist, one per part",
    page.moveControls().length === DATA.COPY.estate.systems.length,
    String(page.moveControls().length));

  page.run();
  const before = page.crossings().slice();
  check("with the line around the website, the flow crosses it twice",
    before.join(",") ===
      expectedCrossings("flow-book", ["sys-site"]).join(",") &&
    before.length === 2, before.join(","));

  // The manipulation, and the reason the mechanic is worth having.
  page.move("sys-api");
  check("moving a part redraws which region it is in",
    page.insideIds().indexOf("sys-api") !== -1 &&
    page.outsideIds().indexOf("sys-api") === -1);
  check("and the last run is withdrawn, because it described another boundary",
    page.crossings().length === 0 &&
    page.crossingsNote() === DATA.COPY.canvas.crossingsUnrun &&
    page.verdicts().every((each) => each.verdict === "unrun"));

  page.run();
  check("running again gives the crossings of the boundary that now exists",
    page.crossings().join(",") ===
      expectedCrossings("flow-book", ["sys-site", "sys-api"]).join(","),
    page.crossings().join(","));

  ["sys-console", "sys-db"].forEach((id) => page.move(id));
  check("completing the boundary completes the first reading",
    page.tasks()[0].done === "yes", JSON.stringify(page.tasks()));
  check("but running it again is still outstanding",
    page.tasks()[1].done === "no" && page.advanceVisible() === false);

  page.run();
  check("and running it now leaves one crossing where there were two",
    page.crossings().length === 1 &&
    page.crossings()[0] === "leg-b1", page.crossings().join(","));
  check("which completes the state",
    page.tasks().every((task) => task.done === "yes") &&
    page.advanceVisible() && page.hook("principle").hidden === false);
}

console.log("\n=== A colleague on the other side of the line ======================");

{
  const page = walkTo(fresh(), 4);

  check("the agent flow is on screen",
    page.flowName() === flowOf("flow-admin").name);
  check("the Support agent is outside the boundary",
    page.outsideIds().indexOf("sys-agent") !== -1);
  // The other half of the misconception, held as data.
  check("and no state anywhere asks for that party inside it",
    DATA.COPY.states.every((state) =>
      (state.inside || []).indexOf(DATA.RULES.requireTrustedOutsider) === -1 &&
      (state.target || []).indexOf(DATA.RULES.requireTrustedOutsider) === -1));
  check("they are nonetheless a colleague, said in the estate",
    /staff/i.test(SYSTEMS["sys-agent"].operator),
    SYSTEMS["sys-agent"].operator);

  page.run();
  check("one leg crosses, and it is the person arriving",
    page.crossings().join(",") === "leg-a1", page.crossings().join(","));

  page.selectLeg("leg-a1");
  check("the crossing shows the question it raises, and only then",
    page.readout().indexOf(LEGS["leg-a1"].raises) !== -1 &&
    page.readout().indexOf(LEGS["leg-a1"].abuse) !== -1, page.readout());
  check("the state completes", page.tasks().every((t) => t.done === "yes"));
  check("and the principle refuses outside-means-untrusted",
    page.shown("principle").indexOf("Outside does not mean untrusted") !== -1,
    page.shown("principle"));
}

console.log("\n=== A part changes hands ===========================================");

{
  const page = walkTo(fresh(), 5);

  page.run();
  check("before the move, the API-to-database leg crosses nothing",
    page.crossings().indexOf("leg-b3") === -1, page.crossings().join(","));
  const insideVerdict = page.verdicts()
    .filter((each) => each.id === "leg-b3")[0];
  check("and says so on its row",
    insideVerdict.word === DATA.COPY.flow.inside, insideVerdict.word);

  page.move("sys-db");
  page.run();
  check("after it, the same leg is a crossing",
    page.crossings().indexOf("leg-b3") !== -1, page.crossings().join(","));
  page.selectLeg("leg-b3");
  check("and it now raises a question it did not raise before",
    page.readout().indexOf(LEGS["leg-b3"].raises) !== -1);
  check("the control on it never changed",
    page.readout().indexOf(LEGS["leg-b3"].control) !== -1);
  check("the state completes on the move and the run",
    page.tasks().every((task) => task.done === "yes") &&
    page.advanceVisible());
}

console.log("\n=== The challenge ==================================================");

{
  const page = walkTo(fresh(), 6);

  check("a flow the learner has not run is on screen",
    page.flowName() === flowOf("flow-refund").name);
  check("and the boundary starts with the partner drawn inside it",
    page.insideIds().indexOf("sys-pay") !== -1);
  check("no hint and no demonstration",
    page.hook("hint").hidden === true && page.advanceVisible() === false);
  /* THE CHALLENGE ASKS FOR OUTCOMES, NOT STEPS. It no longer says which part
     is on the wrong side, and there is no separate "run the flow" reading:
     the crossings are the reading, and a flow run against the wrong line
     produces the wrong ones. */
  check("two readings are asked for", page.tasks().length === 2);

  page.move("sys-pay");
  check("correcting the line completes the first",
    page.tasks()[0].done === "yes");

  page.run();
  const wanted = expectedCrossings("flow-refund", DATA.COPY.states[6].target);
  check("the refund flow meets the line twice",
    page.crossings().join(",") === wanted.join(",") && wanted.length === 2,
    page.crossings().join(","));
  check("the task counts them without having said how many first",
    page.tasks()[1].state === DATA.COPY.tasks.crossingsProgress(0, 2),
    page.tasks()[1].state);
  check("and the task text does not name the count",
    !/\btwo\b|\b2\b/i.test(page.tasks()[1].text), page.tasks()[1].text);

  page.selectCrossing("leg-r1");
  check("reading one of them counts one",
    page.tasks()[1].state === DATA.COPY.tasks.crossingsProgress(1, 2) &&
    page.tasks()[1].done === "no", page.tasks()[1].state);
  check("and it is collected as the learner's own",
    page.foundShown() === true && page.foundLines().length === 1);

  page.selectCrossing("leg-r3");
  check("reading the other completes the challenge",
    page.tasks()[1].done === "yes" && page.advanceVisible());
  check("the two crossings raise different questions",
    LEGS["leg-r1"].raises !== LEGS["leg-r3"].raises);
  check("and the control into the recap says the teaching is done",
    page.advanceLabel() === "Finish");
}

console.log("\n=== The recap, the checks and the note =============================");

{
  const page = walkTo(fresh(), 7);

  check("the canvas is gone, because nothing here is about one boundary",
    page.hook("canvas").hidden === true && page.systems().length === 0);
  check("the readout goes with it",
    page.hook("readout").hidden === true && page.readout() === "");
  check("what to ask, and what it does not settle, are separate lists",
    page.hook("recap").hidden === false &&
    page.hook("recap-ask").children.length === 4 &&
    page.hook("recap-limits").children.length === 4);
  check("six unscored checks are offered",
    page.checkIds().length === 6, page.checkIds().join(","));

  // APL-OUT-03. Authored order, and not the same position every time.
  const positions = DATA.COPY.retrieval.items.map((item) =>
    item.options.findIndex((option) => option.fits));
  check("every check has exactly one option that fits",
    DATA.COPY.retrieval.items.every((item) =>
      item.options.filter((option) => option.fits).length === 1));
  check("and it is not in the same position in all of them",
    new Set(positions).size > 1, positions.join(","));
  check("nor first in every one of them",
    positions.some((at) => at > 0), positions.join(","));

  const first = DATA.COPY.retrieval.items[0];
  const wrong = first.options.filter((option) => !option.fits)[0];
  page.answer(first.id, wrong.id);
  check("an option that does not follow is answered with the reason",
    page.whyShown(first.id) === wrong.why, page.whyShown(first.id));
  check("and it stays pressable",
    page.root.querySelector('[data-option="' + wrong.id + '"]').disabled
      !== true);
  check("nothing is scored anywhere",
    !/score|you got|well done|congratulations|out of 4/i
      .test(page.root.shownText));

  check("the learner's own estate is asked about, and marked as a task",
    page.hook("own-work").hidden === false &&
    page.asking().slice().sort().join(",") === "own-work,retrieval",
    page.asking().join(","));

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it records the boundary the learner ended with",
    artefact.markdown.indexOf("Booking website") !== -1 &&
    artefact.markdown.indexOf(DATA.COPY.artefactOutsideHeading) !== -1);
  check("and the crossings they read, with what protects each",
    artefact.markdown.indexOf(LEGS["leg-r1"].control) !== -1 &&
    artefact.markdown.indexOf(LEGS["leg-r3"].control) !== -1,
    artefact.markdown);
  check("nothing the activity selected for them is reported as theirs",
    artefact.markdown.indexOf(LEGS["leg-b1"].control) === -1);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A system you work on") === -1);
  check("and the note says what it is a simplification of",
    artefact.markdown.indexOf(DATA.COPY.artefactNote) !== -1);

  page.type("estate", "  Claims platform  ");
  const filled = page.artefact();
  check("what the learner typed goes in, tidied",
    filled.markdown.indexOf("**A system you work on** Claims platform") !== -1,
    filled.markdown);
  page.goToNote();
  check("and the control beside the fields leads to the note",
    page.root.querySelector("[data-artefact-copy]").focused === true &&
    page.shown("own-confirm").length > 0);
}

console.log("\n=== The note before the end ========================================");

{
  const page = fresh();
  check("the note is not offered as ready at the start",
    page.artefact().ready === false &&
    page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "pending");
  check("and it says what is missing",
    page.artefact().reason === DATA.COPY.artefactNotReady);
  walkTo(page, 6);
  check("it is still not ready one state from the end",
    page.artefact().ready === false);
}

console.log("\n=== Progressive focus ==============================================");

{
  /* The move controls are the one thing that comes and goes, and only on the
     states that ask for a boundary. A control with no job is absent. */
  const page = fresh();
  const movable = [];
  const asking = [];
  const flows = [];
  for (let at = 0; at < 8; at += 1) {
    movable.push(page.moveControls().length > 0);
    asking.push(page.asking().join("+") || "-");
    flows.push(page.flowShown());
    if (at < 7) { step(page, at); }
  }
  check("the move controls appear only where the boundary is the learner's",
    movable.join(",") === "false,false,false,true,false,true,true,false",
    movable.join(","));
  check("and that matches what every state declares",
    movable.join(",") === DATA.COPY.states
      .map((state) => Boolean(state.movable)).join(","),
    movable.join(","));
  check("the flow is on screen only where there is one to run",
    flows.join(",") === DATA.COPY.states
      .map((state) => Boolean(state.flow)).join(","), flows.join(","));
  check("nothing asks on the orient state or during the demonstration",
    asking[0] === "-" && asking[1] === "-", asking.join(" | "));
  check("the guided and challenge states ask in the panel",
    asking[2] === "tasks" && asking[3] === "tasks" && asking[4] === "tasks" &&
    asking[5] === "tasks" && asking[6] === "tasks", asking.join(" | "));
  check("and the recap asks in the workspace instead",
    asking[7] === "retrieval+own-work", asking[7]);
  check("exactly three blocks in the activity may ask",
    page.askingMarkup().slice().sort().join(",") ===
      "own-work,retrieval,tasks", page.askingMarkup().join(","));
}

console.log("\n=== Terms, and support reducing ====================================");

{
  const page = fresh();
  const terms = [];
  const hints = [];
  for (let at = 0; at < 8; at += 1) {
    terms.push(page.keyTerms().length);
    hints.push(page.hook("hint").hidden === false);
    if (at < 7) { step(page, at); }
  }
  check("the five terms are defined across four states, and nowhere twice",
    terms.join(",") === "1,2,1,0,1,0,0,0", terms.join(","));
  check("only the two guided states carry a hint",
    hints.join(",") === "false,false,true,true,false,false,false,false",
    hints.join(","));
  check("the challenge carries none", hints[6] === false);
}

console.log("\n=== Reset ==========================================================");

{
  const page = walkTo(fresh(), 7);
  page.type("estate", "something");
  page.answer("ret-inside", "ret-inside-b");

  page.reset();
  const first = snapshot(page);
  walkTo(page, 4);
  page.run();
  page.selectLeg("leg-a1");
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 8." &&
    page.insideIds().length === 0 &&
    page.marks().every((each) => each.mark === null) &&
    page.readoutShown() === false);
  check("no crossing the learner read survives a reset",
    page.foundLines().length === 0 && page.hook("found").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="estate"]').value === "");
  check("nor any check they answered",
    page.hook("retrieval").hidden === true && page.checkIds().length === 0);
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies on one page =========================================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });

  walkTo(one, 3);
  one.move("sys-api");

  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 8." &&
    two.insideIds().length === 0);
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 4 of 8." &&
    one.insideIds().indexOf("sys-api") !== -1);

  two.advance();
  check("the second copy moves on its own",
    two.hook("progress").textContent === "Step 2 of 8." &&
    one.hook("progress").textContent === "Step 4 of 8.");

  const ids = one.root.querySelectorAll("[data-own]")
    .map((n) => n.getAttribute("id"))
    .concat(two.root.querySelectorAll("[data-own]")
      .map((n) => n.getAttribute("id")));
  check("no id is minted twice across the two copies",
    new Set(ids).size === ids.length, ids.join(","));
}

console.log("\n=== Reduced motion loses nothing ===================================");

{
  const still = walkTo(fresh({ reducedMotion: true }), 7);
  const moving = walkTo(fresh({ reducedMotion: false }), 7);
  check("every stage of the reading is the same either way",
    snapshot(still) === snapshot(moving));

  const stillEarly = walkTo(fresh({ reducedMotion: true }), 5);
  const movingEarly = walkTo(fresh({ reducedMotion: false }), 5);
  stillEarly.move("sys-db");
  stillEarly.run();
  movingEarly.move("sys-db");
  movingEarly.run();
  check("including a move and a run",
    snapshot(stillEarly) === snapshot(movingEarly));
}

console.log("\n=== The whole journey, walked ======================================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 8; at += 1) {
    seen.push({
      title: page.hook("panel-title").textContent,
      progress: page.hook("progress").textContent,
      signal: page.hook("signal").hidden
        ? null : page.hook("signal-text").textContent,
      tasks: page.tasks().length
    });
    if (at < 7) {
      step(page, at);
      seen[at].advanceText = page.hook("advance").textContent;
    }
  }

  check("every state is reached and has its own title",
    seen.length === 8 && new Set(seen.map((s) => s.title)).size === 8,
    seen.map((s) => s.title).join(" | "));
  check("the progress count is truthful",
    seen.every((s, at) => s.progress === "Step " + (at + 1) + " of 8."),
    seen.map((s) => s.progress).join(" "));
  check("only one control says Finish, and it is the one into the recap",
    seen.filter((s) => s.advanceText === "Finish").length === 1 &&
    seen[6].advanceText === "Finish",
    seen.map((s) => s.advanceText).join(","));
  check("the signal is on the states that introduce something, and no others",
    seen.map((s) => s.signal).join("|") ===
      "|Crossing|Inside is not a free pass||Least privilege|||",
    seen.map((s) => s.signal).join("|"));
  check("the focus is never left on nothing",
    page.lastFocusHook() !== null);
}

console.log("\n" + "=".repeat(68));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
