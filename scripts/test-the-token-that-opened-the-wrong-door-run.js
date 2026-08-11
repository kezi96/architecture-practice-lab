/* =========================================================================
   The token that opened the wrong door — a headless run of the activity

       node scripts/test-the-token-that-opened-the-wrong-door-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that where a token
     stops is derived from its claims rather than authored, that all thirty
     token-against-action verdicts are computed, that a stopped token leaves
     the trusted-claims band empty and every action not reached, or that
     reset twice returns the same page.

     THE VERDICTS ARE DERIVED TWICE. The activity derives them to draw the
     page; this file derives them again from the declaration, for every
     token against every action, and compares.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "..");
const DIR = path.join(REPO, "domains", "identity", "activities",
  "the-token-that-opened-the-wrong-door");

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
  COPY_SOURCE + "\nreturn { COPY: COPY, RULES: SCANNER_RULES };")();

const SCAN = DATA.COPY.scanner;
const SCOPE = {};
SCAN.scopes.forEach((s) => { SCOPE[s.id] = s; });
const PERM = {};
SCAN.permissions.forEach((p) => { PERM[p.id] = p; });
const TOKEN = {};
SCAN.tokens.forEach((t) => { TOKEN[t.id] = t; });

/* --- the rules, derived independently of the activity -------------------- */

function gateHolds(gate, tok) {
  if (gate.reads === "clm-iss") { return tok.iss === SCAN.issuer; }
  if (gate.reads === "clm-exp") { return tok.exp === "valid"; }
  return tok.aud === SCAN.audience;
}

function stopsAt(tok) {
  let wanted = null;
  SCAN.gates.forEach((gate) => {
    if (wanted) { return; }
    if (!gateHolds(gate, tok)) { wanted = gate.id; }
  });
  return wanted;
}

function covered(granted, required) {
  const a = SCOPE[granted].name;
  const b = SCOPE[required].name;
  if (a === b) { return true; }
  if (a.slice(-2) !== ".*") { return false; }
  return b.indexOf(a.slice(0, -1)) === 0;
}

function allows(tok, perm) {
  if (stopsAt(tok)) { return "unreached"; }
  if (!tok.scope.some((id) => covered(id, perm.needs))) { return "denied"; }
  if (perm.role && (tok.roles === null ||
      tok.roles.indexOf(perm.role) === -1)) {
    return "denied";
  }
  return "allowed";
}

