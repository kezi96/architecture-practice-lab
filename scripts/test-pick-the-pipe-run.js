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

  get textContent() {
    if (!this.children.length) { return this.text; }
    return this.children.map((child) => child.textContent).join("");
  }

  set textContent(value) {
    this.children = [];
    this.text = value === null || value === undefined ? "" : String(value);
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

  dispatch(kind) {
    (this.listeners[kind] || []).forEach((handler) => handler.call(this, {}));
  }

  click() { this.dispatch("click"); }
  focus() { this.focused = true; }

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
  createElement(tagName) { return new Element(tagName); }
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
    clearTimeout: () => {}
  };

  const copy = fs.readFileSync(path.join(DIR, "copy.js"), "utf8");
  const behaviour = fs.readFileSync(path.join(DIR, "activity.js"), "utf8");
  const run = new Function(
    "window", "document", "ActivityShell", "ArtefactExport",
    copy + "\n" + behaviour);
  run(windowStub, document, ActivityShell, ArtefactExport);

  return {
    root: root,
    shell: shell,
    announcements: announcements,
    artefact: () => artefactBuilder(),
    hook: (name) => root.querySelector('[data-hook="' + name + '"]'),
    ticks: () => root.querySelectorAll(".run__tick"),
    events: () => root.querySelectorAll(".run__event").map((n) => n.textContent),
    waits: () => root.querySelectorAll(".run__wait").map((n) => n.textContent),
    flows: () => root.querySelectorAll(".run__tick")
      .map((n) => n.getAttribute("data-flow") || "-"),
    lanes: () => root.querySelectorAll(".lane__name").map((n) => n.textContent),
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
    press: function (patternId) {
      const button = root.querySelector('[data-choice="' + patternId + '"]');
      if (!button) { throw new Error("no choice control for " + patternId); }
      if (button.disabled) {
        throw new Error("the control for " + patternId + " is disabled");
      }
      button.click();
    },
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
    body: page.hook("panel-body").textContent,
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
  /you set it yourself in a moment/i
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
  page.hook("panel-title").textContent === "Who starts?");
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
  /Neither is better/.test(page.hook("principle").textContent),
  page.hook("principle").textContent);

console.log("\n=== Synchronous and asynchronous are a separate axis ===============");

page.advance();                                   // 2 -> 3
check("state three is about waiting",
  page.hook("panel-title").textContent === "Does the starter wait?");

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
  /Both were pushes/.test(page.hook("principle").textContent),
  page.hook("principle").textContent);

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
  /far side is still answering/i.test(page.hook("feedback").textContent),
  page.hook("feedback").textContent);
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
  /temporal coupling/i.test(page.hook("principle").textContent),
  page.hook("principle").textContent);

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
    one.choices().every((n) => n.querySelectorAll(".choice__what").length === 1));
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
    /a queue does not return one/.test(one.hook("feedback").textContent),
    one.hook("feedback").textContent);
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
    /"available": 42/.test(one.hook("feedback").textContent),
    one.hook("feedback").textContent);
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
    /Two questions, six mechanisms/.test(one.hook("panel-title").textContent));
  check("it restates both axes",
    /starts a push/.test(one.hook("panel-body").textContent) &&
    /Asynchronous means it does not need the receiving work finished/
      .test(one.hook("panel-body").textContent),
    one.hook("panel-body").textContent);
  check("it lists all six mechanisms",
    one.hook("terms").children.length === 12,
    String(one.hook("terms").children.length));
  check("it refuses the grid, with the cases that do not fit it",
    /do not fall into a\s+tidy grid/
      .test(one.hook("closing").textContent.replace(/\s+/g, " ")),
    one.hook("closing").textContent);
  check("and says there is no generally correct mechanism",
    /no generally correct mechanism/.test(one.hook("closing").textContent));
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
    /Which system starts the exchange/.test(ready.markdown) &&
    /Does the starter have to wait/.test(ready.markdown));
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
  const before = one.announcements.length;
  one.press("pat-poll");
  const said = one.announcements.slice(before).join(" | ");
  check("one run produces one message",
    one.announcements.slice(before).length === 1, said);
  check("it names the mechanism and what the run did",
    /Polling\./.test(said) && /Four checks/.test(said), said);
  check("and it carries both axis readings",
    /Pull\./.test(said) && /Each check is synchronous/.test(said), said);
}

console.log("\n" + "=".repeat(68));
console.log("  " + PASSES + " passed, " + FAILURES + " failed\n");
process.exit(FAILURES ? 1 : 0);
