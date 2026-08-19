/* =========================================================================
   Architecture Practice Lab — Architecture Design Pack
   -------------------------------------------------------------------------
   Turns the learner's cumulative project into the document they take away.

   THIS IS A THIRD EXPORT, AND IT IS NOT EITHER OF THE OTHER TWO

     components/copy-activity.js   the ACTIVITY, with no learner state.
                                   Built offline, committed, for a trainer
                                   reusing one interactive.

     components/artefact-export.js the learner's work inside ONE activity.
                                   Built in the browser at press time, and it
                                   travels into an exported copy.

     this file                     the learner's whole PROJECT, across nine
                                   stages. Built in the browser at press
                                   time, and it belongs only to the guided
                                   pathway.

     They share no code on purpose. The first two are opposites and were
     kept apart for that reason; this one is a different shape again — many
     stages, one document — and folding it into the artefact exporter would
     have muddled "the thing I just made" with "everything I have decided".

   NOTHING IS INVENTED
     A section is built from what is in the project or it says "Not yet
     developed." No section is padded with the scenario's own material to
     make the document look finished, and nothing is filled in with a
     plausible default. A half-built architecture produces a half-built pack,
     which is the honest output and also the useful one: it shows what is
     still missing.

   IT IS TEXT
     Markdown, so it pastes into a repository, a wiki or a pull request. The
     learner's own sentences go in as they were typed. Nothing here builds
     HTML, so nothing typed into the project can become markup anywhere.

   ES5, a global, no DOM and no network.
   ========================================================================= */

