/* =========================================================================
   Architecture Practice Lab — guided project store
   -------------------------------------------------------------------------
   The one place the learner's cumulative architecture is held, validated and
   persisted. Used by pathway/pathway.js and by nothing else.

   THIS IS THE ONE EXCEPTION TO "NOTHING IS STORED"
     A standalone Concept Lab stores nothing and transmits nothing, and that
     has not changed. The guided project is different in exactly one respect:
     work has to accumulate across nine stages, and a page that forgot it at
     every reload could not ask a learner to build one architecture.

     So the project — and only the project — is written to localStorage in the
     learner's own browser. There is no server to send it to, no account, no
     analytics and no network call of any kind in this file. The learner can
     export it, import it and delete it.

     If localStorage is unavailable — a private window, a locked-down
     profile, storage full — the store keeps working in SESSION-ONLY mode:
     everything behaves the same and nothing survives the reload. It says so
     rather than failing, because a learner in a locked-down browser should
     still be able to do the work.

   STATE IS NOT STORAGE
     The state model below knows nothing about localStorage, and the
     persistence layer knows nothing about architecture. That separation is
     why the whole model can be exercised in node — see
     scripts/test-pathway-run.js — without a browser or a DOM.

   WHAT IS DERIVED RATHER THAN STORED
     Risks, the coherence findings and the pressure profile are all functions
     of the state, computed by components/architecture-coherence.js and
     components/architecture-profile.js on demand. Storing them would create
     a second copy that could disagree with the architecture it describes.

   SAFETY
     * Every string is capped and stripped of control characters on the way
       in, whether it was typed or imported.
     * Every list is capped.
     * An imported document is validated field by field against the shape
       below, and anything unrecognised is dropped. Nothing from a file is
       executed, and nothing from a file reaches the DOM as HTML: the pathway
       writes learner text with textContent throughout, and the Markdown pack
       is text.
     * A saved project from a FUTURE schema version is never silently
       discarded or half-read. It is reported as unopenable, and the learner
       is offered the file and a reset.

   ES5 and a global, like every component here: the pathway page has to work
   opened from disk, and file:// cannot load modules.
   ========================================================================= */

