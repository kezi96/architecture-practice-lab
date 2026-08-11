/* =========================================================================
   When it breaks at 2am — a headless run of the activity

       node scripts/test-when-it-breaks-at-2am-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that the three
     evidence panes are computed from one declared fault rather than
     authored, that they agree with each other for every request in every
     incident, that the panes open only as the investigation narrows, that a
     hop nobody called has no log lines at all, or that reset twice returns
     the same page.

     THE THREE PANES ARE DERIVED TWICE. The activity derives them to draw
     the console; this file derives them again from the declaration, for
     every metric and every request of every incident, and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "reliability", "activities",
  "when-it-breaks-at-2am");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: INCIDENT_RULES };")();

const CONSOLE = DATA.COPY.console;
const BUCKETS = CONSOLE.buckets;
const SERVICE = {};
CONSOLE.services.forEach((s) => { SERVICE[s.id] = s; });
const INCIDENTS = CONSOLE.incidents;
const INCIDENT = {};
INCIDENTS.forEach((i) => { INCIDENT[i.id] = i; });

/* --- the three panes, derived independently of the activity --------------
   Written from the declaration in copy.js and from nothing in activity.js,
   so that agreeing with the page is evidence rather than a tautology. */

function series(inc, metric) {
  const out = [];
  for (let at = 0; at < BUCKETS.length; at += 1) {
    out.push(metric.moves && at >= inc.fault.from ? metric.faulted
      : metric.base);
  }
  return out;
}

function spans(inc, trace) {
  const broken = inc.chain.indexOf(inc.fault.service);
  const live = trace.bucket >= inc.fault.from;
  return inc.chain.map((id, at) => {
    if (at < broken || !live) {
      return { service: id, ms: SERVICE[id].ms, outcome: "ok" };
    }
    if (at === broken) {
      return { service: id, ms: inc.fault.ms, outcome: inc.fault.kind };
    }
    if (inc.fault.kind === "error") {
      return { service: id, ms: null, outcome: "unreached" };
    }
    return { service: id, ms: SERVICE[id].ms, outcome: "ok" };
  });
}

function totalMs(inc, trace) {
  return spans(inc, trace).reduce((sum, hop) => sum + (hop.ms || 0), 0);
}

