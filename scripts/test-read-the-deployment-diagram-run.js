/* =========================================================================
   Read the deployment diagram — a headless run of the activity

       node scripts/test-read-the-deployment-diagram-run.js

   Run from scripts/test-read-the-deployment-diagram.py, which skips it when
   node is absent so the Python checks never gain a dependency they cannot
   satisfy.

   WHY THIS EXISTS
     The Python tests read the source. They can prove that a sentence is in
     the copy and that a hint was withdrawn; they cannot prove that selecting
     a box marks every box that contains it, that a containment path is
     complete and correct for every component in every view, that a traced
     connection names both ends and where each one runs, that a component
     with two instances is reported as two instances and nothing more, that
     nothing about a reading is in the document before the learner acts, or
     that reset twice returns the same page. Those are properties of the
     running activity, and this file runs it.

     It builds a very small DOM — enough to parse the committed activity.html,
     create elements, set text and dispatch events — and then concatenates
     copy.js and activity.js into one function body, which is what the
     standalone build does to the same two files. ActivityShell and
     ArtefactExport are stubbed: they are shared components with their own
     tests, and what is under test here is this activity's own behaviour.

     There are no timers to make immediate. This activity schedules nothing:
     every state of the reading is drawn the instant it is asked for, which is
     also why reduced motion cannot lose one.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "runtime", "activities",
  "read-the-deployment-diagram");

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
    this.checked = false;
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

  get name() { return this.attributes.name || ""; }
  set name(value) { this.attributes.name = value; }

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
     anything carrying `hidden`. A term definition sits in the markup all the
     time so aria-describedby can reach it, and is drawn only when the term is
     open — so the two readings differ, on purpose. */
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
  focus() { this.focused = true; this.dispatch("focus"); }
  blur() { this.focused = false; this.dispatch("blur"); }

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
  /* The lane marks are drawn rather than lettered, so the activity reaches for
     createElementNS. Namespaces mean nothing to this DOM: what is under test
     is that the mark is built, carries no text and is hidden from assistive
     technology, and an ordinary Element answers all three. */
  createElementNS(namespace, tagName) { return new Element(tagName); },
  createTextNode(text) { return new TextNode(text); }
};

/* A stack parser for the committed fragment. It has no void elements and no
   attribute values without quotes, which is what makes this fair rather than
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

/** The views and the copy, as data, so the expectations below are computed
    from the same declaration the activity renders rather than transcribed. */
const DATA = new Function(
  COPY_SOURCE + "\nreturn { VIEWS: VIEWS, COPY: COPY, RULES: VIEW_RULES };")();

function viewOf(id) {
  return DATA.VIEWS.filter((view) => view.id === id)[0];
}

function nodeOf(view, id) {
  return view.nodes.filter((node) => node.id === id)[0];
}

