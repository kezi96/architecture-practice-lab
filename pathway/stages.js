/* =========================================================================
   Architecture Practice Lab — the pathway's stage applications
   -------------------------------------------------------------------------
   One application per stage `kind`. Each renders the work a learner does at
   that stage, writes it into the project, and lets the page redraw the
   architecture and the findings from it.

   WHY THESE ARE NOT FORMS
     A form collects answers. Each of these asks the learner to look at
     something, decide what it means, and watch the architecture change as a
     result. The Discovery board makes them open a statement's source before
     it can be classified; the Decisions record shows, live, which of their
     own drivers each option would cost; the Systems map offers Contoso's own
     answer as information rather than as a correction.

   NOTHING IS MARKED
     No control on this page reports right or wrong. Where a choice has a
     consequence, the consequence is shown — as a finding beside the choice,
     as a change in the diagram, as a pressure that moved. Where the model
     cannot tell, it says what it can see and asks.

   NO innerHTML
     Everything is built with createElement and textContent, so nothing a
     learner types — or imports from a file — can become markup.

   ES5 and a global. Loaded after pathway/pathway.js, which exposes
   Pathway.register; both are deferred, so this runs before the page boots.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;
  var Pathway = global.Pathway;
  if (!Pathway) { return; }

  var ctl = Pathway.controller();
  var el = ctl.el;
  var clear = ctl.clear;
  var show = ctl.show;
  var SCENARIO = ctl.scenario;
  var ESTATE = ctl.estate;

  /* -----------------------------------------------------------------------
     Learner-facing prose
     -----------------------------------------------------------------------
     All of it here, out of the render functions, so it reads as writing.
     --------------------------------------------------------------------- */

  var COPY = {
    /* --- Discovery ---------------------------------------------------- */
    discoveryIntro:
      "Thirteen statements, from eleven people who do not entirely agree. " +
      "Open one, look at where it came from, and decide what kind of " +
      "statement it is. Only then are you offered what it would mean for the " +
      "architecture.",
    requestTitle: "What you were asked for",
    requestNote:
      "A request with a solution already inside it. The solution may still " +
      "be right. It has not yet been separated from the problem.",
    evidenceTitle: "What people told you",
    provenanceSummary: "Where this came from",
    classifyLabel: "What kind of statement is this?",
    classifyNone: "Not looked at yet",
    consequenceTitle: "What this could mean for the architecture",
    consequenceNote:
      "Keep what the architecture should be judged against. Leave the rest: " +
      "a brief that keeps everything is a transcript.",
    keep: "Keep",
    kept: "Kept",
    remove: "Remove",
    frameTitle: "Your architecture brief",
    frameNote:
      "This is what the rest of the pathway is judged against. Everything " +
      "here came from a statement you looked at, except anything you write " +
      "yourself.",
    statementLabel: "The problem, in your words",
    statementHint:
      "One or two sentences, with the solution left out of them.",
    ownDriverLabel: "Add a driver of your own",
    ownDriverHint:
      "Anything you write here has no evidence behind it, and the coherence " +
      "review will say so. That is not a criticism; it is the difference " +
      "between something you were told and something you believe.",
    ownDriverAdd: "Add it",
    frameEmpty: "Nothing kept yet.",
    classified: function (label) {
      return "Classified as " + label.toLowerCase() + ". What it could mean " +
        "is now offered under it.";
    },
    keptAnnounce: function (text) { return "Kept: " + text; },
    removedAnnounce: function (text) { return "Removed: " + text; },

    groups: {
      candidateDrivers: "Architectural driver",
      candidateOutcomes: "Outcome wanted",
      candidateConstraints: "Constraint",
      candidateAssumptions: "Assumption to check",
      candidateQuestions: "Open question"
    },

    /* --- Decisions ---------------------------------------------------- */
    decisionsIntro:
      "The request contains a choice nobody has made out loud. Make it, and " +
      "record why — including what it costs, and what would make you look " +
      "at it again.",
    optionsLegend: "Which direction?",
    supportsKept: function (text) { return "Serves a driver you kept: " + text; },
    opposesKept: function (text) { return "Works against a driver you kept: " + text; },
    givesLabel: "What it gives",
    costsLabel: "What it costs",
    rationaleLabel: "Why this one?",
    rationaleHint:
      "The reason, not the choice. Somebody arriving in a year needs to know " +
      "whether it still holds.",
    tradeoffLabel: "What you are accepting",
    tradeoffHint:
      "Every option here costs something. Naming it is what separates a " +
      "decision from a preference.",
    triggerLabel: "What would make you look at this again?",
    triggerHint: "One sentence. A condition, not a date.",
    triggerSuggestions: "Or take one of these:",
    triggerUse: "Use this",
    statusLabel: "Where this decision stands",
    statuses: {
      proposed: "Proposed",
      accepted: "Accepted",
      revisit: "Marked to revisit"
    },
    decisionAnnounce: function (label) {
      return "Recorded: " + label + ". The architecture brief now carries it.";
    },
    noDecisionsHere: "No decision is offered at this stage.",

    /* --- Systems ------------------------------------------------------ */
    systemsIntro:
      "Eight things somebody has to be answerable for. Give each of them a " +
      "system, and watch the picture above change as you do.",
    ownerLegend: "Which system is answerable?",
    noOwner: "Nobody yet",
    estateSays: function (name, note) {
      return "Contoso's estate puts this with " + name + ". " + note;
    },
    estateSilent:
      "The estate does not settle this one. Whatever you choose is a new " +
      "decision rather than a reading of what exists.",
    dependenciesTitle: "What the order path runs through",
    dependenciesNote:
      "Tick the dependencies an order actually passes through. Everything " +
      "you tick is something that can stop it.",
    dependenciesChanged: function (count) {
      return count + " dependencies are on the order path, and each of them " +
        "is somewhere an order can stop.";
    },
    responsibilitiesChanged: function (assigned, total) {
      return assigned + " of " + total + " responsibilities now have an owner.";
    },

    /* --- Shared ------------------------------------------------------- */
    choose: "Choose one",
    notStated: "Not stated",

    /* --- Integration --------------------------------------------------- */
    integrationIntro:
      "Draw the connections this architecture needs. For each one, say " +
      "which way it goes, whether the caller waits, who owns what crosses " +
      "it, and what the caller does when the other end is not there.",
    wiresTitle: "The connections you have drawn",
    wiresNote:
      "Everything here is on the architecture above, and the review below " +
      "reads it.",
    wiresEmpty:
      "Nothing drawn yet. Nothing has to be, and an architecture with no " +
      "connections is one system.",
    addWireTitle: "Draw a connection",
    addWireNote:
      "Both ends are systems in the estate. Drawing the same pair twice with " +
      "the same style replaces the first.",
    wireFrom: "From",
    wireTo: "To",
    wireStyle: "Does the caller wait?",
    wireOwner: "Who owns what crosses it?",
    wireFails: "What does the caller do when the other end is not there?",
    addWire: "Add it to the architecture",
    removeWire: "Remove",
    wireIncomplete: "Choose two different systems.",
    wireAdded: function (from, to, style) {
      return from + " to " + to + ", " + style.toLowerCase() + ".";
    },
    wireRemoved: function (from, to) {
      return "Removed: " + from + " to " + to + ".";
    },
    integrationChanged: function (count, waiting) {
      return count + " connection" + (count === 1 ? "" : "s") + " drawn, " +
        waiting + " of which make the caller wait.";
    },

    /* --- Identity ------------------------------------------------------- */
    identityIntro:
      "Put each system in a trust zone, admit the actors this architecture " +
      "has to deal with, and say what proves who is calling wherever a " +
      "connection leaves one zone for another.",
    zonesTitle: "Which zone is each system in?",
    zonesNote:
      "The estate's own answer is already here. Change it where you would " +
      "draw the line differently.",
    actorsTitle: "Who is calling",
    actorsNote:
      "Admit the ones this architecture has to deal with. An actor you have " +
      "not admitted is one nobody has designed for.",
    crossingsTitle: "Crossings",
    crossingsNote:
      "A connection between two zones is a crossing. It appears here by " +
      "itself, from the zones and the connections you have already recorded.",
    crossingsNone:
      "None of your connections leaves the zone it starts in. That is worth " +
      "knowing and is unlikely to survive the next stage.",
    crossingsNoWires:
      "No connections drawn yet. Crossings appear here when there is " +
      "something to cross.",
    crossingControl: "What proves who is calling?",
    identityChanged: function (crossings, actors) {
      return crossings + " crossing" + (crossings === 1 ? "" : "s") +
        " recorded, and " + actors + " actor" + (actors === 1 ? "" : "s") +
        " admitted.";
    },

    /* --- Data ----------------------------------------------------------- */
    dataIntro:
      "For each value that matters, name the system that decides it, say " +
      "which systems may write it, and state how old a copy of it is allowed " +
      "to be.",
    dataAuthority: "Which system decides this value?",
    dataWriters: "Which systems may write it?",
    dataFreshness: "How current does a reader's copy have to be?",
    dataChanged: function (count) {
      return count + " value" + (count === 1 ? "" : "s") +
        " now have an authority recorded.";
    },

    /* --- Runtime -------------------------------------------------------- */
    runtimeIntro:
      "Put each component somewhere it can actually run, and say what has " +
      "to be able to reach it.",
    runtimeWhere: "Where does it run?",
    runtimeReach: "What has to be able to reach it?",
    needsUnattended: "Runs with nobody signed in.",
    needsAvailable: "Has to stay available.",
    needsReachable: "Something outside has to reach it.",
    runtimeChanged: function (placed, total) {
      return placed + " of " + total + " components placed.";
    },

    /* --- Platforms ------------------------------------------------------- */
    platformIntro:
      "Contoso bought a customer platform. For each of these requirements, " +
      "decide where it belongs relative to it — and read what that costs " +
      "before you move on.",
    platformWhere: "Where does this belong?",
    platformInside:
      "Inside what the product supports. It survives an upgrade, and " +
      "somebody still owns whatever was written.",
    platformBeyond:
      "Upgrade pressure. This depends on behaviour outside the platform's " +
      "published extension model.",
    platformPlaced: function (label) { return label + "."; },
    platformChanged: function (placed, total) {
      return placed + " of " + total + " requirements placed.";
    },

    /* --- Reliability ----------------------------------------------------- */
    reliabilityIntro:
      "Run each failure against the architecture you have built. What stops " +
      "is worked out from your own connections, so it changes when you " +
      "change one. Then decide what should happen instead.",
    runFailure: "Run it against my architecture",
    runFailureDone: function (name) {
      return name + ". What stops is below.";
    },
    failureEffect: "What should happen?",
    failureFallback: "What happens instead?",
    failureFallbackHint:
      "The behaviour you would design. A fallback is a second thing to " +
      "build, operate and test.",
    failureMonitoring: "Who finds out, and how?",
    failureMonitoringHint:
      "Before or after the customer. A plan nobody would notice failing is " +
      "not a plan.",
    stressResult: "What your architecture does",
    stressNoWires:
      "Nothing to run against. Draw some connections at the Integration " +
      "stage and this will have something to say.",
    stressStopped: function (names) {
      return "Cannot complete: " + names + ".";
    },
    stressNothingStopped:
      "Nothing on your architecture stops. Either this failure does not " +
      "touch anything you have connected, or every caller has already said " +
      "what it does without the other end.",
    stressLost: function (names) {
      return "Responsibilities that stop with them: " + names + ".";
    },
    stressNoResponsibilities:
      "No responsibility you assigned sits on a system that stops. Assigning " +
      "them at the Systems stage is what makes this sentence useful.",
    reliabilityChanged: function (answered, total) {
      return answered + " of " + total + " failure scenarios have a recorded " +
        "behaviour.";
    },

    /* --- The Studio --------------------------------------------------- */
    studioReady: "Your architecture is ready to inspect.",
    studioIntro:
      "Everything you have decided, in one place. Switch the lens above, " +
      "read the review, and go back to any stage that needs another look.",
    inspectTitle: "Inspect one system",
    inspectNote:
      "Everything the project records about one system, in one place. Seven " +
      "lenses cannot do this: the runtime view knows where it runs and the " +
      "data view knows what it decides, and neither can show you both.",
    inspectChoose: "Which system?",
    inspectNothing: "Choose a system to see what your project says about it.",
    inspectAnnounce: function (name) {
      return name + ". Everything recorded about it is below.";
    },
    inspectZone: "Trust zone",
    inspectResponsible: "Answerable for",
    inspectConnections: "Connections",
    inspectDecides: "Authoritative for",
    inspectRuns: "Components and where they run",
    inspectFindings: "Findings that mention it",
    inspectNone: "Nothing recorded",
    inspectNoFindings: "None",
    inspectCalls: function (other, style) {
      return "calls " + other + " (" + style + ")";
    },
    inspectCalledBy: function (other, style) {
      return "called by " + other + " (" + style + ")";
    },

    studioStressTitle: "Stress it again",
    studioStressNote:
      "The same run as the Reliability stage, here so that revising a " +
      "decision and seeing what it did do not need two pages.",
    studioStressChoose: "Which failure?",

    evolutionTitle: "Evolution and sequencing",
    evolutionNote:
      "These are generated from the findings your architecture actually " +
      "raised. Put them in an order, and read what the order costs.",
    evolutionEmpty:
      "Nothing suggested. Either the architecture has no findings to act on " +
      "yet, or everything raised has been resolved rather than deferred.",
    evolutionWhen: "When?",
    evolutionUnplaced: "Not sequenced",
    evolutionPlanTitle: "The plan as it stands",
    evolutionWaveEmpty: "Nothing here yet.",

    coherenceTitle: "Architecture coherence",
    coherenceNote:
      "Deterministic, and not a mark. Each line names the choices it rests " +
      "on. Change either one and the line changes with it.",
    coherenceEmpty:
      "Nothing to report yet. Work through a stage and this fills in.",
    coherenceCounts: function (counts) {
      return counts.tension + " tension" + (counts.tension === 1 ? "" : "s") +
        ", " + counts.review + " to review, " + counts.good + " sound.";
    },
    profileTitle: "Architecture pressure profile",
    profileNote:
      "A teaching visual, not a measurement. Six pressures, five positions " +
      "each, and nothing is added up — they trade against each other, and a " +
      "total would hide exactly that.",
    profileEmpty:
      "Nothing recorded yet. Each pressure moves only when a choice you made " +
      "moves it.",
    raisedBy: "Raised by",
    loweredBy: "Lowered by",
    packTitle: "Architecture Design Pack",
    packNote:
      "Built from your project and nothing else. A section you have not " +
      "worked says so rather than being filled in for you.",
    packProgress: function (developed, total) {
      return developed + " of " + total + " sections developed.";
    },
    packCopy: "Copy concise Markdown",
    packPrint: "Print or save the report",
    packNotDeveloped: "Not yet developed",
    packCopied:
      "Copied as Markdown. Paste it into a repository, a wiki or a ticket.",
    packCopyFailed:
      "This browser would not let the page copy for you. Use Print or save " +
      "instead."
  };

  /* -----------------------------------------------------------------------
     Small builders
     --------------------------------------------------------------------- */

  var uid = 0;

  function nextId(prefix) {
    uid += 1;
    return prefix + "-" + uid;
  }

  function panel(title, note) {
    var node = el("div", "pathway-panel");
    node.appendChild(el("h4", "pathway-panel__title", title));
    if (note) { node.appendChild(el("p", "pathway-panel__note", note)); }
    return node;
  }

  function board(container, split) {
    var node = el("div", "pathway-board" + (split ? " pathway-board--split" : ""));
    container.appendChild(node);
    return node;
  }

  function button(label, className, onClick) {
    var node = el("button", className || "button button--secondary", label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function textField(labelText, value, hint, onInput, options) {
    var settings = options || {};
    var wrap = el("div", "control");
    var head = el("div", "control__header");
    var identifier = nextId(settings.prefix || "field");
    var label = el("label", "control__label", labelText);
    label.setAttribute("for", identifier);
    head.appendChild(label);
    wrap.appendChild(head);

    var input = doc.createElement(settings.multiline ? "textarea" : "input");
    input.id = identifier;
    if (!settings.multiline) { input.type = "text"; }
    if (settings.multiline) { input.rows = settings.rows || 3; }
    input.setAttribute("maxlength", String(settings.maxLength || 300));
    input.setAttribute("autocomplete", "off");
    input.value = value || "";
    input.addEventListener("input", function () { onInput(input.value); });
    wrap.appendChild(input);

    if (hint) { wrap.appendChild(el("p", "control__hint", hint)); }
    return { node: wrap, input: input };
  }

  function selectField(labelText, options, selected, onChange) {
    var wrap = el("div", "control");
    var head = el("div", "control__header");
    var identifier = nextId("choice");
    var label = el("label", "control__label", labelText);
    label.setAttribute("for", identifier);
    head.appendChild(label);
    wrap.appendChild(head);

    var select = doc.createElement("select");
    select.id = identifier;
    for (var i = 0; i < options.length; i += 1) {
      var option = doc.createElement("option");
      option.value = options[i].value;
      option.textContent = options[i].label;
      if (options[i].value === selected) { option.selected = true; }
      select.appendChild(option);
    }
    select.addEventListener("change", function () { onChange(select.value); });
    wrap.appendChild(select);
    return { node: wrap, select: select };
  }

  function radioGroup(legendText, options, selected, onChange) {
    var group = doc.createElement("fieldset");
    var legend = doc.createElement("legend");
    legend.textContent = legendText;
    group.appendChild(legend);
    var name = nextId("group");

    for (var i = 0; i < options.length; i += 1) {
      var option = options[i];
      var label = el("label", "control--choice");
      var input = doc.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = option.value;
      if (option.value === selected) { input.checked = true; }
      input.addEventListener("change", (function (value) {
        return function () { onChange(value); };
      }(option.value)));
      label.appendChild(input);
      label.appendChild(doc.createTextNode(" " + option.label));
      if (option.note) {
        label.appendChild(el("span", "pathway-choice__source", option.note));
      }
      group.appendChild(label);
    }
    return group;
  }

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

  function without(items, wanted) {
    var out = [];
    for (var i = 0; i < items.length; i += 1) {
      if (items[i] !== wanted) { out.push(items[i]); }
    }
    return out;
  }

  var SYSTEMS = index(ESTATE.systems);

  function systemName(identifier) {
    return SYSTEMS[identifier] ? SYSTEMS[identifier].name : identifier;
  }

  /* =======================================================================
     Decisions, shared
     -----------------------------------------------------------------------
     A decision is offered at whichever stage can answer it, so this is
     called from more than one application rather than living inside the
     Decisions one. Which stage offers which is declared in the scenario.
     ===================================================================== */

  function decisionsFor(stageId) {
    var out = [];
    var questions = SCENARIO.decisionQuestions || [];
    for (var i = 0; i < questions.length; i += 1) {
      if (questions[i].stage === stageId) { out.push(questions[i]); }
    }
    return out;
  }

  function recordFor(questionId) {
    var decisions = ctl.state().decisions || [];
    for (var i = 0; i < decisions.length; i += 1) {
      if (decisions[i].questionId === questionId) { return decisions[i]; }
    }
    return null;
  }

  function writeDecision(questionId, change, reason) {
    ctl.update(function (project) {
      var found = null;
      for (var i = 0; i < project.decisions.length; i += 1) {
        if (project.decisions[i].questionId === questionId) {
          found = project.decisions[i];
        }
      }
      if (!found) {
        found = {
          id: "dec-" + questionId, questionId: questionId,
          selectedOption: "", rationale: "", tradeoff: "",
          revisitTrigger: "", driverRefs: [], status: "proposed"
        };
        project.decisions.push(found);
      }
      change(found);
    }, reason);
  }

  var DRIVERS = index(SCENARIO.candidateDrivers);

  function driverText(identifier) {
    return DRIVERS[identifier] ? DRIVERS[identifier].text : identifier;
  }

  /** One decision record, drawn against the drivers the learner kept. */
  function renderDecision(question) {
    var record = recordFor(question.id) || {};
    var kept = ctl.state().discovery.drivers || [];
    var node = panel(question.question, question.note || "");

    var options = [];
    for (var i = 0; i < question.options.length; i += 1) {
      var option = question.options[i];
      var notes = [];
      for (var s = 0; s < (option.supports || []).length; s += 1) {
        if (has(kept, option.supports[s])) {
          notes.push(COPY.supportsKept(driverText(option.supports[s])));
        }
      }
      for (var o = 0; o < (option.opposes || []).length; o += 1) {
        if (has(kept, option.opposes[o])) {
          notes.push(COPY.opposesKept(driverText(option.opposes[o])));
        }
      }
      options.push({
        value: option.id,
        label: option.label,
        note: notes.join(" ")
      });
    }

    var consequence = el("dl", "pathway-record");

    /* Chosen in place: the radio the learner just pressed stays where it is,
       and only what the choice means is rewritten under it. */
    function paintConsequence() {
      clear(consequence);
      var picked = recordFor(question.id);
      var chosen = picked && picked.selectedOption
        ? index(question.options)[picked.selectedOption] : null;
      if (!chosen) { return; }
      consequence.appendChild(el("dt", null, COPY.givesLabel));
      consequence.appendChild(el("dd", null, chosen.gives));
      consequence.appendChild(el("dt", null, COPY.costsLabel));
      consequence.appendChild(el("dd", null, chosen.costs));
    }

    node.appendChild(radioGroup(COPY.optionsLegend, options,
      record.selectedOption, function (value) {
        writeDecision(question.id, function (found) {
          found.selectedOption = value;
        }, "decision");
        ctl.markApplied(question.stage);
        ctl.announce(COPY.decisionAnnounce(
          index(question.options)[value].label));
        paintConsequence();
      }));

    paintConsequence();
    node.appendChild(consequence);

    node.appendChild(textField(COPY.rationaleLabel, record.rationale,
      COPY.rationaleHint, function (value) {
        writeDecision(question.id, function (found) {
          found.rationale = value;
        }, "rationale");
      }, { multiline: true, maxLength: 700, prefix: "why" }).node);

    node.appendChild(textField(COPY.tradeoffLabel, record.tradeoff,
      COPY.tradeoffHint, function (value) {
        writeDecision(question.id, function (found) {
          found.tradeoff = value;
        }, "tradeoff");
      }, { multiline: true, maxLength: 700, prefix: "cost" }).node);

    var trigger = textField(COPY.triggerLabel, record.revisitTrigger,
      COPY.triggerHint, function (value) {
        writeDecision(question.id, function (found) {
          found.revisitTrigger = value;
        }, "trigger");
      }, { maxLength: 300, prefix: "trigger" });
    node.appendChild(trigger.node);

    if ((question.revisitTriggers || []).length) {
      node.appendChild(el("p", "pathway-panel__note", COPY.triggerSuggestions));
      var suggestions = el("ul", "pathway-choices");
      for (var t = 0; t < question.revisitTriggers.length; t += 1) {
        var item = el("li", "pathway-choice");
        item.appendChild(el("span", null, question.revisitTriggers[t]));
        var actions = el("div", "pathway-choice__actions");
        actions.appendChild(button(COPY.triggerUse, null,
          (function (text) {
            return function () {
              trigger.input.value = text;
              writeDecision(question.id, function (found) {
                found.revisitTrigger = text;
              }, "trigger");
            };
          }(question.revisitTriggers[t]))));
        item.appendChild(actions);
        suggestions.appendChild(item);
      }
      node.appendChild(suggestions);
    }

    node.appendChild(selectField(COPY.statusLabel, [
      { value: "proposed", label: COPY.statuses.proposed },
      { value: "accepted", label: COPY.statuses.accepted },
      { value: "revisit", label: COPY.statuses.revisit }
    ], record.status || "proposed", function (value) {
      writeDecision(question.id, function (found) {
        found.status = value;
      }, "status");
    }).node);

    return node;
  }

  function decisionLines(stageId) {
    var questions = decisionsFor(stageId);
    var lines = [];
    for (var i = 0; i < questions.length; i += 1) {
      var record = recordFor(questions[i].id);
      if (!record || !record.selectedOption) { continue; }
      var option = index(questions[i].options)[record.selectedOption];
      lines.push(questions[i].question + " — " +
        (option ? option.label : record.selectedOption) +
        (record.revisitTrigger ? ", revisited when: " + record.revisitTrigger
          : ", with no revisit trigger yet"));
    }
    return lines;
  }

  /* =======================================================================
     Discovery — the evidence board
     ===================================================================== */

  /* The brief panel, so a change made in the evidence column can update it
     without rebuilding the column the learner's focus is in. NOTHING in
     these applications rebuilds the control that was just used: a keyboard
     user who presses Keep and lands back at the top of the document has
     been thrown out of their own work. */
  var discoveryFrame = null;

  var GROUPS = ["candidateDrivers", "candidateOutcomes", "candidateConstraints",
    "candidateAssumptions", "candidateQuestions"];

  var GROUP_STATE = {
    candidateDrivers: "drivers",
    candidateOutcomes: "outcomes",
    candidateConstraints: "constraints",
    candidateAssumptions: "assumptions",
    candidateQuestions: "openQuestions"
  };

  /** Everything in the scenario that cites one piece of evidence. */
  function consequencesOf(evidenceId) {
    var out = [];
    for (var g = 0; g < GROUPS.length; g += 1) {
      var group = GROUPS[g];
      var items = SCENARIO[group] || [];
      for (var i = 0; i < items.length; i += 1) {
        if (has(items[i].evidence, evidenceId)) {
          out.push({ group: group, item: items[i] });
        }
      }
    }
    return out;
  }

  function keptIn(group) {
    return ctl.state().discovery[GROUP_STATE[group]] || [];
  }

  function toggleKept(group, identifier, text) {
    var key = GROUP_STATE[group];
    var isKept = has(keptIn(group), identifier);
    ctl.update(function (project) {
      project.discovery[key] = isKept
        ? without(project.discovery[key], identifier)
        : project.discovery[key].concat([identifier]);
    }, "discovery");
    ctl.markApplied("discovery");
    ctl.announce(isKept ? COPY.removedAnnounce(text)
      : COPY.keptAnnounce(text));
  }

  Pathway.register("evidence-board", {
    render: function (container, stage) {
      container.appendChild(el("p", "prose", COPY.discoveryIntro));
      var split = board(container, true);
      var left = el("div");
      var right = el("div");
      split.appendChild(left);
      split.appendChild(right);

      /* --- the request ------------------------------------------------ */
      var request = panel(COPY.requestTitle, COPY.requestNote);
      var quote = el("blockquote", "pathway-evidence__quote",
        SCENARIO.request.quote);
      request.appendChild(quote);
      request.appendChild(el("p", "pathway-evidence__who",
        SCENARIO.request.speaker + " — " + SCENARIO.request.channel));
      left.appendChild(request);

      /* --- the evidence ----------------------------------------------- */
      var evidencePanel = panel(COPY.evidenceTitle, "");
      var list = el("ul", "pathway-evidence");
      evidencePanel.appendChild(list);
      left.appendChild(evidencePanel);

      for (var i = 0; i < SCENARIO.evidence.length; i += 1) {
        list.appendChild(evidenceCard(SCENARIO.evidence[i]));
      }

      /* --- the brief -------------------------------------------------- */
      var frame = panel(COPY.frameTitle, COPY.frameNote);
      frame.setAttribute("data-hook", "frame");
      right.appendChild(frame);
      discoveryFrame = frame;
      renderFrame(frame);
    },

    changed: function () {
      var discovery = ctl.state().discovery;
      var lines = [];
      var total = discovery.drivers.length + discovery.ownDrivers.length +
        discovery.outcomes.length + discovery.constraints.length +
        discovery.assumptions.length + discovery.openQuestions.length;
      if (!discovery.problemStatement && !total) { return []; }

      lines.push(discovery.problemStatement
        ? "The brief now states the problem and carries " + total +
          " item" + (total === 1 ? "" : "s") + " from the evidence."
        : "The brief carries " + total + " item" + (total === 1 ? "" : "s") +
          " from the evidence, and no problem statement yet.");

      for (var g = 0; g < GROUPS.length; g += 1) {
        var kept = keptIn(GROUPS[g]);
        if (!kept.length) { continue; }
        lines.push(COPY.groups[GROUPS[g]] + ": " + kept.length);
      }
      if (discovery.ownDrivers.length) {
        lines.push("Drivers you wrote yourself: " +
          discovery.ownDrivers.length);
      }
      return lines;
    }
  });

  function evidenceCard(evidence) {
    var item = el("li", "pathway-evidence__item");
    if (has(ctl.state().discovery.reviewed, evidence.id)) {
      item.setAttribute("data-reviewed", "");
    }

    item.appendChild(el("blockquote", "pathway-evidence__quote",
      evidence.quote));
    item.appendChild(el("p", "pathway-evidence__who", evidence.speaker));

    var provenance = doc.createElement("details");
    var summary = doc.createElement("summary");
    summary.textContent = COPY.provenanceSummary;
    provenance.appendChild(summary);
    provenance.appendChild(el("p", "pathway-evidence__source",
      evidence.source));
    provenance.appendChild(el("p", "pathway-evidence__source",
      evidence.provenance));
    provenance.addEventListener("toggle", function () {
      if (!provenance.open) { return; }
      if (has(ctl.state().discovery.reviewed, evidence.id)) { return; }
      ctl.update(function (project) {
        project.discovery.reviewed.push(evidence.id);
      }, "reviewed");
      item.setAttribute("data-reviewed", "");
    });
    item.appendChild(provenance);

    var controls = el("div", "pathway-evidence__controls");
    var classifications = [{ value: "", label: COPY.classifyNone }];
    for (var c = 0; c < SCENARIO.classifications.length; c += 1) {
      classifications.push({
        value: SCENARIO.classifications[c].id,
        label: SCENARIO.classifications[c].label
      });
    }
    var consequences = el("div");

    controls.appendChild(selectField(COPY.classifyLabel, classifications,
      ctl.state().discovery.classified[evidence.id] || "",
      function (value) {
        ctl.update(function (project) {
          if (value) { project.discovery.classified[evidence.id] = value; }
          else { delete project.discovery.classified[evidence.id]; }
        }, "classified");
        var chosen = index(SCENARIO.classifications)[value];
        if (chosen) {
          ctl.announce(COPY.classified(chosen.label));
          ctl.markApplied("discovery");
        }
        renderConsequences(consequences, evidence);
      }).node);
    item.appendChild(controls);

    item.appendChild(consequences);
    renderConsequences(consequences, evidence);
    return item;
  }

  /**
   * What a statement could mean, offered only once it has been classified.
   *
   * The gate is deliberate. Being handed the architectural consequence of a
   * quote you have not read is the thing this stage exists to stop.
   */
  function renderConsequences(container, evidence) {
    clear(container);
    if (!ctl.state().discovery.classified[evidence.id]) { return; }

    var found = consequencesOf(evidence.id);
    if (!found.length) { return; }

    container.appendChild(el("p", "pathway-panel__note",
      COPY.consequenceTitle));
    var list = el("ul", "pathway-choices");
    for (var i = 0; i < found.length; i += 1) {
      list.appendChild(consequenceRow(found[i]));
    }
    container.appendChild(list);
  }

  function consequenceRow(entry) {
    var row = el("li", "pathway-choice");
    row.appendChild(el("span", "pathway-lab__level",
      COPY.groups[entry.group]));
    row.appendChild(el("p", "pathway-choice__label", entry.item.text));
    if (entry.item.note) {
      row.appendChild(el("p", "pathway-choice__source", entry.item.note));
    }

    var actions = el("div", "pathway-choice__actions");
    var toggle = button("", "", function () {
      toggleKept(entry.group, entry.item.id, entry.item.text);
      paint();
      if (discoveryFrame) { renderFrame(discoveryFrame); }
    });

    function paint() {
      var isKept = has(keptIn(entry.group), entry.item.id);
      row.className = "pathway-choice" +
        (isKept ? " pathway-choice--kept" : "");
      toggle.textContent = isKept ? COPY.remove : COPY.keep;
      toggle.className = isKept ? "button button--secondary"
        : "button button--primary";
    }

    paint();
    actions.appendChild(toggle);
    row.appendChild(actions);
    return row;
  }

  function renderFrame(frame) {
    /* The panel keeps its heading and note; everything below is rebuilt. */
    while (frame.children.length > 2) {
      frame.removeChild(frame.lastChild);
    }
    var discovery = ctl.state().discovery;

    frame.appendChild(textField(COPY.statementLabel, discovery.problemStatement,
      COPY.statementHint, function (value) {
        ctl.store().update(function (project) {
          project.discovery.problemStatement =
            global.ProjectStore.text(value, 700);
        }, "statement");
        ctl.markApplied("discovery");
      }, { multiline: true, rows: 4, maxLength: 700,
        prefix: "statement" }).node);

    var anything = false;
    for (var g = 0; g < GROUPS.length; g += 1) {
      var group = GROUPS[g];
      var kept = keptIn(group);
      if (!kept.length) { continue; }
      anything = true;
      frame.appendChild(el("h5", "pathway-panel__title", COPY.groups[group]));
      var list = el("ul", "pathway-choices");
      var declared = index(SCENARIO[group]);
      for (var i = 0; i < kept.length; i += 1) {
        list.appendChild(frameRow(group, kept[i],
          declared[kept[i]] ? declared[kept[i]].text : kept[i], frame));
      }
      frame.appendChild(list);
    }

    if (discovery.ownDrivers.length) {
      anything = true;
      frame.appendChild(el("h5", "pathway-panel__title",
        COPY.groups.candidateDrivers + " (yours)"));
      var own = el("ul", "pathway-choices");
      for (var o = 0; o < discovery.ownDrivers.length; o += 1) {
        own.appendChild(ownDriverRow(discovery.ownDrivers[o], frame));
      }
      frame.appendChild(own);
    }

    if (!anything) {
      frame.appendChild(el("p", "pathway-panel__note", COPY.frameEmpty));
    }

    var writer = textField(COPY.ownDriverLabel, "", COPY.ownDriverHint,
      function () {}, { maxLength: 300, prefix: "own" });
    var add = el("div", "pathway-choice__actions");
    add.appendChild(button(COPY.ownDriverAdd, "button button--secondary",
      function () {
        var text = global.ProjectStore.line(writer.input.value, 300);
        if (!text) { return; }
        ctl.update(function (project) {
          project.discovery.ownDrivers.push({
            id: "own-" + (project.discovery.ownDrivers.length + 1),
            text: text
          });
        }, "own-driver");
        ctl.markApplied("discovery");
        ctl.announce(COPY.keptAnnounce(text));
        renderFrame(frame);
      }));
    writer.node.appendChild(add);
    frame.appendChild(writer.node);
  }

  function frameRow(group, identifier, text, frame) {
    var row = el("li", "pathway-choice pathway-choice--kept");
    row.appendChild(el("p", "pathway-choice__label", text));
    var actions = el("div", "pathway-choice__actions");
    actions.appendChild(button(COPY.remove, null, function () {
      toggleKept(group, identifier, text);
      renderFrame(frame);
    }));
    row.appendChild(actions);
    return row;
  }

  function ownDriverRow(driver, frame) {
    var row = el("li", "pathway-choice pathway-choice--kept");
    row.appendChild(el("p", "pathway-choice__label", driver.text));
    var actions = el("div", "pathway-choice__actions");
    actions.appendChild(button(COPY.remove, null, function () {
      ctl.update(function (project) {
        var kept = [];
        for (var i = 0; i < project.discovery.ownDrivers.length; i += 1) {
          if (project.discovery.ownDrivers[i].id !== driver.id) {
            kept.push(project.discovery.ownDrivers[i]);
          }
        }
        project.discovery.ownDrivers = kept;
      }, "own-driver");
      ctl.announce(COPY.removedAnnounce(driver.text));
      renderFrame(frame);
    }));
    row.appendChild(actions);
    return row;
  }

  /* =======================================================================
     Decisions — the record
     ===================================================================== */

  Pathway.register("decision-record", {
    render: function (container, stage) {
      container.appendChild(el("p", "prose", COPY.decisionsIntro));
      var holder = el("div", "pathway-board");
      holder.setAttribute("data-hook", "decisions");
      container.appendChild(holder);
      drawDecisions(holder, stage.id);
    },
    changed: function (stage) {
      var lines = decisionLines(stage.id);
      if (!lines.length) { return []; }
      return ["Your architecture now carries " + lines.length +
        " recorded decision" + (lines.length === 1 ? "" : "s") + "."]
        .concat(lines);
    }
  });

  function drawDecisions(holder, stageId) {
    clear(holder);
    var questions = decisionsFor(stageId);
    if (!questions.length) {
      holder.appendChild(el("p", "pathway-panel__note", COPY.noDecisionsHere));
      return;
    }
    for (var i = 0; i < questions.length; i += 1) {
      holder.appendChild(renderDecision(questions[i]));
    }
  }

  /* =======================================================================
     Systems — the responsibility map
     ===================================================================== */

  Pathway.register("responsibility-map", {
    render: function (container) {
      container.appendChild(el("p", "prose", COPY.systemsIntro));
      var split = board(container, true);
      var left = el("div");
      left.setAttribute("data-hook", "responsibilities");
      var right = el("div");
      split.appendChild(left);
      split.appendChild(right);

      drawResponsibilities(left);

      var dependencies = panel(COPY.dependenciesTitle, COPY.dependenciesNote);
      var list = el("ul", "pathway-choices");
      for (var i = 0; i < SCENARIO.dependencies.length; i += 1) {
        list.appendChild(dependencyRow(SCENARIO.dependencies[i]));
      }
      dependencies.appendChild(list);
      right.appendChild(dependencies);
    },
    changed: function () {
      var assigned = ctl.state().systems.responsibilities || {};
      var keys = Object.keys(assigned);
      if (!keys.length) { return []; }
      var capabilities = index(SCENARIO.capabilities);
      var lines = [COPY.responsibilitiesChanged(keys.length,
        SCENARIO.capabilities.length)];
      for (var i = 0; i < keys.length; i += 1) {
        var capability = capabilities[keys[i]];
        if (!capability) { continue; }
        lines.push(capability.name + " — " + systemName(assigned[keys[i]]));
      }
      var confirmed = ctl.state().systems.confirmedDependencies || [];
      if (confirmed.length) {
        lines.push(COPY.dependenciesChanged(confirmed.length));
      }
      return lines;
    }
  });

  function drawResponsibilities(holder) {
    clear(holder);
    var assigned = ctl.state().systems.responsibilities || {};

    for (var i = 0; i < SCENARIO.capabilities.length; i += 1) {
      var capability = SCENARIO.capabilities[i];
      var node = panel(capability.name, "");
      var options = [{ value: "", label: COPY.noOwner }];
      for (var c = 0; c < capability.candidates.length; c += 1) {
        options.push({
          value: capability.candidates[c],
          label: systemName(capability.candidates[c])
        });
      }
      /* Contoso's own answer, offered as information AFTER the learner has
         chosen. Before the choice it would be the answer key, and it is
         written in place so the radio just pressed keeps focus. */
      var estate = el("p", "pathway-panel__note");

      node.appendChild(radioGroup(COPY.ownerLegend, options,
        assigned[capability.id] || "",
        (function (item, note) {
          return function (value) {
            ctl.update(function (project) {
              if (value) {
                project.systems.responsibilities[item.id] = value;
              } else {
                delete project.systems.responsibilities[item.id];
              }
            }, "responsibility");
            ctl.markApplied("systems");
            ctl.announce(item.name + ": " + (value ? systemName(value)
              : COPY.noOwner.toLowerCase()));
            paintEstate(item, note, Boolean(value));
          };
        }(capability, estate))));

      node.appendChild(estate);
      paintEstate(capability, estate, Boolean(assigned[capability.id]));
      holder.appendChild(node);
    }
  }

  function paintEstate(capability, node, chosen) {
    node.textContent = !chosen ? ""
      : capability.estateAuthority
        ? COPY.estateSays(systemName(capability.estateAuthority),
          capability.estateNote)
        : COPY.estateSilent;
  }

  function dependencyRow(dependency) {
    var confirmed = has(ctl.state().systems.confirmedDependencies,
      dependency.id);
    var row = el("li", "pathway-choice" +
      (confirmed ? " pathway-choice--kept" : ""));
    var label = el("label", "pathway-choice__label");
    var input = doc.createElement("input");
    input.type = "checkbox";
    input.checked = confirmed;
    input.addEventListener("change", function () {
      ctl.update(function (project) {
        project.systems.confirmedDependencies = input.checked
          ? project.systems.confirmedDependencies.concat([dependency.id])
          : without(project.systems.confirmedDependencies, dependency.id);
      }, "dependency");
      ctl.markApplied("systems");
      row.className = "pathway-choice" +
        (input.checked ? " pathway-choice--kept" : "");
    });
    label.appendChild(input);
    label.appendChild(doc.createTextNode(" " + systemName(dependency.from) +
      " depends on " + systemName(dependency.to)));
    label.appendChild(el("span", "pathway-choice__source", dependency.note));
    row.appendChild(label);
    return row;
  }

  /* =======================================================================
     Integration — connect the architecture
     ===================================================================== */

  Pathway.register("interface-board", {
    render: function (container, stage) {
      container.appendChild(el("p", "prose", COPY.integrationIntro));

      var split = board(container, true);
      var left = el("div");
      left.setAttribute("data-hook", "wires");
      var right = el("div");
      split.appendChild(left);
      split.appendChild(right);

      drawWires(left);

      var add = panel(COPY.addWireTitle, COPY.addWireNote);
      add.appendChild(newWireForm());
      right.appendChild(add);

      var decisions = el("div", "pathway-board");
      decisions.setAttribute("data-hook", "decisions");
      right.appendChild(decisions);
      drawDecisions(decisions, stage.id);
    },
    changed: function (stage) {
      var wires = ctl.state().integration.interfaces || [];
      if (!wires.length) { return []; }
      var lines = [COPY.integrationChanged(wires.length,
        wires.filter(function (w) { return w.style === "sync"; }).length)];
      for (var i = 0; i < wires.length; i += 1) {
        lines.push(systemName(wires[i].from) + " to " +
          systemName(wires[i].to) + " — " + styleLabel(wires[i].style));
      }
      return lines.concat(decisionLines(stage.id));
    }
  });

  function styleLabel(id) {
    var found = index(SCENARIO.interactionStyles)[id];
    return found ? found.label : id;
  }

  function behaviourLabel(id) {
    var found = index(SCENARIO.failureBehaviours)[id];
    return found ? found.label : COPY.notStated;
  }

  function systemChoices() {
    var out = [];
    for (var i = 0; i < ESTATE.systems.length; i += 1) {
      out.push({ value: ESTATE.systems[i].id, label: ESTATE.systems[i].name });
    }
    return out;
  }

  /** The draft a learner is building. Kept out of the project until it is
      complete, because a half-drawn wire is not an architecture. */
  var draft = { from: "", to: "", style: "sync", contractOwner: "",
    onUnavailable: "" };

  function newWireForm() {
    var form = el("div");

    function bind(key) {
      return function (value) { draft[key] = value; };
    }

    form.appendChild(selectField(COPY.wireFrom,
      [{ value: "", label: COPY.choose }].concat(systemChoices()),
      draft.from, bind("from")).node);
    form.appendChild(selectField(COPY.wireTo,
      [{ value: "", label: COPY.choose }].concat(systemChoices()),
      draft.to, bind("to")).node);

    form.appendChild(radioGroup(COPY.wireStyle,
      SCENARIO.interactionStyles.map(function (style) {
        return { value: style.id, label: style.label, note: style.note };
      }), draft.style, bind("style")));

    form.appendChild(selectField(COPY.wireOwner,
      [{ value: "", label: COPY.notStated }].concat(systemChoices()),
      draft.contractOwner, bind("contractOwner")).node);

    form.appendChild(selectField(COPY.wireFails,
      [{ value: "", label: COPY.notStated }].concat(
        SCENARIO.failureBehaviours.map(function (item) {
          return { value: item.id, label: item.label };
        })),
      draft.onUnavailable, bind("onUnavailable")).node);

    var error = el("p", "pathway-panel__note", "");
    var actions = el("div", "pathway-choice__actions");
    actions.appendChild(button(COPY.addWire, "button button--primary",
      function () {
        if (!draft.from || !draft.to || draft.from === draft.to) {
          error.textContent = COPY.wireIncomplete;
          return;
        }
        error.textContent = "";
        var wire = {
          id: "int-" + draft.from + "-" + draft.to + "-" + draft.style,
          from: draft.from, to: draft.to, style: draft.style,
          contractOwner: draft.contractOwner,
          onUnavailable: draft.onUnavailable, note: ""
        };
        ctl.update(function (project) {
          var kept = [];
          for (var i = 0; i < project.integration.interfaces.length; i += 1) {
            if (project.integration.interfaces[i].id !== wire.id) {
              kept.push(project.integration.interfaces[i]);
            }
          }
          kept.push(wire);
          project.integration.interfaces = kept;
        }, "interface");
        ctl.markApplied("integration");
        ctl.announce(COPY.wireAdded(systemName(wire.from),
          systemName(wire.to), styleLabel(wire.style)));
        var holder = ctl.hook("wires");
        if (holder) { drawWires(holder); }
      }));
    form.appendChild(actions);
    form.appendChild(error);
    return form;
  }

  function drawWires(holder) {
    clear(holder);
    var node = panel(COPY.wiresTitle, COPY.wiresNote);
    var wires = ctl.state().integration.interfaces || [];

    if (!wires.length) {
      node.appendChild(el("p", "pathway-panel__note", COPY.wiresEmpty));
      holder.appendChild(node);
      return;
    }

    var list = el("ul", "pathway-choices");
    for (var i = 0; i < wires.length; i += 1) {
      list.appendChild(wireRow(wires[i], holder));
    }
    node.appendChild(list);
    holder.appendChild(node);
  }

  function wireRow(wire, holder) {
    var row = el("li", "pathway-choice pathway-choice--kept");
    row.appendChild(el("p", "pathway-choice__label",
      systemName(wire.from) + " to " + systemName(wire.to)));
    var detail = el("dl", "pathway-record");
    detail.appendChild(el("dt", null, COPY.wireStyle));
    detail.appendChild(el("dd", null, styleLabel(wire.style)));
    detail.appendChild(el("dt", null, COPY.wireOwner));
    detail.appendChild(el("dd", null, wire.contractOwner
      ? systemName(wire.contractOwner) : COPY.notStated));
    detail.appendChild(el("dt", null, COPY.wireFails));
    detail.appendChild(el("dd", null, behaviourLabel(wire.onUnavailable)));
    row.appendChild(detail);

    var actions = el("div", "pathway-choice__actions");
    actions.appendChild(button(COPY.removeWire, null, function () {
      ctl.update(function (project) {
        project.integration.interfaces =
          project.integration.interfaces.filter(function (item) {
            return item.id !== wire.id;
          });
      }, "interface");
      ctl.announce(COPY.wireRemoved(systemName(wire.from),
        systemName(wire.to)));
      drawWires(holder);
    }));
    row.appendChild(actions);
    return row;
  }

  /* =======================================================================
     Identity — establish trust
     ===================================================================== */

  Pathway.register("trust-board", {
    render: function (container, stage) {
      container.appendChild(el("p", "prose", COPY.identityIntro));
      var split = board(container, true);
      var left = el("div");
      left.setAttribute("data-hook", "crossings");
      var right = el("div");
      split.appendChild(left);
      split.appendChild(right);

      drawCrossings(left);

      var zonePanel = panel(COPY.zonesTitle, COPY.zonesNote);
      zonePanel.appendChild(zoneControls());
      right.appendChild(zonePanel);

      var actorPanel = panel(COPY.actorsTitle, COPY.actorsNote);
      actorPanel.appendChild(actorControls());
      right.appendChild(actorPanel);
    },
    changed: function () {
      var crossings = ctl.state().identity.crossings || {};
      var keys = Object.keys(crossings);
      var actors = ctl.state().identity.actors || [];
      if (!keys.length && !actors.length) { return []; }
      var lines = [COPY.identityChanged(keys.length, actors.length)];
      var controls = index(SCENARIO.controls);
      var wires = index(ctl.state().integration.interfaces || []);
      for (var i = 0; i < keys.length; i += 1) {
        var wire = wires[keys[i]];
        if (!wire) { continue; }
        lines.push(systemName(wire.from) + " to " + systemName(wire.to) +
          " — " + (controls[crossings[keys[i]]]
            ? controls[crossings[keys[i]]].label : COPY.notStated));
      }
      return lines;
    }
  });

  function zoneOf(systemId) {
    return (ctl.state().identity.zones || {})[systemId] ||
      (SCENARIO.estateZones || {})[systemId] || "";
  }

  function zoneControls() {
    var holder = el("div");
    var zones = SCENARIO.zones.map(function (zone) {
      return { value: zone.id, label: zone.name };
    });
    var ids = Object.keys(SCENARIO.estateZones);
    for (var i = 0; i < ids.length; i += 1) {
      holder.appendChild(selectField(systemName(ids[i]), zones,
        zoneOf(ids[i]), (function (systemId) {
          return function (value) {
            ctl.update(function (project) {
              project.identity.zones[systemId] = value;
            }, "zone");
            ctl.markApplied("identity");
            var holderNode = ctl.hook("crossings");
            if (holderNode) { drawCrossings(holderNode); }
          };
        }(ids[i]))).node);
    }
    return holder;
  }

  function actorControls() {
    var list = el("ul", "pathway-choices");
    for (var i = 0; i < SCENARIO.actors.length; i += 1) {
      list.appendChild(actorRow(SCENARIO.actors[i]));
    }
    return list;
  }

  function actorRow(actor) {
    var admitted = has(ctl.state().identity.actors, actor.id);
    var row = el("li", "pathway-choice" +
      (admitted ? " pathway-choice--kept" : ""));
    var label = el("label", "pathway-choice__label");
    var input = doc.createElement("input");
    input.type = "checkbox";
    input.checked = admitted;
    input.addEventListener("change", function () {
      ctl.update(function (project) {
        project.identity.actors = input.checked
          ? project.identity.actors.concat([actor.id])
          : without(project.identity.actors, actor.id);
      }, "actor");
      ctl.markApplied("identity");
      row.className = "pathway-choice" +
        (input.checked ? " pathway-choice--kept" : "");
    });
    label.appendChild(input);
    label.appendChild(doc.createTextNode(" " + actor.name));
    label.appendChild(el("span", "pathway-choice__source",
      actor.identitySource));
    row.appendChild(label);
    return row;
  }

  function drawCrossings(holder) {
    clear(holder);
    var node = panel(COPY.crossingsTitle, COPY.crossingsNote);
    var wires = ctl.state().integration.interfaces || [];
    var crossing = [];

    for (var i = 0; i < wires.length; i += 1) {
      var from = zoneOf(wires[i].from);
      var to = zoneOf(wires[i].to);
      if (from && to && from !== to) { crossing.push(wires[i]); }
    }

    if (!crossing.length) {
      node.appendChild(el("p", "pathway-panel__note",
        wires.length ? COPY.crossingsNone : COPY.crossingsNoWires));
      holder.appendChild(node);
      return;
    }

    var zones = index(SCENARIO.zones);
    for (var c = 0; c < crossing.length; c += 1) {
      var wire = crossing[c];
      var block = el("div", "pathway-choice");
      block.appendChild(el("p", "pathway-choice__label",
        systemName(wire.from) + " to " + systemName(wire.to)));
      block.appendChild(el("p", "pathway-choice__source",
        zones[zoneOf(wire.from)].name + " to " + zones[zoneOf(wire.to)].name));
      block.appendChild(selectField(COPY.crossingControl,
        SCENARIO.controls.map(function (control) {
          return { value: control.id, label: control.label };
        }),
        (ctl.state().identity.crossings || {})[wire.id] || "ctl-none",
        (function (wireId) {
          return function (value) {
            ctl.update(function (project) {
              project.identity.crossings[wireId] = value;
            }, "crossing");
            ctl.markApplied("identity");
          };
        }(wire.id))).node);
      node.appendChild(block);
    }
    holder.appendChild(node);
  }

  /* =======================================================================
     Data — authority and copies
     ===================================================================== */

  Pathway.register("authority-board", {
    render: function (container, stage) {
      container.appendChild(el("p", "prose", COPY.dataIntro));
      var holder = el("div", "pathway-board");
      holder.setAttribute("data-hook", "authorities");
      container.appendChild(holder);
      drawAuthorities(holder);

      var decisions = el("div", "pathway-board");
      decisions.setAttribute("data-hook", "decisions");
      container.appendChild(decisions);
      drawDecisions(decisions, stage.id);
    },
    changed: function (stage) {
      var records = ctl.state().data.authorities || [];
      if (!records.length) { return decisionLines(stage.id); }
      var values = index(SCENARIO.values);
      var freshness = index(SCENARIO.freshnessLevels);
      var lines = [COPY.dataChanged(records.length)];
      for (var i = 0; i < records.length; i += 1) {
        var record = records[i];
        lines.push((values[record.valueId] ? values[record.valueId].name
          : record.valueId) + " — " +
          (record.authority ? systemName(record.authority) : COPY.notStated) +
          ", " + (freshness[record.freshness]
            ? freshness[record.freshness].label.toLowerCase()
            : COPY.notStated.toLowerCase()));
      }
      return lines.concat(decisionLines(stage.id));
    }
  });

  function authorityFor(valueId) {
    var records = ctl.state().data.authorities || [];
    for (var i = 0; i < records.length; i += 1) {
      if (records[i].valueId === valueId) { return records[i]; }
    }
    return null;
  }

  function writeAuthority(valueId, change) {
    ctl.update(function (project) {
      var found = null;
      for (var i = 0; i < project.data.authorities.length; i += 1) {
        if (project.data.authorities[i].valueId === valueId) {
          found = project.data.authorities[i];
        }
      }
      if (!found) {
        found = { id: "auth-" + valueId, valueId: valueId, authority: "",
          writers: [], readers: [], freshness: "" };
        project.data.authorities.push(found);
      }
      change(found);
    }, "authority");
    ctl.markApplied("data");
  }

  function drawAuthorities(holder) {
    clear(holder);
    for (var v = 0; v < SCENARIO.values.length; v += 1) {
      holder.appendChild(valuePanel(SCENARIO.values[v]));
    }
  }

  function valuePanel(value) {
    var record = authorityFor(value.id) || {};
    var node = panel(value.name, value.note || "");

    node.appendChild(selectField(COPY.dataAuthority,
      [{ value: "", label: COPY.choose }].concat(systemChoices()),
      record.authority || "", function (chosen) {
        writeAuthority(value.id, function (found) { found.authority = chosen; });
        ctl.announce(value.name + ": " + systemName(chosen));
      }).node);

    node.appendChild(el("p", "pathway-panel__note", COPY.dataWriters));
    var writers = el("ul", "pathway-choices");
    for (var i = 0; i < ESTATE.systems.length; i += 1) {
      var system = ESTATE.systems[i];
      if (!has((value.readers || []).concat([value.estateAuthority]),
          system.id)) { continue; }
      writers.appendChild(writerRow(value, system, record));
    }
    node.appendChild(writers);

    node.appendChild(selectField(COPY.dataFreshness,
      [{ value: "", label: COPY.notStated }].concat(
        SCENARIO.freshnessLevels.map(function (level) {
          return { value: level.id, label: level.label };
        })),
      record.freshness || "", function (chosen) {
        writeAuthority(value.id, function (found) { found.freshness = chosen; });
      }).node);

    return node;
  }

  function writerRow(value, system, record) {
    var writing = has(record.writers, system.id);
    var row = el("li", "pathway-choice" + (writing ? " pathway-choice--kept" : ""));
    var label = el("label", "pathway-choice__label");
    var input = doc.createElement("input");
    input.type = "checkbox";
    input.checked = writing;
    input.addEventListener("change", function () {
      writeAuthority(value.id, function (found) {
        found.writers = input.checked
          ? found.writers.concat([system.id])
          : without(found.writers, system.id);
        found.readers = (value.readers || []).slice();
      });
      row.className = "pathway-choice" +
        (input.checked ? " pathway-choice--kept" : "");
    });
    label.appendChild(input);
    label.appendChild(doc.createTextNode(" " + system.name));
    row.appendChild(label);
    return row;
  }

  /* =======================================================================
     Runtime — place the architecture
     ===================================================================== */

  Pathway.register("placement-board", {
    render: function (container) {
      container.appendChild(el("p", "prose", COPY.runtimeIntro));
      var holder = el("div", "pathway-board");
      holder.setAttribute("data-hook", "placements");
      container.appendChild(holder);
      drawPlacements(holder);
    },
    changed: function () {
      var placements = ctl.state().runtime.placements || {};
      var keys = Object.keys(placements);
      if (!keys.length) { return []; }
      var components = index(SCENARIO.components);
      var runtimes = index(SCENARIO.runtimes);
      var zones = index(SCENARIO.zones);
      var reach = ctl.state().runtime.reachability || {};
      var lines = [COPY.runtimeChanged(keys.length,
        SCENARIO.components.length)];
      for (var i = 0; i < keys.length; i += 1) {
        var component = components[keys[i]];
        if (!component) { continue; }
        lines.push(component.name + " — " +
          (runtimes[placements[keys[i]]]
            ? runtimes[placements[keys[i]]].name : COPY.notStated) +
          (reach[keys[i]] && zones[reach[keys[i]]]
            ? ", reached from " + zones[reach[keys[i]]].name : ""));
      }
      return lines;
    }
  });

  function drawPlacements(holder) {
    clear(holder);
    for (var c = 0; c < SCENARIO.components.length; c += 1) {
      holder.appendChild(componentPanel(SCENARIO.components[c]));
    }
  }

  function componentPanel(component) {
    var node = panel(component.name, component.note || "");
    var needs = component.needs || {};
    var wants = [];
    if (needs.withoutUserSession) { wants.push(COPY.needsUnattended); }
    if (needs.mustRemainAvailable) { wants.push(COPY.needsAvailable); }
    if (needs.reachableFrom) { wants.push(COPY.needsReachable); }
    if (wants.length) {
      node.appendChild(el("p", "pathway-panel__note", wants.join(" ")));
    }

    node.appendChild(selectField(COPY.runtimeWhere,
      [{ value: "", label: COPY.choose }].concat(
        SCENARIO.runtimes.map(function (runtime) {
          return { value: runtime.id, label: runtime.name };
        })),
      (ctl.state().runtime.placements || {})[component.id] || "",
      function (chosen) {
        ctl.update(function (project) {
          if (chosen) { project.runtime.placements[component.id] = chosen; }
          else { delete project.runtime.placements[component.id]; }
        }, "placement");
        ctl.markApplied("runtime");
        ctl.announce(component.name + ": " +
          (index(SCENARIO.runtimes)[chosen]
            ? index(SCENARIO.runtimes)[chosen].name : COPY.notStated));
      }).node);

    if (needs.reachableFrom) {
      node.appendChild(selectField(COPY.runtimeReach,
        [{ value: "", label: COPY.notStated }].concat(
          SCENARIO.zones.map(function (zone) {
            return { value: zone.id, label: zone.name };
          })),
        (ctl.state().runtime.reachability || {})[component.id] || "",
        function (chosen) {
          ctl.update(function (project) {
            if (chosen) {
              project.runtime.reachability[component.id] = chosen;
            } else {
              delete project.runtime.reachability[component.id];
            }
          }, "reachability");
          ctl.markApplied("runtime");
        }).node);
    }
    return node;
  }

  /* =======================================================================
     Platforms — fit the platform
     ===================================================================== */

  Pathway.register("platform-board", {
    render: function (container) {
      container.appendChild(el("p", "prose", COPY.platformIntro));
      var holder = el("div", "pathway-board");
      holder.setAttribute("data-hook", "platform");
      container.appendChild(holder);
      drawPlatform(holder);
    },
    changed: function () {
      var placements = ctl.state().platforms.placements || {};
      var keys = Object.keys(placements);
      if (!keys.length) { return []; }
      var requirements = index(SCENARIO.platform.requirements);
      var seams = index(SCENARIO.platform.seams);
      var lines = [COPY.platformChanged(keys.length,
        SCENARIO.platform.requirements.length)];
      for (var i = 0; i < keys.length; i += 1) {
        var requirement = requirements[keys[i]];
        if (!requirement) { continue; }
        lines.push(requirement.text + " — " +
          (seams[placements[keys[i]]] ? seams[placements[keys[i]]].label
            : COPY.notStated));
      }
      return lines;
    }
  });

  function drawPlatform(holder) {
    clear(holder);
    holder.appendChild(el("p", "pathway-panel__note",
      SCENARIO.platform.note));
    for (var r = 0; r < SCENARIO.platform.requirements.length; r += 1) {
      holder.appendChild(requirementPanel(SCENARIO.platform.requirements[r]));
    }
  }

  function requirementPanel(requirement) {
    var node = panel(requirement.text, requirement.note || "");
    var chosen = (ctl.state().platforms.placements || {})[requirement.id] || "";
    var pressure = el("p", "pathway-panel__note", "");

    node.appendChild(radioGroup(COPY.platformWhere,
      SCENARIO.platform.seams.map(function (seam) {
        return { value: seam.id, label: seam.label, note: seam.note };
      }), chosen, function (value) {
        ctl.update(function (project) {
          project.platforms.placements[requirement.id] = value;
        }, "platform");
        ctl.markApplied("platforms");
        paintPressure(requirement, pressure, value);
        ctl.announce(COPY.platformPlaced(
          index(SCENARIO.platform.seams)[value].label));
      }));

    node.appendChild(pressure);
    paintPressure(requirement, pressure, chosen);
    return node;
  }

  /* The one immediate consequence this stage owes the learner: whether the
     placement they just made depends on behaviour the vendor never
     published. Shown in place, beside the control. */
  function paintPressure(requirement, node, seam) {
    if (!seam) { node.textContent = ""; return; }
    node.textContent = has(requirement.beyondSeam || [], seam)
      ? COPY.platformBeyond + " " + (requirement.beyondReason || "")
      : COPY.platformInside;
  }

  /* =======================================================================
     Reliability — stress the architecture
     ===================================================================== */

  Pathway.register("stress-board", {
    render: function (container) {
      container.appendChild(el("p", "prose", COPY.reliabilityIntro));
      var holder = el("div", "pathway-board");
      holder.setAttribute("data-hook", "failures");
      container.appendChild(holder);
      drawFailures(holder);
    },
    changed: function () {
      var responses = ctl.state().reliability.responses || [];
      if (!responses.length) { return []; }
      var failures = index(SCENARIO.failureScenarios);
      var effects = index(SCENARIO.responseOptions);
      var lines = [COPY.reliabilityChanged(responses.length,
        SCENARIO.failureScenarios.length)];
      for (var i = 0; i < responses.length; i += 1) {
        var failure = failures[responses[i].scenarioId];
        if (!failure) { continue; }
        lines.push(failure.name + " — " +
          (effects[responses[i].effect] ? effects[responses[i].effect].label
            : COPY.notStated));
      }
      return lines;
    }
  });

  function responseFor(failureId) {
    var responses = ctl.state().reliability.responses || [];
    for (var i = 0; i < responses.length; i += 1) {
      if (responses[i].scenarioId === failureId) { return responses[i]; }
    }
    return null;
  }

  function writeResponse(failureId, change) {
    ctl.update(function (project) {
      var found = null;
      for (var i = 0; i < project.reliability.responses.length; i += 1) {
        if (project.reliability.responses[i].scenarioId === failureId) {
          found = project.reliability.responses[i];
        }
      }
      if (!found) {
        found = { id: "resp-" + failureId, scenarioId: failureId,
          effect: "", fallback: "", monitoring: "" };
        project.reliability.responses.push(found);
      }
      change(found);
    }, "response");
    ctl.markApplied("reliability");
  }

  /* Both derivations live in components/architecture-coherence.js, with the
     rules, because both are functions of the project and the scenario with
     no DOM near them — which is what lets scripts/test-pathway-run.js
     exercise them rather than take them on trust. */

  function stress(failedSystems) {
    return global.ArchitectureCoherence.stress(ctl.state(), ctl.pathway,
      failedSystems);
  }

  function responsibilitiesLost(stopped) {
    return global.ArchitectureCoherence.responsibilitiesLost(ctl.state(),
      ctl.pathway, stopped);
  }

  function drawFailures(holder) {
    clear(holder);
    for (var f = 0; f < SCENARIO.failureScenarios.length; f += 1) {
      holder.appendChild(failurePanel(SCENARIO.failureScenarios[f]));
    }
  }

  function failurePanel(failure) {
    var record = responseFor(failure.id) || {};
    var node = panel(failure.name, failure.prompt || "");
    var result = el("div", "pathway-panel__note");

    var actions = el("div", "pathway-choice__actions");
    actions.appendChild(button(COPY.runFailure, "button button--primary",
      function () {
        paintStress(failure, result);
        ctl.announce(COPY.runFailureDone(failure.name));
      }));
    node.appendChild(actions);
    node.appendChild(result);

    node.appendChild(selectField(COPY.failureEffect,
      [{ value: "", label: COPY.choose }].concat(
        SCENARIO.responseOptions.map(function (option) {
          return { value: option.id, label: option.label };
        })),
      record.effect || "", function (chosen) {
        writeResponse(failure.id, function (found) { found.effect = chosen; });
      }).node);

    node.appendChild(textField(COPY.failureFallback, record.fallback,
      COPY.failureFallbackHint, function (value) {
        writeResponse(failure.id, function (found) {
          found.fallback = global.ProjectStore.text(value, 700);
        });
      }, { multiline: true, maxLength: 700, prefix: "fallback" }).node);

    node.appendChild(textField(COPY.failureMonitoring, record.monitoring,
      COPY.failureMonitoringHint, function (value) {
        writeResponse(failure.id, function (found) {
          found.monitoring = global.ProjectStore.line(value, 300);
        });
      }, { maxLength: 300, prefix: "watch" }).node);

    return node;
  }

  /* What the learner's own architecture does under this failure, derived on
     every press rather than stored: it has to change when they change a
     connection, and a stored answer would not. */
  function paintStress(failure, node) {
    clear(node);
    var wires = ctl.state().integration.interfaces || [];
    if (!wires.length) {
      node.appendChild(el("p", null, COPY.stressNoWires));
      return;
    }

    var stopped = stress(failure.touches || []);
    var lost = responsibilitiesLost(stopped);
    var names = [];
    for (var i = 0; i < stopped.length; i += 1) {
      names.push(systemName(stopped[i]));
    }

    node.appendChild(el("p", "pathway-finding__severity", COPY.stressResult));
    node.appendChild(el("p", null, names.length
      ? COPY.stressStopped(names.join(", ")) : COPY.stressNothingStopped));
    node.appendChild(el("p", null, lost.length
      ? COPY.stressLost(lost.join("; ")) : COPY.stressNoResponsibilities));
  }

  /* =======================================================================
     The Architecture Studio
     ===================================================================== */

  Pathway.register("studio", {
    render: function (container) {
      container.appendChild(el("p", "hero__lead", COPY.studioReady));
      container.appendChild(el("p", "prose", COPY.studioIntro));

      var holder = el("div", "pathway-board");
      holder.setAttribute("data-hook", "studio");
      container.appendChild(holder);
      drawStudio(holder);
    },
    update: function () {
      var holder = ctl.hook("studio");
      if (holder) { drawStudio(holder); }
    },
    changed: function () { return []; }
  });

  function drawStudio(holder) {
    clear(holder);
    holder.appendChild(inspectPanel());
    holder.appendChild(coherencePanel());
    holder.appendChild(profilePanel());
    holder.appendChild(stressPanel());
    holder.appendChild(evolutionPanel());
    holder.appendChild(packPanel());
  }

  /* -----------------------------------------------------------------------
     Inspect
     -----------------------------------------------------------------------
     One system at a time, and everything the project records about it, in
     one place. This is the thing seven separate lenses cannot do: the
     Runtime view knows where it runs and the Data view knows what it
     decides, and nobody looking at either can see both.
     --------------------------------------------------------------------- */

  function inspectPanel() {
    var node = panel(COPY.inspectTitle, COPY.inspectNote);
    var readout = el("dl", "pathway-record");

    node.appendChild(selectField(COPY.inspectChoose,
      [{ value: "", label: COPY.choose }].concat(systemChoices()),
      "", function (chosen) {
        paintInspect(readout, chosen);
        if (chosen) { ctl.announce(COPY.inspectAnnounce(systemName(chosen))); }
      }).node);

    node.appendChild(readout);
    paintInspect(readout, "");
    return node;
  }

  function paintInspect(node, systemId) {
    clear(node);
    if (!systemId) {
      node.appendChild(el("dt", null, COPY.inspectNothing));
      return;
    }
    var state = ctl.state();
    var rows = [];

    var zone = index(SCENARIO.zones)[zoneOf(systemId)];
    rows.push([COPY.inspectZone, zone ? zone.name : COPY.notStated]);

    var responsible = [];
    var assigned = state.systems.responsibilities || {};
    var capabilities = index(SCENARIO.capabilities);
    var keys = Object.keys(assigned);
    for (var k = 0; k < keys.length; k += 1) {
      if (assigned[keys[k]] === systemId && capabilities[keys[k]]) {
        responsible.push(capabilities[keys[k]].name);
      }
    }
    rows.push([COPY.inspectResponsible,
      responsible.join("; ") || COPY.inspectNone]);

    var wires = state.integration.interfaces || [];
    var connections = [];
    for (var w = 0; w < wires.length; w += 1) {
      if (wires[w].from === systemId) {
        connections.push(COPY.inspectCalls(systemName(wires[w].to),
          styleLabel(wires[w].style).toLowerCase()));
      } else if (wires[w].to === systemId) {
        connections.push(COPY.inspectCalledBy(systemName(wires[w].from),
          styleLabel(wires[w].style).toLowerCase()));
      }
    }
    rows.push([COPY.inspectConnections,
      connections.join("; ") || COPY.inspectNone]);

    var values = index(SCENARIO.values);
    var decides = [];
    var authorities = state.data.authorities || [];
    for (var a = 0; a < authorities.length; a += 1) {
      if (authorities[a].authority !== systemId) { continue; }
      var value = values[authorities[a].valueId];
      decides.push(value ? value.name : authorities[a].valueId);
    }
    rows.push([COPY.inspectDecides, decides.join("; ") || COPY.inspectNone]);

    var runs = [];
    var placements = state.runtime.placements || {};
    var components = index(SCENARIO.components);
    var runtimes = index(SCENARIO.runtimes);
    var placed = Object.keys(placements);
    for (var pl = 0; pl < placed.length; pl += 1) {
      var component = components[placed[pl]];
      if (!component || component.system !== systemId) { continue; }
      runs.push(component.name + " — " +
        (runtimes[placements[placed[pl]]]
          ? runtimes[placements[placed[pl]]].name : COPY.notStated));
    }
    rows.push([COPY.inspectRuns, runs.join("; ") || COPY.inspectNone]);

    var review = global.ArchitectureCoherence.review(state, ctl.pathway);
    var mentions = [];
    var name = systemName(systemId);
    for (var f = 0; f < review.findings.length; f += 1) {
      var finding = review.findings[f];
      if (finding.severity === "good") { continue; }
      var text = finding.because.join(" ") + " " + finding.detail;
      if (text.indexOf(name) >= 0) { mentions.push(finding.title); }
    }
    rows.push([COPY.inspectFindings,
      mentions.join("; ") || COPY.inspectNoFindings]);

    for (var r = 0; r < rows.length; r += 1) {
      node.appendChild(el("dt", null, rows[r][0]));
      node.appendChild(el("dd", null, rows[r][1]));
    }
  }

  /* -----------------------------------------------------------------------
     Stress, in the Studio
     -----------------------------------------------------------------------
     The same derivation the Reliability stage uses, offered here so that a
     learner revising a decision can see what it did without leaving the page
     they are revising it on.
     --------------------------------------------------------------------- */

  function stressPanel() {
    var node = panel(COPY.studioStressTitle, COPY.studioStressNote);
    var result = el("div", "pathway-panel__note");
    var chosen = SCENARIO.failureScenarios[0].id;

    node.appendChild(selectField(COPY.studioStressChoose,
      SCENARIO.failureScenarios.map(function (failure) {
        return { value: failure.id, label: failure.name };
      }), chosen, function (value) { chosen = value; clear(result); }).node);

    var actions = el("div", "pathway-choice__actions");
    actions.appendChild(button(COPY.runFailure, "button button--secondary",
      function () {
        paintStress(index(SCENARIO.failureScenarios)[chosen], result);
        ctl.announce(COPY.runFailureDone(
          index(SCENARIO.failureScenarios)[chosen].name));
      }));
    node.appendChild(actions);
    node.appendChild(result);
    return node;
  }

  /* -----------------------------------------------------------------------
     Evolution
     -----------------------------------------------------------------------
     The change cards are GENERATED from the findings the architecture
     actually raised. A roadmap that recommends work the architecture does
     not need is a template rather than a plan, so an architecture with no
     findings gets no cards and is told why.
     --------------------------------------------------------------------- */

  function evolutionPanel() {
    var review = global.ArchitectureCoherence.review(ctl.state(), ctl.pathway);
    var node = panel(COPY.evolutionTitle, COPY.evolutionNote);

    if (!review.changes.length) {
      node.appendChild(el("p", "pathway-panel__note", COPY.evolutionEmpty));
      return node;
    }

    var waves = [{ value: "", label: COPY.evolutionUnplaced }].concat(
      SCENARIO.waves.map(function (wave) {
        return { value: wave.id, label: wave.label };
      }));

    for (var c = 0; c < review.changes.length; c += 1) {
      node.appendChild(changeRow(review.changes[c], waves));
    }

    node.appendChild(el("h5", "pathway-panel__title", COPY.evolutionPlanTitle));
    node.appendChild(wavesList());
    return node;
  }

  function changeRow(change, waves) {
    var row = el("div", "pathway-choice");
    row.appendChild(el("p", "pathway-choice__label", change.label));
    if (change.note) {
      row.appendChild(el("p", "pathway-choice__source", change.note));
    }
    row.appendChild(selectField(COPY.evolutionWhen, waves,
      (ctl.state().evolution.waves || {})[change.id] || "",
      function (value) {
        ctl.update(function (project) {
          if (value) { project.evolution.waves[change.id] = value; }
          else { delete project.evolution.waves[change.id]; }
        }, "wave");
        var holder = ctl.hook("studio");
        if (holder) { drawStudio(holder); }
        ctl.announce(change.label + ": " + (value
          ? index(SCENARIO.waves)[value].label : COPY.evolutionUnplaced));
      }).node);
    return row;
  }

  function wavesList() {
    var placements = ctl.state().evolution.waves || {};
    var changes = index(SCENARIO.changeTemplates);
    var list = el("ul", "pathway-waves");
    var placed = Object.keys(placements);

    for (var w = 0; w < SCENARIO.waves.length; w += 1) {
      var wave = SCENARIO.waves[w];
      var card = el("li", "pathway-wave");
      card.appendChild(el("h6", "pathway-wave__title", wave.label));
      card.appendChild(el("p", "pathway-wave__note", wave.note));
      var inner = el("ul", "pathway-wave__list");
      var any = false;
      for (var p = 0; p < placed.length; p += 1) {
        if (placements[placed[p]] !== wave.id) { continue; }
        any = true;
        inner.appendChild(el("li", null,
          changes[placed[p]] ? changes[placed[p]].label : placed[p]));
      }
      if (!any) {
        inner.appendChild(el("li", null, COPY.evolutionWaveEmpty));
      }
      card.appendChild(inner);
      list.appendChild(card);
    }
    return list;
  }

  function coherencePanel() {
    var review = global.ArchitectureCoherence.review(ctl.state(), ctl.pathway);
    var node = panel(COPY.coherenceTitle, COPY.coherenceNote);

    if (!review.findings.length) {
      node.appendChild(el("p", "pathway-panel__note", COPY.coherenceEmpty));
      return node;
    }

    node.appendChild(el("p", "pathway-panel__note",
      COPY.coherenceCounts(review.counts)));
    var list = el("ul", "pathway-findings");
    for (var i = 0; i < review.ordered.length; i += 1) {
      list.appendChild(ctl.findingCard(review.ordered[i], true));
    }
    node.appendChild(list);
    return node;
  }

  function profilePanel() {
    var result = global.ArchitectureProfile.profile(ctl.state(), ctl.pathway);
    var node = panel(COPY.profileTitle, COPY.profileNote);

    if (!result.anyRecorded) {
      node.appendChild(el("p", "pathway-panel__note", COPY.profileEmpty));
      return node;
    }

    var list = el("ul", "pathway-profile");
    for (var i = 0; i < result.dimensions.length; i += 1) {
      list.appendChild(profileRow(result.dimensions[i]));
    }
    node.appendChild(list);
    return node;
  }

  function profileRow(dimension) {
    var row = el("li", "pathway-profile__row");
    var head = el("div", "pathway-profile__head");
    head.appendChild(el("span", "pathway-profile__label", dimension.label));
    head.appendChild(el("span", "pathway-profile__level",
      dimension.levelLabel));
    row.appendChild(head);

    /* The meter is hidden from assistive technology: the position is written
       beside it in words, and the reasons are listed under it. */
    var meter = el("div", "pathway-profile__meter");
    meter.setAttribute("aria-hidden", "true");
    for (var i = 0; i < dimension.steps; i += 1) {
      meter.appendChild(el("span", "pathway-profile__cell" +
        (i < dimension.level ? " pathway-profile__cell--on" : "")));
    }
    row.appendChild(meter);
    row.appendChild(el("p", "pathway-profile__meaning", dimension.meaning));

    if (dimension.raisedBy.length) {
      row.appendChild(el("p", "pathway-profile__meaning", COPY.raisedBy));
      var raised = el("ul", "pathway-profile__why");
      for (var r = 0; r < dimension.raisedBy.length; r += 1) {
        raised.appendChild(el("li", null, dimension.raisedBy[r]));
      }
      row.appendChild(raised);
    }
    if (dimension.loweredBy.length) {
      row.appendChild(el("p", "pathway-profile__meaning", COPY.loweredBy));
      var lowered = el("ul", "pathway-profile__why");
      for (var l = 0; l < dimension.loweredBy.length; l += 1) {
        lowered.appendChild(el("li", null, dimension.loweredBy[l]));
      }
      row.appendChild(lowered);
    }
    return row;
  }

  function packPanel() {
    var derived = {
      review: global.ArchitectureCoherence.review(ctl.state(), ctl.pathway),
      profile: global.ArchitectureProfile.profile(ctl.state(), ctl.pathway)
    };
    var pack = global.ProjectPack.build(ctl.state(), ctl.pathway, derived);
    var node = panel(COPY.packTitle, COPY.packNote);
    node.appendChild(el("p", "pathway-panel__note",
      COPY.packProgress(pack.developed, pack.total)));

    var list = el("ul", "pathway-choices");
    for (var i = 0; i < pack.sections.length; i += 1) {
      var row = el("li", "pathway-choice" +
        (pack.sections[i].developed ? " pathway-choice--kept" : ""));
      row.appendChild(el("p", "pathway-choice__label",
        (i + 1) + ". " + pack.sections[i].title));
      if (!pack.sections[i].developed) {
        row.appendChild(el("p", "pathway-choice__source",
          COPY.packNotDeveloped));
      }
      list.appendChild(row);
    }
    node.appendChild(list);

    var note = el("p", "artefact__note", COPY.packNote);
    var actions = el("div", "artefact__actions");
    actions.appendChild(button(COPY.packCopy, "button button--primary",
      function () {
        copyText(pack.markdown, function (ok) {
          note.textContent = ok ? COPY.packCopied : COPY.packCopyFailed;
          ctl.announce(note.textContent);
        });
      }));
    actions.appendChild(button(COPY.packPrint, null, function () {
      global.print();
    }));
    node.appendChild(actions);
    node.appendChild(note);
    return node;
  }

  /**
   * Put text on the clipboard. Two routes, because the modern one needs a
   * secure context and file:// is not one — the same reason
   * components/artefact-export.js carries both.
   */
  function copyText(text, done) {
    if (global.navigator && global.navigator.clipboard &&
        global.isSecureContext !== false) {
      global.navigator.clipboard.writeText(text).then(function () {
        done(true);
      }, function () { done(legacyCopy(text)); });
      return;
    }
    done(legacyCopy(text));
  }

  function legacyCopy(text) {
    var area = doc.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.setAttribute("aria-hidden", "true");
    area.setAttribute("tabindex", "-1");
    area.style.cssText =
      "position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;";
    doc.body.appendChild(area);
    var previous = doc.activeElement;
    var ok = false;
    try {
      area.select();
      area.setSelectionRange(0, area.value.length);
      ok = doc.execCommand("copy");
    } catch (error) { ok = false; }
    area.remove();
    if (previous && typeof previous.focus === "function") { previous.focus(); }
    return ok;
  }

  /* Exposed so later stages can reuse the decision record and the small
     builders rather than growing a second copy of either. */
  global.PathwayStages = {
    COPY: COPY,
    panel: panel,
    board: board,
    button: button,
    textField: textField,
    selectField: selectField,
    radioGroup: radioGroup,
    index: index,
    has: has,
    without: without,
    systemName: systemName,
    renderDecision: renderDecision,
    decisionsFor: decisionsFor,
    decisionLines: decisionLines,
    drawDecisions: drawDecisions
  };
})(window);
