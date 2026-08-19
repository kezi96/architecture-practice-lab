/* =========================================================================
   Redraw the boundary — learner copy and case data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THIS IS A SYSTEM BOUNDARY, NOT A TRUST BOUNDARY. The word is used in two
   domains in this product and means two different things. Identity and
   Security draws a boundary between zones that do and do not trust each
   other. This draws the line around what a system is responsible for. A
   learner who arrives here from Draw the boundary is told so, on the page,
   in the brief.

   THE SUBJECT is moving a responsibility. Follow one order teaches what a
   responsibility is; Who owns the work? teaches which system holds each one.
   This is the third step: an estate where the lines are in the wrong place,
   six proposals for moving one, and the consequence of each — because a
   responsibility never moves on its own. It brings its data, its callers and
   its incidents with it.

   WHAT MAKES IT ADVANCED
     * Every proposal is defensible, and every one costs something.
     * Three of the six have more than one reading, and the second reading is
       usually the one that turns out to matter.
     * Nothing is scaffolded: no hints, and the consequence names a knock-on
       effect the learner was not told to look for.
     * It requires Who owns the work? — the estate's current owners are
       assumed rather than restated.
     * The closing question is not which proposal is right but which one you
       would do first, which is a different question and the harder one.

   THE ESTATE IS Contoso Retail, the same one as Follow one order and Who
   owns the work?. It is not embedded here, because every system is named in
   a quoted proposal rather than looked up, and a learner arriving from those
   activities recognises them by name. Every ownership statement is a fact
   about that estate and about nothing else.
   ========================================================================= */

/* The systems are named in the proposals themselves, because each proposal
   is somebody speaking and people do not quote identifiers. They are Contoso
   Retail's, and a learner who did Who owns the work? is moving
   responsibilities between systems whose current owners they established
   there. */

/* Both are the argument of this activity: every kind of consequence is met,
   and the six proposals do not all fail for the same reason. */
var SCENARIO_RULES = {
  minDistinctFits: 4,
  exerciseAllPatterns: true
};