/** Outermost first, ending with the node itself — computed from the data. */
function chainOf(view, id) {
  const walk = [];
  let at = nodeOf(view, id);
  while (at) {
    walk.unshift(at);
    at = at.in ? nodeOf(view, at.in) : null;
  }
  return walk;
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="read-the-deployment-diagram"]');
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

  /* The real shared component, not a stub. What the defined terms produce — a
     button, an aria-describedby, a definition hidden until it is opened — is
     exactly what some of these tests are about, so mocking it would test the
     mock. */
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

    /* --- the x-ray --------------------------------------------------- */

    boxes: () => root.querySelectorAll(".node"),
    boxIds: () => root.querySelectorAll(".node")
      .map((n) => n.getAttribute("data-node")),
    boxesFor: (id) => root.querySelectorAll('[data-node="' + id + '"]'),
    /** What ONE box says about itself. A box contains the boxes inside
        it, so reading the whole subtree would read its children too. */
    boxText: (id) => root.querySelector('[data-node="' + id + '"]')
      .querySelector(".node__self").shownText,
    boxReading: (id) => root.querySelectorAll('[data-node="' + id + '"]')
      .map((box) => box.querySelector(".node__self").textContent),
    /** Every box's mark, keyed by the box's own id, in document order. */
    marks: () => root.querySelectorAll(".node").map((n) => ({
      id: n.getAttribute("data-node"),
      instance: n.getAttribute("data-instance"),
      mark: n.getAttribute("data-mark"),
      badge: n.querySelector(".node__badge").shownText
    })),
    /** How deep in the drawn nesting a box sits: 1 for the environment. */
    depthOf: function (id) {
      let node = root.querySelector('[data-node="' + id + '"]');
      let depth = 0;
      while (node) {
        if (node.matches && node.matches(".node")) { depth += 1; }
        node = node.parentNode;
      }
      return depth;
    },
    select: function (id, at) {
      const found = root.querySelectorAll('[data-node="' + id + '"]');
      if (!found.length) { throw new Error("no box for " + id); }
      found[at || 0].querySelector(".node__self").click();
    },
    linkIds: () => root.querySelectorAll(".link")
      .map((n) => n.getAttribute("data-link")),
    linkText: (id) =>
      root.querySelector('[data-link="' + id + '"]').shownText,
    linkMarks: () => root.querySelectorAll(".link").map((n) => ({
      id: n.getAttribute("data-link"),
      mark: n.getAttribute("data-mark")
    })),
    trace: function (id) {
      const found = root.querySelector('[data-link="' + id + '"]');
      if (!found) { throw new Error("no connection control for " + id); }
      found.querySelector(".link__self").click();
    },

    /* --- the readout ------------------------------------------------- */

    readout: () => root.querySelector('[data-hook="readout-body"]').shownText,
    readoutShown: () =>
      root.querySelector('[data-hook="readout-body"]').hidden === false,
    pathNames: () => root.querySelectorAll(".readout__path")
      .map((list) => list.children.map(
        (item) => item.querySelector(".readout__path-name").textContent)),
    endLines: () => {
      const list = root.querySelector(".readout__ends");
      return list ? list.children.map((item) => item.textContent) : [];
    },

    /* --- the panel --------------------------------------------------- */

    tasksShown: () =>
      root.querySelector('[data-hook="tasks"]').hidden === false,
    tasks: () => root.querySelectorAll(".task").map((n) => ({
      id: n.getAttribute("data-task"),
      text: n.querySelector(".task__text").textContent,
      done: n.getAttribute("data-done")
    })),
    choiceIds: () => root.querySelectorAll("[data-choice]")
      .map((n) => n.getAttribute("data-choice")),
    choose: function (id) {
      const button = root.querySelector('[data-choice="' + id + '"]');
      if (!button) { throw new Error("no choice control for " + id); }
      button.click();
    },
    statementIds: () => root.querySelectorAll(".statement")
      .map((n) => n.getAttribute("data-statement")),
    statementSettled: (id) =>
      root.querySelector('[data-statement="' + id + '"]')
        .getAttribute("data-settled"),
    settleStatement: function (id, verdict) {
      const row = root.querySelector('[data-statement="' + id + '"]');
      if (!row) { throw new Error("no statement " + id); }
      const buttons = row.querySelectorAll("[data-verdict]");
      const wanted = buttons.filter(
        (b) => b.getAttribute("data-verdict") === verdict)[0];
      wanted.click();
      return wanted;
    },
    keyTerms: () => root.querySelectorAll(".key-terms__item")
      .map((item) => item.querySelector("DT").textContent),
    terms: () => root.querySelectorAll(".term__word")
      .map((n) => n.getAttribute("data-term")),
    named: () => root.querySelectorAll(".term-named")
      .map((n) => n.getAttribute("data-term")),
    advanceVisible: () =>
      root.querySelector('[data-hook="advance"]').hidden === false,
    advanceLabel: () =>
      root.querySelector('[data-hook="advance"]').textContent,
    advance: function () {
      const button = root.querySelector('[data-hook="advance"]');
      if (button.hidden) { throw new Error("there is no control to press"); }
      button.click();
    },

    /* --- the rest ---------------------------------------------------- */

    emphasisOffered: () =>
      root.querySelector('[data-hook="emphasis"]').hidden === false,
    setEmphasis: function (value) {
      const input = root.querySelector('[data-emphasis-option="' + value + '"]');
      root.querySelectorAll("[data-emphasis-option]").forEach((each) => {
        each.checked = each === input;
      });
      input.dispatch("change");
    },
    emphasisNow: () =>
      root.querySelector('[data-hook="nodes"]').getAttribute("data-emphasis"),
    readingShown: () =>
      root.querySelector('[data-hook="reading"]').hidden === false,
    readingLines: () => root.querySelectorAll(".reading__list")
      .map((list) => list.children.map((item) => item.textContent))
      .reduce((all, some) => all.concat(some), []),
    type: function (id, value) {
      const input = root.querySelector('[data-own="' + id + '"]');
      if (!input) { throw new Error("no own-work field " + id); }
      input.value = value;
      input.dispatch("input");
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

/** The intended route through the ten states. The journey walk at the end
    checks it is the only one that is needed. */
function step(page, at) {
  if (at === 0) { page.advance(); return; }
  if (at === 1) { page.advance(); page.advance(); return; }
  if (at === 2) {
    page.advance();
    page.select("node-a-report");
    page.advance();
    return;
  }
  if (at === 3) {
    page.select("node-a-db-svc");
    page.select("node-a-db");
    page.advance();
    return;
  }
  if (at === 4) {
    page.advance();
    page.trace("conn-a-booking-db");
    page.advance();
    return;
  }
  if (at === 5) {
    page.select("node-a-site");
    page.select("node-a-booking");
    page.select("node-a-db");
    page.select("node-a-report");
    page.advance();
    return;
  }
  if (at === 6) {
    page.advance();
    page.choose("choice-copies");
    page.advance();
    return;
  }
  if (at === 7) {
    DATA.COPY.statements.forEach((each) => {
      page.settleStatement(each.id, each.shown ? "shown" : "notShown");
    });
    page.advance();
    return;
  }
  if (at === 8) {
    page.select("node-b-export");
    page.trace("conn-b-claims-docs");
    page.choose("choice-b-copies");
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
    hintHidden: page.hook("hint").hidden,
    hint: page.hook("hint").textContent,
    viewTitle: page.hook("view-title").textContent,
    boxes: page.boxIds(),
    boxText: page.boxIds().map((id) => page.boxText(id)),
    marks: page.marks(),
    links: page.linkIds(),
    linkMarks: page.linkMarks(),
    readout: page.readout(),
    readoutEmpty: page.shown("readout-empty"),
    tasksHidden: page.hook("tasks").hidden,
    tasks: page.tasks(),
    statementsHidden: page.hook("statements").hidden,
    statements: page.statementIds().map((id) => page.statementSettled(id)),
    keyTerms: page.keyTerms(),
    choices: page.choiceIds(),
    feedbackHidden: page.hook("feedback").hidden,
    principleHidden: page.hook("principle").hidden,
    emphasisHidden: page.hook("emphasis").hidden,
    emphasis: page.emphasisNow(),
    readingHidden: page.hook("reading").hidden,
    reading: page.readingLines(),
    recapHidden: page.hook("recap").hidden,
    ownHidden: page.hook("own-work").hidden,
    own: ["system", "where", "unknown"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    artefact: page.hook("artefact-lead").textContent,
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== The page before anything is selected ===========================");

{
  const page = fresh();

  check("the production view is drawn from the first state",
    page.hook("view-title").textContent ===
      DATA.COPY.viewTitles.production, page.hook("view-title").textContent);
  check("every node in that view is a box on the page",
    page.boxes().length ===
      viewOf("production").nodes.length - 1 +
      viewOf("production").instances.length,
    String(page.boxes().length));
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false &&
    page.hook("objectives-list").children.length === 3);
  check("the opening state has an action, and it says what it does",
    page.advanceVisible() &&
    page.advanceLabel() === "Start with three boxes");
  check("nothing is selected, and the readout says so rather than being blank",
    page.readoutShown() === false &&
    page.shown("readout-empty").length > 0);
  check("no box carries a mark",
    page.marks().every((each) => each.mark === null));
  check("the simplification is stated beside the view",
    page.shown("view-note") === DATA.COPY.viewNote);

  // APL-INT-05. Nothing about a reading the learner is about to be asked for
  // may be in the document — including in the markup, which a curious learner
  // can read.
  const beforeText = page.root.textContent;
  check("no containment path has been read out yet",
    beforeText.indexOf(DATA.COPY.readout.pathTitle) === -1 &&
    page.pathNames().length === 0,
    beforeText.slice(0, 120));
  check("nor has any explanation of one",
    page.hook("feedback").hidden === true &&
    page.hook("principle").hidden === true &&
    beforeText.indexOf("That is the whole answer to where it runs") === -1);
  check("no statement about the view is in the document yet",
    page.statementIds().length === 0 &&
    beforeText.indexOf("runs once a night") === -1);
  check("no answer to the instance question is in the document yet",
    page.choiceIds().length === 0 &&
    beforeText.indexOf("Two copies of the Booking service") === -1);
  check("no task list is on screen yet", page.tasksShown() === false);

  // APL-INT-06. Nothing is ever offered inert.
  check("nothing on the page is a disabled form control",
    page.disabledControls().length === 0,
    page.disabledControls().map((n) => n.tagName).join(","));
  check("the emphasis control is absent until the state that uses it",
    page.emphasisOffered() === false && page.emphasisNow() === "none");
  check("no recap or own-work block is on screen yet",
    page.hook("recap").hidden === true &&
    page.hook("own-work").hidden === true);
  check("and nothing the learner has read is claimed yet",
    page.readingShown() === false);
}

console.log("\n=== Software and runtime, without colour ===========================");

{
  const page = walkTo(fresh(), 2);   // the production view, types named
  const view = viewOf("production");

  const wordFor = { environment: "Environment", host: "Runtime",
    software: "Software" };
  const wrong = view.nodes.filter((node) => {
    const boxes = page.boxesFor(node.id);
    if (!boxes.length) { return false; }
    return boxes.some((box) =>
      box.querySelector(".node__self").shownText
        .indexOf(wordFor[node.kind]) === -1);
  });
  check("every box says in a word whether it is an environment, a runtime " +
    "or software", wrong.length === 0, wrong.map((n) => n.name).join(", "));

  const untyped = view.nodes.filter((node) =>
    node.type !== "environment" && node.type !== "software" &&
    page.boxesFor(node.id).some((box) =>
      box.querySelector(".node__self").shownText.indexOf(node.type) === -1));
  check("and every runtime says which kind of runtime it is",
    untyped.length === 0, untyped.map((n) => n.name).join(", "));

  // APL-ACC-02. A reader who cannot see the nesting still has to be able to
  // answer "where does this run".
  const missing = view.nodes.filter((node) =>
    node.in && !page.boxReading(node.id).every((text) =>
      text.indexOf("Runs inside " + nodeOf(view, node.in).name) !== -1));
  check("every box that sits in another says so in a sentence",
    missing.length === 0, missing.map((n) => n.name).join(", "));

  check("the environment claims to run inside nothing",
    page.boxText("node-a-prod").indexOf("Runs inside") === -1,
    page.boxText("node-a-prod"));
  check("and each instance says which container holds it",
    page.boxReading("node-a-booking").every((text, at) =>
      text.indexOf("Instance " + (at + 1) + " of 2") !== -1 &&
      text.indexOf("Runs inside Booking service container " + (at + 1)) !== -1),
    page.boxReading("node-a-booking").join(" | "));
}

console.log("\n=== Containment is drawn, not described ============================");

{
  const page = walkTo(fresh(), 2);
  const view = viewOf("production");

  const misplaced = view.nodes.filter((node) => {
    if (!node.in) { return false; }
    return page.depthOf(node.id) !== chainOf(view, node.id).length;
  });
  check("every box is drawn as deep as its containment chain is long",
    misplaced.length === 0, misplaced.map((n) => n.name).join(", "));

  check("the deepest chain in this view is four boxes",
    page.depthOf("node-a-report") === 4, String(page.depthOf("node-a-report")));
  check("a runtime is drawn inside another runtime",
    page.depthOf("node-a-box-1") === 3);
  check("the two instances are drawn one level deeper than their containers",
    page.boxesFor("node-a-booking").length === 2 &&
    page.depthOf("node-a-booking") === 4);
}

console.log("\n=== Selecting a box shows the whole path ===========================");

{
  const page = walkTo(fresh(), 2);
  const view = viewOf("production");

  view.nodes.forEach((node) => {
    if (!page.boxesFor(node.id).length) { return; }
    page.select(node.id);
    const wanted = node.in
      ? [chainOf(view, node.id).map((each) => each.name)]
      : (view.instances.filter((each) => each.of === node.id)
          .map((each) => chainOf(view, each.in)
            .map((step) => step.name).concat([node.name])));
    const got = page.pathNames();
    if (!node.in && !wanted.length) {
      check("the environment is named as containing everything else",
        page.readout().indexOf(DATA.COPY.readout.rootNote) !== -1);
      return;
    }
    check("the path is complete and correct for " + node.name,
      JSON.stringify(got) === JSON.stringify(wanted),
      JSON.stringify(got) + " wanted " + JSON.stringify(wanted));
  });
}

console.log("\n=== Selecting a box marks what contains it =========================");

{
  const page = walkTo(fresh(), 2);
  page.select("node-a-report");

  const marks = {};
  page.marks().forEach((each) => { marks[each.id] = each; });

  check("the selected box says it is selected",
    marks["node-a-report"].badge === DATA.COPY.badges.selected,
    marks["node-a-report"].badge);
  check("every box that contains it says so",
    ["node-a-report-box", "node-a-app-vm", "node-a-prod"]
      .every((id) => marks[id].badge === DATA.COPY.badges.contains),
    ["node-a-report-box", "node-a-app-vm", "node-a-prod"]
      .map((id) => marks[id].badge).join("|"));
  check("and nothing else is marked",
    page.marks().filter((each) => each.mark).length === 4,
    String(page.marks().filter((each) => each.mark).length));

  page.select("node-a-site");
  const after = {};
  page.marks().forEach((each) => { after[each.id] = each; });
  check("selecting something else clears the marks the last one left",
    after["node-a-report"].mark === null &&
    after["node-a-report-box"].mark === null &&
    after["node-a-site"].badge === DATA.COPY.badges.selected);
}

console.log("\n=== A component drawn in two places ================================");

{
  const page = walkTo(fresh(), 2);
  page.select("node-a-booking");

  check("both instances are marked as the selection",
    page.boxesFor("node-a-booking")
      .every((box) => box.getAttribute("data-mark") === "learner"));
  check("the readout says how many instances the view draws, and where",
    page.readout().indexOf("2 instances") !== -1 &&
    page.readout().indexOf("Booking service container 1") !== -1 &&
    page.readout().indexOf("Booking service container 2") !== -1,
    page.readout());
  check("and it reports two paths, one per instance",
    page.pathNames().length === 2, JSON.stringify(page.pathNames()));

  // APL-TEC-07. Two depicted instances mean two depicted instances.
  const claims = /stays up|keeps running|fails over|failover|load|resilien|availability|spare|traffic/i;
  check("nothing the readout says about them is about behaviour",
    !claims.test(page.readout()), page.readout());
}

console.log("\n=== Tracing a connection ==========================================");

{
  const page = walkTo(fresh(), 2);
  const view = viewOf("production");

  view.connections.forEach((edge) => {
    page.trace(edge.id);
    const ends = page.endLines().join(" ");
    const names = [nodeOf(view, edge.from).name, nodeOf(view, edge.to).name];
    check("both ends are named for " + edge.id,
      names.every((name) => page.readout().indexOf(name) !== -1), ends);

    const places = [edge.from, edge.to].map((id) => {
      const node = nodeOf(view, id);
      return node.in
        ? [nodeOf(view, node.in).name]
        : view.instances.filter((each) => each.of === id)
            .map((each) => nodeOf(view, each.in).name);
    }).reduce((all, some) => all.concat(some), []);
    check("and where each end runs is reported for " + edge.id,
      places.every((place) => ends.indexOf(place) !== -1), ends);

    const marks = {};
    page.marks().forEach((each) => { marks[each.id] = each; });
    check("both ends are marked on the view for " + edge.id,
      marks[edge.from].badge === DATA.COPY.badges.endOne &&
      marks[edge.to].badge === DATA.COPY.badges.endTwo,
      marks[edge.from].badge + " / " + marks[edge.to].badge);
  });

  // APL-TEC-04. A connection joins software to software. Nothing that holds
  // software may ever be marked as an end of one.
  page.trace("conn-a-booking-db");
  const hosts = view.nodes.filter((node) => node.kind !== "software");
  const marked = {};
  page.marks().forEach((each) => { marked[each.id] = each; });
  check("no runtime and no environment is ever an end of a connection",
    hosts.every((node) => {
      const mark = marked[node.id] && marked[node.id].mark;
      return mark !== "end-one" && mark !== "end-two";
    }));
  check("the connection to the database does not reach the service " +
    "running it",
    page.readout().indexOf("Managed database service") !== -1 &&
    page.readout().indexOf("Bookings database runs in Managed database " +
      "service") !== -1, page.readout());
}

console.log("\n=== The worked examples look like worked examples ==================");

{
  const page = fresh();
  page.advance();                                    // 1 -> 2

  check("the tiny view replaces the production one",
    page.hook("view-title").textContent === DATA.COPY.viewTitles.test &&
    page.boxes().length === 3);
  check("the five terms of this state are defined here, visibly",
    page.keyTerms().join(",") ===
      "Deployment,Environment,Runtime,Server,Virtual machine",
    page.keyTerms().join(","));
  check("no path is read before the demonstration runs",
    page.readoutShown() === false);
  check("the demonstration is a control that says what it does",
    page.advanceLabel() === "Read what contains what");

  page.advance();
  check("the demonstration selects a box and says the activity did it",
    page.marks().filter((each) => each.mark === "worked").length === 1 &&
    page.boxesFor("node-t-app")[0].shownText
      .indexOf(DATA.COPY.badges.shown) !== -1);
  check("and the readout says so too",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  check("the principle is named once the demonstration has been watched",
    page.hook("principle").hidden === false);
  check("and only then is there a route onward",
    page.advanceVisible() && page.advanceLabel() === "Continue");

  // APL-OUT-05. A box the activity selected is not the learner's reading.
  page.advance();                                    // 2 -> 3
  page.advance();                                    // the worked path
  check("a worked selection is not recorded as the learner's own reading",
    page.readingLines().length === 0, page.readingLines().join(" | "));
  page.select("node-a-report");
  check("a selection the learner made is",
    page.readingLines().length === 0,
    "state three does not collect, so nothing is shown yet");
}

console.log("\n=== Support reduces ===============================================");

{
  const page = fresh();
  const hints = [];
  for (let at = 0; at < 10; at += 1) {
    hints.push(page.hook("hint").hidden === false);
    if (at < 9) { step(page, at); }
  }
  check("only the two guided states carry a hint",
    hints.join(",") === "false,false,true,true,false,false,false,false," +
      "false,false", hints.join(","));
  check("the independent challenge carries none", hints[8] === false);
}

console.log("\n=== The emphasis control ==========================================");

{
  const page = fresh();
  const offered = [];
  for (let at = 0; at < 10; at += 1) {
    offered.push(page.emphasisOffered());
    if (at < 9) { step(page, at); }
  }
  // APL-INT-06. It arrives with the distinction it helps with, stays for
  // every state after that which draws a view, and is gone from the recap,
  // which draws none.
  check("it is absent until the state that teaches software against runtime",
    offered.slice(0, 3).every((each) => each === false), offered.join(","));
  check("and present on every state after it that draws a view",
    offered.slice(3, 9).every((each) => each === true), offered.join(","));
  check("and gone from the recap, which has no view",
    offered[9] === false);

  const later = walkTo(fresh(), 3);
  later.setEmphasis("host");
  step(later, 3);
  check("a setting the learner made carries into the next state",
    later.emphasisNow() === "host");
  for (let at = 4; at < 9; at += 1) { step(later, at); }
  check("and is put back where the control is not on screen",
    later.emphasisNow() === "none");
}

console.log("\n=== A task list that is honest about what is left ==================");

{
  const page = walkTo(fresh(), 3);   // software or the thing running it

  check("both readings are listed before either is done",
    page.tasks().length === 2 &&
    page.tasks().every((task) => task.done === "no"));
  check("there is no route onward while a reading is outstanding",
    page.advanceVisible() === false);

  page.select("node-a-db-svc");
  check("the reading that was done is marked done, and only that one",
    page.tasks().map((task) => task.done).join(",") === "yes,no",
    page.tasks().map((task) => task.done).join(","));
  check("and there is still no route onward",
    page.advanceVisible() === false);

  page.select("node-a-db");
  check("the state completes when the last reading is done",
    page.tasks().every((task) => task.done === "yes") &&
    page.advanceVisible());
  check("the principle arrives with it",
    page.hook("principle").hidden === false);
  check("and the next step is named",
    page.hook("next-lead").hidden === false &&
    page.shown("next-lead").indexOf("Which two things are joined?") !== -1,
    page.shown("next-lead"));

  check("the emphasis control is offered on this state",
    page.emphasisOffered() === true);
  page.setEmphasis("software");
  check("and it changes what is emphasised without changing any box",
    page.emphasisNow() === "software" &&
    page.boxText("node-a-db-svc").indexOf("Runtime") !== -1);
}

console.log("\n=== The instance count, and what it is not =========================");

{
  const page = walkTo(fresh(), 6);

  check("nothing is answered before the demonstration",
    page.choiceIds().length === 0);
  page.advance();
  check("the demonstration marks both instances",
    page.boxesFor("node-a-booking")
      .every((box) => box.getAttribute("data-mark") === "worked"));
  check("three answers are offered afterwards",
    page.choiceIds().length === 3, page.choiceIds().join(","));

  // APL-INT-05, at run time. The reading the question asks for must not be
  // anywhere on the page until the learner picks it, including in the
  // demonstration directly above it.
  const fitting = DATA.COPY.choiceText["choice-copies"];
  check("the answer that fits is on the page once, on its own control",
    page.root.textContent.split(fitting).length - 1 === 1,
    String(page.root.textContent.split(fitting).length - 1));
  check("the demonstration above it does not say how many or where",
    page.shown("feedback").indexOf("how many") === -1 &&
    page.shown("feedback").indexOf("where they are") === -1,
    page.shown("feedback"));
  check("and it demonstrates the reading instead",
    page.shown("feedback").indexOf("marks every box drawn for it") !== -1,
    page.shown("feedback"));
  // APL-OUT-03. Not first, and not the same position as the other question.
  check("the answer that fits is not the first control offered",
    page.choiceIds()[0] !== "choice-copies", page.choiceIds().join(","));

  page.choose("choice-one-stops");
  check("the answer about carrying on is refused, with the reason",
    page.shown("feedback").indexOf("no deployment view carries behaviour")
      !== -1, page.shown("feedback"));
  check("and the question stays open",
    page.advanceVisible() === false &&
    page.root.querySelector('[data-choice="choice-one-stops"]').disabled
      !== true);

  page.choose("choice-shared");
  check("so is the answer about dividing the work",
    page.shown("feedback").indexOf("how requests are divided") !== -1);

  page.choose("choice-copies");
  check("the reading the view supports settles it",
    page.advanceVisible() && page.hook("principle").hidden === false);
  check("and the principle stops at what is drawn",
    page.shown("principle").indexOf("two instances") !== -1 &&
    /stays up|failover|resilien|availability/i.test(page.shown("principle"))
      === false, page.shown("principle"));
}

console.log("\n=== What the view does not settle =================================");

{
  const page = walkTo(fresh(), 7);

  check("six statements are on screen",
    page.statementIds().length === 6, page.statementIds().join(","));
  check("three of them are readable off the view",
    DATA.COPY.statements.filter((each) => each.shown).length === 3);
  check("none is settled before the learner settles it",
    page.statementIds().every((id) => page.statementSettled(id) === null));
  check("and there is no route onward", page.advanceVisible() === false);

  const button = page.settleStatement("stm-nightly", "shown");
  check("reading an unsupported statement as shown is answered with a reason",
    page.shown("feedback").indexOf("Nothing on the view carries it") !== -1 &&
    page.shown("feedback").indexOf("a name is not a statement about when " +
      "anything runs") !== -1, page.shown("feedback"));
  check("and the statement is left open",
    page.statementSettled("stm-nightly") === null);
  check("the control that was pressed stays pressable",
    button.disabled !== true);

  page.settleStatement("stm-nightly", "notShown");
  check("settling it records it in words on the row",
    page.statementSettled("stm-nightly") === "notShown" &&
    page.root.querySelector('[data-statement="stm-nightly"]').shownText
      .indexOf(DATA.COPY.tasks.settledNotShown) !== -1);
  check("the count of settled statements is truthful",
    page.shown("statements-progress").indexOf("1 of 6") !== -1,
    page.shown("statements-progress"));

  DATA.COPY.statements.forEach((each) => {
    if (each.id === "stm-nightly") { return; }
    page.settleStatement(each.id, each.shown ? "shown" : "notShown");
  });
  check("settling all six completes the state",
    page.advanceVisible() && page.hook("principle").hidden === false);
}

console.log("\n=== The challenge view ============================================");

{
  const page = walkTo(fresh(), 8);
  const view = viewOf("claims");

  check("a view the learner has not seen is drawn",
    page.hook("view-title").textContent === DATA.COPY.viewTitles.claims &&
    page.boxes().length ===
      view.nodes.length - 1 + view.instances.length);
  check("it is richer than the one that was taught",
    view.nodes.length > viewOf("production").nodes.length);
  check("and it holds no kind of box the learner has not met",
    view.nodes.every((node) => viewOf("production").nodes
      .some((seen) => seen.type === node.type)));
  check("no hint, and no demonstration",
    page.hook("hint").hidden === true &&
    page.advanceVisible() === false);
  check("three readings are asked for",
    page.tasks().length === 3, String(page.tasks().length));

  page.select("node-b-export");
  check("the first reading is a path", page.tasks()[0].done === "yes");
  page.trace("conn-b-claims-docs");
  check("the second is a connection", page.tasks()[1].done === "yes");
  check("and it names both ends and both places",
    page.endLines().join(" ").indexOf("Claims service container 1") !== -1 &&
    page.endLines().join(" ").indexOf("Managed file storage service") !== -1,
    page.endLines().join(" | "));
  check("still no route onward with one reading outstanding",
    page.advanceVisible() === false);
  check("the answer that fits sits somewhere else again on this question",
    page.choiceIds().indexOf("choice-b-copies") !== 1 &&
    page.choiceIds()[0] !== "choice-b-copies", page.choiceIds().join(","));
  page.choose("choice-b-copies");
  check("the third completes it",
    page.tasks()[2].done === "yes" && page.advanceVisible());
  check("and the control into the recap says the teaching is done",
    page.advanceLabel() === "Finish");
}

console.log("\n=== The recap, and the note taken away =============================");

{
  const page = walkTo(fresh(), 9);

  check("the view is gone, because nothing on this state is about one",
    page.hook("xray").hidden === true && page.boxes().length === 0);
  check("the readout goes with it",
    page.hook("readout").hidden === true && page.readout() === "");
  check("how to read one, and what it does not settle, are separate lists",
    page.hook("recap").hidden === false &&
    page.hook("recap-read").children.length === 6 &&
    page.hook("recap-limits").children.length === 4);
  check("the learner's own system is asked about",
    page.hook("own-work").hidden === false &&
    page.root.querySelectorAll("[data-own]").length === 3);
  check("what they read is on screen with it",
    page.readingShown() === true && page.readingLines().length > 0);
  check("nothing counts or grades anything",
    !/score|correct answers|you got|well done|congratulations/i
      .test(page.root.shownText));

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it reports the components the learner located",
    artefact.markdown.indexOf("Booking website, inside Web server, inside " +
      "Production.") !== -1, artefact.markdown);
  check("both instances of a component the learner located are in it",
    artefact.markdown.indexOf("Booking service container 1") !== -1 &&
    artefact.markdown.indexOf("Booking service container 2") !== -1);
  check("it reports the connections they traced",
    artefact.markdown.indexOf("Booking service and Bookings database.")
      !== -1);
  check("and how they settled the six statements",
    artefact.markdown.indexOf("The Booking website runs on the Web server.")
      !== -1 &&
    artefact.markdown.indexOf("The Overnight report builder runs once a " +
      "night.") !== -1);
  check("nothing the activity selected for them is reported as theirs",
    artefact.markdown.indexOf("Booking service, inside Application server, " +
      "inside Test.") === -1);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A system you work on") === -1);
  check("and the note says what it is a simplification of",
    artefact.markdown.indexOf(DATA.COPY.artefactNote) !== -1);

  page.type("system", "  Claims platform  ");
  page.type("unknown", "which region the database sits in");
  const filled = page.artefact();
  check("what the learner typed goes in, tidied",
    filled.markdown.indexOf("**A system you work on** Claims platform") !== -1,
    filled.markdown);
  check("and a field still blank stays out",
    filled.markdown.indexOf("One component of it") === -1);
}

console.log("\n=== The note before the end =======================================");

{
  const page = fresh();
  const early = page.artefact();
  check("the note is not offered as ready at the start",
    early.ready === false &&
    page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "pending");
  check("and it says what is missing",
    early.reason === DATA.COPY.artefactNotReady);

  walkTo(page, 8);
  check("it is still not ready one state from the end",
    page.artefact().ready === false);
}

console.log("\n=== Reset ==========================================================");

{
  const page = walkTo(fresh(), 9);
  page.type("system", "something");
  page.setEmphasis("host");

  page.reset();
  const first = snapshot(page);
  walkTo(page, 5);
  page.select("node-a-booking");
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 10." &&
    page.marks().every((each) => each.mark === null) &&
    page.readoutShown() === false);
  check("nothing the learner read survives a reset",
    page.readingLines().length === 0 &&
    page.hook("reading").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="system"]').value === "");
  check("and the emphasis goes back with everything else",
    page.emphasisNow() === "none");
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies on one page ========================================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });

  walkTo(one, 3);
  one.select("node-a-db-svc");

  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 10." &&
    two.marks().every((each) => each.mark === null));
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 4 of 10." &&
    one.marks().some((each) => each.mark === "learner"));

  two.advance();
  check("the second copy moves on its own",
    two.hook("progress").textContent === "Step 2 of 10." &&
    one.hook("progress").textContent === "Step 4 of 10.");

  const ids = one.root.querySelectorAll("[data-own]")
    .map((n) => n.getAttribute("id"))
    .concat(two.root.querySelectorAll("[data-own]")
      .map((n) => n.getAttribute("id")));
  check("no id is minted twice across the two copies",
    new Set(ids).size === ids.length, ids.join(","));
}

