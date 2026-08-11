/* =========================================================================
   Same data, four places — a headless run of the activity

       node scripts/test-same-data-four-places-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that a copy of a
     copy carries both delays, that moving the clock changes every value on
     the page, that recording a change at the source changes what the same
     clock shows, that a reader is judged against the whole day rather than
     the current instant, or that reset twice returns the same page.

     THE VALUES ARE DERIVED TWICE. The activity walks each place's lineage
     back to the source; this file walks it again from the estate
     declaration, at every minute of the window, and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "data", "activities",
  "same-data-four-places");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: FRESHNESS_RULES };")();

const PLACES = {};
DATA.COPY.estate.places.forEach((p) => { PLACES[p.id] = p; });
const CHANGES = {};
DATA.COPY.estate.changes.forEach((c) => { CHANGES[c.id] = c; });
const READERS = {};
DATA.COPY.estate.consumers.forEach((c) => { READERS[c.id] = c; });
const WINDOW = DATA.COPY.estate.window;

/* --- the estate, evaluated independently of the activity ---------------- */

function history(recorded) {
  return DATA.COPY.estate.changes.filter((c) => recorded.indexOf(c.id) !== -1);
}

function sourceAt(recorded, t) {
  let value = DATA.COPY.estate.initial;
  history(recorded).forEach((change) => {
    if (change.at <= t) { value = change.value; }
  });
  return value;
}

function valueAt(recorded, placeId, t) {
  const place = PLACES[placeId];
  const rule = place.rule;
  if (rule.kind === "source") { return sourceAt(recorded, t); }
  if (rule.kind === "event") {
    return valueAt(recorded, place.from, t - rule.delay);
  }
  if (rule.kind === "poll") {
    if (t < rule.offset) { return DATA.COPY.estate.initial; }
    const tick = Math.floor((t - rule.offset) / rule.every) * rule.every +
      rule.offset;
    return valueAt(recorded, place.from, tick);
  }
  const load = Math.floor((t - rule.at) / 1440) * 1440 + rule.at;
  return valueAt(recorded, place.from, load);
}

function behindBy(recorded, placeId, t) {
  const held = valueAt(recorded, placeId, t);
  const ordered = [{ at: -1, value: DATA.COPY.estate.initial }]
    .concat(history(recorded));
  let at = -1;
  ordered.forEach((entry, position) => {
    if (entry.value === held) { at = position; }
  });
  if (at === -1 || at + 1 >= ordered.length) { return 0; }
  const moved = ordered[at + 1].at;
  return moved <= t ? t - moved : 0;
}

function worstBehind(recorded, placeId) {
  let most = 0;
  for (let t = WINDOW.from; t <= WINDOW.to; t += 1) {
    const behind = behindBy(recorded, placeId, t);
    if (behind > most) { most = behind; }
  }
  return most;
}

function sound(recorded, consumerId, placeId) {
  const consumer = READERS[consumerId];
  const place = PLACES[placeId];
  return worstBehind(recorded, placeId) <= consumer.maxAge &&
    (!consumer.needsStable || Boolean(place.stable));
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="same-data-four-places"]');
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

    clock: () => Number(root.querySelector('[data-hook="clock"]').value),
    clockText: () => page.shown("clock-now"),
    moveTo: function (minute) {
      const range = root.querySelector('[data-hook="clock"]');
      range.value = String(minute);
      range.dispatch("input");
    },
    stepForward: function () {
      root.querySelector('[data-hook="clock-forward"]').click();
    },
    stepBack: function () {
      root.querySelector('[data-hook="clock-back"]').click();
    },

    placeRows: () => root.querySelectorAll("[data-place-row]")
      .map((n) => n.getAttribute("data-place-row")),
    holds: function (placeId) {
      const row = root.querySelector('[data-place-row="' + placeId + '"]');
      return row.querySelector(".spot__holds").textContent
        .replace(DATA.COPY.board.holdsLabel + ": ", "");
    },
    behindText: function (placeId) {
      return root.querySelector('[data-place-row="' + placeId + '"]')
        .querySelector(".spot__behind").textContent;
    },
    selectPlace: function (placeId) {
      root.querySelector('[data-place-row="' + placeId + '"]')
        .querySelector(".spot__self").click();
    },

    changeRows: () => root.querySelectorAll("[data-change]")
      .map((n) => n.getAttribute("data-change")),
    recordControls: () => root.querySelectorAll("[data-record]")
      .map((n) => n.getAttribute("data-record")),
    record: function (id) {
      const control = root.querySelector('[data-record="' + id + '"]');
      if (!control) { throw new Error("no record control " + id); }
      control.click();
    },

    readerRows: () => root.querySelectorAll("[data-reader-row]")
      .map((n) => n.getAttribute("data-reader-row")),
    readerSound: function (id) {
      return root.querySelector('[data-reader-row="' + id + '"]')
        .getAttribute("data-sound");
    },
    readerText: function (id) {
      return root.querySelector('[data-reader-row="' + id + '"]').shownText;
    },
    pointControls: () => root.querySelectorAll("[data-point]")
      .map((n) => n.getAttribute("data-point")),
    point: function (consumerId, placeId) {
      const control = root.querySelector(
        '[data-point="' + consumerId + ">" + placeId + '"]');
      if (!control) {
        throw new Error("no pointing control " + consumerId + ">" + placeId);
      }
      control.click();
    },
    selectReader: function (id) {
      root.querySelector('[data-reader-row="' + id + '"]')
        .querySelector(".reader__self").click();
    },

    lanes: () => root.querySelectorAll("[data-lane]")
      .map((n) => n.getAttribute("data-lane")),
    slices: (placeId) => root.querySelectorAll('[data-lane="' + placeId + '"]')
      .map((lane) => lane.querySelectorAll(".timeline__slice").length)[0],

    readout: () => root.querySelector('[data-hook="readout-body"]').shownText,
    readoutShown: () =>
      root.querySelector('[data-hook="readout-body"]').hidden === false,
    benchShown: () => root.querySelector('[data-hook="bench"]').hidden === false,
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