var COPY = {

  title: "Redraw the boundary",

  lead:
    "Six proposals to move one responsibility from one system to another. " +
    "None of them is wrong. All of them cost something you were not told about.",

  scenarioBadge: "Contoso Retail — a fictional estate",

  boundaryNote:
    "A system boundary, not a trust boundary. This is the line around what a " +
    "system is responsible for. The one between zones that do and do not " +
    "trust each other belongs to Identity and Security.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "say what a responsibility brings with it when it moves;",
      "find the caller nobody mentioned who depended on the old line;",
      "tell a boundary problem from a data problem that looks like one;",
      "choose which change to make first, and defend the order."
    ]
  },

  gate: {
    legend:
      "Six proposals to move a responsibility between systems. How many do " +
      "you expect to be straightforward?",
    options: [
      { value: "most", label: "Most — moving work between systems is routine" },
      { value: "some", label: "Two or three" },
      { value: "none", label: "None of them — something always comes with it" }
    ],
    error: "Choose one to open the estate.",
    submit: "Record my answer and open the estate",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. All three are defensible before you have read a " +
      "single proposal."
  },

  brief: {
    title: "Where the lines are today",
    body: [
      "Contoso Retail's estate has grown rather than been designed. Several " +
      "responsibilities are held by systems that acquired them because they " +
      "were there, not because they were the right home.",
      "Six proposals to move one have been put forward, each by somebody " +
      "with a real problem. For each one, say what the main consequence of " +
      "making the move would be.",
      "You are not being asked whether the move is a good idea. You are " +
      "being asked what comes with it."
    ]
  },

  workspaceLead:
    "Read each proposal and choose what its main consequence would be. The " +
    "consequence is not an objection: several of these moves are worth " +
    "making, and knowing what they drag along is how you cost them.",

  progress: function (step, total) {
    return "Proposal " + step + " of " + total + ".";
  },

  chooseLegend: "What is the main consequence of making this move?",
  sourceLabel: "Proposed by",
  continueLabel: "Next proposal",
  finishLabel: "See what the six have in common",
  resetMessage:
    "The boundary is back where it started and your own answer is cleared.",

  patterns: [
    {
      id: "pat-data-follows",
      name: "The data has to move with it",
      what: "The work cannot be done without data the old system holds.",
      forWhat:
        "A move that turns into a data migration, and a period when two " +
        "systems hold the same thing."
    },
    {
      id: "pat-callers-break",
      name: "Somebody was already calling the old owner",
      what: "An interface exists that nobody mentioned, and it points at the " +
        "system losing the work.",
      forWhat:
        "A move that is not finished until every caller has been found and " +
        "changed."
    },
    {
      id: "pat-availability",
      name: "Something now stops when a different system does",
      what: "The work moves into a system with a different failure " +
        "behaviour.",
      forWhat:
        "A move that changes what is unavailable during an outage, and for " +
        "whom."
    },
    {
      id: "pat-not-boundary",
      name: "It is not a boundary problem",
      what: "The complaint is real and moving the work would not fix it.",
      forWhat:
        "A problem about freshness, quality or process that a new line would " +
        "leave exactly where it is."
    }
  ],

  requirements: [

    {
      id: "req-notify-status",
      statement:
        "The notification service should decide when an order status " +
        "message is sent, instead of being told to send one. Today it sends " +
        "whatever it is asked to send, and messages go out in the wrong order.",
      source: "The customer services lead",
      choices: ["pat-not-boundary", "pat-data-follows", "pat-availability",
        "pat-callers-break"],
      fits: ["pat-not-boundary"],
      onFit: {
        cue: "Moving the line would not fix this",
        body: [
          "Messages arriving in the wrong order is a problem about ordering " +
          "and timing, not about which system decides. A notification " +
          "service that chose for itself would choose in whatever order it " +
          "learned things.",
          "The line is in a defensible place. What is wrong is upstream of " +
          "it, and moving a responsibility to fix a symptom leaves the cause " +
          "and adds a migration.",
          "This is the most common way an estate acquires a boundary nobody " +
          "can justify."
        ]
      },
      onMiss: {
        "pat-data-follows": {
          cue: "It would, and that is not the main thing",
          body: [
            "Deciding when to send would need the notification service to " +
            "know more about an order than it does today, so yes, something " +
            "would follow it.",
            "That cost is only worth paying if the move fixes the complaint. " +
            "It does not: ordering is decided by what it is told and when, " +
            "not by who decides."
          ]
        },
        "pat-callers-break": {
          cue: "Nobody calls it",
          body: [
            "The notification service is called; it calls almost nothing and " +
            "nothing depends on it deciding anything.",
            "It is the one system in this estate where this consequence does " +
            "not arise, which is worth noticing on its own."
          ]
        },
        "pat-availability": {
          cue: "Not materially",
          body: [
            "Both systems would have to be available for a message to be " +
            "sent either way."
          ]
        }
      }
    },

    {
      id: "req-erp-customer",
      statement:
        "Finance and inventory should stop holding its own customer record " +
        "and read the customer platform's instead. Two records for one " +
        "customer is causing reconciliation work every month.",
      source: "The finance controller",
      choices: ["pat-availability", "pat-callers-break", "pat-data-follows",
        "pat-not-boundary"],
      fits: ["pat-data-follows", "pat-availability"],
      onFit: {
        cue: "Two consequences, and the second is the one people forget",
        body: [
          "The data has to move: a billing record is not the same shape as a " +
          "contact record, and the fields finance needs and marketing does " +
          "not have to go somewhere.",
          "And something now stops when a different system does. Today " +
          "finance can raise an invoice with the customer platform " +
          "unavailable. After the move it cannot, and nobody asked whether " +
          "that is acceptable.",
          "The reconciliation work is real and the move is defensible. What " +
          "it buys and what it costs are in different columns of the same " +
          "sheet."
        ]
      },
      onMiss: {
        "pat-not-boundary": {
          cue: "This one is a boundary problem",
          body: [
            "Two systems holding their own version of the same thing is " +
            "exactly what a badly placed line looks like.",
            "It is worth asking whether they hold the SAME thing — a billing " +
            "record and a contact record are not identical — but the " +
            "duplication is real."
          ]
        },
        "pat-callers-break": {
          cue: "Less than you would expect",
          body: [
            "Finance's customer record is read inside finance. It is not an " +
            "interface anybody else uses.",
            "The bigger risk here is what finance loses access to, not what " +
            "loses access to finance."
          ]
        }
      }
    },

    {
      id: "req-web-stock",
      statement:
        "The customer website should read the stock position from warehouse " +
        "management directly, instead of the order service holding a copy. " +
        "The copy is sometimes hours out of date.",
      source: "The trading manager",
      choices: ["pat-callers-break", "pat-availability", "pat-not-boundary",
        "pat-data-follows"],
      fits: ["pat-availability"],
      onFit: {
        cue: "Checkout now stops when the warehouse does",
        body: [
          "Today the website reads a copy the order service holds, and it " +
          "answers whether or not the warehouse is available. After the move " +
          "it does not.",
          "The warehouse has a maintenance window every Sunday night. That " +
          "was invisible to checkout and is now on its critical path.",
          "The stale figure is a real complaint. Whether it is worth a " +
          "weekly outage is a decision somebody has to make deliberately, " +
          "and this proposal makes it by accident."
        ]
      },
      onMiss: {
        "pat-data-follows": {
          cue: "Nothing moves",
          body: [
            "The warehouse already holds the stock position. Nothing " +
            "migrates; the website simply asks a different system.",
            "That is what makes this proposal look cheap, and why the " +
            "availability consequence is missed."
          ]
        },
        "pat-not-boundary": {
          cue: "Worth arguing, and it is a boundary question",
          body: [
            "You could say the real problem is the freshness of the copy, " +
            "which is a data question rather than a boundary one.",
            "The proposal is still a boundary change: it moves the " +
            "responsibility for answering a question from one system to " +
            "another. Both readings lead to the same next step, which is to " +
            "ask how old the copy is allowed to be."
          ]
        },
        "pat-callers-break": {
          cue: "Not here",
          body: [
            "The order service would stop being asked for something. Nothing " +
            "that was working stops working, which is unusual on this board."
          ]
        }
      }
    },

    {
      id: "req-orders-invoice",
      statement:
        "The order service should raise the invoice, instead of handing the " +
        "order to finance and waiting for finance to do it overnight. " +
        "Customers ask for an invoice before finance has produced one.",
      source: "The head of customer operations",
      choices: ["pat-data-follows", "pat-not-boundary", "pat-callers-break",
        "pat-availability"],
      fits: ["pat-data-follows", "pat-callers-break"],
      onFit: {
        cue: "Two consequences, and both are substantial",
        body: [
          "The data follows: an invoice needs tax treatment, credit terms and " +
          "a ledger account, none of which the order service holds and all " +
          "of which finance is authoritative for.",
          "And somebody was already calling: reporting extracts invoices " +
          "from finance nightly, and the reorder forecast reads what finance " +
          "produces. Both would be reading a system that no longer creates " +
          "what they want.",
          "The complaint is genuine. This is the proposal on the board most " +
          "likely to be a year of work presented as a boundary change."
        ]
      },
      onMiss: {
        "pat-not-boundary": {
          cue: "It is a boundary question, and a large one",
          body: [
            "Who raises the invoice is exactly a question about where the " +
            "line is.",
            "It is worth asking whether the complaint — customers waiting " +
            "overnight — needs the invoice moved or needs something shown " +
            "sooner. Those are different projects."
          ]
        },
        "pat-availability": {
          cue: "Real, and not the main thing",
          body: [
            "Invoicing would stop depending on the overnight batch, which " +
            "improves availability rather than harming it.",
            "The cost here is not what stops. It is everything that has to " +
            "move and everybody who has to be found."
          ]
        }
      }
    },

    {
      id: "req-legacy-forecast",
      statement:
        "The reorder forecast should move out of stock forecasting and into " +
        "finance and inventory, which already holds the stock values. " +
        "Nobody left can change the forecasting system.",
      source: "The supply chain manager",
      choices: ["pat-not-boundary", "pat-callers-break", "pat-data-follows",
        "pat-availability"],
      fits: ["pat-callers-break"],
      onFit: {
        cue: "Somebody is already reading the old owner",
        body: [
          "Reporting reads the forecast from stock forecasting, and so does " +
          "the buying team's spreadsheet. Neither appears in the proposal.",
          "The move is sound: an unmaintainable system holding a business " +
          "capability is exactly a line in the wrong place. It is not " +
          "finished when the forecast is produced elsewhere; it is finished " +
          "when everything reading the old one has been found and changed.",
          "That second half is where this kind of work usually stops, and it " +
          "leaves an estate with two forecasts."
        ]
      },
      onMiss: {
        "pat-data-follows": {
          cue: "Some, and less than you would think",
          body: [
            "Finance already holds the stock movements the forecast is built " +
            "from. What has to move is the calculation, not the data.",
            "That is what makes this proposal genuinely attractive."
          ]
        },
        "pat-availability": {
          cue: "It improves",
          body: [
            "A nightly file into a system nobody maintains is replaced by a " +
            "calculation inside a system that is supported.",
            "Very little on this board makes availability better. This is " +
            "the one that does."
          ]
        },
        "pat-not-boundary": {
          cue: "This one is a boundary problem",
          body: [
            "A capability living in a system nobody can change is the " +
            "clearest case for redrawing a line that there is."
          ]
        }
      }
    },

    {
      id: "req-crm-orders",
      statement:
        "The customer platform should hold order history, so that an agent " +
        "can see everything about a customer in one place instead of " +
        "switching systems.",
      source: "The service desk manager",
      choices: ["pat-availability", "pat-data-follows", "pat-not-boundary",
        "pat-callers-break"],
      fits: ["pat-data-follows", "pat-not-boundary"],
      onFit: {
        cue: "Two readings, and they lead to different projects",
        body: [
          "As a data consequence: every order ever placed would have to be " +
          "copied into a vendor's product, kept in step, and paid for by " +
          "the record.",
          "As not a boundary problem: the agent's complaint is about " +
          "switching screens. Showing the order history in the customer " +
          "platform is not the same as the customer platform owning it, and " +
          "only one of those requires a migration.",
          "This is the distinction the whole activity turns on. Seeing " +
          "something in one place and owning it are different, and " +
          "conflating them is how estates acquire copies nobody can " +
          "reconcile."
        ]
      },
      onMiss: {
        "pat-callers-break": {
          cue: "Everything still calls the order service",
          body: [
            "The order service would keep the order and keep answering for " +
            "it. Nothing that reads it today would notice.",
            "That is a hint about the better version of this proposal."
          ]
        },
        "pat-availability": {
          cue: "Not the main thing",
          body: [
            "A copy in the customer platform would in fact be readable when " +
            "the order service is down, which is an argument for it that " +
            "nobody has made.",
            "It comes with the copy being as old as its last refresh, which " +
            "is the cost of that argument."
          ]
        }
      }
    }
  ],

  debrief: {
    title: "What the six have in common",
    sections: [
      {
        heading: "A responsibility never moves on its own",
        body: [
          "Every proposal on this board brought something with it: data that " +
          "had to migrate, a caller nobody had listed, or a failure " +
          "behaviour that changed for somebody who was not in the room.",
          "None of that makes any of them wrong. It makes the cost of each " +
          "one bigger than the sentence that proposed it, which is the only " +
          "thing worth taking away."
        ]
      },
      {
        heading: "Two of the six were not boundary problems",
        body: [
          "Messages in the wrong order is a timing problem. An agent " +
          "switching screens is a presentation problem, and it has a version " +
          "that needs no migration at all.",
          "Both had a boundary change proposed as the fix, by somebody with a " +
          "real complaint. Recognising that early is worth more than any of " +
          "the moves on this board."
        ]
      },
      {
        heading: "The order matters more than the answers",
        body: [
          "Moving the reorder forecast out of an unmaintainable system makes " +
          "the estate better and makes availability better. Moving invoicing " +
          "is a year of work.",
          "Both are defensible. Doing the second first, with a fixed date " +
          "somewhere behind it, is how an estate ends up half-migrated in " +
          "two places at once."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Each proposal is judged on its main consequence, and every one of " +
        "them has others. A real assessment lists all of them and prices " +
        "each.",
        "Nothing here sequences the work, costs it, or says how it would be " +
        "released into an estate that cannot stop. Sequencing change is the " +
        "Architecture Studio at the end of the guided pathway.",
        "This is a system boundary. The boundary between zones that do and " +
        "do not trust each other is a different subject with the same name, " +
        "and it belongs to Identity and Security.",
        "Every fact about who owns what is a fact about Contoso Retail. " +
        "Another organisation running the same products may have drawn every " +
        "one of these lines differently and be right.",
        "Nobody in this activity is defending the current line. In practice " +
        "the team that holds a responsibility usually is, and that is the " +
        "part of the work this cannot rehearse."
      ]
    }
  },

  announce: {
    opened: "The estate is open. Six proposals, one at a time.",
    filed: function (cue) { return cue + "."; },
    finished:
      "All six read. What they have in common is below, and your note is " +
      "ready."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once you have read all six proposals.",
  artefactLead:
    "An assessment of six proposed boundary changes, with the consequence " +
    "you identified for each and any second consequence the activity also " +
    "accepts.",
  artefactNotReady:
    "Read all six proposals first. The note records the consequences you " +
    "identified.",
  artefactHeading: "Boundary change assessment — Contoso Retail",
  artefactTableHead: "| Proposal | Main consequence | Also true |",
  artefactPrediction: function (label) {
    return "Before reading them, I expected: " + label.toLowerCase() + ".";
  },
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "Every move needs the list of callers found before it is costed.",
    "Every move that changes what stops needs somebody to accept that.",
    "Do the one that makes the estate simpler first, whatever is loudest."
  ],
  sortedEmpty: "Nothing assessed yet. Each proposal appears here as you read it.",
  artefactNote:
    "An assessment of six invented proposals against one fictional estate, " +
    "in one twenty-five-minute exercise. Each is judged on its main " +
    "consequence only, nothing is costed, and nothing is sequenced."
};
