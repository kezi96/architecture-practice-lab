/* =========================================================================
   The message that arrived twice — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js); this file decides only what happens when.

   THE ONE COMPUTED THING. No outcome is authored. Delivering an arrival asks
   the receiver, in its current mode, whether it has already acted on that
   message's key:

       naive  -> a new effect, every time
       keyed  -> a new effect only if the key is not already recorded

   Change the mode and the same queue produces a different ledger. That is
   the mechanic, and it is the reason this is a bench rather than a diagram.

   NO ANSWER LEAKAGE. An arrival says nothing about what it will do until it
   has been delivered. The readout will say which key it carries and whether
   the receiver has recorded that key — which is evidence, not the answer —
   and the outcome appears only once the learner hands it over.

   Ids are never used to find anything: the shell renames them at attach time.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="the-message-that-arrived-twice"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var bench = shell.$('[data-hook="bench"]');
      var benchTitle = shell.$('[data-hook="bench-title"]');
      var benchNote = shell.$('[data-hook="bench-note"]');
      var waitingTitle = shell.$('[data-hook="waiting-title"]');
      var waitingList = shell.$('[data-hook="waiting"]');
      var waitingEmpty = shell.$('[data-hook="waiting-empty"]');
      var deliveredTitle = shell.$('[data-hook="delivered-title"]');
      var deliveredList = shell.$('[data-hook="delivered"]');
      var deliveredEmpty = shell.$('[data-hook="delivered-empty"]');

      var receiverTitle = shell.$('[data-hook="receiver-title"]');
      var receiverSelf = shell.$('[data-hook="receiver-self"]');
      var modeGroup = shell.$('[data-hook="mode"]');
      var modeLegend = shell.$('[data-hook="mode-legend"]');
      var modeOptions = shell.$('[data-hook="mode-options"]');
      var seenTitle = shell.$('[data-hook="seen-title"]');
      var seenList = shell.$('[data-hook="seen"]');
      var seenEmpty = shell.$('[data-hook="seen-empty"]');

      var ledgerBlock = shell.$('[data-hook="ledger-block"]');
      var ledgerTitle = shell.$('[data-hook="ledger-title"]');
      var ledgerCount = shell.$('[data-hook="ledger-count"]');
      var ledgerList = shell.$('[data-hook="ledger"]');
      var ledgerEmpty = shell.$('[data-hook="ledger-empty"]');

      var found = shell.$('[data-hook="found"]');
      var foundTitle = shell.$('[data-hook="found-title"]');
      var foundLead = shell.$('[data-hook="found-lead"]');
      var foundList = shell.$('[data-hook="found-list"]');

      var keyTerms = shell.$('[data-hook="key-terms"]');
      var keyTermsTitle = shell.$('[data-hook="key-terms-title"]');
      var keyTermsList = shell.$('[data-hook="key-terms-list"]');

      var recap = shell.$('[data-hook="recap"]');
      var recapAskTitle = shell.$('[data-hook="recap-ask-title"]');
      var recapAsk = shell.$('[data-hook="recap-ask"]');
      var recapLimitsTitle = shell.$('[data-hook="recap-limits-title"]');
      var recapLimits = shell.$('[data-hook="recap-limits"]');

      var retrieval = shell.$('[data-hook="retrieval"]');
      var retrievalLabel = shell.$('[data-hook="retrieval-label"]');
      var retrievalTitle = shell.$('[data-hook="retrieval-title"]');
      var retrievalLead = shell.$('[data-hook="retrieval-lead"]');
      var retrievalProgress = shell.$('[data-hook="retrieval-progress"]');
      var retrievalList = shell.$('[data-hook="retrieval-list"]');

      var ownWork = shell.$('[data-hook="own-work"]');
      var ownLabel = shell.$('[data-hook="own-label"]');
      var ownTitle = shell.$('[data-hook="own-title"]');
      var ownLead = shell.$('[data-hook="own-lead"]');
      var ownFields = shell.$('[data-hook="own-fields"]');
      var ownSummary = shell.$('[data-hook="own-summary"]');
      var ownPreview = shell.$('[data-hook="own-preview"]');
      var ownPreviewTitle = shell.$('[data-hook="own-preview-title"]');
      var ownPreviewList = shell.$('[data-hook="own-preview-list"]');
      var ownGo = shell.$('[data-hook="own-go"]');
      var ownConfirm = shell.$('[data-hook="own-confirm"]');
      var ownNote = shell.$('[data-hook="own-note"]');

      var signal = shell.$('[data-hook="signal"]');
      var signalText = shell.$('[data-hook="signal-text"]');
      var panelTitle = shell.$('[data-hook="panel-title"]');
      var panelBody = shell.$('[data-hook="panel-body"]');
      var hint = shell.$('[data-hook="hint"]');
      var readout = shell.$('[data-hook="readout"]');
      var readoutTitle = shell.$('[data-hook="readout-title"]');
      var readoutEmpty = shell.$('[data-hook="readout-empty"]');
      var readoutBody = shell.$('[data-hook="readout-body"]');
      var tasks = shell.$('[data-hook="tasks"]');
      var tasksTitle = shell.$('[data-hook="tasks-title"]');
      var tasksList = shell.$('[data-hook="tasks-list"]');
      var feedback = shell.$('[data-hook="feedback"]');
      var principle = shell.$('[data-hook="principle"]');
      var closing = shell.$('[data-hook="closing"]');
      var nextLead = shell.$('[data-hook="next-lead"]');
      var advance = shell.$('[data-hook="advance"]');
      var progress = shell.$('[data-hook="progress"]');

      var artefactLead = shell.$('[data-hook="artefact-lead"]');
      var artefactBlock = shell.$("[data-artefact-export]");

      var tips = TermTips.forActivity({
        glossary: COPY.glossary, namespace: shell.namespace
      });

      /* --- the estate, indexed once -------------------------------------- */

      var PARTY = {};
      var MESSAGE = {};
      var DELIVERY = {};
      COPY.estate.parties.forEach(function (e) { PARTY[e.id] = e; });
      COPY.estate.messages.forEach(function (e) { MESSAGE[e.id] = e; });
      COPY.estate.deliveries.forEach(function (e) { DELIVERY[e.id] = e; });

      function messageOf(deliveryId) {
        return MESSAGE[DELIVERY[deliveryId].of];
      }

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var mode = "naive";
      var pending = [];           // delivery ids still waiting
      var handled = [];           // {delivery, outcome, effect} in order
      var seen = {};              // key -> true, what the receiver recorded
      var ledger = [];            // the business effects, in order
      var selection = null;       // {kind: "message"|"receiver", id, source}
      var ranLegs = {};           // delivery id -> the line the learner ran
      var shown = false;
      var done = {};
      var answered = {};
      var written = {};
      var counted = 0;
      var complete = false;

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }
      function receiver() { return PARTY[state().receiver]; }

      /* THE ONE COMPUTED THING. Asked of the receiver as it stands now. */
      function wouldRecord(deliveryId) {
        if (mode === "naive") { return true; }
        return !seen[messageOf(deliveryId).key];
      }

      /* --- small DOM helpers ---------------------------------------------- */

      function clear(t) { while (t.firstChild) { t.removeChild(t.firstChild); } }
      function defined() { return state().keyTerms || []; }

      function taught(target, lines) {
        clear(target);
        lines.forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
      }

      function block(target, content, tone) {
        clear(target);
        if (tone) { target.setAttribute("data-tone", tone); }
        else { target.removeAttribute("data-tone"); }
        if (content.cue) {
          var v = document.createElement("p");
          v.className = "feedback__verdict";
          v.textContent = content.cue;
          target.appendChild(v);
        }
        content.body.forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
        target.hidden = false;
      }

      function span(parent, className, text) {
        var el = document.createElement("span");
        el.className = className;
        el.textContent = text;
        parent.appendChild(el);
        return el;
      }

      function fact(target, label, value) {
        var row = document.createElement("div");
        row.className = "readout__fact";
        span(row, "readout__label", label);
        span(row, "readout__value", value);
        target.appendChild(row);
      }

      /* --- the bench -------------------------------------------------------- */

      function causeWord(delivery) {
        return delivery.cause === "retry"
          ? COPY.bench.causeRetry : COPY.bench.causeFirst;
      }

      function tokenFor(deliveryId, at) {
        var delivery = DELIVERY[deliveryId];
        var message = MESSAGE[delivery.of];
        var item = document.createElement("li");
        item.className = "token";
        item.setAttribute("data-token", deliveryId);
        item.setAttribute("data-cause", delivery.cause);

        var button = document.createElement("button");
        button.type = "button";
        button.className = "token__self";
        span(button, "token__name", message.name);
        span(button, "token__key", message.key);
        span(button, "token__cause", causeWord(delivery));
        button.addEventListener("click", function () {
          selectMessage(deliveryId, "learner");
        });
        item.appendChild(button);

        if (at !== null) {
          /* The act is on the thing being acted on. */
          var give = document.createElement("button");
          give.type = "button";
          give.className = "token__deliver";
          give.setAttribute("data-deliver", deliveryId);
          give.textContent = COPY.bench.deliver;
          give.addEventListener("click", function () {
            deliver(deliveryId, "learner");
          });
          item.appendChild(give);
        }
        return item;
      }

      function handledFor(record, at) {
        var delivery = DELIVERY[record.delivery];
        var message = MESSAGE[delivery.of];
        var item = document.createElement("li");
        item.className = "token token--done";
        item.setAttribute("data-handled", record.delivery);
        item.setAttribute("data-outcome", record.recorded ? "new" : "skipped");

        var button = document.createElement("button");
        button.type = "button";
        button.className = "token__self";
        span(button, "token__name", message.name);
        span(button, "token__key", message.key);
        span(button, "token__cause", causeWord(delivery));
        /* The outcome is a word before it is anything else. */
        span(button, "token__outcome", record.recorded
          ? COPY.bench.outcomeNew : COPY.bench.outcomeSkipped);
        button.addEventListener("click", function () {
          selectMessage(record.delivery, "learner");
        });
        item.appendChild(button);
        return item;
      }

      function drawBench() {
        benchTitle.textContent = COPY.bench.title;
        benchNote.textContent = COPY.bench.note;
        waitingTitle.textContent = COPY.bench.waitingTitle;
        deliveredTitle.textContent = COPY.bench.deliveredTitle;
        receiverTitle.textContent = COPY.bench.receiverTitle;
        seenTitle.textContent = COPY.bench.seenTitle;

        clear(waitingList);
        pending.forEach(function (id, at) {
          waitingList.appendChild(tokenFor(id, at));
        });
        waitingEmpty.textContent = COPY.bench.waitingEmpty;
        waitingEmpty.hidden = pending.length > 0;

        clear(deliveredList);
        handled.forEach(function (record, at) {
          deliveredList.appendChild(handledFor(record, at));
        });
        deliveredEmpty.textContent = COPY.bench.deliveredEmpty;
        deliveredEmpty.hidden = handled.length > 0;

        drawReceiver();
        drawLedger();
      }

      function drawReceiver() {
        var who = receiver();
        clear(receiverSelf);
        span(receiverSelf, "receiver__name", who.name);
        span(receiverSelf, "receiver__note", who.note);
        span(receiverSelf, "receiver__mode", mode === "keyed"
          ? COPY.bench.modeKeyedNow : COPY.bench.modeNaiveNow);

        clear(seenList);
        var keys = Object.keys(seen);
        keys.forEach(function (key) {
          var item = document.createElement("li");
          item.textContent = key;
          seenList.appendChild(item);
        });
        /* A receiver in naive mode records nothing, and says so rather than
           showing an empty list that looks like a bug. */
        seenEmpty.textContent = mode === "keyed"
          ? COPY.bench.seenEmpty : COPY.bench.seenOff;
        seenEmpty.hidden = keys.length > 0;
        seenList.hidden = keys.length === 0;
      }

      function drawLedger() {
        ledgerTitle.textContent = COPY.bench.ledgerTitle;
        clear(ledgerList);
        ledger.forEach(function (line, at) {
          var item = document.createElement("li");
          item.className = "effect";
          span(item, "effect__order", String(at + 1));
          span(item, "effect__text", line.text);
          span(item, "effect__key", line.key);
          ledgerList.appendChild(item);
        });
        ledgerEmpty.textContent = COPY.bench.ledgerEmpty;
        ledgerEmpty.hidden = ledger.length > 0;
        ledgerCount.textContent = ledger.length
          ? COPY.bench.ledgerCount(ledger.length, ledger[0].unit) : "";
        ledgerCount.hidden = ledger.length === 0;
      }

      /* --- the mode control -------------------------------------------------- */

      function buildMode() {
        modeLegend.textContent = COPY.bench.modeLegend;
        clear(modeOptions);
        [["naive", COPY.bench.modeNaive], ["keyed", COPY.bench.modeKeyed]]
          .forEach(function (option) {
            var label = document.createElement("label");
            label.className = "control control--choice";
            var input = document.createElement("input");
            input.type = "radio";
            input.name = shell.namespace + "-mode";
            input.value = option[0];
            input.setAttribute("data-mode-option", option[0]);
            input.id = shell.namespace + "-mode-" + option[0];
            label.setAttribute("for", input.id);
            input.addEventListener("change", function () { setMode(option[0]); });
            label.appendChild(input);
            span(label, "control__text", option[1]);
            modeOptions.appendChild(label);
          });
      }

      function syncMode() {
        shell.$$("[data-mode-option]", modeOptions).forEach(function (input) {
          input.checked = input.getAttribute("data-mode-option") === mode;
        });
      }

      /* Changing how a receiver works invalidates what it did: the ledger and
         the record are results of the old mode, and leaving them on screen
         would be a lie about the receiver that now exists. */
      function setMode(next) {
        if (mode === next) { return; }
        mode = next;
        resetRun();
        drawBench();
        drawReadout();
        shell.announce(COPY.announce.modeSet(mode === "keyed"
          ? COPY.bench.modeKeyedNow : COPY.bench.modeNaiveNow),
          { immediate: true });
        checkTasks();
      }

      function resetRun() {
        pending = (state().queue || []).slice();
        handled = [];
        seen = {};
        ledger = [];
      }

      /* --- delivering ---------------------------------------------------------
         The act, and the only thing on the page that changes the ledger. */

      function deliver(deliveryId, source) {
        var at = pending.indexOf(deliveryId);
        if (at === -1) { return; }
        var message = messageOf(deliveryId);
        var records = wouldRecord(deliveryId);

        pending.splice(at, 1);
        handled.push({ delivery: deliveryId, recorded: records });
        if (records) {
          ledger.push({ text: message.effect, key: message.key,
            unit: message.unit });
          if (mode === "keyed") { seen[message.key] = true; }
        }

        selection = { kind: "message", id: deliveryId, source: source };
        drawBench();
        drawReadout();
        if (source === "learner") { record(deliveryId, records); }
        shell.announce(COPY.announce.delivered(message.name,
          records ? COPY.bench.outcomeNew : COPY.bench.outcomeSkipped,
          COPY.bench.ledgerCount(ledger.length, message.unit)),
          { immediate: true });
        checkTasks();
        drawFound();
      }

      function record(deliveryId, records) {
        var delivery = DELIVERY[deliveryId];
        var message = MESSAGE[delivery.of];
        ranLegs[deliveryId] = COPY.found.line(message.name, message.key,
          causeWord(delivery),
          records ? COPY.bench.outcomeNew : COPY.bench.outcomeSkipped);
      }

      function foundLines() {
        return Object.keys(ranLegs).map(function (id) { return ranLegs[id]; });
      }

      function drawFound() {
        var lines = foundLines();
        if (!state().collect || !lines.length) {
          clear(foundList);
          found.hidden = true;
          return;
        }
        foundTitle.textContent = COPY.found.title;
        foundLead.textContent = COPY.found.lead;
        clear(foundList);
        lines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          foundList.appendChild(item);
        });
        found.hidden = false;
      }

      /* --- selecting ----------------------------------------------------------- */

      function selectMessage(deliveryId, source) {
        selection = { kind: "message", id: deliveryId, source: source };
        afterSelection();
      }

      receiverSelf.addEventListener("click", function () {
        selection = { kind: "receiver", id: state().receiver, source: "learner" };
        afterSelection();
      });

      function afterSelection() {
        drawMarks();
        drawReadout();
        if (selection.kind === "message") {
          var d = DELIVERY[selection.id];
          shell.announce(COPY.announce.selectedMessage(
            MESSAGE[d.of].name, MESSAGE[d.of].key, causeWord(d)),
            { immediate: true });
        } else {
          shell.announce(COPY.announce.selectedReceiver(receiver().name,
            mode === "keyed" ? COPY.bench.modeKeyedNow
              : COPY.bench.modeNaiveNow), { immediate: true });
        }
      }

      function drawMarks() {
        shell.$$("[data-token]").forEach(function (item) {
          var mine = selection && selection.kind === "message" &&
            selection.id === item.getAttribute("data-token");
          if (mine) { item.setAttribute("data-mark", selection.source); }
          else { item.removeAttribute("data-mark"); }
        });
        shell.$$("[data-handled]").forEach(function (item) {
          var mine = selection && selection.kind === "message" &&
            selection.id === item.getAttribute("data-handled");
          if (mine) { item.setAttribute("data-mark", selection.source); }
          else { item.removeAttribute("data-mark"); }
        });
        if (selection && selection.kind === "receiver") {
          receiverSelf.setAttribute("data-mark", "learner");
        } else {
          receiverSelf.removeAttribute("data-mark");
        }
      }

      /* --- the readout ---------------------------------------------------------
         Evidence before the act, and the outcome after it. What it never says
         is what the delivery is going to do. */

      function drawMessageReadout(deliveryId) {
        var delivery = DELIVERY[deliveryId];
        var message = MESSAGE[delivery.of];
        var alreadyHandled = handled.filter(function (r) {
          return r.delivery === deliveryId;
        })[0];

        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = message.name;
        readoutBody.appendChild(p);
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }

        fact(readoutBody, COPY.readout.keyLabel, message.key);
        fact(readoutBody, COPY.readout.bodyLabel, message.body);
        fact(readoutBody, COPY.readout.causeLabel, delivery.why);
        fact(readoutBody, COPY.readout.effectLabel, message.effect);

        if (alreadyHandled) {
          fact(readoutBody, COPY.readout.didLabel, alreadyHandled.recorded
            ? COPY.bench.outcomeNew : COPY.bench.outcomeSkipped);
          return;
        }
        /* Evidence, not the answer: which key it carries, and whether the
           receiver has recorded that key. What that means is the reading. */
        if (mode === "keyed") {
          fact(readoutBody, COPY.readout.wouldLabel, seen[message.key]
            ? COPY.readout.sameKey(message.key)
            : COPY.readout.newKey(message.key));
        } else {
          fact(readoutBody, COPY.readout.wouldLabel, COPY.readout.unknown);
        }
      }

      function drawReceiverReadout() {
        var who = receiver();
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = who.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.modeLabel, mode === "keyed"
          ? COPY.bench.modeKeyedNow : COPY.bench.modeNaiveNow);
        fact(readoutBody, COPY.readout.recordedLabel,
          Object.keys(seen).length
            ? Object.keys(seen).join(", ")
            : (mode === "keyed" ? COPY.bench.seenEmpty : COPY.bench.seenOff));
      }

      function drawReadout() {
        readoutTitle.textContent = COPY.readout.title;
        readoutEmpty.textContent = COPY.readout.empty;
        clear(readoutBody);
        if (!selection) {
          readoutEmpty.hidden = false;
          readoutBody.hidden = true;
          return;
        }
        readoutEmpty.hidden = true;
        readoutBody.hidden = false;
        if (selection.kind === "message") { drawMessageReadout(selection.id); }
        else { drawReceiverReadout(); }
      }

      /* --- the tasks ------------------------------------------------------------
         Read in the order they are listed: a task completes only once every
         task above it has. */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown; }

      function taskSatisfied(task) {
        if (task.kind === "mode") { return mode === state().modeTarget; }
        if (task.kind === "deliverAll") { return pending.length === 0; }
        return false;
      }

      function drawTasks() {
        var list = taskList();
        if (!list.length || !tasksReady()) {
          tasks.hidden = true;
          clear(tasksList);
          return;
        }
        tasksTitle.textContent =
          list.length > 1 ? COPY.tasks.titleMany : COPY.tasks.title;
        clear(tasksList);
        list.forEach(function (task) {
          var item = document.createElement("li");
          item.className = "task";
          item.setAttribute("data-task", task.id);
          item.setAttribute("data-done", done[task.id] ? "yes" : "no");
          span(item, "task__text", task.text);
          var word = span(item, "task__state",
            done[task.id] ? COPY.tasks.done : COPY.tasks.todo);
          if (task.kind === "deliverAll" && !done[task.id] && handled.length) {
            word.textContent = COPY.tasks.deliveredOf(handled.length,
              handled.length + pending.length);
          }
          tasksList.appendChild(item);
        });
        tasks.hidden = false;
      }

      function checkTasks() {
        if (!tasksReady() || complete) { drawTasks(); return; }
        var list = taskList();
        for (var at = 0; at < list.length; at += 1) {
          var task = list[at];
          if (done[task.id]) { continue; }
          if (!taskSatisfied(task)) { break; }
          done[task.id] = true;
          if (task.done) {
            block(feedback, task.done, "good");
            shell.announce(COPY.announce.taskDone(task.done.cue,
              TermTips.plain(task.done.body[0])), { immediate: true });
          }
        }
        drawTasks();
        settle();
      }

      function allDone() {
        var list = taskList();
        return list.length > 0 && list.every(function (t) { return done[t.id]; });
      }

      function settle() {
        if (complete || !allDone()) { return; }
        complete = true;
        if (state().principle) { block(principle, state().principle, null); }
        shell.announce(COPY.announce.stateDone);
        offerNext();
      }

      /* --- the retrieval check --------------------------------------------------- */

      function drawRetrieval() {
        if (!state().retrieval) {
          retrieval.hidden = true;
          clear(retrievalList);
          return;
        }
        retrievalLabel.textContent = COPY.tasks.title;
        retrievalTitle.textContent = COPY.retrieval.title;
        retrievalLead.textContent = COPY.retrieval.lead;
        clear(retrievalList);
        COPY.retrieval.items.forEach(function (item) {
          var row = document.createElement("li");
          row.className = "check";
          row.setAttribute("data-check", item.id);
          span(row, "check__text", item.text);
          var options = document.createElement("div");
          options.className = "check__options";
          item.options.forEach(function (option) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "check__option";
            button.setAttribute("data-option", option.id);
            span(button, "check__option-text", option.text);
            button.addEventListener("click", function () {
              answerCheck(item, option, button, row);
            });
            options.appendChild(button);
          });
          row.appendChild(options);
          var why = document.createElement("p");
          why.className = "check__why";
          why.setAttribute("data-why", item.id);
          why.hidden = true;
          row.appendChild(why);
          retrievalList.appendChild(row);
        });
        showRetrievalProgress();
        retrieval.hidden = false;
      }

      function showRetrievalProgress() {
        retrievalProgress.textContent = COPY.retrieval.progress(
          Object.keys(answered).length, COPY.retrieval.items.length);
      }

      function answerCheck(item, option, button, row) {
        var why = row.querySelector("[data-why]");
        why.textContent = option.why;
        why.hidden = false;
        why.setAttribute("data-tone", option.fits ? "good" : "warn");
        if (!button.getAttribute("data-state")) {
          button.setAttribute("data-state", option.fits ? "fits" : "rejected");
          span(button, "check__mark",
            option.fits ? COPY.retrieval.fits : COPY.retrieval.rejected);
        }
        if (option.fits) { answered[item.id] = true; }
        showRetrievalProgress();
        shell.announce(option.why, { immediate: true });
      }

      /* --- the pieces of a state -------------------------------------------------- */

      function renderObjectives() {
        objectivesTitle.textContent = COPY.objectives.title;
        objectivesLead.textContent = COPY.objectives.lead;
        clear(objectivesList);
        COPY.objectives.items.forEach(function (item) {
          var row = document.createElement("li");
          row.textContent = item;
          objectivesList.appendChild(row);
        });
        objectives.hidden = false;
      }

      function renderKeyTerms(current) {
        clear(keyTermsList);
        var wanted = current.keyTerms || [];
        if (!wanted.length) { keyTerms.hidden = true; return; }
        keyTermsTitle.textContent = COPY.keyTermsTitle;
        wanted.forEach(function (key) {
          var entry = COPY.glossary[key];
          var pair = document.createElement("dl");
          pair.className = "key-terms__pair";
          var dt = document.createElement("dt");
          var dd = document.createElement("dd");
          dt.textContent = entry.term;
          dd.textContent = entry.definition;
          pair.appendChild(dt);
          pair.appendChild(dd);
          keyTermsList.appendChild(pair);
        });
        keyTerms.hidden = false;
      }

      function renderRecap() {
        recapAskTitle.textContent = COPY.recap.askTitle;
        recapLimitsTitle.textContent = COPY.recap.limitsTitle;
        clear(recapAsk);
        clear(recapLimits);
        COPY.recap.askLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapAsk.appendChild(item);
        });
        COPY.recap.limitLines.forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          recapLimits.appendChild(item);
        });
        recap.hidden = false;
      }

      /* --- the learner's own receiver ---------------------------------------------- */

      function ownLines() {
        var lines = [];
        COPY.ownWork.fields.forEach(function (field) {
          var value = (written[field.id] || "").replace(/\s+/g, " ").trim();
          if (!value) { return; }
          lines.push({ label: field.label, value: value });
        });
        return lines;
      }

      function buildOwnWork() {
        ownLabel.textContent = COPY.tasks.title;
        ownTitle.textContent = COPY.ownWork.title;
        ownLead.textContent = COPY.ownWork.lead;
        ownPreviewTitle.textContent = COPY.ownWork.previewTitle;
        ownNote.textContent = COPY.ownWork.note;
        ownGo.textContent = COPY.ownWork.action;
        clear(ownFields);
        COPY.ownWork.fields.forEach(function (field) {
          var wrapper = document.createElement("div");
          wrapper.className = "control";
          var label = document.createElement("label");
          label.className = "control__label";
          label.textContent = field.label;
          var input = document.createElement("input");
          input.type = "text";
          input.className = "control__text";
          input.setAttribute("data-own", field.id);
          input.id = shell.namespace + "-own-" + field.id;
          label.setAttribute("for", input.id);
          input.addEventListener("input", function () {
            written[field.id] = input.value;
            drawOwnWork();
          });
          var mark = document.createElement("span");
          mark.className = "control__state";
          mark.setAttribute("data-own-state", field.id);
          wrapper.appendChild(label);
          wrapper.appendChild(input);
          wrapper.appendChild(mark);
          ownFields.appendChild(wrapper);
        });
      }

      function drawOwnWork(quiet) {
        var lines = ownLines();
        var total = COPY.ownWork.fields.length;
        shell.$$("[data-own-state]", ownFields).forEach(function (mark) {
          var filled = Boolean(
            (written[mark.getAttribute("data-own-state")] || "").trim());
          mark.textContent = filled
            ? COPY.ownWork.fieldSaved : COPY.ownWork.fieldEmpty;
          mark.setAttribute("data-filled", filled ? "yes" : "no");
        });
        ownSummary.textContent = COPY.ownWork.lineCount(lines.length, total);
        clear(ownPreviewList);
        lines.forEach(function (line) {
          var item = document.createElement("li");
          span(item, "own-work__preview-label", line.label);
          span(item, "own-work__preview-value", line.value);
          ownPreviewList.appendChild(item);
        });
        ownPreview.hidden = lines.length === 0;
        if (!quiet && lines.length !== counted) {
          shell.announce(COPY.ownWork.lineCount(lines.length, total));
        }
        counted = lines.length;
      }

      function syncOwnWork() {
        shell.$$("[data-own]", ownFields).forEach(function (input) {
          input.value = written[input.getAttribute("data-own")] || "";
        });
        drawOwnWork(true);
      }

      ownGo.addEventListener("click", function () {
        var said = COPY.ownWork.confirmed(ownLines().length);
        ownConfirm.textContent = said;
        ownConfirm.hidden = false;
        shell.announce(said, { immediate: true });
        var copyButton = shell.$("[data-artefact-copy]");
        if (copyButton) { copyButton.focus(); }
      });

      /* --- rendering one state ------------------------------------------------------ */

      function markArtefactPhase() {
        var ready = finished();
        artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
        artefactLead.textContent =
          ready ? COPY.artefactLead : COPY.artefactLeadPending;
      }

      function render(options) {
        var current = state();
        var focusPanel = !(options && options.silent);

        if (current.signal) {
          signalText.textContent = current.signal;
          signal.hidden = false;
        } else { signal.hidden = true; }

        panelTitle.textContent = current.title;
        taught(panelBody, current.body);

        if (current.hint) {
          tips.write(hint, current.hint, defined());
          hint.hidden = false;
        } else { hint.hidden = true; clear(hint); }

        feedback.hidden = true; clear(feedback);
        principle.hidden = true; clear(principle);
        closing.hidden = true;
        nextLead.hidden = true;

        var hasBench = !current.recap;
        bench.hidden = !hasBench;
        ledgerBlock.hidden = !hasBench;
        readout.hidden = !hasBench;

        mode = current.mode;
        resetRun();

        if (hasBench) {
          drawBench();
        } else {
          clear(waitingList); clear(deliveredList); clear(ledgerList);
          clear(seenList);
          benchTitle.textContent = ""; benchNote.textContent = "";
          ledgerCount.textContent = "";
        }

        /* The mode control appears only where the state asks the learner to
           choose. Elsewhere the mode is the demonstration's, not theirs. */
        modeGroup.hidden = !(current.modeChoice && hasBench);
        syncMode();

        drawMarks();
        drawReadout();
        renderKeyTerms(current);
        drawTasks();
        drawRetrieval();
        drawFound();

        recap.hidden = !current.recap;
        if (current.recap) { renderRecap(); }
        ownWork.hidden = !current.ownWork;
        if (current.ownWork) { syncOwnWork(); }
        else { ownConfirm.hidden = true; }

        if (current.closing) {
          taught(closing, current.closing);
          closing.hidden = false;
        }

        advance.hidden = true;
        if (current.action) {
          advance.hidden = false;
          advance.textContent = current.action;
        } else if (current.worked && !shown) {
          advance.hidden = false;
          advance.textContent = current.workedAction;
        }

        progress.textContent = COPY.progress(index + 1, COPY.states.length);
        markArtefactPhase();
        if (focusPanel) { panelTitle.focus(); }
      }

      function offerNext() {
        if (finished()) { return; }
        nextLead.textContent = COPY.advanceLead(COPY.states[index + 1].title);
        nextLead.hidden = false;
        advance.hidden = false;
        advance.textContent = index === COPY.states.length - 2
          ? COPY.finishLabel : COPY.continueLabel;
        advance.focus();
      }

      /* --- advancing ------------------------------------------------------------------ */

      function runWorked() {
        var current = state();
        shown = true;
        deliver(current.worked.deliver, "worked");
        block(feedback, current.worked, null);
        drawTasks();
        if (!taskList().length) {
          if (current.principle) { block(principle, current.principle, null); }
          complete = true;
          offerNext();
        } else {
          advance.hidden = true;
          checkTasks();
          if (!complete) { tasksTitle.focus(); }
        }
      }

      advance.addEventListener("click", function () {
        var current = state();
        if (current.worked && !shown) { runWorked(); return; }
        if (finished()) { return; }
        index += 1;
        shown = false;
        done = {};
        complete = false;
        selection = null;
        render();
        if (finished()) {
          shell.announce(COPY.announce.finished, { immediate: true });
        }
      });

      /* --- the artefact ----------------------------------------------------------------- */

      function ownSection() {
        return ownLines().map(function (line) {
          return "- **" + line.label + "** " + line.value;
        });
      }

      ArtefactExport.register(shell.root, function () {
        if (!finished()) {
          return { ready: false, reason: COPY.artefactNotReady };
        }
        var parts = ["# " + COPY.artefactHeading, COPY.artefactIntro];
        function push(heading, rows) {
          if (!rows.length) { return; }
          parts.push("## " + heading, rows.join("\n"));
        }
        var lines = foundLines().map(function (line) { return "- " + line; });
        if (!lines.length) { parts.push(COPY.artefactNothingRun); }
        push(COPY.artefactRunsHeading, lines);
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactOwnHeading, ownSection());
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "the-message-that-arrived-twice",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset ------------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        selection = null;
        ranLegs = {};
        shown = false;
        done = {};
        answered = {};
        written = {};
        counted = 0;
        complete = false;
        ownConfirm.hidden = true;
        ownConfirm.textContent = "";
        syncOwnWork();
        render({ silent: true });
      });

      lead.textContent = COPY.lead;
      renderObjectives();
      buildMode();
      buildOwnWork();

      shell.reset({ silent: true });
      shell.announce(COPY.announce.ready, { immediate: true });
    });
})();
