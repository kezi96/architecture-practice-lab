/* =========================================================================
   Draw what you found — learner copy and the two estates

   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that an architecture view is a set of claims, and that
   what a claim IS depends on where it came from rather than on how sure the
   person saying it sounded.

   THE ONE COMPUTED THING. No card declares whether it is a fact. Each one
   declares where the claim came from, and what it is falls out of that:

       checked      somebody can open the thing it came from today   → fact
       remembered   somebody said so, and nobody looked              → assumption
       chosen       somebody decided it; it is not true yet          → decision
       unknown      nobody could answer it                           → open question

   The view is computed from the cards the learner has filed, and from where
   they filed them. A connection appears only when a card supports it, and it
   is drawn in the notation of the bin the LEARNER put that card in — so
   filing a remembered claim as a fact really does draw a solid line, and the
   panel says which source will not hold it up.

   THE GUARDRAILS THIS COPY KEEPS
     * an assumption is not a mistake — it is a claim that has to be visible;
     * a fact that belongs in the note rather than on the diagram is on the
       board, so "everything true goes on the picture" can be shown failing;
     * a decision is drawn as decided and not built, never as a connection
       that exists;
     * an open question is annotated, never quietly left off;
     * no modelling notation is taught: three line styles and a marker, all
       named in words on the view itself.

   THE ESTATES ARE INVENTED. Every system, source and claim is written for
   this activity.
   ========================================================================= */

var VIEW_RULES = {
  /* A checked claim that puts nothing on the diagram, so the minimum-elements
     lesson can be shown rather than asserted. */
  requireConstraintCard: true,
  /* A claim nobody could answer, so uncertainty is annotated rather than
     described. */
  requireOpenCard: true,
  /* A second estate the learner works with no worked example and no hint. */
  requireSecondEstate: true
};