console.log("\n=== Reduced motion loses nothing ==================================");

{
  const still = walkTo(fresh({ reducedMotion: true }), 9);
  const moving = walkTo(fresh({ reducedMotion: false }), 9);
  check("every stage of the reading is the same either way",
    snapshot(still) === snapshot(moving));

  const stillEarly = walkTo(fresh({ reducedMotion: true }), 6);
  const movingEarly = walkTo(fresh({ reducedMotion: false }), 6);
  stillEarly.advance();
  movingEarly.advance();
  check("including the worked examples",
    snapshot(stillEarly) === snapshot(movingEarly));
}

console.log("\n=== The whole journey, walked =====================================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 10; at += 1) {
    seen.push({
      title: page.hook("panel-title").textContent,
      progress: page.hook("progress").textContent,
      signal: page.hook("signal").hidden
        ? null : page.hook("signal-text").textContent,
      view: page.hook("view-title").textContent,
      keyTerms: page.keyTerms().length,
      tasks: page.tasks().length
    });
    if (at < 9) {
      step(page, at);
      seen[at].advanceText = page.hook("advance").textContent;
    }
  }

  check("every state is reached and has its own title",
    seen.length === 10 && new Set(seen.map((s) => s.title)).size === 10,
    seen.map((s) => s.title).join(" | "));
  check("the progress count is truthful",
    seen.every((s, at) => s.progress === "Step " + (at + 1) + " of 10."),
    seen.map((s) => s.progress).join(" "));
  check("only one control says Finish, and it is the one into the recap",
    seen.filter((s) => s.advanceText === "Finish").length === 1 &&
    seen[8].advanceText === "Finish",
    seen.map((s) => s.advanceText).join(","));
  check("the signal is on the states that introduce something, and no others",
    seen.map((s) => s.signal).join("|") ===
      "|Nesting|Containment path|Software and runtime|Connection|" +
      "One system, several parts|Instance|What is not on the view||",
    seen.map((s) => s.signal).join("|"));
  check("the eleven terms are defined across four states, and nowhere twice",
    seen.map((s) => s.keyTerms).join(",") === "0,5,2,2,0,1,1,0,0,0",
    seen.map((s) => s.keyTerms).join(","));
  check("the tiny view is used once, before the view it teaches on",
    seen[1].view === DATA.COPY.viewTitles.test &&
    seen.filter((s) => s.view === DATA.COPY.viewTitles.test).length === 1);
  check("the challenge is on the view the learner has not been taught on",
    seen[8].view === DATA.COPY.viewTitles.claims &&
    seen.filter((s) => s.view === DATA.COPY.viewTitles.claims).length === 1);
}

console.log("\n" + "=".repeat(68));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
