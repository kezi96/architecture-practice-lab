/* =========================================================================
   Architecture Practice Lab — architecture pressure profile
   -------------------------------------------------------------------------
   Six pressures an architecture can be under, each moved by named choices
   the learner made, each able to say WHY it moved.

   THIS IS NOT A SCORE
     There is no total. The six dimensions are deliberately not summed,
     averaged or ranked, because they trade against each other: pushing
     failure propagation down usually pushes operational burden up, and an
     architecture with every pressure low is normally an architecture that
     has not been asked to do anything. A single number would hide exactly
     the thing this is for.

     There are also no percentages and no units. A pressure has one of five
     ORDINAL positions — none recorded, low, moderate, raised, high — because
     the underlying model is a small count of contributions and pretending it
     resolves to 63% would be a fabricated measurement.

   THE EXPLANATION IS THE POINT
     Every dimension carries the list of choices that raised it and the list
     that lowered it, in the learner's own terms:

         Failure propagation — raised
         Raised by
           • Order acceptance waits for Warehouse management.
           • Order acceptance runs only on one virtual machine.
         Lowered by
           • Notification is asynchronous.

     A polygon with no such list would be decoration. The chart in the Studio
     is drawn from these lists and is never the only place they appear.

   EVERY CONTRIBUTION IS DECLARED
     The rules below are the whole model. Nothing is weighted, nothing is
     tuned, and no contribution is worth more than one step — a scheme where
     one choice counted double would need a defence this teaching model
     cannot give.

   ES5, a global, no DOM and no storage: a function of the project state and
   the scenario, so scripts/test-pathway-run.js can check the arithmetic.
   ========================================================================= */

