/* =========================================================================
   The guided pathway — a headless run of everything that is not the DOM

       node scripts/test-pathway-run.js

   WHY THIS EXISTS
     The Python tests read the source. They cannot prove that a project
     survives a round trip, that a hostile file is rejected rather than
     merged, that a coherence rule fires on the state that should raise it AND
     stops firing on the state that should clear it, that the pressure profile
     moves for the reason it says it moved, that no connection is routed
     through a system's box, or that a half-built project produces a
     half-built pack rather than an invented one.

     Those are all functions of plain objects, which is exactly why the
     project layer was built with the state model, the rules, the profile, the
     canvas model and the pack in files that touch neither the DOM nor
     storage. This runs them.

   EVERY RULE IS TESTED TWICE
     Once in a state that should raise it, once in a state that should clear
     it. A rule that cannot be cleared is a verdict rather than a finding, and
     the whole coherence layer would be an answer key if one of them were.

   THE GEOMETRY IS CHECKED, NOT ASSUMED
     Every pair of cells is routed at four, two and one columns and tested
     against every system's box.
   ========================================================================= */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const REPO = path.resolve(__dirname, "..");

let PASSES = 0;
let FAILURES = 0;

function check(name, condition, detail) {
  if (condition) {
    PASSES += 1;
  } else {
    FAILURES += 1;
    console.log("  FAIL  " + name + "  " +
      (detail === undefined ? "" : detail));
  }
}

function section(title) {
  console.log("  " + title);
}

/* ---------------------------------------------------------------- loading
   Each component is an IIFE that assigns one global. They are run in one
   shared context, in the order the page loads them, so this exercises the
   same wiring the browser does. There is no DOM: nothing loaded here touches
   one. */

const context = vm.createContext({
  console: console, JSON: JSON, Date: Date, Math: Math, Object: Object,
  Array: Array, String: String, Number: Number, Boolean: Boolean,
  isFinite: isFinite, RegExp: RegExp
});
context.window = context;

[
  "pathway/pathway-data.js",
  "components/project-store.js",
  "components/architecture-canvas.js",
  "components/architecture-coherence.js",
  "components/architecture-profile.js",
  "components/project-pack.js"
].forEach(function (relative) {
  vm.runInContext(fs.readFileSync(path.join(REPO, relative), "utf8"), context,
    { filename: relative });
});

const PATHWAY = context.APL_PATHWAY;
const Store = context.ProjectStore;
const Canvas = context.ArchitectureCanvas;
const Coherence = context.ArchitectureCoherence;
const Profile = context.ArchitectureProfile;
const Pack = context.ProjectPack;

const SCENARIO = PATHWAY.scenario;

/* ---------------------------------------------------------------- helpers */

function blank() {
  return Store.blank(SCENARIO.id);
}

/** A store backed by a plain object, so the local path is exercised too. */
function fakeStorage() {
  const held = {};
  return {
    getItem: function (key) {
      return Object.prototype.hasOwnProperty.call(held, key) ? held[key] : null;
    },
    setItem: function (key, value) { held[key] = String(value); },
    removeItem: function (key) { delete held[key]; },
    "$held": held
  };
}

function ruleIds(state) {
  return Coherence.review(state, PATHWAY).findings.map(function (item) {
    return item.rule;
  });
}

function raises(state, rule) {
  return ruleIds(state).indexOf(rule) >= 0;
}

/** The pair of assertions every rule gets. */
function rulePair(rule, raising, clearing) {
  check(rule + " is raised when it should be", raises(raising, rule),
    "not raised");
  check(rule + " clears when the architecture changes", !raises(clearing, rule),
    "still raised after the change");
}

function dimension(state, id) {
  const found = Profile.profile(state, PATHWAY).dimensions;
  for (let i = 0; i < found.length; i += 1) {
    if (found[i].id === id) { return found[i]; }
  }
  return null;
}

/* =========================================================================
   1. The data the page is handed
   ========================================================================= */

section("pathway data");

check("the stage order is the taxonomy's order, Discovery then Decisions",
  PATHWAY.stages[0].id === "discovery" && PATHWAY.stages[1].id === "decisions",
  PATHWAY.stages.map(function (s) { return s.id; }).join(", "));

check("every stage names a lens that is declared",
  PATHWAY.stages.every(function (stage) {
    return PATHWAY.lenses.some(function (lens) {
      return lens.id === stage.lens;
    });
  }));

check("no stage appears twice",
  new Set(PATHWAY.stages.map(function (s) { return s.id; })).size ===
    PATHWAY.stages.length);