function makeInstance(namespaceToken, options) {
  const root = parseFragment(FRAGMENT)
    .querySelector('[data-activity="the-token-that-opened-the-wrong-door"]');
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

    claims: () => root.querySelectorAll("[data-claim]")
      .map((n) => n.getAttribute("data-claim")),
    claimValue: (id) => root.querySelector('[data-claim="' + id + '"]')
      .querySelector(".claim__value").textContent,
    selectClaim: function (id) {
      root.querySelector('[data-claim="' + id + '"]')
        .querySelector(".claim__self").click();
    },
    optionControls: () => root.querySelectorAll("[data-value]")
      .map((n) => n.getAttribute("data-value")),
    setClaim: function (claimId, optionId) {
      const control =
        root.querySelector('[data-value="' + claimId + ">" + optionId + '"]');
      if (!control) { throw new Error("no option " + claimId + " " + optionId); }
      control.click();
    },
    chipControls: () => root.querySelectorAll("[data-chip]")
      .map((n) => n.getAttribute("data-chip")),
    toggleChip: function (claimId, id) {
      const control =
        root.querySelector('[data-chip="' + claimId + ">" + id + '"]');
      if (!control) { throw new Error("no chip " + claimId + " " + id); }
      control.click();
    },
    grantedChips: () => root.querySelectorAll("[data-chip]")
      .filter((n) => n.getAttribute("aria-pressed") === "true")
      .map((n) => n.getAttribute("data-chip")),

    stations: () => root.querySelectorAll("[data-station]")
      .map((n) => n.getAttribute("data-station")),
    standing: (id) => root.querySelector('[data-station="' + id + '"]')
      .getAttribute("data-standing"),
    standingWord: (id) => root.querySelector('[data-station="' + id + '"]')
      .querySelector(".station__standing").textContent,
    here: () => root.querySelectorAll("[data-here]")
      .filter((n) => n.hidden === false)
      .map((n) => n.getAttribute("data-here")),
    selectStation: function (id) {
      root.querySelector('[data-station="' + id + '"]')
        .querySelector(".station__self").click();
    },
    result: () => page.shown("path-result"),
    outcome: () => root.querySelector('[data-hook="path-result"]')
      .getAttribute("data-outcome"),

    trusted: () => root.querySelectorAll("[data-trusted]")
      .map((n) => n.getAttribute("data-trusted")),
    markedTrusted: () => root.querySelectorAll("[data-trusted]")
      .filter((n) => n.getAttribute("data-mark"))
      .map((n) => n.getAttribute("data-trusted")),
    trustedEmpty: () => page.shown("trusted-empty"),

    perms: () => root.querySelectorAll("[data-perm]")
      .map((n) => n.getAttribute("data-perm")),
    verdict: (id) => root.querySelector('[data-perm="' + id + '"]')
      .getAttribute("data-verdict"),
    verdictWord: (id) => root.querySelector('[data-perm="' + id + '"]')
      .querySelector(".perm__verdict").textContent,
    selectPerm: function (id) {
      root.querySelector('[data-perm="' + id + '"]')
        .querySelector(".perm__self").click();
    },
    ask: function (id) {
      root.querySelector('[data-ask="' + id + '"]').click();
    },
    asked: () => root.querySelectorAll("[data-perm]")
      .filter((n) => n.getAttribute("data-asked") === "yes")
      .map((n) => n.getAttribute("data-perm"))[0] || null,
    count: () => page.shown("perms-count"),
    open: () => Number(root.querySelector('[data-hook="perms-count"]')
      .getAttribute("data-open")),

    candidates: () => root.querySelectorAll("[data-token]")
      .map((n) => n.getAttribute("data-token")),
    present: function (id) {
      const control = root.querySelector('[data-present="' + id + '"]');
      if (!control) { throw new Error("no present control " + id); }
      control.click();
    },
    presented: () => root.querySelectorAll("[data-token]")
      .filter((n) => n.getAttribute("data-presented") === "yes")
      .map((n) => n.getAttribute("data-token"))[0] || null,
    tokensShown: () =>
      root.querySelector('[data-hook="tokens"]').hidden === false,

    denials: () => root.querySelectorAll("[data-denial]")
      .map((n) => n.getAttribute("data-denial")),
    pickStop: function (denialId, stopId) {
      root.querySelector('[data-stop="' + denialId + ">" + stopId + '"]')
        .click();
    },
    denialWhy: (id) => {
      const why = root.querySelector('[data-denial="' + id + '"]')
        .querySelector("[data-why]");
      return why.hidden ? "" : why.textContent;
    },
    denialsShown: () =>
      root.querySelector('[data-hook="diagnoses"]').hidden === false,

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
  if (at === 0) {
    page.selectClaim("clm-aud");
    page.selectStation("gate-expiry");
    page.selectPerm("perm-read-invoices");
    page.advance();
    return;
  }
  if (at === 1) { page.advance(); page.advance(); page.advance(); return; }
  if (at === 2) {
    page.setClaim("clm-aud", "opt-aud-reporting");
    page.setClaim("clm-aud", "opt-aud-finance");
    page.setClaim("clm-iss", "opt-iss-partner");
    page.advance();
    return;
  }
  if (at === 3) {
    page.toggleChip("clm-scope", "sc-pay-approve");
    page.toggleChip("clm-roles", "role-approver");
    page.advance();
    return;
  }
  if (at === 4) {
    page.toggleChip("clm-scope", "sc-inv-all");
    page.toggleChip("clm-scope", "sc-inv-read");
    page.toggleChip("clm-scope", "sc-inv-all");
    page.toggleChip("clm-scope", "sc-inv-read");
    page.toggleChip("clm-scope", "sc-inv-export");
    page.advance();
    return;
  }
  if (at === 5) {
    ["tok-reader", "tok-stale", "tok-portal", "tok-priya", "tok-reader"]
      .forEach((id) => page.present(id));
    page.advance();
    return;
  }
  if (at === 6) {
    SCAN.diagnoses.forEach((each) => {
      const tok = TOKEN[each.token];
      const perm = PERM[each.permission];
      const answer = stopsAt(tok) ? "stop-validation"
        : (allows(tok, perm) === "allowed" ? "stop-none" : "stop-application");
      page.pickStop(each.id, answer);
    });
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
    claims: page.claims().map((c) => c + "=" + page.claimValue(c)),
    options: page.optionControls(),
    chips: page.chipControls(),
    granted: page.grantedChips(),
    stations: page.stations().map((s) => s + ":" + page.standing(s)),
    here: page.here(),
    result: page.result(),
    trusted: page.trusted(),
    trustedEmpty: page.trustedEmpty(),
    perms: page.perms().map((p) => p + ":" + page.verdict(p)),
    asked: page.asked(),
    count: page.count(),
    candidates: page.candidates(),
    presented: page.presented(),
    denials: page.denials(),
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
    own: ["who", "checks", "wide"].map((id) => {
      const node = page.root.querySelector('[data-own="' + id + '"]');
      return node ? node.value : "-";
    }),
    phase: page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase")
  });
}

