/* =========================================================================
   Inside or outside the platform? — a headless run of the activity

       node scripts/test-inside-or-outside-the-platform-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that a verdict is
     derived from the four facts rather than authored, that changing ONE fact
     moves which zone is defensible while nothing else about the requirement
     changes, that a card placed past a published seam is marked as such,
     that running the vendor's release marks every placement, or that reset
     twice returns the same page.

     THE VERDICTS ARE DERIVED TWICE. The activity derives them to draw the
     page; this file derives them again from the declaration, for every
     requirement against every zone, and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "platforms", "activities",
  "inside-or-outside-the-platform");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: PLATFORM_RULES };")();

const ZONE = {};
DATA.COPY.platform.zones.forEach((z) => { ZONE[z.id] = z; });
const REQUIREMENT = {};
DATA.COPY.platform.requirements.forEach((r) => { REQUIREMENT[r.id] = r; });
const ZONE_IDS = DATA.COPY.platform.zones.map((z) => z.id);
const CHANGE = DATA.COPY.platform.change;

/* --- the verdict rules, derived independently of the activity ------------ */

function verdict(facts, zone) {
  if (zone === "zone-configure") {
    return facts.shipped ? "sound" : "cannot";
  }
  if (zone === "zone-extend") {
    if (facts.shipped || !facts.belongs) { return "misplaced"; }
    if (!facts.seam) { return "unsupported"; }
    return facts.clock ? "defensible" : "sound";
  }
  if (facts.shipped) { return "misplaced"; }
  if (facts.belongs && facts.seam && !facts.clock) { return "defensible"; }
  return "sound";
}