check("every stage lists at least one lab",
  PATHWAY.stages.every(function (stage) { return stage.labs.length > 0; }),
  PATHWAY.stages.filter(function (s) { return !s.labs.length; })
    .map(function (s) { return s.id; }).join(", "));

check("every lab link is relative",
  PATHWAY.stages.every(function (stage) {
    return stage.labs.every(function (lab) {
      return lab.href.indexOf("/") !== 0 && lab.href.indexOf("://") < 0;
    });
  }));

check("every focusLab is one of that stage's own labs",
  PATHWAY.stages.every(function (stage) {
    if (!stage.focusLab) { return true; }
    return stage.labs.some(function (lab) { return lab.slug === stage.focusLab; });
  }));

check("the Studio is configured and reachable from the data",
  Boolean(PATHWAY.studio && PATHWAY.studio.packSections.length &&
    PATHWAY.studio.sections.length));

check("every layout cell names a system the estate declares",
  Object.keys(SCENARIO.layout.cells).every(function (id) {
    return PATHWAY.estate.systems.some(function (system) {
      return system.id === id;
    });
  }));

/* =========================================================================
   2. The project store
   ========================================================================= */

section("project store");

(function () {
  const store = Store.open({ scenarioId: SCENARIO.id, storage: fakeStorage() });
  check("a default project is created", store.mode === "local" &&
    store.state().discovery.problemStatement === "");

  store.update(function (project) {
    project.discovery.problemStatement = "Order capture stops with the warehouse.";
    project.discovery.drivers.push("drv-capture-continues");
  });

  const reopened = Store.open({ scenarioId: SCENARIO.id, storage: null });
  check("a fresh store does not see another store's project",
    reopened.state().discovery.problemStatement === "");

  const exported = store.exportJSON();
  store.reset();
  check("reset returns the deterministic blank",
    JSON.stringify(store.state()) ===
      JSON.stringify(Object.assign(blank(), { savedAt: store.state().savedAt })));

  const back = store.importJSON(exported);
  check("a valid project imports", back.ok, back.reason);
  check("the round trip is lossless",
    store.state().discovery.problemStatement ===
      "Order capture stops with the warehouse." &&
    store.state().discovery.drivers[0] === "drv-capture-continues");
})();

(function () {
  const storage = fakeStorage();
  const store = Store.open({ scenarioId: SCENARIO.id, storage: storage });
  store.update(function (project) {
    project.project.title = "Contoso order capture";
  });
  const again = Store.open({ scenarioId: SCENARIO.id, storage: storage });
  again.load();
  check("a project survives being reloaded from storage",
    again.state().project.title === "Contoso order capture");
})();

(function () {
  const store = Store.open({ scenarioId: SCENARIO.id, storage: fakeStorage() });
  check("junk is refused", store.importJSON("not json").code === "json");
  check("a document with no version is refused",
    store.importJSON('{"scenarioId":"retail-guided"}').code === "shape");
  check("a future schema is refused rather than half-read",
    store.importJSON('{"schemaVersion":99,"scenarioId":"retail-guided"}')
      .code === "future");
  check("another scenario's project is refused",
    store.importJSON('{"schemaVersion":1,"scenarioId":"something-else"}')
      .code === "scenario");
  check("a refused import leaves the project alone",
    store.state().discovery.problemStatement === "");

  const hostile = Store.validate({
    schemaVersion: 1,
    scenarioId: SCENARIO.id,
    __proto__: { polluted: true },
    evil: "payload",
    decisions: [{ questionId: "dq-order-acceptance", rationale: "x" },
      "not an object", { noQuestion: true }],
    identity: { zones: { "sys-orders": "../../etc", "bad key!": "zone-contoso" } }
  }, SCENARIO.id);
  check("an unknown key does not survive validation",
    hostile.ok && hostile.state.evil === undefined);
  check("a malformed list entry is dropped, not kept",
    hostile.state.decisions.length === 1);
  check("an id that is not an id is dropped",
    Object.keys(hostile.state.identity.zones).length === 0);
})();

(function () {
  const storage = fakeStorage();
  const store = Store.open({ scenarioId: SCENARIO.id, storage: storage });
  store.update(function (project) { project.project.title = "kept"; });
  const key = Object.keys(storage.$held)[0];
  storage.$held[key] = "{ this is not json";
  const reopened = Store.open({ scenarioId: SCENARIO.id, storage: storage });
  const result = reopened.load();
  check("an unreadable stored project is reported, not thrown",
    result.code === "corrupt");
  check("an unreadable stored project is kept so it can be exported",
    reopened.isBlocked() && reopened.exportBlocked() === "{ this is not json");
})();

