/* =========================================================================
   Wire them up — learner copy and the estate
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that a wire is not a line between two boxes. It has a
   direction, an owner, and a consequence that only shows up once the other
   wires exist. Five requirements share one estate, and the fourth wire
   changes what the first one costs.

   THE FOUR COMPUTED THINGS. No verdict is authored. Running the estate
   derives all of these from the wires the learner has drawn:

     1. unmet     — a requirement's demand tags against what its interface
                    gives:  demands.filter(d => !iface.gives.includes(d.tag))
     2. waiting   — the transitive closure over blocking wires, so the
                    checkout website's wait grows when a later wire blocks
     3. reaching  — a wire whose receiving end is a store owned by somebody
                    else: to.kind === "store" && to.owner !== from
     4. fan-out   — one webhook interface carrying two wires, so the sender
                    holds two addresses

   Change one wire and the same estate reports different consequences.

   THE GUARDRAILS THIS COPY KEEPS
     * a direct connection is never wrong by construction — the Order Service
       reads its own store directly and nothing complains; what the estate
       reports is reaching past somebody else's published interface;
     * a webhook is never "the bad one" — it needs no broker, which is why
       small estates start there, and the principle says so;
     * no mechanism is re-taught. Pick the pipe chose between them. This
       activity is about what several of them do to each other;
     * brokers as products, service mesh, gateway design and the
       orchestration argument are all absent.

   THE ESTATES ARE INVENTED. No product or vendor is named.
   ========================================================================= */

var TOPOLOGY_RULES = {
  /* One requirement that can be met by reaching into a store somebody else
     owns, so the estate can show what a direct dependency costs without
     declaring direct connections wrong. */
  requireDirectStoreOption: true,
  /* One requirement that can be met by a blocking interface, so a second
     blocking wire can lengthen the first caller's wait. */
  requireBlockingOption: true,
  /* Two requirements carried by the same interface, so fan-out is something
     the estate does rather than something the panel asserts. */
  requireSharedInterface: true
};

