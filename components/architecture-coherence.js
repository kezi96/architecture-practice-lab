/* =========================================================================
   Architecture Practice Lab — architecture coherence
   -------------------------------------------------------------------------
   Reads the learner's cumulative project and reports where it hangs together
   and where it does not. This is the component that makes an earlier choice
   matter later.

   WHAT IT IS NOT

     It is not a marker. There is no score, no grade, no percentage and no
     "architecture quality" number, and there never will be — a single figure
     over a set of judgement calls would teach that architecture has a right
     answer, which is the opposite of the thing being taught.

     It is not an answer key either. Every rule below is grounded in two
     things the learner themselves put into the project: a driver they kept
     and a connection they drew, an authority they named and a writer they
     allowed. A finding says which two, and asks a question. The learner
     resolves it by changing either one — including by dropping the earlier
     driver, which is a legitimate answer and is offered as one.

   THREE SEVERITIES, AND WHAT THEY MEAN

     good      Two choices agree, and it is worth knowing that they do.
     review    Something is unstated, or a cost has been taken without being
               named. Not wrong. Worth a look.
     tension   Two recorded choices pull against each other. Something has to
               give, and the architecture does not currently say what.

     No rule produces "wrong". Where the model genuinely cannot tell — and
     that is most of the interesting cases — it says what it can see and asks
     what the learner intends.

   EVERY RULE IS DETERMINISTIC AND INSPECTABLE
     Same state, same scenario, same findings, in the same order. Each rule
     declares the stages it draws on, so the Studio can offer a jump back to
     the one that would resolve it. scripts/test-pathway-run.js exercises
     each rule twice — once in the state that should raise it, once in the
     state that should clear it — because a rule that cannot be cleared is a
     verdict rather than a finding.

   NOTHING HERE IS A LAW OF ARCHITECTURE
     Every rule is a consequence of the fictional Contoso scenario plus the
     teaching model. "Warehouse management exchanges files" is a fact about
     one invented estate. A rule that read as a universal claim would be a
     defect, so each finding names the scenario fact it rests on.

   ES5 and a global. No DOM, no storage, no network: it is a function of two
   plain objects, which is what lets it be tested in node.
   ========================================================================= */