(function () {
  /* Storage that throws on write, which is what a private window does. */
  const hostile = {
    getItem: function () { return null; },
    setItem: function () { throw new Error("QuotaExceededError"); },
    removeItem: function () {}
  };
  const store = Store.open({ scenarioId: SCENARIO.id, storage: hostile });
  store.update(function (project) { project.project.title = "still works"; });
  check("a storage failure does not lose the project from the page",
    store.state().project.title === "still works");
  check("a storage failure is explained", store.notice().length > 0);

  const sessionOnly = Store.open({ scenarioId: SCENARIO.id, storage: null });
  check("session-only mode is reported as such", sessionOnly.mode === "session");
  sessionOnly.update(function (project) { project.project.title = "held"; });
  check("session-only mode still works",
    sessionOnly.state().project.title === "held");
})();

(function () {
  check("control characters are stripped from text",
    Store.text("a b c") === "abc");
  check("text is capped", Store.line("x".repeat(9000)).length ===
    Store.LIMITS.line);
  check("a path is not an id", Store.id("../../etc/passwd") === "");
  check("a real id survives", Store.id("sys-orders") === "sys-orders");
})();

/* =========================================================================
   3. The coherence rules
   ========================================================================= */

section("coherence rules");

/* --- Discovery ---------------------------------------------------------- */

(function () {
  const raising = blank();
  const clearing = blank();
  clearing.discovery.problemStatement = "Orders are refused when the warehouse " +
    "is unavailable.";
  rulePair("problem-statement", raising, clearing);
  check("a stated problem is reported as sound",
    raises(clearing, "problem-stated"));

  const withDrivers = blank();
  withDrivers.discovery.drivers.push("drv-capture-continues");
  rulePair("drivers-recorded", blank(), withDrivers);
  check("kept drivers are reported as sound", raises(withDrivers, "drivers-kept"));

  const own = blank();
  own.discovery.ownDrivers.push({ id: "own-1", text: "It must feel fast." });
  rulePair("driver-without-evidence", own, blank());

  const mechanism = blank();
  mechanism.discovery.drivers.push("drv-microservices");
  rulePair("mechanism-as-driver", mechanism, blank());

  const contradiction = blank();
  contradiction.discovery.assumptions.push("asm-realtime-stock");
  contradiction.discovery.constraints.push("con-warehouse-file-only");
  const resolved = blank();
  resolved.discovery.constraints.push("con-warehouse-file-only");
  rulePair("assumption-contradicted", contradiction, resolved);
})();

/* --- Decisions ---------------------------------------------------------- */

(function () {
  const decided = blank();
  decided.decisions.push({
    id: "dec-1", questionId: "dq-order-acceptance",
    selectedOption: "opt-accept-independently",
    rationale: "Capture matters more than a rare refund.",
    tradeoff: "Some accepted orders will need a refund.",
    revisitTrigger: "The refund rate rises.", driverRefs: [], status: "accepted"
  });
  rulePair("decision-recorded", blank(), decided);

  const noReason = blank();
  noReason.decisions.push({
    id: "dec-1", questionId: "dq-order-acceptance",
    selectedOption: "opt-accept-independently", rationale: "", tradeoff: "",
    revisitTrigger: "", driverRefs: [], status: "proposed"
  });
  rulePair("decision-missing-rationale", noReason, decided);
  rulePair("decision-missing-trigger", noReason, decided);
  check("a complete decision is reported as sound",
    raises(decided, "decision-complete"));

  /* Choosing an option that works against a driver you kept is a review
     until the cost is named, and sound once it is. */
  const costly = blank();
  costly.discovery.drivers.push("drv-no-routine-refunds");
  costly.decisions.push({
    id: "dec-1", questionId: "dq-order-acceptance",
    selectedOption: "opt-accept-independently", rationale: "Capture first.",
    tradeoff: "", revisitTrigger: "The refund rate rises.", driverRefs: [],
    status: "accepted"
  });
  const named = JSON.parse(JSON.stringify(costly));
  named.decisions[0].tradeoff = "We accept some refunds.";
  rulePair("decision-costs-driver", costly, named);
  check("naming the cost is reported as sound",
    raises(named, "decision-cost-named"));
})();

/* --- Systems ------------------------------------------------------------ */

(function () {
  const complete = blank();
  SCENARIO.capabilities.forEach(function (capability) {
    complete.systems.responsibilities[capability.id] =
      capability.estateAuthority || capability.candidates[0];
  });
  rulePair("responsibility-gap", blank(), complete);
  check("a complete responsibility map is reported as sound",
    raises(complete, "responsibilities-complete"));

  const moved = JSON.parse(JSON.stringify(complete));
  moved.systems.responsibilities["cap-order-status"] = "sys-warehouse";
  rulePair("responsibility-differs-from-estate", moved, complete);
})();