/* ------------------------------------------------------------------ tests */

console.log("\n=== The scanner, before anything is changed =====================");

{
  const page = fresh();
  check("all six claims are on the token",
    page.claims().join(",") === SCAN.claims.map((c) => c.id).join(","),
    page.claims().join(","));
  check("the path has three gates and then the finance service",
    page.stations().join(",") ===
      SCAN.gates.map((g) => g.id).join(",") + "," + SCAN.decision.id,
    page.stations().join(","));
  check("the reporting service's token passes every gate",
    SCAN.gates.every((g) => page.standing(g.id) === "passed"));
  check("so the token rests at the finance service",
    page.here().join(",") === SCAN.decision.id, page.here().join(","));
  check("no claim carries a control on the first step",
    page.optionControls().length === 0 && page.chipControls().length === 0);
  check("the objectives are stated before anything interactive",
    page.hook("objectives").hidden === false);
  check("nothing is selected, and the readout says so",
    page.readoutShown() === false && page.shown("readout-empty").length > 0);
  check("no token chooser and no call to diagnose yet",
    page.tokensShown() === false && page.denialsShown() === false);
  check("nothing is a disabled form control",
    page.disabledControls().length === 0);
}

console.log("\n=== Selecting a claim marks the trusted band too ================");

{
  const page = fresh();
  page.selectClaim("clm-scope");
  check("the matching trusted line is marked",
    page.markedTrusted().join(",") === "clm-scope",
    page.markedTrusted().join(","));
  check("and the readout says what reads it",
    page.readout().indexOf(SCAN.decision.name) !== -1, page.readout());
  page.selectClaim("clm-aud");
  check("selecting the audience claim moves the mark off it",
    page.markedTrusted().length === 0);
  check("and the readout names the gate that reads it",
    page.readout().indexOf("Audience gate") !== -1, page.readout());
}

console.log("\n=== Where a token stops is derived from its claims ==============");

{
  const page = walkTo(fresh(), 2);
  check("the audience claim is editable here and the subject is not",
    page.optionControls().filter((c) => c.indexOf("clm-aud") === 0).length === 2
    && page.optionControls().filter((c) => c.indexOf("clm-sub") === 0)
      .length === 0);

  page.setClaim("clm-aud", "opt-aud-reporting");
  check("a token for another API stops at the audience gate",
    page.standing("gate-audience") === "stopped" &&
    page.here().join(",") === "gate-audience", page.here().join(","));
  check("the two gates before it still passed",
    page.standing("gate-issuer") === "passed" &&
    page.standing("gate-expiry") === "passed");
  check("the finance service was not reached",
    page.standing(SCAN.decision.id) === "unreached");
  check("no claim is trusted, and the band says why",
    page.trusted().length === 0 &&
    page.trustedEmpty().indexOf("did not get past validation") !== -1,
    page.trustedEmpty());
  check("and every action reads not reached",
    page.perms().every((p) => page.verdict(p) === "unreached"));
  check("the count says nothing is open, and why",
    page.open() === 0 && page.count().indexOf("never reached") !== -1,
    page.count());

  page.setClaim("clm-aud", "opt-aud-finance");
  page.setClaim("clm-iss", "opt-iss-partner");
  check("an untrusted issuer stops it one station earlier",
    page.standing("gate-issuer") === "stopped" &&
    page.standing("gate-expiry") === "unreached" &&
    page.standing("gate-audience") === "unreached");
  check("even though the audience claim is correct again",
    page.claimValue("clm-aud") === SCAN.audience);
}

console.log("\n=== Valid, and refused by the finance service ===================");