var COPY = {

  /* --- the board ---------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `evidence-view` board. */
  board: {

    /* The four bins. `open` is offered only from the state that introduces
       it, so nothing on screen promises an action that is not available. */
    bins: [
      {
        id: "bin-fact",
        name: "Fact",
        what: "Somebody can open the source today and see it.",
        origin: "checked"
      },
      {
        id: "bin-assumption",
        name: "Assumption",
        what: "Somebody said so. Nobody has looked.",
        origin: "remembered"
      },
      {
        id: "bin-decision",
        name: "Decision",
        what: "Somebody chose it. It is not true yet.",
        origin: "chosen"
      },
      {
        id: "bin-open",
        name: "Open question",
        what: "Nobody could answer it.",
        origin: "unknown"
      }
    ],

    estates: [

      /* A. The worked and practised estate. */
      {
        id: "est-orders",
        name: "The order estate",
        question: "How does an order reach the warehouse, and where does the " +
          "reporting database get its figures?",
        nodes: [
          {
            id: "node-portal",
            name: "Customer portal",
            what: "The site a customer orders from.",
            col: 0,
            row: 0
          },
          {
            id: "node-payments",
            name: "Payment provider",
            what: "External. Authorises the card.",
            col: 1,
            row: 0
          },
          {
            id: "node-orders",
            name: "Order service",
            what: "Takes the order and despatches it.",
            col: 0,
            row: 1
          },
          {
            id: "node-warehouse",
            name: "Warehouse system",
            what: "Picks and ships the goods.",
            col: 1,
            row: 1
          },
          {
            id: "node-reporting",
            name: "Reporting database",
            what: "What the weekly figures are run from.",
            col: 0,
            row: 2
          }
        ],
        edges: [
          { id: "edge-portal-orders", from: "node-portal", to: "node-orders" },
          { id: "edge-orders-payments", from: "node-orders",
            to: "node-payments" },
          { id: "edge-orders-warehouse", from: "node-orders",
            to: "node-warehouse" },
          { id: "edge-warehouse-reporting", from: "node-warehouse",
            to: "node-reporting" },
          { id: "edge-portal-payments", from: "node-portal",
            to: "node-payments" },
          { id: "edge-orders-reporting", from: "node-orders",
            to: "node-reporting" }
        ],
        cards: [
          {
            id: "card-portal",
            claim: "The customer portal calls the order service over HTTPS.",
            source: "The portal's API client configuration, in the " +
              "repository. Anybody on the team can open it now.",
            origin: "checked",
            supports: "edge-portal-orders",
            detail: "HTTPS, synchronous"
          },
          {
            id: "card-reporting",
            claim: "The warehouse system loads the reporting database " +
              "overnight.",
            source: "The reporting analyst says the figures are always a day " +
              "behind. Nobody has opened the job that does it.",
            origin: "remembered",
            supports: "edge-warehouse-reporting",
            detail: "Overnight load"
          },
          {
            id: "card-payments",
            claim: "The order service sends an authorisation request to the " +
              "payment provider and waits for the answer.",
            source: "One request trace captured this morning, with the " +
              "response on it.",
            origin: "checked",
            supports: "edge-orders-payments",
            detail: "REST, synchronous"
          },
          {
            id: "card-warehouse",
            claim: "The order service puts a despatch message on a queue the " +
              "warehouse system reads.",
            source: "The queue's configuration, and a message read off it " +
              "while somebody placed a test order.",
            origin: "checked",
            supports: "edge-orders-warehouse",
            detail: "Queue, asynchronous"
          },
          {
            id: "card-contract",
            claim: "Card numbers must not be stored in any system your " +
              "organisation runs.",
            source: "The signed contract with the payment provider, clause " +
              "8.3.",
            origin: "checked",
            supports: null,
            detail: null
          },
          {
            id: "card-direct",
            claim: "The customer portal sends the card details straight to " +
              "the payment provider.",
            source: "A diagram on the wiki, last edited in 2022, with no " +
              "author. Nobody at the workshop could say whether it is still " +
              "true.",
            origin: "unknown",
            supports: "edge-portal-payments",
            detail: "Not known"
          },
          {
            id: "card-decision",
            claim: "The reporting database will be fed from the order " +
              "service's despatch events, and the overnight load will be " +
              "retired.",
            source: "Agreed at the architecture review on 14 May and written " +
              "in the decision log. Nothing has been built.",
            origin: "chosen",
            supports: "edge-orders-reporting",
            detail: "Despatch events"
          }
        ]
      },

      /* B. The challenge. Four notes, no worked example and no hint. */
      {
        id: "est-people",
        name: "The people estate",
        question: "How do people sign in to the HR system, and how does the " +
          "payroll bureau get paid data?",
        nodes: [
          {
            id: "node-hr",
            name: "HR system",
            what: "Holds the employee records.",
            col: 0,
            row: 0
          },
          {
            id: "node-identity",
            name: "Identity provider",
            what: "Signs people in across the organisation.",
            col: 1,
            row: 0
          },
          {
            id: "node-payroll",
            name: "Payroll bureau",
            what: "External. Runs the monthly payroll.",
            col: 1,
            row: 1
          }
        ],
        edges: [
          { id: "edge-hr-identity", from: "node-hr", to: "node-identity" },
          { id: "edge-hr-payroll", from: "node-hr", to: "node-payroll" },
          { id: "edge-payroll-identity", from: "node-payroll",
            to: "node-identity" }
        ],
        cards: [
          {
            id: "card-b-sso",
            claim: "People sign in to the HR system through the identity " +
              "provider.",
            source: "The identity provider's metadata is in the HR system's " +
              "configuration, and one sign-in was followed end to end.",
            origin: "checked",
            supports: "edge-hr-identity",
            detail: "SAML, browser redirect"
          },
          {
            id: "card-b-payroll",
            claim: "The HR system sends a pay file to the payroll bureau " +
              "each month.",
            source: "The payroll manager described it at the workshop. " +
              "Nobody has seen the transfer or found the job that runs it.",
            origin: "remembered",
            supports: "edge-hr-payroll",
            detail: "Monthly file"
          },
          {
            id: "card-b-decision",
            claim: "The payroll bureau will sign in through the identity " +
              "provider instead of using the shared account.",
            source: "Agreed at the security review and written in the " +
              "decision log. The shared account is still in use.",
            origin: "chosen",
            supports: "edge-payroll-identity",
            detail: "Named accounts"
          },
          {
            id: "card-b-size",
            claim: "The payroll bureau rejects any file larger than 50 MB.",
            source: "The bureau's transfer specification, section 4.",
            origin: "checked",
            supports: null,
            detail: null
          }
        ]
      }
    ]
  },

  title: "Draw what you found",

  lead:
    "You have finished a week of discovery and you have a pile of notes. " +
    "Some of it somebody checked, some of it somebody remembered, some of it " +
    "is a decision nobody has built yet, and one thing nobody could answer. " +
    "Turn that into one small architecture view that says which is which.",

  objectives: {
    title: "By the end of this activity",
    lead: "You will be able to:",
    items: [
      "Tell a fact from an assumption by where the claim came from, not by " +
        "how certain it sounded.",
      "Tell a decision from both of them, and draw it as decided rather than " +
        "as built.",
      "Put only the elements the question needs on a view, and keep a true " +
        "fact off it when it belongs in the note instead.",
      "Annotate what nobody could answer, rather than leaving it off or " +
        "guessing.",
      "Export a small architecture view with its assumptions, its open " +
        "questions and one recorded decision beside it."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the board's own words --------------------------------------------- */

  view: {
    title: "The view",
    note: "Invented estate. Every system, source and claim here is written " +
      "for this activity.",
    questionLabel: "The question this view answers",

    empty: "Nothing is on the view yet. A connection appears when a card " +
      "supports it.",
    claimsTitle: "The view, as claims",
    claimsLead: "Every line above, in words. This is what the view actually " +
      "says.",
    claimLine: function (from, to, detail, status) {
      return from + " → " + to + ". " + detail + ". " + status + ".";
    },
    nodeOnly: function (name) { return name + ", drawn and nothing claimed."; },

    trayTitle: "Notes from the week",
    trayLead: "Each one says where it came from. That is what decides which " +
      "bin it goes in.",
    trayEmpty: "Every note on this estate has been filed.",

    fileIn: "File this in",
    moveTo: "Move it to",
    notFiled: "Not filed",
    sourceLabel: "Where it came from",

    offTheView: "Filed, and nothing on the view",
    supportsLabel: "Puts on the view",
    supportsNothing: "Nothing. It belongs in the note beside the view.",

    binHolds: function (count) {
      return count === 1 ? "1 note" : count + " notes";
    },
    binEmpty: "Nothing filed here yet"
  },

  statuses: {
    fact: "Fact",
    assumption: "Assumption",
    decision: "Decided, not built",
    open: "Not known"
  },

  statusWhy: {
    fact: "Drawn solid. Somebody can open the source and see it.",
    assumption: "Drawn dashed and labelled. It may well be right; nobody " +
      "has looked.",
    decision: "Drawn as agreed and not built. It is a plan, not a " +
      "connection that carries anything today.",
    open: "Drawn as a question. The view says out loud that nobody knows, " +
      "which is more use than a confident line or a gap."
  },

  /* Why a filing does not hold, worked out from where the claim came from
     and where it was put. Nothing is authored against a card. */
  mismatch: {
    checked: {
      assumption: "That source can be opened today. Filing it as an " +
        "assumption throws away work somebody already did.",
      decision: "Nobody chose this. It is how the system behaves now, and " +
        "somebody checked it.",
      open: "Somebody has already answered it. It is not open; it is " +
        "checked."
    },
    remembered: {
      fact: "Nobody has looked at the thing itself. A solid line here says " +
        "the source can be opened, and it cannot.",
      decision: "Nobody chose this either. Somebody is describing how they " +
        "think the system behaves.",
      open: "Somebody did answer it. What is missing is anybody checking " +
        "the answer."
    },
    chosen: {
      fact: "This has not been built. A solid line would say the connection " +
        "carries something today, and nothing does.",
      assumption: "Nobody is guessing. It was agreed and written down; it " +
        "just does not exist yet.",
      open: "It is not an open question. The question was settled and the " +
        "answer is in the decision log."
    },
    unknown: {
      fact: "The only source is an unattributed drawing three years old, " +
        "and the people who would know said they do not.",
      assumption: "An assumption is somebody's answer that nobody checked. " +
        "Here there is no answer at all.",
      decision: "Nobody has decided anything about this. It is a gap in " +
        "what is known."
    }
  },

  readout: {
    title: "Selected",
    empty: "Select a note, a bin, a system or a connection to read it here.",

    cardClaim: "The claim",
    cardSource: "Where it came from",
    cardFiled: "Filed as",
    cardSupports: "Puts on the view",
    cardStatus: "Drawn as",

    binName: "Bin",
    binWhat: "What goes in it",
    binHolding: "Holding",

    nodeWhat: "What it is",
    nodeReached: "Connections on the view",
    nodeNone: "None yet.",

    edgeFrom: "From",
    edgeTo: "To",
    edgeDetail: "What the connection is",
    edgeStatus: "Drawn as",
    edgeWhy: "Why it is drawn that way",
    edgeSource: "Resting on"
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    filedOf: function (made, total) {
      return "Filed " + made + " of " + total;
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    architectureView: {
      term: "Architecture view",
      definition:
        "A drawing made to answer one question about a system. It leaves " +
        "out everything the question does not need."
    },
    fact: {
      term: "Fact",
      definition:
        "Something about the system as it is now that somebody can go and " +
        "check today, in a file, a trace, a contract or a running system."
    },
    assumption: {
      term: "Assumption",
      definition:
        "Something believed about the system that nobody has checked. It " +
        "may well be right, and it is not evidence until somebody looks."
    },
    decision: {
      term: "Decision",
      definition:
        "A choice somebody made about what the system will be. It is not a " +
        "description of the system until it has been built."
    },
    constraint: {
      term: "Constraint",
      definition:
        "Something the design is not allowed to do, usually from a " +
        "contract, a regulation or a platform. It rules options out rather " +
        "than describing a connection."
    }
  },

  /* --- the seven states ---------------------------------------------------
     `estate` names the board. `file` is what the state hands the learner as
     already filed; `offer` is what this step puts in the tray. */

  states: [

    /* S1 ORIENT ----------------------------------------------------------- */
    {
      signal: "Architecture view",
      title: "Three kinds of claim, one board",
      keyTerms: ["architectureView", "fact", "assumption"],
      estate: "est-orders",
      bins: ["bin-fact", "bin-assumption", "bin-decision"],
      offer: [],
      body: [
        "A week of discovery on the order estate. The notes are on the " +
        "board and the view beside them is empty.",
        "An [[architectureView|architecture view]] answers one question. " +
        "This one answers: how does an order reach the warehouse, and where " +
        "does the reporting database get its figures?",
        "Select each bin and read what belongs in it. Then select a note and " +
        "read where it came from."
      ],
      tasks: [
        {
          id: "task-read-bins",
          kind: "readBins",
          text: "Read all three bins.",
          done: {
            cue: "Where it came from, not how sure it sounded",
            body: [
              "A [[fact]] and an [[assumption]] are not confident and " +
              "unconfident versions of the same thing. One has a source " +
              "somebody can open; the other has somebody's memory.",
              "Every note on this board says where it came from. That is the " +
              "only thing you need to file it."
            ]
          }
        }
      ],
      action: "See two notes filed"
    },

    /* S2 WORKED ------------------------------------------------------------ */
    {
      signal: null,
      title: "One checked note, one remembered note",
      estate: "est-orders",
      bins: ["bin-fact", "bin-assumption", "bin-decision"],
      offer: [],
      body: [
        "Two notes about connections that both exist. They go in different " +
        "bins, and the view draws them differently.",
        "Watch the source on each one."
      ],
      workedIntro: "File the checked note",
      worked: {
        stages: [
          {
            file: { card: "card-portal", bin: "bin-fact" },
            select: { kind: "card", id: "card-portal" },
            next: "Next: file the remembered note",
            cue: "A solid line, and somebody can open the file behind it",
            body: [
              "The claim came from the portal's own configuration, in the " +
              "repository. Anybody can open it this afternoon and disagree " +
              "with you if you are wrong.",
              "That is what a solid line on a view promises. Two systems " +
              "have appeared, because you cannot draw a connection without " +
              "the two things it connects."
            ]
          },
          {
            file: { card: "card-reporting", bin: "bin-assumption" },
            select: { kind: "card", id: "card-reporting" },
            next: null,
            cue: "A dashed line, and it says Assumption on it",
            body: [
              "The analyst is probably right. The figures probably are a day " +
              "behind. Nobody has opened the job, so there is nothing to " +
              "open if somebody asks.",
              "The dashed line is not a criticism of the analyst. It is the " +
              "view being honest about which of its two claims would survive " +
              "being questioned."
            ]
          }
        ]
      },
      principle: {
        cue: "An assumption on the view beats an assumption in somebody's head",
        body: [
          "The failure this avoids is not drawing an [[assumption]]. It is " +
          "drawing one as a [[fact]], so that six months later nobody can " +
          "tell which lines were ever checked.",
          "A view with three solid lines and one dashed one is more useful " +
          "than a view with four solid lines, and it took no more work."
        ]
      }
    },

    /* S3 THE LEARNER ACTS -------------------------------------------------- */
    {
      signal: "Constraint",
      title: "Three notes, and one that stays off the view",
      keyTerms: ["constraint"],
      estate: "est-orders",
      bins: ["bin-fact", "bin-assumption", "bin-decision"],
      file: {
        "card-portal": "bin-fact",
        "card-reporting": "bin-assumption"
      },
      offer: ["card-payments", "card-warehouse", "card-contract"],
      body: [
        "Three more notes. Two of them put a connection on the view. One of " +
        "them does not, and it is still true and still worth keeping.",
        "File all three by their source."
      ],
      hint: "Ask of each note: could somebody open the thing it came from " +
        "today?",
      tasks: [
        {
          id: "task-file-three",
          kind: "filedAll",
          text: "File all three notes.",
          done: {
            cue: "Two connections, and one note with nowhere to point",
            body: [
              "The trace and the queue message are both things somebody " +
              "opened, so both lines are solid. The order estate is now four " +
              "systems and three connections.",
              "The contract clause is a checked fact, and it puts nothing on " +
              "the view at all."
            ]
          }
        },
        {
          id: "task-contract-fact",
          kind: "filedIn",
          card: "card-contract",
          bin: "bin-fact",
          text: "File the contract clause where its source puts it.",
          done: {
            cue: "A constraint is a fact that is not a connection",
            body: [
              "A [[constraint]] rules options out. It is not a line between " +
              "two systems, so a view that answers a question about " +
              "connections has nowhere to draw it.",
              "It goes in the note beside the view. Leaving it out entirely " +
              "is how a team rediscovers it during a design review."
            ]
          }
        }
      ],
      principle: {
        cue: "The view takes the minimum the question needs",
        body: [
          "Everything on this board is true. Not everything true belongs on " +
          "the drawing, and a view that carries every true thing anybody " +
          "found stops answering its own question.",
          "The test is the question at the top of the view, not whether the " +
          "fact is important."
        ]
      }
    },

    /* S4 THE OPEN QUESTION -------------------------------------------------- */
    {
      signal: "Open question",
      title: "The thing nobody could answer",
      estate: "est-orders",
      bins: ["bin-fact", "bin-assumption", "bin-decision", "bin-open"],
      file: {
        "card-portal": "bin-fact",
        "card-reporting": "bin-assumption",
        "card-payments": "bin-fact",
        "card-warehouse": "bin-fact",
        "card-contract": "bin-fact"
      },
      offer: ["card-direct"],
      body: [
        "One note is left over from the workshop. It matters — it is about " +
        "card details — and the only source is a drawing nobody signed three " +
        "years ago.",
        "A fourth bin is open on this step. Nothing about that note fits the " +
        "first three."
      ],
      tasks: [
        {
          id: "task-open",
          kind: "filedIn",
          card: "card-direct",
          bin: "bin-open",
          text: "File the wiki claim where it belongs.",
          done: {
            cue: "A question mark on the view, in words",
            body: [
              "The connection is drawn with a broken line and the words Not " +
              "known on it. The view now says something it could not say " +
              "before: that nobody in the organisation knows whether the " +
              "portal touches card details.",
              "Beside the contract clause on the same page, that is the most " +
              "valuable line on the drawing."
            ]
          }
        }
      ],
      principle: {
        cue: "A gap on a view is invisible; an open question is not",
        body: [
          "Leaving the connection off would have produced a view that looks " +
          "finished and quietly asserts the portal does not do this.",
          "Drawing it as a guess would have been worse. The honest third " +
          "option is the one people skip, because it makes the drawing look " +
          "unfinished — which it is."
        ]
      }
    },

    /* S5 THE DECISION -------------------------------------------------------- */
    {
      signal: "Decision",
      title: "Something agreed and not yet built",
      keyTerms: ["decision"],
      estate: "est-orders",
      bins: ["bin-fact", "bin-assumption", "bin-decision", "bin-open"],
      file: {
        "card-portal": "bin-fact",
        "card-reporting": "bin-assumption",
        "card-payments": "bin-fact",
        "card-warehouse": "bin-fact",
        "card-contract": "bin-fact",
        "card-direct": "bin-open"
      },
      offer: ["card-decision"],
      body: [
        "The last note is from the architecture review. The reporting " +
        "database will be fed from despatch events and the overnight load " +
        "will be retired.",
        "Nothing has been built. File it and read what the view does with it."
      ],
      tasks: [
        {
          id: "task-decision",
          kind: "filedIn",
          card: "card-decision",
          bin: "bin-decision",
          text: "File the review's outcome.",
          done: {
            cue: "Decided, not built — and the old line is still there",
            body: [
              "The new connection is drawn as agreed rather than as carrying " +
              "anything, and the overnight load stays on the view because it " +
              "is what happens tonight.",
              "A view that showed only the decision would describe a system " +
              "nobody is running. A view that showed only today would lose " +
              "the reason the overnight load is not worth fixing."
            ]
          }
        }
      ],
      principle: {
        cue: "A decision is a claim about the future",
        body: [
          "A [[decision]] on a view has to be marked as one, or the next " +
          "person reads it as a description and wonders why the code does " +
          "not match.",
          "The reason it was made belongs beside it. That is what a decision " +
          "record is, and one line of it is worth more than none."
        ]
      }
    },

    /* S6 THE CHALLENGE -------------------------------------------------------- */
    {
      signal: null,
      title: "A different estate, four notes",
      estate: "est-people",
      bins: ["bin-fact", "bin-assumption", "bin-decision", "bin-open"],
      file: {},
      offer: ["card-b-sso", "card-b-payroll", "card-b-decision",
              "card-b-size"],
      body: [
        "Different systems, a different question, and no worked example. " +
        "The view answers: how do people sign in to the HR system, and how " +
        "does the payroll bureau get paid data?",
        "Four notes. File each one by its source."
      ],
      tasks: [
        {
          id: "task-b-file",
          kind: "filedAll",
          text: "File all four notes.",
          done: {
            cue: "Two systems signed in, one file nobody has seen",
            body: [
              "One sign-in was followed end to end, so that line is solid. " +
              "The pay file is somebody's account of a job nobody has found, " +
              "so it is dashed.",
              "The size limit is a constraint. It is checked, it matters, and " +
              "it is not a connection."
            ]
          }
        },
        {
          id: "task-b-right",
          kind: "allSound",
          text: "Put every note where its source puts it.",
          done: {
            cue: "One view, three claims, three notations",
            body: [
              "A solid line the team can defend, a dashed line saying what " +
              "still needs checking, and a decision drawn as agreed while " +
              "the shared account is still in use.",
              "That is a week of discovery in one picture, and none of it is " +
              "an opinion about what the diagram ought to look like."
            ]
          }
        }
      ],
      principle: {
        cue: "The source decides the notation",
        body: [
          "Nothing about this estate was familiar, and none of the four " +
          "notes needed judgement about the systems. Each one was filed by " +
          "reading where the claim came from.",
          "That is the habit. It survives being tired, being new, and being " +
          "in a room with somebody confident."
        ]
      }
    },

    /* S7 RECAP ---------------------------------------------------------------- */
    {
      signal: null,
      title: "A diagram is a set of claims",
      recap: true,
      retrieval: true,
      ownWork: true,
      body: [
        "Every line you drew is a claim about a system, and every claim has " +
        "a source or does not. Marking which is which costs nothing at the " +
        "time and is the whole of the value six months later.",
        "Write the three lines that go beside a view of your own."
      ],
      closing: [
        "Both views you built are in the note below, with their assumptions, " +
        "their open questions and their decisions listed under them."
      ]
    }
  ],

  recap: {
    askTitle: "Four questions to ask of any line on a view",
    askLines: [
      "Where did this come from? A file, a trace or a contract makes it a " +
        "fact; somebody's account makes it an assumption.",
      "Is it true now, or agreed for later? A decision drawn as a " +
        "connection is read as a description by the next person.",
      "Does the question this view answers need it? A true fact that " +
        "answers a different question belongs in the note.",
      "Did anybody actually know? An open question drawn as an open " +
        "question is worth more than a confident line or a gap."
    ],
    limitsTitle: "What this board does not settle",
    limitLines: [
      "Whether the checked facts are still true. A source that could be " +
        "opened today is not a source anybody will re-open in a year.",
      "How to draw anything larger. Five systems fit on one view; a real " +
        "estate needs several views, each answering its own question.",
      "Which notation your organisation uses. Three line styles and a " +
        "marker are enough to be honest, and are not a modelling standard.",
      "Whether the decision was a good one. The board records that it was " +
        "made and why; it has no opinion about it."
    ]
  },

  retrieval: {
    title: "Before you go",
    lead: "Four questions. Nothing here is marked; every answer explains " +
      "itself.",
    progress: function (done, total) {
      return "Answered " + done + " of " + total + ".";
    },
    fits: "Fits",
    rejected: "Does not fit",
    items: [
      {
        id: "ret-source",
        text: "An engineer says, with complete confidence, that the batch " +
          "runs at 02:00. Nobody has opened the schedule. What is that on " +
          "your view?",
        options: [
          {
            id: "ret-source-a",
            text: "A fact, because they are the person who would know",
            fits: false,
            why: "Who said it is not the test. The test is whether somebody " +
              "can open the thing it came from, and here nobody has."
          },
          {
            id: "ret-source-b",
            text: "An assumption, drawn dashed and labelled",
            fits: true,
            why: "It may well be right. It becomes a fact the moment " +
              "somebody opens the schedule, and until then the view says " +
              "which of the two it is."
          },
          {
            id: "ret-source-c",
            text: "Left off, until somebody checks it",
            fits: false,
            why: "A gap looks the same as a connection that does not exist. " +
              "The dashed line carries more information than the space " +
              "where it would have been."
          }
        ]
      },
      {
        id: "ret-decision",
        text: "The team agreed last month to move the reporting feed. " +
          "Nothing has been built. How should the new feed appear?",
        options: [
          {
            id: "ret-decision-a",
            text: "As a normal connection, since it is going to happen",
            fits: false,
            why: "A normal connection says something carries data today. " +
              "The next person reads the view, looks for the code, and does " +
              "not find it."
          },
          {
            id: "ret-decision-b",
            text: "Not at all, until it exists",
            fits: false,
            why: "Then the view says the overnight load is the plan, and " +
              "whoever inherits it spends a fortnight improving something " +
              "that is being retired."
          },
          {
            id: "ret-decision-c",
            text: "Marked as decided and not built, with the reason beside it",
            fits: true,
            why: "It is a claim about the future, so the view says so. The " +
              "reason is what stops the decision being reopened from scratch."
          }
        ]
      },
      {
        id: "ret-constraint",
        text: "The supplier's contract forbids storing card numbers. Where " +
          "does that go on a view of how an order reaches the warehouse?",
        options: [
          {
            id: "ret-constraint-a",
            text: "In the note beside the view, not on the drawing",
            fits: true,
            why: "It is a checked fact and a real constraint, and it is not " +
              "a connection between two systems. A view answering a " +
              "different question has nowhere to put it."
          },
          {
            id: "ret-constraint-b",
            text: "As a label on the payment provider",
            fits: false,
            why: "It does not describe the payment provider. It rules out " +
              "something every system in the estate might otherwise do, " +
              "which is why it needs its own line in the note."
          },
          {
            id: "ret-constraint-c",
            text: "Nowhere — it is a contract matter, not architecture",
            fits: false,
            why: "It rules design options out, which is exactly what a " +
              "constraint is. Dropping it is how it gets rediscovered in a " +
              "design review."
          }
        ]
      },
      {
        id: "ret-unknown",
        text: "Nobody in the organisation can say whether the portal sends " +
          "card details to the provider. What does the view do?",
        options: [
          {
            id: "ret-unknown-a",
            text: "Draw the version the wiki showed",
            fits: false,
            why: "An unattributed drawing from 2022 is not a source. Copying " +
              "it forward turns somebody's old sketch into an apparent fact."
          },
          {
            id: "ret-unknown-b",
            text: "Draw it as an open question, in words",
            fits: true,
            why: "The view then says the one thing everybody agreed on: that " +
              "nobody knows. On a question about card data, that line is the " +
              "reason the view was worth drawing."
          },
          {
            id: "ret-unknown-c",
            text: "Draw it as an assumption",
            fits: false,
            why: "An assumption is somebody's answer that nobody checked. " +
              "Here there is no answer to check, and calling it an " +
              "assumption invents one."
          }
        ]
      }
    ]
  },

  found: {
    title: "What the view says",
    lead: "Every claim you have put on a view, in the words the note will " +
      "carry.",
    line: function (estate, claim) { return estate + ": " + claim; },
    constraintLine: function (estate, claim, source) {
      return estate + ": " + claim + " (" + source + ")";
    },
    constraintTitle: "Kept off the view"
  },

  ownWork: {
    title: "A view of your own",
    lead: "Three lines you would put beside a view of a system you work on.",
    fields: [
      { id: "question", label: "The one question your view answers" },
      { id: "assumption", label: "One thing on it nobody has checked" },
      { id: "decision", label: "One decision on it, and why it was made" }
    ],
    previewTitle: "Your three lines so far",
    fieldEmpty: "Empty",
    fieldSaved: "In the note",
    lineCount: function (written, total) {
      return written + " of " + total + " lines written.";
    },
    action: "Put these in the note",
    confirmed: function (count) {
      return count + " lines are in the note below. Copy or download it.";
    },
    note: "Nothing you type leaves your browser."
  },

  announce: {
    ready: "Draw what you found is ready. Step 1 of 7.",
    selectedBin: function (name, what) { return name + ". " + what; },
    selectedCard: function (claim, source) {
      return claim + " Where it came from: " + source;
    },
    selectedNode: function (name, what) { return name + ". " + what; },
    selectedEdge: function (from, to, status) {
      return from + " to " + to + ", drawn as " + status + ".";
    },
    filed: function (claim, bin) {
      return "Filed as " + bin + ": " + claim;
    },
    taskDone: function (cue, body) { return cue + ". " + body; },
    stateDone: "This step is complete. Continue when you are ready.",
    finished: "Last step. The recap, four questions, and a view of your own."
  },

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "Both views as claims, the constraints kept off them, and the three " +
    "lines you wrote for a view of your own.",
  artefactNotReady:
    "Work through to the recap first. The note carries the views you built, " +
    "so there is nothing to put in it yet.",

  artefactHeading: "Architecture view, with its claims",
  artefactIntro:
    "Built during an invented discovery exercise. The systems, sources and " +
    "claims in it were written for the activity.",
  artefactViewHeading: "What the views say",
  artefactConstraintHeading: "Kept off the views",
  artefactAskHeading: "Four questions to ask of any line on a view",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "A view of my own",
  artefactNothingFiled:
    "No claim was put on a view in this run.",
  artefactNote:
    "From an invented example, simplified. Three line styles and a marker " +
    "are enough to be honest, and are not a modelling standard."
};