/* --- Integration -------------------------------------------------------- */

function wire(overrides) {
  return Object.assign({
    id: "int-1", from: "sys-orders", to: "sys-warehouse", style: "sync",
    contractOwner: "sys-orders", onUnavailable: "on-hold", note: ""
  }, overrides || {});
}

(function () {
  const waiting = blank();
  waiting.discovery.drivers.push("drv-capture-continues");
  waiting.integration.interfaces.push(wire());

  const loosened = JSON.parse(JSON.stringify(waiting));
  loosened.integration.interfaces[0].style = "batch";
  rulePair("driver-vs-sync-dependency", waiting, loosened);

  /* The other way out of the same tension: drop the driver. Both are real
     answers, and the finding has to clear for either. */
  const droppedDriver = JSON.parse(JSON.stringify(waiting));
  droppedDriver.discovery.drivers = [];
  check("driver-vs-sync-dependency also clears by revising the driver",
    !raises(droppedDriver, "driver-vs-sync-dependency"));

  const contradicted = blank();
  contradicted.decisions.push({
    id: "dec-1", questionId: "dq-order-acceptance",
    selectedOption: "opt-accept-independently", rationale: "x", tradeoff: "",
    revisitTrigger: "y", driverRefs: [], status: "accepted"
  });
  contradicted.integration.interfaces.push(wire());
  const agreeing = JSON.parse(JSON.stringify(contradicted));
  agreeing.integration.interfaces[0].style = "batch";
  rulePair("decision-vs-sync-dependency", contradicted, agreeing);

  rulePair("interface-beyond-receiver", waiting, loosened);

  const silent = blank();
  silent.integration.interfaces.push(wire({ onUnavailable: "", style: "batch" }));
  const spoken = blank();
  spoken.integration.interfaces.push(wire({ style: "batch" }));
  rulePair("interface-no-failure-behaviour", silent, spoken);

  const ownerless = blank();
  ownerless.integration.interfaces.push(
    wire({ contractOwner: "", style: "batch" }));
  rulePair("contract-owner-unstated", ownerless, spoken);

  const chain = blank();
  chain.integration.interfaces = [
    wire({ id: "int-1", to: "sys-pay" }),
    wire({ id: "int-2", to: "sys-crm" }),
    wire({ id: "int-3", to: "sys-erp" })
  ];
  const shortened = JSON.parse(JSON.stringify(chain));
  shortened.integration.interfaces[2].style = "async";
  rulePair("sync-chain-on-acceptance-path", chain, shortened);
})();

/* --- Identity ----------------------------------------------------------- */

(function () {
  const crossing = blank();
  crossing.integration.interfaces.push(
    wire({ id: "int-pay", from: "sys-web", to: "sys-pay", style: "sync" }));

  const guarded = JSON.parse(JSON.stringify(crossing));
  guarded.identity.crossings["int-pay"] = "ctl-token";
  rulePair("unprotected-crossing", crossing, guarded);
  check("a protected crossing is reported as sound",
    raises(guarded, "crossing-protected"));

  const networkOnly = JSON.parse(JSON.stringify(crossing));
  networkOnly.identity.crossings["int-pay"] = "ctl-network";
  rulePair("crossing-network-only", networkOnly, guarded);

  check("the external payment boundary is reported as sound",
    raises(blank(), "external-boundary"));

  const moved = blank();
  moved.identity.zones["sys-pay"] = "zone-contoso";
  check("moving the payment provider inside removes that finding",
    !raises(moved, "external-boundary"));
})();

/* --- Data --------------------------------------------------------------- */

function authority(overrides) {
  return Object.assign({
    id: "auth-order-status", valueId: "val-order-status",
    authority: "sys-orders", writers: ["sys-orders"], readers: [],
    freshness: "fresh-immediate"
  }, overrides || {});
}

(function () {
  const settled = blank();
  settled.data.authorities.push(authority());
  check("one authority and one writer is reported as sound",
    raises(settled, "authority-clear"));

  const contested = blank();
  contested.data.authorities.push(
    authority({ writers: ["sys-orders", "sys-warehouse"] }));
  rulePair("two-writers-one-value", contested, settled);

  const split = blank();
  split.systems.responsibilities["cap-order-status"] = "sys-warehouse";
  split.data.authorities.push(authority());
  const aligned = blank();
  aligned.systems.responsibilities["cap-order-status"] = "sys-orders";
  aligned.data.authorities.push(authority());
  rulePair("authority-vs-responsibility", split, aligned);

  const vague = blank();
  vague.data.authorities.push(authority({ freshness: "fresh-unstated" }));
  rulePair("freshness-unstated", vague, settled);

  const stale = blank();
  stale.discovery.drivers.push("drv-store-sees-order");
  stale.data.authorities.push(authority({ freshness: "fresh-overnight" }));
  const refreshed = JSON.parse(JSON.stringify(stale));
  refreshed.data.authorities[0].freshness = "fresh-minutes";
  rulePair("freshness-too-old", stale, refreshed);
})();

