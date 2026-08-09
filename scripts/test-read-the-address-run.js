/* =========================================================================
   Read the address — a headless run of the activity

       node scripts/test-read-the-address-run.js

   Run from scripts/test-read-the-address.py, which skips it when node is
   absent so the Python checks never gain a dependency they cannot satisfy.

   WHY THIS EXISTS
     The Python tests read the source. They can prove that a sentence is in
     the copy and that a hint was withdrawn; they cannot prove that sending a
     request with the port changed leaves TLS reading "Not reached", that
     reset twice returns the same page both times, or that no status code is
     anywhere in the document before the learner presses Send. Those are
     properties of the running activity, and this file runs it.

     It builds a very small DOM — enough to parse the committed
     activity.html, create elements, set text and dispatch clicks — and then
     concatenates copy.js and activity.js into one function body, which is
     what the standalone build does to the same two files. ActivityShell and
     ArtefactExport are stubbed: they are shared components with their own
     tests, and what is under test here is this activity's own behaviour.

     Timers are made immediate, so the staggered path runs to completion
     without the suite waiting nearly two seconds for it.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "runtime", "activities",
  "read-the-address");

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
    .querySelector('[data-activity="read-the-address"]');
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
    stages: () => root.querySelectorAll(".trace__stage"),
    states: () => root.querySelectorAll(".trace__stage")
      .map((row) => row.getAttribute("data-state")),
    words: () => root.querySelectorAll(".trace__state")
      .map((node) => node.textContent),
    evidence: () => root.querySelectorAll(".trace__evidence")
      .map((node) => node.textContent),
    /* A disabled fieldset takes its controls with it, so a settings change
       the learner could not have made is an error here rather than a quietly
       optimistic test. */
    set: function (control, value) {
      if (root.querySelector('[data-hook="controls"]').disabled) {
        throw new Error("the settings are disabled: cannot set " + control);
      }
      const select = root.querySelectorAll('[data-control="' + control + '"]')[0];
      select.value = value;
      select.dispatch("change");
    },
    send: function () { root.querySelector('[data-hook="send"]').click(); },
    advance: function () { root.querySelector('[data-hook="advance"]').click(); },
    reset: function () { shell.reset(); }
  };
}

const FRAGMENT = fs.readFileSync(path.join(DIR, "activity.html"), "utf8");

function fresh(options) {
  return makeInstance(FRAGMENT, "apl1", options || { reducedMotion: true });
}

/* Through state one, state two and the worked example, to the first state
   where the learner may change anything. */
function toSettings(instance) {
  instance.advance();
  instance.advance();
  instance.advance();
  instance.send();
  instance.advance();
  return instance;
}