{
  const page = walkTo(fresh(), 3);
  check("the token asks to approve a payment",
    page.asked() === "perm-approve-payment");
  check("every gate passes",
    SCAN.gates.every((g) => page.standing(g.id) === "passed"));
  check("and the finance service refuses it for a missing scope",
    page.verdict("perm-approve-payment") === "denied" &&
    page.result().indexOf("no scope on this token covers it") !== -1,
    page.result());

  page.toggleChip("clm-scope", "sc-pay-approve");
  check("granting the scope changes the reason, not the answer",
    page.verdict("perm-approve-payment") === "denied" &&
    page.result().indexOf("payment-approver") !== -1, page.result());
  check("and the token is still valid the whole time",
    SCAN.gates.every((g) => page.standing(g.id) === "passed"));

  page.toggleChip("clm-roles", "role-approver");
  check("granting the role allows it",
    page.verdict("perm-approve-payment") === "allowed" &&
    page.outcome() === "allowed", page.result());
  check("with no gate having behaved differently at any point",
    SCAN.gates.every((g) => page.standing(g.id) === "passed"));
  check("and the station for the finance service says allowed in words",
    page.standingWord(SCAN.decision.id) === DATA.COPY.board.allowed);
}

console.log("\n=== One wider scope opens more than one door ====================");

{
  const page = walkTo(fresh(), 4);
  check("the token starts on one scope and opens one action",
    page.open() === 1 && page.verdict("perm-read-invoices") === "allowed");
  page.toggleChip("clm-scope", "sc-inv-all");
  page.toggleChip("clm-scope", "sc-inv-read");
  check("the wide scope opens three",
    page.open() === 3, page.count());
  check("and the two extra ones are the export and the change",
    page.verdict("perm-export-invoices") === "allowed" &&
    page.verdict("perm-edit-invoice") === "allowed");
  check("while nothing under payments or the ledger moves",
    page.verdict("perm-read-payments") === "denied" &&
    page.verdict("perm-approve-payment") === "denied" &&
    page.verdict("perm-close-period") === "denied");
  page.selectPerm("perm-edit-invoice");
  check("and the readout says the action arrived with the family",
    page.readout().indexOf("arrived with the family") !== -1, page.readout());
  page.toggleChip("clm-scope", "sc-inv-all");
  page.toggleChip("clm-scope", "sc-inv-read");
  page.toggleChip("clm-scope", "sc-inv-export");
  check("naming the two wanted scopes opens exactly two",
    page.open() === 2 && page.verdict("perm-edit-invoice") === "denied",
    page.count());
}

console.log("\n=== Thirty verdicts, derived twice ==============================");

/* THE CENTRAL PROPERTY: for every token against every action, what the page
   derives must equal what this file derives from the declaration. */

{
  const page = fresh();
  const wrong = [];
  let checked = 0;
  SCAN.tokens.forEach((tok) => {
    SCAN.permissions.forEach((perm) => {
      checked += 1;
      const theirs = page.root.aplStopKind(tok.id, perm.id);
      const mine = stopsAt(tok) ? "stop-validation"
        : (allows(tok, perm) === "allowed" ? "stop-none" : "stop-application");
      if (theirs !== mine) { wrong.push(tok.id + "/" + perm.id); }
    });
  });
  check("every token-against-action verdict agrees",
    wrong.length === 0 && checked === 30,
    wrong.join(" ; ") + " (" + checked + " checked)");
  check("no token declares where it stops",
    SCAN.tokens.every((t) => t.stops === undefined && t.result === undefined));
  check("one token carries no roles claim at all",
    SCAN.tokens.some((t) => t.roles === null));
  check("a wildcard scope covers a family and nothing outside it",
    page.root.aplCovers("sc-inv-all", "sc-inv-write") === true &&
    page.root.aplCovers("sc-inv-all", "sc-pay-read") === false &&
    page.root.aplCovers("sc-inv-read", "sc-inv-export") === false);
  check("at least one token passes every gate and is still denied something",
    SCAN.tokens.some((t) => !stopsAt(t) &&
      SCAN.permissions.some((p) => allows(t, p) === "denied")));
  check("and every gate is failed by something the activity offers",
    SCAN.gates.every((g) =>
      SCAN.tokens.some((t) => !gateHolds(g, t)) ||
      (SCAN.options[g.reads] || []).length > 1));
}

console.log("\n=== Four tokens, and one nightly job ============================");