/* --- Runtime ------------------------------------------------------------ */

(function () {
  const wrongRuntime = blank();
  wrongRuntime.runtime.placements["cmp-file-exchange"] = "rt-browser";
  const rightRuntime = blank();
  rightRuntime.runtime.placements["cmp-file-exchange"] = "rt-scheduled-host";
  rulePair("placement-needs-session", wrongRuntime, rightRuntime);

  const unreached = blank();
  unreached.runtime.placements["cmp-order-api"] = "rt-web-farm";
  const reached = JSON.parse(JSON.stringify(unreached));
  reached.runtime.reachability["cmp-order-api"] = "zone-customer";
  rulePair("reachability-unstated", unreached, reached);

  const unreachable = JSON.parse(JSON.stringify(reached));
  unreachable.runtime.placements["cmp-order-api"] = "rt-single-vm";
  rulePair("reachability-unreachable", unreachable, reached);

  const single = blank();
  single.discovery.drivers.push("drv-capture-continues");
  single.runtime.placements["cmp-order-api"] = "rt-single-vm";
  single.runtime.reachability["cmp-order-api"] = "zone-contoso";
  const spread = JSON.parse(JSON.stringify(single));
  spread.runtime.placements["cmp-order-api"] = "rt-container-pool";
  spread.runtime.reachability["cmp-order-api"] = "zone-customer";
  rulePair("availability-vs-single-location", single, spread);
})();

/* --- Platforms ---------------------------------------------------------- */

(function () {
  const stretched = blank();
  stretched.platforms.placements["preq-pricing-rules"] = "seam-extension";
  const beside = blank();
  beside.platforms.placements["preq-pricing-rules"] = "seam-beside";
  rulePair("platform-beyond-seam", stretched, beside);

  const complete = blank();
  SCENARIO.platform.requirements.forEach(function (requirement) {
    complete.platforms.placements[requirement.id] = "seam-beside";
  });
  check("a completed platform assessment is reported as sound",
    raises(complete, "platform-fit-complete"));
})();

/* --- Reliability -------------------------------------------------------- */

(function () {
  const planned = blank();
  SCENARIO.failureScenarios.forEach(function (failure) {
    planned.reliability.responses.push({
      id: "resp-" + failure.id, scenarioId: failure.id,
      effect: "resp-degrades", fallback: "Hold the work and catch up.",
      monitoring: "An alert to the on-call engineer."
    });
  });
  rulePair("degradation-unplanned", blank(), planned);
  check("a planned, watched response is reported as sound",
    raises(planned, "degradation-planned"));

  const unwatched = JSON.parse(JSON.stringify(planned));
  unwatched.reliability.responses[0].monitoring = "";
  rulePair("monitoring-unstated", unwatched, planned);

  const stops = JSON.parse(JSON.stringify(planned));
  stops.discovery.drivers.push("drv-capture-continues");
  stops.reliability.responses[0].effect = "resp-stops";
  const continues = JSON.parse(JSON.stringify(stops));
  continues.reliability.responses[0].effect = "resp-degrades";
  rulePair("capture-stops-under-failure", stops, continues);
})();

/* --- Evolution ---------------------------------------------------------- */

(function () {
  const outOfOrder = blank();
  outOfOrder.evolution.waves["chg-retire-old-interface"] = "wave-now";
  outOfOrder.evolution.waves["chg-replace-sync"] = "wave-next";
  const inOrder = blank();
  inOrder.evolution.waves["chg-replace-sync"] = "wave-now";
  inOrder.evolution.waves["chg-retire-old-interface"] = "wave-next";
  rulePair("evolution-sequence", outOfOrder, inOrder);
})();

/* --- Properties of the whole layer -------------------------------------- */

section("coherence properties");

