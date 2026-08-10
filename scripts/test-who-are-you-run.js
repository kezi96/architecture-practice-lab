/* =========================================================================
   Who are you, and who says so? — a headless run of the activity

       node scripts/test-who-are-you-run.js

   Run from scripts/test-who-are-you.py, which skips it when node is absent so
   the Python checks never gain a dependency they cannot satisfy.

   WHY THIS EXISTS
     The Python tests read the source. They can prove that a sentence is in the
     copy and that a hint was withdrawn; they cannot prove that the
     authentication decision lands in the identity provider's column and the
     authorisation decision in the application's, that a refused sign-in leaves
     the later steps saying they never ran, that nothing about an outcome is
     anywhere in the document before the learner acts, or that reset twice
     returns the same page both times. Those are properties of the running
     activity, and this file runs it.

     It builds a very small DOM — enough to parse the committed activity.html,
     create elements, set text and dispatch events — and then concatenates
     copy.js and activity.js into one function body, which is what the
     standalone build does to the same two files. ActivityShell and
     ArtefactExport are stubbed: they are shared components with their own
     tests, and what is under test here is this activity's own behaviour.

     Timers are made immediate, so the staggered path runs to completion
     without the suite waiting for it.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "identity", "activities", "who-are-you");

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

function makeInstance(source, namespaceToken, options) {
  const root = parseFragment(source)
    .querySelector('[data-activity="who-are-you"]');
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

  const ActivityShell = {
    attachAll: (selector, init) => { init(shell); }
  };
  const ArtefactExport = {
    register: (unusedRoot, builder) => { artefactBuilder = builder; }
  };

  /* Timers are immediate by default, so the staggered path runs to completion
     in-line and the suite never waits. With `manualTimers` they queue instead,
     which is the only way to hold the activity in a genuine mid-run moment and
     press something while it is there. clearTimeout really removes the entry:
     stopClock() depends on it, and a chain that resumed underneath a restarted
     run would make the test pass for the wrong reason. */
  const queued = new Map();
  let nextTimer = 1;
  const manual = Boolean(options && options.manualTimers);
  const windowStub = {
    setTimeout: (fn) => {
      if (!manual) { fn(); return 0; }
      const id = nextTimer;
      nextTimer += 1;
      queued.set(id, fn);
      return id;
    },
    clearTimeout: (id) => { queued.delete(id); },
    document: document,
    console: console
  };

  function tick() {
    const next = queued.entries().next();
    if (next.done) { return false; }
    queued.delete(next.value[0]);
    next.value[1]();
    return true;
  }

  /* The real shared component, not a stub. What the defined terms produce — a
     button, an aria-describedby, a definition hidden until it is opened — is
     exactly what some of these tests are about, so mocking it would test the
     mock. */
  const tipSource = fs.readFileSync(
    path.join(REPO, "components", "term-tip.js"), "utf8");
  new Function("window", tipSource)(windowStub);
  const TermTips = windowStub.TermTips;

  const copy = fs.readFileSync(path.join(DIR, "copy.js"), "utf8");
  const behaviour = fs.readFileSync(path.join(DIR, "activity.js"), "utf8");
  const run = new Function(
    "window", "document", "ActivityShell", "ArtefactExport", "TermTips",
    copy + "\n" + behaviour);
  run(windowStub, document, ActivityShell, ArtefactExport, TermTips);

  return {
    root: root,
    shell: shell,
    announcements: announcements,
    artefact: () => artefactBuilder(),
    hook: (name) => root.querySelector('[data-hook="' + name + '"]'),
    shown: (name) =>
      root.querySelector('[data-hook="' + name + '"]').shownText,
    /** Every defined term currently on the page. */
    terms: () => root.querySelectorAll(".term__word"),
    /** Terms written as bold text with no definition attached, because the
        definition is already visible in the key-terms block. */
    named: () => root.querySelectorAll(".term-named")
      .map((n) => n.getAttribute("data-term")),
    keyTerms: () => root.querySelectorAll(".key-terms__item")
      .map((item) => item.querySelector("DT").textContent),
    steps: () => root.querySelectorAll(".stage"),
    stepStates: () => root.querySelectorAll(".stage")
      .map((n) => n.getAttribute("data-state")),
    stepKinds: () => root.querySelectorAll(".stage")
      .map((n) => n.getAttribute("data-kind")),
    /** Which lane each stage card is in, in stage order. */
    stepLanes: () => root.querySelectorAll(".stage")
      .map((n) => n.getAttribute("data-lane")),
    /** Which column each stage card is in, in stage order. */
    stepColumns: () => root.querySelectorAll(".stage")
      .map((n) => Number(n.getAttribute("data-column"))),
    stepText: () => root.querySelectorAll(".stage")
      .map((n) => n.textContent),
    /** What visibly moved: the label, the lane it landed in, the column it
        landed in, and which way it travelled. This is the layer the redraw
        exists for, so it gets a first-class accessor. */
    chips: () => root.querySelectorAll(".chip").map((n) => ({
      label: n.querySelector(".chip__label").textContent,
      lane: n.getAttribute("data-lane"),
      column: Number(n.getAttribute("data-column")),
      dir: n.getAttribute("data-dir"),
      kind: n.getAttribute("data-kind"),
      reading: n.textContent
    })),
    /** What a stage produced and kept, rather than sent: the session. */
    badges: () => root.querySelectorAll(".stage__badge").map((n) => ({
      label: n.textContent,
      lane: n.parent.getAttribute("data-lane"),
      column: Number(n.parent.getAttribute("data-column"))
    })),
    boardShown: () =>
      root.querySelector('[data-hook="board"]').hidden === false,
    verdictShown: () =>
      root.querySelector('[data-hook="verdict"]').hidden === false,
    verdictResult: () =>
      root.querySelector('[data-hook="verdict"]').getAttribute("data-result"),
    verdictText: () =>
      root.querySelector('[data-hook="verdict-mark"]').textContent + " " +
      root.querySelector('[data-hook="verdict-line"]').textContent,
    stepThroughOffered: () =>
      root.querySelector('[data-hook="step-through"]').hidden === false,
    stepThroughLabel: () =>
      root.querySelector('[data-hook="step-through"]').textContent,
    stepThrough: function () {
      const button = root.querySelector('[data-hook="step-through"]');
      if (button.hidden) { throw new Error("no step-through control"); }
      button.click();
    },
    runLabel: () => root.querySelector('[data-hook="run"]').textContent,
    /** Do what an off-target instruction says, by finding the control the way
        a learner does: the control whose visible label is that label, and its
        option whose visible text is that value. Returns false if either is not
        on the page — which is the failure this is here to catch, because an
        instruction naming a control that is not on screen is no instruction
        at all. */
    followChange: function (label, value) {
      const selects = root.querySelectorAll("[data-setting]");
      for (let at = 0; at < selects.length; at += 1) {
        const select = selects[at];
        const control = select.parent;
        const named = control.querySelector(".control__label");
        if (!named || named.textContent !== label) { continue; }
        const option = select.children
          .filter((o) => o.tagName === "OPTION" && o.textContent === value)[0];
        if (!option) { return false; }
        select.value = option.getAttribute("value");
        select.dispatch("change");
        return true;
      }
      const legend = root.querySelector('[data-hook="placement-legend"]');
      if (legend && legend.textContent === label) {
        const radios = root.querySelectorAll("[data-placement]");
        for (let at = 0; at < radios.length; at += 1) {
          if (radios[at].parent.textContent.indexOf(value) === -1) { continue; }
          radios.forEach((each) => { each.checked = each === radios[at]; });
          radios[at].dispatch("change");
          return true;
        }
      }
      return false;
    },
    parties: () => root.querySelectorAll(".party").filter((n) => !n.hidden)
      .map((n) => n.querySelector(".party__name").textContent),
    partyStatus: (id) =>
      root.querySelector('[data-party="' + id + '"]')
        .querySelector(".party__status").textContent,
    /** Set one of the three settings, the way a learner does. */
    set: function (id, value) {
      const select = root.querySelector('[data-setting="' + id + '"]');
      if (!select || select.parent.parent.hidden) {
        throw new Error("the setting " + id + " is not on the page");
      }
      select.value = value;
      select.dispatch("change");
    },
    setPlacement: function (value) {
      const input = root.querySelector('[data-placement="' + value + '"]');
      if (!input) { throw new Error("no placement control"); }
      root.querySelectorAll("[data-placement]").forEach((each) => {
        each.checked = each === input;
      });
      input.dispatch("change");
    },
    placementOffered: () =>
      root.querySelector('[data-hook="placement"]').hidden === false,
    settingsOffered: () =>
      root.querySelector('[data-hook="settings"]').hidden === false,
    valuesShown: () =>
      root.querySelector('[data-hook="scenario"]').hidden === false,
    runOffered: () =>
      root.querySelector('[data-hook="run"]').hidden === false,
    /** Press Run and let the whole flow arrive. With immediate timers there is
        nothing left to drain, so this is what almost every test wants. */
    run: function () {
      this.runRaw();
      this.drain();
    },
    /** Press Run and leave whatever it scheduled outstanding. */
    runRaw: function () {
      const button = root.querySelector('[data-hook="run"]');
      if (button.hidden) { throw new Error("no run control is offered"); }
      button.click();
    },
    pending: () => queued.size,
    tick: tick,
    drain: function () {
      let guard = 0;
      while (tick() && guard < 200) { guard += 1; }
    },
    choiceIds: () => root.querySelectorAll("[data-choice]")
      .map((n) => n.getAttribute("data-choice")),
    choices: () => root.querySelectorAll("[data-choice]"),
    choose: function (id) {
      const button = root.querySelector('[data-choice="' + id + '"]');
      if (!button) { throw new Error("no choice control for " + id); }
      button.click();
    },
    type: function (id, value) {
      const input = root.querySelector('[data-own="' + id + '"]');
      if (!input) { throw new Error("no own-work field " + id); }
      input.value = value;
      input.dispatch("input");
    },
    advanceVisible: () =>
      root.querySelector('[data-hook="advance"]').hidden === false,
    advance: function () {
      const button = root.querySelector('[data-hook="advance"]');
      if (button.hidden) { throw new Error("there is no continue control yet"); }
      button.click();
    },
    quizOptions: () => root.querySelectorAll("[data-option]"),
    reset: function () { shell.reset(); }
  };
}

