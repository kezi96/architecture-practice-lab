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

/* The element focused most recently, anywhere. The stub cannot un-focus what
   it focused before, so "which one is focused" is not answerable from the
   flags alone — and where the focus WENT is the whole question when a control
   the learner just pressed is taken off the page. */
let LAST_FOCUS = null;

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
  focus() {
    this.focused = true;
    LAST_FOCUS = this;
    this.dispatch("focus");
  }
  blur() { this.focused = false; this.dispatch("blur"); }

  /* Recorded rather than performed. Whether a thing was brought on screen is
     a property of the activity worth holding in place — a demonstration that
     draws the reading below the fold and leaves the learner looking at where
     the control used to be is the defect this exists to catch — and the
     alignment matters, because the nearest edge is what puts the first
     control at the bottom of the window with the rest of the question under
     it. */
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

    /* --- which blocks are asking for something ------------------------ */

    /** Every block wearing the task treatment and on screen, by hook. */
    asking: () => root.querySelectorAll(".task-block")
      .filter((block) => block.hidden === false)
      .map((block) => block.getAttribute("data-hook")),
    /** Every block wearing it, drawn or not — the markup's own claim. */
    askingMarkup: () => root.querySelectorAll(".task-block")
      .map((block) => block.getAttribute("data-hook")),
    /** The word each visible one is marked with. */
    askingLabels: () => root.querySelectorAll(".task-block")
      .filter((block) => block.hidden === false)
      .map((block) => {
        const label = block.querySelector(".task-block__label");
        return label ? label.shownText : null;
      }),
    /** Whether the answer controls sit inside the block that asks. */
    choicesInsideTask: function () {
      let at = root.querySelector('[data-hook="choices"]');
      while (at) {
        if (at.matches && at.matches(".task-block")) { return true; }
        at = at.parentNode;
      }
      return false;
    },

    /* --- where the learner was sent ----------------------------------- */

    /** What the page focused last, named by its hook. */
    lastFocusHook: () => (LAST_FOCUS === null ? null
      : (LAST_FOCUS.getAttribute("data-hook") ||
         LAST_FOCUS.getAttribute("data-choice") || LAST_FOCUS.className)),
    /** How the question was brought on screen, if it was. */
    scrolledChoice: () => {
      const first = root.querySelector("[data-choice]");
      return first ? (first.scrolledIntoView || null) : null;
    },

    /* --- what the step narrowed to ----------------------------------- */

    focusOff: () => root.querySelectorAll('[data-focus="off"]')
      .map((n) => n.getAttribute("data-node")),
    focusOn: () => root.querySelectorAll('[data-focus="on"]')
      .map((n) => n.getAttribute("data-node")),
    focusNoteShown: () =>
      root.querySelector('[data-hook="focus-note"]').hidden === false,
    linksShown: () =>
      root.querySelector('[data-hook="links-block"]').hidden === false,

    /* --- the three lines of the learner's own --------------------------- */

    ownSummary: () =>
      root.querySelector('[data-hook="own-summary"]').textContent,
    ownFieldStates: () => root.querySelectorAll("[data-own-state]")
      .map((n) => n.textContent),
    ownPreviewShown: () =>
      root.querySelector('[data-hook="own-preview"]').hidden === false,
    ownPreviewLines: () =>
      root.querySelector('[data-hook="own-preview-list"]').children
        .map((item) => item.textContent),
    ownConfirm: () => root.querySelector('[data-hook="own-confirm"]').shownText,
    goToNote: function () {
      root.querySelector('[data-hook="own-go"]').click();
    },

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
    focusOff: page.focusOff(),
    focusNoteHidden: page.hook("focus-note").hidden,
    linksBlockHidden: page.hook("links-block").hidden,
    readingHidden: page.hook("reading").hidden,
    reading: page.readingLines(),
    ownSummary: page.ownSummary(),
    ownPreview: page.ownPreviewLines(),
    ownConfirmHidden: page.hook("own-confirm").hidden,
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