(function () {
  const state = blank();
  state.discovery.drivers.push("drv-capture-continues");
  state.integration.interfaces.push(wire());

  const once = JSON.stringify(Coherence.review(state, PATHWAY).findings);
  const twice = JSON.stringify(Coherence.review(state, PATHWAY).findings);
  check("the same project produces the same findings, in the same order",
    once === twice);

  const review = Coherence.review(state, PATHWAY);
  check("nothing is scored",
    review.counts !== undefined && review.total === undefined &&
      review.score === undefined);
  check("every finding names a severity that exists",
    review.findings.every(function (item) {
      return Coherence.SEVERITIES.indexOf(item.severity) >= 0;
    }));
  check("every finding names a stage a learner can go to",
    review.findings.every(function (item) {
      return item.stage === "studio" || PATHWAY.stages.some(function (stage) {
        return stage.id === item.stage;
      });
    }));
  check("no finding says a choice is wrong",
    review.findings.every(function (item) {
      return !/\bwrong\b|\bincorrect\b|\bmistake\b/i.test(
        item.title + " " + item.detail);
    }));
  check("every tension explains what it rests on",
    review.findings.filter(function (item) {
      return item.severity === "tension";
    }).every(function (item) {
      return item.because.filter(Boolean).length > 0 && item.question.length > 0;
    }));
  check("finding ids are unique",
    new Set(review.findings.map(function (f) { return f.id; })).size ===
      review.findings.length);

  check("a blank project raises no tension at all",
    Coherence.review(blank(), PATHWAY).counts.tension === 0);

  const blankChanges = Coherence.review(blank(), PATHWAY).changes;
  check("the evolution cards are generated from the findings",
    review.changes.length > blankChanges.length,
    JSON.stringify(review.changes.map(function (c) { return c.id; })));
  check("every evolution card traces to a finding the project actually raised",
    review.changes.every(function (change) {
      return change.fromFinding === undefined || change.fromFinding === null ||
        review.findings.some(function (item) {
          return item.rule === change.fromFinding && item.severity !== "good";
        });
    }));
})();

/* =========================================================================
   3b. Running a failure against the architecture
   ========================================================================= */

section("failure propagation");

(function () {
  const chain = blank();
  /* Neither caller has said what it does without the far end, which is the
     state a connection starts in. */
  chain.integration.interfaces = [
    wire({ id: "int-orders-wh", from: "sys-orders", to: "sys-warehouse",
      onUnavailable: "" }),
    wire({ id: "int-web-orders", from: "sys-web", to: "sys-orders",
      onUnavailable: "" })
  ];

  const stopped = Coherence.stress(chain, PATHWAY, ["sys-warehouse"]).sort();
  check("unavailability travels backwards along connections that wait",
    stopped.join(",") === "sys-orders,sys-warehouse,sys-web", stopped.join(","));

  const held = JSON.parse(JSON.stringify(chain));
  held.integration.interfaces[1].onUnavailable = "on-hold";
  const shorter = Coherence.stress(held, PATHWAY, ["sys-warehouse"]).sort();
  check("and stops at a caller that says what it does without the far end",
    shorter.join(",") === "sys-orders,sys-warehouse", shorter.join(","));

  const loose = JSON.parse(JSON.stringify(chain));
  loose.integration.interfaces[0].style = "batch";
  check("a connection whose caller does not wait propagates nothing",
    Coherence.stress(loose, PATHWAY, ["sys-warehouse"]).join(",") ===
      "sys-warehouse");

  check("a failure that touches nothing connected stops nothing",
    Coherence.stress(chain, PATHWAY, ["sys-itsm"]).join(",") === "sys-itsm");

  check("nothing connected at all means nothing to stop",
    Coherence.stress(blank(), PATHWAY, ["sys-warehouse"]).join(",") ===
      "sys-warehouse");

  const owned = JSON.parse(JSON.stringify(chain));
  owned.systems.responsibilities["cap-accept-order"] = "sys-orders";
  owned.systems.responsibilities["cap-take-payment"] = "sys-pay";
  const lost = Coherence.responsibilitiesLost(owned, PATHWAY, stopped);
  check("the responsibilities that stop are the ones on a stopped system",
    lost.length === 1 && lost[0] === "Accepting a customer order",
    JSON.stringify(lost));
  check("and an architecture with no owners recorded says it loses nothing",
    Coherence.responsibilitiesLost(chain, PATHWAY, stopped).length === 0);
})();

/* =========================================================================
   4. The pressure profile
   ========================================================================= */

section("pressure profile");