const FRAGMENT = fs.readFileSync(path.join(DIR, "activity.html"), "utf8");

function fresh(options) {
  return makeInstance(FRAGMENT, "apl1", options || { reducedMotion: true });
}

/** What each state needs doing to it, discovered nowhere: this is the
    intended route, and the journey walk below checks it is the only one that
    is needed. */
function step(page, at) {
  if (at === 0) { page.advance(); return; }               // Start
  if (at === 1) { page.advance(); page.advance(); return; } // split, continue
  if (at === 2) { page.run(); page.advance(); return; }
  if (at === 3) { page.set("action", "approve"); page.run(); page.advance(); return; }
  if (at === 4) { page.set("groups", "approvers"); page.run(); page.advance(); return; }
  if (at === 5) { page.set("credential", "old"); page.run(); page.advance(); return; }
  if (at === 6) { page.choose("authentication"); page.advance(); return; }
  if (at === 7) {
    page.choose("authorisation");
    page.set("credential", "current");
    page.set("groups", "staff");
    page.set("action", "approve");
    page.run();
    page.advance();
    return;
  }
  if (at === 8) {
    page.setPlacement("local");
    page.set("action", "submit");
    page.run();
    page.advance();
    return;
  }
  throw new Error("no route from state " + (at + 1));
}

function walkFrom(page, from, target) {
  for (let at = from; at < target; at += 1) { step(page, at); }
  return page;
}

function walkTo(page, target) { return walkFrom(page, 0, target); }