/** The intended route through the eight states. */
function step(page, at) {
  if (at === 0) { page.advance(); return; }
  if (at === 1) { page.advance(); page.advance(); return; }
  if (at === 2) {
    page.point("con-parcel", "place-warehouse");
    page.point("con-parcel", "place-cache");
    page.advance();
    return;
  }
  if (at === 3) {
    page.point("con-analytics", "place-source");
    page.point("con-analytics", "place-warehouse");
    page.advance();
    return;
  }
  if (at === 4) {
    page.record("chg-delivered");
    page.moveTo(970);
    page.advance();
    return;
  }
  if (at === 5) { page.moveTo(790); page.advance(); return; }
  if (at === 6) {
    page.point("con-checkout", "place-index");
    page.point("con-support", "place-source");
    page.point("con-monthly", "place-warehouse");
    ["con-checkout", "con-support", "con-monthly"].forEach((id) =>
      page.selectReader(id));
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
    clock: page.clock(),
    clockText: page.clockText(),
    places: page.placeRows().map((id) => page.holds(id) + "/" +
      page.behindText(id)),
    changes: page.changeRows(),
    records: page.recordControls(),
    readers: page.readerRows().map((id) => page.readerText(id)),
    points: page.pointControls(),
    lanes: page.lanes(),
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
    own: ["value", "source", "age"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== Eight in the morning, and everybody agrees ====================");

{
  const page = fresh();
  check("the four places are on the board",
    page.placeRows().length === 4, page.placeRows().join(","));
  check("and the drawing carries the same four lanes",
    page.lanes().length === 4, page.lanes().join(","));
  check("the clock starts at 08:00", page.clock() === 480);
  check("all four hold the same value at that moment",
    new Set(page.placeRows().map((id) => page.holds(id))).size === 1,
    page.placeRows().map((id) => page.holds(id)).join(" | "));
  check("and none of them is reported as behind",
    page.placeRows().every((id) =>
      page.behindText(id) === DATA.COPY.board.inLine));
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing on this step is the learner's to point",
    page.benchShown() === false && page.pointControls().length === 0);
  check("and nothing is the learner's to record",
    page.recordControls().length === 0);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("no task block is on screen yet", page.asking().length === 0);
}

console.log("\n=== The lineage, walked twice ====================================");

/* THE CENTRAL PROPERTY: at every minute the clock can stop on, what the page
   says each place holds is what the estate implies it holds. */
{
  const page = fresh();
  const recorded = ["chg-picked"];
  let wrong = 0;
  let checked = 0;
  for (let t = WINDOW.from; t <= WINDOW.to; t += WINDOW.step) {
    page.moveTo(t);
    DATA.COPY.estate.places.forEach((place) => {
      checked += 1;
      const wanted = valueAt(recorded, place.id, t);
      if (page.holds(place.id) !== wanted) {
        wrong += 1;
        if (wrong < 4) {
          console.log("        " + place.id + " at " + t + ": " +
            page.holds(place.id) + " wanted " + wanted);
        }
      }
    });
  }
  check("every place holds what its lineage implies, at every stop of the clock",
    wrong === 0 && checked > 0, checked + " readings, " + wrong + " wrong");
}

console.log("\n=== The worked change ============================================");

{
  const page = fresh();
  page.advance();
  check("the despatch has not happened yet",
    page.holds("place-source") === "Picked" ||
    page.holds("place-source") === "Order placed",
    page.holds("place-source"));
  page.advance();
  check("the demonstration recorded it and moved the clock to 13:10",
    page.clock() === 790, String(page.clock()));
  check("the source and the index have it",
    page.holds("place-source") === "Despatched" &&
    page.holds("place-index") === "Despatched");
  check("the cache and the warehouse do not",
    page.holds("place-cache") === "Picked" &&
    page.holds("place-warehouse") === "Order placed",
    page.holds("place-cache") + " | " + page.holds("place-warehouse"));
  check("the cache is reported as three minutes behind",
    page.behindText("place-cache") ===
      DATA.COPY.board.behindBy(DATA.COPY.board.spell(3)),
    page.behindText("place-cache"));
  check("it says the activity did the selecting",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  check("the readout names what the cache reads from",
    page.readout().indexOf("Status index") !== -1, page.readout());
  check("the principle arrives with a route onward",
    page.hook("principle").hidden === false && page.advanceVisible());
}

console.log("\n=== A reader on a copy that is hours out of date ==================");

{
  const page = walkTo(fresh(), 2);
  check("one reader is handed over, and only that one",
    page.pointControls().length === 4 &&
    page.readerRows().join(",") === "con-parcel", page.readerRows().join(","));
  page.point("con-parcel", "place-warehouse");
  check("the tracking page reads the warehouse and is marked unsound",
    page.readerSound("con-parcel") === "no" && page.tasks()[0].done === "yes");
  check("its row says the reader is too far behind",
    page.readerText("con-parcel").indexOf(DATA.COPY.board.lateWord) !== -1,
    page.readerText("con-parcel"));
  check("and the state does not complete on it",
    page.tasks()[1].done === "no" && page.advanceVisible() === false);

  page.point("con-parcel", "place-cache");
  check("the cache is fresh enough for this reader, all day",
    page.readerSound("con-parcel") === "yes" &&
    sound(["chg-picked", "chg-despatched"], "con-parcel", "place-cache"));
  check("which completes the state",
    page.tasks().every((t) => t.done === "yes") && page.advanceVisible());
  check("the index and the source would also have done",
    sound(["chg-picked", "chg-despatched"], "con-parcel", "place-index") &&
    sound(["chg-picked", "chg-despatched"], "con-parcel", "place-source"));
}

console.log("\n=== A reader is judged across the day, not at this instant ========");

{
  const page = walkTo(fresh(), 2);
  page.moveTo(480);
  page.point("con-parcel", "place-warehouse");
  check("at 08:00 the warehouse holds the same value as the source",
    page.holds("place-warehouse") === page.holds("place-source"));
  check("and the reader is still marked unsound, because the day is not 08:00",
    page.readerSound("con-parcel") === "no",
    page.readerText("con-parcel"));
}

console.log("\n=== Freshest is not a synonym for right ===========================");

{
  const page = walkTo(fresh(), 3);
  page.point("con-analytics", "place-source");
  check("the source is never behind",
    worstBehind(["chg-picked", "chg-despatched"], "place-source") === 0);
  check("and the report pointed at it is still unsound",
    page.readerSound("con-analytics") === "no" && page.tasks()[0].done === "yes");
  check("because the value moves while it is read",
    page.readerText("con-analytics").indexOf(DATA.COPY.board.movingWord) !== -1,
    page.readerText("con-analytics"));
  page.selectReader("con-analytics");
  check("and the readout says what that costs in words",
    page.readout().indexOf("two different answers") !== -1, page.readout());

  page.point("con-analytics", "place-warehouse");
  check("the snapshot is eleven hours out of date and sound for this reader",
    page.readerSound("con-analytics") === "yes" &&
    worstBehind(["chg-picked", "chg-despatched"], "place-warehouse") > 600);
  check("which completes the state", page.tasks()[1].done === "yes");
}

console.log("\n=== Recording a change at the source ==============================");

{
  const page = walkTo(fresh(), 4);
  check("the delivery has not happened yet",
    page.recordControls().join(",") === "chg-delivered",
    page.recordControls().join(","));
  check("and nothing holds Delivered",
    page.placeRows().every((id) => page.holds(id) !== "Delivered"));
  page.record("chg-delivered");
  check("recording it completes the first reading",
    page.tasks()[0].done === "yes" &&
    page.recordControls().length === 0);
  check("the same clock now shows a different value at the source",
    page.clock() === 950 && page.holds("place-source") === "Despatched");

  page.moveTo(970);
  check("at 16:10 the index has it and the cache does not",
    page.holds("place-index") === "Delivered" &&
    page.holds("place-cache") === "Despatched",
    page.holds("place-index") + " | " + page.holds("place-cache"));
  check("which is the gap the task asked for",
    page.tasks()[1].done === "yes" && page.advanceVisible());
}

console.log("\n=== Two readers, two answers, same moment =========================");

{
  const page = walkTo(fresh(), 5);
  check("both readers are already pointed, and neither is the learner's",
    page.readerRows().slice().sort().join(",") === "con-parcel,con-support" &&
    page.pointControls().length === 0);
  check("at the moment the state opens they agree",
    page.holds("place-cache") === page.holds("place-index"),
    page.holds("place-cache") + " | " + page.holds("place-index"));
  check("and the task is not yet done", page.tasks()[0].done === "no");
  page.moveTo(790);
  check("at 13:10 the agent and the customer see different statuses",
    page.holds("place-index") !== page.holds("place-cache") &&
    page.tasks()[0].done === "yes",
    page.holds("place-index") + " | " + page.holds("place-cache"));
  check("both of them are still sound choices",
    page.readerSound("con-parcel") === "yes" &&
    page.readerSound("con-support") === "yes");
}

console.log("\n=== The challenge ================================================");

{
  const page = walkTo(fresh(), 6);
  const all = ["chg-picked", "chg-despatched", "chg-delivered"];
  check("three readers are handed over and none is pointed",
    page.readerRows().length === 3 && page.pointControls().length === 12,
    page.readerRows().join(","));
  check("no hint and no demonstration",
    page.hook("hint").hidden === true && page.advanceVisible() === false);

  page.point("con-checkout", "place-cache");
  page.point("con-support", "place-cache");
  page.point("con-monthly", "place-source");
  check("pointing all three completes the first reading",
    page.tasks()[0].done === "yes");
  check("but none of those three choices is defensible",
    page.readerRows().every((id) => page.readerSound(id) === "no") &&
    page.tasks()[1].done === "no");

  page.point("con-checkout", "place-index");
  page.point("con-support", "place-source");
  page.point("con-monthly", "place-warehouse");
  check("a defensible set of three completes the second",
    page.readerRows().every((id) => page.readerSound(id) === "yes") &&
    page.tasks()[1].done === "yes");
  check("and the estate agrees with them, derived here",
    sound(all, "con-checkout", "place-index") &&
    sound(all, "con-support", "place-source") &&
    sound(all, "con-monthly", "place-warehouse"));
  check("the same four places give three different right answers",
    !sound(all, "con-checkout", "place-cache") &&
    !sound(all, "con-monthly", "place-index"));
  check("reading each one is still outstanding",
    page.tasks()[2].done === "no" && page.advanceVisible() === false);

  ["con-checkout", "con-support", "con-monthly"].forEach((id) =>
    page.selectReader(id));
  check("reading all three completes the challenge",
    page.tasks()[2].done === "yes" && page.advanceVisible() &&
    page.advanceLabel() === "Finish");
  check("and they are collected as the learner's own",
    page.foundShown() === true && page.foundLines().length === 3);
}

console.log("\n=== A reader pointed somewhere else is not a reader read ==========");

{
  const page = walkTo(fresh(), 6);
  page.point("con-checkout", "place-index");
  page.selectReader("con-checkout");
  check("reading a reader collects it", page.foundLines().length === 1);
  page.point("con-checkout", "place-cache");
  check("pointing it somewhere else drops what was read",
    page.foundLines().length === 0 && page.foundShown() === false);
}

console.log("\n=== The recap, the checks and the note ============================");

{
  const page = walkTo(fresh(), 7);
  check("the board is gone, because nothing here is about one moment",
    page.hook("board").hidden === true && page.placeRows().length === 0);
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
  check("the recap and the learner's own value are the blocks that ask",
    page.asking().slice().sort().join(",") === "own-work,retrieval");

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it records the readers the learner decided",
    artefact.markdown.indexOf("Monthly revenue report") !== -1 &&
    artefact.markdown.indexOf("Reporting warehouse") !== -1,
    artefact.markdown);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A value you read that is a copy") === -1);
  page.type("value", "  Customer credit limit  ");
  check("what the learner typed goes in, tidied",
    page.artefact().markdown.indexOf(
      "**A value you read that is a copy** Customer credit limit") !== -1);
  page.goToNote();
  check("and the control beside the fields leads to the note",
    page.root.querySelector("[data-artefact-copy]").focused === true);
}

console.log("\n=== Progressive focus, terms and support ==========================");

{
  const page = fresh();
  const bench = [];
  const asking = [];
  const terms = [];
  const hints = [];
  for (let at = 0; at < 8; at += 1) {
    bench.push(page.benchShown());
    asking.push(page.asking().join("+") || "-");
    terms.push(page.keyTerms().length);
    hints.push(page.hook("hint").hidden === false);
    if (at < 7) { step(page, at); }
  }
  check("the bench appears only where the state hands a reader over",
    bench.join(",") === DATA.COPY.states
      .map((s) => (s.offer || []).length > 0).join(","), bench.join(","));
  check("nothing asks on the orient state or during the demonstration",
    asking[0] === "-" && asking[1] === "-", asking.join(" | "));
  check("and the recap asks in the workspace instead",
    asking[7] === "retrieval+own-work", asking[7]);
  check("exactly four blocks in the activity may ask",
    page.askingMarkup().slice().sort().join(",") ===
      "bench,own-work,retrieval,tasks");
  check("the six terms are defined across four states, and nowhere twice",
    terms.join(",") === "2,2,0,1,0,1,0,0", terms.join(","));
  check("only one state carries a hint, and the challenge carries none",
    hints.filter(Boolean).length === 1 && hints[6] === false,
    hints.join(","));
}

console.log("\n=== The clock ====================================================");

{
  const page = fresh();
  page.moveTo(WINDOW.from - 300);
  check("the clock cannot be moved before the window opens",
    page.clock() === WINDOW.from, String(page.clock()));
  page.moveTo(WINDOW.to + 300);
  check("nor after it closes", page.clock() === WINDOW.to);
  page.stepBack();
  check("a step moves it by the declared step",
    page.clock() === WINDOW.to - WINDOW.step, String(page.clock()));
  page.stepForward();
  check("and back again", page.clock() === WINDOW.to);
  check("the time is spelled out beside the control",
    page.clockText().indexOf("20:00") !== -1, page.clockText());
  check("no change can happen at a minute the clock can stop on",
    DATA.COPY.estate.changes.every((c) => c.at % WINDOW.step !== 0),
    DATA.COPY.estate.changes.map((c) => c.at).join(","));
}

console.log("\n=== Reset ========================================================");

{
  const page = walkTo(fresh(), 7);
  page.type("value", "something");
  page.answer("ret-late", "ret-late-b");
  page.reset();
  const first = snapshot(page);
  walkTo(page, 4);
  page.record("chg-delivered");
  page.moveTo(1100);
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 8." &&
    page.clock() === WINDOW.from);
  check("nothing the learner read survives a reset",
    page.foundLines().length === 0 && page.hook("found").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="value"]').value === "");
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and reduced motion ===============================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 2);
  one.point("con-parcel", "place-index");
  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 8." &&
    two.clock() === WINDOW.from);
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 3 of 8." &&
    one.readerSound("con-parcel") === "yes");
  const ids = one.root.querySelectorAll("[data-own]")
    .map((n) => n.getAttribute("id"))
    .concat(two.root.querySelectorAll("[data-own]")
      .map((n) => n.getAttribute("id")));
  check("no id is minted twice across the two copies",
    new Set(ids).size === ids.length);

  const still = walkTo(fresh({ reducedMotion: true }), 7);
  const moving = walkTo(fresh({ reducedMotion: false }), 7);
  check("every stage is the same with motion off",
    snapshot(still) === snapshot(moving));
}

console.log("\n=== The whole journey, walked ====================================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 8; at += 1) {
    seen.push({
      title: page.hook("panel-title").textContent,
      progress: page.hook("progress").textContent
    });
    if (at < 7) {
      step(page, at);
      seen[at].advanceText = page.hook("advance").textContent;
    }
  }
  check("every state is reached and has its own title",
    seen.length === 8 && new Set(seen.map((s) => s.title)).size === 8);
  check("the progress count is truthful",
    seen.every((s, at) => s.progress === "Step " + (at + 1) + " of 8."));
  check("only one control says Finish, and it is the one into the recap",
    seen.filter((s) => s.advanceText === "Finish").length === 1 &&
    seen[6].advanceText === "Finish",
    seen.map((s) => s.advanceText).join(","));
  check("the focus is never left on nothing", page.lastFocusHook() !== null);
}

console.log("\n" + "=".repeat(68));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