(function () {
  const empty = Profile.profile(blank(), PATHWAY);
  check("an empty project has nothing recorded", !empty.anyRecorded);
  check("every dimension is named and explained",
    empty.dimensions.every(function (item) {
      return item.label && item.meaning && item.levelLabel;
    }));

  const waiting = blank();
  waiting.integration.interfaces.push(wire());
  const before = dimension(blank(), "failure-propagation");
  const after = dimension(waiting, "failure-propagation");
  check("a synchronous connection raises failure propagation",
    after.level > before.level);
  check("and says which choice raised it",
    after.raisedBy.length > 0 &&
      after.raisedBy[0].indexOf("Warehouse management") >= 0,
    JSON.stringify(after.raisedBy));

  const loose = JSON.parse(JSON.stringify(waiting));
  loose.integration.interfaces[0].style = "async";
  check("loosening it lowers the pressure again",
    dimension(loose, "failure-propagation").level < after.level);

  check("nothing is a percentage",
    Profile.profile(waiting, PATHWAY).dimensions.every(function (item) {
      return item.level >= 0 && item.level <= item.steps &&
        item.level === Math.round(item.level);
    }));

  check("there is no total", Profile.profile(waiting, PATHWAY).total ===
    undefined);

  const described = Profile.describe(Profile.profile(waiting, PATHWAY));
  check("the text equivalent names every dimension",
    Profile.DIMENSIONS.every(function (item) {
      return described.indexOf(item.label) >= 0;
    }));
  check("the text equivalent carries the reasons",
    described.indexOf("raised by:") >= 0);

  const stale = blank();
  stale.data.authorities.push(authority({ freshness: "fresh-overnight" }));
  check("a day-old copy raises consistency pressure",
    dimension(stale, "consistency-pressure").level >
      dimension(blank(), "consistency-pressure").level);

  const shared = blank();
  shared.decisions.push({
    id: "dec-2", questionId: "dq-shared-database",
    selectedOption: "opt-share-database", rationale: "x", tradeoff: "",
    revisitTrigger: "y", driverRefs: [], status: "accepted"
  });
  check("sharing a database raises change friction",
    dimension(shared, "change-friction").level >
      dimension(blank(), "change-friction").level);
})();

/* =========================================================================
   5. The canvas
   ========================================================================= */

section("architecture canvas");

(function () {
  const geometry = Canvas.geometry;
  let routed = 0;
  let problems = 0;

  [4, 2, 1].forEach(function (columns) {
    const count = Object.keys(SCENARIO.layout.cells).length;
    const cells = [];
    for (let i = 0; i < count; i += 1) {
      cells.push(columns >= SCENARIO.layout.columns
        ? SCENARIO.layout.cells[Object.keys(SCENARIO.layout.cells)[i]]
        : [i % columns, Math.floor(i / columns)]);
    }
    const boxes = cells.map(geometry.box);
    for (let i = 0; i < cells.length; i += 1) {
      for (let j = 0; j < cells.length; j += 1) {
        if (i === j) { continue; }
        const points = geometry.route(cells[i], cells[j], columns);
        routed += 1;
        for (let s = 0; s + 1 < points.length; s += 1) {
          const p = points[s];
          const q = points[s + 1];
          if (p.x !== q.x && p.y !== q.y) { problems += 1; }
          for (let b = 0; b < boxes.length; b += 1) {
            if (b === i || b === j) { continue; }
            if (geometry.segmentHitsBox(p, q, boxes[b])) { problems += 1; }
          }
        }
      }
    }
  });
  check("no connection is diagonal or crosses a system, at any column count",
    problems === 0, problems + " problems in " + routed + " routes");
})();

(function () {
  const state = blank();
  state.discovery.problemStatement = "Orders are refused during the window.";
  state.systems.responsibilities["cap-accept-order"] = "sys-orders";
  state.integration.interfaces.push(wire());

  const cells = SCENARIO.layout.cells;
  PATHWAY.lenses.forEach(function (lens) {
    const view = Canvas.model(lens.id, state, PATHWAY);
    check(lens.id + " lens keeps every system in its declared cell",
      view.nodes.every(function (node) {
        return node.cell === cells[node.id];
      }));
    const described = Canvas.describe(view);
    check(lens.id + " lens has a text equivalent",
      typeof described.summary === "string" && described.summary.length > 0);
    check(lens.id + " lens names every drawn system in the readout",
      described.rows.length === view.nodes.length);
  });

  const before = Canvas.describe(Canvas.model("integration", blank(), PATHWAY));
  const after = Canvas.describe(Canvas.model("integration", state, PATHWAY));
  check("the integration readout changes when a connection is drawn",
    before.connections.length === 0 && after.connections.length === 1);
  check("the readout says whether the caller waits",
    after.connections[0].indexOf("waits") >= 0, after.connections[0]);

  const systems = Canvas.describe(Canvas.model("systems", state, PATHWAY));
  check("the systems readout carries the responsibility that was assigned",
    systems.rows.some(function (row) {
      return row.detail.indexOf("Accepting a customer order") >= 0;
    }));
})();

/* =========================================================================
   6. The Architecture Design Pack
   ========================================================================= */

section("architecture design pack");