function soundZone(facts) {
  return ZONE_IDS.filter((z) => verdict(facts, z) === "sound");
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="inside-or-outside-the-platform"]');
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

    zones: () => root.querySelectorAll("[data-zone]")
      .map((n) => n.getAttribute("data-zone")),
    zoneSide: (id) => root.querySelector('[data-zone="' + id + '"]')
      .getAttribute("data-side"),
    boundaryAt: () => page.zones().length && root.querySelectorAll(
      ".cutaway__boundary").length,
    selectZone: function (id) {
      root.querySelector('[data-zone="' + id + '"]')
        .querySelector(".zone__self").click();
    },
    holding: (id) => root.querySelector('[data-holding="' + id + '"]')
      .querySelectorAll("[data-card]").map((n) => n.getAttribute("data-card")),

    cards: () => root.querySelectorAll("[data-card]")
      .map((n) => n.getAttribute("data-card")),
    cardVerdict: (id) => root.querySelector('[data-card="' + id + '"]')
      .getAttribute("data-verdict"),
    cardPastSeam: (id) => root.querySelector('[data-card="' + id + '"]')
      .getAttribute("data-past-seam"),
    cardText: (id) =>
      root.querySelector('[data-card="' + id + '"]').shownText,
    selectCard: function (id) {
      root.querySelector('[data-card="' + id + '"]')
        .querySelector(".card__self").click();
    },

    putControls: () => root.querySelectorAll("[data-put]")
      .map((n) => n.getAttribute("data-put")),
    put: function (requirementId, zoneId) {
      const control = root.querySelector(
        '[data-put="' + requirementId + ">" + zoneId + '"]');
      if (!control) {
        throw new Error("no control " + requirementId + ">" + zoneId);
      }
      control.click();
    },
    benchShown: () => root.querySelector('[data-hook="bench"]').hidden === false,
    benchCards: () => root.querySelector('[data-hook="bench-list"]')
      .querySelectorAll("[data-card]").map((n) => n.getAttribute("data-card")),

    releaseShown: () =>
      root.querySelector('[data-hook="release-block"]').hidden === false,
    release: function () {
      root.querySelector('[data-hook="release-run"]').click();
    },
    releaseState: () => page.shown("release-state"),
    changeShown: () =>
      root.querySelector('[data-hook="change-block"]').hidden === false,
    change: function () {
      root.querySelector('[data-hook="change-run"]').click();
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
  if (at === 0) { page.advance(); return; }
  if (at === 1) { page.advance(); page.advance(); return; }
  if (at === 2) {
    page.put("req-routing", "zone-configure");
    page.put("req-routing", "zone-extend");
    page.advance();
    return;
  }
  if (at === 3) {
    page.put("req-audit", "zone-extend");
    page.release();
    page.put("req-audit", "zone-externalise");
    page.advance();
    return;
  }
  if (at === 4) {
    page.put("req-pricing", "zone-extend");
    page.change();
    page.put("req-pricing", "zone-externalise");
    page.advance();
    return;
  }
  if (at === 5) {
    page.put("req-sla", "zone-configure");
    page.put("req-dedupe", "zone-extend");
    page.put("req-analytics", "zone-externalise");
    ["req-sla", "req-dedupe", "req-analytics"].forEach((id) =>
      page.selectCard(id));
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
    zones: page.zones().map((id) => id + ":" + page.holding(id).join("+")),
    cards: page.cards().map((id) => id + "/" + page.cardVerdict(id)),
    puts: page.putControls(),
    releaseShown: page.releaseShown(),
    releaseState: page.releaseShown() ? page.releaseState() : "-",
    changeShown: page.changeShown(),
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
    own: ["platform", "requirement", "where"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}


/* ------------------------------------------------------------------ tests */

console.log("\n=== Three zones and one boundary ================================");

{
  const page = fresh();
  check("the three zones are on the board",
    page.zones().join(",") === ZONE_IDS.join(","), page.zones().join(","));
  check("one boundary is drawn between them",
    page.boundaryAt() === 1, String(page.boundaryAt()));
  check("one zone is outside the platform and two are inside",
    page.zones().filter((id) => page.zoneSide(id) === "outside").length === 1 &&
    page.zones().filter((id) => page.zoneSide(id) === "inside").length === 2);
  check("every zone is empty",
    page.zones().every((id) => page.holding(id).length === 0));
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("nothing on this step is the learner's to place",
    page.benchShown() === false && page.putControls().length === 0);
  check("there is no release to run and nothing to change",
    page.releaseShown() === false && page.changeShown() === false);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
  check("no task block is on screen yet", page.asking().length === 0);
  page.selectZone("zone-extend");
  check("a zone says who supports it and who upgrades it",
    page.readout().indexOf("twice a year") !== -1 &&
    page.readout().indexOf("re-tested") !== -1, page.readout());
}

console.log("\n=== The verdicts, derived twice =================================");

/* THE CENTRAL PROPERTY: for every requirement against every zone, what the
   activity says the placement is, is what the four facts imply. */
{
  const page = fresh();
  const derive = page.root.aplVerdictState;
  let wrong = 0;
  let checked = 0;
  DATA.COPY.platform.requirements.forEach((requirement) => {
    ZONE_IDS.forEach((zone) => {
      checked += 1;
      const wanted = verdict(requirement, zone);
      if (derive(requirement.id, zone) !== wanted) {
        wrong += 1;
        if (wrong < 4) {
          console.log("        " + requirement.id + " in " + zone + ": " +
            derive(requirement.id, zone) + " wanted " + wanted);
        }
      }
    });
  });
  check("every placement is what the four facts imply",
    wrong === 0 && checked > 0, checked + " placements, " + wrong + " wrong");

  check("every requirement has exactly one defensible zone",
    DATA.COPY.platform.requirements.every((r) => soundZone(r).length === 1),
    DATA.COPY.platform.requirements
      .map((r) => r.id + ":" + soundZone(r).join("+")).join(" "));
  const answers = DATA.COPY.platform.requirements
    .map((r) => soundZone(r)[0]);
  check("and all three zones are the answer to something",
    new Set(answers).size === 3, answers.join(","));
  check("every verdict the rules can reach has a sentence and a release line",
    DATA.COPY.platform.requirements.every((r) => ZONE_IDS.every((z) => {
      const state = verdict(r, z);
      return typeof DATA.COPY.verdicts[z][state] === "string" &&
        typeof DATA.COPY.release[z][state] === "string";
    })));
}

console.log("\n=== The worked placement ========================================");

{
  const page = fresh();
  page.advance();
  page.advance();
  check("the priority levels went into Configure",
    page.holding("zone-configure").join(",") === "req-priority",
    page.holding("zone-configure").join(","));
  check("and the placement is marked defensible",
    page.cardVerdict("req-priority") === "sound");
  check("it says the activity did the selecting",
    page.readout().indexOf(DATA.COPY.badges.shown) !== -1);
  check("the readout carries the four facts it was decided from",
    page.readout().indexOf(DATA.COPY.board.factShipped) !== -1 &&
    page.readout().indexOf(DATA.COPY.board.factClock) !== -1, page.readout());
  check("the principle arrives with a route onward",
    page.hook("principle").hidden === false && page.advanceVisible());
  check("nothing on this step was the learner's to move",
    page.putControls().length === 0);
}

console.log("\n=== Something the platform does not ship ========================");

{
  const page = walkTo(fresh(), 2);
  check("one requirement is handed over, waiting in the bench",
    page.benchCards().join(",") === "req-routing" &&
    page.putControls().length === 3, page.benchCards().join(","));
  page.put("req-routing", "zone-configure");
  check("configuring it is answered with there being nothing to configure",
    page.cardVerdict("req-routing") === "cannot" &&
    page.tasks()[0].done === "yes");
  check("and the state does not complete on it",
    page.tasks()[1].done === "no" && page.advanceVisible() === false);
  check("the card left the bench for the zone it was put in",
    page.benchShown() === false &&
    page.holding("zone-configure").indexOf("req-routing") !== -1);
  page.put("req-routing", "zone-extend");
  check("the published extension point is the defensible answer",
    page.cardVerdict("req-routing") === "sound" &&
    page.tasks()[1].done === "yes" && page.advanceVisible());
  check("and outside would have worked at a price",
    verdict(REQUIREMENT["req-routing"], "zone-externalise") === "defensible");
}

console.log("\n=== Past the seam, and the release ==============================");

{
  const page = walkTo(fresh(), 3);
  check("the release can be run on this step and nothing has run yet",
    page.releaseShown() === true &&
    page.releaseState() === DATA.COPY.board.releaseNotRun);
  page.put("req-audit", "zone-extend");
  check("with no published seam, building it inside is unsupported",
    page.cardVerdict("req-audit") === "unsupported" &&
    page.cardPastSeam("req-audit") === "yes");
  check("and the card says so in words, not only in an edge",
    page.cardText("req-audit").indexOf(DATA.COPY.board.pastSeam) !== -1,
    page.cardText("req-audit"));
  check("the first task is done and the release is still outstanding",
    page.tasks()[0].done === "yes" && page.tasks()[1].done === "no");

  page.release();
  check("running the release completes the second task",
    page.tasks()[1].done === "yes");
  check("and the card now says what the release did to it",
    page.cardText("req-audit").indexOf("Overwritten") !== -1,
    page.cardText("req-audit"));
  check("what the release did to the supported extension is different",
    page.cardText("req-routing").indexOf("re-tested") !== -1,
    page.cardText("req-routing"));

  page.put("req-audit", "zone-externalise");
  check("outside is the defensible answer when nothing published reaches it",
    page.cardVerdict("req-audit") === "sound" &&
    page.cardPastSeam("req-audit") === "no");
  check("which completes the state",
    page.tasks()[2].done === "yes" && page.advanceVisible());
}

console.log("\n=== One fact changes, and the answer moves ======================");

{
  const page = walkTo(fresh(), 4);
  check("the change can be applied on this step and has not been",
    page.changeShown() === true &&
    page.shown("change-state") === DATA.COPY.platform.change.note);
  page.put("req-pricing", "zone-extend");
  check("inside on the extension point is defensible to start with",
    page.cardVerdict("req-pricing") === "sound" &&
    page.tasks()[0].done === "yes");
  check("and outside would have worked at a price",
    verdict(REQUIREMENT["req-pricing"], "zone-externalise") === "defensible");

  page.change();
  const after = {
    shipped: REQUIREMENT["req-pricing"].shipped,
    seam: REQUIREMENT["req-pricing"].seam,
    belongs: REQUIREMENT["req-pricing"].belongs,
    clock: true
  };
  check("one fact changed and nothing else did",
    CHANGE.field === "clock" && CHANGE.requirement === "req-pricing");
  check("the same placement is now defensible at a price",
    page.cardVerdict("req-pricing") === "defensible" &&
    verdict(after, "zone-extend") === "defensible");
  check("and the answer moved outside",
    verdict(after, "zone-externalise") === "sound" &&
    soundZone(after).join(",") === "zone-externalise");
  check("the change completed its task and the move is still outstanding",
    page.tasks()[1].done === "yes" && page.tasks()[2].done === "no" &&
    page.advanceVisible() === false);

  page.put("req-pricing", "zone-externalise");
  check("moving it outside completes the state",
    page.cardVerdict("req-pricing") === "sound" &&
    page.tasks()[2].done === "yes" && page.advanceVisible());
}

console.log("\n=== The challenge ==============================================");

{
  const page = walkTo(fresh(), 5);
  check("three requirements are handed over and none is placed",
    page.benchCards().slice().sort().join(",") ===
      "req-analytics,req-dedupe,req-sla" &&
    page.putControls().length === 9, page.benchCards().join(","));
  check("no hint and no demonstration",
    page.hook("hint").hidden === true && page.advanceVisible() === false);

  page.put("req-sla", "zone-externalise");
  page.put("req-dedupe", "zone-configure");
  page.put("req-analytics", "zone-extend");
  check("placing all three completes the first task",
    page.tasks()[0].done === "yes");
  check("but none of those three is defensible",
    ["req-sla", "req-dedupe", "req-analytics"]
      .every((id) => page.cardVerdict(id) !== "sound") &&
    page.tasks()[1].done === "no");
  check("rebuilding a shipped feature outside is called what it is",
    page.cardVerdict("req-sla") === "misplaced");

  page.put("req-sla", "zone-configure");
  page.put("req-dedupe", "zone-extend");
  page.put("req-analytics", "zone-externalise");
  check("a defensible set of three completes the second",
    ["req-sla", "req-dedupe", "req-analytics"]
      .every((id) => page.cardVerdict(id) === "sound") &&
    page.tasks()[1].done === "yes");
  check("the three answers are three different zones",
    new Set(["req-sla", "req-dedupe", "req-analytics"]
      .map((id) => soundZone(REQUIREMENT[id])[0])).size === 3);
  check("reading each one is still outstanding",
    page.tasks()[2].done === "no" && page.advanceVisible() === false);

  ["req-sla", "req-dedupe", "req-analytics"].forEach((id) =>
    page.selectCard(id));
  check("reading all three completes the challenge",
    page.tasks()[2].done === "yes" && page.advanceVisible() &&
    page.advanceLabel() === "Finish");
  check("and they are collected as the learner's own",
    page.foundShown() === true && page.foundLines().length === 3);
}

console.log("\n=== A requirement moved is not a requirement read ===============");

{
  const page = walkTo(fresh(), 5);
  page.put("req-sla", "zone-configure");
  page.selectCard("req-sla");
  check("reading a placement collects it", page.foundLines().length === 1);
  page.put("req-sla", "zone-extend");
  check("moving it somewhere else drops what was read",
    page.foundLines().length === 0 && page.foundShown() === false);
}

console.log("\n=== The recap, the checks and the note ==========================");

{
  const page = walkTo(fresh(), 6);
  check("the board is gone, because nothing here is about one placement",
    page.hook("board").hidden === true && page.zones().length === 0);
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
  check("the recap and the learner's own platform are the blocks that ask",
    page.asking().slice().sort().join(",") === "own-work,retrieval");

  const artefact = page.artefact();
  check("the note is ready", artefact.ready === true);
  check("it records the requirements the learner placed",
    artefact.markdown.indexOf("Pause the response clock") !== -1 &&
    artefact.markdown.indexOf("Externalise") !== -1, artefact.markdown);
  check("an empty own-work field is left out",
    artefact.markdown.indexOf("A bought platform your organisation runs") === -1);
  page.type("platform", "  The finance ledger  ");
  check("what the learner typed goes in, tidied",
    page.artefact().markdown.indexOf(
      "**A bought platform your organisation runs** The finance ledger") !== -1);
  page.goToNote();
  check("and the control beside the fields leads to the note",
    page.root.querySelector("[data-artefact-copy]").focused === true);
}

console.log("\n=== Progressive focus, terms and support ========================");

{
  const page = fresh();
  const bench = [];
  const asking = [];
  const terms = [];
  const hints = [];
  const release = [];
  const change = [];
  for (let at = 0; at < 7; at += 1) {
    bench.push(page.benchShown());
    asking.push(page.asking().join("+") || "-");
    terms.push(page.keyTerms().length);
    hints.push(page.hook("hint").hidden === false);
    release.push(page.releaseShown());
    change.push(page.changeShown());
    if (at < 6) { step(page, at); }
  }
  check("the bench appears only where the state hands a requirement over",
    bench.join(",") === DATA.COPY.states
      .map((s) => (s.offer || []).length > 0).join(","), bench.join(","));
  check("nothing asks on the orient state or during the demonstration",
    asking[0] === "-" && asking[1] === "-", asking.join(" | "));
  check("and the recap asks in the workspace instead",
    asking[6] === "retrieval+own-work", asking[6]);
  check("exactly four blocks in the activity may ask",
    page.askingMarkup().slice().sort().join(",") ===
      "bench,own-work,retrieval,tasks");
  check("the five terms are defined across three states, and nowhere twice",
    terms.join(",") === "2,0,1,2,0,0,0", terms.join(","));
  check("only one state carries a hint, and the challenge carries none",
    hints.filter(Boolean).length === 1 && hints[5] === false,
    hints.join(","));
  check("the release appears only once there is something to run it over",
    release.join(",") === "false,false,false,true,true,true,false",
    release.join(","));
  check("and the one fact that changes belongs to one state only",
    change.filter(Boolean).length === 1 && change[4] === true,
    change.join(","));
}

console.log("\n=== Reset ======================================================");

{
  const page = walkTo(fresh(), 6);
  page.type("platform", "something");
  page.answer("ret-seam", "ret-seam-b");
  page.reset();
  const first = snapshot(page);
  walkTo(page, 4);
  page.put("req-pricing", "zone-extend");
  page.change();
  page.reset();
  const second = snapshot(page);

  check("reset twice produces the same page", first === second);
  check("and that page is the opening one",
    page.hook("progress").textContent === "Step 1 of 7." &&
    page.cards().length === 0);
  check("nothing the learner placed survives a reset",
    page.foundLines().length === 0 && page.hook("found").hidden === true);
  check("nothing they typed survives it either",
    page.root.querySelector('[data-own="platform"]').value === "");
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and reduced motion ==============================");

{
  const one = makeInstance("apl1", { reducedMotion: true });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 2);
  one.put("req-routing", "zone-extend");
  check("the second copy is still on its opening state",
    two.hook("progress").textContent === "Step 1 of 7." &&
    two.cards().length === 0);
  check("and the first is where it was left",
    one.hook("progress").textContent === "Step 3 of 7." &&
    one.cardVerdict("req-routing") === "sound");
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
}

console.log("\n" + "=".repeat(64));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