{
  const page = walkTo(fresh(), 5);
  check("four tokens are offered, and no hint",
    page.candidates().length === 4 && page.shown("hint") === "");
  check("none of the four has been presented yet",
    page.presented() === null && page.foundLines().length === 0);

  page.present("tok-stale");
  check("the expired one stops at the expiry gate",
    page.presented() === "tok-stale" &&
    page.standing("gate-expiry") === "stopped" && page.open() === 0);
  page.present("tok-portal");
  check("the partner portal token stops at the audience gate instead",
    page.standing("gate-audience") === "stopped" && page.open() === 0);
  page.present("tok-priya");
  check("Priya Shah's token reaches the finance service and opens four",
    page.here().join(",") === SCAN.decision.id && page.open() === 4,
    page.count());
  check("including approving a payment, which is why it is wrong here",
    page.verdict("perm-approve-payment") === "allowed");
  page.present("tok-reader");
  check("the reader token reads invoices and opens nothing else",
    page.open() === 1 && page.verdict("perm-read-invoices") === "allowed" &&
    page.verdict("perm-approve-payment") === "denied");
  check("and it carries no roles claim",
    page.claimValue("clm-roles") === DATA.COPY.board.claimAbsent,
    page.claimValue("clm-roles"));
  check("presenting all four completes the first task",
    page.tasks()[0].done === "yes", JSON.stringify(page.tasks()));
  check("and leaving the right one completes the second",
    page.tasks().every((t) => t.done === "yes"));
  check("the principle is named", page.hook("principle").hidden === false);
  check("every token presented is in the learner's note",
    page.foundLines().length === 4, JSON.stringify(page.foundLines()));
  check("the expired one is recorded as stopped, with nothing open",
    page.foundLines().filter((l) => l.indexOf("Yesterday") !== -1)[0]
      .indexOf("Expiry gate") !== -1);
  check("and Priya Shah's as reaching the service with four actions",
    page.foundLines().filter((l) => l.indexOf("Priya") !== -1)[0]
      .indexOf("Actions allowed: 4") !== -1,
    page.foundLines().filter((l) => l.indexOf("Priya") !== -1)[0]);
}

console.log("\n=== Three calls, told apart =====================================");

{
  const page = walkTo(fresh(), 6);
  check("three calls are asked about", page.denials().length === 3);
  check("and the three answers are three different ones",
    new Set(SCAN.diagnoses.map((d) => {
      const tok = TOKEN[d.token];
      return stopsAt(tok) ? "stop-validation"
        : (allows(tok, PERM[d.permission]) === "allowed"
          ? "stop-none" : "stop-application");
    })).size === 3);

  page.pickStop("dg-portal", "stop-application");
  check("a wrong answer says what that answer would have meant",
    page.denialWhy("dg-portal").indexOf("never asked") !== -1,
    page.denialWhy("dg-portal"));
  page.pickStop("dg-portal", "stop-validation");
  check("and the right one explains the stop",
    page.denialWhy("dg-portal").indexOf("never saw the request") !== -1,
    page.denialWhy("dg-portal"));
  page.pickStop("dg-reader", "stop-application");
  check("the accepted-then-refused call is told apart from it",
    page.denialWhy("dg-reader").indexOf("read the claims") !== -1,
    page.denialWhy("dg-reader"));
  page.pickStop("dg-priya", "stop-none");
  check("and the over-broad token's call was simply allowed",
    page.denialWhy("dg-priya").indexOf("passed validation") !== -1,
    page.denialWhy("dg-priya"));
  check("all three answered completes the task",
    page.tasks().every((t) => t.done === "yes"));
}

console.log("\n=== The worked example is shown, not asked ======================");

{
  const page = walkTo(fresh(), 1);
  check("the worked step asks for nothing",
    page.hook("tasks").hidden === true && page.asking().length === 0);
  check("its control says what pressing it will do",
    page.advanceLabel().indexOf("Present the token") !== -1,
    page.advanceLabel());
  page.advance();
  check("the first move goes all the way through and is allowed",
    page.here().join(",") === SCAN.decision.id &&
    page.verdict("perm-read-invoices") === "allowed");
  check("and it is marked as shown for you",
    page.readout().indexOf("Shown for you") !== -1);
  page.advance();
  check("the second move stops at the expiry gate",
    page.standing("gate-expiry") === "stopped" &&
    page.here().join(",") === "gate-expiry");
  check("and every action goes to not reached",
    page.perms().every((p) => page.verdict(p) === "unreached"));
  check("the principle is named only after both moves",
    page.hook("principle").hidden === false);
  check("and nothing on the worked step went into the learner's note",
    page.hook("found").hidden === true);
}

