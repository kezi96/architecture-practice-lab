/* =========================================================================
   The token that opened the wrong door — behaviour
   -------------------------------------------------------------------------
   An eight-state Guided Technical Apprenticeship. Every learner-facing
   string is in COPY (copy.js).

   THE ONE COMPUTED THING. Nothing on the page is authored per outcome.

     run() walks the validation gates in declared order and returns the
     FIRST gate whose test fails, or null. A gate's test is named by the
     claim it reads, so a fourth gate is a data change and not a branch
     here. If nothing failed, the claims are trusted and the finance
     service decides each action on its own:

       covers(granted, required)  the two names are equal, or the granted
                                  one ends in .* and the required one
                                  begins with the same prefix
       verdict(action)            unreached, allowed, missing scope, or
                                  missing role — in that order

     Five tokens against six actions is thirty verdicts, and none of them
     is written down. The sentence explaining each is looked up by the
     REASON, never by the pair.

   WHERE THE TOKEN IS, IS A POSITION. The path has four stations and the
   token chip is drawn in the one it reached: the failing gate, or the
   finance service. That is the whole reason the representation is a path
   rather than a table.

   NO DRAWING, AND NOTHING ARIA-HIDDEN. A station is a list item and every
   value is text, so there is no second layout for a narrow screen and no
   transcript to keep in step with a picture.

   NO ANIMATION AND NO TIMER. There is no setTimeout and no setInterval.
   ========================================================================= */

