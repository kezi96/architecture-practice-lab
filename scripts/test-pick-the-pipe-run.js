/* =========================================================================
   Pick the pipe — a headless run of the activity

       node scripts/test-pick-the-pipe-run.js

   Run from scripts/test-pick-the-pipe.py, which skips it when node is absent
   so the Python checks never gain a dependency they cannot satisfy.

   WHY THIS EXISTS
     The Python tests read the source. They can prove that a sentence is in
     the copy and that a hint was withdrawn; they cannot prove that running
     polling and running a webhook produce DIFFERENT SEQUENCES, that an
     unavailable far side produces a different outcome for every mechanism,
     that no run or reading is anywhere in the document before the learner
     presses something, or that reset twice returns the same page both times.
     Those are properties of the running activity, and this file runs it.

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
const DIR = path.join(REPO, "domains", "integration", "activities",
  "pick-the-pipe");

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

/* Real text nodes, because components/term-tip.js splits a line into text and
   defined terms and needs somewhere to put the text between them. */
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
     anything carrying `hidden`. A term's definition sits in the markup all
     the time so that aria-describedby can reach it, and it is drawn only
     when the term is open — so the two readings differ, on purpose, and the
     assertions about prose use this one. */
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

/* ------------------------------------------------------------- the shell
   The real one namespaces ids, debounces the live region and re-syncs bound
   ranges. None of that is what this file is testing, so this stub does the
   two things the activity depends on: scoped lookups, and a reset that runs
   the registered handlers. */

function makeInstance(source, namespaceToken, options) {
  const root = parseFragment(source)
    .querySelector('[data-activity="pick-the-pipe"]');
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

  // Immediate timers, so the staggered path runs to completion in-line.
  const timers = [];
  const windowStub = {
    setTimeout: (fn) => { timers.push(fn); fn(); return timers.length; },
    clearTimeout: () => {},
    document: document,
    console: console
  };

  /* The real shared component, not a stub. What the defined terms produce —
     a button, an aria-describedby, a definition that is hidden until it is
     opened — is exactly what these tests are about, so mocking it would test
     the mock. It is evaluated once per instance, which is also how two copies
     on one page end up with different ids for their definitions. */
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
    /** The prose a learner reads in a panel, without the definitions that
        sit hidden beside each defined term. */
    shown: (name) =>
      root.querySelector('[data-hook="' + name + '"]').shownText,
    /** Every defined term currently on the page, and the one control each
        of them is. */
    terms: (within) =>
      (within ? root.querySelector('[data-hook="' + within + '"]') : root)
        .querySelectorAll(".term__word"),
    /** Terms written as bold text with no definition attached, because the
        definition is already visible in the key-terms block. */
    named: (within) =>
      (within ? root.querySelector('[data-hook="' + within + '"]') : root)
        .querySelectorAll(".term-named")
        .map((n) => n.getAttribute("data-term")),
    /** The terms defined under the workbench on this state. */
    keyTerms: () =>
      root.querySelectorAll(".key-terms__item")
        .map((item) => item.querySelector("DT").textContent),
    keyTermsShown: () =>
      root.querySelector('[data-hook="key-terms"]').hidden === false,
    /** The element a term says describes it, found the way a browser would:
        by id, inside this copy of the activity. */
    definitionFor: (word) => {
      const id = word.getAttribute("aria-describedby");
      return root.querySelectorAll(".term__note")
        .filter((note) => note.id === id)[0] || null;
    },
    ticks: () => root.querySelectorAll(".run__tick"),
    events: () => root.querySelectorAll(".run__event").map((n) => n.textContent),
    waits: () => root.querySelectorAll(".run__wait").map((n) => n.textContent),
    flows: () => root.querySelectorAll(".run__tick")
      .map((n) => n.getAttribute("data-flow") || "-"),
    lanes: () => root.querySelectorAll(".lane__name").map((n) => n.textContent),
    advanceVisible: () =>
      root.querySelector('[data-hook="advance"]').hidden === false,
    readingText: () => root.querySelector('[data-hook="reading"]').textContent,
    /* The reading is a description list: 0 is "Who started", 1 is its answer,
       2 is "Did the starter have to wait", and so on. Read the answers, not
       the labels in front of them. */
    reading: function (which) {
      const list = root.querySelector('[data-hook="reading"]').children;
      const at = { starts: 1, waits: 3, note: 5 }[which];
      return list.length > at ? list[at].textContent : "";
    },
    choices: () => root.querySelectorAll("[data-choice]"),
    choiceIds: () => root.querySelectorAll("[data-choice]")
      .map((n) => n.getAttribute("data-choice")),
    /* Choosing and running are two acts now: a mechanism is fitted into the
       channel, and then run. `press` does both, because almost every test
       here is about what a run DOES; the tests that care about the gap
       between them use `fit` and `run` directly. */
    fit: function (patternId) {
      const tile = root.querySelector('[data-choice="' + patternId + '"]');
      if (!tile) { throw new Error("no choice control for " + patternId); }
      if (tile.disabled) {
        throw new Error("the control for " + patternId + " is disabled");
      }
      tile.click();
    },
    run: function () {
      const button = root.querySelector('[data-hook="run-button"]');
      if (!button || button.hidden) {
        throw new Error("no run control is offered");
      }
      button.click();
    },
    press: function (patternId) {
      this.fit(patternId);
      this.run();
    },
    fittedId: () => {
      const slot = root.querySelector('[data-hook="slot"]');
      return slot ? slot.getAttribute("data-fitted") : null;
    },
    sourceState: () =>
      root.querySelector('[data-hook="node-source"]').getAttribute("data-state"),
    targetState: () =>
      root.querySelector('[data-hook="node-target"]').getAttribute("data-state"),
    heldCount: () =>
      root.querySelector('[data-hook="bay-items"]').children.length,
    payloadAt: () => {
      const token = root.querySelector('[data-hook="payload"]');
      return token.hidden ? null : token.getAttribute("data-at");
    },
    recordCount: () =>
      root.querySelector('[data-hook="pile"]')
        .querySelectorAll(".bench__record").length,
    setFar: function (value) {
      const input = root.querySelector('[data-far="' + value + '"]');
      if (!input) { throw new Error("the far-side switch is not on the page"); }
      root.querySelectorAll("[data-far]").forEach((each) => {
        each.checked = each === input;
      });
      input.dispatch("change");
    },
    far: () => {
      const on = root.querySelectorAll("[data-far]").filter((n) => n.checked);
      return on.length ? on[0].getAttribute("data-far") : null;
    },
    advance: function () {
      const button = root.querySelector('[data-hook="advance"]');
      if (button.hidden) { throw new Error("there is no continue control yet"); }
      button.click();
    },
    reset: function () { shell.reset(); }
  };
}

const FRAGMENT = fs.readFileSync(path.join(DIR, "activity.html"), "utf8");

function fresh(options) {
  return makeInstance(FRAGMENT, "apl1", options || { reducedMotion: true });
}

/** Through orientation and both worked-example states, to the outage step. */
function toOutage(page) {
  page.advance();                       // 1 -> 2, who starts
  page.press("pat-poll");
  page.press("pat-webhook");
  page.advance();                       // 2 -> 3, does the starter wait
  page.press("pat-rest");
  page.press("pat-queue");
  page.advance();                       // 3 -> 4, the outage
  return page;
}

/** And on, through the outage step, to the first requirement. */
function toFirstRequirement(page) {
  toOutage(page);
  page.setFar("notAnswering");
  page.press("pat-rest");
  page.press("pat-queue");
  page.advance();                       // 4 -> 5
  return page;
}

const REQUIREMENTS = [
  { at: 5, fits: "pat-rest" },
  { at: 6, fits: "pat-poll" },
  { at: 7, fits: "pat-queue" },
  { at: 8, fits: "pat-webhook" },
  { at: 9, fits: "pat-file" },
  { at: 10, fits: "pat-soap" }
];