(function (global) {
  "use strict";

  /** Bumped only when a stored document of the previous shape cannot be read
      by this code. Adding an optional field does not need a bump. */
  var SCHEMA_VERSION = 1;

  /** Storage key. Carries the schema version, so a future version writes
      somewhere else rather than over a project this one can read. */
  var KEY_PREFIX = "apl.project.v" + SCHEMA_VERSION + ".";

  /* Length caps. Generous enough for real notes, small enough that a project
     stays well inside any storage quota. Applied on typing and on import. */
  var LIMITS = {
    title: 90,
    statement: 700,
    line: 300,
    note: 700,
    list: 60
  };

  /* Control characters, and the two Unicode separators that behave like
     newlines. Written as escapes rather than literals so this file stays
     readable in a diff. */
  var CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/g;
  var TAB_RE = /[\t\u00A0]/g;

  /* -----------------------------------------------------------------------
     Text handling
     --------------------------------------------------------------------- */

  /**
   * Clean one string: coerce, strip control characters, normalise whitespace,
   * trim, and cap the length.
   * @param {*} value
   * @param {number} [limit]
   * @returns {string}
   */
  function text(value, limit) {
    if (value === null || value === undefined) { return ""; }
    var out = String(value);
    /* A tab becomes a space rather than being dropped, so words either side
       of it do not run together. */
    out = out.replace(TAB_RE, " ");
    out = out.replace(/\r\n?/g, "\n");
    out = out.replace(CONTROL_RE, "");
    out = out.replace(/[ ]{2,}/g, " ");
    out = out.replace(/\n{3,}/g, "\n\n");
    out = out.replace(/^\s+/, "").replace(/\s+$/, "");
    var cap = limit || LIMITS.line;
    if (out.length > cap) { out = out.slice(0, cap); }
    return out;
  }

  /** A single-line string: no newlines at all. */
  function line(value, limit) {
    var raw = value === null || value === undefined ? "" : String(value);
    return text(raw.replace(/[\r\n]+/g, " "), limit || LIMITS.line);
  }

  /**
   * Clean an id. Every identifier in this product is lower-case ASCII with
   * hyphens; anything else is a corrupt or hostile file rather than a
   * project, and is dropped rather than repaired.
   * @returns {string} the id, or "" if it is not one
   */
  function id(value) {
    var out = value === null || value === undefined ? "" : String(value);
    return out.length <= 80 &&
      /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(out) ? out : "";
  }

  function isObject(value) {
    return Boolean(value) && typeof value === "object" &&
      Object.prototype.toString.call(value) !== "[object Array]";
  }

  function isArray(value) {
    return Object.prototype.toString.call(value) === "[object Array]";
  }

  /** Read a list, cap its length, and drop everything the reader rejects. */
  function list(value, reader) {
    if (!isArray(value)) { return []; }
    var out = [];
    for (var i = 0; i < value.length && out.length < LIMITS.list; i += 1) {
      var item = reader(value[i]);
      if (item) { out.push(item); }
    }
    return out;
  }

  /** Read a map of id to id, dropping any pair that is not two ids. */
  function idMap(value) {
    var out = {};
    if (!isObject(value)) { return out; }
    var keys = Object.keys(value);
    var kept = 0;
    for (var i = 0; i < keys.length && kept < LIMITS.list * 4; i += 1) {
      var key = id(keys[i]);
      var mapped = id(value[keys[i]]);
      if (!key || !mapped) { continue; }
      out[key] = mapped;
      kept += 1;
    }
    return out;
  }

  function ids(value) {
    return list(value, id);
  }

  /* -----------------------------------------------------------------------
     The state model
     -----------------------------------------------------------------------
     One object per pathway stage, named after the stage, plus `project` and
     `progress`. Nothing is nested more deeply than it has to be, and nothing
     that can be derived is held here.
     --------------------------------------------------------------------- */

  /**
   * The deterministic empty project. The same object every time, so a reset
   * is provable and two learners starting the same scenario start level.
   * @param {string} scenarioId
   * @returns {object}
   */
  function blank(scenarioId) {
    return {
      schemaVersion: SCHEMA_VERSION,
      scenarioId: id(scenarioId) || "unknown",
      savedAt: null,
      project: { title: "" },

      discovery: {
        problemStatement: "",
        classified: {},        /* evidence id  -> classification id       */
        reviewed: [],          /* evidence ids the learner has opened     */
        drivers: [],           /* candidate driver ids, in the order kept */
        outcomes: [],
        constraints: [],
        assumptions: [],
        openQuestions: [],
        ownDrivers: []         /* [{id, text}] the learner wrote          */
      },

      /* [{ id, questionId, selectedOption, rationale, tradeoff,
             revisitTrigger, driverRefs: [], status }]                     */
      decisions: [],

      systems: {
        responsibilities: {},  /* capability id -> system id              */
        confirmedDependencies: []
      },

      /* [{ id, from, to, style, contractOwner, onUnavailable, note }]     */
      integration: { interfaces: [] },

      identity: {
        zones: {},             /* system id    -> zone id (an override)   */
        crossings: {},         /* interface id -> control id              */
        actors: []             /* actor ids the learner has admitted      */
      },

      /* [{ id, valueId, authority, writers: [], readers: [], freshness }] */
      data: { authorities: [] },

      runtime: {
        placements: {},        /* component id -> runtime id              */
        reachability: {}       /* component id -> zone id                 */
      },

      platforms: { placements: {} },   /* requirement id -> seam id       */

      /* [{ id, scenarioId, effect, fallback, monitoring }]               */
      reliability: { responses: [] },

      evolution: { waves: {} },        /* change id -> wave id            */

      progress: { appliedStages: [], practised: [] }
    };
  }

  /* -----------------------------------------------------------------------
     Learner-facing sentences
     -----------------------------------------------------------------------
     Kept together and out of the logic, the convention every activity in
     this product follows. scripts/check-copy.py does not police components,
     and the convention is not for the linter's benefit.
     --------------------------------------------------------------------- */

  var MESSAGES = {
    notAProject:
      "That file is not an architecture project. Choose the JSON file this " +
      "page exported.",
    noVersion:
      "That file does not say which version of the project format it is, so " +
      "it cannot be read safely.",
    futureVersion:
      "That project was saved by a newer version of this page and cannot be " +
      "opened here. Nothing has been changed. Keep the file, or start again " +
      "from a new project.",
    noScenario:
      "That file does not say which scenario it belongs to.",
    otherScenario:
      "That project belongs to a different scenario, so its decisions would " +
      "not mean the same thing here.",
    storageFull:
      "There was no room to save. Your project is still on this page. " +
      "Export it, or free some space and try again.",
    stored:
      "Stored in this browser only. It is never sent anywhere, and Delete " +
      "removes it.",
    sessionOnly:
      "This browser will not let the page store anything, so your project " +
      "lasts until you close the tab. Everything else works. Export it if " +
      "you want to keep it.",
    corrupt:
      "The project stored in this browser could not be read, so it has been " +
      "left untouched and a new one started. You can still export or delete " +
      "the old one from here."
  };

  /* -----------------------------------------------------------------------
     Validation
     -----------------------------------------------------------------------
     Field by field onto a blank, so an unknown key cannot survive and a
     missing one cannot break a renderer later. It is not a shallow merge
     because a shallow merge of a hostile document leaves that document's
     shape in place.
     --------------------------------------------------------------------- */

  var STYLES = ["sync", "async", "batch"];
  var STATUSES = ["proposed", "accepted", "revisit"];

  function oneOf(value, allowed, fallback) {
    var wanted = id(value);
    for (var i = 0; i < allowed.length; i += 1) {
      if (allowed[i] === wanted) { return wanted; }
    }
    return fallback;
  }

  function readDecision(raw) {
    if (!isObject(raw)) { return null; }
    var questionId = id(raw.questionId);
    if (!questionId) { return null; }
    return {
      id: id(raw.id) || ("dec-" + questionId),
      questionId: questionId,
      selectedOption: id(raw.selectedOption),
      rationale: text(raw.rationale, LIMITS.note),
      tradeoff: text(raw.tradeoff, LIMITS.note),
      revisitTrigger: line(raw.revisitTrigger, LIMITS.line),
      driverRefs: ids(raw.driverRefs),
      status: oneOf(raw.status, STATUSES, "proposed")
    };
  }

  function readInterface(raw) {
    if (!isObject(raw)) { return null; }
    var from = id(raw.from);
    var to = id(raw.to);
    if (!from || !to || from === to) { return null; }
    return {
      id: id(raw.id) || ("int-" + from + "-" + to),
      from: from,
      to: to,
      style: oneOf(raw.style, STYLES, "sync"),
      contractOwner: id(raw.contractOwner),
      onUnavailable: id(raw.onUnavailable),
      note: line(raw.note, LIMITS.line)
    };
  }

  function readAuthority(raw) {
    if (!isObject(raw)) { return null; }
    var valueId = id(raw.valueId);
    if (!valueId) { return null; }
    return {
      id: id(raw.id) || ("auth-" + valueId),
      valueId: valueId,
      authority: id(raw.authority),
      writers: ids(raw.writers),
      readers: ids(raw.readers),
      freshness: id(raw.freshness)
    };
  }

  function readResponse(raw) {
    if (!isObject(raw)) { return null; }
    var scenarioId = id(raw.scenarioId);
    if (!scenarioId) { return null; }
    return {
      id: id(raw.id) || ("resp-" + scenarioId),
      scenarioId: scenarioId,
      effect: id(raw.effect),
      fallback: text(raw.fallback, LIMITS.note),
      monitoring: line(raw.monitoring, LIMITS.line)
    };
  }

  function readOwnDriver(raw) {
    if (!isObject(raw)) { return null; }
    var body = line(raw.text, LIMITS.line);
    if (!body) { return null; }
    return { id: id(raw.id) || "own-driver", text: body };
  }

  /**
   * Read an untrusted document into a valid state.
   *
   * @param {*} raw              parsed JSON, or anything at all
   * @param {string} scenarioId  the scenario the page is running
   * @returns {{ok: boolean, state: object|null, code: string, reason: string}}
   */
  function validate(raw, scenarioId) {
    function no(code, reason) {
      return { ok: false, state: null, code: code, reason: reason };
    }

    if (!isObject(raw)) { return no("shape", MESSAGES.notAProject); }

    var version = Number(raw.schemaVersion);
    if (!isFinite(version) || version < 1) {
      return no("shape", MESSAGES.noVersion);
    }
    if (version > SCHEMA_VERSION) {
      return no("future", MESSAGES.futureVersion);
    }

    var incoming = id(raw.scenarioId);
    if (!incoming) { return no("shape", MESSAGES.noScenario); }
    if (scenarioId && incoming !== id(scenarioId)) {
      return no("scenario", MESSAGES.otherScenario);
    }

    var state = blank(incoming);
    state.savedAt = line(raw.savedAt, 40) || null;
    if (isObject(raw.project)) {
      state.project.title = line(raw.project.title, LIMITS.title);
    }

    var discovery = isObject(raw.discovery) ? raw.discovery : {};
    state.discovery.problemStatement =
      text(discovery.problemStatement, LIMITS.statement);
    state.discovery.classified = idMap(discovery.classified);
    state.discovery.reviewed = ids(discovery.reviewed);
    state.discovery.drivers = ids(discovery.drivers);
    state.discovery.outcomes = ids(discovery.outcomes);
    state.discovery.constraints = ids(discovery.constraints);
    state.discovery.assumptions = ids(discovery.assumptions);
    state.discovery.openQuestions = ids(discovery.openQuestions);
    state.discovery.ownDrivers = list(discovery.ownDrivers, readOwnDriver);

    state.decisions = list(raw.decisions, readDecision);

    var systems = isObject(raw.systems) ? raw.systems : {};
    state.systems.responsibilities = idMap(systems.responsibilities);
    state.systems.confirmedDependencies = ids(systems.confirmedDependencies);

    var integration = isObject(raw.integration) ? raw.integration : {};
    state.integration.interfaces = list(integration.interfaces, readInterface);

    var identity = isObject(raw.identity) ? raw.identity : {};
    state.identity.zones = idMap(identity.zones);
    state.identity.crossings = idMap(identity.crossings);
    state.identity.actors = ids(identity.actors);

    var data = isObject(raw.data) ? raw.data : {};
    state.data.authorities = list(data.authorities, readAuthority);

    var runtime = isObject(raw.runtime) ? raw.runtime : {};
    state.runtime.placements = idMap(runtime.placements);
    state.runtime.reachability = idMap(runtime.reachability);

    var platforms = isObject(raw.platforms) ? raw.platforms : {};
    state.platforms.placements = idMap(platforms.placements);

    var reliability = isObject(raw.reliability) ? raw.reliability : {};
    state.reliability.responses = list(reliability.responses, readResponse);

    var evolution = isObject(raw.evolution) ? raw.evolution : {};
    state.evolution.waves = idMap(evolution.waves);

    var progress = isObject(raw.progress) ? raw.progress : {};
    state.progress.appliedStages = ids(progress.appliedStages);
    state.progress.practised = ids(progress.practised);

    return { ok: true, state: state, code: "ok", reason: "" };
  }

  /* -----------------------------------------------------------------------
     Persistence
     -----------------------------------------------------------------------
     One small adapter, injectable so the whole store — including the
     storage-unavailable path — can be tested without a browser.
     --------------------------------------------------------------------- */

  /**
   * @param {object} [candidate]  a Storage-like object. `undefined` means
   *   "use localStorage if it works"; `null` forces session-only.
   * @returns {{mode: string, get: Function, set: Function, remove: Function}}
   */
  function storageAdapter(candidate) {
    var target = candidate;
    if (target === undefined) {
      try {
        target = global.localStorage;
        /* Available is not the same as usable: a private window can hand you
           a Storage object that throws on write. The only reliable test is
           to write. */
        var probe = KEY_PREFIX + "probe";
        target.setItem(probe, "1");
        target.removeItem(probe);
      } catch (error) {
        target = null;
      }
    }

    if (!target) {
      var memory = {};
      return {
        mode: "session",
        get: function (key) {
          return Object.prototype.hasOwnProperty.call(memory, key)
            ? memory[key] : null;
        },
        set: function (key, value) { memory[key] = value; return true; },
        remove: function (key) { delete memory[key]; }
      };
    }

    return {
      mode: "local",
      get: function (key) {
        try { return target.getItem(key); } catch (error) { return null; }
      },
      set: function (key, value) {
        try { target.setItem(key, value); return true; }
        catch (error) { return false; }
      },
      remove: function (key) {
        try { target.removeItem(key); } catch (error) { /* nothing to do */ }
      }
    };
  }

  /* -----------------------------------------------------------------------
     The controller
     --------------------------------------------------------------------- */

  /**
   * Open the store for one scenario.
   *
   * @param {object} options
   * @param {string} options.scenarioId
   * @param {object} [options.storage]  a Storage-like object, for tests
   * @param {Function} [options.now]    () -> ISO string, for tests
   * @returns {object} controller
   */
  function open(options) {
    var settings = options || {};
    var scenarioId = id(settings.scenarioId) || "unknown";
    var store = storageAdapter(settings.storage);
    var now = typeof settings.now === "function" ? settings.now
      : function () { return new Date().toISOString(); };
    var key = KEY_PREFIX + scenarioId;
    var listeners = [];
    var state = blank(scenarioId);
    var blocked = null;   /* a stored document this version cannot open */
    var notice = store.mode === "local" ? MESSAGES.stored
      : MESSAGES.sessionOnly;

    function emit(reason) {
      for (var i = 0; i < listeners.length; i += 1) {
        listeners[i](state, reason);
      }
    }

    /** Read whatever is in storage. Never throws. */
    function load() {
      var raw = store.get(key);
      if (!raw) { return { ok: false, code: "empty", reason: "" }; }

      var parsed;
      try { parsed = JSON.parse(raw); }
      catch (error) {
        blocked = raw;
        notice = MESSAGES.corrupt;
        return { ok: false, code: "corrupt", reason: MESSAGES.corrupt };
      }

      var result = validate(parsed, scenarioId);
      if (!result.ok) {
        /* Deliberately NOT removed. A project this version cannot open is
           still the learner's work, and they are offered the file for it. */
        blocked = raw;
        notice = result.reason;
        return result;
      }

      blocked = null;
      state = result.state;
      notice = store.mode === "local" ? MESSAGES.stored
        : MESSAGES.sessionOnly;
      emit("load");
      return { ok: true, code: "ok", reason: "" };
    }

    /** Write the current state. Returns whether it landed. */
    function save() {
      state.savedAt = now();
      var ok = store.set(key, JSON.stringify(state));
      notice = !ok ? MESSAGES.storageFull
        : store.mode === "local" ? MESSAGES.stored : MESSAGES.sessionOnly;
      return ok;
    }

    /**
     * Change the state and persist it.
     * @param {Function} change  called with the live state; may mutate it
     * @param {string} [reason]  passed to the change listeners
     */
    function update(change, reason) {
      if (typeof change === "function") { change(state); }
      save();
      emit(reason || "update");
      return state;
    }

    function reset() {
      state = blank(scenarioId);
      blocked = null;
      store.remove(key);
      notice = store.mode === "local" ? MESSAGES.stored
        : MESSAGES.sessionOnly;
      emit("reset");
      return state;
    }

    /** The project as a JSON document, pretty-printed so a diff is readable. */
    function exportJSON() {
      return JSON.stringify(state, null, 2) + "\n";
    }

    /** The unopenable document, verbatim, so it can still be taken away. */
    function exportBlocked() { return blocked; }

    /**
     * Replace the project from a JSON document.
     * @param {string} raw
     * @returns {{ok: boolean, code: string, reason: string}}
     */
    function importJSON(raw) {
      var parsed;
      try { parsed = JSON.parse(String(raw)); }
      catch (error) {
        return { ok: false, code: "json", reason: MESSAGES.notAProject };
      }
      var result = validate(parsed, scenarioId);
      if (!result.ok) {
        return { ok: false, code: result.code, reason: result.reason };
      }
      state = result.state;
      save();
      emit("import");
      return { ok: true, code: "ok", reason: "" };
    }

    return {
      scenarioId: scenarioId,
      /** 'local' when it survives a reload, 'session' when it does not. */
      mode: store.mode,
      /** One sentence about where the project lives right now. */
      notice: function () { return notice; },
      /** True when storage holds something this version cannot open. */
      isBlocked: function () { return blocked !== null; },
      state: function () { return state; },
      load: load,
      save: save,
      update: update,
      reset: reset,
      exportJSON: exportJSON,
      exportBlocked: exportBlocked,
      importJSON: importJSON,
      onChange: function (fn) {
        if (typeof fn === "function") { listeners.push(fn); }
      }
    };
  }

  global.ProjectStore = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    LIMITS: LIMITS,
    MESSAGES: MESSAGES,
    blank: blank,
    validate: validate,
    open: open,
    text: text,
    line: line,
    id: id
  };
})(typeof window !== "undefined" ? window : this);