function snapshot(instance) {
  return JSON.stringify({
    states: instance.states(),
    words: instance.words(),
    evidence: instance.evidence(),
    title: instance.hook("panel-title").textContent,
    advance: instance.hook("advance").textContent,
    advanceHidden: instance.hook("advance").hidden,
    progress: instance.hook("progress").textContent,
    partsHidden: instance.hook("url-parts").hidden,
    controlsOff: instance.hook("controls").disabled,
    feedbackHidden: instance.hook("feedback").hidden,
    principleHidden: instance.hook("principle").hidden,
    url: instance.hook("url").textContent,
    settings: instance.root.querySelectorAll("[data-control]")
      .map((select) => select.getAttribute("data-control") + "=" + select.value),
    artefact: instance.hook("artefact-lead").textContent
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The page before anything is sent ================================");

let page = fresh();

check("five stages are on the page", page.stages().length === 5,
  "found " + page.stages().length);
check("every stage starts unsent",
  page.states().every((state) => state === "notSent"), page.states().join(", "));
check("no stage claims a result yet",
  page.words().every((word) => word === "Not sent yet"), page.words().join(", "));

// APL-INT-04. The outcome of a request must not be discoverable before it is
// sent — including in the markup, which a curious learner can read.
const beforeText = page.root.textContent;
check("no status code is anywhere in the document before a request is sent",
  !/\b(200|401|404|500)\b/.test(beforeText),
  (beforeText.match(/\b(200|401|404|500)\b/) || []).join(""));
check("no stage evidence is on the page before a request is sent",
  !/resolved to|Connected to|certificate names/.test(beforeText));
/* These four used to assert that the settings fieldset was DISABLED here, and
   that a note explained when it would open. The activity was built that way,
   these tests agreed with it, the reviewer had no criterion against it, and
   the first human to open the page thought it was broken: a row of dropdowns
   that will not move reads as a fault, not as a stage of a lesson. What is
   under test now is the property that was actually wanted — the learner is
   never shown a control they cannot use. */
check("no configuration control is offered before the worked example",
  page.hook("controls").hidden === true);
check("nothing on the page is a disabled form control",
  page.root.querySelectorAll("select, fieldset")
    .every((node) => node.disabled !== true));
check("the scenario is shown as read-only values instead",
  page.hook("scenario").hidden === false &&
  page.hook("scenario-list").children.length > 0);
check("and it says the values are fixed for now",
  /fixed for the worked example/i.test(page.hook("scenario-note").textContent));
check("the send control is not offered yet either",
  page.root.querySelector('[data-hook="send"]').hidden === true);
check("the parts of the URL are not labelled yet",
  page.hook("url-parts").hidden === true);
check("the working address is on the page",
  page.hook("url").textContent === "https://orders.shop.example/api/orders/4471",
  page.hook("url").textContent);

console.log("\n=== The worked example comes first ==================================");

page.advance();                                   // state 1 -> 2
check("state two reads the address",
  page.hook("panel-title").textContent === "Read the address");
page.advance();                                   // label the parts
check("the parts are labelled on request",
  page.hook("url-parts").hidden === false);
check("labelling them explains what they decide",
  /scheme decides how the connection is protected/
    .test(page.hook("feedback").textContent));
page.advance();                                   // state 2 -> 3
check("the send control appears at the worked example",
  page.root.querySelector('[data-hook="send"]').hidden === false);
check("and says it is a demonstration, not an experiment",
  /worked example/i
    .test(page.root.querySelector('[data-hook="send"]').textContent),
  page.root.querySelector('[data-hook="send"]').textContent);
check("the settings are still not offered as controls",
  page.hook("controls").hidden === true &&
  page.hook("scenario").hidden === false);
check("the first request the learner sends is the one that works",
  /watch a request that works/i.test(page.hook("panel-body").textContent));
check("there is no continue control until the request has been sent",
  page.hook("advance").hidden === true);

page.send();
check("all five stages succeed",
  page.states().join(",") ===
  "succeeded,succeeded,succeeded,succeeded,succeeded", page.states().join(","));
check("each stage reports what it produced",
  page.evidence().every((line) => line.length > 0), page.evidence().join(" | "));
check("the worked example explains what each stage did",
  /DNS found an address.*connection reached it on port 443.*TLS protected/
    .test(page.hook("feedback").textContent));
check("only then does a continue control appear",
  page.hook("advance").hidden === false);

console.log("\n=== Then the learner gets the controls ==============================");

/* The handover. This is the moment the activity got wrong: the demonstration
   ends and the learner has to be given something they can actually operate,
   with the page saying so. */

page.advance();                                   // state 3 -> 4, the lab
check("the settings become real controls",
  page.hook("controls").hidden === false &&
  page.hook("scenario").hidden === true);
check("and they are operable, not merely visible",
  page.hook("controls").disabled !== true &&
  page.root.querySelectorAll("[data-control]").length > 0 &&
  page.root.querySelectorAll("[data-control]")
    .every((node) => node.disabled !== true));
check("the send control now describes an experiment, not a demonstration",
  !/worked example/i
    .test(page.root.querySelector('[data-hook="send"]').textContent),
  page.root.querySelector('[data-hook="send"]').textContent);
check("the handover is stated in words",
  /your turn/i.test(page.root.textContent));

/* One condition changed, by the learner, must change where the trace stops.
   Without this the controls could be live and inert at the same time. */
const beforeChange = page.states().join(",");
page.set("hostname", "unknown");
page.send();
const afterChange = page.states().join(",");
check("changing one condition changes the trace", beforeChange !== afterChange,
  beforeChange + "  ->  " + afterChange);
check("and it changes it at the stage that condition decides",
  afterChange.startsWith("failed"), afterChange);

page.set("hostname", "known");
page.send();
check("changing it back restores the working trace",
  page.states().join(",") === beforeChange, page.states().join(","));

console.log("\n=== One failure per stage ===========================================");

const RUNS = [
  {
    step: "DNS", control: "hostname", value: "unknown",
    states: "failed,notReached,notReached,notReached,notReached",
    evidence: /No address is published for orderz.shop.example/
  },
  {
    step: "the connection", control: "port", value: "8443",
    states: "succeeded,failed,notReached,notReached,notReached",
    evidence: /Nothing accepted a connection to 203.0.113.24 on port 8443/
  },
  {
    step: "TLS", control: "record", value: "staging",
    states: "succeeded,succeeded,failed,notReached,notReached",
    evidence: /certificate names shop-staging.example/
  },
  {
    step: "HTTP with a 404", control: "path", value: "missing",
    states: "succeeded,succeeded,succeeded,failed,notReached",
    evidence: /404 Not Found/
  },
  {
    step: "HTTP with a 401", control: "key", value: "absent",
    states: "succeeded,succeeded,succeeded,failed,notReached",
    evidence: /401 Unauthorized/
  },
  {
    step: "the application", control: "pricing", value: "down",
    states: "succeeded,succeeded,succeeded,succeeded,failed",
    evidence: /carries no price for order 4471/
  }
];

RUNS.forEach((run) => {
  const one = toSettings(fresh());
  one.set(run.control, run.value);
  one.send();

  check("a request that stops at " + run.step + " leaves the right stage states",
    one.states().join(",") === run.states, one.states().join(","));
  check("and says what happened there",
    run.evidence.test(one.evidence().join(" | ")), one.evidence().join(" | "));

  // APL-TEC-04, mechanically: a status code cannot appear in a trace that
  // never reached HTTP.
  const reachedHttp = run.states.split(",")[3] !== "notReached";
  const shown = one.evidence().join(" ") + " " +
    one.root.querySelectorAll(".trace__detail").map((n) => n.textContent).join(" ");
  check("a status code appears only where HTTP was reached: " + run.step,
    /\b(200|401|404|500)\b/.test(shown) === reachedHttp,
    shown);

  // APL-INT-03, mechanically: three distinct words, and not-reached is one.
  const words = one.words();
  const distinct = words.filter((word, at) => words.indexOf(word) === at);
  check("the states are told apart by their words: " + run.step,
    distinct.length === new Set(run.states.split(",")).size, words.join(","));
  check("stages after the failure read Not reached: " + run.step,
    words.filter((word) => word === "Not reached").length ===
    run.states.split(",").filter((state) => state === "notReached").length);
});

console.log("\n=== Two faults at once ==============================================");

{
  const one = toSettings(fresh());
  one.set("hostname", "unknown");
  one.set("pricing", "down");
  one.send();
  check("the earliest fault wins and the later one is never reached",
    one.states().join(",") ===
    "failed,notReached,notReached,notReached,notReached",
    one.states().join(","));
}

console.log("\n=== Sending something else is answered, not blocked =================");

{
  const one = toSettings(fresh());                // state 4: change the hostname
  one.send();                                     // the working request again
  check("an off-target request is still traced",
    one.states().join(",") ===
    "succeeded,succeeded,succeeded,succeeded,succeeded");
  check("it is answered by saying what it did",
    /completed all five stages/.test(one.hook("feedback").textContent),
    one.hook("feedback").textContent);
  check("and the step does not advance",
    one.hook("advance").hidden === true);
  // "Step 4 of 10" is a position, not a score. What must never appear is a
  // tally or a verdict on the learner.
  check("nothing is scored",
    !/\bscore[ds]?\b|\bwell done\b|\bcorrect\b|\bwrong\b|\d+\s*out of\s*\d+/i
      .test(one.root.textContent));

  one.set("hostname", "unknown");
  one.send();
  check("the request the step is about advances it",
    one.hook("advance").hidden === false);
  check("the feedback names DNS from the symptom",
    /DNS resolves a hostname to address information/
      .test(one.hook("feedback").textContent));
}

console.log("\n=== Inspecting a stage ==============================================");

{
  const one = fresh();
  const inspects = one.root.querySelectorAll(".trace__inspect");
  const details = one.root.querySelectorAll(".trace__detail");
  check("every stage can be inspected", inspects.length === 5);
  check("the detail starts closed",
    details.every((node) => node.hidden === true));
  check("each inspect control says what it controls",
    inspects.every((node) => node.getAttribute("aria-controls")));
  check("each control carries the instance namespace, so two copies differ",
    details.every((node) => node.id.indexOf("apl1-") === 0),
    details.map((node) => node.id).join(", "));
  check("a stage explains what it is for before anything is sent",
    /DNS resolves a hostname to address information/.test(details[0].textContent));

  inspects[0].click();
  check("opening a stage shows it", details[0].hidden === false);
  check("and says so", inspects[0].getAttribute("aria-expanded") === "true");
  inspects[0].click();
  check("closing it hides it again", details[0].hidden === true);

  toSettings(one);
  one.set("port", "8443");
  one.send();
  check("a stage that never ran says so rather than reporting a failure",
    /did not succeed, so this stage never ran/.test(details[2].textContent),
    details[2].textContent);
}

console.log("\n=== The independent challenge =======================================");

{
  const one = toSettings(fresh());
  one.set("hostname", "unknown"); one.send(); one.advance();          // 4
  one.set("hostname", "known"); one.set("port", "8443");
  one.send(); one.advance();                                          // 5
  one.set("port", "443"); one.set("record", "staging");
  one.send(); one.advance();                                          // 6
  one.set("record", "production"); one.set("path", "missing");
  one.send();
  check("the principle appears once a status code has come back",
    one.hook("principle").hidden === false);
  check("the principle is that a status code is evidence",
    /hostname resolved, a connection was made, TLS completed/
      .test(one.hook("principle").textContent));
  check("and that a 404 is not a network problem",
    /404 is not a network problem, and neither is a 500/
      .test(one.hook("principle").textContent));
  one.advance();
  one.set("path", "order"); one.set("pricing", "down");
  one.send();                                                         // 8
  check("an application failure arrives under a 200",
    /200 OK/.test(one.evidence()[3]) &&
    one.states().join(",") === "succeeded,succeeded,succeeded,succeeded,failed",
    one.evidence()[3] + " / " + one.states().join(","));
  check("and the copy says a 200 does not mean the work happened",
    /does not say the work happened/.test(one.hook("feedback").textContent));
  one.advance();                                                      // 9

  check("the challenge offers one stage per layer",
    one.hook("choices").children.length === 5);
  check("the challenge carries no hint",
    one.hook("hint").hidden === true);
  const buttons = one.hook("choices").children;
  buttons[0].click();                             // DNS
  check("a choice the evidence rules out is explained by the evidence",
    /A status code came back, so the hostname had already been resolved/
      .test(one.hook("feedback").textContent));
  check("and the question stays open",
    one.hook("advance").hidden === true);
  check("the rejected choice is marked without losing focus",
    buttons[0].getAttribute("aria-disabled") === "true" &&
    buttons[0].disabled === false);
  buttons[3].click();                             // HTTP
  check("the answer the evidence supports is confirmed",
    /401 is the server refusing the request it received/
      .test(one.hook("feedback").textContent));
  check("answering is not enough: the learner has to produce it",
    one.hook("advance").hidden === true);

  one.set("key", "absent");
  one.send();
  check("producing it completes the step",
    one.hook("advance").hidden === false);
  check("the control into the recap says the sequence is over",
    one.hook("advance").textContent === "Finish",
    one.hook("advance").textContent);

  const pending = one.artefact();
  check("the artefact refuses before the recap", pending.ready === false);
  check("and says what is missing", /Work through the five stages first/
    .test(pending.reason));

  one.advance();                                                      // 10
  check("the recap restates all five stages",
    one.hook("terms").children.length === 10,
    String(one.hook("terms").children.length));
  const recap = one.hook("terms").textContent;
  check("each stage is named in the recap",
    ["DNS", "Connection", "TLS", "HTTP", "Application"]
      .every((name) => recap.indexOf(name) !== -1));
  check("the recap gives the rule",
    /Start at the first stage that did not succeed/
      .test(one.hook("closing").textContent));
  check("the recap says the model is not how every network behaves",
    /not a\s+description of how every network behaves/
      .test(one.hook("closing").textContent.replace(/\s+/g, " ")));
  check("the recap offers no further teaching control",
    one.hook("advance").hidden === true);

  const ready = one.artefact();
  check("the artefact is ready at the recap", ready.ready === true);
  check("it records the five stages",
    ["DNS", "Connection", "TLS", "HTTP", "Application"]
      .every((name) => ready.markdown.indexOf("**" + name + "**") !== -1));
  check("it records the rule",
    /A status code is evidence/.test(ready.markdown));
  check("it says it is a simplified model taken from a simulation",
    /simplified diagnostic model/.test(ready.markdown) &&
    /is a simulation/.test(ready.markdown));
  check("it reports no value the learner never saw",
    !/undefined|null|NaN/.test(ready.markdown));
}

console.log("\n=== Reset, twice ====================================================");

{
  const one = fresh();
  const start = snapshot(one);

  toSettings(one);
  one.set("record", "staging");
  one.set("path", "missing");
  one.send();
  one.root.querySelectorAll(".trace__inspect")[1].click();
  check("the page has genuinely moved on", snapshot(one) !== start);

  one.reset();
  const first = snapshot(one);
  check("reset returns the whole page to the start", first === start,
    "differences remain");

  toSettings(one);
  one.set("hostname", "unknown");
  one.send();
  one.reset();
  check("a second reset is identical to the first", snapshot(one) === first);

  /* A whole-page snapshot would pass even if reset left the learner holding
     live controls on the opening state, because the affordance is an
     attribute and the snapshot is text. Assert it directly. */
  check("reset restores the demonstration, not the lab",
    one.hook("controls").hidden === true &&
    one.hook("scenario").hidden === false &&
    one.root.querySelector('[data-hook="send"]').hidden === true);
}

console.log("\n=== The staggered path ==============================================");

{
  const moving = makeInstance(FRAGMENT, "apl2", { reducedMotion: false });
  toSettings(moving);
  check("a staggered request reaches the same result",
    moving.states().join(",") ===
    "succeeded,succeeded,succeeded,succeeded,succeeded",
    moving.states().join(","));
  check("and leaves the send control usable",
    moving.root.querySelector('[data-hook="send"]')
      .getAttribute("aria-disabled") === null);

  moving.set("port", "8443");
  moving.send();
  check("a staggered failure still marks the later stages not reached",
    moving.states().join(",") ===
    "succeeded,failed,notReached,notReached,notReached",
    moving.states().join(","));
}

console.log("\n=== Two copies on one page ==========================================");

{
  const first = makeInstance(FRAGMENT, "apl1", { reducedMotion: true });
  const second = makeInstance(FRAGMENT, "apl2", { reducedMotion: true });
  const firstIds = first.root.querySelectorAll("[data-control]")
    .map((node) => node.id);
  const secondIds = second.root.querySelectorAll("[data-control]")
    .map((node) => node.id);
  check("the generated control ids differ between copies",
    firstIds.every((id) => secondIds.indexOf(id) === -1),
    firstIds.join(", ") + " / " + secondIds.join(", "));
  check("every generated label points at its own control",
    first.root.querySelectorAll("label")
      .every((label) => firstIds.indexOf(label.getAttribute("for")) !== -1));

  toSettings(first);
  check("running one copy leaves the other untouched",
    second.states().every((state) => state === "notSent"));
}

console.log("\n=== What the live region says =======================================");

{
  const one = toSettings(fresh());
  check("a completed request is announced",
    /All five stages succeeded/.test(one.announcements.join(" | ")));
  one.set("hostname", "unknown");
  const before = one.announcements.length;
  one.send();
  const said = one.announcements.slice(before).join(" | ");
  check("a stopped request announces where it stopped",
    /Stopped at DNS/.test(said), said);
  check("and which stages were not reached",
    /Connection, TLS, HTTP, Application not reached/.test(said), said);
  check("one action produces one message",
    one.announcements.slice(before).length === 1,
    one.announcements.slice(before).join(" | "));
}

console.log("\n" + "=".repeat(68));
console.log("  " + PASSES + " passed, " + FAILURES + " failed\n");
process.exit(FAILURES ? 1 : 0);