(function (global) {
  "use strict";

  var NOT_DEVELOPED = "_Not yet developed._";

  var COPY = {
    preamble:
      "Produced in Architecture Practice Lab from one guided exercise on a " +
      "fictional estate. It is a worked design, not a survey of a real " +
      "organisation, and every figure in the scenario behind it is invented.",
    incomplete:
      "Sections marked _Not yet developed_ are stages of the pathway that " +
      "have not been worked yet. Nothing has been filled in on your behalf.",
    noProject:
      "Nothing has been recorded yet. Work through a stage and the pack will " +
      "have something in it."
  };

  function index(collection, key) {
    var out = {};
    var items = collection || [];
    for (var i = 0; i < items.length; i += 1) {
      out[items[i][key || "id"]] = items[i];
    }
    return out;
  }

  function bullets(items) {
    var out = [];
    for (var i = 0; i < items.length; i += 1) {
      if (items[i]) { out.push("- " + items[i]); }
    }
    return out;
  }

  /* -----------------------------------------------------------------------
     One builder per section
     -----------------------------------------------------------------------
     Each returns an array of Markdown lines, or an empty array meaning "not
     developed". The mapping from a section id to its builder is the whole of
     the pack's structure, and the ORDER comes from data/pathway.json rather
     than from this file.
     --------------------------------------------------------------------- */

  function builders(state, pathway, derived) {
    var scenario = pathway.scenario;
    var estate = pathway.estate;
    var systems = index(estate.systems);
    var zones = index(scenario.zones);
    var values = index(scenario.values);
    var capabilities = index(scenario.capabilities);
    var runtimes = index(scenario.runtimes);
    var components = index(scenario.components);
    var controls = index(scenario.controls);
    var freshness = index(scenario.freshnessLevels);
    var failures = index(scenario.failureScenarios);
    var responseLabels = index(scenario.responseOptions);
    var questions = index(scenario.decisionQuestions);
    var drivers = index(scenario.candidateDrivers);
    var outcomes = index(scenario.candidateOutcomes);
    var constraints = index(scenario.candidateConstraints);
    var assumptions = index(scenario.candidateAssumptions);
    var openQuestions = index(scenario.candidateQuestions);
    var changes = index(scenario.changeTemplates);
    var waves = scenario.waves || [];
    var seams = index((scenario.platform || {}).seams);
    var requirements = index((scenario.platform || {}).requirements);

    function name(identifier) {
      return systems[identifier] ? systems[identifier].name : identifier;
    }

    function zoneOf(identifier) {
      return (state.identity.zones || {})[identifier] ||
        (scenario.estateZones || {})[identifier] || null;
    }

    function named(map, list) {
      var out = [];
      for (var i = 0; i < (list || []).length; i += 1) {
        var found = map[list[i]];
        if (found) { out.push(found.text || found.name || list[i]); }
      }
      return out;
    }

    return {
      brief: function () {
        if (!state.discovery.problemStatement) { return []; }
        var lines = [state.discovery.problemStatement, ""];
        var wanted = named(outcomes, state.discovery.outcomes);
        if (wanted.length) {
          lines.push("**Outcomes wanted**", "");
          lines = lines.concat(bullets(wanted), [""]);
        }
        var bound = named(constraints, state.discovery.constraints);
        if (bound.length) {
          lines.push("**Constraints**", "");
          lines = lines.concat(bullets(bound), [""]);
        }
        return lines;
      },

      drivers: function () {
        var lines = [];
        var kept = state.discovery.drivers || [];
        for (var i = 0; i < kept.length; i += 1) {
          var driver = drivers[kept[i]];
          if (!driver) { continue; }
          var evidence = (driver.evidence || []).length
            ? " (from " + driver.evidence.length + " recorded statement" +
              (driver.evidence.length === 1 ? "" : "s") + ")" : "";
          lines.push("- " + driver.text + evidence);
        }
        var own = state.discovery.ownDrivers || [];
        for (var j = 0; j < own.length; j += 1) {
          lines.push("- " + own[j].text + " (written, no evidence recorded)");
        }
        return lines;
      },

      context: function () {
        var lines = [];
        var ids = Object.keys(scenario.estateZones || {});
        var byZone = {};
        for (var i = 0; i < ids.length; i += 1) {
          var zone = zoneOf(ids[i]);
          if (!byZone[zone]) { byZone[zone] = []; }
          byZone[zone].push(name(ids[i]));
        }
        var zoneIds = Object.keys(byZone);
        if (!zoneIds.length) { return []; }
        for (var j = 0; j < zoneIds.length; j += 1) {
          var declared = zones[zoneIds[j]];
          lines.push("- **" + (declared ? declared.name : zoneIds[j]) +
            "** — " + byZone[zoneIds[j]].join(", "));
        }
        return lines;
      },

      responsibilities: function () {
        var assigned = state.systems.responsibilities || {};
        var keys = Object.keys(assigned);
        if (!keys.length) { return []; }
        var lines = ["| Responsibility | System |", "| --- | --- |"];
        for (var i = 0; i < keys.length; i += 1) {
          var capability = capabilities[keys[i]];
          if (!capability) { continue; }
          lines.push("| " + capability.name + " | " + name(assigned[keys[i]]) +
            " |");
        }
        var missing = (scenario.capabilities || []).filter(function (item) {
          return !assigned[item.id];
        });
        if (missing.length) {
          lines.push("");
          lines.push("Still unassigned: " + missing.map(function (item) {
            return item.name;
          }).join("; ") + ".");
        }
        return lines.length > 2 ? lines : [];
      },

      dependencies: function () {
        var confirmed = state.systems.confirmedDependencies || [];
        if (!confirmed.length) { return []; }
        var all = index(scenario.dependencies);
        var lines = [];
        for (var i = 0; i < confirmed.length; i += 1) {
          var dependency = all[confirmed[i]];
          if (!dependency) { continue; }
          lines.push("- " + name(dependency.from) + " depends on " +
            name(dependency.to) + " — " + dependency.note);
        }
        return lines;
      },

      decisions: function () {
        var recorded = (state.decisions || []).filter(function (decision) {
          return Boolean(decision.selectedOption);
        });
        if (!recorded.length) { return []; }
        var lines = [];
        for (var i = 0; i < recorded.length; i += 1) {
          var decision = recorded[i];
          var question = questions[decision.questionId];
          var option = question
            ? index(question.options)[decision.selectedOption] : null;
          lines.push("### " + (question ? question.question
            : decision.questionId));
          lines.push("");
          lines.push("**Decision.** " + (option ? option.label
            : decision.selectedOption));
          if (option) {
            lines.push("");
            lines.push("**What it gives.** " + option.gives);
            lines.push("");
            lines.push("**What it costs.** " + option.costs);
          }
          lines.push("");
          lines.push("**Why.** " + (decision.rationale || "_Not recorded._"));
          lines.push("");
          lines.push("**Trade-off accepted.** " +
            (decision.tradeoff || "_Not recorded._"));
          lines.push("");
          lines.push("**Revisit when.** " +
            (decision.revisitTrigger || "_Not recorded._"));
          lines.push("");
        }
        return lines;
      },

      integration: function () {
        var wires = state.integration.interfaces || [];
        if (!wires.length) { return []; }
        var lines = [
          "| From | To | Caller waits | Contract owner | If the other end is down |",
          "| --- | --- | --- | --- | --- |"
        ];
        for (var i = 0; i < wires.length; i += 1) {
          var wire = wires[i];
          lines.push("| " + name(wire.from) + " | " + name(wire.to) + " | " +
            (wire.style === "sync" ? "yes"
              : wire.style === "batch" ? "no, by file" : "no") + " | " +
            (wire.contractOwner ? name(wire.contractOwner) : "not stated") +
            " | " + (wire.onUnavailable
              ? String(wire.onUnavailable).replace(/^on-/, "").replace(/-/g, " ")
              : "not stated") + " |");
        }
        return lines;
      },

      identity: function () {
        var wires = state.integration.interfaces || [];
        var crossings = state.identity.crossings || {};
        var lines = [];
        var actors = state.identity.actors || [];
        var declaredActors = index(scenario.actors);
        if (actors.length) {
          lines.push("**Actors**", "");
          for (var a = 0; a < actors.length; a += 1) {
            var actor = declaredActors[actors[a]];
            if (!actor) { continue; }
            lines.push("- " + actor.name + " — " + actor.identitySource +
              ", in " + (zones[actor.zone] ? zones[actor.zone].name
                : actor.zone));
          }
          lines.push("");
        }
        var rows = [];
        for (var i = 0; i < wires.length; i += 1) {
          var wire = wires[i];
          var from = zoneOf(wire.from);
          var to = zoneOf(wire.to);
          if (!from || !to || from === to) { continue; }
          var control = controls[crossings[wire.id]];
          rows.push("| " + name(wire.from) + " (" +
            (zones[from] ? zones[from].name : from) + ") | " +
            name(wire.to) + " (" + (zones[to] ? zones[to].name : to) +
            ") | " + (control ? control.label : "nothing recorded") + " |");
        }
        if (rows.length) {
          lines.push("**Crossings**", "");
          lines.push("| From | To | What proves the caller |");
          lines.push("| --- | --- | --- |");
          lines = lines.concat(rows);
        }
        return lines;
      },

      data: function () {
        var authorities = state.data.authorities || [];
        if (!authorities.length) { return []; }
        var lines = [
          "| Value | Authority | Writers | Readers | How fresh |",
          "| --- | --- | --- | --- | --- |"
        ];
        for (var i = 0; i < authorities.length; i += 1) {
          var record = authorities[i];
          var value = values[record.valueId];
          lines.push("| " + (value ? value.name : record.valueId) + " | " +
            (record.authority ? name(record.authority) : "not stated") +
            " | " + ((record.writers || []).map(name).join(", ") ||
              "not stated") + " | " +
            ((record.readers || []).map(name).join(", ") || "none recorded") +
            " | " + (freshness[record.freshness]
              ? freshness[record.freshness].label : "not stated") + " |");
        }
        return lines;
      },

      runtime: function () {
        var placements = state.runtime.placements || {};
        var reachability = state.runtime.reachability || {};
        var keys = Object.keys(placements);
        if (!keys.length) { return []; }
        var lines = ["| Component | Runs on | Reached from |", "| --- | --- | --- |"];
        for (var i = 0; i < keys.length; i += 1) {
          var component = components[keys[i]];
          var runtime = runtimes[placements[keys[i]]];
          if (!component) { continue; }
          var zone = reachability[keys[i]];
          lines.push("| " + component.name + " | " +
            (runtime ? runtime.name : "not stated") + " | " +
            (zone && zones[zone] ? zones[zone].name : "not stated") + " |");
        }
        return lines;
      },

      platforms: function () {
        var placements = state.platforms.placements || {};
        var keys = Object.keys(placements);
        if (!keys.length) { return []; }
        var lines = ["| Requirement | Where it belongs |", "| --- | --- |"];
        for (var i = 0; i < keys.length; i += 1) {
          var requirement = requirements[keys[i]];
          var seam = seams[placements[keys[i]]];
          if (!requirement) { continue; }
          var flag = (requirement.beyondSeam || []).indexOf(
            placements[keys[i]]) >= 0
            ? " **(outside the published extension model)**" : "";
          lines.push("| " + requirement.text + " | " +
            (seam ? seam.label : placements[keys[i]]) + flag + " |");
        }
        return lines;
      },

      reliability: function () {
        var responses = state.reliability.responses || [];
        if (!responses.length) { return []; }
        var lines = [];
        for (var i = 0; i < responses.length; i += 1) {
          var response = responses[i];
          var failure = failures[response.scenarioId];
          if (!failure) { continue; }
          lines.push("### " + failure.name);
          lines.push("");
          lines.push("**What happens.** " +
            (responseLabels[response.effect]
              ? responseLabels[response.effect].label : "not stated"));
          lines.push("");
          lines.push("**Fallback.** " + (response.fallback || "_Not recorded._"));
          lines.push("");
          lines.push("**Who finds out.** " +
            (response.monitoring || "_Not recorded._"));
          lines.push("");
        }
        return lines;
      },

      profile: function () {
        if (!derived.profile || !derived.profile.anyRecorded) { return []; }
        var lines = [
          "An illustrative teaching model, not a measurement. Each pressure " +
          "has one of five positions and is moved only by the choices listed " +
          "under it.",
          ""
        ];
        var dimensions = derived.profile.dimensions;
        for (var i = 0; i < dimensions.length; i += 1) {
          var dimension = dimensions[i];
          if (!dimension.level) { continue; }
          lines.push("**" + dimension.label + " — " + dimension.levelLabel +
            "**");
          lines.push("");
          for (var j = 0; j < dimension.raisedBy.length; j += 1) {
            lines.push("- raised by: " + dimension.raisedBy[j]);
          }
          for (var k = 0; k < dimension.loweredBy.length; k += 1) {
            lines.push("- lowered by: " + dimension.loweredBy[k]);
          }
          lines.push("");
        }
        return lines;
      },

      risks: function () {
        if (!derived.review) { return []; }
        var lines = [];
        var tensions = derived.review.findings.filter(function (item) {
          return item.severity === "tension";
        });
        for (var i = 0; i < tensions.length; i += 1) {
          lines.push("- **" + tensions[i].title + "** — " +
            tensions[i].detail +
            (tensions[i].because.length
              ? " (" + tensions[i].because.filter(Boolean).join("; ") + ")"
              : ""));
        }
        return lines;
      },

      assumptions: function () {
        var kept = named(assumptions, state.discovery.assumptions);
        return bullets(kept);
      },

      questions: function () {
        var kept = named(openQuestions, state.discovery.openQuestions);
        var lines = bullets(kept);
        var unresolved = (state.decisions || []).filter(function (decision) {
          return decision.status === "revisit";
        });
        for (var i = 0; i < unresolved.length; i += 1) {
          var question = questions[unresolved[i].questionId];
          lines.push("- Marked for revisit: " +
            (question ? question.question : unresolved[i].questionId));
        }
        return lines;
      },

      coherence: function () {
        if (!derived.review) { return []; }
        var findings = derived.review.ordered;
        if (!findings.length) { return []; }
        var lines = [];
        for (var i = 0; i < findings.length; i += 1) {
          lines.push("- **" + findings[i].severityLabel + ".** " +
            findings[i].title + " — " + findings[i].detail);
        }
        return lines;
      },

      evolution: function () {
        var placements = state.evolution.waves || {};
        var keys = Object.keys(placements);
        if (!keys.length) { return []; }
        var lines = [];
        for (var i = 0; i < waves.length; i += 1) {
          var wave = waves[i];
          var inWave = keys.filter(function (key) {
            return placements[key] === wave.id;
          });
          if (!inWave.length) { continue; }
          lines.push("**" + wave.label + "**");
          lines.push("");
          for (var j = 0; j < inWave.length; j += 1) {
            var change = changes[inWave[j]];
            lines.push("- " + (change ? change.label : inWave[j]));
          }
          lines.push("");
        }
        return lines;
      }
    };
  }

  /* -----------------------------------------------------------------------
     Assembly
     --------------------------------------------------------------------- */

  /**
   * @param {object} state     the learner's project
   * @param {object} pathway   APL_PATHWAY
   * @param {object} derived   {review, profile} from the other components
   * @returns {{sections: Array, markdown: string, filename: string,
   *            developed: number, total: number}}
   */
  function build(state, pathway, derived) {
    var made = builders(state, pathway, derived || {});
    var declared = pathway.studio.packSections;
    var sections = [];
    var developed = 0;

    for (var i = 0; i < declared.length; i += 1) {
      var section = declared[i];
      var lines = made[section.id] ? made[section.id]() : [];
      if (lines.length) { developed += 1; }
      sections.push({
        id: section.id,
        title: section.title,
        developed: lines.length > 0,
        lines: lines
      });
    }

    var title = state.project.title || pathway.scenario.title;
    var out = ["# " + title, ""];
    out.push("Architecture Design Pack — " + pathway.scenario.summary);
    out.push("");
    out.push(COPY.preamble);
    out.push("");
    if (developed < sections.length) {
      out.push(COPY.incomplete);
      out.push("");
    }

    for (var j = 0; j < sections.length; j += 1) {
      out.push("## " + (j + 1) + ". " + sections[j].title);
      out.push("");
      if (sections[j].developed) {
        out = out.concat(sections[j].lines);
      } else {
        out.push(NOT_DEVELOPED);
      }
      out.push("");
    }

    /* Trailing blank lines collapse, so the document does not accumulate
       whitespace as sections are filled in. */
    var markdown = out.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";

    return {
      sections: sections,
      developed: developed,
      total: sections.length,
      filename: "architecture-design-pack",
      markdown: markdown
    };
  }

  global.ProjectPack = {
    COPY: COPY,
    NOT_DEVELOPED: NOT_DEVELOPED,
    build: build
  };
})(typeof window !== "undefined" ? window : this);
