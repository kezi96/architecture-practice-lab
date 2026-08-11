/* =========================================================================
   Who can reach what? — behaviour
   -------------------------------------------------------------------------
   A seven-state Guided Technical Apprenticeship. Every learner-facing string
   is in COPY (copy.js).

   THE THREE COMPUTED ANSWERS. Nothing on the page is authored per outcome.

     hasPath(from, to)   some rule that is ON has a source covering the
                         source machine's ZONE, this destination, and the
                         PORT that destination listens on. All three, or
                         there is no path. A rule whose source is `any`
                         covers every zone, which is what makes the shop
                         front public and the database exposed.
     permits(from, to)   the destination's own permission list names the
                         source machine's identity. It reads no rule and no
                         port, and it is answered whether or not anything
                         arrived.
     resultOf(attempt)   blocked, refused, or allowed — in that order.

     Six attempts under sixty-four rule settings, and none of the answers is
     written down. The sentence explaining each is looked up by the REASON,
     never by the source-and-destination pair.

   WHY THE ZONE CARRIES THE STOP. A blocked attempt stops at the edge of the
   destination's zone, so the zone is what says nothing crossed. That is the
   one thing a map can say and a list cannot.

   NO DRAWING, AND NOTHING ARIA-HIDDEN. A zone is a list item and a machine
   is a control, so there is no second layout for a narrow screen and no
   transcript to keep in step with a picture.

   NO ANIMATION AND NO TIMER. There is no setTimeout and no setInterval.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="who-can-reach-what"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');

      var estateTitle = shell.$('[data-hook="estate-title"]');
      var estateLead = shell.$('[data-hook="estate-lead"]');
      var zonesList = shell.$('[data-hook="zones"]');
      var estateResult = shell.$('[data-hook="estate-result"]');

      var exposureTitle = shell.$('[data-hook="exposure-title"]');
      var exposureList = shell.$('[data-hook="exposure-list"]');

      var rulesTitle = shell.$('[data-hook="rules-title"]');
      var rulesLead = shell.$('[data-hook="rules-lead"]');
      var rulesList = shell.$('[data-hook="rules-list"]');

      var triesTitle = shell.$('[data-hook="tries-title"]');
      var triesLead = shell.$('[data-hook="tries-lead"]');
      var triesList = shell.$('[data-hook="tries-list"]');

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

      var MAP = COPY.map;
      var ZONE = {};
      MAP.zones.forEach(function (z) { ZONE[z.id] = z; });
      var NODE = {};
      MAP.nodes.forEach(function (n) { NODE[n.id] = n; });
      var IDENTITY = {};
      MAP.identities.forEach(function (i) { IDENTITY[i.id] = i; });
      var RULE = {};
      MAP.rules.forEach(function (r) { RULE[r.id] = r; });
      var TRY = {};
      MAP.attempts.forEach(function (t) { TRY[t.id] = t; });

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var shown = 0;
      var done = {};
      var complete = false;

      var on = {};            // rule id -> true, the rules switched on
      var attempt = null;     // attempt id being made
      var tried = {};         // attempt id -> true, pressed at least once
      var selection = null;   // {kind, id, source}
      var readParts = {};     // "node" | "rule" | "try" -> true
      var answered = {};
      var written = {};
      var counted = 0;

      function state() { return COPY.states[index]; }
      function finished() { return index >= COPY.states.length - 1; }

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
        row.className = "readout__fact";
        span(row, "readout__label", label);
        span(row, "readout__value", value);
        target.appendChild(row);
        return row;
      }

      function ruleLine(rule) {
        return COPY.board.ruleLine(
          rule.from === "any" ? COPY.board.anySource : ZONE[rule.from].name,
          NODE[rule.to].name, rule.port);
      }

      /* =====================================================================
         THE DERIVATION.
         ================================================================== */

      /** Whether a rule's source covers a machine's zone. `any` covers all. */
      function sourceCovers(rule, fromId) {
        return rule.from === "any" || rule.from === NODE[fromId].in;
      }

      /** The rule that is on and makes this path exist, or null. */
      function pathRule(fromId, toId) {
        var wanted = null;
        MAP.rules.forEach(function (rule) {
          if (wanted || !on[rule.id]) { return; }
          if (rule.to !== toId) { return; }
          if (rule.port !== NODE[toId].listens) { return; }
          if (sourceCovers(rule, fromId)) { wanted = rule.id; }
        });
        return wanted;
      }

      function hasPath(fromId, toId) {
        return Boolean(pathRule(fromId, toId));
      }

      /** Whether a rule that is on names this source and destination but on
          a port the destination does not answer on. Nothing but an
          explanation depends on it. */
      function wrongPortRule(fromId, toId) {
        var wanted = null;
        MAP.rules.forEach(function (rule) {
          if (wanted || !on[rule.id]) { return; }
          if (rule.to !== toId || rule.port === NODE[toId].listens) { return; }
          if (sourceCovers(rule, fromId)) { wanted = rule.id; }
        });
        return wanted;
      }

      /** Whether the destination's own permission list names this identity. */
      function permits(fromId, toId) {
        var listed = MAP.permits[toId] || [];
        return listed.indexOf(NODE[fromId].identity) !== -1;
      }

      /** What one attempt does, and why. */
      function resultOf(tryId) {
        var each = TRY[tryId];
        var path = hasPath(each.from, each.to);
        var allowed = permits(each.from, each.to);
        if (!path) {
          return {
            state: "blocked",
            path: false,
            permitted: allowed,
            why: wrongPortRule(each.from, each.to) ? "wrongPort" : "noRule"
          };
        }
        return {
          state: allowed ? "allowed" : "refused",
          path: true,
          permitted: allowed,
          why: allowed ? "pathAndPermit" : "pathOnly"
        };
      }

      /** How many machines can reach one destination over the network. */
      function reachedBy(toId) {
        return MAP.nodes.filter(function (node) {
          return node.id !== toId && hasPath(node.id, toId);
        });
      }

      function destinations() {
        return MAP.nodes.filter(function (node) {
          return node.listens !== null;
        });
      }

      /** The one sentence under the map, for the attempt being made. */
      function resultLine() {
        var each = TRY[attempt];
        var said = resultOf(attempt);
        var from = NODE[each.from].name;
        var to = NODE[each.to].name;
        if (said.state === "blocked") {
          return COPY.outcomes.blocked(from, to, NODE[each.to].listens);
        }
        if (said.state === "refused") {
          return COPY.outcomes.refused(from, to,
            IDENTITY[NODE[each.from].identity].name);
        }
        return COPY.outcomes.allowed(from, to);
      }

      /* --- the estate ---------------------------------------------------------- */

      function nodeRow(node) {
        var each = TRY[attempt];
        var item = document.createElement("li");
        item.className = "machine";
        item.setAttribute("data-node", node.id);
        item.setAttribute("data-role", node.id === each.from ? "from"
          : (node.id === each.to ? "to" : "none"));

        var self = document.createElement("button");
        self.type = "button";
        self.className = "machine__self";
        span(self, "machine__name", node.name);
        span(self, "machine__listens", node.listens === null
          ? COPY.board.listensNothing
          : COPY.board.listensOn(node.listens));
        span(self, "machine__identity", node.identity === null
          ? "" : COPY.board.identityIs(IDENTITY[node.identity].name));
        var mark = span(self, "machine__role", "");
        if (node.id === each.from) { mark.textContent = COPY.board.fromMark; }
        else if (node.id === each.to) { mark.textContent = COPY.board.toMark; }
        else { mark.hidden = true; }
        span(self, "machine__badge", "").hidden = true;
        self.addEventListener("click", function () {
          selectNode(node.id, "learner");
        });
        item.appendChild(self);
        return item;
      }

      function drawEstate() {
        var each = TRY[attempt];
        var said = resultOf(attempt);
        estateTitle.textContent = COPY.board.mapTitle;
        estateLead.textContent = COPY.board.mapLead;
        clear(zonesList);
        MAP.zones.forEach(function (zone) {
          var item = document.createElement("li");
          item.className = "zone";
          item.setAttribute("data-zone", zone.id);
          item.setAttribute("data-outside", zone.outside ? "yes" : "no");
          // The destination's zone is what says whether anything crossed.
          item.setAttribute("data-crossed",
            zone.id !== NODE[each.to].in ? "none"
              : (said.path ? "yes" : "no"));

          var head = document.createElement("p");
          head.className = "zone__name";
          head.textContent = zone.name;
          item.appendChild(head);
          if (zone.outside) {
            var note = document.createElement("p");
            note.className = "zone__note";
            note.textContent = COPY.board.outsideMark;
            item.appendChild(note);
          }

          var machines = document.createElement("ul");
          machines.className = "zone__machines";
          MAP.nodes.forEach(function (node) {
            if (node.in !== zone.id) { return; }
            machines.appendChild(nodeRow(node));
          });
          item.appendChild(machines);
          zonesList.appendChild(item);
        });

        estateResult.textContent = resultLine();
        estateResult.setAttribute("data-outcome", said.state);
      }

      function drawExposure() {
        exposureTitle.textContent = COPY.board.exposureTitle;
        clear(exposureList);
        destinations().forEach(function (node) {
          var item = document.createElement("li");
          item.className = "exposure__line";
          item.setAttribute("data-exposure", node.id);
          item.setAttribute("data-open", String(reachedBy(node.id).length));
          item.textContent = COPY.board.exposureLine(node.name,
            reachedBy(node.id).length, MAP.nodes.length - 1);
          exposureList.appendChild(item);
        });
      }

      /* --- the rules ------------------------------------------------------------ */

      function offered() { return state().offer || []; }

      function drawRules() {
        rulesTitle.textContent = COPY.board.rulesTitle;
        rulesLead.textContent = COPY.board.rulesLead;
        clear(rulesList);
        MAP.rules.forEach(function (rule) {
          var item = document.createElement("li");
          item.className = "rule";
          item.setAttribute("data-rule", rule.id);
          item.setAttribute("data-on", on[rule.id] ? "yes" : "no");

          var self = document.createElement("button");
          self.type = "button";
          self.className = "rule__self";
          span(self, "rule__line", ruleLine(rule));
          span(self, "rule__state",
            on[rule.id] ? COPY.board.ruleOn : COPY.board.ruleOff);
          span(self, "rule__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectRule(rule.id, "learner");
          });
          item.appendChild(self);

          if (offered().indexOf(rule.id) !== -1) {
            var toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "rule__switch";
            toggle.setAttribute("data-switch", rule.id);
            toggle.setAttribute("aria-pressed", on[rule.id] ? "true" : "false");
            toggle.textContent = on[rule.id]
              ? COPY.board.switchOff : COPY.board.switchOn;
            toggle.addEventListener("click", function () {
              switchRule(rule.id);
            });
            item.appendChild(toggle);
          }
          rulesList.appendChild(item);
        });
      }

      function switchRule(ruleId) {
        if (on[ruleId]) { delete on[ruleId]; }
        else { on[ruleId] = true; }
        selection = { kind: "rule", id: ruleId, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.announce.switched(ruleLine(RULE[ruleId]),
          on[ruleId] ? COPY.board.ruleOn : COPY.board.ruleOff) + " " +
          resultLine(), { immediate: true });
        checkTasks();
        restore('[data-switch="' + ruleId + '"]');
      }

      /* --- the six attempts ------------------------------------------------------ */

      function drawTries() {
        triesTitle.textContent = COPY.board.attemptsTitle;
        triesLead.textContent = COPY.board.attemptsLead;
        clear(triesList);
        MAP.attempts.forEach(function (each) {
          var said = resultOf(each.id);
          var item = document.createElement("li");
          item.className = "try";
          item.setAttribute("data-try", each.id);
          item.setAttribute("data-result", said.state);
          item.setAttribute("data-trying", each.id === attempt ? "yes" : "no");

          var self = document.createElement("button");
          self.type = "button";
          self.className = "try__self";
          span(self, "try__what", each.what);
          span(self, "try__pair", NODE[each.from].name + " → " +
            NODE[each.to].name + " : " + NODE[each.to].listens);

          var cells = document.createElement("span");
          cells.className = "try__cells";
          var network = document.createElement("span");
          network.className = "try__cell";
          network.setAttribute("data-cell", "network");
          span(network, "try__cell-label", COPY.board.colNetwork);
          span(network, "try__cell-value",
            said.path ? COPY.board.reaches : COPY.board.noPath);
          cells.appendChild(network);

          var who = document.createElement("span");
          who.className = "try__cell";
          who.setAttribute("data-cell", "identity");
          span(who, "try__cell-label", COPY.board.colIdentity);
          span(who, "try__cell-value",
            said.permitted ? COPY.board.permitted : COPY.board.notPermitted);
          cells.appendChild(who);

          var result = document.createElement("span");
          result.className = "try__cell";
          result.setAttribute("data-cell", "result");
          span(result, "try__cell-label", COPY.board.colResult);
          span(result, "try__cell-value", said.state === "allowed"
            ? COPY.board.resultAllowed
            : (said.state === "refused" ? COPY.board.resultRefused
              : COPY.board.resultBlocked));
          cells.appendChild(result);
          self.appendChild(cells);

          span(self, "try__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectTry(each.id, "learner");
          });
          item.appendChild(self);

          var go = document.createElement("button");
          go.type = "button";
          go.className = "try__go";
          go.setAttribute("data-go", each.id);
          go.setAttribute("aria-pressed", each.id === attempt ? "true" : "false");
          go.textContent = each.id === attempt
            ? COPY.board.tryCurrent : COPY.board.tryLabel;
          go.addEventListener("click", function () { makeAttempt(each.id); });
          item.appendChild(go);

          triesList.appendChild(item);
        });
      }

      function makeAttempt(tryId) {
        attempt = tryId;
        tried[tryId] = true;
        selection = { kind: "try", id: tryId, source: "learner" };
        readParts.try = true;
        redraw();
        drawReadout();
        shell.announce(COPY.announce.tried(TRY[tryId].what, resultLine()),
          { immediate: true });
        checkTasks();
        restore('[data-go="' + tryId + '"]');
      }

      /* --- marks -------------------------------------------------------------------- */

      function markOne(nodes, attribute, kind) {
        nodes.forEach(function (node) {
          var mine = selection && selection.kind === kind &&
            selection.id === node.getAttribute(attribute);
          var badge = node.querySelector(".machine__badge") ||
            node.querySelector(".rule__badge") ||
            node.querySelector(".try__badge");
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
        markOne(shell.$$("[data-node]"), "data-node", "node");
        markOne(shell.$$("[data-rule]"), "data-rule", "rule");
        markOne(shell.$$("[data-try]"), "data-try", "try");
        // Selecting a destination marks its line in the reachability summary,
        // so the pairing across the two panes needs no pointer.
        shell.$$("[data-exposure]").forEach(function (node) {
          var mine = selection && selection.kind === "node" &&
            selection.id === node.getAttribute("data-exposure");
          if (mine) { node.setAttribute("data-mark", selection.source); }
          else { node.removeAttribute("data-mark"); }
        });
      }

      function redraw() {
        drawEstate();
        drawExposure();
        drawRules();
        drawTries();
        drawMarks();
      }

      function restore(selector) {
        var target = shell.$(selector);
        if (target && target.focus) { target.focus(); }
      }

      /* --- selecting ------------------------------------------------------------------ */

      function after() {
        drawMarks();
        drawReadout();
        checkTasks();
      }

      function selectNode(nodeId, source) {
        selection = { kind: "node", id: nodeId, source: source };
        if (source === "learner") { readParts.node = true; }
        shell.announce(COPY.announce.selectedNode(NODE[nodeId].name,
          ZONE[NODE[nodeId].in].name), { immediate: true });
        after();
      }

      function selectRule(ruleId, source) {
        selection = { kind: "rule", id: ruleId, source: source };
        if (source === "learner") { readParts.rule = true; }
        shell.announce(COPY.announce.selectedRule(ruleLine(RULE[ruleId]),
          on[ruleId] ? COPY.board.ruleOn : COPY.board.ruleOff),
          { immediate: true });
        after();
      }

      function selectTry(tryId, source) {
        selection = { kind: "try", id: tryId, source: source };
        if (source === "learner") { readParts.try = true; }
        shell.announce(COPY.announce.selectedTry(TRY[tryId].what,
          COPY.whyAttempt[resultOf(tryId).why]), { immediate: true });
        after();
      }

      /* --- the readout ------------------------------------------------------------------ */

      function readoutNode(nodeId) {
        var data = NODE[nodeId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.nodeZone, ZONE[data.in].name);
        fact(readoutBody, COPY.readout.nodeListens, data.listens === null
          ? COPY.readout.nodeListensNothing : String(data.listens));
        fact(readoutBody, COPY.readout.nodeIdentity, data.identity === null
          ? COPY.readout.nodeIdentityNone : IDENTITY[data.identity].name);
        fact(readoutBody, COPY.readout.nodePermits,
          (MAP.permits[nodeId] || []).length
            ? MAP.permits[nodeId].map(function (id) {
              return IDENTITY[id].name;
            }).join(", ")
            : COPY.readout.nodePermitsNobody);
        fact(readoutBody, COPY.readout.nodeWhat, data.what);
        if (data.listens === null) { return; }
        var by = reachedBy(nodeId);
        fact(readoutBody, COPY.readout.nodeReachedBy, by.length
          ? by.map(function (node) { return node.name; }).join(", ")
          : COPY.readout.nodeReachedByNobody);
      }

      function readoutRule(ruleId) {
        var data = RULE[ruleId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = ruleLine(data);
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.ruleFrom, data.from === "any"
          ? COPY.board.anySource : ZONE[data.from].name);
        fact(readoutBody, COPY.readout.ruleTo, NODE[data.to].name);
        fact(readoutBody, COPY.readout.rulePort, String(data.port));
        fact(readoutBody, COPY.readout.ruleState,
          on[ruleId] ? COPY.board.ruleOn : COPY.board.ruleOff);
        fact(readoutBody, COPY.readout.ruleWhat, data.what);
        if (data.port !== NODE[data.to].listens) {
          fact(readoutBody, COPY.readout.ruleNote,
            COPY.readout.ruleNoteWrongPort);
        } else if (data.from === "any") {
          fact(readoutBody, COPY.readout.ruleNote, COPY.readout.ruleNoteWide);
        }
      }

      function readoutTry(tryId) {
        var data = TRY[tryId];
        var said = resultOf(tryId);
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = NODE[data.from].name + " → " + NODE[data.to].name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.tryWhat, data.what);
        fact(readoutBody, COPY.readout.tryNetwork,
          said.path ? COPY.board.reaches : COPY.board.noPath);
        fact(readoutBody, COPY.readout.tryIdentity,
          said.permitted ? COPY.board.permitted : COPY.board.notPermitted);
        fact(readoutBody, COPY.readout.tryResult, said.state === "allowed"
          ? COPY.board.resultAllowed
          : (said.state === "refused" ? COPY.board.resultRefused
            : COPY.board.resultBlocked));
        fact(readoutBody, COPY.readout.tryWhy, COPY.whyAttempt[said.why]);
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
        if (selection.kind === "rule") { readoutRule(selection.id); }
        else if (selection.kind === "try") { readoutTry(selection.id); }
        else { readoutNode(selection.id); }
      }

      /* --- the tasks --------------------------------------------------------------------- */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown >= 1; }

      /** Whether exactly the offered rules named are the offered rules on. */
      function offeredOnAre(wanted) {
        return offered().every(function (id) {
          return Boolean(on[id]) === (wanted.indexOf(id) !== -1);
        });
      }

      function metWants(task) {
        return task.wants.filter(function (want) {
          var each = TRY[want.attempt];
          return hasPath(each.from, each.to) === want.reach;
        }).length;
      }

      function taskSatisfied(task) {
        if (task.kind === "readParts") {
          return Boolean(readParts.node && readParts.rule && readParts.try);
        }
        if (task.kind === "rulesAre") { return offeredOnAre(task.rules); }
        if (task.kind === "tried") { return Boolean(tried[task.attempt]); }
        if (task.kind === "rulesAndTry") {
          return offeredOnAre(task.rules) && Boolean(tried[task.attempt]);
        }
        if (task.kind === "outcomes") {
          return metWants(task) === task.wants.length;
        }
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
            var seen = ["node", "rule", "try"].filter(function (k) {
              return readParts[k];
            }).length;
            if (seen) { word.textContent = COPY.tasks.readOf(seen, 3); }
          }
          if (!done[task.id] && task.kind === "outcomes") {
            var met = metWants(task);
            if (met) {
              word.textContent = COPY.tasks.metOf(met, task.wants.length);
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

      /* --- the retrieval check -------------------------------------------------------------- */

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

      /* --- what the learner left ------------------------------------------------------------- */

      function foundLines() {
        var lines = MAP.rules.filter(function (rule) { return on[rule.id]; })
          .map(function (rule) { return ruleLine(rule); });
        return lines.length ? lines : [COPY.found.noRules];
      }

      function tryLines() {
        return MAP.attempts.map(function (each) {
          var said = resultOf(each.id);
          return COPY.found.tryLine(each.what, said.state === "allowed"
            ? COPY.board.resultAllowed
            : (said.state === "refused" ? COPY.board.resultRefused
              : COPY.board.resultBlocked));
        });
      }

      function drawFound() {
        if (!state().recap) { clear(foundList); found.hidden = true; return; }
        foundTitle.textContent = COPY.found.title;
        foundLead.textContent = COPY.found.lead;
        clear(foundList);
        foundLines().concat(tryLines()).forEach(function (line) {
          var item = document.createElement("li");
          item.textContent = line;
          foundList.appendChild(item);
        });
        found.hidden = false;
      }

      /* --- the pieces of a state -------------------------------------------------------------- */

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

      /* --- the learner's own path ------------------------------------------------------------ */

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

      /* --- rendering one state ------------------------------------------------------------------ */

      function markArtefactPhase() {
        var ready = finished();
        artefactBlock.setAttribute("data-phase", ready ? "ready" : "pending");
        artefactLead.textContent =
          ready ? COPY.artefactLead : COPY.artefactLeadPending;
      }

      function workedStages() {
        return state().worked ? state().worked.stages : [];
      }

      function setOn(list) {
        on = {};
        (list || []).forEach(function (id) { on[id] = true; });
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

        board.hidden = !current.attempt;
        readout.hidden = !current.attempt;

        if (current.attempt) {
          setOn(current.on);
          attempt = current.attempt;
          boardTitle.textContent = COPY.board.title;
          boardNote.textContent = COPY.board.note;
          redraw();
        } else {
          clear(zonesList); clear(exposureList);
          clear(rulesList); clear(triesList);
          boardTitle.textContent = ""; boardNote.textContent = "";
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

      /* --- advancing -------------------------------------------------------------------------- */

      function runWorked() {
        var stages = workedStages();
        var stage = stages[shown];
        attempt = stage.attempt;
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

      /* --- the artefact ------------------------------------------------------------------------- */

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
        push(COPY.artefactRulesHeading,
          foundLines().map(function (l) { return "- " + l; }));
        push(COPY.artefactTriesHeading,
          tryLines().map(function (l) { return "- " + l; }));
        push(COPY.artefactOwnHeading, ownSection());
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "who-can-reach-what",
          markdown: parts.join("\n\n") + "\n"
        };
      });

      /* --- reset --------------------------------------------------------------------------------- */

      shell.onReset(function () {
        index = 0;
        shown = 0;
        done = {};
        complete = false;
        selection = null;
        readParts = {};
        tried = {};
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

      /* Exposed for the headless run, which derives the same three answers
         and compares. Nothing on the page reads it. */
      shell.root.aplHasPath = hasPath;
      shell.root.aplPermits = permits;
      shell.root.aplResultOf = resultOf;
      shell.root.aplSetOn = function (list) { setOn(list); redraw(); };
    });
})();