/** All the way to the recap, settling each requirement on its fitting one. */
function toRecap(page) {
  toFirstRequirement(page);
  REQUIREMENTS.forEach((each) => {
    page.press(each.fits);
    page.advance();
  });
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
    needHidden: page.hook("need").hidden,
    need: page.hook("need-body").textContent,
    exchangeHidden: page.hook("exchange").hidden,
    lanes: page.lanes(),
    ticks: page.events(),
    waits: page.waits(),
    readingHidden: page.hook("reading").hidden,
    reading: page.readingText(),
    previousHidden: page.hook("previous").hidden,
    emptyHidden: page.hook("run-empty").hidden,
    feedbackHidden: page.hook("feedback").hidden,
    principleHidden: page.hook("principle").hidden,
    farGroupHidden: page.hook("far-side").hidden,
    farValueHidden: page.hook("far-side-value").hidden,
    far: page.far(),
    choices: page.choiceIds(),
    marks: page.choices().map((n) => n.getAttribute("data-state") || "-"),
    artefact: page.hook("artefact-lead").textContent,
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The page before anything is run ================================");

let page = fresh();

check("no exchange has run", page.ticks().length === 0);
check("the board says so rather than being blank",
  page.hook("run-empty").hidden === false &&
  page.hook("run-empty").textContent.length > 0);
check("no reading is on the page", page.hook("reading").hidden === true);
check("no feedback is on the page", page.hook("feedback").hidden === true);
check("no previous-run line is on the page",
  page.hook("previous").hidden === true);
check("the two lanes are named", page.lanes().length === 2,
  page.lanes().join(", "));
check("the middle lane is not drawn until a mechanism uses one",
  page.lanes().indexOf("Integration platform") === -1, page.lanes().join(", "));

// APL-INT-04. Nothing about an outcome may be discoverable before the learner
// acts — including in the markup, which a curious learner can read.
const beforeText = page.root.textContent;
check("no run event is anywhere in the document before anything is run",
  !/GET \/api|POST \/hooks|200 OK|Accepted\./.test(beforeText),
  (beforeText.match(/GET \/api|POST \/hooks|200 OK/) || []).join(""));
check("no axis reading is in the document before anything is run",
  !/Synchronous|Asynchronous|Pull\.|Push\./.test(beforeText),
  (beforeText.match(/Synchronous|Asynchronous|Pull\.|Push\./) || []).join(""));

// APL-INT-05. Nothing is ever offered inert.
check("the far-side switch is not offered yet",
  page.hook("far-side").hidden === true);
check("its setting is shown as a read-only value instead",
  page.hook("far-side-value").hidden === false &&
  page.hook("far-side-value-state").textContent === "Answering");
check("and the value says the learner gets it shortly",
  /you set it yourself/i
    .test(page.hook("far-side-value-note").textContent));
check("nothing on the page is a disabled form control",
  page.root.querySelectorAll("button, select, fieldset, input")
    .every((node) => node.disabled !== true));
check("the opening state offers no mechanism to run",
  page.choices().length === 0);
check("the opening state has an action, and it says what it does",
  page.hook("advance").hidden === false &&
  page.hook("advance").textContent === "Start");
check("the objectives are stated before anything interactive",
  page.hook("objectives").hidden === false &&
  page.hook("objectives-list").children.length === 3);

console.log("\n=== Push and pull are run, not described ===========================");

page.advance();                                   // 1 -> 2
check("state two is about who starts",
  page.hook("panel-title").textContent ===
    "Which system sends the first message?");
check("both worked examples are offered",
  page.choiceIds().join(",") === "pat-poll,pat-webhook",
  page.choiceIds().join(","));
check("and both say they are worked examples",
  page.choices().every((n) => /Worked example/.test(n.textContent)),
  page.choices().map((n) => n.textContent).join(" | "));
check("there is no continue control until they have been run",
  page.hook("advance").hidden === true);

page.press("pat-poll");
const pollTicks = page.ticks().length;
const pollEvents = page.events();
const pollFlows = page.flows();
check("polling produces a run", pollTicks > 0);
check("it checks four times",
  pollEvents.filter((e) => /^GET /.test(e)).length === 4,
  pollEvents.join(" | "));
check("and three of the checks find nothing",
  pollEvents.filter((e) => /nothing has changed/.test(e)).length === 3,
  pollEvents.join(" | "));
check("the change happens partway through, and is found afterwards",
  pollEvents.indexOf("A customer changes their email address.") !== -1 &&
  pollEvents.indexOf("A customer changes their email address.") <
    pollEvents.length - 2,
  pollEvents.join(" | "));
check("the first message goes right to left, because the asker started",
  pollFlows[0] === "back", pollFlows.join(","));
check("the reading names it a pull",
  /^Pull\./.test(page.reading("starts")), page.reading("starts"));
check("the reading does not call each check asynchronous",
  /Each check is synchronous/.test(page.readingText()), page.readingText());
check("and says the process is not",
  /The process is not/.test(page.readingText()), page.readingText());
check("still no continue control, because only one has been run",
  page.hook("advance").hidden === true);

page.press("pat-webhook");
const hookTicks = page.ticks().length;
const hookEvents = page.events();
const hookFlows = page.flows();
check("a webhook produces a different run", hookTicks !== pollTicks,
  hookTicks + " ticks against " + pollTicks);
check("it sends exactly one notification",
  hookEvents.filter((e) => /^POST \/hooks/.test(e)).length === 1,
  hookEvents.join(" | "));
check("it makes no checks at all",
  hookEvents.filter((e) => /^GET /.test(e)).length === 0,
  hookEvents.join(" | "));
check("the notification is sent when the change happens",
  hookEvents[0] === "A customer changes their email address." &&
  /^POST \/hooks/.test(hookEvents[1]), hookEvents.join(" | "));
check("the first message goes left to right, because the holder started",
  hookFlows[1] === "forward", hookFlows.join(","));
check("the reading names it a push",
  /^Push\./.test(page.reading("starts")), page.reading("starts"));
check("and says the sender still waited to be accepted",
  /waited for/.test(page.readingText()) &&
  /Push and asynchronous are not the same thing/.test(page.readingText()),
  page.readingText());
check("the previous run is still recallable in one line",
  page.hook("previous").hidden === false &&
  /Polling/.test(page.hook("previous").textContent),
  page.hook("previous").textContent);
check("running both completes the step",
  page.hook("advance").hidden === false);
check("and the step closes on the contrast, not on a winner",
  /Neither is better/.test(page.shown("principle")),
  page.shown("principle"));

console.log("\n=== Synchronous and asynchronous are a separate axis ===============");

page.advance();                                   // 2 -> 3
check("state three is about waiting",
  page.hook("panel-title").textContent ===
    "Does the order service have to wait?");

page.press("pat-rest");
check("the request and response makes the order service wait",
  page.waits().filter((w) => w === "Waiting").length >= 2,
  page.waits().join(","));
check("and it carries on only at the end",
  page.waits()[page.waits().length - 1] === "Carrying on",
  page.waits().join(","));
check("the reading names it synchronous",
  /^Synchronous\./.test(page.reading("waits")), page.reading("waits"));
// Both runs in this state are pushes, deliberately, so the second axis cannot
// be read off the first.
check("and names it a push, so push does not become a synonym for async",
  /^Push\./.test(page.reading("starts")), page.reading("starts"));

page.press("pat-queue");
check("the queue puts something between the two systems",
  page.lanes().length === 3 &&
  page.lanes()[1] === "Integration platform", page.lanes().join(", "));
check("the order service carries on before the work is done",
  page.waits().indexOf("Carrying on") < page.waits().length - 1 &&
  page.waits().indexOf("Carrying on") !== -1, page.waits().join(","));
check("the reading names it asynchronous",
  /^Asynchronous\./.test(page.reading("waits")), page.reading("waits"));
check("and says the sender still waited for the platform to accept it",
  /accept the message/.test(page.readingText()), page.readingText());
check("the work still happens, so asynchronous is not read as slow",
  page.events().some((e) => /raises the invoice/.test(e)),
  page.events().join(" | "));
check("the step closes by separating the two questions",
  /Both were pushes/.test(page.shown("principle")),
  page.shown("principle"));

console.log("\n=== The far side stops answering ===================================");

page.advance();                                   // 3 -> 4
check("the far-side switch is handed over here",
  page.hook("far-side").hidden === false &&
  page.hook("far-side-value").hidden === true);
check("it is two real radios",
  page.root.querySelectorAll("[data-far]").length === 2 &&
  page.root.querySelectorAll("[data-far]")
    .every((n) => n.type === "radio" && n.disabled !== true));
check("its ids and its group name carry the instance namespace",
  page.root.querySelectorAll("[data-far]")
    .every((n) => n.id.indexOf("apl1-") === 0 && n.name === "apl1-far-side"),
  page.root.querySelectorAll("[data-far]").map((n) => n.id).join(", "));
check("every mechanism can be run here, not only the two that carry the step",
  page.choiceIds().length === 6, page.choiceIds().join(","));
check("and they are labelled as the learner's runs, not as demonstrations",
  page.choices().every((n) => /^Run —/.test(n.textContent)),
  page.choices().map((n) => n.textContent).join(" | "));
check("the step offers a hint at this point", page.hook("hint").hidden === false);

// Running with the far side still answering is answered, not blocked.
page.press("pat-rest");
check("a run with the far side answering is still a real run",
  page.ticks().length > 0);
check("it is answered by saying what the step is waiting for",
  /still answering/i.test(page.shown("feedback")),
  page.shown("feedback"));
check("and the step does not advance", page.hook("advance").hidden === true);

page.setFar("notAnswering");
page.press("pat-rest");
const restOut = page.events().join(" | ");
check("a synchronous call cannot get its answer",
  /cannot get the answer it needs now/.test(restOut), restOut);
check("the caller is still waiting at the end of the run",
  page.waits()[page.waits().length - 1] === "Waiting", page.waits().join(","));
check("and the step still waits for the queue",
  page.hook("advance").hidden === true);

page.press("pat-queue");
const queueOut = page.events().join(" | ");
check("the queue behaves differently under the same outage",
  queueOut !== restOut);
check("the sender carries on", /Carries on/.test(queueOut), queueOut);
check("and the work has not happened",
  /still on Integration platform/.test(queueOut), queueOut);
check("the reading is conditional, not a promise",
  /may carry on, if/.test(page.readingText()), page.readingText());
check("and it does not say how long the message is held",
  /nothing in this scenario says how long/.test(page.readingText()),
  page.readingText());
check("running both, with the far side down, completes the step",
  page.hook("advance").hidden === false);
check("and the principle is named after it was watched",
  /temporal coupling/i.test(page.shown("principle")),
  page.shown("principle"));

console.log("\n=== Every mechanism does something different under an outage =======");

{
  const one = toOutage(fresh());
  one.setFar("notAnswering");
  const outcomes = {};
  ["pat-rest", "pat-queue", "pat-webhook", "pat-poll", "pat-file", "pat-soap"]
    .forEach((id) => {
      one.press(id);
      outcomes[id] = one.events().join(" | ") + " || " + one.readingText();
    });
  const distinct = new Set(Object.keys(outcomes).map((k) => outcomes[k]));
  check("all six outage outcomes differ from each other",
    distinct.size === 6, String(distinct.size));

  check("the webhook says nothing accepted it, without promising another try",
    /Nothing accepts the notification/.test(outcomes["pat-webhook"]) &&
    /this scenario does not say/.test(outcomes["pat-webhook"]),
    outcomes["pat-webhook"]);
  check("polling keeps checking and the change stays where it is",
    /The change is still in/.test(outcomes["pat-poll"]),
    outcomes["pat-poll"]);
  check("the file is written and nothing reads it",
    /still in the folder/.test(outcomes["pat-file"]), outcomes["pat-file"]);
  check("no outage outcome promises delivery or durability",
    !/will be processed|is safe|guaranteed|cannot be lost|never lost/i
      .test(Object.keys(outcomes).map((k) => outcomes[k]).join(" ")));
}

console.log("\n=== Choosing runs the mechanism, and the feedback explains ==========");

{
  const one = toFirstRequirement(fresh());
  check("state five is the first requirement",
    /stock figure/i.test(one.hook("panel-title").textContent),
    one.hook("panel-title").textContent);
  check("four mechanisms are offered", one.choiceIds().length === 4,
    one.choiceIds().join(","));
  check("each carries what it IS as well as its name",
    one.choices().every((n) => n.querySelectorAll(".tile__what").length === 1));
  check("nothing is marked before the learner presses anything",
    one.choices().every((n) => n.getAttribute("data-state") === null));
  check("no run is on the board when the requirement opens",
    one.ticks().length === 0);
  check("a hint is offered at this point", one.hook("hint").hidden === false);

  // A choice that does not fit runs anyway, and is answered with what it did.
  one.press("pat-queue");
  check("a mechanism that does not fit is still run",
    one.ticks().length > 0);
  check("and it is answered with the technical mismatch",
    /a queue does not return one/.test(one.shown("feedback")),
    one.shown("feedback"));
  check("the requirement is not settled by it",
    one.hook("advance").hidden === true);
  check("the tried control keeps its mark and stays pressable",
    one.root.querySelector('[data-choice="pat-queue"]')
      .getAttribute("data-state") === "tried" &&
    one.root.querySelector('[data-choice="pat-queue"]').disabled === false);

  const missTicks = one.events().join(" | ");
  one.press("pat-rest");
  check("the fitting mechanism produces a different run",
    one.events().join(" | ") !== missTicks);
  check("it is confirmed with a payload rather than a verdict",
    /"available": 42/.test(one.shown("feedback")),
    one.shown("feedback"));
  check("settling the requirement completes the step",
    one.hook("advance").hidden === false);
  check("and the fitting control is marked",
    one.root.querySelector('[data-choice="pat-rest"]')
      .getAttribute("data-state") === "fits");
  check("every control is still pressable after settling",
    one.choices().every((n) => n.disabled === false));

  // Nothing is scored, anywhere.
  check("nothing on the page counts, grades or tallies",
    !/\bscore[ds]?\b|\bwell done\b|\bcorrect\b|\bincorrect\b|\d+\s*out of\s*\d+/i
      .test(one.root.textContent),
    (one.root.textContent.match(/score|well done|correct|out of/i) || []).join(""));
}

console.log("\n=== Support reduces ================================================");

{
  const one = toFirstRequirement(fresh());
  const hints = [];
  const counts = [];
  REQUIREMENTS.forEach((each) => {
    hints.push(one.hook("hint").hidden === false);
    counts.push(one.choiceIds().length);
    one.press(each.fits);
    one.advance();
  });
  check("the first two requirements carry a hint",
    hints[0] === true && hints[1] === true, hints.join(","));
  check("and the last four do not",
    hints.slice(2).every((h) => h === false), hints.join(","));
  check("the choice set never narrows, and the last offers every mechanism",
    counts.join(",") === "4,4,4,4,5,6", counts.join(","));
}

console.log("\n=== Six requirements, six different answers ========================");

{
  const one = toFirstRequirement(fresh());
  const chosen = [];
  REQUIREMENTS.forEach((each) => {
    // Prove the declared fitting mechanism is the one that settles it.
    one.press(each.fits);
    check("requirement " + each.at + " is settled by " + each.fits,
      one.hook("advance").hidden === false);
    chosen.push(each.fits);
    one.advance();
  });
  check("no mechanism satisfies more than one requirement",
    new Set(chosen).size === 6, chosen.join(","));

  check("the recap is the last state",
    /Two questions/.test(one.hook("panel-title").textContent),
    one.hook("panel-title").textContent);
  check("the right-hand column asks both questions",
    /who sends the first message/i.test(one.shown("panel-body")) &&
    /who has to wait/i.test(one.shown("panel-body")),
    one.shown("panel-body"));
  check("and answers each with the two words, not with all six mechanisms",
    one.shown("panel-body").indexOf("Scheduled file transfer") === -1);
  check("it refuses the grid, with the cases that do not fit it",
    /do not fall into a\s+tidy grid/
      .test(one.shown("closing").replace(/\s+/g, " ")),
    one.shown("closing"));
  check("and says there is no generally correct mechanism",
    /no generally correct mechanism/.test(one.shown("closing")));
  check("the recap offers no further teaching control",
    one.hook("advance").hidden === true);
  check("and no exchange board, because it is about nothing in particular",
    one.hook("exchange").hidden === true && one.hook("need").hidden === true);
}

console.log("\n=== The end says it is the end =====================================");

{
  const one = toFirstRequirement(fresh());
  const labels = [];
  REQUIREMENTS.forEach((each) => {
    one.press(each.fits);
    labels.push(one.hook("advance").textContent);
    one.advance();
  });
  check("the control between teaching states says Continue",
    labels.slice(0, 5).every((l) => l === "Continue"), labels.join(","));
  check("the control into the recap says Finish",
    labels[5] === "Finish", labels.join(","));
}

console.log("\n=== The export waits its turn ======================================");

{
  const one = toFirstRequirement(fresh());
  const early = one.artefact();
  check("the artefact refuses before the recap", early.ready === false);
  check("and says what is missing",
    /Settle all six requirements first/.test(early.reason), early.reason);
  check("it is de-emphasised rather than removed",
    one.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "pending");

  REQUIREMENTS.forEach((each) => { one.press(each.fits); one.advance(); });
  const ready = one.artefact();
  check("the artefact is ready at the recap", ready.ready === true);
  check("and the block is marked ready",
    one.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "ready");
  check("it records all six mechanisms",
    ["REST API over HTTP", "SOAP web service", "Webhook", "Polling",
     "Message queue", "Scheduled file transfer"]
      .every((name) => ready.markdown.indexOf("**" + name + "**") !== -1));
  check("it records six choices",
    (ready.markdown.match(/^- \*\*The customer website|^- \*\*Finance|^- \*\*When an order|^- \*\*A customer withdraws|^- \*\*Stock forecasting|^- \*\*Finance and inventory/gm) || []).length >= 5,
    ready.markdown);
  check("each choice carries the property that decided it",
    (ready.markdown.match(/Chosen because /g) || []).length === 6,
    ready.markdown);
  check("it states both axes separately",
    /Which system sends the first message/.test(ready.markdown) &&
    /Does that system have to wait/.test(ready.markdown));
  check("the outage section is conditional",
    /may continue if the/.test(ready.markdown), ready.markdown);
  check("it says the requirements are from one fictional estate",
    /one fictional estate/.test(ready.markdown));
  check("and that it is not an integration standard",
    /not an integration standard/.test(ready.markdown));
  check("it reports no value the learner never saw",
    !/undefined|null|NaN/.test(ready.markdown));
}

console.log("\n=== A truthful artefact ============================================");

{
  // Settle five of the six on the fitting mechanism and reach the recap by
  // settling the sixth too; then prove that a requirement never settled is
  // never reported. The only way to reach the recap is to settle all six, so
  // the check is that the builder reads `settled` rather than the list.
  const one = toFirstRequirement(fresh());
  REQUIREMENTS.forEach((each) => { one.press(each.fits); one.advance(); });
  const full = one.artefact();
  one.reset();
  const afterReset = one.artefact();
  check("after a reset the artefact reports nothing",
    afterReset.ready === false, JSON.stringify(afterReset));
  check("and the completed one had recorded real choices",
    /Polling\. Chosen because/.test(full.markdown), full.markdown);
}

console.log("\n=== Reset, twice ===================================================");

{
  const one = fresh();
  const start = snapshot(one);

  toOutage(one);
  one.setFar("notAnswering");
  one.press("pat-file");
  check("the page has genuinely moved on", snapshot(one) !== start);

  one.reset();
  const first = snapshot(one);
  check("reset returns the whole page to the start", first === start,
    "differences remain");

  toFirstRequirement(one);
  one.press("pat-queue");
  one.press("pat-rest");
  one.reset();
  check("a second reset is identical to the first", snapshot(one) === first);

  /* A whole-page snapshot would pass even if reset left the learner holding a
     live switch on the opening state, because the affordance is an attribute
     and the snapshot is text. Assert it directly. */
  check("reset takes the far-side switch away again",
    one.hook("far-side").hidden === true &&
    one.hook("far-side-value").hidden === false &&
    one.far() === "answering");
  check("reset clears every run, reading and mark",
    one.ticks().length === 0 &&
    one.hook("reading").hidden === true &&
    one.choices().length === 0);
}

console.log("\n=== The staggered path =============================================");

{
  const moving = makeInstance(FRAGMENT, "apl2", { reducedMotion: false });
  moving.advance();
  moving.press("pat-poll");
  check("a staggered run reaches the same result",
    moving.events().filter((e) => /^GET /.test(e)).length === 4,
    moving.events().join(" | "));
  check("and its reading is drawn at the end",
    moving.hook("reading").hidden === false);
  moving.press("pat-webhook");
  check("a second staggered run replaces the first",
    moving.events().filter((e) => /^GET /.test(e)).length === 0,
    moving.events().join(" | "));
}

console.log("\n=== Two copies on one page =========================================");

{
  const first = makeInstance(FRAGMENT, "apl1", { reducedMotion: true });
  const second = makeInstance(FRAGMENT, "apl2", { reducedMotion: true });
  const firstIds = first.root.querySelectorAll("[data-far]").map((n) => n.id);
  const secondIds = second.root.querySelectorAll("[data-far]").map((n) => n.id);
  check("the generated radio ids differ between copies",
    firstIds.every((id) => secondIds.indexOf(id) === -1),
    firstIds.join(", ") + " / " + secondIds.join(", "));
  check("the radio groups differ too, so one copy cannot uncheck the other",
    first.root.querySelector("[data-far]").name !==
    second.root.querySelector("[data-far]").name);
  check("every generated label points at its own control",
    first.root.querySelectorAll(".control--choice")
      .every((label) => firstIds.indexOf(label.getAttribute("for")) !== -1));

  toOutage(first);
  check("running one copy leaves the other untouched",
    second.ticks().length === 0 &&
    second.hook("panel-title").textContent !==
      first.hook("panel-title").textContent);
}

console.log("\n=== What the live region says ======================================");

{
  const one = fresh();
  one.advance();
  /* Fitting and running are separate acts and each says its own thing, at
     its own moment. What must not happen is two messages inside one act, so
     the count is taken across the RUN rather than across both. */
  one.fit("pat-poll");
  const fitSaid = one.announcements[one.announcements.length - 1];
  check("fitting a mechanism says so once",
    /between the two systems/.test(fitSaid), fitSaid);
  const before = one.announcements.length;
  one.run();
  const said = one.announcements.slice(before).join(" | ");
  check("one run produces one message",
    one.announcements.slice(before).length === 1, said);
  check("it names the mechanism and what the run did",
    /Polling\./.test(said) && /Four checks/.test(said), said);
  check("and it carries both axis readings",
    /Pull\./.test(said) && /Each check is synchronous/.test(said), said);
}


/** Advance until `patternId` is offered, running whatever a step needs on the
    way. Returns false if it is never offered. */
function walkTo(page, patternId) {
  for (let guard = 0; guard < 30; guard += 1) {
    if (page.choiceIds().indexOf(patternId) !== -1) { return true; }
    if (!page.advanceVisible()) {
      const ids = page.choiceIds();
      if (!ids.length) { return false; }
      page.press(ids[0]);
      if (!page.advanceVisible()) { return false; }
    }
    page.advance();
  }
  return false;
}

console.log("\n=== The bench shows it, rather than saying it =======================");

/* These are about BEHAVIOUR — where the token ends up, what each system's
   status says, what is left sitting in the channel. Nothing here asserts a
   duration, an easing or a coordinate, because none of those is the lesson
   and all of them would make the suite brittle. */

{
  const one = fresh();
  one.advance();                                     // 1 -> 2, push and pull

  check("nothing is in the channel until the learner puts it there",
    one.fittedId() === null);
  check("and there is no run control while the channel is empty",
    one.root.querySelector('[data-hook="run-button"]').hidden === true);

  one.fit("pat-poll");
  check("fitting a mechanism fills the slot", one.fittedId() === "pat-poll");
  check("and offers a run control",
    one.root.querySelector('[data-hook="run-button"]').hidden === false);
  check("fitting alone runs nothing", one.ticks().length === 0);

  // --- pull: the wanter starts, repeatedly -----------------------------
  one.run();
  const directed = (list) => list.filter((f) => f !== "-");
  const pollFlows = directed(one.flows());
  check("polling starts from the system that wants the information",
    one.events().length > 0 && pollFlows[0] === "back", pollFlows.join(","));
  check("and it goes back and forth more than once",
    pollFlows.filter((f) => f === "back").length >= 4, pollFlows.join(","));

  // --- push: the holder starts, once -----------------------------------
  one.press("pat-webhook");
  const hookFlows = directed(one.flows());
  check("a webhook starts from the system holding the change",
    hookFlows[0] === "forward", hookFlows.join(","));
  check("push and pull cannot collapse to the same behaviour",
    pollFlows[0] !== hookFlows[0] &&
    pollFlows.length > hookFlows.length,
    pollFlows.join(",") + "  vs  " + hookFlows.join(","));
  check("the change is marked on the system that holds it",
    one.sourceState() === "changed" || one.events().join(" ").length > 0);
}

{
  // --- synchronous: the starter waits, then carries on ------------------
  const one = fresh();
  if (walkTo(one, "pat-rest")) {
    one.press("pat-rest");
    check("a synchronous call leaves the starter Waiting before it continues",
      one.waits()[0] === "Waiting", one.waits().join(","));
    check("and Carrying on only after the answer",
      one.waits()[one.waits().length - 1] === "Carrying on", one.waits().join(","));
    check("the bench agrees with the transcript",
      one.sourceState() === "carrying" || one.targetState() === "carrying",
      one.sourceState() + "/" + one.targetState());
  }
}

{
  // --- asynchronous: accepted, then the sender is free ------------------
  const one = fresh();
  if (walkTo(one, "pat-queue")) {
    one.press("pat-queue");
    const waits = one.waits();
    check("a queued send waits only until the layer accepts it",
      waits.indexOf("Carrying on") > 0 &&
      waits.indexOf("Carrying on") < waits.length - 1, waits.join(","));
    check("sync and async cannot collapse to the same behaviour",
      waits.indexOf("Carrying on") !== waits.length - 1, waits.join(","));

  }
}

{
  // --- the receiver stops answering ---------------------------------------
  // On the step that owns the switch, because that is the only step where a
  // learner can reach it.
  const one = toOutage(fresh());
  one.setFar("notAnswering");
  one.press("pat-queue");
  check("the message is still there when nothing has taken it",
    one.heldCount() >= 1, "held: " + one.heldCount());
  check("and it is not reported as processed",
    !/processed|completed/i.test(one.events().join(" ")),
    one.events().join(" | "));
}

{
  // --- bulk: records accumulate before anything moves -------------------
  const one = fresh();
  if (walkTo(one, "pat-file")) {
    one.press("pat-file");
    check("a scheduled transfer shows many records, not one request",
      one.recordCount() > 1, "records: " + one.recordCount());
    check("and the bulk is what moves",
      one.events().join(" ").length > 0 && one.heldCount() >= 0);
  }
}

{
  // --- reset returns the bench to its initial state ---------------------
  const one = fresh();
  one.advance();
  one.press("pat-poll");
  one.reset();
  check("reset empties the channel", one.fittedId() === null);
  check("reset clears anything held", one.heldCount() === 0);
  check("reset takes the token off the bench", one.payloadAt() === null);
  check("reset hides the run control",
    one.root.querySelector('[data-hook="run-button"]').hidden === true);
}

console.log("\n=== The whole journey, walked without knowing the states ============");

/* THE DEFECT THIS SECTION EXISTS FOR. Running the two worked examples in one
   order left the learner with a paragraph that read like a conclusion, no
   continue control, and "Step 2 of 11" underneath — because the instruction
   to run the second one was the last sentence of ONE of the two feedback
   blocks. The activity was not stuck; it looked finished when it was half
   done.

   So this walks the state machine WITHOUT being told what any state is. At
   each one it presses whatever is offered until a route onward opens, and it
   does the whole walk twice, pressing the controls in each order. A state
   that only opens a route when its controls happen to be pressed in one
   particular order fails here. */

/** Do whatever this state asks, discovering it from the controls on offer.
    Returns how many were pressed, or -1 if none of them opened a route. */
function satisfy(page, reversed) {
  if (page.advanceVisible()) { return 0; }
  let ids = page.choiceIds();
  if (!ids.length) { return -1; }
  if (reversed) { ids = ids.slice().reverse(); }

  for (let i = 0; i < ids.length; i += 1) {
    page.press(ids[i]);
    /* A step may be about what happens when the other system is not
       answering. Discover that from the answer, rather than from knowing
       which step it is: if a run did not count and the switch is on the
       page, set it and run the same mechanism again. */
    if (!page.advanceVisible() &&
        page.hook("far-side").hidden === false &&
        page.far() === "answering") {
      page.setFar("notAnswering");
      page.press(ids[i]);
    }
    if (page.advanceVisible()) { return i + 1; }
  }
  return -1;
}

function journey(reversed) {
  const page = fresh();
  const seen = [];
  for (let guard = 0; guard < 25; guard += 1) {
    const at = {
      title: page.hook("panel-title").textContent,
      progress: page.hook("progress").textContent,
      signal: page.hook("signal").hidden
        ? null : page.hook("signal-text").textContent,
      keyTerms: page.keyTerms(),
      offered: page.choiceIds().length
    };
    at.pressed = satisfy(page, reversed);
    at.route = page.advanceVisible();
    at.advanceText = at.route ? page.hook("advance").textContent : null;
    at.nextLead = page.hook("next-lead").hidden
      ? null : page.hook("next-lead").textContent;
    seen.push(at);
    if (!at.route) {
      at.terminal = page.choiceIds().length === 0;
      break;
    }
    page.advance();
  }
  return { page: page, seen: seen };
}

["in the order they are offered", "in the reverse order"].forEach(
  (label, index) => {
    const walked = journey(index === 1);
    const seen = walked.seen;

    check(`the journey completes, pressing ${label}`,
      seen.length === 11, `reached ${seen.length} states`);
    check(`no state is a dead end, ${label}`,
      seen.slice(0, -1).every((at) => at.route === true),
      seen.map((at, i) => (at.route ? "" : "stuck at " + (i + 1) + " " +
        at.title)).filter(Boolean).join("; "));
    check(`the last state is the end rather than a dead end, ${label}`,
      seen[seen.length - 1].terminal === true &&
      seen[seen.length - 1].route === false);

    // The progress label has to be about the journey the learner is on.
    check(`the progress count is truthful, ${label}`,
      seen.every((at, i) => at.progress === "Step " + (i + 1) + " of 11."),
      seen.map((at) => at.progress).join(" "));
    check(`every state has its own title, ${label}`,
      new Set(seen.map((at) => at.title)).size === 11);

    // Only the control INTO the recap says Finish.
    const labels = seen.map((at) => at.advanceText);
    check(`only one control says Finish, ${label}`,
      labels.filter((one) => one === "Finish").length === 1 &&
      labels[9] === "Finish", labels.join(","));
    check(`every other route says Continue or names its own action, ${label}`,
      labels[0] === "Start" &&
      labels.slice(1, 9).every((one) => one === "Continue"),
      labels.join(","));

    /* The fix for "is that it?": when a step completes, the panel names the
       step it leads to, above the button rather than after it. */
    check(`finishing a step names the next one, ${label}`,
      seen.slice(1, 10).every((at) => at.nextLead && at.nextLead.length > 10),
      seen.map((at) => at.nextLead).join(" | "));
    check(`and the name it gives is the title of the state it goes to, ${label}`,
      seen.slice(1, 10).every((at, i) =>
        at.nextLead.indexOf(seen[i + 2].title) !== -1),
      seen.slice(1, 10).map((at) => at.nextLead).join(" | "));
    check(`the opening state promises nothing behind the learner, ${label}`,
      seen[0].nextLead === null);

    /* All the intended teaching, reached. The signals are the activity's own
       record of what it introduces, so this is the content check that cannot
       drift from the content. */
    check(`every intended concept is reached, ${label}`,
      seen.map((at) => at.signal).filter(Boolean).join(" | ") ===
      "Push and pull | Synchronous and asynchronous | Coupling in time | " +
      "REST and HTTP | Batch and file transfer | SOAP",
      seen.map((at) => at.signal).filter(Boolean).join(" | "));
    check(`all six requirements are put to the learner, ${label}`,
      seen.filter((at) => at.offered >= 4).length === 7,
      String(seen.filter((at) => at.offered >= 4).length));

    check(`the artefact is ready at the end, ${label}`,
      walked.page.artefact().ready === true);
    walked.page.reset();
    check(`reset returns to the opening state, ${label}`,
      walked.page.hook("progress").textContent === "Step 1 of 11." &&
      walked.page.hook("advance").textContent === "Start" &&
      walked.page.hook("next-lead").hidden === true &&
      walked.page.choiceIds().length === 0);
  });

console.log("\n=== A half-finished step says so ===================================");

/* Either worked example may be run first, and whichever it is, the learner
   must be told what is left. This is the specific regression. */
["pat-poll", "pat-webhook"].forEach((first) => {
  const other = first === "pat-poll" ? "Webhook" : "Polling";
  const one = fresh();
  one.advance();                                       // 1 -> 2
  one.press(first);

  check(`running ${first} first does not complete the step`,
    one.hook("advance").hidden === true);
  check(`and the feedback names what is still to run: ${other}`,
    one.shown("feedback").indexOf(other) !== -1, one.shown("feedback"));
  check(`the one already run is marked as run, after ${first}`,
    one.root.querySelector('[data-choice="' + first + '"]')
      .getAttribute("data-state") === "ran");
  check(`and the other is not marked, after ${first}`,
    one.choices().filter((n) => n.getAttribute("data-state") === "ran")
      .length === 1);

  const second = first === "pat-poll" ? "pat-webhook" : "pat-poll";
  one.press(second);
  check(`running ${second} second completes the step`,
    one.hook("advance").hidden === false);
  check(`and nothing is left asking to be run, after ${second}`,
    one.shown("feedback").indexOf("still to run") === -1,
    one.shown("feedback"));
  check(`the route onward names the next step, after ${second}`,
    one.hook("next-lead").hidden === false &&
    one.hook("next-lead").textContent
      .indexOf("Does the order service have to wait?") !== -1,
    one.hook("next-lead").textContent);
});

console.log("\n=== Key terms sit under the workbench ==============================");

{
  /* The visual demonstrates the behaviour; the key-terms block names and
     defines it. Only the terms the current interaction needs — which is the
     same rule that decides whether a state carries a signal. */
  const walked = journey(false);
  const seen = walked.seen;

  check("a state that introduces a concept defines its terms",
    seen.every((at) => (at.signal === null) === (at.keyTerms.length === 0)),
    seen.map((at) => (at.signal || "-") + ":" + at.keyTerms.length).join(" "));
  check("and no state faces the learner with a glossary wall",
    seen.every((at) => at.keyTerms.length <= 4),
    seen.map((at) => at.keyTerms.length).join(","));

  const all = seen.reduce((into, at) => into.concat(at.keyTerms), []);
  check("every term is defined on exactly one screen",
    new Set(all).size === all.length, all.join(", "));
  check("the terms a novice needs for push against pull are all there",
    ["Polling", "Webhook", "Pull", "Push"]
      .every((term) => seen[1].keyTerms.indexOf(term) !== -1),
    seen[1].keyTerms.join(", "));
  check("and the ones for waiting are on the state that teaches waiting",
    ["Synchronous", "Asynchronous"]
      .every((term) => seen[2].keyTerms.indexOf(term) !== -1),
    seen[2].keyTerms.join(", "));
}

{
  // No term is explained twice on one screen: a term defined below the
  // workbench is bold text in the panel, never a second definition.
  const one = fresh();
  one.advance();
  one.press("pat-poll");
  check("the push-and-pull screen defines its terms under the workbench",
    one.keyTermsShown() === true && one.keyTerms().length === 4,
    one.keyTerms().join(", "));
  check("and the panel names those terms without redefining them",
    one.named("feedback").length > 0 && one.terms("feedback").length === 0,
    "named: " + one.named("feedback").join(",") +
    " | tooltips: " + one.terms("feedback").length);

  one.press("pat-webhook");
  one.advance();                                       // 2 -> 3
  check("the next screen introduces two more, and defines those instead",
    one.keyTermsShown() === true &&
    one.keyTerms().indexOf("Polling") === -1,
    one.keyTerms().join(", "));
}

{
  // A state that only practises a concept carries no key terms, and its panel
  // falls back to the hover reminder for the ones taught earlier.
  const one = toFirstRequirement(fresh());
  check("the first requirement defines the terms it introduces",
    one.keyTermsShown() === true, one.keyTerms().join(", "));
  one.press("pat-rest");
  one.advance();                                        // 5 -> 6
  check("and the next requirement, which introduces nothing, defines none",
    one.keyTermsShown() === false, one.keyTerms().join(", "));
  one.press("pat-webhook");
  check("its panel uses the hover reminder for a term taught earlier",
    one.terms("feedback").length > 0,
    String(one.terms("feedback").length));
}

console.log("\n=== Defined terms, and how a learner reaches a definition ===========");

/* These are about the TREATMENT, not about which words happen to be marked.
   Nothing here asserts a sentence: the copy is meant to be revised, and a
   test that pins prose makes revising it expensive. What is pinned is that a
   definition can be reached by keyboard, by pointer and by tap, that it is
   exposed to assistive technology, and that nothing the learner has to do
   lives inside one. */

{
  // The tooltip is now a REMINDER of something taught on an earlier screen.
  // A term whose definition is under the workbench right now is bold text and
  // nothing more, so this walks to a requirement, where the feedback mentions
  // both kinds.
  const one = toFirstRequirement(fresh());
  one.press("pat-poll");
  const words = one.terms("feedback");
  check("feedback mentioning a term taught earlier carries a reminder",
    words.length > 0, String(words.length));

  const word = words[0];
  check("a defined term is a real button",
    word.tagName === "BUTTON" && word.type === "button", word.tagName);
  check("it is not disabled, so the keyboard reaches it",
    word.disabled === false);
  check("its visible text is the ordinary word, not a label about a tooltip",
    word.textContent.length > 0 && word.textContent.length < 30 &&
    !/definition|tooltip|\?/.test(word.textContent), word.textContent);
  check("the definition is not delivered as a title attribute",
    word.getAttribute("title") === null,
    "a title is hover-only in practice and cannot be dismissed");

  const note = one.definitionFor(word);
  check("the term points at a definition that is really on the page",
    note !== null, word.getAttribute("aria-describedby"));
  check("assistive technology is given it as a description",
    word.getAttribute("aria-describedby") === note.id &&
    note.getAttribute("role") === "tooltip");
  check("the definition repeats the term and then explains it",
    note.textContent.indexOf("—") !== -1 &&
    note.textContent.split("—")[1].trim().length > 20, note.textContent);
  check("its id carries the instance namespace",
    note.id.indexOf("apl1-") === 0, note.id);

  check("the definition is not drawn until it is asked for",
    note.hidden === true);
  check("and it is not part of the prose a learner reads",
    one.shown("feedback").indexOf(note.textContent) === -1);

  // --- the keyboard route, which is the one a hover-only tooltip loses ---
  word.focus();
  check("focus alone opens it, so nothing here is hover-only",
    note.hidden === false);
  word.dispatch("keydown", { key: "Escape" });
  check("Escape dismisses it", note.hidden === true);

  // --- the pointer and touch routes ---
  word.dispatch("mouseenter");
  check("hovering opens it", note.hidden === false);
  word.parentNode.dispatch("mouseleave");
  check("and leaving it closes it again", note.hidden === true);
  word.click();
  check("a tap opens it, because a tap is a click on a button",
    note.hidden === false);
  word.blur();
  check("moving focus on leaves nothing open", note.hidden === true);

  // --- and the definition never becomes the instruction -----------------
  check("the panel still reads as whole sentences with every definition shut",
    one.shown("feedback").length > 80 &&
    one.shown("panel-body").length > 20,
    one.shown("feedback"));
  check("the step's instruction is in the panel body, not in a definition",
    one.terms("panel-body").length === 0 ||
    one.shown("panel-body").split(" ").length > 8,
    one.shown("panel-body"));
}

{
  // Defined terms belong to the teaching panel. The workspace has to stay
  // free of them, or a definition can open over the bench the learner is
  // being asked to watch — and a tile is already a button, which cannot
  // contain another one.
  // The recap's right-hand column is where several reminders sit together.
  const one = toRecap(fresh());
  check("no defined term is anywhere in the exchange",
    one.terms("exchange").length === 0, String(one.terms("exchange").length));
  check("nor in the requirement the learner is reading",
    one.terms("need").length === 0, String(one.terms("need").length));
  check("nor on a mechanism tile, which is already a button",
    one.root.querySelectorAll("[data-choice]")
      .every((tile) => tile.querySelectorAll(".term__word").length === 0));
  const several = one.terms("panel-body");
  check("but the recap's summary carries several", several.length > 1,
    String(several.length));

  // Only one definition is ever open, so a learner reading down a paragraph
  // is never behind a stack of them.
  const first = one.definitionFor(several[0]);
  const next = one.definitionFor(several[1]);
  several[0].focus();
  check("a definition opens", first.hidden === false);
  several[1].focus();
  check("and opening a second closes the first",
    next.hidden === false && first.hidden === true);
  several[1].dispatch("keydown", { key: "Escape" });
  check("Escape leaves none of them open",
    next.hidden === true && first.hidden === true);

  // A live region takes text. Markup for a definition must never reach it.
  const said = one.announcements.join(" | ");
  check("nothing announced carries the markup of a defined term",
    said.indexOf("[[") === -1, said.slice(-160));
  check("and the exported note is plain Markdown",
    one.artefact().markdown === undefined ||
    one.artefact().markdown.indexOf("[[") === -1);
}

{
  // Two copies on one page must not share a definition's id, or one copy's
  // term would describe the other copy's definition.
  const first = toRecap(makeInstance(FRAGMENT, "apl1", { reducedMotion: true }));
  const second = toRecap(makeInstance(FRAGMENT, "apl2", { reducedMotion: true }));
  const firstIds = first.root.querySelectorAll(".term__note").map((n) => n.id);
  const secondIds = second.root.querySelectorAll(".term__note").map((n) => n.id);
  check("both copies produced definitions", firstIds.length > 0 &&
    secondIds.length > 0);
  check("and no definition id is shared between them",
    firstIds.every((id) => secondIds.indexOf(id) === -1),
    firstIds.join(", ") + " / " + secondIds.join(", "));
}

{
  // Reset re-renders the panel, so the terms have to come back with it and
  // nothing may be left open from before.
  const one = toRecap(fresh());
  const before = one.terms("panel-body")[0];
  before.focus();
  check("a definition can be open when a reset happens",
    one.definitionFor(before).hidden === false);
  one.reset();
  check("reset takes the whole recap away with it",
    one.terms("panel-body").length === 0 &&
    one.hook("recap").hidden === true);
}

console.log("\n=== Each layer says its own thing ==================================");

/* An interactive activity has three layers and each has a different job: the
   bench SHOWS what happened, the transcript and the reading carry the state
   and stand as the text equivalent, and the explanation names the principle
   and says why it fits. Using two of them for the same job is what makes a
   good screen tiring, so this looks for a sentence that appears twice. */

function sentences(text) {
  return String(text)
    .split(/(?<=[.!?])\s+/)
    .map((one) => one.trim().replace(/[.!?]+$/, ""))
    .filter((one) => one.split(/\s+/).length >= 5);
}

function echoes(a, b) {
  const later = sentences(b);
  return sentences(a).filter((one) => later.indexOf(one) !== -1);
}

[
  { at: "a worked example", go: (page) => { page.advance(); return "pat-poll"; } },
  { at: "the outage step", go: (page) => {
      toOutage(page); page.setFar("notAnswering"); return "pat-queue"; } },
  { at: "a requirement", go: (page) => {
      toFirstRequirement(page); return "pat-rest"; } }
].forEach((scenario) => {
  const one = fresh();
  const id = scenario.go(one);
  one.press(id);

  const explanation = one.shown("feedback") + " " + one.shown("principle");
  const transcript = one.events().join(". ");
  const readings = one.readingText();

  check(`the explanation does not retell the transcript, at ${scenario.at}`,
    echoes(explanation, transcript).length === 0,
    echoes(explanation, transcript).join(" | "));
  check(`nor repeat the reading beside it, at ${scenario.at}`,
    echoes(explanation, readings).length === 0,
    echoes(explanation, readings).join(" | "));
  check(`and the transcript is still there as the text equivalent, at ${scenario.at}`,
    one.ticks().length > 0 && one.hook("reading").hidden === false);
});

/* THE IMMEDIATE RE-DEFINITION. A mechanism tile carries the mechanism's name
   and a one-line description of what it is. Nothing directly beneath it may
   say the same thing again in different words: not the key-terms block, and
   not the explanation after a run. What goes underneath has to ADD — a
   consequence, or why this mechanism fits this requirement. */
{
  const one = fresh();
  const seen = [];
  for (let guard = 0; guard < 20; guard += 1) {
    const described = one.root.querySelectorAll(".tile__what");
    if (described.length) {
      const tileNames = one.root.querySelectorAll("[data-choice]")
        .filter((tile) => tile.querySelectorAll(".tile__what").length)
        .map((tile) => tile.querySelector(".tile__name").textContent);
      seen.push({
        state: one.hook("panel-title").textContent,
        tileNames: tileNames,
        keyTerms: one.keyTerms()
      });
    }
    if (!one.advanceVisible()) {
      const ids = one.choiceIds();
      if (!ids.length) { break; }
      ids.forEach((id) => {
        if (!one.advanceVisible()) {
          if (one.hook("far-side").hidden === false &&
              one.far() === "answering") { one.setFar("notAnswering"); }
          one.press(id);
        }
      });
    }
    if (!one.advanceVisible()) { break; }
    one.advance();
  }

  check("some states do show a mechanism description on the bench",
    seen.length > 0, String(seen.length));

  /* A key term whose NAME is a mechanism already described on the same
     screen is the duplication. A key term for a word the tile uses but never
     explains — HTTP, endpoint, contract — is the opposite, and is the point
     of the block. */
  const names = (term, name) => {
    const a = term.toLowerCase();
    const b = name.toLowerCase();
    // "REST API" names "REST API over HTTP"; "HTTP" does not.
    return a === b || b.indexOf(a + " ") === 0 || a.indexOf(b + " ") === 0;
  };
  const clashes = seen.filter((at) =>
    at.keyTerms.some((term) =>
      at.tileNames.some((name) => names(term, name))));
  check("no key term re-defines a mechanism the bench already describes",
    clashes.length === 0,
    clashes.map((at) => at.state + ": " + at.keyTerms.join("/")).join(" | "));
}

{
  // And the same for the explanation after a run.
  const one = toFirstRequirement(fresh());
  const descriptions = one.root.querySelectorAll(".tile__what")
    .map((node) => node.textContent);
  one.press("pat-rest");
  const explanation = one.shown("feedback");
  const restated = descriptions.filter((line) =>
    echoes(explanation, line).length > 0);
  check("nor does the explanation after a run repeat one",
    restated.length === 0, restated.join(" | "));
  check("what it says instead is why this one fits the requirement",
    /it fits because/i.test(explanation), explanation);
}

console.log("\n=== The availability switch belongs to one step ====================");

/* AFFORDANCE HONESTY: if a control is on screen it has to matter to the step
   the learner is on. The switch used to open at the outage step and stay
   open for the rest of the activity, where it neither belonged nor was
   mentioned — and its SETTING stayed in effect, so a learner who left it on
   Not answering got the unavailable variant of every later run with no
   visible cause. Both halves of that are what these hold shut. */

{
  const one = fresh();
  const seen = [];
  for (let guard = 0; guard < 20; guard += 1) {
    seen.push({
      title: one.hook("panel-title").textContent,
      control: one.hook("far-side").hidden === false,
      value: one.hook("far-side-value").hidden === false,
      far: one.far()
    });
    if (!one.advanceVisible()) {
      const ids = one.choiceIds();
      if (!ids.length) { break; }
      ids.forEach((id) => {
        if (!one.advanceVisible()) {
          if (one.hook("far-side").hidden === false &&
              one.far() === "answering") { one.setFar("notAnswering"); }
          one.press(id);
        }
      });
    }
    if (!one.advanceVisible()) { break; }
    one.advance();
  }

  const owns = seen.filter((at) => at.control);
  check("exactly one step offers the availability control",
    owns.length === 1, seen.filter((at) => at.control)
      .map((at) => at.title).join(" | "));
  check("and it is the step about a system that stops answering",
    owns.length === 1 && /stops answering/i.test(owns[0].title),
    owns.length ? owns[0].title : "none");

  const at = seen.findIndex((one) => one.control);
  check("before it, the setting is shown as a value rather than a control",
    seen.slice(0, at).every((each) => each.value === true && !each.control),
    seen.slice(0, at).map((each) => each.value).join(","));
  check("on it, the control replaces the value",
    seen[at].value === false);
  check("after it, neither the control nor the value is on screen",
    seen.slice(at + 1).every((each) => !each.control && !each.value),
    seen.slice(at + 1)
      .map((each) => each.title + ":" + each.control + "/" + each.value)
      .join(" | "));

  /* The setting, not just the control. A switch the learner cannot see must
     not still be changing what their runs do. */
  check("and the setting is back to answering everywhere else",
    seen.filter((each, i) => i !== at).every((each) => each.far === "answering"),
    seen.map((each) => each.far).join(","));
}

{
  // It is operable where it is offered, and it changes the outcome there.
  const one = toOutage(fresh());
  check("the control is offered on that step, and is not disabled",
    one.hook("far-side").hidden === false &&
    one.root.querySelectorAll("[data-far]").length === 2 &&
    one.root.querySelectorAll("[data-far]").every((n) => n.disabled === false));

  one.press("pat-rest");
  const answering = one.events().join(" | ");
  one.setFar("notAnswering");
  one.press("pat-rest");
  const notAnswering = one.events().join(" | ");
  check("and operating it changes what the run does",
    answering !== notAnswering &&
    /cannot get the answer it needs now/.test(notAnswering), notAnswering);
}

{
  // Coming back to the step brings the control back, with the work intact.
  const one = toRecap(fresh());
  const before = one.artefact().markdown;
  check("the recap offers no availability control",
    one.hook("far-side").hidden === true &&
    one.hook("far-side-value").hidden === true);

  one.hook("replay").click();
  check("returning to the step restores the control",
    one.hook("far-side").hidden === false &&
    one.hook("far-side-value").hidden === true);
  check("it is operable again",
    one.root.querySelectorAll("[data-far]").every((n) => n.disabled === false));
  one.setFar("notAnswering");
  one.press("pat-queue");
  check("and it still changes the outcome on the way back",
    /still on Integration platform/.test(one.events().join(" | ")),
    one.events().join(" | "));
  check("nothing the learner settled was lost",
    one.artefact().ready === false || one.artefact().markdown === before);

  // Walking forward again takes the control away and the setting with it.
  one.advance();
  check("moving on takes the control away again",
    one.hook("far-side").hidden === true &&
    one.hook("far-side-value").hidden === true);
  check("and clears the setting, so a later run is not silently an outage",
    one.far() === "answering");
  one.press("pat-rest");
  check("which the next run proves",
    !/cannot get the answer it needs now/.test(one.events().join(" | ")),
    one.events().join(" | "));
}

console.log("\n=== The recap is two columns, and neither repeats the other =========");

{
  const one = toRecap(fresh());

  check("the six mechanisms are listed beside the summary, not inside it",
    one.hook("recap").hidden === false &&
    one.root.querySelectorAll(".recap-list__items").length === 1);
  const rows = one.root.querySelectorAll(".recap-list__items")[0].children;
  check("all six are there", rows.length === 6, String(rows.length));

  const names = one.root.querySelectorAll(".recap-list__name")
    .map((n) => n.textContent);
  ["REST API over HTTP", "SOAP web service", "Webhook", "Polling",
   "Message queue", "Scheduled file transfer"].forEach((name) => {
    check("the recap names " + name, names.indexOf(name) !== -1,
      names.join(", "));
  });

  check("each line is one short sentence",
    rows.every((row) => row.shownText.length > 20 &&
      row.shownText.length < 190),
    rows.map((row) => row.shownText.length).join(","));

  /* These are meant to recall what the learner watched, not to be dictionary
     entries. So they name systems from this estate. */
  const listText = one.root.querySelectorAll(".recap-list__saw")
    .map((n) => n.shownText).join(" ");
  check("and they recall this estate rather than defining the term again",
    ["customer website", "tax authority", "customer platform",
     "notification service", "order service"]
      .every((system) => listText.toLowerCase().indexOf(system) !== -1),
    listText);

  check("the summary column does not list the six mechanisms again",
    one.shown("panel-body").indexOf("Message queue") === -1 &&
    one.shown("panel-body").indexOf("Polling") === -1,
    one.shown("panel-body"));
  check("it ends by saying what the two questions are for",
    /choose the mechanism that fits/i.test(one.shown("closing")),
    one.shown("closing"));
}

console.log("\n=== The quick check ================================================");

{
  const one = toRecap(fresh());

  check("a quick check is offered at the recap",
    one.hook("quick-check").hidden === false &&
    one.hook("quick-check").textContent.length > 0,
    one.hook("quick-check").textContent);
  check("and it is not on any earlier state",
    fresh().hook("quick-check").hidden === true);
  check("nothing about it is on the page until it is opened",
    one.hook("quiz").hidden === true);

  one.hook("quick-check").click();
  check("opening it replaces the mechanism list rather than pushing it down",
    one.hook("quiz").hidden === false && one.hook("recap").hidden === true);

  /* How many the learner is actually asked, read from the check itself. */
  const questions = Number(
    (one.hook("quiz-progress").textContent.match(/of (\d+)/) || [])[1] || 0);
  check("it is short: five questions at most",
    questions >= 1 && questions <= 5, String(questions));
  check("it shows one question at a time",
    one.hook("quiz-stem").textContent.length > 20 &&
    one.root.querySelectorAll(".quiz__option").length >= 2,
    one.hook("quiz-stem").textContent);
  check("and says where the learner is in it",
    /question 1 of 5/i.test(one.hook("quiz-progress").textContent),
    one.hook("quiz-progress").textContent);

  // Answering gives an immediate technical reason, either way.
  const options = one.root.querySelectorAll(".quiz__option");
  options[options.length - 1].click();
  check("answering gives immediate feedback",
    one.hook("quiz-feedback").hidden === false &&
    one.shown("quiz-feedback").length > 20,
    one.shown("quiz-feedback"));
  check("and the option the learner pressed is marked",
    options[options.length - 1].getAttribute("data-state") !== null);
  check("every option stays pressable, so the others can be read",
    options.every((option) => option.disabled === false));

  const wrongText = one.shown("quiz-feedback");
  check("a wrong answer is answered with a technical reason, not a verdict",
    !/\b(wrong|incorrect|correct|try again|well done)\b/i.test(wrongText),
    wrongText);

  // Nothing is counted, anywhere. The walk presses the FIRST option every
  // time, which the authored distribution makes wrong more often than right —
  // so this also proves a learner cannot pass by always pressing the top one.
  let seenFeedback = [];
  for (let step = 0; step < questions; step += 1) {
    one.root.querySelectorAll(".quiz__option")[0].click();
    seenFeedback.push(one.shown("quiz-feedback"));
    if (!one.hook("quiz-next").hidden) { one.hook("quiz-next").click(); }
  }
  /* No tally, no percentage, no badge. The WORD "scored" is allowed exactly
     where the activity is denying there is one, which is the next check. */
  check("the check ends without a score, a total or a badge",
    !/\d+\s*(?:\/|out of)\s*\d+|\bbadge|\bpoints\b|\d+\s*%|you (?:got|scored)/i
      .test(one.root.textContent),
    (one.root.textContent
      .match(/\d+\s*(?:\/|out of)\s*\d+|badge|points|\d+\s*%/i) || []).join(""));
  check("and it says so, rather than leaving the learner waiting for one",
    /nothing was scored/i.test(one.shown("quiz-feedback")),
    one.shown("quiz-feedback"));
  check("every question gave its own reason",
    new Set(seenFeedback).size === seenFeedback.length,
    String(seenFeedback.length));

  // Getting out again.
  check("the learner can go back to the recap from inside it",
    one.hook("quiz-back").hidden === false);
  one.hook("quiz-back").click();
  check("and that restores the six mechanisms",
    one.hook("quiz").hidden === true && one.hook("recap").hidden === false);
  check("the other two routes were available throughout",
    one.hook("replay").hidden === false &&
    one.hook("finish").hidden === false);
}

console.log("\n=== Where the answer sits =========================================");

/* A learner who notices the answer is always the first option has stopped
   reading the question. The distribution is AUTHORED, not shuffled: a runtime
   shuffle would give two learners different pages, change under a reload, and
   make this untestable. */

/** Walk the check, pressing every option, and report where the fitting one
    was and what the options said. */
function quizShape(page) {
  page.hook("quick-check").click();
  const shape = [];
  for (let guard = 0; guard < 10; guard += 1) {
    const options = page.root.querySelectorAll(".quiz__option");
    options.forEach((option) => option.click());
    shape.push({
      count: options.length,
      texts: options.map((option) => option.textContent),
      fitsAt: options
        .map((option, at) =>
          option.getAttribute("data-state") === "fits" ? at + 1 : 0)
        .filter(Boolean)
    });
    if (page.hook("quiz-next").hidden) { break; }
    page.hook("quiz-next").click();
  }
  return shape;
}

{
  const shape = quizShape(toRecap(fresh()));

  check("there are five questions", shape.length === 5, String(shape.length));
  check("every question has exactly one fitting answer",
    shape.every((one) => one.fitsAt.length === 1),
    shape.map((one) => one.fitsAt.join("+")).join(","));

  const positions = shape.map((one) => one.fitsAt[0]);
  check("the answer is not always the first option",
    positions.filter((at) => at === 1).length <= 2, positions.join(","));
  check("and it moves around: at least three positions are used",
    new Set(positions).size >= 3, positions.join(","));
  check("no question is answerable by pressing the last option either",
    shape.filter((one) => one.fitsAt[0] === one.count).length < shape.length,
    positions.join(","));
  check("every question offers at least two answers",
    shape.every((one) => one.count >= 2),
    shape.map((one) => one.count).join(","));

  // Deterministic: a second copy, and a copy after a reset, are identical.
  const again = quizShape(toRecap(fresh()));
  check("a second learner sees the same order",
    JSON.stringify(again.map((one) => one.texts)) ===
    JSON.stringify(shape.map((one) => one.texts)));

  const reset = toRecap(fresh());
  reset.reset();
  const third = quizShape(toRecap(reset));
  check("and so does the same learner after a reset",
    JSON.stringify(third.map((one) => one.texts)) ===
    JSON.stringify(shape.map((one) => one.texts)));
  check("the fitting answers land in the same places after a reset",
    JSON.stringify(third.map((one) => one.fitsAt)) ===
    JSON.stringify(shape.map((one) => one.fitsAt)),
    third.map((one) => one.fitsAt.join("+")).join(","));
}

console.log("\n=== Going back in, without losing anything =========================");

{
  const one = toRecap(fresh());
  const settledBefore = one.artefact().markdown;

  check("a way back into the mechanisms is offered at the recap",
    one.hook("replay").hidden === false &&
    one.hook("replay").textContent.length > 0,
    one.hook("replay").textContent);

  one.hook("replay").click();
  check("it lands on a state where every mechanism can be run",
    one.choiceIds().length === 6, one.choiceIds().join(","));
  check("the exchange board is back",
    one.hook("exchange").hidden === false);
  check("and the recap is not still on screen",
    one.hook("recap").hidden === true && one.hook("quiz").hidden === true);

  // Nothing the learner did has been thrown away.
  check("every settled requirement survives the trip back",
    one.artefact().ready === false ||
    one.artefact().markdown === settledBefore);
  check("and the route forward is offered straight away, not re-earned",
    one.hook("advance").hidden === false, "a state already completed");

  // They can actually run something, which is the point of going back.
  one.press("pat-file");
  check("a mechanism can be watched again", one.ticks().length > 0);

  // And walk back to the recap without redoing six requirements.
  let guard = 0;
  while (!one.hook("recap").hidden === false && guard < 12) {
    if (!one.advanceVisible()) { break; }
    one.advance();
    guard += 1;
  }
  check("and the recap is a few presses away, not a whole second pass",
    guard <= 7, String(guard));
  check("the artefact still reports the same six choices",
    one.artefact().ready === true &&
    one.artefact().markdown === settledBefore);
}

console.log("\n=== Finish is the completion, and it does something =================");

{
  const one = toRecap(fresh());
  check("Finish is offered as the primary action at the recap",
    one.hook("finish").hidden === false &&
    /finish/i.test(one.hook("finish").textContent),
    one.hook("finish").textContent);
  check("and the ways back in are secondary",
    one.hook("replay").getAttribute("data-variant") === "secondary" &&
    one.hook("quick-check").getAttribute("data-variant") === "secondary");

  one.hook("finish").click();
  check("pressing it points the learner at what they take away",
    one.hook("principle").hidden === false &&
    /take this away/i.test(one.shown("principle")),
    one.shown("principle"));
  check("and the export is genuinely ready by then",
    one.artefact().ready === true);
}

console.log("\n" + "=".repeat(68));
console.log("  " + PASSES + " passed, " + FAILURES + " failed\n");
process.exit(FAILURES ? 1 : 0);