(function (global) {
  "use strict";

  var SEVERITIES = ["tension", "review", "good"];

  var SEVERITY_LABEL = {
    good: "Sound",
    review: "Worth reviewing",
    tension: "Tension"
  };

  /* -----------------------------------------------------------------------
     Learner-facing sentences
     -----------------------------------------------------------------------
     Every finding's words live here, away from the logic that decides
     whether to raise it. A title is a noun phrase; a detail says what was
     seen; a question is what to reconsider. None of them says "wrong".
     --------------------------------------------------------------------- */

  var COPY = {
    problemStated: {
      title: "The problem is written down",
      detail: "There is a problem statement, so later decisions have " +
        "something to be judged against."
    },
    problemMissing: {
      title: "No problem statement yet",
      detail: "Nothing records what Contoso is actually trying to achieve, " +
        "so no decision below can be said to serve it.",
      question: "What is the problem, in one or two sentences, without the " +
        "solution in it?"
    },
    driversKept: {
      title: "Drivers are recorded",
      detail: function (count) {
        return count + " architectural driver" + (count === 1 ? "" : "s") +
          " will be used to judge the choices that follow.";
      }
    },
    driversMissing: {
      title: "No architectural drivers kept",
      detail: "Without a driver, nothing later can conflict with anything " +
        "earlier, and every option looks equally good.",
      question: "Which of the statements in the evidence should the " +
        "architecture actually be judged against?"
    },
    driverNoEvidence: {
      title: "A driver with nothing behind it",
      detail: "This driver was written rather than drawn from the evidence. " +
        "That is allowed, and it will be harder to defend.",
      question: "Which statement, from whom, supports it?"
    },
    mechanismAsDriver: {
      title: "A mechanism is being carried as a driver",
      detail: "It names how something would be built, not what the " +
        "architecture has to achieve, so nothing can be judged against it.",
      question: "What outcome was this mechanism chosen to deliver? That is " +
        "the driver."
    },
    assumptionContradicted: {
      title: "An assumption a constraint contradicts",
      detail: "One statement is being treated as settled, and another " +
        "recorded statement points the other way.",
      question: "Which of the two is right, and who would you ask?"
    },
    decisionMissing: {
      title: "The central choice is not recorded",
      detail: "The request contains a decision that has not been made " +
        "explicitly, so it will be made by whoever writes the code first.",
      question: "Should accepting an order depend on the warehouse being " +
        "available?"
    },
    decisionNoRationale: {
      title: "A decision without its reasoning",
      detail: "The choice is recorded and the reason is not, so nobody " +
        "arriving later can tell whether it still holds.",
      question: "Why this option, and what would have to change for the " +
        "other one to be better?"
    },
    decisionNoTrigger: {
      title: "A decision with no revisit trigger",
      detail: "Nothing says what would reopen this, so it will be treated " +
        "as permanent by default.",
      question: "What would you need to see to look at this again?"
    },
    decisionCostsDriver: {
      title: "A decision that costs a driver you kept",
      detail: "The option chosen works against a driver recorded at " +
        "Discovery. That is often the right call; an architecture that does " +
        "not say so reads as though the cost was not noticed.",
      question: "Name what this costs, or drop the driver it costs."
    },
    decisionCostNamed: {
      title: "A trade-off is named rather than hidden",
      detail: "The decision works against a driver, and says so."
    },
    responsibilityGap: {
      title: "Work with no owner",
      detail: "No system has been given this responsibility, so during an " +
        "incident it belongs to whoever is in the room.",
      question: "Which system should be answerable for it?"
    },
    responsibilityDiffers: {
      title: "An owner Contoso's estate puts elsewhere",
      detail: "This is not a mistake. The estate settled it differently, " +
        "and moving it is a decision with consequences elsewhere.",
      question: "Is this a deliberate change, and what else does it move?"
    },
    responsibilitiesComplete: {
      title: "Every responsibility has an owner",
      detail: "Nothing on the list is unassigned."
    },
    driverVsSync: {
      title: "Potential tension with an earlier architectural driver",
      detail: "You said order capture should continue when fulfilment is " +
        "unavailable. This connection currently requires fulfilment to " +
        "answer before the order can continue.",
      question: "Review the connection, or revise the earlier driver."
    },
    decisionVsSync: {
      title: "A connection that undoes the decision",
      detail: "The recorded decision accepts the order without waiting for " +
        "the warehouse. This connection makes it wait.",
      question: "Which is the architecture: the decision, or the wire?"
    },
    fileOnlyInterface: {
      title: "A connection the receiving system cannot offer",
      detail: "Warehouse management exchanges files over SFTP in this " +
        "estate, and publishes no interface that answers a call.",
      question: "Is this an exchange of files, or does something have to " +
        "change at the warehouse first?"
    },
    interfaceNoFailure: {
      title: "A connection with no failure behaviour",
      detail: "Nothing says what the caller does when the other end is not " +
        "there, so it will do whatever the library does by default.",
      question: "What should happen: wait, hold the work, or give up?"
    },
    contractOwnerUnstated: {
      title: "A connection nobody owns the contract for",
      detail: "When the shape of what crosses this changes, it is not " +
        "recorded whose agreement is needed.",
      question: "Who owns what crosses here?"
    },
    syncChain: {
      title: "Several synchronous dependencies on the acceptance path",
      detail: function (count) {
        return count + " connections on the order-acceptance path make the " +
          "caller wait. Each one is somewhere the order can stop.";
      },
      question: "Which of them genuinely has to answer before the order is " +
        "accepted?"
    },
    unprotectedCrossing: {
      title: "Unresolved crossing",
      detail: "This flow leaves one trust zone and enters another, but no " +
        "identity evidence or protecting control is recorded.",
      question: "What proves who is calling, once the call has left the zone " +
        "it started in?"
    },
    networkOnlyCrossing: {
      title: "A crossing protected by reachability alone",
      detail: "A network rule says which machines may connect. It says " +
        "nothing about who is calling from one of them.",
      question: "If that network were reachable by something else, what " +
        "would still stop the call?"
    },
    externalBoundary: {
      title: "The external payment boundary is identified",
      detail: "The payment provider sits outside the estate, which is where " +
        "the card details stay."
    },
    twoWriters: {
      title: "Potential ownership conflict",
      detail: "Two systems currently appear able to author the same value, " +
        "and nothing records which one wins when they disagree.",
      question: "Which system is the authority, and what do the others do " +
        "instead of writing?"
    },
    authorityElsewhere: {
      title: "Authority and responsibility in different places",
      detail: "One system has been made answerable for the work, and " +
        "another has been named as the authority for the value the work " +
        "produces.",
      question: "Which of the two did you mean, and does the other need to " +
        "move?"
    },
    freshnessUnstated: {
      title: "Freshness expectation is unresolved",
      detail: "Somebody reads this value to act on it, and nothing says how " +
        "old the copy they read may be.",
      question: "How out of date can this be before a decision made on it " +
        "is wrong?"
    },
    freshnessTooOld: {
      title: "A day-old copy behind a same-day expectation",
      detail: "A driver asks for this value within minutes, and the copy " +
        "being read is refreshed overnight.",
      question: "Change how the copy is refreshed, or change what was " +
        "promised."
    },
    authorityClear: {
      title: function (name) {
        return "Clear authority for " + name;
      },
      detail: "One system is authoritative, and one system writes it."
    },
    placementNeedsSession: {
      title: "Placement tension",
      detail: "This work must run without a user session, but its current " +
        "runtime depends on one.",
      question: "Where does unattended work run in this estate?"
    },
    reachabilityUnstated: {
      title: "A component with no reachability recorded",
      detail: "Something has to reach this for it to be any use, and " +
        "nothing says what is able to.",
      question: "Who calls it, and from where?"
    },
    reachabilityWrong: {
      title: "A component nothing that needs it can reach",
      detail: "The runtime chosen does not reach the zone the caller is in.",
      question: "Move the component, or explain what bridges the two zones."
    },
    availabilityVsSingle: {
      title: "Availability tension",
      detail: "The current deployment has a single failure location for a " +
        "capability you said must remain available.",
      question: "Is one location acceptable here, or does the driver change?"
    },
    platformBeyondSeam: {
      title: "Upgrade pressure",
      detail: "This implementation depends on behaviour outside the " +
        "platform's published extension model.",
      question: "Is that a cost worth taking, and who pays it at the next " +
        "upgrade?"
    },
    platformComplete: {
      title: "Every platform requirement is placed",
      detail: "Each one is configured, extended, owned beside the platform, " +
        "or put outside it."
    },
    degradationUnplanned: {
      title: "A failure nobody has decided about",
      detail: "This scenario is one the estate already produces, and the " +
        "architecture does not say what should happen.",
      question: "What continues, what stops, and what does the customer see?"
    },
    captureStops: {
      title: "A failure that stops the thing you said must not stop",
      detail: "A driver says order capture continues through this failure. " +
        "The recorded behaviour is that it stops.",
      question: "Change the design, or change the driver — and say which."
    },
    monitoringUnstated: {
      title: "A fallback nobody would notice",
      detail: "There is a planned behaviour for this failure and nothing " +
        "that would tell anybody it had happened.",
      question: "Who finds out, and before or after the customer?"
    },
    sequenceTension: {
      title: "Sequence tension",
      detail: "This step removes the old interface before the replacement " +
        "path has been established.",
      question: "Which has to be true first?"
    },
    evolutionUnsequenced: {
      title: "Changes identified but not sequenced",
      detail: "The findings above suggest work, and nothing says what order " +
        "it happens in.",
      question: "What has to be first, and what is waiting on it?"
    }
  };

  /* -----------------------------------------------------------------------
     Lookups over the scenario and the state
     --------------------------------------------------------------------- */

  function index(collection, key) {
    var out = {};
    var items = collection || [];
    for (var i = 0; i < items.length; i += 1) {
      out[items[i][key || "id"]] = items[i];
    }
    return out;
  }

  function has(listOfIds, wanted) {
    var items = listOfIds || [];
    for (var i = 0; i < items.length; i += 1) {
      if (items[i] === wanted) { return true; }
    }
    return false;
  }

  function keys(map) {
    return map ? Object.keys(map) : [];
  }

  /**
   * Everything a rule needs, worked out once.
   * @param {object} state     from components/project-store.js
   * @param {object} scenario  APL_PATHWAY.scenario
   * @param {object} estate    APL_PATHWAY.estate
   */
  function context(state, scenario, estate) {
    var systems = index(estate.systems);
    var zones = scenario.estateZones || {};

    function systemName(identifier) {
      return systems[identifier] ? systems[identifier].name : identifier;
    }

    function zoneOf(identifier) {
      var override = (state.identity.zones || {})[identifier];
      return override || zones[identifier] || null;
    }

    function zoneName(identifier) {
      var found = index(scenario.zones)[identifier];
      return found ? found.name : identifier;
    }

    function decisionFor(questionId) {
      var items = state.decisions || [];
      for (var i = 0; i < items.length; i += 1) {
        if (items[i].questionId === questionId) { return items[i]; }
      }
      return null;
    }

    function optionFor(decision) {
      if (!decision) { return null; }
      var question = index(scenario.decisionQuestions)[decision.questionId];
      if (!question) { return null; }
      return index(question.options)[decision.selectedOption] || null;
    }

    function keptDriver(driverId) {
      return has(state.discovery.drivers, driverId);
    }

    function driverText(driverId) {
      var found = index(scenario.candidateDrivers)[driverId];
      return found ? found.text : driverId;
    }

    return {
      state: state,
      scenario: scenario,
      estate: estate,
      systems: systems,
      capabilities: index(scenario.capabilities),
      values: index(scenario.values),
      components: index(scenario.components),
      runtimes: index(scenario.runtimes),
      controls: index(scenario.controls),
      failures: index(scenario.failureScenarios),
      questions: index(scenario.decisionQuestions),
      changes: index(scenario.changeTemplates),
      waves: (scenario.waves || []).map(function (wave) { return wave.id; }),
      systemName: systemName,
      zoneOf: zoneOf,
      zoneName: zoneName,
      decisionFor: decisionFor,
      optionFor: optionFor,
      keptDriver: keptDriver,
      driverText: driverText
    };
  }

  /* -----------------------------------------------------------------------
     Findings
     --------------------------------------------------------------------- */

  /**
   * @param {object} spec
   * @param {string} spec.rule      the rule id, stable and documented
   * @param {string} spec.severity  good | review | tension
   * @param {string} spec.stage     the stage a learner would go to
   * @param {string} spec.title
   * @param {string} spec.detail
   * @param {Array} [spec.because]  the recorded choices this rests on
   * @param {string} [spec.question]
   * @param {string} [spec.subject] which item of many, for a stable id
   */
  function finding(spec) {
    return {
      id: spec.rule + (spec.subject ? ":" + spec.subject : ""),
      rule: spec.rule,
      severity: spec.severity,
      severityLabel: SEVERITY_LABEL[spec.severity],
      stage: spec.stage,
      title: spec.title,
      detail: spec.detail,
      because: spec.because || [],
      question: spec.question || "",
      subject: spec.subject || null
    };
  }

  /* -----------------------------------------------------------------------
     The rules
     -----------------------------------------------------------------------
     One function per rule, each returning zero or more findings. They run in
     declared order and their output is not sorted by severity here: the view
     groups them, and a stable order is easier to test.
     --------------------------------------------------------------------- */

  var RULES = [];

  function rule(id, stage, run) {
    RULES.push({ id: id, stage: stage, run: run });
  }

  /* A rule that can report either "this is unstated" or "this is sound" uses
     a DIFFERENT id for each, rather than one id with two severities. Two
     reasons: the evolution cards key off the id of a finding that needs
     work, and the tests assert that every rule can be cleared — both of
     which become meaningless if the id survives the fix. */

  /* --- Discovery ------------------------------------------------------- */

  rule("problem-statement", "discovery", function (ctx) {
    if (ctx.state.discovery.problemStatement) {
      return [finding({
        rule: "problem-stated", severity: "good", stage: "discovery",
        title: COPY.problemStated.title, detail: COPY.problemStated.detail
      })];
    }
    return [finding({
      rule: "problem-statement", severity: "review", stage: "discovery",
      title: COPY.problemMissing.title, detail: COPY.problemMissing.detail,
      question: COPY.problemMissing.question
    })];
  });

  rule("drivers-recorded", "discovery", function (ctx) {
    var count = (ctx.state.discovery.drivers || []).length +
      (ctx.state.discovery.ownDrivers || []).length;
    if (!count) {
      return [finding({
        rule: "drivers-recorded", severity: "review", stage: "discovery",
        title: COPY.driversMissing.title, detail: COPY.driversMissing.detail,
        question: COPY.driversMissing.question
      })];
    }
    return [finding({
      rule: "drivers-kept", severity: "good", stage: "discovery",
      title: COPY.driversKept.title, detail: COPY.driversKept.detail(count)
    })];
  });

  rule("driver-without-evidence", "discovery", function (ctx) {
    return (ctx.state.discovery.ownDrivers || []).map(function (driver) {
      return finding({
        rule: "driver-without-evidence", severity: "review",
        stage: "discovery", subject: driver.id,
        title: COPY.driverNoEvidence.title,
        detail: COPY.driverNoEvidence.detail,
        because: [driver.text],
        question: COPY.driverNoEvidence.question
      });
    });
  });

  rule("mechanism-as-driver", "discovery", function (ctx) {
    var found = [];
    var candidates = ctx.scenario.candidateDrivers || [];
    for (var i = 0; i < candidates.length; i += 1) {
      if (candidates[i].kind !== "mechanism") { continue; }
      if (!ctx.keptDriver(candidates[i].id)) { continue; }
      found.push(finding({
        rule: "mechanism-as-driver", severity: "review", stage: "discovery",
        subject: candidates[i].id,
        title: COPY.mechanismAsDriver.title,
        detail: COPY.mechanismAsDriver.detail,
        because: [candidates[i].text],
        question: COPY.mechanismAsDriver.question
      }));
    }
    return found;
  });

  rule("assumption-contradicted", "discovery", function (ctx) {
    var found = [];
    var assumptions = ctx.scenario.candidateAssumptions || [];
    for (var i = 0; i < assumptions.length; i += 1) {
      var assumption = assumptions[i];
      if (!assumption.contradictedBy) { continue; }
      if (!has(ctx.state.discovery.assumptions, assumption.id)) { continue; }
      if (!has(ctx.state.discovery.constraints, assumption.contradictedBy)) {
        continue;
      }
      var constraint = index(ctx.scenario.candidateConstraints)[
        assumption.contradictedBy];
      found.push(finding({
        rule: "assumption-contradicted", severity: "tension",
        stage: "discovery", subject: assumption.id,
        title: COPY.assumptionContradicted.title,
        detail: COPY.assumptionContradicted.detail,
        because: [assumption.text, constraint ? constraint.text : ""],
        question: COPY.assumptionContradicted.question
      }));
    }
    return found;
  });

  /* --- Decisions ------------------------------------------------------- */

  rule("decision-recorded", "decisions", function (ctx) {
    var central = null;
    var questions = ctx.scenario.decisionQuestions || [];
    for (var i = 0; i < questions.length; i += 1) {
      if (questions[i].stage === "decisions") { central = questions[i]; break; }
    }
    if (!central) { return []; }
    var decision = ctx.decisionFor(central.id);
    if (decision && decision.selectedOption) { return []; }
    return [finding({
      rule: "decision-recorded", severity: "review", stage: "decisions",
      title: COPY.decisionMissing.title, detail: COPY.decisionMissing.detail,
      because: [central.question],
      question: COPY.decisionMissing.question
    })];
  });

  rule("decision-missing-rationale", "decisions", function (ctx) {
    var found = [];
    var decisions = ctx.state.decisions || [];
    for (var i = 0; i < decisions.length; i += 1) {
      var decision = decisions[i];
      if (!decision.selectedOption) { continue; }
      var question = ctx.questions[decision.questionId];
      var label = question ? question.question : decision.questionId;
      if (!decision.rationale) {
        found.push(finding({
          rule: "decision-missing-rationale", severity: "review",
          stage: "decisions", subject: decision.id,
          title: COPY.decisionNoRationale.title,
          detail: COPY.decisionNoRationale.detail,
          because: [label],
          question: COPY.decisionNoRationale.question
        }));
      }
      if (!decision.revisitTrigger) {
        found.push(finding({
          rule: "decision-missing-trigger", severity: "review",
          stage: "decisions", subject: decision.id,
          title: COPY.decisionNoTrigger.title,
          detail: COPY.decisionNoTrigger.detail,
          because: [label],
          question: COPY.decisionNoTrigger.question
        }));
      }
      if (decision.rationale && decision.revisitTrigger) {
        found.push(finding({
          rule: "decision-complete", severity: "good", stage: "decisions",
          subject: decision.id,
          title: "A decision with its rationale and a revisit trigger",
          detail: label
        }));
      }
    }
    return found;
  });

  rule("decision-costs-driver", "decisions", function (ctx) {
    var found = [];
    var decisions = ctx.state.decisions || [];
    for (var i = 0; i < decisions.length; i += 1) {
      var decision = decisions[i];
      var option = ctx.optionFor(decision);
      if (!option) { continue; }
      var opposed = (option.opposes || []).filter(function (driverId) {
        return ctx.keptDriver(driverId);
      });
      if (!opposed.length) { continue; }
      var reasons = [option.label].concat(opposed.map(ctx.driverText));
      if (decision.tradeoff) {
        found.push(finding({
          rule: "decision-cost-named", severity: "good", stage: "decisions",
          subject: decision.id,
          title: COPY.decisionCostNamed.title,
          detail: COPY.decisionCostNamed.detail,
          because: reasons
        }));
      } else {
        found.push(finding({
          rule: "decision-costs-driver", severity: "review",
          stage: "decisions", subject: decision.id,
          title: COPY.decisionCostsDriver.title,
          detail: COPY.decisionCostsDriver.detail,
          because: reasons,
          question: COPY.decisionCostsDriver.question
        }));
      }
    }
    return found;
  });

  /* --- Systems --------------------------------------------------------- */

  rule("responsibility-gap", "systems", function (ctx) {
    var found = [];
    var assigned = ctx.state.systems.responsibilities || {};
    var capabilities = ctx.scenario.capabilities || [];
    var missing = 0;
    for (var i = 0; i < capabilities.length; i += 1) {
      var capability = capabilities[i];
      if (assigned[capability.id]) { continue; }
      missing += 1;
      found.push(finding({
        rule: "responsibility-gap", severity: "review", stage: "systems",
        subject: capability.id,
        title: COPY.responsibilityGap.title,
        detail: COPY.responsibilityGap.detail,
        because: [capability.name],
        question: COPY.responsibilityGap.question
      }));
    }
    if (!missing && capabilities.length) {
      found.push(finding({
        rule: "responsibilities-complete", severity: "good", stage: "systems",
        title: COPY.responsibilitiesComplete.title,
        detail: COPY.responsibilitiesComplete.detail
      }));
    }
    return found;
  });

  rule("responsibility-differs-from-estate", "systems", function (ctx) {
    var found = [];
    var assigned = ctx.state.systems.responsibilities || {};
    var capabilities = ctx.scenario.capabilities || [];
    for (var i = 0; i < capabilities.length; i += 1) {
      var capability = capabilities[i];
      var chosen = assigned[capability.id];
      if (!chosen || !capability.estateAuthority) { continue; }
      if (chosen === capability.estateAuthority) { continue; }
      found.push(finding({
        rule: "responsibility-differs-from-estate", severity: "review",
        stage: "systems", subject: capability.id,
        title: COPY.responsibilityDiffers.title,
        detail: COPY.responsibilityDiffers.detail,
        because: [capability.name + " — you: " + ctx.systemName(chosen) +
          "; this estate: " + ctx.systemName(capability.estateAuthority),
          capability.estateNote || ""],
        question: COPY.responsibilityDiffers.question
      }));
    }
    return found;
  });

  /* --- Integration ----------------------------------------------------- */

  /** The systems an order passes through before it is accepted. */
  var ACCEPTANCE_PATH = ["sys-web", "sys-orders"];

  function interfacesOf(ctx) {
    return ctx.state.integration.interfaces || [];
  }

  rule("driver-vs-sync-dependency", "integration", function (ctx) {
    if (!ctx.keptDriver("drv-capture-continues")) { return []; }
    var found = [];
    var wires = interfacesOf(ctx);
    for (var i = 0; i < wires.length; i += 1) {
      var wire = wires[i];
      if (wire.style !== "sync") { continue; }
      if (!has(ACCEPTANCE_PATH, wire.from)) { continue; }
      if (wire.to !== "sys-warehouse") { continue; }
      found.push(finding({
        rule: "driver-vs-sync-dependency", severity: "tension",
        stage: "integration", subject: wire.id,
        title: COPY.driverVsSync.title,
        detail: COPY.driverVsSync.detail,
        because: [ctx.driverText("drv-capture-continues"),
          ctx.systemName(wire.from) + " waits for " + ctx.systemName(wire.to)],
        question: COPY.driverVsSync.question
      }));
    }
    return found;
  });

  rule("decision-vs-sync-dependency", "integration", function (ctx) {
    var decision = ctx.decisionFor("dq-order-acceptance");
    var option = ctx.optionFor(decision);
    if (!option) { return []; }
    if (option.id === "opt-require-warehouse") { return []; }
    var found = [];
    var wires = interfacesOf(ctx);
    for (var i = 0; i < wires.length; i += 1) {
      var wire = wires[i];
      if (wire.style !== "sync" || wire.to !== "sys-warehouse") { continue; }
      if (!has(ACCEPTANCE_PATH, wire.from)) { continue; }
      found.push(finding({
        rule: "decision-vs-sync-dependency", severity: "tension",
        stage: "integration", subject: wire.id,
        title: COPY.decisionVsSync.title,
        detail: COPY.decisionVsSync.detail,
        because: [option.label,
          ctx.systemName(wire.from) + " waits for " + ctx.systemName(wire.to)],
        question: COPY.decisionVsSync.question
      }));
    }
    return found;
  });

  rule("interface-beyond-receiver", "integration", function (ctx) {
    var found = [];
    var wires = interfacesOf(ctx);
    for (var i = 0; i < wires.length; i += 1) {
      var wire = wires[i];
      if (wire.to !== "sys-warehouse") { continue; }
      if (wire.style === "batch") { continue; }
      found.push(finding({
        rule: "interface-beyond-receiver", severity: "tension",
        stage: "integration", subject: wire.id,
        title: COPY.fileOnlyInterface.title,
        detail: COPY.fileOnlyInterface.detail,
        because: [ctx.systemName(wire.from) + " to " +
          ctx.systemName(wire.to) + ", not by file"],
        question: COPY.fileOnlyInterface.question
      }));
    }
    return found;
  });

  rule("interface-no-failure-behaviour", "integration", function (ctx) {
    var found = [];
    var wires = interfacesOf(ctx);
    for (var i = 0; i < wires.length; i += 1) {
      var wire = wires[i];
      if (wire.onUnavailable) { continue; }
      found.push(finding({
        rule: "interface-no-failure-behaviour", severity: "review",
        stage: "integration", subject: wire.id,
        title: COPY.interfaceNoFailure.title,
        detail: COPY.interfaceNoFailure.detail,
        because: [ctx.systemName(wire.from) + " to " + ctx.systemName(wire.to)],
        question: COPY.interfaceNoFailure.question
      }));
    }
    return found;
  });

  rule("contract-owner-unstated", "integration", function (ctx) {
    var found = [];
    var wires = interfacesOf(ctx);
    for (var i = 0; i < wires.length; i += 1) {
      var wire = wires[i];
      if (wire.contractOwner) { continue; }
      found.push(finding({
        rule: "contract-owner-unstated", severity: "review",
        stage: "integration", subject: wire.id,
        title: COPY.contractOwnerUnstated.title,
        detail: COPY.contractOwnerUnstated.detail,
        because: [ctx.systemName(wire.from) + " to " + ctx.systemName(wire.to)],
        question: COPY.contractOwnerUnstated.question
      }));
    }
    return found;
  });

  rule("sync-chain-on-acceptance-path", "integration", function (ctx) {
    var wires = interfacesOf(ctx);
    var count = 0;
    for (var i = 0; i < wires.length; i += 1) {
      if (wires[i].style === "sync" && has(ACCEPTANCE_PATH, wires[i].from)) {
        count += 1;
      }
    }
    if (count < 3) { return []; }
    return [finding({
      rule: "sync-chain-on-acceptance-path", severity: "review",
      stage: "integration",
      title: COPY.syncChain.title, detail: COPY.syncChain.detail(count),
      question: COPY.syncChain.question
    })];
  });

  /* --- Identity -------------------------------------------------------- */

  rule("crossing-control", "identity", function (ctx) {
    var found = [];
    var wires = interfacesOf(ctx);
    var crossings = ctx.state.identity.crossings || {};
    for (var i = 0; i < wires.length; i += 1) {
      var wire = wires[i];
      var fromZone = ctx.zoneOf(wire.from);
      var toZone = ctx.zoneOf(wire.to);
      if (!fromZone || !toZone || fromZone === toZone) { continue; }

      var reason = ctx.systemName(wire.from) + " in " +
        ctx.zoneName(fromZone) + " to " + ctx.systemName(wire.to) + " in " +
        ctx.zoneName(toZone);
      var chosen = crossings[wire.id];
      var control = chosen ? ctx.controls[chosen] : null;

      if (!control || chosen === "ctl-none") {
        found.push(finding({
          rule: "unprotected-crossing", severity: "tension",
          stage: "identity", subject: wire.id,
          title: COPY.unprotectedCrossing.title,
          detail: COPY.unprotectedCrossing.detail,
          because: [reason],
          question: COPY.unprotectedCrossing.question
        }));
      } else if (!control.protects) {
        found.push(finding({
          rule: "crossing-network-only", severity: "tension",
          stage: "identity", subject: wire.id,
          title: COPY.networkOnlyCrossing.title,
          detail: COPY.networkOnlyCrossing.detail,
          because: [reason, control.label],
          question: COPY.networkOnlyCrossing.question
        }));
      } else {
        found.push(finding({
          rule: "crossing-protected", severity: "good", stage: "identity",
          subject: wire.id,
          title: "A protected crossing",
          detail: reason + " — " + control.label
        }));
      }
    }
    return found;
  });

  rule("external-boundary", "identity", function (ctx) {
    var zone = ctx.zoneOf("sys-pay");
    if (!zone) { return []; }
    var declared = index(ctx.scenario.zones)[zone];
    if (!declared || declared.kind !== "external") { return []; }
    return [finding({
      rule: "external-boundary", severity: "good", stage: "identity",
      title: COPY.externalBoundary.title, detail: COPY.externalBoundary.detail
    })];
  });

  /* --- Data ------------------------------------------------------------ */

  rule("data-authority", "data", function (ctx) {
    var found = [];
    var authorities = ctx.state.data.authorities || [];
    var responsibilities = ctx.state.systems.responsibilities || {};

    for (var i = 0; i < authorities.length; i += 1) {
      var record = authorities[i];
      var value = ctx.values[record.valueId];
      if (!value) { continue; }
      var name = value.name;

      if ((record.writers || []).length > 1) {
        found.push(finding({
          rule: "two-writers-one-value", severity: "tension", stage: "data",
          subject: record.valueId,
          title: COPY.twoWriters.title, detail: COPY.twoWriters.detail,
          because: [name + " — written by " +
            record.writers.map(ctx.systemName).join(" and ")],
          question: COPY.twoWriters.question
        }));
      } else if (record.authority && (record.writers || []).length === 1) {
        found.push(finding({
          rule: "authority-clear", severity: "good", stage: "data",
          subject: record.valueId,
          title: COPY.authorityClear.title(name),
          detail: COPY.authorityClear.detail
        }));
      }

      if (value.capability && record.authority) {
        var owner = responsibilities[value.capability];
        if (owner && owner !== record.authority) {
          found.push(finding({
            rule: "authority-vs-responsibility", severity: "tension",
            stage: "data", subject: record.valueId,
            title: COPY.authorityElsewhere.title,
            detail: COPY.authorityElsewhere.detail,
            because: [ctx.capabilities[value.capability]
              ? ctx.capabilities[value.capability].name : value.capability,
              "responsible: " + ctx.systemName(owner) +
              "; authoritative: " + ctx.systemName(record.authority)],
            question: COPY.authorityElsewhere.question
          }));
        }
      }

      if (value.freshnessSensitive) {
        if (!record.freshness || record.freshness === "fresh-unstated") {
          found.push(finding({
            rule: "freshness-unstated", severity: "review", stage: "data",
            subject: record.valueId,
            title: COPY.freshnessUnstated.title,
            detail: COPY.freshnessUnstated.detail,
            because: [name],
            question: COPY.freshnessUnstated.question
          }));
        } else if (record.freshness === "fresh-overnight" &&
            record.valueId === "val-order-status" &&
            ctx.keptDriver("drv-store-sees-order")) {
          found.push(finding({
            rule: "freshness-too-old", severity: "tension", stage: "data",
            subject: record.valueId,
            title: COPY.freshnessTooOld.title,
            detail: COPY.freshnessTooOld.detail,
            because: [ctx.driverText("drv-store-sees-order"),
              name + " is refreshed overnight"],
            question: COPY.freshnessTooOld.question
          }));
        }
      }
    }
    return found;
  });

  /* --- Runtime --------------------------------------------------------- */

  rule("runtime-placement", "runtime", function (ctx) {
    var found = [];
    var placements = ctx.state.runtime.placements || {};
    var reachability = ctx.state.runtime.reachability || {};
    var componentIds = keys(placements);

    for (var i = 0; i < componentIds.length; i += 1) {
      var component = ctx.components[componentIds[i]];
      var runtime = ctx.runtimes[placements[componentIds[i]]];
      if (!component || !runtime) { continue; }
      var needs = component.needs || {};

      if (needs.withoutUserSession && runtime.needsUserSession) {
        found.push(finding({
          rule: "placement-needs-session", severity: "tension",
          stage: "runtime", subject: component.id,
          title: COPY.placementNeedsSession.title,
          detail: COPY.placementNeedsSession.detail,
          because: [component.name + " on " + runtime.name],
          question: COPY.placementNeedsSession.question
        }));
      }

      if (needs.reachableFrom) {
        var declared = reachability[component.id];
        if (!declared) {
          found.push(finding({
            rule: "reachability-unstated", severity: "review",
            stage: "runtime", subject: component.id,
            title: COPY.reachabilityUnstated.title,
            detail: COPY.reachabilityUnstated.detail,
            because: [component.name],
            question: COPY.reachabilityUnstated.question
          }));
        } else if (!has(runtime.reaches || [], declared)) {
          found.push(finding({
            rule: "reachability-unreachable", severity: "tension",
            stage: "runtime", subject: component.id,
            title: COPY.reachabilityWrong.title,
            detail: COPY.reachabilityWrong.detail,
            because: [component.name + " on " + runtime.name,
              "has to be reached from " + ctx.zoneName(declared)],
            question: COPY.reachabilityWrong.question
          }));
        }
      }

      if (needs.mustRemainAvailable && runtime.singleLocation &&
          ctx.keptDriver("drv-capture-continues")) {
        found.push(finding({
          rule: "availability-vs-single-location", severity: "tension",
          stage: "runtime", subject: component.id,
          title: COPY.availabilityVsSingle.title,
          detail: COPY.availabilityVsSingle.detail,
          because: [ctx.driverText("drv-capture-continues"),
            component.name + " runs only on " + runtime.name],
          question: COPY.availabilityVsSingle.question
        }));
      }
    }
    return found;
  });

  /* --- Platforms ------------------------------------------------------- */

  rule("platform-fit", "platforms", function (ctx) {
    var platform = ctx.scenario.platform || {};
    var requirements = platform.requirements || [];
    var placements = ctx.state.platforms.placements || {};
    var seams = index(platform.seams);
    var found = [];
    var placed = 0;

    for (var i = 0; i < requirements.length; i += 1) {
      var requirement = requirements[i];
      var seam = placements[requirement.id];
      if (!seam) { continue; }
      placed += 1;
      if (has(requirement.beyondSeam || [], seam)) {
        found.push(finding({
          rule: "platform-beyond-seam", severity: "tension",
          stage: "platforms", subject: requirement.id,
          title: COPY.platformBeyondSeam.title,
          detail: COPY.platformBeyondSeam.detail,
          because: [requirement.text,
            (seams[seam] ? seams[seam].label : seam),
            requirement.beyondReason || ""],
          question: COPY.platformBeyondSeam.question
        }));
      }
    }

    if (requirements.length && placed === requirements.length) {
      found.push(finding({
        rule: "platform-fit-complete", severity: "good", stage: "platforms",
        title: COPY.platformComplete.title, detail: COPY.platformComplete.detail
      }));
    }
    return found;
  });

  /* --- Reliability ----------------------------------------------------- */

  rule("degradation", "reliability", function (ctx) {
    var found = [];
    var scenarios = ctx.scenario.failureScenarios || [];
    var responses = index(ctx.state.reliability.responses || [], "scenarioId");

    for (var i = 0; i < scenarios.length; i += 1) {
      var failure = scenarios[i];
      var response = responses[failure.id];

      if (!response || !response.effect || response.effect === "resp-unknown") {
        found.push(finding({
          rule: "degradation-unplanned", severity: "review",
          stage: "reliability", subject: failure.id,
          title: COPY.degradationUnplanned.title,
          detail: COPY.degradationUnplanned.detail,
          because: [failure.name],
          question: COPY.degradationUnplanned.question
        }));
        continue;
      }

      if (failure.id === "fs-warehouse-down" &&
          response.effect === "resp-stops" &&
          ctx.keptDriver("drv-capture-continues")) {
        found.push(finding({
          rule: "capture-stops-under-failure", severity: "tension",
          stage: "reliability", subject: failure.id,
          title: COPY.captureStops.title, detail: COPY.captureStops.detail,
          because: [ctx.driverText("drv-capture-continues"),
            failure.name + ": stops"],
          question: COPY.captureStops.question
        }));
      }

      if (!response.monitoring) {
        found.push(finding({
          rule: "monitoring-unstated", severity: "review",
          stage: "reliability", subject: failure.id,
          title: COPY.monitoringUnstated.title,
          detail: COPY.monitoringUnstated.detail,
          because: [failure.name],
          question: COPY.monitoringUnstated.question
        }));
      } else {
        found.push(finding({
          rule: "degradation-planned", severity: "good",
          stage: "reliability", subject: failure.id,
          title: "A planned response somebody would notice",
          detail: failure.name
        }));
      }
    }
    return found;
  });

  /* --- Evolution ------------------------------------------------------- */

  rule("evolution-sequence", "studio", function (ctx) {
    var placements = ctx.state.evolution.waves || {};
    var placedIds = keys(placements);
    var found = [];

    for (var i = 0; i < placedIds.length; i += 1) {
      var change = ctx.changes[placedIds[i]];
      if (!change || !change.requires) { continue; }
      var mine = ctx.waves.indexOf(placements[change.id]);
      var theirs = ctx.waves.indexOf(placements[change.requires]);
      /* Not placed at all is a different finding; only an ORDER that cannot
         work is reported here. */
      if (mine < 0) { continue; }
      if (theirs >= 0 && theirs < mine) { continue; }
      var prerequisite = ctx.changes[change.requires];
      found.push(finding({
        rule: "evolution-sequence", severity: "tension", stage: "studio",
        subject: change.id,
        title: COPY.sequenceTension.title,
        detail: COPY.sequenceTension.detail,
        because: [change.label,
          "waiting on: " + (prerequisite ? prerequisite.label
            : change.requires)],
        question: COPY.sequenceTension.question
      }));
    }
    return found;
  });

  /* -----------------------------------------------------------------------
     Running them
     --------------------------------------------------------------------- */

  /**
   * @param {object} state     the learner's project
   * @param {object} pathway   APL_PATHWAY
   * @returns {{findings: Array, counts: object, changes: Array}}
   */
  function review(state, pathway) {
    var ctx = context(state, pathway.scenario, pathway.estate);
    var findings = [];

    for (var i = 0; i < RULES.length; i += 1) {
      var produced = RULES[i].run(ctx) || [];
      for (var j = 0; j < produced.length; j += 1) {
        findings.push(produced[j]);
      }
    }

    var counts = { good: 0, review: 0, tension: 0 };
    for (var k = 0; k < findings.length; k += 1) {
      counts[findings[k].severity] += 1;
    }

    return {
      findings: findings,
      counts: counts,
      /** Findings grouped severity-first, for a view that lists them. */
      ordered: SEVERITIES.reduce(function (out, severity) {
        return out.concat(findings.filter(function (item) {
          return item.severity === severity;
        }));
      }, []),
      /** The change cards the current findings suggest. */
      changes: candidateChanges(findings, pathway.scenario)
    };
  }

  /**
   * Which evolution changes the architecture as it stands suggests.
   *
   * Generated from the findings rather than from a list somebody wrote: a
   * roadmap that recommends work the architecture does not need is a template,
   * not a plan.
   */
  function candidateChanges(findings, scenario) {
    var raised = {};
    for (var i = 0; i < findings.length; i += 1) {
      if (findings[i].severity !== "good") {
        raised[findings[i].rule] = true;
      }
    }
    var templates = scenario.changeTemplates || [];
    var out = [];
    for (var j = 0; j < templates.length; j += 1) {
      var template = templates[j];
      if (template.fromFinding === null) { continue; }
      if (raised[template.fromFinding]) { out.push(template); }
    }
    /* A change that only makes sense once another has been chosen is offered
       alongside it, which is what makes the sequence question real. */
    for (var k = 0; k < templates.length; k += 1) {
      if (templates[k].requires === undefined) { continue; }
      for (var m = 0; m < out.length; m += 1) {
        if (out[m].id === templates[k].requires) {
          out.push(templates[k]);
          break;
        }
      }
    }
    return out;
  }

  /* -----------------------------------------------------------------------
     Running a failure against the architecture
     -----------------------------------------------------------------------
     Not a coherence rule, and it lives here for the same reason the rules
     do: it is a function of the project and the scenario, with no DOM and no
     storage anywhere near it, so it can be exercised in node rather than
     believed.

     THE MODEL, IN FULL. Unavailability travels backwards along connections
     whose caller waits, and stops at every connection whose caller has said
     what it does when the far end is not there. Nothing about it is
     authored: change one connection from waiting to not waiting, or give it
     a failure behaviour that holds, and the answer changes with it.
     --------------------------------------------------------------------- */

  /**
   * @param {object} state    the learner's project
   * @param {object} pathway  APL_PATHWAY
   * @param {string[]} failed the systems that are unavailable
   * @returns {string[]} every system that cannot complete its work
   */
  function stress(state, pathway, failed) {
    var behaviours = index(pathway.scenario.failureBehaviours);
    var wires = state.integration.interfaces || [];
    var stopped = {};
    var i;

    for (i = 0; i < (failed || []).length; i += 1) {
      stopped[failed[i]] = true;
    }

    var moved = true;
    while (moved) {
      moved = false;
      for (i = 0; i < wires.length; i += 1) {
        var wire = wires[i];
        if (wire.style !== "sync") { continue; }
        if (!stopped[wire.to] || stopped[wire.from]) { continue; }
        var behaviour = behaviours[wire.onUnavailable];
        if (behaviour && behaviour.holds) { continue; }
        stopped[wire.from] = true;
        moved = true;
      }
    }

    return keys(stopped);
  }

  /**
   * Which recorded responsibilities stop, given the systems that stopped.
   * Empty until the learner has assigned some, which is the honest answer:
   * an architecture with no owners recorded cannot say what it loses.
   */
  function responsibilitiesLost(state, pathway, stopped) {
    var capabilities = index(pathway.scenario.capabilities);
    var assigned = state.systems.responsibilities || {};
    var out = [];
    var listed = keys(assigned);
    for (var i = 0; i < listed.length; i += 1) {
      if (has(stopped, assigned[listed[i]]) && capabilities[listed[i]]) {
        out.push(capabilities[listed[i]].name);
      }
    }
    return out;
  }

  global.ArchitectureCoherence = {
    SEVERITIES: SEVERITIES,
    SEVERITY_LABEL: SEVERITY_LABEL,
    COPY: COPY,
    /** Every rule id, in declared order. Used by the tests and the docs. */
    ruleIds: function () {
      return RULES.map(function (item) { return item.id; });
    },
    review: review,
    stress: stress,
    responsibilitiesLost: responsibilitiesLost
  };
})(typeof window !== "undefined" ? window : this);
