/* =========================================================================
   Inside or outside the platform? — learner copy and the platform

   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that "the platform can do this" and "this belongs in
   the platform" are different questions, and that the second one is answered
   by who owns what you changed at the next release.

   THE ONE COMPUTED THING. No verdict on the page is authored against a
   placement. Each requirement declares four facts, and where it can defensibly
   go is derived from them:

       shipped  the platform already does this in its own settings
       seam     the vendor publishes an extension point that covers it
       belongs  the subject is the platform's own cases, not something wider
       clock    it changes far more often than the platform is released

   Configure   sound if shipped; otherwise there is nothing to configure.
   Extend      misplaced if shipped or if the subject is wider; unsupported
               if it is the platform's subject and no seam covers it;
               defensible if it changes far faster than the release cycle;
               otherwise sound.
   Externalise misplaced if the platform already ships it; defensible if a
               seam already covers it and it changes no faster than the
               platform; otherwise sound.

   What the vendor's next release does to a placement is derived from the same
   pair. Nothing here is a score: every one of the twenty-one combinations has
   a technical sentence attached to it.

   THE GUARDRAILS THIS COPY KEEPS
     * outside is not automatically better — externalising something the
       platform already ships is called what it is;
     * no product is named, and no answer needs product knowledge: the four
       facts are stated on every card;
     * the same requirement changes its answer when one fact about it
       changes, and both answers are called defensible;
     * support and upgradeability arrive as consequences of a placement, not
       as advice;
     * licensing, admin menus and vendor certification are absent.

   THE PLATFORM IS INVENTED. One bought case platform, one estate, no names.
   ========================================================================= */

var PLATFORM_RULES = {
  /* A requirement the platform already ships, so "configure it" can be the
     right answer rather than the timid one. */
  requireShippedRequirement: true,
  /* A requirement inside the platform's own subject with no seam, so
     unsupported customisation can be shown rather than warned about. */
  requireUnseamedRequirement: true,
  /* A requirement whose subject is wider than the platform, so externalising
     is a positive answer somewhere. */
  requireOutsideRequirement: true
};

