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

    /* --- The Studio --------------------------------------------------- */
    studioReady: "Your architecture is ready to inspect.",
    studioIntro:
      "Everything you have decided, in one place. Switch the lens above, " +
      "read the review, and go back to any stage that needs another look.",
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
    holder.appendChild(coherencePanel());
    holder.appendChild(profilePanel());
    holder.appendChild(packPanel());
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