/* On the state that teaches connections, because that is where the list is.
   The states about containment put it away — three controls answering a
   question nobody asked was part of what made the page feel dense — so this
   walks to the one that draws it. What is under test is unchanged: every
   connection in the view, both of its ends, and where each end runs. */
{
  const page = walkTo(fresh(), 4);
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

console.log("\n=== One step at a time ============================================");

/* The review this came from: too much on screen at once, and no guidance
   about where to look. A state may narrow the view to the boxes it is about.
   What matters is that narrowing is an emphasis and never a removal — the
   box is still drawn, still says everything it said, and still answers. */

{
  const page = walkTo(fresh(), 2);   // the containment path

  check("a state about two paths quietens the boxes on neither of them",
    page.focusOff().length > 0 && page.focusOn().length > 0,
    page.focusOff().join(","));
  check("and says so, so the quiet is not read as an absence",
    page.focusNoteShown() === true);

  // Everything on either path, and everything containing it.
  const wanted = ["node-a-prod", "node-a-web-vm", "node-a-site",
    "node-a-app-vm", "node-a-report-box", "node-a-report"];
  check("what it keeps is the two paths, whole",
    JSON.stringify(page.focusOn().slice().sort()) ===
      JSON.stringify(wanted.slice().sort()), page.focusOn().join(","));
  check("so no chain has a link missing from it",
    wanted.every((id) => page.focusOn().indexOf(id) !== -1));

  // APL-INT-06, and the reason this is an emphasis rather than a filter.
  check("every box is still drawn, whichever side of the step it is on",
    page.boxes().length === 12, String(page.boxes().length));
  const quiet = page.focusOff()[0];
  check("a quietened box still says what kind of thing it is",
    /Runtime|Software|Environment/.test(page.boxText(quiet)),
    page.boxText(quiet));
  page.select(quiet);
  check("and still answers when it is selected",
    page.readoutShown() === true &&
    page.readout().indexOf(page.root
      .querySelector('[data-node="' + quiet + '"]')
      .querySelector(".node__name").textContent) !== -1,
    page.readout());
  check("nothing is disabled to achieve any of it",
    page.disabledControls().length === 0);
}

{
  // Where reading the whole view IS the reading, nothing is quietened.
  const whole = [0, 5, 7, 8];
  const narrowed = [2, 3, 6];
  const page = fresh();
  const off = [];
  for (let at = 0; at < 10; at += 1) {
    off.push(page.focusOff().length);
    if (at < 9) { step(page, at); }
  }
  check("the opening view, the whole-system state, the statements and the " +
    "challenge quieten nothing",
    whole.every((at) => off[at] === 0), off.join(","));
  check("and the three states about one part of the view do",
    narrowed.every((at) => off[at] > 0), off.join(","));
  check("the recap has no view to narrow", off[9] === 0);
}

{
  // The connection list, which is the one thing a step puts away entirely.
  const page = fresh();
  const shown = [];
  for (let at = 0; at < 10; at += 1) {
    shown.push(page.linksShown());
    if (at < 9) { step(page, at); }
  }
  check("connections are listed where one is worth following, and not on " +
    "the states about containment",
    shown.join(",") === "true,false,false,false,true,false,false,true,true," +
      "false", shown.join(","));

  const containment = walkTo(fresh(), 2);
  check("a state that puts the list away holds no connection controls at all",
    containment.linkIds().length === 0, containment.linkIds().join(","));
  check("and the state that teaches them holds every one",
    walkTo(fresh(), 4).linkIds().length ===
      viewOf("production").connections.length);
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

console.log("\n=== Is anything wanted of me here? ================================");

/* The review this came from: the panel reads as explanation, so the paragraph
   that suddenly wants something got read past. One treatment now marks every
   block in the activity that asks for something, and the test worth having is
   not that it looks right — it is that it appears in exactly the places where
   the learner has to act, and in none of the others. A marker on a state that
   wants nothing is worse than no marker at all, because it is the second one
   that teaches the learner to ignore the first. */

{
  const page = fresh();
  const asked = [];
  for (let at = 0; at < 10; at += 1) {
    asked.push(page.asking().join("+") || "-");
    if (at < 9) { step(page, at); }
  }

  // Arrival at each state, before any demonstration on it has been run.
  check("nothing asks on the two states that only explain",
    asked[0] === "-" && asked[1] === "-",
    asked.join(" | "));
  check("nor on the three states whose demonstration has not run yet",
    asked[2] === "-" && asked[4] === "-" && asked[6] === "-",
    asked.join(" | "));
  check("the two guided states ask as soon as they are reached",
    asked[3] === "tasks" && asked[5] === "tasks", asked.join(" | "));
  check("the six statements are the asking block on their own state",
    asked[7] === "statements", asked.join(" | "));
  check("so is the challenge, which has no demonstration to wait for",
    asked[8] === "tasks", asked.join(" | "));
  check("and the recap asks for the learner's own three lines",
    asked[9] === "own-work", asked.join(" | "));
  check("never more than one block asks at once",
    asked.every((each) => each.split("+").length === 1), asked.join(" | "));
}

{
  // The other half: a demonstration is explanation until it has finished,
  // and then the state asks. Both halves on the three states that have one.
  [2, 4, 6].forEach((at) => {
    const page = walkTo(fresh(), at);
    check("state " + (at + 1) + " asks nothing while the demonstration is "
      + "still to run", page.asking().length === 0, page.asking().join("+"));
    page.advance();
    check("and asks the moment it has run",
      page.asking().join("+") === "tasks", page.asking().join("+"));
  });
}

{
  const page = walkTo(fresh(), 6);
  page.advance();

  // APL-ACC-01. The treatment must not be a colour and nothing else.
  check("the block that asks says so in a word",
    page.askingLabels().join("") === DATA.COPY.tasks.title,
    page.askingLabels().join(","));
  check("and the answer controls are inside it, not beside it",
    page.choicesInsideTask() === true);
  check("the instruction is short enough to be read at a glance",
    page.tasks()[0].text.split(" ").length <= 8, page.tasks()[0].text);

  const many = walkTo(fresh(), 5);
  check("a state with several readings says so in the same place",
    many.askingLabels().join("") === DATA.COPY.tasks.titleMany &&
    many.tasks().length === 4, many.askingLabels().join(","));
}

{
  // Only three blocks in the whole activity may wear it, and each is a place
  // the learner acts: the panel's reading, the six statements, and the three
  // closing lines. Read off the markup, so a fourth cannot be added quietly.
  const page = fresh();
  // Sorted, because two of the three are in the workspace column and one is
  // in the panel, and which column comes first is a layout decision.
  check("exactly three blocks in the activity are marked as asking",
    page.askingMarkup().slice().sort().join(",") ===
      "own-work,statements,tasks", page.askingMarkup().join(","));
  check("and every one of them carries the marker word",
    page.root.querySelectorAll(".task-block")
      .every((block) => block.querySelector(".task-block__label") !== null));

  // The blocks that only ever explain, named so that moving one into the
  // marked set has to be deliberate.
  ["key-terms", "reading", "recap", "readout", "principle", "objectives"]
    .forEach((hook) => {
      const block = page.root.querySelector('[data-hook="' + hook + '"]') ||
        page.root.querySelector("." + hook);
      check(hook + " explains and is not marked as asking",
        block !== null && (block.className || "").indexOf("task-block") === -1,
        String(block && block.className));
    });
}

console.log("\n=== Step seven, walked as a learner ===============================");

/* THE BLOCKER THIS HOLDS SHUT. Nothing in the state machine was wrong, which
   is why every test above it passed while a learner could not get off the
   step. Pressing the demonstration did three things at once: it hid the
   control that had just been pressed, taking the keyboard focus to the body
   with it; it grew the readout in the same column from 74px to 481px; and it
   drew the question underneath that. The learner was left looking at the
   place where the control used to be, with the question 390px below the
   fold and the focus nowhere.

   So this walks the step the way a learner does, and checks the five things
   a learner needs: that it starts incomplete, that the action they are told
   to take is one they can reach, that it is acknowledged, that the way
   onward appears, and that it leads to step eight. */

{
  const page = walkTo(fresh(), 6);

  check("step seven is the step about copies, where the count says it is",
    page.hook("progress").textContent === "Step 7 of 10." &&
    page.hook("panel-title").textContent === "How many copies are running?",
    page.hook("progress").textContent);
  check("it starts incomplete: nothing to answer with, and no way onward",
    page.tasksShown() === false && page.choiceIds().length === 0 &&
    page.hook("principle").hidden === true);
  check("the one control offered is the demonstration, and it says so",
    page.advanceVisible() && page.advanceLabel() === "Read both copies");
  check("and the component it is about is drawn in two places",
    page.boxesFor("node-a-booking").length === 2);

  page.advance();

  check("the demonstration leaves exactly one reading to do",
    page.tasksShown() === true && page.tasks().length === 1 &&
    page.tasks()[0].done === "no", JSON.stringify(page.tasks()));
  check("the panel says what that reading is",
    page.tasks()[0].text.indexOf("two instances") !== -1,
    page.tasks()[0].text);
  check("three readings are offered to answer it with",
    page.choiceIds().length === 3, page.choiceIds().join(","));
  check("and there is no way onward until it is answered",
    page.advanceVisible() === false);

  // The two halves of the blocker, each one enough on its own to strand a
  // learner on this step.
  check("the focus is not dropped when the pressed control is taken away",
    page.lastFocusHook() === "tasks-title", String(page.lastFocusHook()));
  check("and the question is brought on screen whole rather than edge-on",
    page.scrolledChoice() === "center", String(page.scrolledChoice()));

  page.choose("choice-copies");

  check("answering is acknowledged in the task list",
    page.tasks()[0].done === "yes");
  check("and on the control that was pressed",
    page.root.querySelector('[data-choice="choice-copies"]')
      .getAttribute("data-state") === "correct");
  check("and in the feedback, with the reason",
    page.hook("feedback").hidden === false &&
    page.shown("feedback").indexOf("Placement, and only placement") !== -1,
    page.shown("feedback"));
  check("and in the live region, for a learner who cannot see any of it",
    page.announcements.join(" | ")
      .indexOf("Placement, and only placement") !== -1);

  // APL-TEC-07. The conceptual point of the step, unchanged by any of this.
  check("the principle is a count of drawn copies and nothing more",
    page.hook("principle").hidden === false &&
    page.shown("principle").indexOf("two instances") !== -1 &&
    /stays up|failover|resilien|availability|spare|load/i
      .test(page.shown("principle")) === false, page.shown("principle"));

  check("the way onward appears, names the next step and takes the focus",
    page.advanceVisible() === true && page.advanceLabel() === "Continue" &&
    page.hook("next-lead").hidden === false &&
    page.lastFocusHook() === "advance",
    page.advanceLabel() + " / " + page.lastFocusHook());

  page.advance();
  check("and step eight is reached",
    page.hook("progress").textContent === "Step 8 of 10." &&
    page.hook("panel-title").textContent === "What this view does not settle",
    page.hook("progress").textContent);
  check("with its own reading, and nothing left over from step seven",
    page.statementIds().length === 6 && page.choiceIds().length === 0 &&
    page.tasksShown() === false);
}

{
  // The same step, answered wrongly first. Nothing is put beyond use and the
  // step does not settle on a reading the view cannot support.
  const page = walkTo(fresh(), 6);
  page.advance();

  page.choose("choice-one-stops");
  check("a reading the view cannot support does not complete the step",
    page.tasks()[0].done === "no" && page.advanceVisible() === false);
  check("the control stays pressable and all three stay offered",
    page.root.querySelector('[data-choice="choice-one-stops"]').disabled
      !== true && page.choiceIds().length === 3);

  page.choose("choice-shared");
  check("nor does the other one", page.advanceVisible() === false);

  page.choose("choice-copies");
  check("and the reading that fits still completes it afterwards",
    page.tasks()[0].done === "yes" && page.advanceVisible() === true);
}

{
  // Reset from step seven, and the walk back to it.
  const page = walkTo(fresh(), 6);
  page.advance();
  page.choose("choice-copies");
  page.reset();

  check("a reset from step seven returns the opening step, with nothing left",
    page.hook("progress").textContent === "Step 1 of 10." &&
    page.marks().every((each) => each.mark === null) &&
    page.choiceIds().length === 0 && page.tasksShown() === false &&
    page.hook("principle").hidden === true);

  walkTo(page, 6);
  check("walking back to step seven finds it incomplete again",
    page.hook("progress").textContent === "Step 7 of 10." &&
    page.advanceLabel() === "Read both copies" &&
    page.choiceIds().length === 0 && page.hook("principle").hidden === true);

  page.advance();
  page.choose("choice-copies");
  check("and it can be completed a second time",
    page.advanceVisible() && page.advanceLabel() === "Continue");
  page.advance();
  check("reaching step eight again",
    page.hook("progress").textContent === "Step 8 of 10.");
}

{
  // The other two demonstrations. Their reading is a selection on the view,
  // which has not moved — so the focus is the whole fix there, and scrolling
  // the panel would take the boxes off screen instead.
  [2, 4].forEach((at) => {
    const page = walkTo(fresh(), at);
    page.advance();
    check("the reading is focused after the demonstration on step " + (at + 1),
      page.lastFocusHook() === "tasks-title", String(page.lastFocusHook()));
    check("and nothing in the panel is scrolled on step " + (at + 1),
      page.scrolledChoice() === null, String(page.scrolledChoice()));
  });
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

console.log("\n=== The three lines answer while they are typed ====================");

/* The other half of the review: the last task took what was typed and showed
   nothing for it, so it read as inert. Three answers now, at three distances
   — beside the field, under the fields, and the note's own lines below that —
   and none of them is a control the learner has to find before the typing
   counts. */

{
  const page = walkTo(fresh(), 9);

  check("before anything is typed, each field says it is not in the note",
    page.ownFieldStates().join(",") ===
      [DATA.COPY.ownWork.fieldEmpty, DATA.COPY.ownWork.fieldEmpty,
        DATA.COPY.ownWork.fieldEmpty].join(","),
    page.ownFieldStates().join(","));
  check("the count is truthful and says where the lines go",
    page.ownSummary() === DATA.COPY.ownWork.lineCount(0, 3),
    page.ownSummary());
  check("and nothing is previewed, because there is nothing to preview",
    page.ownPreviewShown() === false);

  page.type("system", "Claims platform");
  check("typing one line marks that field and only that field",
    page.ownFieldStates().join(",") ===
      [DATA.COPY.ownWork.fieldSaved, DATA.COPY.ownWork.fieldEmpty,
        DATA.COPY.ownWork.fieldEmpty].join(","),
    page.ownFieldStates().join(","));
  check("the count follows it",
    page.ownSummary() === DATA.COPY.ownWork.lineCount(1, 3),
    page.ownSummary());
  check("and the line itself is drawn, with the label it will carry",
    page.ownPreviewShown() === true &&
    page.ownPreviewLines().length === 1 &&
    page.ownPreviewLines()[0].indexOf("Claims platform") !== -1 &&
    page.ownPreviewLines()[0].indexOf("A system you work on") !== -1,
    page.ownPreviewLines().join(" | "));

  // The preview is the note's own content, so the two cannot disagree.
  check("what is previewed is what the note carries, with nothing pressed",
    page.artefact().markdown
      .indexOf("**A system you work on** Claims platform") !== -1);

  page.type("system", "");
  check("clearing a line takes it back out of both",
    page.ownPreviewShown() === false &&
    page.ownSummary() === DATA.COPY.ownWork.lineCount(0, 3) &&
    page.artefact().markdown.indexOf("A system you work on") === -1);

  // APL-ACC-04. A live region that spoke on every keystroke would be unusable.
  const before = page.announcements.length;
  page.type("where", "The API, in a container");
  page.type("where", "The API, in a container on the app server");
  check("the live region speaks when the count changes and not per keystroke",
    page.announcements.length - before === 1,
    page.announcements.slice(before).join(" | "));
}

{
  const page = walkTo(fresh(), 9);
  page.type("system", "Claims platform");
  page.type("unknown", "which network it sits on");

  check("nothing is confirmed before the control is pressed",
    page.hook("own-confirm").hidden === true);
  page.goToNote();
  check("pressing it says how many of the learner's lines are in the note",
    page.ownConfirm() === DATA.COPY.ownWork.confirmed(2), page.ownConfirm());
  check("and it puts them in front of the note rather than saving anything",
    page.root.querySelector("[data-artefact-copy]").focused === true);
  check("what the note carries is unchanged by pressing it",
    page.artefact().markdown.indexOf("**A system you work on** Claims " +
      "platform") !== -1 &&
    page.artefact().markdown.indexOf("which network it sits on") !== -1);

  const empty = walkTo(fresh(), 9);
  empty.goToNote();
  check("pressed with nothing written, it says so without pretending",
    empty.ownConfirm() === DATA.COPY.ownWork.confirmed(0),
    empty.ownConfirm());
  check("and the readings the learner made are still in the note",
    empty.artefact().markdown.indexOf("Booking website, inside Web server") !==
      -1);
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