(function (global) {
  "use strict";

  /** Five ordinal positions. The index is the position; there is no number. */
  var LEVELS = [
    { id: "none", label: "Nothing recorded yet" },
    { id: "low", label: "Low" },
    { id: "moderate", label: "Moderate" },
    { id: "raised", label: "Raised" },
    { id: "high", label: "High" }
  ];

  var DIMENSIONS = [
    {
      id: "coupling",
      label: "Coupling",
      meaning: "How much one system has to know about, or wait for, another."
    },
    {
      id: "failure-propagation",
      label: "Failure propagation",
      meaning: "How far one thing being unavailable travels before somebody " +
        "notices."
    },
    {
      id: "operational-burden",
      label: "Operational burden",
      meaning: "How much of this somebody has to run, watch and be woken by."
    },
    {
      id: "change-friction",
      label: "Change friction",
      meaning: "How hard it will be to change this decision later."
    },
    {
      id: "vendor-dependence",
      label: "Vendor dependence",
      meaning: "How much of the design lives inside somebody else's product."
    },
    {
      id: "consistency-pressure",
      label: "Consistency pressure",
      meaning: "How much of the design depends on copies agreeing, and on " +
        "how quickly."
    }
  ];

  /* -----------------------------------------------------------------------
     Reading the state
     --------------------------------------------------------------------- */

  function index(collection, key) {
    var out = {};
    var items = collection || [];
    for (var i = 0; i < items.length; i += 1) {
      out[items[i][key || "id"]] = items[i];
    }
    return out;
  }

  function has(items, wanted) {
    var list = items || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i] === wanted) { return true; }
    }
    return false;
  }

  function readings(state, scenario, estate) {
    var systems = index(estate.systems);
    var wires = state.integration.interfaces || [];
    var acceptance = ["sys-web", "sys-orders"];

    function name(identifier) {
      return systems[identifier] ? systems[identifier].name : identifier;
    }

    function decision(questionId) {
      var items = state.decisions || [];
      for (var i = 0; i < items.length; i += 1) {
        if (items[i].questionId === questionId) { return items[i]; }
      }
      return null;
    }

    return {
      state: state,
      scenario: scenario,
      name: name,
      decision: decision,
      wires: wires,
      syncWires: wires.filter(function (wire) {
        return wire.style === "sync";
      }),
      loosely: wires.filter(function (wire) {
        return wire.style !== "sync";
      }),
      onAcceptancePath: function (wire) {
        return has(acceptance, wire.from);
      },
      runtimes: index(scenario.runtimes),
      components: index(scenario.components),
      values: index(scenario.values),
      zoneOf: function (identifier) {
        return (state.identity.zones || {})[identifier] ||
          (scenario.estateZones || {})[identifier] || null;
      },
      zones: index(scenario.zones)
    };
  }

  /* -----------------------------------------------------------------------
     The contributions
     -----------------------------------------------------------------------
     One function per dimension. Each returns a list of
     {delta: +1 | -1, text: "…"}. `text` is what the learner reads under the
     dimension, so it names their own choice rather than the rule.
     --------------------------------------------------------------------- */

  var CONTRIBUTIONS = {};

  CONTRIBUTIONS.coupling = function (read) {
    var out = [];
    var syncs = read.syncWires.slice(0, 2);
    for (var i = 0; i < syncs.length; i += 1) {
      out.push({
        delta: 1,
        text: read.name(syncs[i].from) + " waits for " +
          read.name(syncs[i].to) + "."
      });
    }
    var shared = read.decision("dq-shared-database");
    if (shared && shared.selectedOption === "opt-share-database") {
      out.push({
        delta: 1,
        text: "Two systems share one database."
      });
    }
    var authorities = read.state.data.authorities || [];
    for (var j = 0; j < authorities.length; j += 1) {
      if ((authorities[j].writers || []).length > 1) {
        var value = read.values[authorities[j].valueId];
        out.push({
          delta: 1,
          text: "More than one system writes " +
            (value ? value.name.toLowerCase() : authorities[j].valueId) + "."
        });
        break;
      }
    }
    if (read.wires.length && !read.syncWires.length) {
      out.push({
        delta: -1,
        text: "No connection makes its caller wait."
      });
    }
    return out;
  };

  CONTRIBUTIONS["failure-propagation"] = function (read) {
    var out = [];
    var onPath = read.syncWires.filter(read.onAcceptancePath).slice(0, 2);
    for (var i = 0; i < onPath.length; i += 1) {
      out.push({
        delta: 1,
        text: read.name(onPath[i].from) + " cannot finish without " +
          read.name(onPath[i].to) + "."
      });
    }

    var placements = read.state.runtime.placements || {};
    var componentIds = Object.keys(placements);
    for (var j = 0; j < componentIds.length; j += 1) {
      var component = read.components[componentIds[j]];
      var runtime = read.runtimes[placements[componentIds[j]]];
      if (!component || !runtime) { continue; }
      if ((component.needs || {}).mustRemainAvailable && runtime.singleLocation) {
        out.push({
          delta: 1,
          text: component.name + " runs in one location only."
        });
        break;
      }
    }

    var responses = index(read.state.reliability.responses || [], "scenarioId");
    if (responses["fs-warehouse-down"] &&
        responses["fs-warehouse-down"].effect === "resp-stops") {
      out.push({
        delta: 1,
        text: "Order capture stops when the warehouse is unavailable."
      });
    }

    var loose = read.loosely.filter(read.onAcceptancePath);
    if (loose.length) {
      out.push({
        delta: -1,
        text: read.name(loose[0].to) + " is reached without waiting."
      });
    }
    return out;
  };

  CONTRIBUTIONS["operational-burden"] = function (read) {
    var out = [];
    if (read.wires.length > 3) {
      out.push({
        delta: 1,
        text: read.wires.length + " connections to operate and watch."
      });
    }
    var placements = read.state.platforms.placements || {};
    var beside = Object.keys(placements).filter(function (key) {
      return placements[key] === "seam-beside";
    });
    if (beside.length) {
      out.push({
        delta: 1,
        text: beside.length + " requirement" + (beside.length === 1 ? "" : "s") +
          " built as a service Contoso runs itself."
      });
    }
    var runtimePlacements = read.state.runtime.placements || {};
    var selfRun = Object.keys(runtimePlacements).filter(function (key) {
      var runtime = read.runtimes[runtimePlacements[key]];
      return runtime && runtime.zone === "zone-contoso";
    });
    if (selfRun.length) {
      out.push({
        delta: 1,
        text: selfRun.length + " component" + (selfRun.length === 1 ? "" : "s") +
          " running on infrastructure Contoso maintains."
      });
    }
    var responses = read.state.reliability.responses || [];
    var watched = responses.filter(function (response) {
      return Boolean(response.monitoring);
    });
    if (responses.length && watched.length === responses.length) {
      out.push({
        delta: -1,
        text: "Every recorded failure response says who finds out."
      });
    }
    return out;
  };

  CONTRIBUTIONS["change-friction"] = function (read) {
    var out = [];
    var shared = read.decision("dq-shared-database");
    if (shared && shared.selectedOption === "opt-share-database") {
      out.push({
        delta: 1,
        text: "Neither system sharing the database can be changed alone."
      });
    }

    var platform = read.scenario.platform || {};
    var placements = read.state.platforms.placements || {};
    var requirements = platform.requirements || [];
    for (var i = 0; i < requirements.length; i += 1) {
      var seam = placements[requirements[i].id];
      if (seam && has(requirements[i].beyondSeam || [], seam)) {
        out.push({
          delta: 1,
          text: "A customisation outside the platform's published extension " +
            "model."
        });
        break;
      }
    }

    var decisions = read.state.decisions || [];
    var withoutTrigger = decisions.filter(function (decision) {
      return decision.selectedOption && !decision.revisitTrigger;
    });
    if (withoutTrigger.length) {
      out.push({
        delta: 1,
        text: withoutTrigger.length + " decision" +
          (withoutTrigger.length === 1 ? "" : "s") + " with nothing recorded " +
          "that would reopen it."
      });
    } else if (decisions.length) {
      out.push({
        delta: -1,
        text: "Every decision says what would reopen it."
      });
    }
    return out;
  };

  CONTRIBUTIONS["vendor-dependence"] = function (read) {
    var out = [];
    var placements = read.state.platforms.placements || {};
    var inside = Object.keys(placements).filter(function (key) {
      return placements[key] === "seam-config" ||
        placements[key] === "seam-extension";
    });
    if (inside.length) {
      out.push({
        delta: Math.min(2, inside.length),
        text: inside.length + " requirement" + (inside.length === 1 ? "" : "s") +
          " met inside the platform."
      });
    }

    var authorities = read.state.data.authorities || [];
    for (var i = 0; i < authorities.length; i += 1) {
      var zone = read.zoneOf(authorities[i].authority);
      var declared = zone ? read.zones[zone] : null;
      if (declared && declared.kind === "contracted") {
        var value = read.values[authorities[i].valueId];
        out.push({
          delta: 1,
          text: "A vendor's service is authoritative for " +
            (value ? value.name.toLowerCase() : authorities[i].valueId) + "."
        });
        break;
      }
    }

    var outside = Object.keys(placements).filter(function (key) {
      return placements[key] === "seam-beside" ||
        placements[key] === "seam-outside";
    });
    if (outside.length) {
      out.push({
        delta: -1,
        text: outside.length + " requirement" +
          (outside.length === 1 ? "" : "s") + " met outside the platform."
      });
    }
    return out;
  };

  CONTRIBUTIONS["consistency-pressure"] = function (read) {
    var out = [];
    var authorities = read.state.data.authorities || [];
    var overnight = 0;
    var unstated = 0;
    var immediate = 0;

    for (var i = 0; i < authorities.length; i += 1) {
      var record = authorities[i];
      var value = read.values[record.valueId];
      if (!value || !value.freshnessSensitive) { continue; }
      if (record.freshness === "fresh-overnight") { overnight += 1; }
      else if (!record.freshness || record.freshness === "fresh-unstated") {
        unstated += 1;
      } else if (record.freshness === "fresh-immediate") { immediate += 1; }
    }

    if (overnight) {
      out.push({
        delta: 1,
        text: overnight + " value" + (overnight === 1 ? "" : "s") +
          " somebody acts on is a day behind."
      });
    }
    if (unstated) {
      out.push({
        delta: 1,
        text: unstated + " freshness expectation" +
          (unstated === 1 ? "" : "s") + " not stated."
      });
    }

    var acceptance = read.decision("dq-order-acceptance");
    if (acceptance &&
        acceptance.selectedOption === "opt-accept-against-held-position") {
      out.push({
        delta: 1,
        text: "Acceptance is judged against a copy of somebody else's data."
      });
    }
    if (immediate) {
      out.push({
        delta: -1,
        text: immediate + " value" + (immediate === 1 ? "" : "s") +
          " read from the authority rather than a copy."
      });
    }
    return out;
  };

  /* -----------------------------------------------------------------------
     Assembling the profile
     --------------------------------------------------------------------- */

  function level(contributions) {
    if (!contributions.length) { return 0; }
    var total = 1;   /* anything recorded at all is at least Low */
    for (var i = 0; i < contributions.length; i += 1) {
      total += contributions[i].delta;
    }
    if (total < 1) { total = 1; }
    if (total > LEVELS.length - 1) { total = LEVELS.length - 1; }
    return total;
  }

  /**
   * @param {object} state    the learner's project
   * @param {object} pathway  APL_PATHWAY
   * @returns {{dimensions: Array, anyRecorded: boolean}}
   */
  function profile(state, pathway) {
    var read = readings(state, pathway.scenario, pathway.estate);
    var out = [];
    var anyRecorded = false;

    for (var i = 0; i < DIMENSIONS.length; i += 1) {
      var dimension = DIMENSIONS[i];
      var contributions = CONTRIBUTIONS[dimension.id](read) || [];
      var raised = contributions.filter(function (item) {
        return item.delta > 0;
      });
      var lowered = contributions.filter(function (item) {
        return item.delta < 0;
      });
      var position = level(contributions);
      if (position > 0) { anyRecorded = true; }
      out.push({
        id: dimension.id,
        label: dimension.label,
        meaning: dimension.meaning,
        level: position,
        levelId: LEVELS[position].id,
        levelLabel: LEVELS[position].label,
        /** How far along the five positions, for a chart. Not a percentage. */
        steps: LEVELS.length - 1,
        raisedBy: raised.map(function (item) { return item.text; }),
        loweredBy: lowered.map(function (item) { return item.text; })
      });
    }

    return { dimensions: out, anyRecorded: anyRecorded, levels: LEVELS };
  }

  /**
   * The profile as plain text, which is what a screen reader gets and what
   * the Architecture Design Pack carries. The chart is a second view of this.
   */
  function describe(result) {
    var lines = [];
    for (var i = 0; i < result.dimensions.length; i += 1) {
      var dimension = result.dimensions[i];
      lines.push(dimension.label + ": " + dimension.levelLabel);
      for (var j = 0; j < dimension.raisedBy.length; j += 1) {
        lines.push("  raised by: " + dimension.raisedBy[j]);
      }
      for (var k = 0; k < dimension.loweredBy.length; k += 1) {
        lines.push("  lowered by: " + dimension.loweredBy[k]);
      }
    }
    return lines.join("\n");
  }

  global.ArchitectureProfile = {
    LEVELS: LEVELS,
    DIMENSIONS: DIMENSIONS,
    profile: profile,
    describe: describe
  };
})(typeof window !== "undefined" ? window : this);