var COPY = {

  /* --- the platform ------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `platform-fit` graph. */
  platform: {

    name: "The case platform",
    what: "A platform your organisation bought. It records service cases, " +
      "routes them to teams and reports on them. The vendor writes it and " +
      "releases a new version twice a year.",

    /* Drawn top to bottom: outside the boundary, then the two bands inside
       it, deepest last. */
    zones: [
      {
        id: "zone-externalise",
        name: "Externalise",
        side: "outside",
        what: "A service your organisation runs beside the platform, talking " +
          "to it over the interface the vendor publishes.",
        support: "Yours. The vendor supports its own interface and nothing " +
          "behind it.",
        upgrade: "Yours, on your own schedule."
      },
      {
        id: "zone-extend",
        name: "Extend",
        side: "inside",
        what: "Code you write in a place the vendor publishes and tests: " +
          "their scripting, their app framework, their API.",
        support: "The vendor's, up to the extension point. What you wrote " +
          "behind it is yours.",
        upgrade: "The vendor's, twice a year. What you wrote has to be " +
          "re-tested against each release."
      },
      {
        id: "zone-configure",
        name: "Configure",
        side: "inside",
        what: "Settings, fields, forms and rules the platform already ships. " +
          "No code.",
        support: "The vendor's.",
        upgrade: "The vendor's, twice a year. It upgrades around your " +
          "settings."
      }
    ],

    requirements: [
      {
        id: "req-priority",
        name: "Three priority levels",
        what: "Record three levels of urgency on a case, and make the form " +
          "ask for a reason before anybody chooses the highest.",
        shipped: true,
        seam: true,
        belongs: true,
        clock: false
      },
      {
        id: "req-routing",
        name: "Route by support contract",
        what: "Send a case to the team named in the customer's support " +
          "contract. The platform holds no contract, so the team has to be " +
          "worked out when the case is created.",
        shipped: false,
        seam: true,
        belongs: true,
        clock: false
      },
      {
        id: "req-audit",
        name: "Regulator's change record",
        what: "Keep every change to every field on a case, with who made it " +
          "and when, in a form a regulator can be handed. The platform's own " +
          "history is fixed and cannot be added to.",
        shipped: false,
        seam: false,
        belongs: true,
        clock: false
      },
      {
        id: "req-pricing",
        name: "Renewal price rules",
        what: "Work out what a customer pays to renew, from the commercial " +
          "terms their account is on.",
        shipped: false,
        seam: true,
        belongs: true,
        clock: false,
        changeable: true
      },
      {
        id: "req-sla",
        name: "Pause the response clock",
        what: "Stop counting response time while a case is waiting for the " +
          "customer to answer. The platform ships a response clock and a " +
          "setting that pauses it.",
        shipped: true,
        seam: true,
        belongs: true,
        clock: false
      },
      {
        id: "req-dedupe",
        name: "Spot a repeat case",
        what: "When a case is raised for a piece of equipment that already " +
          "has one open, show the two together. The platform matches nothing " +
          "on creation.",
        shipped: false,
        seam: true,
        belongs: true,
        clock: false
      },
      {
        id: "req-analytics",
        name: "The board's quarterly pack",
        what: "Put case volumes beside the finance ledger and the staffing " +
          "roster, for a pack the board reads every quarter.",
        shipped: false,
        seam: false,
        belongs: false,
        clock: false
      }
    ],

    /* What changes on state five, and what it changes about the answer. */
    change: {
      requirement: "req-pricing",
      field: "clock",
      to: true,
      label: "The commercial team now rewrites these rules most weeks",
      note: "Nothing else about the requirement changed."
    }
  },

  /* --- page furniture ---------------------------------------------------- */

  title: "Inside or outside the platform?",

  lead:
    "A bought case platform is asked to do seven things. Each could be " +
    "built in one of three places: Configure (its own settings), Extend (an " +
    "extension point the vendor publishes) or Externalise (a service of your " +
    "own outside it). Place each one, run the vendor's next release, and see " +
    "what survives.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell configuration, a supported extension and an external service apart;",
      "read the facts on a requirement and say which of the three places " +
        "they point to;",
      "say what the next vendor release does to each choice;",
      "explain why \"the platform can do this\" is not the same as \"this " +
        "belongs in the platform\"."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },
  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the cutaway --------------------------------------------------------- */

  board: {
    title: "The case platform: three places to build",
    note: "An invented platform, simplified: one product, one organisation " +
      "and no product names. Every zone name and every card is a button. " +
      "Press one to read about it under What is selected.",

    estateLabel: "Your estate: what your organisation writes and upgrades",
    boundaryLabel: "The platform boundary",
    vendorLabel: "The vendor's product: what the vendor writes and upgrades",

    zoneWhatLabel: "What it is",
    zoneSupportLabel: "Who supports it",
    zoneUpgradeLabel: "Who upgrades it",
    zoneEmpty: "Nothing here yet.",

    trayTitle: "Requirements to place",
    trayLead: "Press Externalise, Extend or Configure under a card to put it " +
      "in that zone. You can move it again afterwards.",
    placeIn: "Put it in",
    moveTo: "Move it to",
    notPlaced: "Not placed yet.",
    placed: function (name, zone) { return name + " is now in " + zone + "."; },

    releaseAction: "Run the vendor's next release",
    releaseAgain: "Run the next release again",
    releaseTitle: "What the release did",
    releaseNotRun: "The release has not been run yet.",
    releaseRan: function (count) {
      return count === 1
        ? "The release ran over one placement."
        : "The release ran over " + count + " placements.";
    },

    changeTitle: "One thing about a requirement changed",
    changeAction: function (label) { return label; },
    changeDone: "Applied. Read the same requirement again.",

    pastSeam: "Past the seam, in what the vendor owns",

    factShipped: "Does the platform already do it?",
    factShippedYes: "Yes, in its own settings.",
    factShippedNo: "No.",
    factSeam: "Is there a published extension point for it?",
    factSeamYes: "Yes, the vendor documents one and tests it.",
    factSeamNo: "No. There is nothing published that reaches this.",
    factBelongs: "Whose subject is it?",
    factBelongsYes: "The platform's own cases.",
    factBelongsNo: "Wider than the platform. Other systems hold most of it.",
    factClock: "How often does it change?",
    factClockSlow: "About as often as the platform is released.",
    factClockFast: "Most weeks."
  },

  /* --- the verdicts, one sentence for every combination --------------------
     Read by the activity as verdict[zone][state]. The state itself is
     derived from the requirement's four facts; nothing here is authored
     against a particular requirement. */

  verdicts: {
    sound: "Defensible",
    defensible: "Defensible, at a price",
    misplaced: "It would work, and it is the wrong place",
    unsupported: "Unsupported",
    cannot: "There is nothing to configure",

    "zone-configure": {
      sound: "The platform already does this. A settings change is the whole " +
        "of the work, and the vendor keeps it working.",
      cannot: "The platform does not ship this, so there is no setting to " +
        "change. The requirement is not met at all."
    },
    "zone-extend": {
      sound: "The subject is the platform's own, and the vendor publishes an " +
        "extension point that reaches it. The code is yours; the place you " +
        "put it is supported.",
      defensible: "It works, and the requirement moves far faster than the " +
        "platform does. Every rewrite now waits for a release window.",
      misplaced: "Building it here ties something that is not the platform's " +
        "subject to the platform's release calendar, and to one product's " +
        "data model.",
      unsupported: "There is no published extension point that reaches this, " +
        "so meeting it here means changing what the vendor owns."
    },
    "zone-externalise": {
      sound: "The requirement is outside what the platform owns, or outside " +
        "what its published extension points reach. A service of your own, " +
        "talking to the platform over its published interface, is the right " +
        "answer.",
      defensible: "It works, and a published extension point already reached " +
        "this. You have bought an integration and a second copy of the case " +
        "data to solve something the platform would have held.",
      misplaced: "The platform already does this. Building it outside means " +
        "paying for it twice and keeping two answers in step."
    }
  },

  /* --- what the next release does ------------------------------------------- */

  release: {
    "zone-configure": {
      sound: "Survives. The vendor upgrades around its own settings.",
      cannot: "Nothing to upgrade. The requirement was never met."
    },
    "zone-extend": {
      sound: "Survives, and has to be re-tested. The vendor publishes what " +
        "changed at the extension point.",
      defensible: "Survives, and has to be re-tested. Its own changes now " +
        "queue behind the platform's release calendar.",
      misplaced: "Survives, and the whole requirement is now gated by a " +
        "release calendar somebody else owns.",
      unsupported: "Overwritten. The vendor did not know it was there, will " +
        "not put it back, and will not support what is left."
    },
    "zone-externalise": {
      sound: "Untouched. What you watch is the published interface, not the " +
        "release notes.",
      defensible: "Untouched. You keep an integration and a copy of the data " +
        "working, release or no release.",
      misplaced: "Untouched, and you now hold a second copy of something the " +
        "platform upgraded this morning."
    }
  },

  /* --- the readout ---------------------------------------------------------- */

  readout: {
    title: "What is selected",
    empty: "Nothing is selected. Choose a requirement, or a zone.",
    whatLabel: "What is being asked for",
    factsLabel: "What is known about it",
    placedLabel: "Where it is",
    verdictLabel: "What that placement is",
    whyLabel: "Why",
    releaseLabel: "What the next release does to it",
    releaseUnknown: "Run the release to find out.",
    zoneWhatLabel: "What it is",
    zoneSupportLabel: "Who supports it",
    zoneUpgradeLabel: "Who upgrades it",
    zoneSideLabel: "Which side of the boundary",
    zoneInside: "Inside. The vendor writes and upgrades what is around it.",
    zoneOutside: "Outside. Your organisation writes and upgrades it.",
    zoneHolding: "What is in it now"
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  /* --- the task block -------------------------------------------------------- */

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    placedOf: function (done, total) {
      return done + " of " + total + " placed.";
    },
    soundOf: function (done, total) {
      return done + " of " + total + " defensible.";
    },
    readOf: function (done, total) {
      return done + " of " + total + " read.";
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    platformBoundary: {
      term: "Platform boundary",
      definition:
        "The line between what the vendor writes and upgrades and what your " +
        "organisation writes and upgrades."
    },
    configuration: {
      term: "Configuration",
      definition:
        "Changing what a platform does through the settings, fields and rules " +
        "it already ships. No code, and the vendor upgrades around it."
    },
    extension: {
      term: "Extension",
      definition:
        "Code you write in a place the vendor publishes and tests, called an " +
        "extension point (or a seam). The code is yours; the place it runs is " +
        "supported."
    },
    customisation: {
      term: "Customisation",
      definition:
        "Changing what the vendor owns, past any published extension point. " +
        "It works until the release that overwrites it."
    },
    vendorSupport: {
      term: "Vendor support",
      definition:
        "What the vendor will help you with when it breaks. It reaches as far " +
        "as the published extension points and no further."
    }
  },

  /* --- the seven states -------------------------------------------------------
     `place` fixes a requirement in a zone and takes it out of the learner's
     hands; `offer` is what this step hands over. */

  states: [

    /* S1 ORIENT ---------------------------------------------------------- */
    {
      signal: "Platform boundary",
      title: "Three places, one line between them",
      keyTerms: ["platformBoundary", "configuration"],
      place: {},
      offer: [],
      body: [
        "Your organisation has bought the case platform. The vendor (the " +
        "company that sells it) writes it and releases a new version twice a " +
        "year.",
        "Anything it is asked to do can be built in one of three places, " +
        "shown as three zones on the board. Two are inside the " +
        "[[platformBoundary|platform boundary]]: Configure and Extend. One " +
        "is outside it: Externalise.",
        "Press each zone's name to read what it is, who supports what is put " +
        "there, and who upgrades it. Then press See one placed."
      ],
      action: "See one placed"
    },

    /* S2 WORKED ---------------------------------------------------------- */
    {
      signal: null,
      title: "Something the platform already does",
      place: {},
      offer: [],
      body: [
        "The first requirement: three levels of urgency on a case, and a " +
        "reason required before anyone picks the highest. The platform " +
        "already ships priority levels and required fields.",
        "Press Place the priority levels to see where that fact puts it."
      ],
      workedAction: "Place the priority levels",
      worked: {
        put: { requirement: "req-priority", zone: "zone-configure" },
        select: "req-priority",
        cue: "Configured, and nothing was written",
        body: [
          "The platform already does this. The whole of the work is a " +
          "settings change, and the vendor upgrades around its own settings.",
          "There is no code to re-test at the next release, because there is " +
          "no code."
        ]
      },
      principle: {
        cue: "Configure what the platform already owns",
        body: [
          "[[configuration|Configuration]] is not the small answer. It is the " +
          "answer with the fewest things that can break when somebody else " +
          "ships a new version."
        ]
      }
    },

    /* S3 THE LEARNER ACTS ------------------------------------------------- */
    {
      signal: "Extension",
      title: "Something it does not ship",
      keyTerms: ["extension"],
      place: { "req-priority": "zone-configure" },
      offer: ["req-routing"],
      body: [
        "The next requirement: a case has to go to the team named in the " +
        "customer's support contract, and the platform holds no contract at " +
        "all.",
        "The card is under the board, in Requirements to place. Try Configure " +
        "first, and read what the platform says back."
      ],
      hint: "Press a card's name to read the four facts that decide where it " +
        "can go.",
      tasks: [
        {
          id: "task-routing-configure",
          kind: "placedIn",
          requirement: "req-routing",
          zone: "zone-configure",
          text: "Put the contract routing in Configure.",
          done: {
            cue: "Nothing to configure",
            body: [
              "There is no setting for a field the platform does not hold, " +
              "and no rule to point at it. The requirement is not partly met " +
              "here; it is not met.",
              "That is the first question to ask, and the product answers " +
              "it, not opinion."
            ]
          }
        },
        {
          id: "task-routing-fix",
          kind: "soundFor",
          requirement: "req-routing",
          text: "Now move it to a place marked Defensible.",
          done: {
            cue: "Your code, the vendor's place",
            body: [
              "The subject is the platform's own cases, and the vendor " +
              "publishes an extension point that runs when a case is created. " +
              "That is a supported place for your code.",
              "The code is yours to write and to re-test at each release. " +
              "Because the vendor knows the extension point exists, that " +
              "re-test is a planned task, not a surprise."
            ]
          }
        }
      ],
      principle: {
        cue: "Extend through the extension points the vendor publishes",
        body: [
          "An [[extension]] is not a smaller customisation. Customisation " +
          "changes the vendor's own product; an extension is code in a place " +
          "the vendor knows about, tests, and tells you when it changes."
        ]
      }
    },

    /* S4 PAST THE SEAM ----------------------------------------------------- */
    {
      signal: "Customisation",
      title: "The change nobody published a way in for",
      keyTerms: ["customisation", "vendorSupport"],
      place: {
        "req-priority": "zone-configure",
        "req-routing": "zone-extend"
      },
      offer: ["req-audit"],
      showRelease: true,
      body: [
        "A regulator wants every change to every field on a case, with who " +
        "made it. The platform's own history is fixed, and the vendor " +
        "publishes no extension point that reaches it.",
        "Put it in Extend anyway. Then press Run the vendor's next release, " +
        "under the board, and read what happened to the card."
      ],
      tasks: [
        {
          id: "task-audit-inside",
          kind: "placedIn",
          requirement: "req-audit",
          zone: "zone-extend",
          text: "Put the change record in Extend.",
          done: {
            cue: "Past the seam",
            body: [
              "No published extension point reaches the platform's write " +
              "path, so meeting this inside means changing what the vendor " +
              "owns. That is [[customisation]]: a change past the seam, the " +
              "edge of what the vendor lets you plug into. The card is now " +
              "marked Unsupported, with a torn lower edge.",
              "It works today."
            ]
          }
        },
        {
          id: "task-audit-release",
          kind: "released",
          text: "Run the vendor's next release.",
          done: {
            cue: "Overwritten, and unsupported",
            body: [
              "The release replaced the file that was changed. The vendor did " +
              "not know the change was there, will not put it back, and " +
              "[[vendorSupport|will not support]] what is left.",
              "The regulator's record has stopped, and nobody finds out until " +
              "somebody asks for it."
            ]
          }
        },
        {
          id: "task-audit-fix",
          kind: "soundFor",
          requirement: "req-audit",
          text: "Put it where a release cannot reach it.",
          done: {
            cue: "Outside, over a published interface",
            body: [
              "A service of your own, reading the change feed the vendor " +
              "publishes and keeping the record itself. The release cannot " +
              "reach it, and the interface it depends on is one the vendor " +
              "supports.",
              "Outside is not the safe answer in general. It is the answer " +
              "here, because there was no supported way in."
            ]
          }
        }
      ],
      principle: {
        cue: "Support stops at the published extension point",
        body: [
          "Inside the platform, the question is not whether a change is " +
          "possible. It is whether the vendor published a way to make it, and " +
          "will still help you after the next release."
        ]
      }
    },

    /* S5 TWO DEFENSIBLE ANSWERS ---------------------------------------------- */
    {
      signal: null,
      title: "Two answers, and the fact that decides",
      place: {
        "req-priority": "zone-configure",
        "req-routing": "zone-extend",
        "req-audit": "zone-externalise"
      },
      offer: ["req-pricing"],
      showRelease: true,
      offerChange: true,
      body: [
        "Renewal pricing is worked out from the commercial terms an account " +
        "is on. It is the platform's own subject, and a published extension " +
        "point reaches it.",
        "Put it in Extend. Then press the button under One thing about a " +
        "requirement changed, and read the same card again."
      ],
      tasks: [
        {
          id: "task-pricing-inside",
          kind: "placedIn",
          requirement: "req-pricing",
          zone: "zone-extend",
          text: "Put the pricing rules in Extend.",
          done: {
            cue: "Inside, and supported",
            body: [
              "The platform's own subject, a published way in, and a rule that " +
              "changes about as often as the platform does. Putting it outside " +
              "would buy an integration and a copy of the account data for no " +
              "return.",
              "Both answers work here. This one costs less."
            ]
          }
        },
        {
          id: "task-pricing-change",
          kind: "changed",
          text: "Apply the change to how often the rules change.",
          done: {
            cue: "Same requirement, different answer",
            body: [
              "Nothing about the subject changed and nothing about the " +
              "extension point changed. What changed is that the rule is now " +
              "rewritten most weeks, and the platform is released twice a year.",
              "Inside, every rewrite now waits for a release window."
            ]
          }
        },
        {
          id: "task-pricing-move",
          kind: "soundFor",
          requirement: "req-pricing",
          text: "Now move it to a place marked Defensible.",
          done: {
            cue: "Outside, and it can move on its own",
            body: [
              "A pricing service of your own, called by the platform over the " +
              "published interface. The rules change on the commercial team's " +
              "clock and the platform is released on the vendor's.",
              "The cost is real: an integration, and a copy of what the " +
              "account is on. It is worth paying now, and it was not worth " +
              "paying before the change."
            ]
          }
        }
      ],
      principle: {
        cue: "How often it changes is part of the requirement",
        body: [
          "Two placements can both be defensible for the same requirement. " +
          "What separates them is how fast the thing changes against how fast " +
          "somebody else releases."
        ]
      }
    },

    /* S6 THE CHALLENGE -------------------------------------------------------- */
    {
      signal: null,
      title: "Three more, and no hints",
      place: {},
      offer: ["req-sla", "req-dedupe", "req-analytics"],
      showRelease: true,
      collect: true,
      body: [
        "Three more requirements for the same platform. Same three zones, " +
        "same four facts on each card.",
        "1. Place all three. 2. Move any that is not marked Defensible. " +
        "3. Press each placed card and read what its placement costs. Run " +
        "the release whenever you like."
      ],
      tasks: [
        {
          id: "task-ch-place",
          kind: "placedAll",
          text: "Place all three requirements.",
          done: {
            cue: "All three placed",
            body: ["Now check each card. Move any that is not marked " +
              "Defensible."]
          }
        },
        {
          id: "task-ch-sound",
          kind: "allSound",
          text: "Get every one to a place marked Defensible.",
          done: {
            cue: "Three requirements, three different answers",
            body: [
              "One the platform already ships. One its own subject with a " +
              "published way in. One whose subject is mostly held by other " +
              "systems altogether.",
              "The same platform, the same three zones, and the facts on the " +
              "card decided each one."
            ]
          }
        },
        {
          id: "task-ch-read",
          kind: "readAll",
          text: "Press each placed card and read its cost.",
          done: {
            cue: "Each one, read as a consequence",
            body: [
              "This one the vendor keeps working, this one you re-test twice " +
              "a year, this one you own outright."
            ]
          }
        }
      ],
      principle: {
        cue: "Shipped, extension point, subject, clock",
        body: [
          "Four questions, in that order. The last two are the ones most " +
          "often skipped."
        ]
      }
    },

    /* S7 RECAP ----------------------------------------------------------------- */
    {
      signal: null,
      title: "Can be built inside, should be built inside",
      recap: true,
      retrieval: true,
      ownWork: true,
      collect: true,
      place: {},
      offer: [],
      body: [
        "That is the end of the activity. This step lists the four questions " +
        "to ask of anything a platform is asked to do, and four things this " +
        "does not settle.",
        "Your note is ready under Take this away, at the bottom of the page. " +
        "The four quick checks and the three lines about a platform of your " +
        "own are optional; the lines go into the note if you write them."
      ],
      closing: [
        "Does the platform ship it? Is there a published way in? Is the " +
        "subject the platform's own? Does it change faster than the platform " +
        "is released?"
      ]
    }
  ],

  /* --- the recap -------------------------------------------------------------- */

  recap: {
    askTitle: "Ask this of anything a platform is asked to do",
    askLines: [
      "Does the platform already do this in its own settings, or does " +
        "somebody have to write something?",
      "Is there a published extension point that reaches it, and what does " +
        "the vendor promise about that point?",
      "Is the subject the platform's own, or is most of it held by other " +
        "systems?",
      "How often does the requirement change, against how often the platform " +
        "is released?"
    ],
    limitsTitle: "What this does not settle",
    limitLines: [
      "What any real product can do. The four facts are stated here; in " +
        "practice you get them from the vendor's documentation and from " +
        "trying it.",
      "What it costs. Licences, seats, integration effort and the people to " +
        "run an external service are all absent, and all of them move a " +
        "borderline case.",
      "Whether the vendor keeps its word about an extension point. One that " +
        "changes without notice is a supplier problem, not an architecture " +
        "one.",
      "What leaving would cost. How much of this platform you could walk away " +
        "from, and how, is a different subject."
    ]
  },

  /* --- the retrieval check ------------------------------------------------------ */

  retrieval: {
    title: "Four quick checks",
    lead: "Nothing is counted. Pick one and read why.",
    progress: function (done, total) {
      return done + " of " + total + " answered.";
    },
    items: [
      {
        id: "ret-seam",
        text: "A requirement is the platform's own subject and there is no " +
          "published extension point for it. What is building it inside?",
        options: [
          {
            id: "ret-seam-a",
            text: "An extension, because it is the platform's subject.",
            why: "The subject decides where it belongs. What makes it an " +
              "extension is a place the vendor published, and there is not one."
          },
          {
            id: "ret-seam-b",
            fits: true,
            text: "Customisation of what the vendor owns.",
            why: "There is nothing published to build in, so the change has " +
              "to be made in the vendor's own product. The next release " +
              "decides how long it lasts."
          },
          {
            id: "ret-seam-c",
            text: "Fine, as long as it is documented internally.",
            why: "Documenting it tells your own people. It does not tell the " +
              "vendor, and the vendor is the one shipping the release."
          }
        ]
      },
      {
        id: "ret-outside",
        text: "The platform ships a working approvals feature. A team builds " +
          "approvals in a service of its own instead. What is that?",
        options: [
          {
            id: "ret-outside-a",
            fits: true,
            text: "Paying for the same thing twice, and keeping two answers " +
              "in step.",
            why: "Outside the boundary is not automatically safer. Rebuilding " +
              "what you already bought buys an integration and a second copy " +
              "of the truth."
          },
          {
            id: "ret-outside-b",
            text: "Sound: it is outside the vendor's release calendar.",
            why: "It is outside the calendar, and it is also outside a " +
              "feature the vendor maintains for you at no extra effort."
          },
          {
            id: "ret-outside-c",
            text: "Customisation, because it changes how the platform works.",
            why: "Nothing in the vendor's product was changed. The fault here " +
              "is duplication, which is a different fault with different costs."
          }
        ]
      },
      {
        id: "ret-clock",
        text: "A rule is the platform's subject, an extension point reaches " +
          "it, and it is rewritten most weeks. The platform is released " +
          "twice a year. Where does it belong?",
        options: [
          {
            id: "ret-clock-a",
            text: "Extend: the extension point exists, so use it.",
            why: "It works. Every rewrite then waits for a release window, " +
              "which is fifty weeks of waiting a year."
          },
          {
            id: "ret-clock-b",
            text: "Configure: a rule that changes often should be a setting.",
            why: "It would be, if the platform shipped a setting for it. It " +
              "does not, so there is nothing to configure."
          },
          {
            id: "ret-clock-c",
            fits: true,
            text: "Externalise: its clock is not the platform's clock.",
            why: "The integration and the copied data are a real cost, and " +
              "they buy something real: the rule changes when the business " +
              "changes it."
          }
        ]
      },
      {
        id: "ret-support",
        text: "What does a published extension point actually promise you?",
        options: [
          {
            id: "ret-support-a",
            text: "That your code will keep working across releases.",
            why: "It promises less than that. Your code still has to be " +
              "re-tested; what you get is notice of what changed."
          },
          {
            id: "ret-support-b",
            fits: true,
            text: "That the vendor knows it exists, tests it, and says what " +
              "changed.",
            why: "That is the whole of the promise, and it is what turns a " +
              "release from a discovery into a task on a list."
          },
          {
            id: "ret-support-c",
            text: "That the vendor will fix your code if it breaks.",
            why: "Support reaches the extension point. What you wrote behind " +
              "it stays yours to fix."
          }
        ]
      }
    ],
    fits: "Fits",
    rejected: "Does not follow"
  },

  /* --- what the learner decided --------------------------------------------------- */

  found: {
    title: "Requirements you have placed",
    lead: "Every requirement you placed and then pressed to read. These go " +
      "into the note.",
    line: function (name, zone, verdict, release) {
      return name + " → " + zone + " — " + verdict + " — " + release;
    },
    releaseUnknown: "release not run"
  },

  /* --- the learner's own requirement ------------------------------------------------ */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Optional. Three lines about a platform you run. They go into the " +
      "note as you type them; nothing here is checked.",
    fields: [
      { id: "platform", label: "A bought platform your organisation runs" },
      { id: "requirement", label: "Something it has been asked to do" },
      { id: "where", label: "Where that belongs, and what the next release does to it" }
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
        return "Nothing of your own is in the note. The requirements you " +
          "placed still are.";
      }
      return done === 1
        ? "One line of yours is in the note below."
        : done + " lines of yours are in the note below.";
    },
    note:
      "Kept in this page and nowhere else. Nothing is sent anywhere, and " +
      "Start again clears it."
  },

  /* --- announcements ---------------------------------------------------------------- */

  announce: {
    ready: "Ready. Three zones, and nothing placed in any of them.",
    selectedRequirement: function (name, what) { return name + ". " + what; },
    selectedZone: function (name, side) { return name + ". " + side; },
    taskDone: function (cue, reason) { return cue + ". " + reason; },
    stateDone: "Everything on this step is done.",
    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact ------------------------------------------------------------------ */

  artefactLeadPending: "Ready at step 7, once you have worked through the " +
    "steps above.",
  artefactLead:
    "A note recording every requirement you placed, where you put it and what " +
    "the next release does to it. Fill in the three lines above and they go " +
    "in too.",
  artefactNotReady:
    "Work through to step 7 first. The note records the requirements you " +
    "placed and what each placement costs.",
  artefactHeading: "Inside, on an extension point, or outside",
  artefactIntro:
    "Where each requirement of a bought platform belongs, judged from what " +
    "the platform ships, what it publishes a way into, whose subject it is, " +
    "and how fast it changes.",
  artefactFoundHeading: "Requirements I placed",
  artefactAskHeading: "What to ask of anything a platform is asked to do",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "A platform of my own",
  artefactNothingPlaced:
    "No requirement was placed and read, so there is nothing to record here.",
  artefactNote:
    "The platform this came from is an invented example, simplified: one " +
    "product, three zones and no product names. Cost, licensing and exit are " +
    "absent, and nothing in this note is advice about any real product."
};