var COPY = {

  /* --- the estate ---------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `integration-topology` graph.

     THE GRID IS DATA because the canvas routes connectors through bands that
     provably hold no system: the gutter between the two rows, and the gutter
     between two columns of the same row. Every wire below joins cells that
     are side by side in a row, above and below in a column, or one row
     apart — the three cases the router draws. */
  estate: {

    grid: { cols: 3, rows: 2 },

    systems: [
      {
        id: "sys-web", set: "retail", name: "Checkout website",
        kind: "app", col: 0, row: 0,
        what: "Takes the basket and the card details, in the customer's browser."
      },
      {
        id: "sys-order", set: "retail", name: "Order Service",
        kind: "service", col: 1, row: 0,
        what: "Accepts an order, prices it and records it."
      },
      {
        id: "sys-wms", set: "retail", name: "Warehouse system",
        kind: "service", col: 2, row: 0,
        what: "Picks, packs and despatches what has been ordered."
      },
      {
        id: "sys-finance", set: "retail", name: "Finance ledger",
        kind: "service", col: 0, row: 1,
        what: "Posts yesterday's sales into the accounts."
      },
      {
        id: "sys-orderdb", set: "retail", name: "Order database",
        kind: "store", owner: "sys-order", col: 1, row: 1,
        what: "Holds every order the Order Service has accepted."
      },
      {
        id: "sys-notify", set: "retail", name: "Customer messaging",
        kind: "service", col: 2, row: 1,
        what: "Sends the despatch email and the text message."
      },

      /* The challenge estate. Same six shapes, different trade. */
      {
        id: "sys-portal", set: "parts", name: "Trade portal",
        kind: "app", col: 0, row: 0,
        what: "Where a garage orders parts, in the garage's browser."
      },
      {
        id: "sys-sales", set: "parts", name: "Sales service",
        kind: "service", col: 1, row: 0,
        what: "Accepts a parts order, checks the account and records it."
      },
      {
        id: "sys-depot", set: "parts", name: "Depot despatch",
        kind: "service", col: 2, row: 0,
        what: "Picks the parts and puts them on a van."
      },
      {
        id: "sys-report", set: "parts", name: "Reporting store",
        kind: "service", col: 0, row: 1,
        what: "Answers questions about last month's trade."
      },
      {
        id: "sys-salesdb", set: "parts", name: "Sales database",
        kind: "store", owner: "sys-sales", col: 1, row: 1,
        what: "Holds every parts order the sales service has accepted."
      },
      {
        id: "sys-msg", set: "parts", name: "Trade messaging",
        kind: "service", col: 2, row: 1,
        what: "Emails the garage when the parts leave the depot."
      }
    ],

    /* An interface is a published way in or out of one system. `at` is the
       system that publishes it; `direction` says whether messages arrive
       there through it or leave from it. That pair is what fixes the arrow
       on the canvas, which is why the same requirement points two different
       ways depending on which interface carries it. */
    interfaces: [
      {
        id: "if-order-place", at: "sys-order", direction: "in", style: "api",
        name: "Place order",
        note: "Takes one order and answers accepted or rejected.",
        gives: ["answer-now", "promptly"]
      },
      {
        id: "if-order-status", at: "sys-order", direction: "in", style: "api",
        name: "Set order status",
        note: "Takes one status change and answers when it is recorded.",
        gives: ["answer-now", "promptly"]
      },
      {
        id: "if-order-events", at: "sys-order", direction: "out",
        style: "event", name: "Order events",
        note: "Publishes order accepted, once, for anything that subscribes.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-order-extract", at: "sys-order", direction: "out",
        style: "file", name: "Nightly order extract",
        note: "One file each night, holding yesterday's orders in a " +
          "published layout.",
        gives: ["no-wait", "whole-period"]
      },
      {
        id: "if-wms-queue", at: "sys-wms", direction: "in", style: "queue",
        name: "Fulfilment queue",
        note: "Takes a pick instruction and holds it until the warehouse " +
          "system reads it.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-wms-create", at: "sys-wms", direction: "in", style: "api",
        name: "Create pick job",
        note: "Takes a pick instruction and answers when the job exists.",
        gives: ["answer-now", "promptly"]
      },
      {
        id: "if-wms-events", at: "sys-wms", direction: "out", style: "event",
        name: "Despatch events",
        note: "Publishes despatched, once, for anything that subscribes.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-wms-hook", at: "sys-wms", direction: "out", style: "webhook",
        name: "Despatch webhook",
        note: "Calls one address you register with the warehouse system, " +
          "each time something is despatched.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-notify-send", at: "sys-notify", direction: "in", style: "api",
        name: "Send message",
        note: "Takes one message and answers when it has been queued to send.",
        gives: ["answer-now", "promptly"]
      },
      {
        id: "if-db-tables", at: "sys-orderdb", direction: "in", style: "query",
        name: "Direct table access",
        note: "Not a published interface. A login, and whatever the tables " +
          "happen to look like today.",
        gives: ["answer-now", "whole-period"]
      },

      {
        id: "if-sales-place", at: "sys-sales", direction: "in", style: "api",
        name: "Place parts order",
        note: "Takes one parts order and answers accepted or rejected.",
        gives: ["answer-now", "promptly"]
      },
      {
        id: "if-sales-events", at: "sys-sales", direction: "out",
        style: "event", name: "Sales events",
        note: "Publishes order accepted, once, for anything that subscribes.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-sales-extract", at: "sys-sales", direction: "out",
        style: "file", name: "Nightly sales extract",
        note: "One file each night, holding yesterday's parts orders in a " +
          "published layout.",
        gives: ["no-wait", "whole-period"]
      },
      {
        id: "if-depot-queue", at: "sys-depot", direction: "in", style: "queue",
        name: "Pick queue",
        note: "Takes a pick instruction and holds it until the depot reads it.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-depot-create", at: "sys-depot", direction: "in", style: "api",
        name: "Create depot job",
        note: "Takes a pick instruction and answers when the job exists.",
        gives: ["answer-now", "promptly"]
      },
      {
        id: "if-depot-events", at: "sys-depot", direction: "out",
        style: "event", name: "Van loaded events",
        note: "Publishes van loaded, once, for anything that subscribes.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-depot-hook", at: "sys-depot", direction: "out",
        style: "webhook", name: "Van loaded webhook",
        note: "Calls one address you register with the depot, each time a " +
          "van is loaded.",
        gives: ["no-wait", "promptly"]
      },
      {
        id: "if-msg-send", at: "sys-msg", direction: "in", style: "api",
        name: "Send trade message",
        note: "Takes one message and answers when it has been queued to send.",
        gives: ["answer-now", "promptly"]
      },
      {
        id: "if-salesdb-tables", at: "sys-salesdb", direction: "in",
        style: "query", name: "Direct table access",
        note: "Not a published interface. A login, and whatever the tables " +
          "happen to look like today.",
        gives: ["answer-now", "whole-period"]
      }
    ],

    /* A wire that is part of the estate rather than part of the exercise.
       A system reading the store it owns is the case that stops "direct" and
       "wrong" being the same word. */
    standing: [
      {
        id: "std-order-db", set: "retail", from: "sys-order",
        to: "sys-orderdb", iface: "if-db-tables"
      },
      {
        id: "std-sales-db", set: "parts", from: "sys-sales",
        to: "sys-salesdb", iface: "if-salesdb-tables"
      }
    ],

    /* Each `via` entry is the wire that interface would produce: the
       receiving end of an inbound interface is the system that publishes it,
       and the sending end of an outbound one is. */
    requirements: [
      {
        id: "req-checkout", set: "retail", name: "Order acceptance",
        need: "The customer must be told, before the page moves on, whether " +
          "the order was accepted.",
        demands: [
          {
            tag: "answer-now",
            why: "The customer is looking at the page and will not wait twice.",
            ifMissing: "The checkout website has nothing to show the " +
              "customer except that the order was sent somewhere."
          }
        ],
        via: [
          { iface: "if-order-place", from: "sys-web", to: "sys-order" },
          { iface: "if-order-events", from: "sys-order", to: "sys-web" }
        ]
      },
      {
        id: "req-fulfil", set: "retail", name: "Fulfilment handoff",
        need: "The warehouse system must be told to pick the order, and the " +
          "Order Service must not hold the customer waiting while it happens.",
        demands: [
          {
            tag: "no-wait",
            why: "Picking takes minutes. The order was accepted seconds ago.",
            ifMissing: "The Order Service holds the customer's request open " +
              "until the warehouse system answers."
          },
          {
            tag: "promptly",
            why: "A parcel that waits for tonight's file leaves a day late.",
            ifMissing: "Nothing reaches the warehouse system until the next " +
              "scheduled delivery."
          }
        ],
        via: [
          { iface: "if-wms-queue", from: "sys-order", to: "sys-wms" },
          { iface: "if-wms-create", from: "sys-order", to: "sys-wms" },
          { iface: "if-order-events", from: "sys-order", to: "sys-wms" }
        ]
      },
      {
        id: "req-notify", set: "retail", name: "Despatch message",
        need: "When the warehouse system despatches a parcel, the customer " +
          "must be emailed.",
        demands: [
          {
            tag: "no-wait",
            why: "Despatch must not stop because the messaging service is busy.",
            ifMissing: "The warehouse system cannot finish a despatch until " +
              "customer messaging answers."
          },
          {
            tag: "promptly",
            why: "The email is only useful on the day the parcel leaves.",
            ifMissing: "The customer hears about the parcel after it arrives."
          }
        ],
        via: [
          { iface: "if-wms-events", from: "sys-wms", to: "sys-notify" },
          { iface: "if-wms-hook", from: "sys-wms", to: "sys-notify" },
          { iface: "if-notify-send", from: "sys-wms", to: "sys-notify" }
        ]
      },
      {
        id: "req-status", set: "retail", name: "Order status",
        need: "The same despatch must show on the order, so support can see " +
          "it without telephoning the warehouse.",
        demands: [
          {
            tag: "no-wait",
            why: "Despatch must not stop because the Order Service is busy.",
            ifMissing: "The warehouse system cannot finish a despatch until " +
              "the Order Service answers."
          },
          {
            tag: "promptly",
            why: "Support is being telephoned about it now.",
            ifMissing: "The order still reads as being picked hours after " +
              "the parcel left."
          }
        ],
        via: [
          { iface: "if-wms-events", from: "sys-wms", to: "sys-order" },
          { iface: "if-wms-hook", from: "sys-wms", to: "sys-order" },
          { iface: "if-order-status", from: "sys-wms", to: "sys-order" }
        ]
      },
      {
        id: "req-finance", set: "retail", name: "Nightly finance feed",
        need: "The finance ledger must have every order from yesterday, " +
          "once a night, before the accounts are run.",
        demands: [
          {
            tag: "whole-period",
            why: "Finance posts a day at a time, not an order at a time.",
            ifMissing: "The finance ledger gets one order per call and no " +
              "way to know it has them all."
          }
        ],
        via: [
          { iface: "if-order-extract", from: "sys-order", to: "sys-finance" },
          { iface: "if-db-tables", from: "sys-finance", to: "sys-orderdb" },
          { iface: "if-order-place", from: "sys-finance", to: "sys-order" }
        ]
      },

      {
        id: "req-place", set: "parts", name: "Order acceptance",
        need: "The garage must be told, before the page moves on, whether " +
          "the parts order was accepted.",
        demands: [
          {
            tag: "answer-now",
            why: "The garage has a car on the ramp and needs an answer now.",
            ifMissing: "The trade portal has nothing to show except that the " +
              "order was sent somewhere."
          }
        ],
        via: [
          { iface: "if-sales-place", from: "sys-portal", to: "sys-sales" },
          { iface: "if-sales-events", from: "sys-sales", to: "sys-portal" }
        ]
      },
      {
        id: "req-despatch", set: "parts", name: "Picking handoff",
        need: "The depot must be told to pick the parts, and the sales " +
          "service must not hold the garage waiting while it happens.",
        demands: [
          {
            tag: "no-wait",
            why: "Picking takes minutes. The order was accepted seconds ago.",
            ifMissing: "The sales service holds the garage's request open " +
              "until the depot answers."
          },
          {
            tag: "promptly",
            why: "A part that waits for tonight's file misses today's van.",
            ifMissing: "Nothing reaches the depot until the next scheduled " +
              "delivery."
          }
        ],
        via: [
          { iface: "if-depot-queue", from: "sys-sales", to: "sys-depot" },
          { iface: "if-depot-create", from: "sys-sales", to: "sys-depot" },
          { iface: "if-sales-events", from: "sys-sales", to: "sys-depot" }
        ]
      },
      {
        id: "req-tell", set: "parts", name: "Van loaded message",
        need: "When the van is loaded, the garage must be emailed.",
        demands: [
          {
            tag: "no-wait",
            why: "Loading must not stop because the messaging service is busy.",
            ifMissing: "The depot cannot finish loading until trade " +
              "messaging answers."
          },
          {
            tag: "promptly",
            why: "The garage is deciding whether to wait for the part.",
            ifMissing: "The email arrives after the van does."
          }
        ],
        via: [
          { iface: "if-depot-events", from: "sys-depot", to: "sys-msg" },
          { iface: "if-depot-hook", from: "sys-depot", to: "sys-msg" },
          { iface: "if-msg-send", from: "sys-depot", to: "sys-msg" }
        ]
      },
      {
        id: "req-report", set: "parts", name: "Nightly reporting feed",
        need: "The reporting store must have every parts order from " +
          "yesterday, once a night.",
        demands: [
          {
            tag: "whole-period",
            why: "Reporting counts a day at a time, not an order at a time.",
            ifMissing: "The reporting store gets one order per call and no " +
              "way to know it has them all."
          }
        ],
        via: [
          { iface: "if-sales-extract", from: "sys-sales", to: "sys-report" },
          { iface: "if-salesdb-tables", from: "sys-report", to: "sys-salesdb" },
          { iface: "if-sales-place", from: "sys-report", to: "sys-sales" }
        ]
      }
    ]
  },

  /* --- what a style is, and what it makes somebody responsible for -------- */

  styles: {
    api: {
      name: "Request and response",
      blocking: true,
      note: "The caller sends a request and waits for the answer.",
      holds: "The caller holds the receiver's address. The receiver publishes " +
        "the contract and has to keep it working."
    },
    query: {
      name: "Direct query",
      blocking: true,
      note: "The caller reads another system's tables itself.",
      holds: "The caller holds the table names. Nobody published a contract, " +
        "so nobody promised to keep them."
    },
    queue: {
      name: "Message on a queue",
      blocking: false,
      note: "The sender writes the message and carries on. The receiver " +
        "reads it when it is ready.",
      holds: "The sender holds the queue's address. The receiver sets the pace."
    },
    event: {
      name: "Published event",
      blocking: false,
      note: "The publisher writes the event once. Anything that has " +
        "subscribed reads it.",
      holds: "The publisher does not know who reads its events. Each reader " +
        "subscribes for itself."
    },
    webhook: {
      name: "Webhook call",
      blocking: false,
      note: "The sender calls an address the receiver registered, each time " +
        "something happens.",
      holds: "The sender holds every reader's address, so the sender is " +
        "changed when a reader is added."
    },
    file: {
      name: "Scheduled file",
      blocking: false,
      note: "One file on a timetable, holding everything since the last one.",
      holds: "Both ends hold the file's location and its layout."
    }
  },

  kindWords: {
    app: "Customer-facing",
    service: "Service",
    store: "Data store"
  },

  needWords: {
    "answer-now": "Answers the caller before it carries on",
    "no-wait": "The sender does not wait for the receiver",
    promptly: "Arrives in seconds, not on a timetable",
    "whole-period": "Delivers a whole period's records in one go"
  },

  /* --- page furniture ---------------------------------------------------- */

  title: "Wire them up",

  lead:
    "Six systems, five things the business needs them to do, and one " +
    "estate to wire. Draw a wire, run the estate, and read what the wire " +
    "cost the wires already there.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "read direction and responsibility off a connection;",
      "keep request-response, event and scheduled flows apart on one view;",
      "say what a second wire costs the first one;",
      "spot a direct dependency that reaches past a published interface."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },
  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the canvas --------------------------------------------------------- */

  board: {
    title: "The estate",
    note: "An invented estate, simplified: no broker products, no gateways " +
      "and no vendor names.",
    nodesTitle: "Systems in the estate",
    wiresTitle: "Wires in the estate",
    wiresEmpty: "Nothing is wired yet.",
    wireLine: function (number, from, to, iface) {
      return number + ". " + from + " → " + to + " — " + iface;
    },
    standingNote: "Already there. A system reading the store it owns.",

    benchTitle: "What has to be carried",
    benchEmpty: "Nothing on this step is yours to wire.",
    carriedBy: "Carried by",
    optionLabel: function (iface, at) { return iface + " · " + at; },
    unwired: "No wire yet.",
    wiredAs: function (from, to, iface) {
      return from + " → " + to + ", over " + iface + ".";
    },
    remove: "Remove this wire",
    removed: function (name) { return name + " has no wire again."; },
    drew: function (name, from, to, iface) {
      return name + ": " + from + " to " + to + ", over " + iface + ".";
    },

    runLabel: "Run the estate",
    rerunLabel: "Run the estate again",
    unrun: "Run the estate to see what these wires do to each other.",
    resultTitle: "What the estate does",
    clean: "Every requirement is met, and no wire costs more than it has to.",
    ran: function (unmet, coupling) {
      if (!unmet && !coupling) { return "The estate ran. Nothing is unmet."; }
      var parts = [];
      if (unmet) {
        parts.push(unmet === 1 ? "1 requirement is not met"
          : unmet + " requirements are not met");
      }
      if (coupling) {
        parts.push(coupling === 1 ? "1 wire costs something"
          : coupling + " wires cost something");
      }
      return "The estate ran. " + parts.join(", and ") + ".";
    },

    severityUnmet: "Not met",
    severityCoupling: "Coupling",
    metWord: "Met, and nothing coupled",

    /* The computed consequences, written once. */
    noWire: function (name) { return name + " has no wire, so nothing carries it."; },
    waitsFor: function (name, names) {
      return name + " now waits for " + names.join(", then ") + ".";
    },
    waitsMoment: "A customer presses Pay.",
    reachesStore: function (reader, store, owner) {
      return reader + " reads " + store + " directly. " + owner +
        " cannot change a column without breaking " + reader + ", and " +
        "nothing published says which columns " + reader + " may rely on.";
    },
    reachesMoment: "Somebody renames a column.",
    sharedHook: function (sender, count) {
      return sender + " now holds " + count + " registered addresses, and " +
        "is changed again for the next reader.";
    },
    sharedMoment: "A third system asks to be told as well."
  },

  /* --- the readout -------------------------------------------------------- */

  readout: {
    title: "What is selected",
    empty: "Nothing is selected. Choose a system, or a wire.",
    whatLabel: "What it does",
    kindLabel: "What it is",
    ownerLabel: "Owned by",
    publishesLabel: "What it publishes",
    reachesLabel: "Reaches",
    reachedLabel: "Reached by",
    nothingReaches: "Nothing, yet.",
    nothingReached: "Nothing, yet.",

    wireFromLabel: "Message direction",
    wireStyleLabel: "How it is carried",
    wireHoldsLabel: "Who has to know about whom",
    wireGivesLabel: "What this interface gives",
    wireForLabel: "Carrying",
    wireCostLabel: "What the estate said about it",
    unrunLabel: "Run the estate to find out.",

    reqNeedLabel: "What is needed",
    reqDemandsLabel: "What that asks of the wire",
    reqWiredLabel: "Wired as",
    directionLine: function (from, to) { return from + " → " + to; }
  },

  badges: { selected: "Selected", shown: "Drawn for you" },

  /* --- the task block ----------------------------------------------------- */

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    wiredOf: function (done, total) {
      return done + " of " + total + " wired.";
    },
    readOf: function (done, total) {
      return done + " of " + total + " read.";
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    topology: {
      term: "Topology",
      definition:
        "The shape of an estate: which systems there are, and which of them " +
        "are wired to which."
    },
    interface: {
      term: "Interface",
      definition:
        "A published way into or out of one system, with a contract the " +
        "system that publishes it has to keep working."
    },
    "direct dependency": {
      term: "Direct dependency",
      definition:
        "One system reaching another with nothing in between. It is not the " +
        "wire that costs; it is what the far end is allowed to change."
    },
    coupling: {
      term: "Coupling",
      definition:
        "How much one system has to change when another one does. Every " +
        "wire adds some; the question is how much, and to whom."
    },
    "fan-out": {
      term: "Fan-out",
      definition:
        "How many systems read one thing. Who pays for the next reader " +
        "depends on which interface carries it."
    }
  },

  /* --- the eight states ---------------------------------------------------
     `set` chooses which estate is on the canvas. `fixed` is a requirement
     already wired, and not the learner's to change. `open` is what this step
     hands over — everything else has no control at all. */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "Six systems and nothing between them",
      keyTerms: ["topology", "interface", "direct dependency"],
      set: "retail",
      fixed: {},
      open: [],
      body: [
        "One retail estate. The only wire on it is the Order Service reading " +
        "the store it owns.",
        "Select a system and read what it publishes. Every wire you draw " +
        "will land on one of those [[interface|interfaces]], and which one " +
        "you pick decides which way the arrow points.",
        "The [[topology]] is that shape: which systems are wired to which."
      ],
      action: "Wire the first one"
    },

    /* S2 WORKED ------------------------------------------------------- */
    {
      signal: "Direction",
      title: "The wire the customer waits on",
      set: "retail",
      fixed: {},
      open: [],
      show: ["req-checkout"],
      body: [
        "The checkout website has to tell the customer, on the page, whether " +
        "the order was accepted. Only one of the Order Service's interfaces " +
        "answers a caller."
      ],
      workedAction: "Draw it and run the estate",
      worked: {
        wire: { requirement: "req-checkout", iface: "if-order-place" },
        run: true,
        cue: "Drawn, and met",
        body: [
          "The arrow points at the Order Service because that is where the " +
          "message goes, and the Order Service is the system that publishes " +
          "the interface it lands on.",
          "The checkout website waits for the answer. Here that is the " +
          "point: the customer is looking at the page."
        ]
      },
      principle: {
        cue: "A wire has a direction and an owner",
        body: [
          "Read both off it. The arrow says which way the message goes; the " +
          "interface says whose contract has to keep working."
        ]
      }
    },

    /* S3 THE HANDOFF -------------------------------------------------- */
    {
      signal: "Coupling",
      title: "Handing the order to the warehouse",
      keyTerms: ["coupling"],
      set: "retail",
      fixed: { "req-checkout": "if-order-place" },
      open: ["req-fulfil"],
      collect: true,
      body: [
        "The warehouse system has to be told to pick the order. It offers " +
        "two ways in, and the Order Service already publishes a third.",
        "Try Create pick job first and run the estate. It is the one most " +
        "estates reach for."
      ],
      hint: "Watch what happens to the wire you did not touch.",
      tasks: [
        {
          id: "task-fulfil-sync",
          kind: "wiredVia",
          requirement: "req-fulfil",
          iface: "if-wms-create",
          needsRun: true,
          text: "Carry fulfilment over Create pick job, then run the estate.",
          done: {
            cue: "Two wires, one wait",
            body: [
              "The Order Service now waits for the warehouse system, and the " +
              "checkout website was already waiting for the Order Service. " +
              "The customer's browser is holding a request open across two " +
              "systems it never called.",
              "Nothing was wrong with either wire on its own. The cost " +
              "arrived when the second one was drawn."
            ]
          }
        },
        {
          id: "task-fulfil-fix",
          kind: "ranClean",
          text: "Carry it another way, and run the estate again.",
          done: {
            cue: "The wait stops at the Order Service",
            body: [
              "A queue takes the instruction and answers straight away; an " +
              "event is published once and read by whoever subscribed. " +
              "Either ends the chain, and either is defensible here."
            ]
          }
        }
      ],
      principle: {
        cue: "Coupling accumulates along a chain",
        body: [
          "A blocking wire passes its wait backwards to everything already " +
          "waiting. That is why the [[topology]] is the thing to look at, " +
          "and not the wire you are drawing."
        ]
      }
    },

    /* S4 TWO READERS --------------------------------------------------- */
    {
      signal: "Fan-out",
      title: "Two systems want the same despatch",
      keyTerms: ["fan-out"],
      set: "retail",
      fixed: {
        "req-checkout": "if-order-place",
        "req-fulfil": "if-wms-queue"
      },
      open: ["req-notify", "req-status"],
      collect: true,
      body: [
        "One despatch, two systems that need to hear about it: customer " +
        "messaging sends the email, and the Order Service updates the order.",
        "Carry both over the despatch webhook first, then run the estate."
      ],
      tasks: [
        {
          id: "task-hooks",
          kind: "wiredVia",
          requirement: "req-notify",
          iface: "if-wms-hook",
          also: { requirement: "req-status", iface: "if-wms-hook" },
          needsRun: true,
          text: "Carry both over Despatch webhook, then run the estate.",
          done: {
            cue: "The warehouse system holds both addresses",
            body: [
              "Both requirements are met. The cost is where the knowledge " +
              "sits: the warehouse system holds a list of who to call, and " +
              "the next reader is another change to the warehouse system."
            ]
          }
        },
        {
          id: "task-events",
          kind: "ranClean",
          text: "Carry both over Despatch events, and run it again.",
          done: {
            cue: "The publisher stopped knowing",
            body: [
              "The despatch is published once. Customer messaging and the " +
              "Order Service each subscribed for themselves, and a third " +
              "reader would too, without the warehouse system changing at all."
            ]
          }
        }
      ],
      principle: {
        cue: "Fan-out is paid by somebody",
        body: [
          "With a webhook the sender pays, once per reader. With a published " +
          "event the reader pays, once. A webhook needs nothing running in " +
          "the middle, which is exactly why small estates start there."
        ]
      }
    },

    /* S5 THE NIGHTLY FEED ---------------------------------------------- */
    {
      signal: null,
      title: "Finance needs yesterday, once",
      set: "retail",
      fixed: {
        "req-checkout": "if-order-place",
        "req-fulfil": "if-wms-queue",
        "req-notify": "if-wms-events",
        "req-status": "if-wms-events"
      },
      open: ["req-finance"],
      collect: true,
      body: [
        "The finance ledger posts a day at a time. It does not want an order " +
        "as it happens; it wants all of yesterday, before the accounts run.",
        "Wire it and run the estate."
      ],
      tasks: [
        {
          id: "task-finance",
          kind: "ranClean",
          text: "Give the finance ledger yesterday's orders in one delivery.",
          done: {
            cue: "A different shape of wire",
            body: [
              "Four wires carry one thing as it happens. This one carries a " +
              "whole day, on a timetable, and it is drawn on the same estate " +
              "as the others.",
              "The Order Service publishes the extract, so its layout is " +
              "something finance is allowed to rely on."
            ]
          }
        }
      ],
      principle: {
        cue: "Scheduled work is a wire like any other",
        body: [
          "It has a direction, an owner and a consequence. Leaving it off " +
          "the estate does not make it stop existing."
        ]
      }
    },

    /* S6 THE SHORTCUT --------------------------------------------------- */
    {
      signal: "Direct dependency",
      title: "The shortcut into the order tables",
      set: "retail",
      fixed: {
        "req-checkout": "if-order-place",
        "req-fulfil": "if-wms-queue",
        "req-notify": "if-wms-events",
        "req-status": "if-wms-events"
      },
      open: ["req-finance"],
      collect: true,
      body: [
        "Somebody proposes dropping the extract. The order database is right " +
        "there, finance already has a login, and a query over yesterday's " +
        "rows takes an afternoon to write.",
        "Wire it that way and run the estate. It does meet the requirement."
      ],
      tasks: [
        {
          id: "task-shortcut",
          kind: "wiredVia",
          requirement: "req-finance",
          iface: "if-db-tables",
          needsRun: true,
          text: "Give the finance ledger direct table access, then run it.",
          done: {
            cue: "Met, and it costs",
            body: [
              "Finance has yesterday's orders. It also has a copy of the " +
              "Order Service's table layout, which nobody published and " +
              "nobody promised to keep.",
              "The Order Service reads those same tables and nothing " +
              "complains, because it owns them. Direct is not the problem. " +
              "Reaching past somebody else's interface is."
            ]
          }
        },
        {
          id: "task-restore",
          kind: "ranClean",
          text: "Put it back on something the Order Service publishes.",
          done: {
            cue: "The contract came back",
            body: [
              "The extract has a published layout. The Order Service can " +
              "change its tables tomorrow, and finance will not find out — " +
              "which is the whole point of an interface."
            ]
          }
        }
      ],
      principle: {
        cue: "Every wire has a reason, a direction and a consequence",
        body: [
          "A [[direct dependency]] on a store somebody else owns is quick to " +
          "build and expensive to keep, because the far end never agreed to " +
          "stay still."
        ]
      }
    },

    /* S7 CHALLENGE ------------------------------------------------------ */
    {
      signal: null,
      title: "Wire the parts distributor yourself",
      set: "parts",
      fixed: {},
      open: ["req-place", "req-despatch", "req-tell", "req-report"],
      collect: true,
      body: [
        "A different trade, and nothing here says which shapes it needs. " +
        "Four things the business wants, six systems, and whatever each of " +
        "them publishes.",
        "Produce an estate you could defend: nothing unmet, nothing " +
        "coupled, and a reason you could say out loud for every wire on it.",
        "There is no order to do this in, and nothing will tell you which " +
        "interface to use."
      ],
      /* TWO OUTCOMES, NOT A ROUTE. The earlier states walk a learner
         through wire, run, read. This one states what has to be true at the
         end and says nothing about how to get there — which is the whole
         difference between the Intermediate version of this activity and
         this one. Neither task names an interface, a system or a step. */
      tasks: [
        {
          id: "task-ch-run",
          kind: "ranClean",
          text: "An estate that runs with nothing unmet and nothing coupled.",
          done: {
            cue: "An estate you could defend",
            body: [
              "The garage gets an answer, the depot is told without anybody " +
              "waiting, the message goes out when the van is loaded, and " +
              "reporting reads something the sales service publishes.",
              "Nothing about that was in front of you. You read what each " +
              "system published and chose."
            ]
          }
        },
        {
          id: "task-ch-read",
          kind: "readAll",
          text: "A reason you could say out loud for every wire.",
          done: {
            cue: "Four wires, four reasons",
            body: [
              "Each one can be said out loud. That sentence is the thing " +
              "somebody will ask you for in six months, and it is the only " +
              "part of this that survives the estate changing."
            ]
          }
        }
      ],
      principle: {
        cue: "A topology is read wire by wire",
        body: [
          "Nothing here turned on a product. It turned on direction, on who " +
          "waits, and on whose interface the far end is allowed to change."
        ]
      }
    },

    /* S8 RECAP ---------------------------------------------------------- */
    {
      signal: null,
      title: "Every wire has a reason and a cost",
      recap: true,
      retrieval: true,
      ownWork: true,
      set: "parts",
      fixed: {},
      open: [],
      body: [
        "Four questions to ask of any wire, and four things this does not " +
        "settle."
      ],
      closing: [
        "Direction, owner, who waits, and who pays for the next reader. Ask " +
        "those four and most wiring arguments answer themselves."
      ]
    }
  ],

  /* --- the recap ---------------------------------------------------------- */

  recap: {
    askTitle: "Ask this of any wire",
    askLines: [
      "Which way does the message go, and which end published the interface?",
      "Does the sender have to wait, and what is waiting behind it?",
      "What is the far end allowed to change without telling you?",
      "When a second reader arrives, who is changed to let it in?"
    ],
    limitsTitle: "What this does not settle",
    limitLines: [
      "Which broker, gateway or product to use. Nothing here is a purchase " +
        "decision, and no product was named.",
      "What happens when a wire fails. Retries, duplicates and timeouts have " +
        "activities of their own.",
      "What is inside a message. A contract that can change is a separate " +
        "question from which wire carries it.",
      "Whether the estate is right. Five requirements were wired; a real " +
        "estate has fifty, and the tenth one is where topology starts to hurt."
    ]
  },

  /* --- the retrieval check ------------------------------------------------ */

  retrieval: {
    title: "Six quick checks",
    lead:
      "Nothing is counted. Two of these need what the other Integration " +
      "activities taught; the rest are about what you just wired.",
    progress: function (done, total) {
      return done + " of " + total + " answered.";
    },
    items: [
      {
        id: "ret-chain",
        text: "The checkout waits for the Order Service. You wire the Order " +
          "Service to the warehouse with a blocking call. What changed?",
        options: [
          {
            id: "ret-chain-a",
            text: "Nothing. The checkout still calls one system.",
            why: "It calls one system and now waits for two. A blocking wire " +
              "passes its wait back to whoever was already waiting."
          },
          {
            id: "ret-chain-b",
            fits: true,
            text: "The customer's browser now waits for the warehouse too.",
            why: "The wait travels backwards along blocking wires, whether " +
              "or not the caller knows the far end exists."
          },
          {
            id: "ret-chain-c",
            text: "The warehouse now waits for the checkout.",
            why: "Waiting runs the other way. The caller waits for the " +
              "receiver, not the receiver for the caller."
          }
        ]
      },
      {
        id: "ret-direct",
        text: "The Order Service reads the order database directly and " +
          "nothing complains. Finance does the same and something does. Why?",
        options: [
          {
            id: "ret-direct-a",
            text: "Finance queries are heavier than the Order Service's.",
            why: "Load is a real problem and not this one. The estate said " +
              "nothing about how much either side reads."
          },
          {
            id: "ret-direct-b",
            text: "A direct query is always the wrong wire.",
            why: "The Order Service uses one on the store it owns. Direct is " +
              "not the problem."
          },
          {
            id: "ret-direct-c",
            fits: true,
            text: "The Order Service owns those tables and finance does not.",
            why: "The owner may change what it owns. Finance depends on " +
              "something nobody published and nobody promised to keep."
          }
        ]
      },
      {
        id: "ret-fan",
        text: "A third system asks to hear about every despatch. Who is " +
          "changed?",
        options: [
          {
            id: "ret-fan-a",
            fits: true,
            text: "With a webhook, the sender. With a published event, the " +
              "new reader.",
            why: "A webhook sender holds the addresses. A publisher does not " +
              "know who subscribed, so a new reader adds itself."
          },
          {
            id: "ret-fan-b",
            text: "The new reader, either way.",
            why: "Not with a webhook: somebody has to register the new " +
              "address with the sender."
          },
          {
            id: "ret-fan-c",
            text: "Nobody. Fan-out is free.",
            why: "It is free to one end and not the other. Which end depends " +
              "on the interface."
          }
        ]
      },
      /* Needs The message that arrived twice. A wire that is drawn
         correctly and delivered twice is still wrong, and nothing on this
         board would show it. */
      {
        id: "ret-twice",
        text: "The depot's picking handoff is delivered twice, an hour " +
          "apart, because the sender retried. The wire is correct. What " +
          "decides whether that matters?",
        options: [
          {
            id: "ret-twice-a",
            text: "It cannot happen if the wire is drawn correctly.",
            why: "Redelivery is a property of how the message got there, " +
              "not of which interface it landed on. A correct wire and a " +
              "duplicate arrival are entirely compatible."
          },
          {
            id: "ret-twice-b",
            fits: true,
            text: "Whether the receiver can recognise it as the same work.",
            why: "If the handoff carries something the depot can recognise " +
              "— the same job, not the same message — the second arrival " +
              "changes nothing. If it does not, the van is loaded twice."
          },
          {
            id: "ret-twice-c",
            text: "Whether the sender waited for an answer.",
            why: "Waiting affects who is delayed. It does nothing about the " +
              "second copy, and a sender that waited is if anything more " +
              "likely to retry."
          }
        ]
      },
      /* Needs Read the API contract. Direction and ownership are this
         activity's subject; what an owner may safely change is the other
         activity's, and a topology is only as stable as that answer. */
      {
        id: "ret-contract",
        text: "Reporting reads a published event from the sales service. " +
          "The sales service adds a field to it. Who has to do anything?",
        options: [
          {
            id: "ret-contract-a",
            text: "Reporting, before the field appears.",
            why: "A reader that breaks when a field it does not use is " +
              "added has a problem of its own. Adding is the change a " +
              "published contract is meant to survive."
          },
          {
            id: "ret-contract-b",
            fits: true,
            text: "Nobody, if the reader ignores what it does not " +
              "recognise.",
            why: "That is the whole value of an owner publishing a contract " +
              "rather than a reader querying a store: the owner can add, " +
              "and everything downstream carries on."
          },
          {
            id: "ret-contract-c",
            text: "Everybody who reads it, every time.",
            why: "That is what happens when the wire goes into somebody " +
              "else's tables instead. It is the cost this activity's coupled " +
              "finding is about."
          }
        ]
      },
      {
        id: "ret-direction",
        text: "What decides which way the arrow points between two systems?",
        options: [
          {
            id: "ret-direction-a",
            text: "Which system needs the information.",
            why: "That is why the wire exists. It is not what fixes the " +
              "direction: a nightly extract is pushed to the system that " +
              "needs it, and a query is pulled by it."
          },
          {
            id: "ret-direction-b",
            fits: true,
            text: "Which interface carries it, and which system publishes " +
              "that interface.",
            why: "An inbound interface makes the other system the sender; an " +
              "outbound one makes its owner the sender."
          },
          {
            id: "ret-direction-c",
            text: "Which system was built first.",
            why: "History explains a lot of estates and decides nothing here."
          }
        ]
      }
    ],
    fits: "Fits",
    rejected: "Does not follow"
  },

  /* --- what the learner has read ------------------------------------------ */

  found: {
    title: "Wires you have read",
    lead: "Every wire you selected and read yourself. The note carries them.",
    line: function (from, to, iface, holds) {
      return from + " → " + to + " — " + iface + " — " + holds;
    }
  },

  /* --- the learner's own estate ------------------------------------------- */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Three lines about a wire in an estate you work on. They go into the " +
      "note as you type them; nothing here is checked.",
    fields: [
      { id: "wire", label: "A connection between two of your systems" },
      { id: "owner", label: "Which end publishes the interface" },
      { id: "cost", label: "What the far end can change without telling you" }
    ],
    fieldEmpty: "Not written",
    fieldSaved: "In the note",
    lineCount: function (done, total) {
      return done + " of " + total + " lines will go in the note.";
    },
    previewTitle: "What the note will carry from here",
    action: "Go to the note",
    confirmed: function (done) {
      if (!done) {
        return "Nothing of your own is in the note. The wires you read " +
          "still are.";
      }
      return done === 1
        ? "One line of yours is in the note below."
        : done + " lines of yours are in the note below.";
    },
    note:
      "Kept in this page and nowhere else. Nothing is sent anywhere, and " +
      "Start again clears it."
  },

  /* --- announcements ------------------------------------------------------ */

  announce: {
    ready: "Ready. One wire on the estate, and nothing else.",
    selectedSystem: function (name, what) { return name + ". " + what; },
    selectedWire: function (from, to, iface) {
      return from + " to " + to + ", over " + iface + ".";
    },
    selectedRequirement: function (name, wired) { return name + ". " + wired; },
    taskDone: function (cue, reason) { return cue + ". " + reason; },
    stateDone: "Everything on this step is done.",
    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact -------------------------------------------------------- */

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "A note recording every wire you read, which way it goes and whose " +
    "contract it lands on. Fill in the three lines above and they go in too.",
  artefactNotReady:
    "Work through to the recap first. The note records the wires you read " +
    "and what each one made somebody responsible for.",
  artefactHeading: "Wires, and what each one costs",
  artefactIntro:
    "Every wire I read on two example estates: which way the message goes, " +
    "which interface carries it, and who has to know about whom.",
  artefactWiresHeading: "Wires I read",
  artefactAskHeading: "What to ask of any wire",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "A wire of my own",
  artefactNothingRead:
    "No wire was read, so there is nothing to record here.",
  artefactNote:
    "The estates this came from are invented examples, simplified: no " +
    "broker products, no gateways, no failure behaviour and no message " +
    "contracts. Nothing in this note is measured."
};