function snapshot(page) {
  return JSON.stringify({
    title: page.hook("panel-title").textContent,
    body: page.shown("panel-body"),
    progress: page.hook("progress").textContent,
    advance: page.hook("advance").textContent,
    advanceHidden: page.hook("advance").hidden,
    hintHidden: page.hook("hint").hidden,
    noteHidden: page.hook("note").hidden,
    note: page.hook("note-body").textContent,
    scenarioHidden: page.hook("scenario").hidden,
    settingsHidden: page.hook("settings").hidden,
    placementHidden: page.hook("placement").hidden,
    runHidden: page.hook("run").hidden,
    steps: page.stepText(),
    stepStates: page.stepStates(),
    emptyHidden: page.hook("flow-empty").hidden,
    statuses: ["act-user", "act-app", "act-idp"].map((id) => page.partyStatus(id)),
    feedbackHidden: page.hook("feedback").hidden,
    principleHidden: page.hook("principle").hidden,
    keyTerms: page.keyTerms(),
    recapHidden: page.hook("recap").hidden,
    ownHidden: page.hook("own-work").hidden,
    quizHidden: page.hook("quiz").hidden,
    choices: page.choiceIds(),
    marks: page.choices().map((n) => n.getAttribute("data-state") || "-"),
    settings: ["credential", "groups", "action"].map((id) => {
      const node = page.root.querySelector('[data-setting="' + id + '"]');
      return node ? node.value : "-";
    }),
    own: ["app", "authn", "authz"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    artefact: page.hook("artefact-lead").textContent,
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The page before anything is run ================================");

let page = fresh();

check("no step of the flow is on the board", page.steps().length === 0);
check("the board says so rather than being blank",
  page.hook("flow-empty").hidden === false &&
  page.hook("flow-empty").textContent.length > 0);
check("the two parties in play so far are named",
  page.parties().join(",") === "Maya Patel,Expenses application",
  page.parties().join(","));
check("each of them says what it holds and what is true of it now",
  page.root.querySelectorAll(".party__holds").filter((n) => !n.parent.hidden)
    .length === 2 &&
  page.root.querySelectorAll(".party__status").filter((n) => !n.parent.hidden)
    .length === 2);
// APL-LAN-02. The third party is the term "identity provider" on screen, and
// nothing defines it until state three. It arrives with its definition.
check("the identity provider is not on the board before it is defined",
  page.root.querySelector('[data-party="act-idp"]').hidden === true);
check("the objectives are stated before anything interactive",
  page.hook("objectives").hidden === false &&
  page.hook("objectives-list").children.length === 3);
check("the opening state has an action, and it says what it does",
  page.advanceVisible() && page.hook("advance").textContent === "Start");

// APL-INT-04. Nothing about an outcome may be discoverable before the learner
// acts — including in the markup, which a curious learner can read.
const beforeText = page.root.textContent;
check("no run result is anywhere in the document before anything is run",
  !/Happened|Stopped here|Did not happen|The token says|Claim 4471/
    .test(beforeText),
  (beforeText.match(/Happened|Stopped here|The token says|Claim 4471/) || [])
    .join(""));
check("no classification is in the document before anything is run",
  page.choiceIds().length === 0);
/* APL-LAN-02, measured on what is actually rendered rather than on the source.
   The domain label above the title — "Identity and Security" — is the taxonomy
   from data/domains.json, carried by every activity page in the collection,
   and is not this activity using a term in a teaching sentence. It is the one
   thing taken out before the reading. */
check("none of the eight terms is on screen before anything defines one",
  !/\bidentit(?:y|ies)\b|\baccounts?\b|\bauthentication\b|\bauthorisation\b|\bidentity provider\b|\bcredentials?\b|\btokens?\b|\bsessions?\b/i
    .test(page.root.shownText.replace(/Identity and Security/g, "")),
  (page.root.shownText.match(/identit\w*|accounts?|authentication|authorisation|credentials?|tokens?|sessions?/gi) || [])
    .join(", "));
check("no recap, own-work block or quick check is in the document yet",
  page.hook("recap").hidden === true &&
  page.hook("own-work").hidden === true &&
  page.hook("quiz").hidden === true);

// APL-INT-05. Nothing is ever offered inert.
check("no setting is offered on the opening state",
  page.settingsOffered() === false && page.valuesShown() === false);
check("no run control is offered either", page.runOffered() === false);
check("the placement switch is not on the page",
  page.placementOffered() === false);
check("nothing on the page is a disabled form control",
  page.root.querySelectorAll("button, select, fieldset, input")
    .every((node) => node.disabled !== true));

console.log("\n=== The three words are split before any flow runs =================");

page.advance();                                    // 1 -> 2
check("state two is about the three words",
  page.hook("panel-title").textContent ===
    "Three words for three different things");
check("nothing has run, and no setting is offered yet",
  page.steps().length === 0 && page.settingsOffered() === false);
check("the demonstration is a control the learner presses",
  page.hook("advance").textContent === "Split the question");
check("and there is nothing on screen splitting it yet",
  page.hook("note").hidden === true);

page.advance();
check("splitting the question puts three questions on screen",
  page.hook("note").hidden === false &&
  page.hook("note-rows").children.length === 6,
  String(page.hook("note-rows").children.length));
check("the four words are defined where they are introduced",
  page.keyTerms().join(",") ===
    "Identity,Account,Authentication,Authorisation",
  page.keyTerms().join(","));
check("and the step only completes after the demonstration",
  page.advanceVisible() && page.hook("advance").textContent === "Continue");

console.log("\n=== A sign-in that works, watched ==================================");

page.advance();                                    // 2 -> 3
check("state three shows the settings as values, not as controls",
  page.valuesShown() === true && page.settingsOffered() === false);
check("its run control says it is a worked example",
  page.hook("run").textContent === "Run worked example");
check("there is no route onward until it has been run",
  page.advanceVisible() === false);
check("the four terms of this state are defined here",
  page.keyTerms().join(",") ===
    "Identity provider,Credential,Token,Session",
  page.keyTerms().join(","));

page.run();
check("the whole flow runs", page.steps().length === 9);
check("every step happened",
  page.stepStates().every((s) => s === "done"), page.stepStates().join(","));
check("two of them are decisions",
  page.stepKinds().filter((k) => k === "authentication" ||
    k === "authorisation").length === 2, page.stepKinds().join(","));

// APL-INT-02. Where the decision happened has to be readable off the board.
const lanes = page.stepLanes();
const kinds = page.stepKinds();
check("the authentication decision sits in the identity provider column alone",
  lanes[kinds.indexOf("authentication")] === "3",
  lanes[kinds.indexOf("authentication")]);
check("the authorisation decision sits in the application column alone",
  lanes[kinds.indexOf("authorisation")] === "2",
  lanes[kinds.indexOf("authorisation")]);
check("the stages march left to right, one column each",
  page.stepColumns().join(",") === "1,2,3,4,5,6,7,8,9",
  page.stepColumns().join(","));
check("each check names the question it answers",
  page.root.querySelectorAll(".stage__decision").length === 2);

/* THE CHIPS ARE THE POINT OF THE PICTURE. Each one is drawn in the lane it
   arrived in, so what moved and where it went are readable without reading a
   word of the cards. */
const chips = page.chips();
const credential = chips.filter((c) => c.label === "Credential")[0];
const token = chips.filter((c) => c.label === "Token")[0];
check("what moves is labelled, and lands in the lane it went to",
  chips.length === 6, chips.map((c) => c.label).join(","));
check("Maya sends her credential straight to the identity provider",
  credential && credential.lane === "3" && credential.dir === "down",
  credential && credential.lane);
check("so it never lands in the expenses application lane",
  chips.filter((c) => c.label === "Credential" && c.lane === "2").length === 0);
check("and the chip reads as one sentence naming both parties",
  /Maya Patel sends Credential to Identity provider/.test(credential.reading),
  credential.reading);
check("the token travels from the identity provider to the application",
  token && token.lane === "2" && token.dir === "up" &&
  token.column > credential.column,
  token && (token.lane + " " + token.dir));
check("nothing labelled Token is ever sent by Maya",
  chips.filter((c) => c.label === "Token" && c.dir === "down").length === 0);

/* THE SPATIAL LESSON. Everything about who Maya is happens between her and
   the identity provider and ends with evidence arriving at the application;
   everything about what she may do happens inside the application, after
   that. If those two ever overlapped on this board the activity would be
   teaching the thing it exists to correct. */
check("authentication is settled before the application decides anything",
  kinds.indexOf("authentication") < kinds.indexOf("authorisation"));
check("the authorisation check comes after the token has arrived",
  page.stepColumns()[kinds.indexOf("authorisation")] > token.column);
const session = page.badges().filter((b) => b.label === "Session")[0];
check("the session is held in the application lane, once the token is in",
  session && session.lane === "2" && session.column > token.column,
  session && (session.lane + " at " + session.column));
check("and no stage after the token is in the identity provider lane at all",
  page.stepLanes().slice(page.stepColumns().indexOf(token.column) + 1)
    .every((l) => l !== "3"), page.stepLanes().join(" "));
check("the token line says what the token carries",
  /groups All staff/.test(page.stepText().join(" ")),
  page.stepText().join(" | "));
check("the parties report what is true of them now",
  page.partyStatus("act-user") === "Maya is signed in." &&
  /Session for Maya Patel/.test(page.partyStatus("act-app")) &&
  /issued a token/.test(page.partyStatus("act-idp")),
  [page.partyStatus("act-user"), page.partyStatus("act-app"),
   page.partyStatus("act-idp")].join(" | "));
check("the step is complete and names the next one",
  page.advanceVisible() &&
  /Signed in, and refused/.test(page.hook("next-lead").textContent),
  page.hook("next-lead").textContent);

console.log("\n=== Signed in, and refused =========================================");

page.advance();                                    // 3 -> 4
check("the settings are handed over here",
  page.settingsOffered() === true && page.valuesShown() === false);
check("and a hint is offered", page.hook("hint").hidden === false);
check("the board is cleared when the state changes", page.steps().length === 0);

page.run();                                         // still submitting her own
check("a run that is not the one asked for is still a real run",
  page.steps().length === 9);
/* THE DEFECT THIS REPLACES. The answer used to name the outcome the state
   wanted and no control at all, so a learner who had moved a second setting
   had nothing to act on. It now names what happened and the control to move,
   and noDeadEnds below proves it does so from every combination. */
check("it says what happened, in the words the systems would use",
  /Maya signed in, and the expenses application carried out the action/
    .test(page.shown("feedback")), page.shown("feedback"));
check("and it names the control to move and the value to move it to",
  /Set “What Maya asks the expenses application to do” to “Approve a colleague/
    .test(page.shown("feedback")), page.shown("feedback"));
check("and it says nothing about the activity itself",
  !/this step|the run this step/i.test(page.shown("feedback")),
  page.shown("feedback"));
check("and the step does not advance", page.advanceVisible() === false);

page.set("action", "approve");
page.run();
const refusedStates = page.stepStates();
check("the run stops at the authorisation decision",
  refusedStates.join(",") ===
    "done,done,done,done,done,done,done,stopped,notRun",
  refusedStates.join(","));
check("and the verdict names which of the two questions answered no",
  page.verdictShown() && page.verdictResult() === "denied" &&
  /Authentication succeeded. Authorisation denied the action./
    .test(page.verdictText()), page.verdictText());
check("the authentication decision still says it happened",
  refusedStates[kinds.indexOf("authentication")] === "done");
check("the identity provider still issued a token",
  /issued a token/.test(page.partyStatus("act-idp")),
  page.partyStatus("act-idp"));
check("and the application holds a session and refused the approval",
  /Session for Maya Patel/.test(page.partyStatus("act-app")) &&
  /refused/.test(page.partyStatus("act-app")),
  page.partyStatus("act-app"));
check("the principle is named after it has been watched",
  page.hook("principle").hidden === false &&
  /Signing in is not access/.test(page.shown("principle")),
  page.shown("principle"));

console.log("\n=== One fact changes, and the answer changes =======================");

page.advance();                                    // 4 -> 5
page.set("groups", "approvers");
page.run();
check("the same action now runs to the end",
  page.stepStates().every((s) => s === "done"), page.stepStates().join(","));
check("the token line has changed and nothing else has",
  /groups All staff, Expense approvers/.test(page.stepText().join(" ")),
  page.stepText().join(" | "));
check("the explanation puts the rule in the application",
  /expenses application decides/.test(page.shown("feedback")),
  page.shown("feedback"));

console.log("\n=== A sign-in that does not get that far ===========================");

page.advance();                                    // 5 -> 6
check("the hint has been withdrawn", page.hook("hint").hidden === true);

page.set("credential", "old");
page.run();
const stoppedStates = page.stepStates();
check("the run stops at the authentication decision",
  stoppedStates.join(",") ===
    "done,done,done,stopped,notRun,notRun,notRun,notRun,notRun",
  stoppedStates.join(","));
check("so no session is ever established",
  page.chips().filter((c) => c.label === "Session").length === 0,
  page.chips().map((c) => c.label).join(","));
check("and no token is ever issued",
  page.chips().filter((c) => c.label === "Token").length === 0,
  page.chips().map((c) => c.label).join(","));
check("the verdict names the failure as the authentication one",
  page.verdictShown() && page.verdictResult() === "refused" &&
  /Authentication failed. The authorisation check was never reached./
    .test(page.verdictText()), page.verdictText());
check("the authorisation decision never ran",
  stoppedStates[kinds.indexOf("authorisation")] === "notRun");
check("the application never received an identity for Maya",
  /never received an identity for Maya/.test(page.partyStatus("act-app")),
  page.partyStatus("act-app"));
check("and the two stops are in different lanes",
  lanes[kinds.indexOf("authentication")] !==
  lanes[kinds.indexOf("authorisation")]);

console.log("\n=== Diagnosis, with support and then without =======================");

page.advance();                                    // 6 -> 7
check("state seven offers a ticket to read",
  page.hook("note").hidden === false &&
  /sending me back to the sign-in/.test(page.hook("note-body").textContent),
  page.hook("note-body").textContent);
check("it offers two classifications",
  page.choiceIds().join(",") === "authentication,authorisation",
  page.choiceIds().join(","));
check("it offers a hint at this point", page.hook("hint").hidden === false);
check("nothing can be run here, so a run cannot answer it",
  page.runOffered() === false && page.settingsOffered() === false);

page.choose("authorisation");
check("a classification the evidence rules out is answered with the reason",
  /Not from this evidence/.test(page.shown("feedback")),
  page.shown("feedback"));
check("the question stays open", page.advanceVisible() === false);
// APL-INT-05. A control that is still on screen is still operable: pressing a
// ruled-out classification again re-reads its reason.
check("the ruled-out control keeps its mark and stays pressable",
  page.root.querySelector('[data-choice="authorisation"]')
    .getAttribute("data-state") === "rejected" &&
  page.root.querySelector('[data-choice="authorisation"]').disabled === false &&
  page.root.querySelector('[data-choice="authorisation"]')
    .getAttribute("aria-disabled") === null);

page.choose("authentication");
check("the fitting classification settles the state",
  page.advanceVisible() === true);
check("and every control is still pressable after it is settled",
  page.choices().every((n) => n.disabled === false &&
    n.getAttribute("aria-disabled") === null));
page.choose("authorisation");
check("pressing a ruled-out one again re-reads its reason and settles nothing",
  /Not from this evidence/.test(page.shown("feedback")) &&
  page.advanceVisible() === true);
page.choose("authentication");
check("and the feedback says what in the flow decided it",
  /never got past the sign-in/.test(page.shown("feedback")),
  page.shown("feedback"));

page.advance();                                    // 7 -> 8
check("state eight offers no hint", page.hook("hint").hidden === true);
check("and offers nothing to run until the ticket has been read",
  page.runOffered() === false && page.settingsOffered() === false);

page.choose("authorisation");
check("settling it opens the settings and the run control",
  page.runOffered() === true && page.settingsOffered() === true);
check("and the state is not complete until the run is produced",
  page.advanceVisible() === false);

page.set("credential", "current");
page.set("groups", "staff");
page.set("action", "approve");
page.run();
check("producing the refusal completes the state",
  page.advanceVisible() === true);
check("and the board shows the same shape as the ticket",
  page.stepStates().join(",") ===
    "done,done,done,done,done,done,done,stopped,notRun",
  page.stepStates().join(","));

console.log("\n=== Where sign-in lives ============================================");

page.advance();                                    // 8 -> 9
check("the placement switch is handed over here",
  page.placementOffered() === true);
check("it is two real radios",
  page.root.querySelectorAll("[data-placement]").length === 2 &&
  page.root.querySelectorAll("[data-placement]")
    .every((n) => n.type === "radio" && n.disabled !== true));
check("its ids and its group name carry the instance namespace",
  page.root.querySelectorAll("[data-placement]")
    .every((n) => n.id.indexOf("apl1-") === 0 && n.name === "apl1-placement"),
  page.root.querySelectorAll("[data-placement]").map((n) => n.id).join(", "));

page.setPlacement("local");
page.set("action", "submit");
page.run();
check("the flow has a different shape", page.steps().length === 7);
check("the identity provider performs no stage at all",
  page.stepLanes().every((l) => l !== "3"),
  page.stepLanes().join(" "));
check("and nothing is sent to its lane either, so the lane is empty",
  page.chips().every((c) => c.lane !== "3"),
  page.chips().map((c) => c.label + "->" + c.lane).join(","));
check("Maya's password now goes to the expenses application instead",
  page.chips().filter((c) => c.label === "Credential")[0].lane === "2");
check("and its card says it took no part",
  /Took no part/.test(page.partyStatus("act-idp")),
  page.partyStatus("act-idp"));
check("the application is now the authentication authority",
  page.stepKinds().filter((k) => k === "authentication").length === 1 &&
  page.stepLanes()[page.stepKinds().indexOf("authentication")] === "2");
check("the comparison names an advantage of the simpler arrangement",
  /simpler thing to build/.test(page.shown("principle")),
  page.shown("principle"));
check("and it is stated as a trade in this estate, not as a rule",
  /In this estate it is the poorer trade/.test(page.shown("principle")));

console.log("\n=== The recap ======================================================");

page.advance();                                    // 9 -> 10
check("the recap carries the flow in order",
  page.hook("recap").hidden === false &&
  page.hook("recap-flow").children.length === 8,
  String(page.hook("recap-flow").children.length));
check("and marks the two decisions in it",
  page.root.querySelectorAll(".recap__decision").length === 2);
check("and carries the eight words",
  page.hook("recap-terms").children.length === 16,
  String(page.hook("recap-terms").children.length));
check("the board is gone, because the recap is not about one run",
  page.boardShown() === false && page.hook("run").hidden === true &&
  page.hook("step-through").hidden === true);
check("there is no further teaching control",
  page.advanceVisible() === false);
check("but the state is not a dead end",
  page.hook("finish").hidden === false &&
  page.hook("quick-check").hidden === false);
check("the learner is asked the same two questions about a system of theirs",
  page.hook("own-work").hidden === false &&
  page.root.querySelectorAll("[data-own]").length === 3);
check("and those fields carry the instance namespace",
  page.root.querySelectorAll("[data-own]")
    .every((n) => n.id.indexOf("apl1-own-") === 0));

console.log("\n=== Nothing is scored ==============================================");

check("nothing on the page counts, grades or tallies",
  !/\bscore[ds]?\b|\bwell done\b|\bcorrect\b|\bincorrect\b|\d+\s*out of\s*\d+/i
    .test(page.root.textContent),
  (page.root.textContent.match(/score|well done|correct|out of/i) || []).join(""));

console.log("\n=== The quick check ================================================");

{
  const one = walkTo(fresh(), 9);
  one.hook("quick-check").click();
  check("the quick check opens in place of the recap",
    one.hook("quiz").hidden === false && one.hook("recap").hidden === true);

  const positions = [];
  const total = 4;
  for (let at = 0; at < total; at += 1) {
    const options = one.quizOptions();
    check("question " + (at + 1) + " offers more than one answer",
      options.length >= 2, String(options.length));
    // Press every option in turn on a fresh draw would be a different test;
    // what matters here is that exactly one is the fitting one and that the
    // page says so with a reason rather than a verdict.
    let found = -1;
    for (let option = 0; option < options.length; option += 1) {
      const probe = walkTo(fresh(), 9);
      probe.hook("quick-check").click();
      for (let skip = 0; skip < at; skip += 1) {
        probe.quizOptions()[0].click();
        probe.hook("quiz-next").click();
      }
      probe.quizOptions()[option].click();
      if (probe.hook("quiz-feedback").getAttribute("data-tone") === "good") {
        found = option + 1;
      }
    }
    positions.push(found);
    options[0].click();
    if (at + 1 < total) { one.hook("quiz-next").click(); }
  }

  check("every question has exactly one fitting answer",
    positions.every((p) => p > 0), positions.join(","));
  check("the fitting answer is not always the first option",
    positions.filter((p) => p === 1).length <= 1, positions.join(","));
  check("and it moves around: at least three positions are used",
    new Set(positions).size >= 3, positions.join(","));
  check("the check says outright that nothing was scored",
    /Nothing was scored/.test(one.shown("quiz-feedback")),
    one.shown("quiz-feedback"));

  one.hook("quiz-back").click();
  check("it can be left, and the recap comes back",
    one.hook("quiz").hidden === true && one.hook("recap").hidden === false);
}

console.log("\n=== The export waits its turn ======================================");

{
  const one = walkTo(fresh(), 5);
  const early = one.artefact();
  check("the artefact refuses before the recap", early.ready === false);
  check("and says what is missing",
    /Work through the flow first/.test(early.reason), early.reason);
  check("it is de-emphasised rather than removed",
    one.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "pending");

  walkFrom(one, 5, 9);
  const ready = one.artefact();
  check("the artefact is ready at the recap", ready.ready === true);
  check("and the block is marked ready",
    one.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "ready");
  check("it records the runs the learner produced",
    /Sign-in refused at the identity provider/.test(ready.markdown) &&
    /the approval refused by the expenses application/.test(ready.markdown),
    ready.markdown);
  check("and says where each of them stopped, and with whom",
    /stopped with Identity provider, at the step that answers who this is/
      .test(ready.markdown) &&
    /stopped with Expenses application, at the step that answers what they may do/
      .test(ready.markdown), ready.markdown);
  check("it records both classifications the learner settled on",
    (ready.markdown.match(/Read as: \*\*an/g) || []).length === 2,
    ready.markdown);
  check("it omits the own-work section while the fields are empty",
    ready.markdown.indexOf("about one of mine") === -1);
  check("it says it came from one fictional estate",
    /one fictional estate/.test(ready.markdown));
  check("and that it is not a security standard",
    /not a security standard/.test(ready.markdown));
  check("it reports no value the learner never saw",
    !/undefined|null|NaN/.test(ready.markdown));

  one.type("app", "Payroll");
  one.type("authn", "The corporate directory");
  const withOwn = one.artefact();
  check("what the learner types about their own system is carried",
    /about one of mine/.test(withOwn.markdown) &&
    /Payroll/.test(withOwn.markdown) &&
    /The corporate directory/.test(withOwn.markdown), withOwn.markdown);
  check("and a field left blank is left out",
    withOwn.markdown.indexOf("what each of them may do there") === -1,
    withOwn.markdown);
}

console.log("\n=== A truthful artefact ============================================");

{
  /* A run never produced is never reported. Reaching the recap requires three
     of the five outcomes; the two local ones are optional, and the learner
     below never produces the local refusal. */
  const one = walkTo(fresh(), 9);
  const made = one.artefact();
  check("an outcome the learner never produced is not in the note",
    made.markdown.indexOf("Sign-in refused by the expenses application itself")
      === -1, made.markdown);
  check("and one they did produce is",
    /Signed in, and the action carried out/.test(made.markdown));
}

console.log("\n=== Reset, twice ===================================================");

{
  const one = fresh();
  const start = snapshot(one);

  walkTo(one, 6);
  check("the page has genuinely moved on", snapshot(one) !== start);

  one.reset();
  const first = snapshot(one);
  if (first !== start) {
    const a = JSON.parse(start);
    const b = JSON.parse(first);
    Object.keys(a).forEach((key) => {
      if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) {
        console.log("      differs: " + key + "  " +
          JSON.stringify(a[key]) + " -> " + JSON.stringify(b[key]));
      }
    });
  }
  check("reset returns the whole page to the start", first === start,
    "differences remain");

  walkFrom(one, 0, 9);
  one.type("app", "Payroll");
  one.reset();
  check("a second reset is identical to the first", snapshot(one) === first);

  /* A whole-page snapshot would pass even if reset left a live switch on the
     opening state, because the affordance is an attribute. Assert it. */
  check("reset takes every control away again",
    one.settingsOffered() === false && one.placementOffered() === false &&
    one.runOffered() === false);
  check("reset clears the board and the party statuses",
    one.steps().length === 0 && one.chips().length === 0 &&
    one.verdictShown() === false &&
    one.partyStatus("act-user") === "Maya has not signed in yet.");
  check("and puts the third party back off the board",
    one.parties().length === 2, one.parties().join(","));
  check("reset empties the learner own-work answers",
    one.artefact().ready === false);
}

console.log("\n=== The staggered path =============================================");

{
  const moving = makeInstance(FRAGMENT, "apl2", { reducedMotion: false });
  walkFrom(moving, 0, 2);
  moving.run();
  check("a staggered run reaches the same board",
    moving.steps().length === 9 &&
    moving.stepStates().every((s) => s === "done"),
    moving.stepStates().join(","));
  check("and its outcome is judged at the end",
    moving.advanceVisible() === true);
}

console.log("\n=== The run control is live while a flow is filling in =============");

/* APL-INT-05. A control on screen has to be doing something the whole time it
   is offered, and this is the one moment where that is easy to get wrong: a
   run part-drawn on the board. Pressing Run then starts the flow again with
   whatever the settings now say — which is what its label promises — rather
   than being swallowed while the board finishes drawing the old result. */

{
  const one = makeInstance(FRAGMENT, "apl4",
    { reducedMotion: false, manualTimers: true });
  walkFrom(one, 0, 3);                      // to state four, settings live

  one.set("action", "approve");
  one.runRaw();
  check("a staggered run draws its first step and schedules the rest",
    one.steps().length === 1 && one.pending() === 1,
    one.steps().length + " drawn, " + one.pending() + " scheduled");
  check("the run control is still on the page while the flow fills in",
    one.runOffered() === true);
  check("and it is not marked as unavailable in any form",
    one.root.querySelector('[data-hook="run"]').disabled === false &&
    one.root.querySelector('[data-hook="run"]')
      .getAttribute("aria-disabled") === null &&
    one.root.querySelector('[data-hook="run"]')
      .getAttribute("data-running") === null);

  // The press that used to be swallowed, with a setting changed under it.
  one.set("groups", "approvers");
  one.runRaw();
  check("pressing it again starts the flow over rather than doing nothing",
    one.steps().length === 1 && one.pending() === 1,
    one.steps().length + " drawn, " + one.pending() + " scheduled");

  one.drain();
  check("and the board ends up showing what the settings now say",
    one.stepStates().join(",") ===
      "done,done,done,done,done,done,done,done,done",
    one.stepStates().join(","));
  check("the interrupted run leaves nothing scheduled behind it",
    one.pending() === 0, String(one.pending()));
  check("so the stage count is the flow's, not two runs' worth",
    one.steps().length === 9, String(one.steps().length));
  /* The interrupted run was the one this state is waiting for, and the
     restarted one is not. So if the board had gone on drawing the first, the
     step would have completed; it did not, which is the proof that the press
     took effect rather than being swallowed. */
  check("and it is the restarted run that gets judged, not the interrupted one",
    /Set “The groups Maya's account is in” to “All staff”/
      .test(one.shown("feedback")) && one.advanceVisible() === false,
    one.shown("feedback"));
}

console.log("\n=== Two copies on one page =========================================");

{
  const first = makeInstance(FRAGMENT, "apl1", { reducedMotion: true });
  const second = makeInstance(FRAGMENT, "apl2", { reducedMotion: true });
  const firstIds = first.root.querySelectorAll("[data-setting]").map((n) => n.id);
  const secondIds = second.root.querySelectorAll("[data-setting]").map((n) => n.id);
  check("the generated control ids differ between copies",
    firstIds.length > 0 &&
    firstIds.every((id) => secondIds.indexOf(id) === -1),
    firstIds.join(", ") + " / " + secondIds.join(", "));
  check("the radio groups differ too, so one copy cannot unset the other",
    first.root.querySelector("[data-placement]").name !==
    second.root.querySelector("[data-placement]").name);
  check("every generated label points at its own control",
    first.root.querySelectorAll(".control__label")
      .every((label) => !label.getAttribute("for") ||
        firstIds.concat(
          first.root.querySelectorAll("[data-own]").map((n) => n.id),
          first.root.querySelectorAll("[data-placement]").map((n) => n.id))
          .indexOf(label.getAttribute("for")) !== -1));

  walkTo(first, 6);
  check("running one copy leaves the other untouched",
    second.steps().length === 0 &&
    second.hook("panel-title").textContent !==
      first.hook("panel-title").textContent);
}

console.log("\n=== Defined terms ==================================================");

{
  const one = fresh();
  one.advance();
  one.advance();
  check("a term defined in the visible block is not also given a tooltip",
    one.terms().length === 0, String(one.terms().length));

  const two = walkTo(fresh(), 3);
  two.set("action", "approve");
  two.run();
  check("a term taught on an earlier state keeps its reminder",
    two.terms().length >= 2, String(two.terms().length));
  check("and the state that defines it does not also give it one",
    two.named().length === 0, two.named().join(","));
  check("and its definition is exposed to assistive technology",
    two.terms().every((word) => word.getAttribute("aria-describedby")));
  check("the reminder is a real button, so the keyboard reaches it",
    two.terms().every((word) => word.type === "button"));
}

console.log("\n=== No run state can become impossible to leave ====================");

/* THE DEFECT THIS EXISTS FOR, AND WHY IT IS WORTH THIS MUCH MACHINERY.

   Step four of ten is completed by a run in which three settings line up:
   approve the claim, stay in All staff, keep the current password. The state
   declared the OUTCOME it was waiting for and no settings at all, and the
   answer to a run that was not that outcome could only name settings the state
   had listed. So it named none. A learner who did what the panel asked — set
   the action to approve — and had also moved the groups control, which state
   four hands them in the same breath, produced a run that was allowed, was
   told their run was not the one being waited for, was told nothing about
   which control to move, and had no Continue button. Reported from a real
   session as "Step 4 of 10 has no Continue button", and correctly: there was
   no route out of that state except guessing.

   A test that walks the intended path would never have found it, because the
   intended path works. This walks every path: every run state, every
   combination of the controls that state offers, and for each one either the
   state completes or the guidance names changes that DO complete it — followed
   through the DOM the way a learner would follow them, by finding the control
   with that label and the option with that value.

   It also proves the smaller promise underneath: the changes named are the
   FEWEST that work, and they never name a control that is not on screen. */

{
  const RUN_STATES = [3, 4, 5, 7];
  const VALUES = {
    credential: ["current", "old"],
    groups: ["staff", "approvers"],
    action: ["submit", "approve"]
  };

  let combinations = 0;
  let alreadyRight = 0;
  let recovered = 0;
  const stuck = [];
  const unnamed = [];

  RUN_STATES.forEach((at) => {
    VALUES.credential.forEach((credential) => {
      VALUES.groups.forEach((groups) => {
        VALUES.action.forEach((action) => {
          combinations += 1;
          const page = walkTo(fresh(), at);
          /* State eight settles its classification before it offers any
             controls, so a learner reaches the settings only through the
             answer. Do the same. */
          if (page.choiceIds().length && !page.settingsOffered()) {
            page.choose("authorisation");
          }
          page.set("credential", credential);
          page.set("groups", groups);
          page.set("action", action);
          page.run();

          if (page.advanceVisible()) { alreadyRight += 1; return; }

          const said = page.shown("feedback");
          const asked = [];
          const pattern = /Set “([^”]+)” to “([^”]+)”/g;
          let found;
          while ((found = pattern.exec(said)) !== null) {
            asked.push([found[1], found[2]]);
          }
          if (!asked.length) {
            unnamed.push("state " + (at + 1) + ": " + said);
            return;
          }
          const followed = asked.every((pair) =>
            page.followChange(pair[0], pair[1]));
          page.run();
          if (followed && page.advanceVisible()) { recovered += 1; return; }
          stuck.push("state " + (at + 1) + " from " + credential + "/" +
            groups + "/" + action + ": " + said);
        });
      });
    });
  });

  check("every run state was walked from every combination of its controls",
    combinations === 32, String(combinations));
  check("a run that is not the one being waited for always names a control",
    unnamed.length === 0, unnamed.join(" || "));
  check("and doing exactly what it says always completes the state",
    stuck.length === 0, stuck.join(" || "));
  check("so no combination is a dead end",
    alreadyRight + recovered === combinations,
    alreadyRight + " already right, " + recovered + " recovered");
}

/* Step four on its own, spelled out, because it is the one that was reported
   and a count above it would not say so. */
{
  const page = walkTo(fresh(), 3);
  check("step four offers no route onward before its run is produced",
    page.advanceVisible() === false);

  // Exactly the reported journey: do what the panel asks, and move one more.
  page.set("action", "approve");
  page.set("groups", "approvers");
  page.run();
  check("the reported journey still does not complete the state",
    page.advanceVisible() === false);
  check("but it now says which control to move, and to what",
    /Set “The groups Maya's account is in” to “All staff”/
      .test(page.shown("feedback")), page.shown("feedback"));

  page.followChange("The groups Maya's account is in", "All staff");
  page.run();
  check("and following it produces the Continue control",
    page.advanceVisible() === true && page.hook("advance").textContent ===
      "Continue", page.hook("advance").textContent);
  check("which is where the keyboard has been put",
    page.hook("advance").focused === true);
  check("and the next state is named on it, not just Continue",
    /One fact changes, and the answer changes/
      .test(page.hook("next-lead").textContent),
    page.hook("next-lead").textContent);

  page.advance();
  check("pressing it really does leave step four",
    page.hook("progress").textContent === "Step 5 of 10.",
    page.hook("progress").textContent);
}

console.log("\n=== Watching it, and stepping through it ===========================");

/* The worked example is the first flow a learner sees, so it has to be
   followable. Two things make it so, and both are tested here rather than
   asserted in a comment: it arrives one stage at a time with a real pause
   between them, and a learner who would rather not wait can move it by hand. */

{
  const moving = makeInstance(FRAGMENT, "apl2",
    { reducedMotion: false, manualTimers: true });
  walkFrom(moving, 0, 2);

  moving.runRaw();
  check("the worked run arrives one stage at a time",
    moving.steps().length === 1 && moving.pending() === 1,
    moving.steps().length + " drawn, " + moving.pending() + " scheduled");

  const seen = [];
  let guard = 0;
  while (moving.pending() && guard < 40) {
    seen.push(moving.steps().length);
    moving.tick();
    guard += 1;
  }
  check("and every stage gets the board to itself before the next arrives",
    seen.join(",") === "1,2,3,4,5,6,7,8", seen.join(","));
  check("the whole worked flow is nine stages",
    moving.steps().length === 9, String(moving.steps().length));
}

{
  const stepped = makeInstance(FRAGMENT, "apl3", { reducedMotion: false });
  walkFrom(stepped, 0, 2);
  check("a step-through control is offered before anything has run",
    stepped.stepThroughOffered() === true &&
    stepped.stepThroughLabel() === "Step through",
    stepped.stepThroughLabel());

  stepped.stepThrough();
  check("one press draws one stage",
    stepped.steps().length === 1, String(stepped.steps().length));
  check("and the control then says what the next press does",
    stepped.stepThroughLabel() === "Next stage", stepped.stepThroughLabel());

  let guard = 0;
  while (stepped.stepThroughOffered() && guard < 20) {
    stepped.stepThrough();
    guard += 1;
  }
  check("pressing it to the end draws the same nine stages",
    stepped.steps().length === 9 &&
    stepped.stepStates().every((s) => s === "done"),
    stepped.stepStates().join(","));
  check("the control is then gone, because there is no next stage",
    stepped.stepThroughOffered() === false);

  /* It comes back the moment there is something for it to draw again. A
     learner who changes a setting after stepping through one run must not
     have to press Run to get the paced reading back. */
  const moved = walkTo(fresh(), 3);
  let guardTwo = 0;
  while (moved.stepThroughOffered() && guardTwo < 20) {
    moved.stepThrough();
    guardTwo += 1;
  }
  check("and stepping a run to the end on a state with controls ends it too",
    moved.stepThroughOffered() === false);
  moved.set("action", "approve");
  check("but moving a setting brings it back, because a fresh run is a job",
    moved.stepThroughOffered() === true &&
    moved.stepThroughLabel() === "Step through", moved.stepThroughLabel());
  moved.stepThrough();
  check("and that press starts the new run at stage one",
    moved.steps().length === 1, String(moved.steps().length));
  check("and stepping through judges the run exactly as watching it does",
    stepped.advanceVisible() === true && stepped.verdictShown() === true &&
    stepped.verdictResult() === "allowed");

  /* The two paces are two paces, not two boards. */
  const watched = walkTo(fresh(), 2);
  watched.run();
  check("a stepped board and a watched board are the same board",
    stepped.stepText().join("|") === watched.stepText().join("|"));
  check("and carry the same chips in the same lanes",
    JSON.stringify(stepped.chips()) === JSON.stringify(watched.chips()));
}

console.log("\n=== Replay ========================================================");

{
  const page = walkTo(fresh(), 2);
  check("before a run the control offers a run",
    page.runLabel() === "Run worked example", page.runLabel());

  page.run();
  const first = page.stepText().join("|");
  check("once it has run, the control offers to replay it",
    page.runLabel() === "Replay the flow", page.runLabel());

  page.run();
  check("and replaying produces exactly the same board",
    page.stepText().join("|") === first);
  check("with the same verdict",
    page.verdictResult() === "allowed" && page.verdictShown() === true);

  /* A replay is only a replay while nothing has moved. */
  const later = walkTo(fresh(), 3);
  later.run();
  check("a completed run on a state with controls offers a replay too",
    later.runLabel() === "Replay the flow", later.runLabel());
  later.set("action", "approve");
  check("but moving a control takes the offer away, because it would be a lie",
    later.runLabel() === "Run the flow", later.runLabel());
}

console.log("\n=== What the learner changes, changes the flow =====================");

/* The thing the redraw must not have cost: the settings are still the point,
   and each of them moves something visible. */

{
  const base = walkTo(fresh(), 3);
  base.set("action", "approve");
  base.run();
  const denied = {
    states: base.stepStates().join(","),
    verdict: base.verdictResult(),
    chips: base.chips().map((c) => c.label).join(","),
    badges: base.badges().map((b) => b.label).join(",")
  };

  const earlier = walkTo(fresh(), 5);
  earlier.set("credential", "old");
  earlier.run();
  check("breaking the password moves where the flow stops",
    earlier.stepStates().indexOf("stopped") <
      denied.states.split(",").indexOf("stopped"),
    earlier.stepStates().join(","));
  check("and no identity is established, so no session is either",
    earlier.chips().map((c) => c.label).join(",") ===
      "Opens the app,Sign in here,Credential" && earlier.badges().length === 0,
    earlier.chips().map((c) => c.label).join(","));
  check("the authorisation check is never reached",
    earlier.stepStates()[earlier.stepKinds().indexOf("authorisation")] ===
      "notRun");
  check("whereas a signed-in refusal reaches it and answers no",
    denied.verdict === "denied" && denied.chips.indexOf("Token") !== -1 &&
    denied.badges.indexOf("Session") !== -1,
    denied.chips + " / " + denied.badges);

  const allowed = walkTo(fresh(), 4);
  allowed.set("action", "approve");
  allowed.set("groups", "approvers");
  allowed.run();
  check("and one fact changed at the identity provider allows the same action",
    allowed.verdictResult() === "allowed" &&
    allowed.stepStates().every((s) => s === "done"),
    allowed.stepStates().join(","));
  check("with the token now carrying the group the rule asks for",
    /groups All staff, Expense approvers/.test(allowed.stepText().join(" ")),
    allowed.stepText().join(" | "));
}

console.log("\n=== Reduced motion loses the motion and nothing else ===============");

{
  const still = makeInstance(FRAGMENT, "apl4", { reducedMotion: true });
  walkFrom(still, 0, 2);
  still.run();
  const moving = walkTo(fresh(), 2);
  moving.run();

  check("the same stages arrive, in the same order",
    still.stepText().join("|") === moving.stepText().join("|"));
  check("the same things move, to the same lanes",
    JSON.stringify(still.chips()) === JSON.stringify(moving.chips()));
  check("the same verdict is named",
    still.verdictText() === moving.verdictText());
  check("and nothing is scheduled, because nothing is staggered",
    still.pending() === 0, String(still.pending()));
}

console.log("\n=== Each layer says its own thing ==================================");

/* VISUAL shows what happened, STATUS names the important state, EXPLANATION
   names the principle. The failure mode is the third quietly becoming a second
   narration of the first, which is what a board with a paragraph under it
   always drifts towards. Two mechanical guards, neither of them brittle. */

{
  const page = walkTo(fresh(), 2);
  page.run();

  const cards = page.root.querySelectorAll(".stage");
  const repeats = cards.filter((card) => {
    const what = card.querySelector(".stage__what");
    const line = card.querySelector(".stage__result");
    return what && line && what.textContent === line.textContent;
  });
  check("no stage says the same thing twice on its own card",
    repeats.length === 0, String(repeats.length));

  const verdictLine = page.root
    .querySelector('[data-hook="verdict-line"]').textContent;
  const elsewhere = page.root.textContent.split(verdictLine).length - 1;
  check("the verdict is stated once on the page, and only by the verdict",
    verdictLine.length > 20 && elsewhere === 1, String(elsewhere));

  const boardText = page.stepText().join(" ");
  const panelText = page.shown("panel-body") + page.shown("feedback");
  const narrated = page.steps()
    .map((card) => card.querySelector(".stage__what").textContent)
    .filter((what) => panelText.indexOf(what) !== -1);
  check("and the teaching panel does not restate the stages underneath",
    narrated.length === 0 && boardText.length > 0, narrated.join(" | "));
}

console.log("\n=== The whole journey, walked ======================================");

{
  const one = fresh();
  const seen = [];
  for (let at = 0; at < 10; at += 1) {
    seen.push({
      title: one.hook("panel-title").textContent,
      progress: one.hook("progress").textContent,
      signal: one.hook("signal").hidden
        ? null : one.hook("signal-text").textContent,
      keyTerms: one.keyTerms().length,
      hint: one.hook("hint").hidden === false
    });
    if (at < 9) {
      step(one, at);
      seen[at].advanceText = one.hook("advance").textContent;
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
      "|Identity, authentication and authorisation|Identity provider|" +
      "Authorisation||Authentication|||Where sign-in lives|",
    seen.map((s) => s.signal).join("|"));
  check("only the two introducing states define terms",
    seen.map((s) => s.keyTerms).join(",") === "0,4,4,0,0,0,0,0,0,0",
    seen.map((s) => s.keyTerms).join(","));
  check("support reduces across the two diagnostic states",
    seen[6].hint === true && seen[7].hint === false);
  check("and across the three guided states before them",
    seen[3].hint === true && seen[4].hint === true && seen[5].hint === false);
}

console.log("\n" + "=".repeat(68));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