(function () {
  const empty = Pack.build(blank(), PATHWAY, {});
  check("an empty project produces every section",
    empty.sections.length === PATHWAY.studio.packSections.length);
  /* Only the context view, which is the estate as given rather than
     anything the learner decided. Everything that reports a choice is
     undeveloped, which is what it should say. */
  check("and develops only the given context",
    empty.sections.filter(function (item) { return item.developed; })
      .map(function (item) { return item.id; }).join(",") === "context");
  check("an undeveloped section says so, rather than disappearing",
    empty.markdown.indexOf(Pack.NOT_DEVELOPED) >= 0);
  check("nothing is invented to fill it",
    empty.markdown.indexOf("Contoso Retail's order service is") < 0);

  const partial = blank();
  partial.discovery.problemStatement =
    "Order capture stops whenever warehouse management does.";
  partial.discovery.drivers.push("drv-capture-continues");
  partial.systems.responsibilities["cap-accept-order"] = "sys-orders";
  const half = Pack.build(partial, PATHWAY, {});
  check("a partial project produces a partial pack",
    half.developed > 0 && half.developed < half.total);
  check("the pack carries the learner's own problem statement",
    half.markdown.indexOf("Order capture stops whenever warehouse " +
      "management does.") >= 0);
  check("the pack says which sections are still undeveloped",
    half.markdown.indexOf(Pack.NOT_DEVELOPED) >= 0);

  /* Learner text is carried as text. Nothing in this pipeline builds HTML,
     and the check is that the characters survive rather than being escaped
     into something else or executed. */
  const typed = blank();
  typed.discovery.problemStatement =
    Store.text("<script>alert(1)</script> & a < b", 700);
  const escaped = Pack.build(typed, PATHWAY, {});
  check("learner text reaches the pack as text",
    escaped.markdown.indexOf("<script>alert(1)</script> & a < b") >= 0);
  check("the pack is a string, never a DOM fragment",
    typeof escaped.markdown === "string");

  const full = blank();
  full.discovery.problemStatement = "Capture must survive the window.";
  full.discovery.drivers.push("drv-capture-continues");
  full.discovery.outcomes.push("out-no-order-refused");
  full.discovery.constraints.push("con-warehouse-file-only");
  full.discovery.assumptions.push("asm-realtime-stock");
  full.discovery.openQuestions.push("oq-fail-rate");
  full.decisions.push({
    id: "dec-1", questionId: "dq-order-acceptance",
    selectedOption: "opt-accept-independently", rationale: "Capture first.",
    tradeoff: "Some refunds.", revisitTrigger: "Refund rate rises.",
    driverRefs: ["drv-capture-continues"], status: "accepted"
  });
  SCENARIO.capabilities.forEach(function (capability) {
    full.systems.responsibilities[capability.id] =
      capability.estateAuthority || capability.candidates[0];
  });
  full.systems.confirmedDependencies.push("dep-web-orders");
  full.integration.interfaces.push(wire({ style: "batch" }));
  full.identity.actors.push("act-customer");
  full.identity.crossings["int-1"] = "ctl-token";
  full.data.authorities.push(authority());
  full.runtime.placements["cmp-order-api"] = "rt-container-pool";
  full.runtime.reachability["cmp-order-api"] = "zone-customer";
  SCENARIO.platform.requirements.forEach(function (requirement) {
    full.platforms.placements[requirement.id] = "seam-beside";
  });
  SCENARIO.failureScenarios.forEach(function (failure) {
    full.reliability.responses.push({
      id: "resp-" + failure.id, scenarioId: failure.id,
      effect: "resp-degrades", fallback: "Hold and catch up.",
      monitoring: "Alert."
    });
  });
  full.evolution.waves["chg-replace-sync"] = "wave-now";

  const derived = {
    review: Coherence.review(full, PATHWAY),
    profile: Profile.profile(full, PATHWAY)
  };
  const complete = Pack.build(full, PATHWAY, derived);
  check("a worked project develops every section",
    complete.developed === complete.total,
    complete.sections.filter(function (item) { return !item.developed; })
      .map(function (item) { return item.id; }).join(", "));
  check("the complete pack no longer says anything is undeveloped",
    complete.markdown.indexOf(Pack.NOT_DEVELOPED) < 0);
  check("the pack is honest about being a teaching exercise",
    complete.markdown.indexOf("fictional") >= 0);
  check("the profile section refuses to be read as a measurement",
    complete.markdown.indexOf("not a measurement") >= 0);
  check("every declared section appears in the document, in order",
    PATHWAY.studio.packSections.every(function (section, index) {
      return complete.markdown.indexOf("## " + (index + 1) + ". " +
        section.title) >= 0;
    }));
})();

/* ------------------------------------------------------------------------ */

console.log("  " + PASSES + " passed, " + FAILURES + " failed");
process.exit(FAILURES ? 1 : 0);