(function () {
  "use strict";

  ActivityShell.attachAll('[data-activity="the-token-that-opened-the-wrong-door"]',
    function (shell) {

      var lead = shell.$('[data-hook="lead"]');
      var objectives = shell.$('[data-hook="objectives"]');
      var objectivesTitle = shell.$('[data-hook="objectives-title"]');
      var objectivesLead = shell.$('[data-hook="objectives-lead"]');
      var objectivesList = shell.$('[data-hook="objectives-list"]');

      var board = shell.$('[data-hook="board"]');
      var boardTitle = shell.$('[data-hook="board-title"]');
      var boardNote = shell.$('[data-hook="board-note"]');

      var tokenTitle = shell.$('[data-hook="token-title"]');
      var tokenLead = shell.$('[data-hook="token-lead"]');
      var claimsList = shell.$('[data-hook="claims"]');

      var pathTitle = shell.$('[data-hook="path-title"]');
      var pathLead = shell.$('[data-hook="path-lead"]');
      var stations = shell.$('[data-hook="stations"]');
      var pathResult = shell.$('[data-hook="path-result"]');

      var trustedTitle = shell.$('[data-hook="trusted-title"]');
      var trustedLead = shell.$('[data-hook="trusted-lead"]');
      var trustedList = shell.$('[data-hook="trusted-list"]');
      var trustedEmpty = shell.$('[data-hook="trusted-empty"]');

      var perms = shell.$('[data-hook="perms"]');
      var permsTitle = shell.$('[data-hook="perms-title"]');
      var permsLead = shell.$('[data-hook="perms-lead"]');
      var permsCount = shell.$('[data-hook="perms-count"]');
      var permsList = shell.$('[data-hook="perms-list"]');

      var tokens = shell.$('[data-hook="tokens"]');
      var tokensLabel = shell.$('[data-hook="tokens-label"]');
      var tokensTitle = shell.$('[data-hook="tokens-title"]');
      var tokensLead = shell.$('[data-hook="tokens-lead"]');
      var tokensList = shell.$('[data-hook="tokens-list"]');

      var diagnoses = shell.$('[data-hook="diagnoses"]');
      var diagnosesLabel = shell.$('[data-hook="diagnoses-label"]');
      var diagnosesTitle = shell.$('[data-hook="diagnoses-title"]');
      var diagnosesLead = shell.$('[data-hook="diagnoses-lead"]');
      var diagnosesList = shell.$('[data-hook="diagnoses-list"]');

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

      var SCAN = COPY.scanner;
      var CLAIM = {};
      SCAN.claims.forEach(function (c) { CLAIM[c.id] = c; });
      var GATE = {};
      SCAN.gates.forEach(function (g) { GATE[g.id] = g; });
      var SCOPE = {};
      SCAN.scopes.forEach(function (s) { SCOPE[s.id] = s; });
      var ROLE = {};
      SCAN.roles.forEach(function (r) { ROLE[r.id] = r; });
      var PERM = {};
      SCAN.permissions.forEach(function (p) { PERM[p.id] = p; });
      var TOKEN = {};
      SCAN.tokens.forEach(function (t) { TOKEN[t.id] = t; });
      var DIAG = {};
      SCAN.diagnoses.forEach(function (d) { DIAG[d.id] = d; });
      var STOP = {};
      COPY.stops.forEach(function (s) { STOP[s.id] = s; });

      /* --- state ---------------------------------------------------------- */

      var index = 0;
      var shown = 0;
      var done = {};
      var complete = false;
      var keepFeedback = false;

      var token = null;       // the working copy of the presented token
      var presented = null;   // which declared token it started from
      var attempt = null;     // permission id being asked for
      var selection = null;   // {kind, id, source}
      var readParts = {};     // "claim" | "gate" | "perm" -> true
      var tried = {};         // token id -> true, presented at least once
      var recorded = {};      // token id -> the line for the note
      var diagnosed = {};     // diagnosis id -> stop id chosen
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

      function copyToken(source) {
        return {
          id: source.id,
          name: source.name,
          holder: source.holder,
          iss: source.iss,
          sub: source.sub,
          aud: source.aud,
          exp: source.exp,
          scope: source.scope.slice(),
          roles: source.roles === null ? null : source.roles.slice()
        };
      }

      function scopeNames(list) {
        return list.map(function (id) { return SCOPE[id].name; }).join(" ");
      }

      function roleNames(list) {
        return list.map(function (id) { return ROLE[id].name; }).join(" ");
      }

      /* =====================================================================
         THE DERIVATION.
         ================================================================== */

      /** What a gate reads off the token, and whether it is satisfied. */
      function gatePasses(gate) {
        if (gate.reads === "clm-iss") { return token.iss === SCAN.issuer; }
        if (gate.reads === "clm-exp") { return token.exp === "valid"; }
        return token.aud === SCAN.audience;
      }

      /** The first gate that stops this token, or null when none does. */
      function stoppedAt() {
        var wanted = null;
        SCAN.gates.forEach(function (gate) {
          if (wanted) { return; }
          if (!gatePasses(gate)) { wanted = gate.id; }
        });
        return wanted;
      }

      /** Whether one granted scope covers one required scope. */
      function covers(grantedId, requiredId) {
        var granted = SCOPE[grantedId].name;
        var required = SCOPE[requiredId].name;
        if (granted === required) { return true; }
        if (granted.slice(-2) !== ".*") { return false; }
        return required.indexOf(granted.slice(0, -1)) === 0;
      }

      function scopeCovering(requiredId) {
        var wanted = null;
        token.scope.forEach(function (id) {
          if (wanted) { return; }
          if (covers(id, requiredId)) { wanted = id; }
        });
        return wanted;
      }

      function holdsRole(roleId) {
        return token.roles !== null && token.roles.indexOf(roleId) !== -1;
      }

      /** What the finance service does with one action, and why. */
      function verdictFor(permId) {
        var perm = PERM[permId];
        if (stoppedAt()) { return { state: "unreached", why: "unreached" }; }
        var granting = scopeCovering(perm.needs);
        if (!granting) {
          return { state: "denied", why: "missingScope" };
        }
        if (perm.role && !holdsRole(perm.role)) {
          return { state: "denied", why: "missingRole" };
        }
        if (perm.role) { return { state: "allowed", why: "allowedRole" }; }
        return {
          state: "allowed",
          why: granting === perm.needs ? "allowedExact" : "allowedWide"
        };
      }

      function openCount() {
        return SCAN.permissions.filter(function (perm) {
          return verdictFor(perm.id).state === "allowed";
        }).length;
      }

      /** The one sentence under the path, for the action being asked for. */
      function resultLine() {
        var stop = stoppedAt();
        if (stop) { return COPY.outcomes.stoppedAt(GATE[stop].name); }
        var perm = PERM[attempt];
        var said = verdictFor(attempt);
        if (said.state === "allowed") {
          return COPY.outcomes.allowedBy(perm.name);
        }
        if (said.why === "missingRole") {
          return COPY.outcomes.deniedRole(perm.name, ROLE[perm.role].name);
        }
        return COPY.outcomes.deniedScope(perm.name, SCOPE[perm.needs].name);
      }

      /** Which of the three stops a run belongs to. Derived, never declared. */
      function stopKind(tokenId, permId) {
        var was = token;
        token = copyToken(TOKEN[tokenId]);
        var stop = stoppedAt();
        var said = verdictFor(permId);
        token = was;
        if (stop) { return "stop-validation"; }
        return said.state === "allowed" ? "stop-none" : "stop-application";
      }

      /* --- the token ---------------------------------------------------------- */

      function editable() { return state().edit || []; }
      function scopeChips() { return state().scopeChips || []; }
      function roleChips() { return state().roleChips || []; }

      /** The value a single-valued claim holds, before it is made readable. */
      function rawClaim(claimId) {
        if (claimId === "clm-iss") { return token.iss; }
        if (claimId === "clm-aud") { return token.aud; }
        return token.exp;
      }

      function claimValue(claimId) {
        if (claimId === "clm-iss") { return token.iss; }
        if (claimId === "clm-sub") { return token.sub; }
        if (claimId === "clm-aud") { return token.aud; }
        if (claimId === "clm-exp") {
          return COPY.scanner.options["clm-exp"].filter(function (option) {
            return option.value === token.exp;
          })[0].label;
        }
        if (claimId === "clm-scope") {
          return token.scope.length ? scopeNames(token.scope)
            : COPY.board.claimNone;
        }
        if (token.roles === null) { return COPY.board.claimAbsent; }
        return token.roles.length ? roleNames(token.roles)
          : COPY.board.claimNone;
      }

      function optionControls(claimId, into) {
        var offered = SCAN.options[claimId] || [];
        if (!offered.length) { return; }
        var row = document.createElement("div");
        row.className = "claim__options";
        span(row, "claim__edit", COPY.board.editHint);
        offered.forEach(function (option) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "claim__option";
          button.setAttribute("data-value", claimId + ">" + option.id);
          button.setAttribute("aria-pressed",
            rawClaim(claimId) === option.value ? "true" : "false");
          button.textContent = option.label;
          button.addEventListener("click", function () {
            setClaim(claimId, option);
          });
          row.appendChild(button);
        });
        into.appendChild(row);
      }

      function chipControls(claimId, into) {
        var offered = claimId === "clm-scope" ? scopeChips() : roleChips();
        if (!offered.length) { return; }
        var row = document.createElement("div");
        row.className = "claim__options";
        span(row, "claim__edit", COPY.board.editHint);
        offered.forEach(function (id) {
          var held = claimId === "clm-scope"
            ? token.scope.indexOf(id) !== -1 : holdsRole(id);
          var button = document.createElement("button");
          button.type = "button";
          button.className = "claim__option";
          button.setAttribute("data-chip", claimId + ">" + id);
          button.setAttribute("aria-pressed", held ? "true" : "false");
          span(button, "claim__chip-name",
            claimId === "clm-scope" ? SCOPE[id].name : ROLE[id].name);
          span(button, "claim__chip-state",
            held ? COPY.board.grantedYes : COPY.board.grantedNo);
          button.addEventListener("click", function () {
            toggleChip(claimId, id);
          });
          row.appendChild(button);
        });
        into.appendChild(row);
      }

      function drawToken() {
        tokenTitle.textContent = COPY.board.tokenTitle;
        tokenLead.textContent = COPY.board.tokenLead(token.holder);
        clear(claimsList);
        SCAN.claims.forEach(function (claim) {
          var item = document.createElement("li");
          item.className = "claim";
          item.setAttribute("data-claim", claim.id);
          var absent = claim.id === "clm-roles" && token.roles === null;
          item.setAttribute("data-absent", absent ? "yes" : "no");

          var self = document.createElement("button");
          self.type = "button";
          self.className = "claim__self";
          span(self, "claim__name", claim.name);
          span(self, "claim__value", claimValue(claim.id));
          span(self, "claim__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectClaim(claim.id, "learner");
          });
          item.appendChild(self);

          if (editable().indexOf(claim.id) !== -1) {
            if (claim.id === "clm-scope" || claim.id === "clm-roles") {
              chipControls(claim.id, item);
            } else {
              optionControls(claim.id, item);
            }
          }
          claimsList.appendChild(item);
        });
      }

      function setClaim(claimId, option) {
        if (claimId === "clm-iss") { token.iss = option.value; }
        else if (claimId === "clm-aud") { token.aud = option.value; }
        else { token.exp = option.value; }
        selection = { kind: "claim", id: claimId, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.announce.claimSet(CLAIM[claimId].name,
          option.label) + " " + resultLine(), { immediate: true });
        checkTasks();
        restore('[data-value="' + claimId + ">" + option.id + '"]');
      }

      function toggleChip(claimId, id) {
        if (claimId === "clm-scope") {
          var at = token.scope.indexOf(id);
          if (at === -1) { token.scope.push(id); }
          else { token.scope.splice(at, 1); }
        } else {
          if (token.roles === null) { token.roles = []; }
          var seat = token.roles.indexOf(id);
          if (seat === -1) { token.roles.push(id); }
          else { token.roles.splice(seat, 1); }
        }
        selection = { kind: "claim", id: claimId, source: "learner" };
        redraw();
        drawReadout();
        var held = claimId === "clm-scope"
          ? token.scope.indexOf(id) !== -1 : holdsRole(id);
        var name = claimId === "clm-scope" ? SCOPE[id].name : ROLE[id].name;
        shell.announce(COPY.announce.scopeSet(name,
          held ? COPY.board.grantedYes : COPY.board.grantedNo) + " " +
          resultLine(), { immediate: true });
        checkTasks();
        restore('[data-chip="' + claimId + ">" + id + '"]');
      }

      /* --- the path ------------------------------------------------------------ */

      function stationRow(id, name, asks, standing, stage) {
        var item = document.createElement("li");
        item.className = "station";
        item.setAttribute("data-station", id);
        item.setAttribute("data-standing", standing);
        item.setAttribute("data-stage", stage);

        var self = document.createElement("button");
        self.type = "button";
        self.className = "station__self";
        span(self, "station__stage", stage === "validation"
          ? COPY.board.stageValidation : COPY.board.stageApplication);
        span(self, "station__name", name);
        span(self, "station__asks", asks);
        span(self, "station__standing", standing === "passed"
          ? COPY.board.passed
          : (standing === "stopped" ? COPY.board.stopped
            : (standing === "unreached" ? COPY.board.unreached
              : (standing === "allowed" ? COPY.board.allowed
                : COPY.board.denied))));
        span(self, "station__badge", "").hidden = true;
        self.addEventListener("click", function () {
          selectGate(id, "learner");
        });
        item.appendChild(self);

        var here = document.createElement("p");
        here.className = "station__here";
        here.setAttribute("data-here", id);
        here.textContent = COPY.board.hereLabel;
        here.hidden = true;
        item.appendChild(here);
        return item;
      }

      function drawPath() {
        pathTitle.textContent = COPY.board.pathTitle;
        pathLead.textContent = COPY.board.pathLead;
        clear(stations);

        var stop = stoppedAt();
        var reached = true;
        SCAN.gates.forEach(function (gate) {
          var standing;
          if (!reached) { standing = "unreached"; }
          else if (gate.id === stop) { standing = "stopped"; reached = false; }
          else { standing = "passed"; }
          var row = stationRow(gate.id, gate.name, gate.asks, standing,
            "validation");
          if (gate.id === stop) {
            row.querySelector("[data-here]").hidden = false;
          }
          stations.appendChild(row);
        });

        var said = stop ? { state: "unreached" } : verdictFor(attempt);
        var row = stationRow(SCAN.decision.id, SCAN.decision.name,
          SCAN.decision.asks, said.state, "application");
        if (!stop) { row.querySelector("[data-here]").hidden = false; }
        stations.appendChild(row);

        pathResult.textContent = resultLine();
        pathResult.setAttribute("data-outcome",
          stop ? "stopped" : (said.state === "allowed" ? "allowed" : "denied"));
      }

      function drawTrusted() {
        trustedTitle.textContent = COPY.board.trustedTitle;
        trustedLead.textContent = COPY.board.trustedLead;
        clear(trustedList);
        var stop = stoppedAt();
        if (stop) {
          trustedEmpty.textContent = COPY.board.trustedNone;
          trustedEmpty.hidden = false;
          trustedList.hidden = true;
          return;
        }
        trustedEmpty.hidden = true;
        trustedList.hidden = false;
        SCAN.decision.reads.concat(["clm-sub"]).forEach(function (id) {
          var item = document.createElement("li");
          item.className = "trusted__line";
          item.setAttribute("data-trusted", id);
          span(item, "trusted__key", CLAIM[id].name);
          span(item, "trusted__value", claimValue(id));
          trustedList.appendChild(item);
        });
      }

      /* --- what the token can do ------------------------------------------------ */

      function drawPerms() {
        permsTitle.textContent = COPY.board.permsTitle;
        permsLead.textContent = COPY.board.permsLead;
        permsCount.textContent = stoppedAt()
          ? COPY.board.exposureNone(SCAN.permissions.length)
          : COPY.board.exposure(openCount(), SCAN.permissions.length);
        permsCount.setAttribute("data-open", String(openCount()));
        clear(permsList);
        SCAN.permissions.forEach(function (perm) {
          var said = verdictFor(perm.id);
          var item = document.createElement("li");
          item.className = "perm";
          item.setAttribute("data-perm", perm.id);
          item.setAttribute("data-verdict", said.state);
          item.setAttribute("data-asked", perm.id === attempt ? "yes" : "no");

          var self = document.createElement("button");
          self.type = "button";
          self.className = "perm__self";
          span(self, "perm__name", perm.name);
          span(self, "perm__needs", COPY.board.needsScope + " " +
            SCOPE[perm.needs].name +
            (perm.role
              ? " " + COPY.board.needsRole + " " + ROLE[perm.role].name : ""));
          span(self, "perm__verdict", said.state === "allowed"
            ? COPY.board.allowed
            : (said.state === "denied" ? COPY.board.denied
              : COPY.board.unreached));
          span(self, "perm__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectPerm(perm.id, "learner");
          });
          item.appendChild(self);

          var ask = document.createElement("button");
          ask.type = "button";
          ask.className = "perm__ask";
          ask.setAttribute("data-ask", perm.id);
          ask.setAttribute("aria-pressed", perm.id === attempt ? "true" : "false");
          ask.textContent = perm.id === attempt
            ? COPY.board.attemptCurrent : COPY.board.attemptLabel;
          ask.addEventListener("click", function () { askFor(perm.id); });
          item.appendChild(ask);

          permsList.appendChild(item);
        });
      }

      function askFor(permId) {
        attempt = permId;
        selection = { kind: "perm", id: permId, source: "learner" };
        readParts.perm = true;
        redraw();
        drawReadout();
        shell.announce(COPY.announce.attempted(PERM[permId].name) + " " +
          resultLine(), { immediate: true });
        checkTasks();
        restore('[data-ask="' + permId + '"]');
      }

      /* --- the four tokens ------------------------------------------------------- */

      function offeredTokens() { return state().tokens || []; }

      function drawTokens() {
        var offered = offeredTokens();
        if (!offered.length) {
          tokens.hidden = true; clear(tokensList); return;
        }
        tokensLabel.textContent = COPY.tasks.title;
        tokensTitle.textContent = COPY.board.tokensTitle;
        tokensLead.textContent = COPY.board.tokensLead;
        clear(tokensList);
        offered.forEach(function (id) {
          var data = TOKEN[id];
          var item = document.createElement("li");
          item.className = "candidate";
          item.setAttribute("data-token", id);
          item.setAttribute("data-presented", presented === id ? "yes" : "no");

          var self = document.createElement("button");
          self.type = "button";
          self.className = "candidate__self";
          span(self, "candidate__name", data.name);
          span(self, "candidate__holder", data.holder);
          span(self, "candidate__state", presented === id
            ? COPY.board.presentedLabel : COPY.board.notPresentedLabel);
          span(self, "candidate__badge", "").hidden = true;
          self.addEventListener("click", function () {
            selectToken(id, "learner");
          });
          item.appendChild(self);

          var present = document.createElement("button");
          present.type = "button";
          present.className = "candidate__present";
          present.setAttribute("data-present", id);
          present.setAttribute("aria-pressed",
            presented === id ? "true" : "false");
          present.textContent = COPY.board.presentLabel;
          present.addEventListener("click", function () { presentToken(id); });
          item.appendChild(present);

          tokensList.appendChild(item);
        });
        tokens.hidden = false;
      }

      function presentToken(tokenId) {
        presented = tokenId;
        token = copyToken(TOKEN[tokenId]);
        tried[tokenId] = true;
        record(tokenId);
        selection = { kind: "token", id: tokenId, source: "learner" };
        redraw();
        drawReadout();
        shell.announce(COPY.announce.presented(TOKEN[tokenId].name,
          stoppedAt() ? 0 : openCount()) + " " + resultLine(),
          { immediate: true });
        checkTasks();
        drawFound();
        restore('[data-present="' + tokenId + '"]');
      }

      /* --- the three denials ------------------------------------------------------ */

      function drawDiagnoses() {
        if (!state().diagnoses) {
          diagnoses.hidden = true; clear(diagnosesList); return;
        }
        diagnosesLabel.textContent = COPY.tasks.title;
        diagnosesTitle.textContent = COPY.board.diagnosesTitle;
        diagnosesLead.textContent = COPY.board.diagnosesLead;
        clear(diagnosesList);
        SCAN.diagnoses.forEach(function (each) {
          var right = stopKind(each.token, each.permission);
          var picked = diagnosed[each.id];
          var row = document.createElement("li");
          row.className = "denial";
          row.setAttribute("data-denial", each.id);
          row.setAttribute("data-answered", picked === right ? "yes" : "no");
          span(row, "denial__text", each.text);

          var options = document.createElement("div");
          options.className = "denial__options";
          COPY.stops.forEach(function (stop) {
            var button = document.createElement("button");
            button.type = "button";
            button.className = "denial__option";
            button.setAttribute("data-stop", each.id + ">" + stop.id);
            button.setAttribute("aria-pressed",
              picked === stop.id ? "true" : "false");
            button.textContent = stop.name;
            button.addEventListener("click", function () {
              pickStop(each.id, stop.id);
            });
            options.appendChild(button);
          });
          row.appendChild(options);

          var why = document.createElement("p");
          why.className = "denial__why";
          why.setAttribute("data-why", each.id);
          if (picked) {
            why.textContent = picked === right
              ? STOP[right].what : COPY.stopMismatch[picked];
            why.setAttribute("data-tone", picked === right ? "good" : "warn");
          } else { why.hidden = true; }
          row.appendChild(why);
          diagnosesList.appendChild(row);
        });
        diagnoses.hidden = false;
      }

      function pickStop(denialId, stopId) {
        diagnosed[denialId] = stopId;
        redraw();
        var right = stopId ===
          stopKind(DIAG[denialId].token, DIAG[denialId].permission);
        shell.announce(right
          ? COPY.announce.diagnosed(DIAG[denialId].text, STOP[stopId].name)
          : COPY.stopMismatch[stopId], { immediate: true });
        checkTasks();
        restore('[data-stop="' + denialId + ">" + stopId + '"]');
      }

      /* --- marks -------------------------------------------------------------------- */

      function markOne(nodes, attribute, kind) {
        nodes.forEach(function (node) {
          var mine = selection && selection.kind === kind &&
            selection.id === node.getAttribute(attribute);
          var badge = node.querySelector(".claim__badge") ||
            node.querySelector(".station__badge") ||
            node.querySelector(".perm__badge") ||
            node.querySelector(".candidate__badge");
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
        markOne(shell.$$("[data-claim]"), "data-claim", "claim");
        markOne(shell.$$("[data-station]"), "data-station", "gate");
        markOne(shell.$$("[data-perm]"), "data-perm", "perm");
        markOne(shell.$$("[data-token]"), "data-token", "token");
        // Selecting a claim marks the trusted line that carries it, so the
        // pairing across the two panes needs no pointer.
        shell.$$("[data-trusted]").forEach(function (node) {
          var mine = selection && selection.kind === "claim" &&
            selection.id === node.getAttribute("data-trusted");
          if (mine) { node.setAttribute("data-mark", selection.source); }
          else { node.removeAttribute("data-mark"); }
        });
      }

      function redraw() {
        drawToken();
        drawPath();
        drawTrusted();
        drawPerms();
        drawTokens();
        drawDiagnoses();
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

      function selectClaim(claimId, source) {
        selection = { kind: "claim", id: claimId, source: source };
        if (source === "learner") { readParts.claim = true; }
        shell.announce(COPY.announce.selectedClaim(CLAIM[claimId].name,
          claimValue(claimId)), { immediate: true });
        after();
      }

      function selectGate(gateId, source) {
        selection = { kind: "gate", id: gateId, source: source };
        if (source === "learner") { readParts.gate = true; }
        var name = gateId === SCAN.decision.id
          ? SCAN.decision.name : GATE[gateId].name;
        shell.announce(COPY.announce.selectedGate(name, resultLine()),
          { immediate: true });
        after();
      }

      function selectPerm(permId, source) {
        selection = { kind: "perm", id: permId, source: source };
        if (source === "learner") { readParts.perm = true; }
        var said = verdictFor(permId);
        shell.announce(COPY.announce.selectedPerm(PERM[permId].name,
          COPY.whyPerm[said.why]), { immediate: true });
        after();
      }

      function selectToken(tokenId, source) {
        selection = { kind: "token", id: tokenId, source: source };
        shell.announce(COPY.announce.selectedToken(TOKEN[tokenId].name,
          TOKEN[tokenId].holder), { immediate: true });
        after();
      }

      /* --- what the learner presented -------------------------------------------------- */

      function record(tokenId) {
        var was = token;
        token = copyToken(TOKEN[tokenId]);
        var stop = stoppedAt();
        recorded[tokenId] = COPY.found.line(TOKEN[tokenId].name,
          stop ? COPY.found.stoppedAt(GATE[stop].name) : COPY.found.reached,
          stop ? 0 : openCount());
        token = was;
      }

      function foundLines() {
        return SCAN.tokens.filter(function (t) { return recorded[t.id]; })
          .map(function (t) { return recorded[t.id]; });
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

      /* --- the readout ------------------------------------------------------------------ */

      function readsClaim(claimId) {
        var byGate = SCAN.gates.filter(function (gate) {
          return gate.reads === claimId;
        }).map(function (gate) { return gate.name; });
        if (SCAN.decision.reads.indexOf(claimId) !== -1) {
          byGate.push(SCAN.decision.name);
        }
        return byGate.join(", ");
      }

      function readoutClaim(claimId) {
        var data = CLAIM[claimId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.label;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.claimName, data.name);
        fact(readoutBody, COPY.readout.claimValue, claimValue(claimId));
        fact(readoutBody, COPY.readout.claimWhat, data.what);
        fact(readoutBody, COPY.readout.claimReadBy,
          readsClaim(claimId) || COPY.readout.claimNobody);
      }

      function readoutGate(gateId) {
        if (gateId === SCAN.decision.id) {
          var head = document.createElement("p");
          head.className = "readout__what";
          head.textContent = SCAN.decision.name;
          readoutBody.appendChild(head);
          fact(readoutBody, COPY.readout.gateAsks, SCAN.decision.asks);
          fact(readoutBody, COPY.readout.gateReads,
            SCAN.decision.reads.map(function (id) {
              return CLAIM[id].name;
            }).join(", "));
          fact(readoutBody, COPY.readout.gateNow, resultLine());
          return;
        }
        var data = GATE[gateId];
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.gateAsks, data.asks);
        fact(readoutBody, COPY.readout.gateReads, CLAIM[data.reads].name);
        fact(readoutBody, COPY.readout.gateNow,
          gatePasses(data) ? data.passLine : data.stopLine);
      }

      function readoutPerm(permId) {
        var data = PERM[permId];
        var said = verdictFor(permId);
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.permWhat, data.what);
        fact(readoutBody, COPY.readout.permNeeds, SCOPE[data.needs].name);
        fact(readoutBody, COPY.readout.permRole, data.role
          ? ROLE[data.role].name : COPY.readout.permRoleNone);
        fact(readoutBody, COPY.readout.permNow, said.state === "allowed"
          ? COPY.board.allowed
          : (said.state === "denied" ? COPY.board.denied
            : COPY.board.unreached));
        fact(readoutBody, COPY.readout.permWhy, COPY.whyPerm[said.why]);
      }

      function readoutToken(tokenId) {
        var data = TOKEN[tokenId];
        var was = token;
        token = copyToken(data);
        var stop = stoppedAt();
        var open = stop ? 0 : openCount();
        var p = document.createElement("p");
        p.className = "readout__what";
        p.textContent = data.name;
        readoutBody.appendChild(p);
        fact(readoutBody, COPY.readout.tokenHolder, data.holder);
        fact(readoutBody, COPY.readout.tokenScope, scopeNames(data.scope));
        fact(readoutBody, COPY.readout.tokenRoles, data.roles === null
          ? COPY.board.claimAbsent
          : (data.roles.length ? roleNames(data.roles) : COPY.board.claimNone));
        fact(readoutBody, COPY.readout.tokenNow, stop
          ? COPY.found.stoppedAt(GATE[stop].name) : COPY.found.reached);
        fact(readoutBody, COPY.readout.tokenCan, String(open));
        token = was;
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
        if (selection.kind === "gate") { readoutGate(selection.id); }
        else if (selection.kind === "perm") { readoutPerm(selection.id); }
        else if (selection.kind === "token") { readoutToken(selection.id); }
        else { readoutClaim(selection.id); }
      }

      /* --- the tasks --------------------------------------------------------------------- */

      function taskList() { return state().tasks || []; }
      function tasksReady() { return !state().worked || shown >= 1; }

      function sameSet(held, wanted) {
        return held.length === wanted.length &&
          wanted.every(function (id) { return held.indexOf(id) !== -1; });
      }

      function taskSatisfied(task) {
        if (task.kind === "readParts") {
          return Boolean(readParts.claim && readParts.gate && readParts.perm);
        }
        if (task.kind === "claimIs") {
          if (task.needs && !task.needs.every(function (need) {
            return claimHolds(need.claim, need.value);
          })) { return false; }
          return claimHolds(task.claim, task.value);
        }
        if (task.kind === "scopeIs") { return sameSet(token.scope, task.scopes); }
        if (task.kind === "roleIs") {
          return token.roles !== null && sameSet(token.roles, task.roles);
        }
        if (task.kind === "triedAll") {
          return offeredTokens().every(function (id) { return tried[id]; });
        }
        if (task.kind === "presented") { return presented === task.token; }
        if (task.kind === "diagnosedAll") {
          return SCAN.diagnoses.every(function (each) {
            return diagnosed[each.id] ===
              stopKind(each.token, each.permission);
          });
        }
        return false;
      }

      function claimHolds(claimId, value) {
        if (claimId === "clm-iss") { return token.iss === value; }
        if (claimId === "clm-aud") { return token.aud === value; }
        return token.exp === value;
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
            var seen = ["claim", "gate", "perm"].filter(function (k) {
              return readParts[k];
            }).length;
            if (seen) { word.textContent = COPY.tasks.readOf(seen, 3); }
          }
          if (!done[task.id] && task.kind === "triedAll") {
            var count = offeredTokens().filter(function (id) {
              return tried[id];
            }).length;
            if (count) {
              word.textContent = COPY.tasks.answeredOf(count,
                offeredTokens().length);
            }
          }
          if (!done[task.id] && task.kind === "diagnosedAll") {
            var made = SCAN.diagnoses.filter(function (each) {
              return diagnosed[each.id] ===
                stopKind(each.token, each.permission);
            }).length;
            if (made) {
              word.textContent = COPY.tasks.answeredOf(made,
                SCAN.diagnoses.length);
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

      /* --- the learner's own token ---------------------------------------------------------- */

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

        board.hidden = !current.present;
        readout.hidden = !current.present;

        if (current.present) {
          presented = current.present;
          token = copyToken(TOKEN[current.present]);
          attempt = current.attempt;
          boardTitle.textContent = COPY.board.title;
          boardNote.textContent = COPY.board.note;
          redraw();
        } else {
          clear(claimsList); clear(stations); clear(trustedList);
          clear(permsList); clear(tokensList);
          boardTitle.textContent = ""; boardNote.textContent = "";
          tokens.hidden = true;
          drawDiagnoses();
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
        Object.keys(stage.token).forEach(function (key) {
          token[key] = stage.token[key];
        });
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
        var lines = foundLines().map(function (line) { return "- " + line; });
        if (!lines.length) { parts.push(COPY.artefactNothingPresented); }
        push(COPY.artefactTokensHeading, lines);
        push(COPY.artefactOwnHeading, ownSection());
        push(COPY.artefactAskHeading,
          COPY.recap.askLines.map(function (l) { return "- " + l; }));
        push(COPY.artefactLimitsHeading,
          COPY.recap.limitLines.map(function (l) { return "- " + l; }));
        parts.push("---", COPY.artefactNote);
        return {
          ready: true,
          filename: "the-token-that-opened-the-wrong-door",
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
        recorded = {};
        diagnosed = {};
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

      /* Exposed for the headless run, which derives the same stops and the
         same verdicts and compares. Nothing on the page reads it. */
      shell.root.aplStoppedAt = function () { return stoppedAt(); };
      shell.root.aplVerdictFor = verdictFor;
      shell.root.aplCovers = covers;
      shell.root.aplStopKind = stopKind;
    });
})();
