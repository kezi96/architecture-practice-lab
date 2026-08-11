/* =========================================================================
   Where does it run? — learner copy and the estate
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that placement follows from what a piece of work NEEDS
   — how long it has to live, what it has to keep secret, what has to survive
   a power cut, and who else has to see it — rather than from fashion.

   THE ONE COMPUTED THING. No verdict is authored. Running the day compares
   each component's declared needs against what its zone can meet:

       unmet = component.needs.filter(need => !zone.meets.includes(need.tag))

   Move a component and the same day produces different findings.

   THE GUARDRAILS THIS COPY KEEPS
     * a browser check is never presented as a security control — the worked
       example exists to say the rule has to run again server-side;
     * a managed service is never "no operations" — state six is a
       responsibility split with entries in BOTH columns;
     * no zone is presented as the modern or correct one; the API and the
       worker are both legitimately placeable in either server-side zone, and
       the readout says what each choice costs rather than which is right;
     * containers, virtual machines, regions and scaling are absent.

   THE ESTATE IS INVENTED. No cloud, product or vendor is named.
   ========================================================================= */

var PLACEMENT_RULES = {
  /* A component whose needs only the browser meets, and one whose needs the
     browser cannot meet, so the board is not a single right answer. */
  requireBrowserOnlyNeed: true,
  requireServerOnlyNeed: true,
  /* Two zones that meet the same needs and differ only in who operates what,
     so "managed" is taught as a responsibility split rather than a capability. */
  requireResponsibilitySplit: true
};

