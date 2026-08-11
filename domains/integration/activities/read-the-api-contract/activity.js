/* =========================================================================
   Read the API contract — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE TWO COMPUTED THINGS. Nothing on the page is authored per outcome.

   1. THE ANSWER TO A REQUEST. The learner includes or leaves out declared
      fields. If a required field of the current operation is missing, the
      order service answers 400 and names the FIRST such field in contract
      order; otherwise it answers the operation's success code with the
      response body. That is the whole rule.

   2. WHETHER A CONSUMER SURVIVES A CHANGE. Each consumer declares what it
      sends and what it reads; each change declares a kind and a target.
      survives() is a function of the two, so eighteen verdicts exist and
      none of them is written down. The sentence explaining each is looked
      up by the change's kind and whether it broke, never by the pair.

   AND A THIRD, SMALLER ONE. A situation declares who can fix it, and the
   response class follows: nobody → 2xx, the caller → 4xx, the owner → 5xx.
   The exact code is declared, because 400 and 404 are different answers.

   NO DRAWING, AND NOTHING ARIA-HIDDEN. The contract, the exchange and the
   consumers are ordinary HTML: every field is a control and every value is
   text. There is no second layout for a narrow screen because nothing was
   ever scaled into a viewBox.

   NO ANIMATION AND NO TIMER. There is no setTimeout and no setInterval here.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="read-the-api-contract"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');

      var contractTitle = shell.$('[data-hook="contract-title"]');
      var opsList = shell.$('[data-hook="ops"]');
      var requestTitle = shell.$('[data-hook="request-title"]');
      var requestFields = shell.$('[data-hook="request-fields"]');
      var responseTitle = shell.$('[data-hook="response-title"]');
      var responseFields = shell.$('[data-hook="response-fields"]');

      var exchangeTitle = shell.$('[data-hook="exchange-title"]');
      var exchangeLead = shell.$('[data-hook="exchange-lead"]');
      var exchangeLine = shell.$('[data-hook="exchange-line"]');
      var wireRequest = shell.$('[data-hook="wire-request"]');
      var exchangeStatus = shell.$('[data-hook="exchange-status"]');
      var wireResponse = shell.$('[data-hook="wire-response"]');

      var situations = shell.$('[data-hook="situations"]');
      var situationsLabel = shell.$('[data-hook="situations-label"]');
      var situationsTitle = shell.$('[data-hook="situations-title"]');
      var situationsLead = shell.$('[data-hook="situations-lead"]');
      var situationsList = shell.$('[data-hook="situations-list"]');

      var consumers = shell.$('[data-hook="consumers"]');
      var consumersTitle = shell.$('[data-hook="consumers-title"]');
      var consumersList = shell.$('[data-hook="consumers-list"]');

      var changes = shell.$('[data-hook="changes"]');
      var changesLabel = shell.$('[data-hook="changes-label"]');
      var changesTitle = shell.$('[data-hook="changes-title"]');
      var changesLead = shell.$('[data-hook="changes-lead"]');
      var changesState = shell.$('[data-hook="changes-state"]');
      var changesList = shell.$('[data-hook="changes-list"]');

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
        shell: shell, glossary: COPY.glossary
      });

      var API = COPY.contract;
      var FIELD = {};
      API.fields.forEach(function (f) { FIELD[f.id] = f; });
      var OP = {};
      API.operations.forEach(function (o) { OP[o.id] = o; });
      var CONSUMER = {};
      API.consumers.forEach(function (c) { CONSUMER[c.id] = c; });
      var CHANGE = {};
      API.changes.forEach(function (c) { CHANGE[c.id] = c; });
      var SITUATION = {};
      API.situations.forEach(function (s) { SITUATION[s.id] = s; });

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var shown = 0;
      var done = {};
      var complete = false;
      var keepFeedback = false;

      var included = {};      // field id -> true, the request as built
      var applied = null;     // change id, or null
      var classed = {};       // situation id -> class id chosen
      var selection = null;   // {kind, id, source}
      var readParts = {};     // "op" | "request" | "response" -> true
      var tried = {};         // change id -> true, applied at least once
      var recorded = {};      // change id -> the line for the note
      var answered = {};
      var written = {};
      var counted = 0;

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }
      function operation() {
        return state().operation ? OP[state().operation] : null;
      }

      function clear(target) {
        while (target.firstChild) { target.removeChild(target.firstChild); }
      }

      function defined() { return state().keyTerms || []; }

      function taught(target, lines) {
        clear(target);
        (lines || []).forEach(function (line) {
          var p = document.createElement("p");
          tips.write(p, line, defined());
          target.appendChild(p);
        });
      }

      function block(target, content, tone, append) {
        if (!append) { clear(target); }
        if (tone) { target.setAttribute("data-tone", tone); }
        else { target.removeAttribute("data-tone"); }
        if (content.cue) {
          var v = document.createElement("p");
          v.className = "feedback__verdict";
          v.textContent = content.cue;
          target.appendChild(v);
        }
        (content.body || []).forEach(function (line) {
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
        row.className = "readout__row";
        span(row, "readout__label", label);
        span(row, "readout__value", value);
        target.appendChild(row);
        return row;
      }

      function names(ids, from) {
        return ids.map(function (id) { return from[id].name; }).join(", ");
      }

      /* =====================================================================
         THE DERIVATION.
         ================================================================== */

      /** The first required field of this operation that was left out. */
      function missingRequired() {
        var op = operation();
        var wanted = null;
        if (!op) { return null; }
        op.request.forEach(function (id) {
          if (wanted) { return; }
          if (FIELD[id].required && !included[id]) { wanted = id; }
        });
        return wanted;
      }

      function answer() {
        var op = operation();
        var missing = missingRequired();
        if (missing) {
          return { code: "400", ok: false, missing: missing };
        }
        return { code: op.success, ok: true, missing: null };
      }

      /** Whether the operation this consumer calls carries the field the
          change touches. A change to a field the caller never sees cannot
          reach it, whatever kind of change it is. */
      function reaches(consumer, change) {
        var op = OP[consumer.uses];
        return op.request.indexOf(change.target) !== -1 ||
          op.response.indexOf(change.target) !== -1;
      }

      /** Whether one consumer still works under one change. */
      function survives(consumer, change) {
        if (!reaches(consumer, change)) { return true; }
        if (change.kind === "addOptionalResponse" ||
            change.kind === "addOptionalRequest") {
          return true;
        }
        if (change.kind === "makeRequiredRequest") {
          return consumer.sends.indexOf(change.target) !== -1;
        }
        if (change.kind === "renameRequest") {
          return consumer.sends.indexOf(change.target) === -1;
        }
        return consumer.reads.indexOf(change.target) === -1;
      }

      function brokenBy(change) {
        return API.consumers.filter(function (c) {
          return !survives(c, change);
        });
      }

      /** Why this consumer is or is not affected. Looked up by kind. */
      function whyFor(consumer, change) {
        if (!reaches(consumer, change)) { return COPY.breakWhy.untouched; }
        var said = COPY.breakWhy[change.kind];
        if (typeof said === "string") { return said; }
        return survives(consumer, change) ? said.safe : said.broken;
      }

      /** The class a situation's answer belongs to, from who can fix it. */
      function classFor(situationId) {
        return COPY.causeClass[SITUATION[situationId].cause];
      }

      /* --- the contract ------------------------------------------------------ */

      function offeredChanges() { return state().changes || []; }

      function fieldRow(fieldId, side) {
        var data = FIELD[fieldId];
        var item = document.createElement("li");
        item.className = "field";
        item.setAttribute("data-field", fieldId);
        item.setAttribute("data-side", side);
        item.setAttribute("data-required", data.required ? "yes" : "no");

        var self = document.createElement("button");
        self.type = "button";
        self.className = "field__self";
        span(self, "field__name",
          COPY.board.fieldLine(data.name, data.type));
        span(self, "field__need", data.required
          ? COPY.board.requiredMark : COPY.board.optionalMark);
        span(self, "field__badge", "").hidden = true;
        self.addEventListener("click", function () {
          selectField(fieldId, "learner");
        });
        item.appendChild(self);

        if (side === "request" && data.in !== "path") {
          var toggle = document.createElement("button");
          toggle.type = "button";
          toggle.className = "field__include";
          toggle.setAttribute("data-include", fieldId);
          toggle.setAttribute("aria-pressed", included[fieldId] ? "true" : "false");
          toggle.textContent = included[fieldId]
            ? COPY.board.includedYes : COPY.board.includedNo;
          toggle.addEventListener("click", function () {
            toggleField(fieldId);
          });
          item.appendChild(toggle);
        }
        return item;
      }

      function drawContract() {
        var op = operation();
        contractTitle.textContent = COPY.board.contractTitle;
        requestTitle.textContent = COPY.board.requestTitle;
        responseTitle.textContent = COPY.board.responseTitle;

        clear(opsList);
        API.operations.forEach(function (each) {
          var item = document.createElement("li");
          item.className = "op";
          item.setAttribute("data-op", each.id);
          item.setAttribute("data-current", each.id === op.id ? "yes" : "no");
          var self = document.createElement("button");
          self.type = "button";
          self.className = "op__self";
          self.setAttribute("aria-pressed", each.id === op.id ? "true" : "false");
          span(self, "op__method", each.method);
          span(self, "op__path", each.path);
          span(self, "op__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectOp(each.id, "learner");
          });
          item.appendChild(self);
          opsList.appendChild(item);
        });

        clear(requestFields);
        op.request.forEach(function (id) {
          requestFields.appendChild(fieldRow(id, "request"));
        });
        clear(responseFields);
        op.response.forEach(function (id) {
          responseFields.appendChild(fieldRow(id, "response"));
        });
      }

      /* --- the exchange ------------------------------------------------------- */

      /* The sample values are written as they appear on the wire, quotes
         and all. A path parameter goes into the address without them.
         Written with an escape rather than a literal quote so that the
         copy lint's tokeniser is not thrown by a quote inside a pattern. */
      function bare(value) {
        return value.charAt(0) === "\u0022" ? value.slice(1, -1) : value;
      }

      function wireRow(fieldId, value) {
        var item = document.createElement("li");
        item.className = "wire__line";
        item.setAttribute("data-wire", fieldId);
        span(item, "wire__key", FIELD[fieldId].name);
        span(item, "wire__value", value);
        return item;
      }

      function drawExchange() {
        var op = operation();
        exchangeTitle.textContent = COPY.board.exchangeTitle;
        exchangeLead.textContent = COPY.board.exchangeLead;

        var path = op.path;
        op.request.forEach(function (id) {
          if (FIELD[id].in === "path") {
            path = path.replace("{" + FIELD[id].name + "}",
              bare(API.samples[id]));
          }
        });
        exchangeLine.textContent = COPY.board.requestLine(op.method, path);

        clear(wireRequest);
        var body = op.request.filter(function (id) {
          return FIELD[id].in !== "path" && included[id];
        });
        if (!body.length) {
          var empty = document.createElement("li");
          empty.className = "wire__empty";
          empty.textContent = COPY.board.bodyEmpty;
          wireRequest.appendChild(empty);
        } else {
          body.forEach(function (id) {
            wireRequest.appendChild(wireRow(id, API.samples[id]));
          });
        }

        var said = answer();
        exchangeStatus.textContent = said.ok
          ? COPY.outcomes.ok(said.code)
          : COPY.outcomes.rejected(said.code, FIELD[said.missing].name);
        exchangeStatus.setAttribute("data-ok", said.ok ? "yes" : "no");

        clear(wireResponse);
        if (!said.ok) { return; }
        op.response.forEach(function (id) {
          wireResponse.appendChild(wireRow(id, API.samples[id]));
        });
      }

      function toggleField(fieldId) {
        if (included[fieldId]) { delete included[fieldId]; }
        else { included[fieldId] = true; }
        selection = { kind: "field", id: fieldId, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.announce.included(FIELD[fieldId].name,
          included[fieldId] ? COPY.board.includedYes : COPY.board.includedNo)
          + " " + COPY.announce.answered(answer().code), { immediate: true });
        checkTasks();
        restore('[data-include="' + fieldId + '"]');
      }

      /* --- the consumers ------------------------------------------------------ */

      function drawConsumers() {
        consumersTitle.textContent = COPY.board.consumersTitle;
        clear(consumersList);
        API.consumers.forEach(function (each) {
          var item = document.createElement("li");
          item.className = "consumer";
          item.setAttribute("data-consumer", each.id);
          var verdict = applied
            ? (survives(each, CHANGE[applied]) ? "survives" : "breaks")
            : "untested";
          item.setAttribute("data-verdict", verdict);

          var self = document.createElement("button");
          self.type = "button";
          self.className = "consumer__self";
          span(self, "consumer__name", each.name);
          span(self, "consumer__uses",
            COPY.board.consumerReads + ": " + names(each.reads, FIELD));
          span(self, "consumer__verdict", verdict === "untested"
            ? COPY.board.untested
            : (verdict === "survives" ? COPY.board.survives
              : COPY.board.breaks));
          span(self, "consumer__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectConsumer(each.id, "learner");
          });
          item.appendChild(self);
          consumersList.appendChild(item);
        });
      }

      /* --- the proposed changes ------------------------------------------------ */

      function drawChanges() {
        var offered = offeredChanges();
        if (!offered.length) {
          changes.hidden = true; clear(changesList); return;
        }
        changesLabel.textContent = COPY.tasks.title;
        changesTitle.textContent = COPY.board.changesTitle;
        changesLead.textContent = COPY.board.changesLead;
        changesState.textContent = applied
          ? COPY.board.changeApplied(CHANGE[applied].what)
          : COPY.board.noChange;
        clear(changesList);
        offered.forEach(function (id) {
          var data = CHANGE[id];
          var item = document.createElement("li");
          item.className = "change";
          item.setAttribute("data-change", id);
          item.setAttribute("data-applied", applied === id ? "yes" : "no");

          var self = document.createElement("button");
          self.type = "button";
          self.className = "change__self";
          span(self, "change__what", data.what);
          span(self, "change__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectChange(id, "learner");
          });
          item.appendChild(self);

          var apply = document.createElement("button");
          apply.type = "button";
          apply.className = "change__apply";
          apply.setAttribute("data-apply", id);
          apply.setAttribute("aria-pressed", applied === id ? "true" : "false");
          apply.textContent = applied === id
            ? COPY.board.clearLabel : COPY.board.applyLabel;
          apply.addEventListener("click", function () { applyChange(id); });
          item.appendChild(apply);

          changesList.appendChild(item);
        });
        changes.hidden = false;
      }

      function applyChange(changeId) {
        applied = applied === changeId ? null : changeId;
        selection = { kind: "change", id: changeId, source: "learner" };
        redraw();
        drawReadout();
        if (applied) {
          tried[changeId] = true;
          record(changeId);
          shell.announce(COPY.announce.applied(CHANGE[changeId].what,
            brokenBy(CHANGE[changeId]).length), { immediate: true });
          var hurt = brokenBy(CHANGE[changeId]);
          block(feedback, {
            cue: hurt.length
              ? COPY.board.breaks + ": " + names(hurt.map(function (c) {
                return c.id;
              }), CONSUMER)
              : COPY.board.survives,
            body: [whyFor(hurt.length ? hurt[0] : API.consumers[0],
              CHANGE[changeId])]
          }, hurt.length ? "warn" : "good");
        } else {
          shell.announce(COPY.announce.cleared, { immediate: true });
          feedback.hidden = true;
          clear(feedback);
        }
        keepFeedback = true;
        checkTasks();
        keepFeedback = false;
        drawFound();
        restore('[data-apply="' + changeId + '"]');
      }

      /* --- the four situations -------------------------------------------------- */

      function drawSituations() {
        if (!state().situations) {
          situations.hidden = true; clear(situationsList); return;
        }
        situationsLabel.textContent = COPY.tasks.title;
        situationsTitle.textContent = COPY.board.situationsTitle;
        situationsLead.textContent = COPY.board.situationsLead;
        clear(situationsList);
        API.situations.forEach(function (each) {
          var row = document.createElement("li");
          row.className = "situation";
          row.setAttribute("data-situation", each.id);
          var picked = classed[each.id];
          row.setAttribute("data-answered",
            picked === classFor(each.id) ? "yes" : "no");
          span(row, "situation__text", each.text);

          var options = document.createElement("div");
          options.className = "situation__options";
          COPY.classes.forEach(function (each2) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "situation__option";
            button.setAttribute("data-class", each.id + ">" + each2.id);
            button.setAttribute("aria-pressed",
              picked === each2.id ? "true" : "false");
            button.textContent = COPY.board.classLabel(each2.name);
            button.addEventListener("click", function () {
              pickClass(each.id, each2.id);
            });
            options.appendChild(button);
          });
          row.appendChild(options);

          var why = document.createElement("p");
          why.className = "situation__why";
          why.setAttribute("data-why", each.id);
          if (picked) {
            why.textContent = picked === classFor(each.id)
              ? each.code + " — " + each.why : COPY.classMismatch[picked];
            why.setAttribute("data-tone",
              picked === classFor(each.id) ? "good" : "warn");
          } else { why.hidden = true; }
          row.appendChild(why);
          situationsList.appendChild(row);
        });
        situations.hidden = false;
      }

      function pickClass(situationId, classId) {
        classed[situationId] = classId;
        redraw();
        var right = classId === classFor(situationId);
        shell.announce(right
          ? COPY.announce.classed(SITUATION[situationId].text,
            SITUATION[situationId].code)
          : COPY.classMismatch[classId], { immediate: true });
        checkTasks();
        restore('[data-class="' + situationId + ">" + classId + '"]');
      }

      /* --- marks ----------------------------------------------------------------- */

      function markOne(nodes, attribute, kind) {
        nodes.forEach(function (node) {
          var mine = selection && selection.kind === kind &&
            selection.id === node.getAttribute(attribute);
          var badge = node.querySelector(".field__badge") ||
            node.querySelector(".op__badge") ||
            node.querySelector(".consumer__badge") ||
            node.querySelector(".change__badge");
          if (mine) {
            node.setAttribute("data-mark", selection.source);
            if (badge) {
              badge.textContent = selection.source === "worked"
                ? COPY.badges.shown : COPY.badges.selected;
              badge.hidden = false;
            }
          } else {
            node.removeAttribute("data-mark");
            if (badge) { badge.textContent = ""; badge.hidden = true; }
          }
        });
      }

      function drawMarks() {
        markOne(shell.$$("[data-field]"), "data-field", "field");
        markOne(shell.$$("[data-op]"), "data-op", "op");
        markOne(shell.$$("[data-consumer]"), "data-consumer", "consumer");
        markOne(shell.$$("[data-change]"), "data-change", "change");
        // The matching line of the exchange is marked in the same breath.
        shell.$$("[data-wire]").forEach(function (node) {
          var mine = selection && selection.kind === "field" &&
            selection.id === node.getAttribute("data-wire");
          if (mine) { node.setAttribute("data-mark", selection.source); }
          else { node.removeAttribute("data-mark"); }
        });
      }

      function redraw() {
        drawContract();
        drawExchange();
        drawSituations();
        drawConsumers();
        drawChanges();
        drawMarks();
      }

      function restore(selector) {
        var target = shell.$(selector);
        if (target && target.focus) { target.focus(); }
      }

      /* --- selecting -------------------------------------------------------------- */

      function after(selector) {
        drawMarks();
        drawReadout();
        checkTasks();
        if (selector) { restore(selector); }
      }

      function selectField(fieldId, source) {
        selection = { kind: "field", id: fieldId, source: source };
        if (source === "learner") {
          readParts[FIELD[fieldId].in === "response" ? "response" : "request"]
            = true;
        }
        shell.announce(COPY.announce.selectedField(FIELD[fieldId].name,
          FIELD[fieldId].required
            ? COPY.board.requiredMark : COPY.board.optionalMark),
          { immediate: true });
        after(null);
      }

      function selectOp(opId, source) {
        selection = { kind: "op", id: opId, source: source };
        if (source === "learner") { readParts.op = true; }
        shell.announce(COPY.announce.selectedOp(OP[opId].method, OP[opId].path),
          { immediate: true });
        after(null);
      }

      function selectConsumer(consumerId, source) {
        selection = { kind: "consumer", id: consumerId, source: source };
        shell.announce(COPY.announce.selectedConsumer(
          CONSUMER[consumerId].name, CONSUMER[consumerId].what),
          { immediate: true });
        after(null);
      }

      function selectChange(changeId, source) {
        selection = { kind: "change", id: changeId, source: source };
        shell.announce(COPY.announce.selectedChange(CHANGE[changeId].what),
          { immediate: true });
        after(null);
      }

      /* --- what the learner tried --------------------------------------------------- */

      function record(changeId) {
        var hurt = brokenBy(CHANGE[changeId]);
        recorded[changeId] = COPY.found.line(CHANGE[changeId].what,
          hurt.length
            ? names(hurt.map(function (c) { return c.id; }), CONSUMER)
            : COPY.found.nobody);
      }

      function foundLines() {
        return API.changes.filter(function (c) { return recorded[c.id]; })
          .map(function (c) { return recorded[c.id]; });
      }

      function drawFound() {
        var lines = foundLines();
        if (!lines.length) { clear(foundList); found.hidden = true; return; }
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

      /* --- the readout ------------------------------------------------------------- */

      function usedBy(fieldId, key) {
        return API.consumers.filter(function (c) {
          return c[key].indexOf(fieldId) !== -1;
        }).map(function (c) { return c.name; }).join(", ");
      }

      function readoutField(fieldId) {
        var data = FIELD[fieldId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.fieldWhere, data.in === "path"
          ? COPY.board.inPath : COPY.board.inBody);
        fact(readoutBody, COPY.readout.fieldType, data.type);
        fact(readoutBody, COPY.readout.fieldNeeded, data.required
          ? COPY.board.requiredMark : COPY.board.optionalMark);
        fact(readoutBody, COPY.readout.fieldWhat, data.what);
        fact(readoutBody, COPY.readout.fieldValue, API.samples[fieldId]);
        if (data.in === "response") {
          fact(readoutBody, COPY.readout.fieldReadBy,
            usedBy(fieldId, "reads") || COPY.readout.fieldNobody);
        } else {
          fact(readoutBody, COPY.readout.fieldSentBy,
            usedBy(fieldId, "sends") || COPY.readout.fieldNobody);
        }
      }

      function readoutOp(opId) {
        var data = OP[opId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.method + " " + data.path;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.opMethod, data.method);
        fact(readoutBody, COPY.readout.opPath, data.path);
        fact(readoutBody, COPY.readout.opWhat, data.summary);
        fact(readoutBody, COPY.readout.opSuccess, data.success);
      }

      function readoutConsumer(consumerId) {
        var data = CONSUMER[consumerId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.conWhat, data.what);
        fact(readoutBody, COPY.readout.conUses,
          OP[data.uses].method + " " + OP[data.uses].path);
        fact(readoutBody, COPY.readout.conSends, data.sends.length
          ? names(data.sends, FIELD) : COPY.board.consumerNothing);
        fact(readoutBody, COPY.readout.conReads, names(data.reads, FIELD));
        if (!applied) { return; }
        fact(readoutBody, COPY.readout.conStatus,
          survives(data, CHANGE[applied])
            ? COPY.board.survives : COPY.board.breaks);
        fact(readoutBody, COPY.readout.chgWhat, whyFor(data, CHANGE[applied]));
      }

      function readoutChange(changeId) {
        var data = CHANGE[changeId];
        var hurt = brokenBy(data);
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.chgWhat, data.what);
        fact(readoutBody, COPY.readout.chgKind, COPY.readout.kinds[data.kind]);
        fact(readoutBody, COPY.readout.chgBreaks, hurt.length
          ? names(hurt.map(function (c) { return c.id; }), CONSUMER)
          : COPY.readout.chgBreaksNobody);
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
        if (selection.source === "worked") {
          var s = document.createElement("p");
          s.className = "readout__source";
          s.textContent = COPY.badges.shown;
          readoutBody.appendChild(s);
        }
        if (selection.kind === "op") { readoutOp(selection.id); }
        else if (selection.kind === "consumer") {
          readoutConsumer(selection.id);
        } else if (selection.kind === "change") {
          readoutChange(selection.id);
        } else { readoutField(selection.id); }
      }

      /* --- the tasks --------------------------------------------------------------- */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown >= 1; }

      function taskSatisfied(task) {
        if (task.kind === "readParts") {
          return Boolean(readParts.op && readParts.request &&
            readParts.response);
        }
        if (task.kind === "sends") {
          return task.without.every(function (id) { return !included[id]; }) &&
            operation().request.every(function (id) {
              return task.without.indexOf(id) !== -1 || FIELD[id].in === "path"
                || included[id];
            });
        }
        if (task.kind === "classedAll") {
          return API.situations.every(function (s) {
            return classed[s.id] === classFor(s.id);
          });
        }
        if (task.kind === "applied") { return Boolean(tried[task.change]); }
        if (task.kind === "triedAll") {
          return offeredChanges().every(function (id) { return tried[id]; });
        }
        if (task.kind === "leftApplied") { return applied === task.change; }
        return false;
      }

      function drawTasks() {
        var list = taskList();
        if (!list.length || !tasksReady()) {
          tasks.hidden = true; clear(tasksList); return;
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
          if (!done[task.id] && task.kind === "readParts") {
            var seen = ["op", "request", "response"].filter(function (k) {
              return readParts[k];
            }).length;
            if (seen) { word.textContent = COPY.tasks.readOf(seen, 3); }
          }
          if (!done[task.id] && task.kind === "classedAll") {
            var made = API.situations.filter(function (s) {
              return classed[s.id] === classFor(s.id);
            }).length;
            if (made) {
              word.textContent = COPY.tasks.answeredOf(made,
                API.situations.length);
            }
          }
          if (!done[task.id] && task.kind === "triedAll") {
            var count = offeredChanges().filter(function (id) {
              return tried[id];
            }).length;
            if (count) {
              word.textContent = COPY.tasks.answeredOf(count,
                offeredChanges().length);
            }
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
            block(feedback, task.done, "good", keepFeedback);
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

      /* --- the retrieval check ------------------------------------------------------ */

      function drawRetrieval() {
        if (!state().retrieval) {
          retrieval.hidden = true; clear(retrievalList); return;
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

      /* --- the pieces of a state ------------------------------------------------------ */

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

      /* --- the learner's own API ---------------------------------------------------- */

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

      /* --- rendering one state --------------------------------------------------------- */

      function markArtefactPhase() {
        var ready = finished();
        artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
        artefactLead.textContent =
          ready ? COPY.artefactLead : COPY.artefactLeadPending;
      }

      function workedStages() {
        return state().worked ? state().worked.stages : [];
      }

      function setIncluded(list) {
        included = {};
        (list || []).forEach(function (id) { included[id] = true; });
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

        var op = operation();
        board.hidden = !op;
        readout.hidden = !op;

        setIncluded(current.include);
        applied = null;
        classed = {};

        if (op) {
          boardTitle.textContent = COPY.board.title;
          boardNote.textContent = COPY.board.note;
          redraw();
        } else {
          clear(opsList); clear(requestFields); clear(responseFields);
          clear(wireRequest); clear(wireResponse); clear(consumersList);
          clear(situationsList); clear(changesList);
          boardTitle.textContent = ""; boardNote.textContent = "";
          situations.hidden = true;
          changes.hidden = true;
        }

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
        } else if (current.worked && shown < workedStages().length) {
          advance.hidden = false;
          advance.textContent = shown === 0
            ? current.workedIntro : workedStages()[shown - 1].next;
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
        var stages = workedStages();
        var stage = stages[shown];
        setIncluded(stage.include);
        selection = {
          kind: stage.select.kind, id: stage.select.id, source: "worked"
        };
        shown += 1;
        redraw();
        drawReadout();
        block(feedback, stage, null);
        if (shown < stages.length) {
          advance.textContent = stage.next;
          advance.focus();
          return;
        }
        advance.hidden = true;
        if (state().principle) { block(principle, state().principle, null); }
        complete = true;
        offerNext();
      }

      advance.addEventListener("click", function () {
        var current = state();
        if (current.worked && shown < workedStages().length) {
          runWorked();
          return;
        }
        if (finished()) { return; }
        index += 1;
        shown = 0;
        done = {};
        complete = false;
        selection = null;
        readParts = {};
        tried = {};
        render();
        if (finished()) {
          shell.announce(COPY.announce.finished, { immediate: true });
        }
      });

      /* --- the artefact ---------------------------------------------------------------- */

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
        if (!lines.length) { parts.push(COPY.artefactNothingApplied); }
        push(COPY.artefactChangesHeading, lines);
        push(COPY.artefactOwnHeading, ownSection());
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "read-the-api-contract",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset ------------------------------------------------------------------------ */

      shell.onReset(function () {
        index = 0;
        shown = 0;
        done = {};
        complete = false;
        selection = null;
        readParts = {};
        tried = {};
        recorded = {};
        answered = {};
        written = {};
        counted = 0;
        ownConfirm.hidden = true;
        ownConfirm.textContent = "";
        syncOwnWork();
        render({ silent: true });
      });

      lead.textContent = COPY.lead;
      renderObjectives();
      buildOwnWork();

      shell.reset({ silent: true });
      shell.announce(COPY.announce.ready, { immediate: true });

      /* Exposed for the headless run, which derives the same answers and the
         same verdicts and compares. Nothing on the page reads it. */
      shell.root.aplSurvives = survives;
      shell.root.aplReaches = reaches;
      shell.root.aplClassFor = classFor;
    });
})();