function filtered(inc, trace, serviceId) {
  const hop = spans(inc, trace).filter((h) => h.service === serviceId)[0];
  if (!hop || hop.outcome === "unreached") { return []; }
  const faulty = serviceId === inc.fault.service &&
    trace.bucket >= inc.fault.from;
  const out = [SERVICE[serviceId].lines[0]];
  if (faulty) { out.push(inc.fault.event); }
  if (!faulty || inc.fault.kind === "slow") {
    out.push(SERVICE[serviceId].lines[1]);
  }
  return out;
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="when-it-breaks-at-2am"]');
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
    paneShown: (name) =>
      root.querySelector('[data-hook="pane-' + name + '"]').hidden === false,

    sources: () => root.querySelectorAll("[data-source]")
      .map((n) => n.getAttribute("data-source")),
    readSource: function (name) {
      root.querySelector('[data-source="' + name + '"]')
        .querySelector(".source__self").click();
    },

    metrics: () => root.querySelectorAll("[data-metric]")
      .map((n) => n.getAttribute("data-metric")),
    pickMetric: function (id) {
      root.querySelector('[data-metric="' + id + '"]').click();
    },
    drawnMetric: () => root.querySelectorAll("[data-metric]")
      .filter((n) => n.getAttribute("aria-pressed") === "true")
      .map((n) => n.getAttribute("data-metric"))[0] || null,
    bars: () => root.querySelectorAll("[data-bucket]").map((n) => ({
      at: Number(n.getAttribute("data-bucket")),
      value: n.querySelector(".bucket__value").textContent,
      bar: n.querySelector(".bucket__bar").getAttribute("style")
    })),
    pickBucket: function (at) {
      root.querySelector('[data-bucket="' + at + '"]')
        .querySelector(".bucket__self").click();
    },
    windowAt: () => {
      const marked = root.querySelectorAll("[data-bucket]")
        .filter((n) => n.getAttribute("data-window") === "yes");
      return marked.length ? Number(marked[0].getAttribute("data-bucket"))
        : null;
    },

    traces: () => root.querySelectorAll("[data-trace]")
      .map((n) => n.getAttribute("data-trace")),
    openTrace: function (id) {
      root.querySelector('[data-trace="' + id + '"]')
        .querySelector(".trace__self").click();
    },
    traceResult: (id) => root.querySelector('[data-trace="' + id + '"]')
      .querySelector(".trace__result").textContent,
    hops: () => root.querySelectorAll("[data-hop]").map((n) => ({
      service: n.getAttribute("data-hop"),
      outcome: n.getAttribute("data-outcome"),
      ms: n.querySelector(".hop__ms").textContent,
      word: n.querySelector(".hop__outcome").textContent
    })),
    pickHop: function (serviceId) {
      root.querySelector('[data-hop="' + serviceId + '"]')
        .querySelector(".hop__self").click();
    },

    logViews: () => root.querySelectorAll("[data-log-view]")
      .map((n) => n.getAttribute("data-log-view")),
    logView: function (mode) {
      root.querySelector('[data-log-view="' + mode + '"]').click();
    },
    logLines: () => root.querySelectorAll(".log__line")
      .map((n) => n.querySelector(".log__text").textContent),
    logKeyLines: () => root.querySelectorAll(".log__line")
      .filter((n) => n.getAttribute("data-key") === "yes")
      .map((n) => n.querySelector(".log__text").textContent),
    logCount: () => page.shown("log-count"),

    asks: () => root.querySelectorAll("[data-ask]")
      .map((n) => n.getAttribute("data-ask")),
    choose: function (questionId, source) {
      const control = root.querySelector(
        '[data-choose="' + questionId + ">" + source + '"]');
      if (!control) {
        throw new Error("no choice " + questionId + ">" + source);
      }
      control.click();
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
  if (at === 0) {
    ["metrics", "traces", "logs"].forEach((n) => page.readSource(n));
    page.advance();
    return;
  }
  if (at === 1) {
    page.advance(); page.advance(); page.advance();
    page.advance();
    return;
  }
  if (at === 2) {
    page.pickBucket(4);
    page.pickMetric("met-cases-errors");
    page.advance();
    return;
  }
  if (at === 3) {
    page.openTrace("tr-cases-3");
    page.pickHop("svc-rules");
    page.advance();
    return;
  }
  if (at === 4) {
    page.logView("all");
    page.logView("filtered");
    page.advance();
    return;
  }
  if (at === 5) {
    page.choose("q-when", "metrics");
    page.pickBucket(3);
    page.choose("q-hop", "traces");
    page.openTrace("tr-search-3");
    page.pickHop("svc-indexer");
    page.choose("q-why", "logs");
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
    alert: page.shown("alert-title"),
    sources: page.sources(),
    panes: ["metrics", "traces", "logs"].filter((n) => page.paneShown(n)),
    metrics: page.metrics(),
    drawn: page.drawnMetric(),
    bars: page.bars(),
    windowAt: page.windowAt(),
    traces: page.traces(),
    hops: page.hops(),
    logViews: page.logViews(),
    logLines: page.logLines(),
    logCount: page.logCount(),
    asks: page.asks(),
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
    own: ["broken", "since", "next"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The three sources, before any of them holds anything ========");

{
  const page = fresh();
  check("the three sources are on the console",
    page.sources().join(",") === "metrics,traces,logs", page.sources().join(","));
  check("the alert is stated before any evidence is opened",
    page.shown("alert-title").length > 0);
  check("no evidence pane is open yet",
    ["metrics", "traces", "logs"].every((n) => !page.paneShown(n)));
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("one task block asks, and it is the task list",
    page.asking().join(",") === "tasks", page.asking().join(","));
  page.readSource("logs");
  check("a source says what it answers and what it cannot",
    page.readout().indexOf("What it cannot say") !== -1, page.readout());
  check("reading one source does not finish the step",
    page.tasks()[0].done === "no");
  page.readSource("metrics");
  page.readSource("traces");
  check("reading all three does",
    page.tasks()[0].done === "yes" && page.hook("feedback").hidden === false);
}

console.log("\n=== The panes open only as the investigation narrows ============");

{
  const page = walkTo(fresh(), 2);
  check("the metric pane is open on the first step the learner works",
    page.paneShown("metrics"));
  check("and the trace pane is not, because no minute has been chosen",
    !page.paneShown("traces"));
  check("and the log pane is not either", !page.paneShown("logs"));
  page.pickBucket(6);
  check("choosing a minute opens the trace pane", page.paneShown("traces"));
  check("and still not the log pane, because no hop has been chosen",
    !page.paneShown("logs"));
  page.openTrace("tr-cases-3");
  check("opening a request draws its hops", page.hops().length === 4);
  check("and the log pane is still shut", !page.paneShown("logs"));
  page.pickHop("svc-rules");
  check("choosing a hop opens the log pane", page.paneShown("logs"));
  check("and the log is not showing anything until a view is chosen",
    page.logLines().length === 0 && page.logCount().length > 0);
  page.openTrace("tr-cases-1");
  check("opening a different request shuts the log again",
    !page.paneShown("logs"));
}

console.log("\n=== The three panes, derived twice ==============================");

/* THE CENTRAL PROPERTY: for every incident, every metric series, every
   request's hops and every filtered log the page draws must equal what this
   file derives from the declaration alone. */

{
  let seriesChecked = 0;
  let hopsChecked = 0;
  let logsChecked = 0;
  let seriesWrong = [];
  let hopsWrong = [];
  let logsWrong = [];

  INCIDENTS.forEach((inc) => {
    const page = fresh();
    const drawnBy = page.root.aplSeries;
    const spansBy = page.root.aplSpans;
    const linesBy = page.root.aplFilteredLines;

    inc.metrics.forEach((metric) => {
      const mine = series(inc, metric).join(",");
      const theirs = drawnBy(inc, metric).join(",");
      seriesChecked += 1;
      if (mine !== theirs) {
        seriesWrong.push(metric.id + ": " + theirs + " != " + mine);
      }
    });

    inc.traces.forEach((trace) => {
      const mine = spans(inc, trace)
        .map((h) => h.service + "/" + h.outcome + "/" + h.ms).join(",");
      const theirs = spansBy(inc, trace)
        .map((h) => h.service + "/" + h.outcome + "/" + h.ms).join(",");
      hopsChecked += 1;
      if (mine !== theirs) {
        hopsWrong.push(trace.id + ": " + theirs + " != " + mine);
      }
      inc.chain.forEach((serviceId) => {
        const wanted = filtered(inc, trace, serviceId).join(" | ");
        const got = linesBy(inc, trace, serviceId)
          .map((l) => l.text).join(" | ");
        logsChecked += 1;
        if (wanted !== got) {
          logsWrong.push(trace.id + "/" + serviceId + ": " + got);
        }
      });
    });
  });

  check("every metric series the page draws is the one the fault implies",
    seriesWrong.length === 0 && seriesChecked >= 9,
    seriesWrong.join(" ; ") + " (" + seriesChecked + " checked)");
  check("every request's hops are the ones the fault implies",
    hopsWrong.length === 0 && hopsChecked >= 12,
    hopsWrong.join(" ; ") + " (" + hopsChecked + " checked)");
  check("every filtered log is the one the fault implies",
    logsWrong.length === 0 && logsChecked >= 40,
    logsWrong.join(" ; ") + " (" + logsChecked + " checked)");
}

console.log("\n=== A metric says when, not which request =======================");

{
  const page = walkTo(fresh(), 2);
  const inc = INCIDENT["inc-cases"];
  const moving = inc.metrics.filter((m) => m.moves)[0];
  const quiet = inc.metrics.filter((m) => !m.moves)[0];

  page.pickMetric(moving.id);
  const drawn = page.bars();
  check("the chart has one bar for every minute",
    drawn.length === BUCKETS.length, String(drawn.length));
  check("every bar carries its own figure in words",
    drawn.every((b) => b.value.length > 0));
  check("the bars step once, at the fault minute",
    drawn.filter((b, at) => at > 0 && b.value !== drawn[at - 1].value)
      .length === 1 &&
    drawn[inc.fault.from].value !== drawn[inc.fault.from - 1].value);

  page.pickMetric(quiet.id);
  const flat = page.bars();
  check("a metric that does not move is flat across all ten minutes",
    flat.every((b) => b.value === flat[0].value), JSON.stringify(flat[0]));
  check("and the readout says so rather than leaving it to the eye",
    page.readout().indexOf("does not change") !== -1, page.readout());

  page.pickMetric(moving.id);
  page.pickBucket(inc.fault.from);
  check("selecting a minute names it under the chart",
    page.shown("chart-window").indexOf(BUCKETS[inc.fault.from]) !== -1);
  check("the readout says how many requests that minute holds",
    page.readout().indexOf("Requests sampled") !== -1, page.readout());
}

console.log("\n=== A trace says which hop, including the one never reached =====");

{
  const page = walkTo(fresh(), 3);
  const inc = INCIDENT["inc-cases"];

  page.openTrace("tr-cases-1");
  const clean = page.hops();
  check("a request from before the fault has four hops, all answered",
    clean.length === 4 && clean.every((h) => h.outcome === "ok"));
  check("and its total is the sum of the four",
    page.traceResult("tr-cases-1")
      .indexOf(String(totalMs(inc, INCIDENT["inc-cases"].traces[0]))) !== -1,
    page.traceResult("tr-cases-1"));

  page.openTrace("tr-cases-3");
  const late = page.hops();
  check("a request from after it still has four hops, all answered",
    late.length === 4 && late.every((h) => h.outcome !== "error"),
    JSON.stringify(late));
  check("one of them is the fault, and it says Answered, late in words",
    late.filter((h) => h.outcome === "slow").length === 1 &&
    late.filter((h) => h.service === inc.fault.service)[0].word ===
      DATA.COPY.outcomes.slow);
  check("every hop carries its own duration in words",
    late.every((h) => h.ms.length > 0));

  page.pickHop(inc.fault.service);
  check("selecting a hop gives the service, the outcome and what it means",
    page.readout().indexOf("What that means") !== -1);
  check("and the correlation id the request carried",
    page.readout().indexOf("c-a3d219") !== -1, page.readout());
}

console.log("\n=== A hop nobody called wrote nothing ===========================");

{
  const page = walkTo(fresh(), 5);
  page.choose("q-when", "metrics");
  page.choose("q-hop", "traces");
  page.pickBucket(5);
  page.openTrace("tr-search-3");
  const hops = page.hops();
  check("the hop after a failed one says Not reached in words",
    hops[2].outcome === "unreached" &&
    hops[2].word === DATA.COPY.outcomes.unreached, JSON.stringify(hops));
  page.choose("q-why", "logs");
  page.pickHop("svc-search");
  page.logView("filtered");
  check("and its filtered log has no lines at all",
    page.logLines().length === 0);
  check("with a sentence saying its silence means nothing",
    page.logCount().indexOf("never called") !== -1, page.logCount());
}

console.log("\n=== A log says what happened, once it has been narrowed =========");

{
  const page = walkTo(fresh(), 4);
  const inc = INCIDENT["inc-cases"];
  page.logView("all");
  const noisy = page.logLines();
  check("the unfiltered view shows a sample, not the minute",
    noisy.length === 3, String(noisy.length));
  check("and states how many lines that minute actually holds",
    page.logCount().indexOf("41,312") !== -1, page.logCount());
  check("none of the sampled lines is the one that answers it",
    page.logKeyLines().length === 0);

  page.logView("filtered");
  const few = page.logLines();
  check("filtering by the correlation id leaves three lines",
    few.length === 3, String(few.length));
  check("and the middle one is the fault event, marked in words",
    few[1] === inc.fault.event && page.logKeyLines().length === 1,
    JSON.stringify(few));
  check("the readout says how few lines are on screen, out of how many",
    page.readout().indexOf("41,312") !== -1, page.readout());
}

console.log("\n=== Slow is not broken =========================================");

{
  const inc = INCIDENT["inc-cases"];
  check("the case incident faults nothing at all — it is only slow",
    inc.fault.kind === "slow");
  check("and no hop of any of its requests ever failed",
    inc.traces.every((t) =>
      spans(inc, t).every((h) => h.outcome !== "error")));
  check("its errors metric is zero before and after",
    inc.metrics.filter((m) => m.id === "met-cases-errors")
      .every((m) => m.base === 0 && m.faulted === 0));
  check("no filtered log for it contains the word error",
    inc.traces.every((t) => inc.chain.every((s) =>
      filtered(inc, t, s).every((l) => l.toLowerCase().indexOf("error") ===
        -1))));
}

console.log("\n=== The worked example is shown, not asked ======================");

{
  const page = walkTo(fresh(), 1);
  check("the worked step asks for nothing",
    page.hook("tasks").hidden === true && page.asking().length === 0);
  check("its control says what pressing it will do",
    page.advanceLabel().indexOf("metric") !== -1, page.advanceLabel());
  page.advance();
  check("the first move selects a minute and marks it as shown for you",
    page.windowAt() === 5 && page.readout().indexOf("Shown for you") !== -1);
  check("and the control now names the next move",
    page.advanceLabel().indexOf("request") !== -1, page.advanceLabel());
  page.advance();
  check("the second move opens a request and selects the failing hop",
    page.hops().length === 4 &&
    page.hops().filter((h) => h.outcome === "error").length === 1);
  check("the hop after the failure was never reached",
    page.hops()[3].outcome === "unreached");
  page.advance();
  check("the third move filters the log to two lines",
    page.logLines().length === 2, JSON.stringify(page.logLines()));
  check("the principle is named only after all three moves",
    page.hook("principle").hidden === false);
  check("and nothing on the worked step went into the learner's note",
    page.hook("found").hidden === true);
}

console.log("\n=== The challenge opens nothing until a question is answered ====");

{
  const page = walkTo(fresh(), 5);
  check("no pane is open at all",
    ["metrics", "traces", "logs"].every((n) => !page.paneShown(n)));
  check("one question is asked, not three",
    page.asks().length === 1 && page.asks()[0] === "q-when");
  page.choose("q-when", "logs");
  check("a source that does not answer it explains itself",
    page.feedback().indexOf("12,900") !== -1, page.feedback());
  check("and does not open a pane",
    ["metrics", "traces", "logs"].every((n) => !page.paneShown(n)));
  check("the question is still open", page.tasks()[0].done === "no");
  page.choose("q-when", "metrics");
  check("the source that answers it opens its pane",
    page.paneShown("metrics") && !page.paneShown("traces"));
  check("and the next question is now the one on screen",
    page.asks().length === 2 && page.asks()[1] === "q-hop");
  page.choose("q-hop", "traces");
  page.pickBucket(3);
  page.openTrace("tr-search-3");
  page.pickHop("svc-indexer");
  page.choose("q-why", "logs");
  check("all four tasks are complete once the service and minute are named",
    page.tasks().every((t) => t.done === "yes"), JSON.stringify(page.tasks()));
  check("and the principle is named", page.hook("principle").hidden === false);
  check("the incident is now in the learner's note",
    page.foundLines().length >= 1 &&
    page.foundLines()[0].indexOf("Search indexer") !== -1,
    JSON.stringify(page.foundLines()));
}

console.log("\n=== Nothing the learner did not do is recorded ==================");

{
  const page = walkTo(fresh(), 5);
  page.choose("q-when", "metrics");
  page.choose("q-hop", "traces");
  page.pickBucket(1);
  page.openTrace("tr-search-3");
  page.pickHop("svc-indexer");
  check("naming the hop without the minute records nothing",
    page.hook("found").hidden === true, JSON.stringify(page.foundLines()));
  page.pickBucket(3);
  check("naming both records one line",
    page.foundLines().length === 1, JSON.stringify(page.foundLines()));
}

console.log("\n=== The recap, the checks and the note ==========================");

{
  const page = walkTo(fresh(), 6);
  check("the console is gone and the recap is on screen",
    page.hook("board").hidden === true && page.hook("recap").hidden === false);
  check("four retrieval items, in the authored order",
    page.checkIds().join(",") ===
      DATA.COPY.retrieval.items.map((i) => i.id).join(","));
  check("the note is ready only now",
    page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "ready");
  check("the handoff asks for exactly three lines",
    DATA.COPY.ownWork.fields.length === 3);

  const before = page.artefact();
  check("the note carries the incidents the learner narrowed",
    before.ready === true &&
    before.markdown.indexOf("Search indexer") !== -1);
  check("and does not carry the incident that was worked for them",
    before.markdown.indexOf("Checkout failures") === -1);

  page.type("broken", "Case updates are slow, not failing.");
  page.type("next", "Rules service connection pool, from 01:56.");
  const after = page.artefact();
  check("a written line reaches the note",
    after.markdown.indexOf("not failing") !== -1);
  check("and a blank one is dropped",
    after.markdown.indexOf("Since when") === -1, after.markdown);
  check("the note says what it is a simplification of",
    after.markdown.indexOf("invented") !== -1);
}

console.log("\n=== Progressive focus, terms and support ========================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 7; at += 1) {
    seen.push({
      terms: page.keyTerms().slice(),
      asking: page.asking().slice(),
      hint: page.shown("hint")
    });
    if (at < 6) { step(page, at); }
  }
  const allTerms = seen.reduce((all, s) => all.concat(s.terms), []);
  check("every term is introduced on exactly one step",
    allTerms.length === new Set(allTerms).size, allTerms.join(","));
  check("and all six are introduced somewhere",
    allTerms.length === Object.keys(DATA.COPY.glossary).length,
    allTerms.join(","));
  check("the hint is on the first step the learner works and nowhere else",
    seen.filter((s) => s.hint.length > 0).length === 1 &&
    seen[2].hint.length > 0);
  check("the challenge has no hint at all", seen[5].hint === "");
  check("every step that asks marks the block that asks",
    seen.every((s, at) => at === 1 || s.asking.length > 0),
    JSON.stringify(seen.map((s) => s.asking)));
}

console.log("\n=== Reset ======================================================");

{
  const page = fresh();
  const first = snapshot(page);
  walkTo(page, 6);
  page.type("broken", "something");
  page.answer("ret-when", "ret-when-b");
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
  check("the note is not ready again",
    page.artefact().ready === false);
}

console.log("\n=== Two copies, and reduced motion ==============================");

{
  const one = makeInstance("apl1", { reducedMotion: false });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 3);
  check("one copy moving does not move the other",
    two.hook("panel-title").textContent === DATA.COPY.states[0].title &&
    one.hook("panel-title").textContent === DATA.COPY.states[3].title);
  const ids = one.root.querySelectorAll("INPUT")
    .map((n) => n.id).filter(Boolean);
  const otherIds = two.root.querySelectorAll("INPUT")
    .map((n) => n.id).filter(Boolean);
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