var COPY = {

  /* --- the estate ---------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `runtime-placement` graph. */
  estate: {

    /* `meets` is what a zone can satisfy. The two server-side zones meet the
       same four on purpose: the difference between them is not capability,
       and an activity that modelled it as capability would teach that a
       managed service can do things your own server cannot. */
    zones: [
      {
        id: "zone-browser",
        name: "The visitor's browser",
        kind: "client",
        note: "Code on someone else's device, for as long as the tab is open.",
        meets: ["instant"],
        youRun: ["Nothing. You do not own the device, the network or the tab."],
        theyRun: ["Everything about it, including when to close it."]
      },
      {
        id: "zone-server",
        name: "A server runtime you operate",
        kind: "self-managed",
        note: "A machine or runtime your team keeps running.",
        meets: ["survives", "secrets", "shared", "persists"],
        youRun: [
          "Patching the operating system and the runtime",
          "Sizing the machine and paying for it",
          "Taking backups, and proving a restore works",
          "Being woken up when it stops"
        ],
        theyRun: ["Supplying the hardware underneath."]
      },
      {
        id: "zone-managed",
        name: "A managed service",
        kind: "managed",
        note: "The provider runs the machine. You still run the service on it.",
        meets: ["survives", "secrets", "shared", "persists"],
        youRun: [
          "The schema, and every change to it",
          "Who may connect, and with what permissions",
          "The backup policy, and testing a restore",
          "Watching it, and paying for it"
        ],
        theyRun: [
          "Patching the machine and the engine",
          "Replacing failed hardware",
          "Keeping the service running to its published terms"
        ]
      }
    ],

    /* Each need carries why the work has it and what goes wrong without it.
       The consequence lives on the need rather than on a zone pairing, so a
       component placed anywhere reports the same truthful reason. */
    components: [
      {
        id: "cmp-check",
        name: "Postcode format check",
        set: "orders",
        what: "Tells the visitor the postcode looks wrong before they submit.",
        needs: [
          {
            tag: "instant",
            why: "The visitor should see the mistake as they type.",
            ifMissing: "Every keystroke waits for a round trip before the " +
              "visitor learns anything.",
            severity: "costs"
          }
        ],
        /* The correctness point this activity must not skip. */
        caveat: "A check here is a courtesy to the visitor, not a control. " +
          "The same rule has to run again server-side, because anything on " +
          "this side can be edited by whoever is holding the device."
      },
      {
        id: "cmp-api",
        name: "Order API",
        set: "orders",
        what: "Takes an order, charges the card and writes the record.",
        needs: [
          {
            tag: "secrets",
            why: "It holds the key that authorises a card charge.",
            ifMissing: "The key is readable by anyone who opens developer " +
              "tools, and can be used away from your site.",
            severity: "breaks"
          },
          {
            tag: "shared",
            why: "Every customer's order goes through the same rules.",
            ifMissing: "Each device runs its own copy, and two customers " +
              "can be sold the same last item.",
            severity: "breaks"
          },
          {
            tag: "survives",
            why: "An order in flight must finish even if the visitor leaves.",
            ifMissing: "Closing the tab abandons the order halfway through.",
            severity: "breaks"
          }
        ]
      },
      {
        id: "cmp-worker",
        name: "Nightly stock reconciliation",
        set: "orders",
        what: "Compares warehouse counts with the order records, at 02:00.",
        needs: [
          {
            tag: "survives",
            why: "It runs when nobody is looking at the site.",
            ifMissing: "It only runs while somebody has the page open, so " +
              "at 02:00 it does not run at all.",
            severity: "breaks"
          },
          {
            tag: "shared",
            why: "One reconciliation for the whole estate, not one each.",
            ifMissing: "Every open tab reconciles separately, and they " +
              "disagree.",
            severity: "breaks"
          }
        ]
      },
      {
        id: "cmp-store",
        name: "Order data store",
        set: "orders",
        what: "Holds every order placed, and is read back for years.",
        needs: [
          {
            tag: "persists",
            why: "The orders have to be there tomorrow.",
            ifMissing: "The records are gone when the device is switched off.",
            severity: "breaks"
          },
          {
            tag: "secrets",
            why: "It holds names, addresses and order history.",
            ifMissing: "Personal data sits on a device you do not control.",
            severity: "breaks"
          },
          {
            tag: "shared",
            why: "Support, fulfilment and the customer read the same record.",
            ifMissing: "Each device holds a different version of the truth.",
            severity: "breaks"
          },
          {
            tag: "survives",
            why: "It is read long after the visit that created the record.",
            ifMissing: "The record lives only as long as the tab.",
            severity: "breaks"
          }
        ]
      },

      /* The challenge set. Nothing in it is a kind of thing the learner has
         not already placed. */
      {
        id: "cmp-admin",
        name: "Admin console screen",
        set: "admin",
        what: "The screen a support agent uses to look up an order.",
        needs: [
          {
            tag: "instant",
            why: "The agent is typing and filtering while a customer waits.",
            ifMissing: "Every filter change waits for a round trip.",
            severity: "costs"
          }
        ],
        caveat: "Which orders this agent may see is decided server-side. A " +
          "screen that hides rows is not a permission check."
      },
      {
        id: "cmp-pricing",
        name: "Pricing API",
        set: "admin",
        what: "Works out the price, including the contract discounts.",
        needs: [
          {
            tag: "secrets",
            why: "The discount rules are commercially confidential.",
            ifMissing: "Every customer can read what every other customer " +
              "pays.",
            severity: "breaks"
          },
          {
            tag: "shared",
            why: "One price list, applied the same way to everyone.",
            ifMissing: "Devices disagree about the price of the same item.",
            severity: "breaks"
          },
          {
            tag: "survives",
            why: "It answers whenever an order is priced.",
            ifMissing: "Pricing is only available while somebody has a tab " +
              "open.",
            severity: "breaks"
          }
        ]
      },
      {
        id: "cmp-recon",
        name: "Nightly invoice reconciliation",
        set: "admin",
        what: "Matches invoices against payments overnight.",
        needs: [
          {
            tag: "survives",
            why: "It runs at 03:00, on a schedule, with nobody present.",
            ifMissing: "Nothing runs at 03:00, because nothing is open.",
            severity: "breaks"
          },
          {
            tag: "persists",
            why: "It writes a matched-and-unmatched report to be read later.",
            ifMissing: "The report is gone before anyone reads it.",
            severity: "breaks"
          }
        ]
      }
    ]
  },

  /* --- page furniture -------------------------------------------------- */

  title: "Where does it run?",

  lead:
    "Four pieces of one ordering system, three places to run them, and a " +
    "day that tests every choice. Place each one, run the day, and read " +
    "what the placement costs.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell work that can run on the visitor's device from work that cannot;",
      "place a component from what it needs rather than from what is fashionable;",
      "say what a managed service takes off you, and what it leaves with you."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },
  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the board ---------------------------------------------------------- */

  board: {
    title: "The placement board",
    note:
      "An invented system, simplified: no regions, no scaling and no " +
      "product names.",
    trayTitle: "Not placed yet",
    trayEmpty: "Everything has been placed.",
    zoneEmpty: "Nothing is running here.",
    placeIn: function (zone) { return "Move to " + zone; },
    placedIn: function (name, zone) { return name + " is now in " + zone + "."; },

    runLabel: "Run the day",
    rerunLabel: "Run the day again",
    unrun: "Run the day to see what each placement costs.",
    dayTitle: "What happened during the day",
    dayClean: "Every placement met what its component needs.",
    ran: function (breaks, costs) {
      if (!breaks && !costs) { return "The day ran. Nothing was broken."; }
      var parts = [];
      if (breaks) {
        parts.push(breaks === 1 ? "1 thing broke" : breaks + " things broke");
      }
      if (costs) {
        parts.push(costs === 1 ? "1 thing cost more than it had to"
          : costs + " things cost more than they had to");
      }
      return "The day ran. " + parts.join(", and ") + ".";
    },

    /* The moment in the day that tests each need. Written once here rather
       than repeated on every component. */
    moments: {
      instant: "The visitor mistypes a postcode.",
      survives: "The visitor closes the tab and goes to bed.",
      secrets: "A visitor opens developer tools and reads everything the " +
        "page can see.",
      shared: "A second customer orders the last item, on another device.",
      persists: "The laptop is switched off overnight."
    },
    severityBreaks: "Broken",
    severityCosts: "Works, but costs",
    metWord: "Needs met"
  },

  /* --- the readout -------------------------------------------------------- */

  readout: {
    title: "What is selected",
    empty: "Nothing is selected. Choose a component, or a runtime zone.",
    whatLabel: "What it does",
    placedLabel: "Running in",
    notPlaced: "Not placed yet.",
    needsLabel: "What it needs",
    caveatLabel: "Worth saying out loud",
    findingsLabel: "What the day did to it",
    unrunLabel: "Run the day to find out.",
    needLine: function (why) { return why; },

    zoneMeetsLabel: "What this zone can meet",
    zoneYouLabel: "You are responsible for",
    zoneThemLabel: "The provider is responsible for",
    zoneHoldsLabel: "Running here"
  },

  needWords: {
    instant: "Answers without a round trip",
    survives: "Keeps running when the visitor leaves",
    secrets: "Can hold something the visitor must not read",
    shared: "One copy that everyone sees",
    persists: "Survives the power going off"
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  /* --- the task block ----------------------------------------------------- */

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    placedOf: function (done, total) {
      return done + " of " + total + " placed.";
    },
    readOf: function (done, total) {
      return done + " of " + total + " read.";
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    "client-side": {
      term: "Client-side",
      definition:
        "Running on the device the person is using. You do not control that " +
        "device, and neither does the person, entirely."
    },
    "server-side": {
      term: "Server-side",
      definition:
        "Running on a machine you or a provider operates, away from the " +
        "visitor. It keeps running when the visitor stops looking."
    },
    runtime: {
      term: "Runtime",
      definition:
        "The thing that runs a piece of software and gives it a lifetime. A " +
        "browser tab is one; so is a server process."
    },
    "managed service": {
      term: "Managed service",
      definition:
        "A runtime somebody else keeps running. It moves work off you; it " +
        "does not remove the work of operating what you put in it."
    },
    stateful: {
      term: "Stateful",
      definition:
        "Holding something that has to still be there next time. A data " +
        "store is the clearest case."
    },
    stateless: {
      term: "Stateless",
      definition:
        "Keeping nothing between one request and the next. It can be " +
        "restarted or replaced without losing anything."
    }
  },

  /* --- the eight states ---------------------------------------------------
     `set` chooses which components are on the board. `placeable` lists the
     components the learner may move on this state — everything else is
     already placed and fixed, so the board never shows a control with no job.
     `fixed` is where the state starts each component. */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "Four pieces, three places to run them",
      keyTerms: ["client-side", "server-side", "runtime"],
      set: "orders",
      fixed: {},
      placeable: [],
      show: ["cmp-check", "cmp-api", "cmp-worker", "cmp-store"],
      body: [
        "One ordering system, in four pieces. Three [[runtime|runtimes]] " +
        "are available: the visitor's browser, a server your team operates, " +
        "and a managed service.",
        "Select a piece and read what it needs. Select a zone and read what " +
        "it can meet. Those two lists are what a placement decision is made " +
        "of.",
        "[[client-side|Client-side]] and [[server-side]] are the first cut, " +
        "and the rest of this activity is about where that cut falls."
      ],
      action: "Place the first one"
    },

    /* S2 WORKED ------------------------------------------------------- */
    {
      signal: "Placement follows need",
      title: "The check that belongs on the device",
      set: "orders",
      fixed: {},
      placeable: [],
      show: ["cmp-check", "cmp-api", "cmp-worker", "cmp-store"],
      body: [
        "The postcode check needs one thing: an answer without a round " +
        "trip. Only the browser can meet that."
      ],
      workedAction: "Place it and run the day",
      worked: {
        place: { component: "cmp-check", zone: "zone-browser" },
        run: true,
        cue: "Its needs are met",
        body: [
          "Nothing broke. The one thing this check needs is exactly what " +
          "the browser is good at.",
          "Read the line marked 'Worth saying out loud'. A check on the " +
          "visitor's device is a courtesy, not a control — the same rule " +
          "has to run again on the server, because anything on that side " +
          "can be edited."
        ]
      },
      principle: {
        cue: "Start from the need, not the place",
        body: [
          "The browser was the right answer here because the need was " +
          "immediacy. Change the need and the answer changes with it."
        ]
      }
    },

    /* S3 THE API ------------------------------------------------------ */
    {
      signal: null,
      title: "Where the order gets taken",
      set: "orders",
      fixed: { "cmp-check": "zone-browser" },
      placeable: ["cmp-api"],
      collect: true,
      body: [
        "The Order API charges a card and writes a record. Place it, run " +
        "the day, and read what happens.",
        "If you want to see why the browser cannot own this, put it there " +
        "first. The day will tell you."
      ],
      hint: "Read the three things it needs before you choose.",
      tasks: [
        {
          id: "task-api-place",
          kind: "placedAll",
          text: "Place the Order API.",
          done: {
            cue: "Placed",
            body: ["Run the day and see what that placement costs."]
          }
        },
        {
          id: "task-api-run",
          kind: "ranClean",
          text: "Find a placement the day does not break.",
          done: {
            cue: "Nothing broke",
            body: [
              "Both server-side zones meet all three of its needs. The " +
              "browser meets none of them: it cannot keep a key from the " +
              "person holding the device, it is one copy per device, and it " +
              "stops when the tab does."
            ]
          }
        }
      ],
      principle: {
        cue: "Central processing needs a central place",
        body: [
          "Anything that has to be true for every customer at once, or that " +
          "holds something the customer must not read, cannot live on the " +
          "customer's device."
        ]
      }
    },

    /* S4 THE WORKER --------------------------------------------------- */
    {
      signal: "Lifetime",
      title: "Work that happens at two in the morning",
      set: "orders",
      fixed: { "cmp-check": "zone-browser", "cmp-api": "zone-server" },
      placeable: ["cmp-worker"],
      collect: true,
      body: [
        "Stock reconciliation runs at 02:00, when the site is quiet and " +
        "nobody has a tab open.",
        "Place it in the browser first and run the day. Then fix it."
      ],
      tasks: [
        {
          id: "task-worker-browser",
          kind: "placedIn",
          component: "cmp-worker",
          zone: "zone-browser",
          text: "Put the reconciliation in the browser and run the day.",
          needsRun: true,
          done: {
            cue: "It never ran",
            body: [
              "At 02:00 there is no tab open, so there is no runtime, so " +
              "there is no reconciliation. Nothing failed loudly — it " +
              "simply did not happen."
            ]
          }
        },
        {
          id: "task-worker-fix",
          kind: "ranClean",
          text: "Move it somewhere the day does not break.",
          done: {
            cue: "Now it has a lifetime of its own",
            body: [
              "A server-side runtime is not tied to anybody looking at the " +
              "site. That is the whole reason this work belongs there."
            ]
          }
        }
      ],
      principle: {
        cue: "Ask how long the work has to live",
        body: [
          "A browser tab is a runtime with a lifetime somebody else " +
          "controls. Work that has to outlive the visit cannot be given to it."
        ]
      }
    },

    /* S5 THE STORE ---------------------------------------------------- */
    {
      signal: "Stateful and stateless",
      title: "The piece that has to still be there tomorrow",
      keyTerms: ["stateful", "stateless"],
      set: "orders",
      fixed: {
        "cmp-check": "zone-browser",
        "cmp-api": "zone-server",
        "cmp-worker": "zone-server"
      },
      placeable: ["cmp-store"],
      collect: true,
      body: [
        "The order store is the [[stateful]] one: it holds what has to " +
        "still be there tomorrow. The API in front of it is [[stateless]] " +
        "— it keeps nothing between requests, which is why restarting it " +
        "loses nothing.",
        "Place the store and run the day."
      ],
      tasks: [
        {
          id: "task-store",
          kind: "ranClean",
          text: "Place the order store so the day does not break it.",
          done: {
            cue: "Four needs, all of them met",
            body: [
              "This is the piece with the most to lose, and the one whose " +
              "placement is hardest to change later."
            ]
          }
        }
      ],
      principle: {
        cue: "The stateful piece decides the most",
        body: [
          "A stateless component can be moved, restarted and replaced " +
          "cheaply. The thing holding the data cannot, so its placement is " +
          "the one worth arguing about."
        ]
      }
    },

    /* S6 WHO OPERATES IT ---------------------------------------------- */
    {
      signal: "Responsibility",
      title: "Who patches it at three in the morning",
      keyTerms: ["managed service"],
      set: "orders",
      fixed: {
        "cmp-check": "zone-browser",
        "cmp-api": "zone-server",
        "cmp-worker": "zone-server",
        "cmp-store": "zone-server"
      },
      placeable: ["cmp-store"],
      collect: true,
      body: [
        "Both server-side zones meet all four of the store's needs. The day " +
        "cannot tell them apart, because the difference is not capability.",
        "Move the store to the [[managed service]] and read both " +
        "responsibility lists on the zone."
      ],
      tasks: [
        {
          id: "task-managed",
          kind: "placedIn",
          component: "cmp-store",
          zone: "zone-managed",
          text: "Move the order store to the managed service.",
          done: {
            cue: "Work moved, work remained",
            body: [
              "Patching, hardware and keeping the engine up moved to the " +
              "provider. The schema, who may connect, the backup policy, " +
              "testing a restore, watching it and paying for it did not.",
              "Select the zone and read both lists. A managed service is a " +
              "different division of labour, not the absence of it."
            ]
          }
        }
      ],
      principle: {
        cue: "Managed is a split, not a subtraction",
        body: [
          "Choose between them on which column your team can staff — not " +
          "on which sounds more modern. Either can be the right answer."
        ]
      }
    },

    /* S7 CHALLENGE ---------------------------------------------------- */
    {
      signal: null,
      title: "Place these three yourself",
      set: "admin",
      fixed: {},
      placeable: ["cmp-admin", "cmp-pricing", "cmp-recon"],
      collect: true,
      body: [
        "A different system: the admin side. Three components, nothing new " +
        "in any of them.",
        "Place all three, run the day without breaking anything, then read " +
        "each one's consequence."
      ],
      tasks: [
        {
          id: "task-ch-place",
          kind: "placedAll",
          text: "Place all three components.",
          done: { cue: "All placed", body: ["Now run the day."] }
        },
        {
          id: "task-ch-run",
          kind: "ranClean",
          text: "Run the day without breaking anything.",
          done: {
            cue: "Nothing broke",
            body: [
              "The screen belongs on the device, and the other two do not. " +
              "The reconciliation needs both a lifetime of its own and " +
              "somewhere its report survives."
            ]
          }
        },
        {
          id: "task-ch-read",
          kind: "readAll",
          text: "Read what each placement cost.",
          done: {
            cue: "Three placements, three reasons",
            body: [
              "Each one is defensible out loud from its needs, which is the " +
              "only defence a placement decision has."
            ]
          }
        }
      ],
      principle: {
        cue: "A placement you can defend from needs",
        body: [
          "Nothing here turned on a product, a container or a region. It " +
          "turned on lifetime, secrecy, sharing and persistence."
        ]
      }
    },

    /* S8 RECAP -------------------------------------------------------- */
    {
      signal: null,
      title: "Run work where its needs can be met",
      recap: true,
      retrieval: true,
      ownWork: true,
      set: "admin",
      fixed: {},
      placeable: [],
      body: [
        "Four questions to ask of any component, and four things this does " +
        "not settle."
      ],
      closing: [
        "Lifetime, secrecy, sharing and persistence. Answer those four and " +
        "the placement usually argues for itself."
      ]
    }
  ],

  /* --- the recap ---------------------------------------------------------- */

  recap: {
    askTitle: "Ask this of any component",
    askLines: [
      "How long does this work have to live, and who controls that lifetime?",
      "Does it hold anything the person in front of it must not read?",
      "Does everyone have to see the same copy, or is one per device fine?",
      "Does anything have to survive the power going off?"
    ],
    limitsTitle: "What this does not settle",
    limitLines: [
      "Which server-side runtime to use. A container and a virtual machine " +
        "both meet these needs, and neither is the answer by default.",
      "Whether a managed service is worth it. That is a question about " +
        "your team's time and your budget.",
      "How many copies to run, or where in the world. Nothing here is " +
        "about capacity or geography.",
      "Whether the thing works. A correct placement can still be a broken " +
        "component."
    ]
  },

  /* --- the retrieval check ------------------------------------------------ */

  retrieval: {
    title: "Four quick checks",
    lead: "Nothing is counted. Pick one and read why.",
    progress: function (done, total) {
      return done + " of " + total + " answered.";
    },
    items: [
      {
        id: "ret-check",
        text: "The postcode check runs in the browser. What still has to happen?",
        options: [
          {
            id: "ret-check-a",
            fits: true,
            text: "The same rule has to run again server-side.",
            why: "Anything on the visitor's device can be edited by whoever " +
              "holds it. The browser check is for the visitor's benefit."
          },
          {
            id: "ret-check-b",
            text: "Nothing — the check has been done.",
            why: "It has been done somewhere you do not control. That makes " +
              "it a courtesy rather than a control."
          },
          {
            id: "ret-check-c",
            text: "The server should trust the flag the browser sends.",
            why: "A flag from the device is as editable as the value it " +
              "describes."
          }
        ]
      },
      {
        id: "ret-worker",
        text: "Why can the nightly reconciliation not run in the browser?",
        options: [
          {
            id: "ret-worker-a",
            text: "Browsers are too slow for that much data.",
            why: "Speed is not the problem. At 02:00 there is no tab open, " +
              "so there is no runtime at all."
          },
          {
            id: "ret-worker-b",
            fits: true,
            text: "Its runtime only exists while somebody has the page open.",
            why: "The work has to outlive the visit, and a tab's lifetime " +
              "belongs to the visitor."
          },
          {
            id: "ret-worker-c",
            text: "Browsers cannot do arithmetic on money.",
            why: "They can. The problem is when the work has to happen, not " +
              "what the work is."
          }
        ]
      },
      {
        id: "ret-managed",
        text: "You move the order store to a managed service. What is now yours?",
        options: [
          {
            id: "ret-managed-a",
            text: "Nothing. That is what managed means.",
            why: "The schema, who may connect, the backup policy, testing " +
              "restores, watching it and paying for it are all still yours."
          },
          {
            id: "ret-managed-b",
            text: "Only the cost.",
            why: "Cost is one of them. So is every decision about what goes " +
              "in it and who may read it."
          },
          {
            id: "ret-managed-c",
            fits: true,
            text: "The schema, the access rules and proving a restore works.",
            why: "The provider took the machine and the engine. The service " +
              "you run on it stayed with you."
          }
        ]
      },
      {
        id: "ret-state",
        text: "Which component's placement is hardest to change later?",
        options: [
          {
            id: "ret-state-a",
            text: "The postcode check.",
            why: "It keeps nothing. Moving it costs a deployment."
          },
          {
            id: "ret-state-b",
            fits: true,
            text: "The order data store.",
            why: "It is the stateful one. Moving it means moving the data, " +
              "and everything that reads it."
          },
          {
            id: "ret-state-c",
            text: "The Order API.",
            why: "It is stateless: it keeps nothing between requests, so it " +
              "can be restarted or moved without losing anything."
          }
        ]
      }
    ],
    fits: "Fits",
    rejected: "Does not follow"
  },

  /* --- what the learner has read ------------------------------------------ */

  found: {
    title: "Placements you have read",
    lead: "Every placement you selected and read yourself. The note carries them.",
    line: function (name, zone, verdict) {
      return name + " → " + zone + " — " + verdict;
    }
  },

  /* --- the learner's own system ------------------------------------------- */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Three lines about a component you actually work on. They go into the " +
      "note as you type them; nothing here is checked.",
    fields: [
      { id: "component", label: "A component you work on" },
      { id: "need", label: "The need that decides where it runs" },
      { id: "cost", label: "What its current placement costs you" }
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
        return "Nothing of your own is in the note. The placements you read " +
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
    ready: "Ready. Nothing is placed yet.",
    selectedComponent: function (name, where) { return name + ". " + where; },
    selectedZone: function (name, note) { return name + ". " + note; },
    taskDone: function (cue, reason) { return cue + ". " + reason; },
    stateDone: "Everything on this step is done.",
    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact -------------------------------------------------------- */

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "A note recording where you placed each component and what the day said " +
    "about it. Fill in the three lines above and they go in too.",
  artefactNotReady:
    "Work through to the recap first. The note records the placements you " +
    "read and what each one cost.",
  artefactHeading: "Placement, argued from need",
  artefactIntro:
    "Where I placed each component of two example systems, and what a day " +
    "of ordinary events did to each choice.",
  artefactPlacementsHeading: "Placements I read",
  artefactAskHeading: "What to ask of any component",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "A component of my own",
  artefactNothingRead:
    "No placement was read, so there is nothing to record here.",
  artefactNote:
    "The systems this came from are invented examples, simplified: no " +
    "regions, no scaling, no product names and no capacity. Nothing in this " +
    "note is measured."
};