console.log("\n=== Progressive focus, terms and support ========================");

{
  const page = fresh();
  const seen = [];
  for (let at = 0; at < 8; at += 1) {
    seen.push({
      terms: page.keyTerms().slice(),
      asking: page.asking().slice(),
      hint: page.shown("hint"),
      options: page.optionControls().slice(),
      chips: page.chipControls().slice(),
      tokens: page.tokensShown(),
      denials: page.denialsShown()
    });
    if (at < 7) { step(page, at); }
  }
  const allTerms = seen.reduce((all, s) => all.concat(s.terms), []);
  check("every term is introduced on exactly one step",
    allTerms.length === new Set(allTerms).size, allTerms.join(","));
  check("and all six are introduced somewhere",
    allTerms.length === Object.keys(DATA.COPY.glossary).length,
    allTerms.join(","));
  check("claim controls appear only on the three steps that open them",
    seen.filter((s) => s.options.length || s.chips.length).length === 3 &&
    seen[2].options.length > 0 && seen[3].chips.length > 0 &&
    seen[4].chips.length > 0,
    seen.map((s) => s.options.length + "/" + s.chips.length).join(" "));
  check("and the wide scope is offered only on the step that teaches it",
    seen.filter((s) => s.chips.some((c) => c.indexOf("sc-inv-all") !== -1))
      .length === 1);
  check("the hints are on the two guided steps only",
    seen.filter((s) => s.hint.length > 0).length === 2 &&
    seen[2].hint.length > 0 && seen[3].hint.length > 0);
  check("the token chooser appears on one step and the calls on another",
    seen.filter((s) => s.tokens).length === 1 && seen[5].tokens &&
    seen.filter((s) => s.denials).length === 1 && seen[6].denials);
}

console.log("\n=== The recap, the checks and the note ==========================");

{
  const page = walkTo(fresh(), 7);
  check("the board is gone and the recap is on screen",
    page.hook("board").hidden === true && page.hook("recap").hidden === false);
  check("five retrieval items, in the authored order",
    page.checkIds().join(",") ===
      DATA.COPY.retrieval.items.map((i) => i.id).join(","));
  check("the note is ready only now",
    page.root.querySelector("[data-artefact-export]")
      .getAttribute("data-phase") === "ready");

  const built = page.artefact();
  check("the note carries every token the learner presented",
    built.ready === true &&
    built.markdown.indexOf("Invoice reader token") !== -1 &&
    built.markdown.indexOf("Priya Shah") !== -1);
  check("and says where each stopped and what it opened",
    built.markdown.indexOf("Expiry gate") !== -1 &&
    built.markdown.indexOf("Actions allowed: 4") !== -1);

  page.type("who", "The payments API, called by the settlement job.");
  const after = page.artefact();
  check("a written line reaches the note",
    after.markdown.indexOf("settlement job") !== -1);
  check("and a blank one is dropped",
    after.markdown.indexOf("wider than the job needs") === -1);
  check("the note says no protocol was taught",
    after.markdown.indexOf("sign-in protocol") !== -1);
}

console.log("\n=== Reset ======================================================");

{
  const page = fresh();
  const first = snapshot(page);
  walkTo(page, 7);
  page.type("who", "something");
  page.answer("ret-valid", "ret-valid-b");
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
  walkTo(page, 7);
  page.reset();
  check("and does it a second time", snapshot(page) === first);
  check("the note is not ready again", page.artefact().ready === false);
}

console.log("\n=== Two copies, and no timer ===================================");

{
  const one = makeInstance("apl1", { reducedMotion: false });
  const two = makeInstance("apl2", { reducedMotion: true });
  walkTo(one, 3);
  check("one copy moving does not move the other",
    two.hook("panel-title").textContent === DATA.COPY.states[0].title &&
    one.hook("panel-title").textContent === DATA.COPY.states[3].title);
  const ids = one.root.querySelectorAll("INPUT").map((n) => n.id)
    .filter(Boolean);
  const otherIds = two.root.querySelectorAll("INPUT").map((n) => n.id)
    .filter(Boolean);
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
  check("every announcement is a sentence with something in it",
    page.announcements.length > 10 &&
    page.announcements.every((a) => a.trim().length > 0),
    String(page.announcements.length));
}

console.log("\n" + "=".repeat(64));
console.log(`  ${PASSES} passed, ${FAILURES} failed\n`);
process.exit(FAILURES ? 1 : 0);
