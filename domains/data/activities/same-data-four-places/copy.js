/* =========================================================================
   Same data, four places — learner copy and the estate
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that a copy is rarely wrong and often late, and that
   "which of these should I read?" is answered from how late the reader can
   afford it to be — not from which one is authoritative.

   THE ONE COMPUTED THING, EVALUATED THROUGH A CHAIN. No value on the page is
   authored against a moment. Each place declares where it reads from and how
   it updates, and the value it holds at a time is derived by walking that
   chain back to the source:

       source      the last recorded change at or before t
       event       what its upstream held at t minus its delay
       poll        what its upstream held at the last tick at or before t
       snapshot    what its upstream held at the last load at or before t

   Move the clock and every value on the page changes. Record a change at the
   source and the same clock produces different values.

   THE APP CACHE READS THE STATUS INDEX, NOT THE SOURCE. That is what makes
   lineage worth a word: its lag is its own refresh interval plus the index's,
   and the two copies disagree for the minutes in between.

   THE GUARDRAILS THIS COPY KEEPS
     * authoritative is not the same as "everyone should read it" — the
       monthly report is worse off reading the source, because a value that
       moves while a report runs gives two answers;
     * the four places update by four different mechanisms, and none of them
       is named as a product;
     * a fresh value can still be wrong for reasons this activity does not
       model, and the recap says so;
     * consistency models, replication protocols and change-data-capture
       products are absent.

   THE ESTATE IS INVENTED. One order, one field, one day.
   ========================================================================= */

var FRESHNESS_RULES = {
  /* A copy taken at one moment and left alone, so "freshest" can be shown to
     be the wrong answer for a report. */
  requireSnapshotPlace: true,
  /* A copy on a timer, so lag can be watched closing rather than asserted. */
  requirePollPlace: true,
  /* A copy that reads another copy, so lineage is a chain rather than a
     label. */
  requireChainedReplica: true
};

var COPY = {

  /* --- the estate ---------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `data-freshness` graph.

     TIMES ARE MINUTES FROM MIDNIGHT. The window is one working day. The
     three changes sit at 09:17, 13:07 and 16:02 — deliberately not on a
     five-minute mark, so no position the clock can stop at is the exact
     instant of a change. */
  estate: {

    field: "Order status",
    subject: "Order A-4471",
    initial: "Order placed",
    window: { from: 480, to: 1200, step: 5 },

    places: [
      {
        id: "place-source",
        name: "Order Service store",
        kind: "source",
        what: "The system that owns the order status. Nothing else may set it.",
        how: "Changes at the moment the status changes.",
        rule: { kind: "source" }
      },
      {
        id: "place-index",
        name: "Status index",
        kind: "replica",
        from: "place-source",
        what: "A search index behind the tracking pages and the support tools.",
        how: "Told about each change, and applies it about two minutes later.",
        rule: { kind: "event", delay: 2 }
      },
      {
        id: "place-cache",
        name: "App cache",
        kind: "replica",
        from: "place-index",
        what: "A cache in front of the mobile app, so the app answers quickly.",
        how: "Reads the status index on the quarter hour, and not in between.",
        rule: { kind: "poll", every: 15, offset: 0 }
      },
      {
        id: "place-warehouse",
        name: "Reporting warehouse",
        kind: "snapshot",
        from: "place-source",
        stable: true,
        what: "Where the operations and finance reports are run.",
        how: "Loaded once, at 02:00, and unchanged until the next load.",
        rule: { kind: "snapshot", at: 120 }
      }
    ],

    changes: [
      {
        id: "chg-picked",
        at: 557,
        value: "Picked",
        standing: true,
        why: "A picker takes the parcel off the shelf."
      },
      {
        id: "chg-despatched",
        at: 787,
        value: "Despatched",
        why: "The parcel goes on a van."
      },
      {
        id: "chg-delivered",
        at: 962,
        value: "Delivered",
        why: "The driver records the delivery."
      }
    ],

    consumers: [
      {
        id: "con-parcel",
        name: "Parcel tracking page",
        what: "The page a customer refreshes while they wait in.",
        maxAge: 15,
        why: "A customer will forgive a few minutes and not an hour.",
        harm: "The page tells the customer the parcel is still being picked " +
          "while it is on a van outside."
      },
      {
        id: "con-analytics",
        name: "Yesterday's despatch report",
        what: "The count operations compare with the same day last week.",
        maxAge: 1440,
        needsStable: true,
        why: "It counts a whole day that is already over.",
        harm: "The report reads a day that has not finished, so it counts " +
          "some of it and not the rest.",
        harmMoving: "The number changes while the report is running. Two " +
          "people run it and get two different answers."
      },
      {
        id: "con-checkout",
        name: "The Cancel order button",
        what: "The control the website offers while an order can still be " +
          "stopped.",
        maxAge: 5,
        why: "Once the parcel is on a van, cancelling is a lie.",
        harm: "The website offers a cancellation the warehouse has already " +
          "made impossible, and somebody has to telephone the customer back."
      },
      {
        id: "con-support",
        name: "Support agent's screen",
        what: "What an agent reads out while the customer is on the telephone.",
        maxAge: 5,
        why: "The agent is answering out loud, now.",
        harm: "The agent tells a customer something the warehouse " +
          "contradicted twenty minutes ago."
      },
      {
        id: "con-monthly",
        name: "Monthly revenue report",
        what: "The month-end figure that goes to the board.",
        maxAge: 1440,
        needsStable: true,
        why: "It covers a month that closed before it was run.",
        harm: "The month is read from a copy that is more than a day out of " +
          "step with the source.",
        harmMoving: "Two people run the same month and get two different " +
          "totals, and neither can say which is right."
      }
    ]
  },

  /* --- page furniture ---------------------------------------------------- */

  title: "Same data, four places",

  lead:
    "One order status, held in four places, over one working day. Move the " +
    "clock and watch the copies fall behind. Then decide which place each " +
    "reader should read from.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell the authoritative value (the one the owning system sets) from " +
        "the copies of it;",
      "read where a copy gets its value from, and how long each step takes;",
      "describe freshness as an age rather than as right or wrong;",
      "choose a place to read from the reader's need, not from the copy."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },
  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the timeline ------------------------------------------------------- */

  board: {
    title: "One order status, four places, one day",
    note: "An invented order, simplified: one field, one day, and no " +
      "product names.",

    clockLabel: "The time now",
    clockBack: "Back five minutes",
    clockForward: "On five minutes",
    clockAt: function (time) { return "Now: " + time; },
    moved: function (time) { return "The clock is at " + time + "."; },

    recordTitle: "What has happened to this order",
    recordLabel: function (value, time) {
      return "Record " + value + " at " + time;
    },
    recordedNote: function (value, time) {
      return value + " was recorded at the source at " + time + ".";
    },
    notYet: "Has not happened yet.",
    standingNote: "Already recorded.",

    placesTitle: "What each place holds now",
    holdsLabel: "Holds",
    inLine: "In line with the source",
    behindBy: function (spell) { return spell + " behind the source"; },
    refreshedAt: function (time) { return "Last took a value at " + time; },
    refreshedNever: "Has not taken a value today",
    nextAt: function (time) { return "Next at " + time; },
    nextOnChange: "Next when the status changes",
    nextTomorrow: "Not again today",

    consumersTitle: "What each reader would see now",
    consumerReads: function (value) { return "Reads " + value; },
    notAttached: "Not pointed at anything yet.",
    attachTo: "Reads from",
    detach: "Point it somewhere else",
    attached: function (name, place) {
      return name + " now reads " + place + ".";
    },
    soundWord: "Fresh enough, all day",
    lateWord: "Too far behind",
    movingWord: "Moves while it is read",
    worstLabel: function (spell) {
      return "At its worst today: " + spell + " behind";
    },

    spell: function (minutes) {
      if (minutes <= 0) { return "no time"; }
      if (minutes === 1) { return "1 minute"; }
      if (minutes < 60) { return minutes + " minutes"; }
      var hours = Math.floor(minutes / 60);
      var rest = minutes % 60;
      var said = hours === 1 ? "1 hour" : hours + " hours";
      if (!rest) { return said; }
      return said + " " + (rest === 1 ? "1 minute" : rest + " minutes");
    }
  },

  /* --- the readout -------------------------------------------------------- */

  readout: {
    title: "What is selected",
    empty: "Nothing is selected. Choose a place, or a reader.",
    whatLabel: "What it is",
    howLabel: "How it updates",
    fromLabel: "Reads from",
    fromSource: "Nothing. It is where the value is set.",
    lineageLabel: "Where its value came from",
    holdsLabel: "Holds now",
    behindLabel: "How far behind",
    refreshedLabel: "Last took a value",
    nextLabel: "Next time it will",
    worstLabel: "Furthest behind it gets today",
    stableLabel: "Does it move while you read it",
    stableYes: "No. It is fixed until the next load.",
    stableNo: "Yes. It can change between one read and the next.",

    consumerWhatLabel: "What it is for",
    consumerNeedLabel: "How old it can afford to be",
    consumerWhyLabel: "Why",
    consumerReadsLabel: "Reads now",
    consumerVerdictLabel: "What that costs",
    consumerFine: "Nothing. It is fresh enough all day, and it does not " +
      "move while it is read.",
    needAge: function (spell) { return "No more than " + spell + " old"; },
    needStable: "It must not change while it is being read."
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  /* --- the task block ----------------------------------------------------- */

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    attachedOf: function (done, total) {
      return done + " of " + total + " pointed somewhere.";
    },
    readOf: function (done, total) {
      return done + " of " + total + " read.";
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    copy: {
      term: "Copy",
      definition:
        "The same value, stored somewhere else as well. Only one place sets " +
        "it; the others hold what they were last given."
    },
    replica: {
      term: "Replica",
      definition:
        "A copy something keeps up to date for you, on a rule, rather than " +
        "one somebody refreshes by hand."
    },
    freshness: {
      term: "Freshness",
      definition:
        "How recently a copy was brought into line with the source. It is a " +
        "measure of age, not of correctness."
    },
    lag: {
      term: "Lag",
      definition:
        "The time between the source changing and a copy catching up. Every " +
        "copy has some; the question is how much."
    },
    snapshot: {
      term: "Snapshot",
      definition:
        "A copy taken at one moment and left alone until the next one is " +
        "taken. It goes out of date, and it does not move while you read it."
    },
    lineage: {
      term: "Lineage",
      definition:
        "The chain a value travelled to reach what you are reading. A copy " +
        "of a copy carries both delays."
    }
  },

  /* --- the eight states ---------------------------------------------------
     `clock` is where the state puts the time. `recorded` lists the changes
     that have already happened on this state. `attach` fixes a reader to a
     place and takes it out of the learner's hands; `offer` is what this step
     hands over. */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "Four places, one of them in charge",
      keyTerms: ["copy", "replica"],
      clock: 480,
      recorded: ["chg-picked"],
      attach: {},
      offer: [],
      body: [
        "One order status, held in four places. The Order Service store sets " +
        "it. The other three hold a [[copy]] of it, and two of those are a " +
        "[[replica]]: something keeps them up to date on a rule.",
        "1. Drag the clock (The time now), or press its five-minute buttons, " +
        "and watch what each place holds. At 08:00 all four agree; after " +
        "09:17 they stop agreeing.",
        "2. Select a place in the list to read how it updates. Then press " +
        "Continue."
      ],
      action: "Continue"
    },

    /* S2 WORKED ------------------------------------------------------- */
    {
      signal: "Lag",
      title: "The despatch, and who hears about it",
      keyTerms: ["freshness", "lag"],
      clock: 480,
      recorded: ["chg-picked"],
      attach: {},
      offer: [],
      body: [
        "The parcel goes on a van at 13:07. Press the button below to " +
        "record that at the source and set the clock to 13:10, then read " +
        "what each place holds."
      ],
      workedAction: "Record it and move the clock to 13:10",
      worked: {
        record: "chg-despatched",
        clock: 790,
        select: { kind: "place", target: "place-cache" },
        cue: "Three minutes later, two places out of four",
        body: [
          "The status index heard about it and applied it a minute ago. The " +
          "app cache last read the index at 13:00 and will not read it again " +
          "until 13:15. The reporting warehouse was loaded at 02:00 and is " +
          "not loaded again today.",
          "None of those three is broken. Each is exactly as far behind as " +
          "its own rule says it will be. That distance is its [[lag]]. Move " +
          "the clock on to 13:15 and watch the cache catch up."
        ]
      },
      principle: {
        cue: "A copy is late, not wrong",
        body: [
          "[[freshness|Freshness]] is an age. Ask how old a value is allowed to be " +
          "before you ask whether it is correct."
        ]
      }
    },

    /* S3 A READER ON THE WRONG COPY ------------------------------------ */
    {
      signal: null,
      title: "The page the customer keeps refreshing",
      clock: 790,
      recorded: ["chg-picked", "chg-despatched"],
      attach: {},
      offer: ["con-parcel"],
      collect: true,
      body: [
        "The parcel tracking page has to read the status from somewhere. " +
        "It is listed below the four places, with a Reads from choice.",
        "1. Point it at the reporting warehouse and read what the customer " +
        "sees.",
        "2. Then point it at a place that is fresh enough all day."
      ],
      hint: "A choice is judged against the whole day, not just the time " +
        "on the clock.",
      tasks: [
        {
          id: "task-parcel-warehouse",
          kind: "attachedTo",
          consumer: "con-parcel",
          place: "place-warehouse",
          text: "Point the tracking page at the reporting warehouse.",
          done: {
            cue: "Eleven hours out of date",
            body: [
              "The warehouse was loaded at 02:00, before any of this " +
              "happened. The customer is told the parcel has not been picked " +
              "yet, and telephones to ask why.",
              "It is not the wrong answer to a question about yesterday. It " +
              "is the wrong place to ask about now."
            ]
          }
        },
        {
          id: "task-parcel-fix",
          kind: "consumerSound",
          consumer: "con-parcel",
          text: "Point it somewhere fresh enough all day.",
          done: {
            cue: "Fresh enough, and not the source",
            body: [
              "The app cache is never more than about a quarter of an hour " +
              "behind, and a customer refreshing a page can live with that. " +
              "The status index and the source would also do.",
              "Three defensible answers. The wrong one was wrong by hours, " +
              "not minutes."
            ]
          }
        }
      ],
      principle: {
        cue: "Choose from the reader's need",
        body: [
          "The question is not which copy is best. It is how old this reader " +
          "can afford the value to be."
        ]
      }
    },

    /* S4 THE SNAPSHOT --------------------------------------------------- */
    {
      signal: "Snapshot",
      title: "The report that must not move",
      keyTerms: ["snapshot"],
      clock: 790,
      recorded: ["chg-picked", "chg-despatched"],
      attach: { "con-parcel": "place-cache" },
      offer: ["con-analytics"],
      collect: true,
      body: [
        "Yesterday's despatch report counts a day that is already over.",
        "1. Point it at the freshest place, the Order Service store. Then " +
        "select the report's name to read what that costs.",
        "2. Point it at a place that holds still while it is read."
      ],
      tasks: [
        {
          id: "task-analytics-source",
          kind: "attachedTo",
          consumer: "con-analytics",
          place: "place-source",
          text: "Point the despatch report at the Order Service store.",
          done: {
            cue: "The freshest place is the wrong one",
            body: [
              "The source is never behind, and it never stops moving. Start " +
              "the report at 13:05 and finish it at 13:10, and the parcel " +
              "that was despatched in between is counted by one half of the " +
              "report and not the other.",
              "Authoritative means it decides the value. It does not mean " +
              "everything should read it."
            ]
          }
        },
        {
          id: "task-analytics-fix",
          kind: "consumerSound",
          consumer: "con-analytics",
          text: "Point it at something that holds still.",
          done: {
            cue: "Old, and steady",
            body: [
              "The reporting warehouse is a [[snapshot]]: loaded at 02:00 " +
              "and unchanged all day. It is eleven hours out of date and " +
              "that is exactly what this reader wanted."
            ]
          }
        }
      ],
      principle: {
        cue: "Freshest is not a synonym for right",
        body: [
          "A reader that adds things up needs a value that stops moving " +
          "while it reads. Age is one requirement; holding still is another."
        ]
      }
    },

    /* S5 THE LEARNER RECORDS A CHANGE ---------------------------------- */
    {
      signal: null,
      title: "Delivered at two minutes past four",
      clock: 950,
      recorded: ["chg-picked", "chg-despatched"],
      offerRecord: ["chg-delivered"],
      attach: { "con-parcel": "place-cache" },
      offer: [],
      collect: true,
      body: [
        "The driver records the delivery at 16:02.",
        "1. Press Record Delivered, under What has happened to this order.",
        "2. Move the clock forward until the status index says Delivered " +
        "and the app cache still says Despatched."
      ],
      tasks: [
        {
          id: "task-record",
          kind: "recorded",
          change: "chg-delivered",
          text: "Record the delivery at the source.",
          done: {
            cue: "Recorded",
            body: [
              "The source has it at 16:02. Nothing else does yet. Move the " +
              "clock forward and watch the other three catch up in turn."
            ]
          }
        },
        {
          id: "task-gap",
          kind: "differ",
          places: ["place-index", "place-cache"],
          text: "Find a moment when the index and the cache disagree.",
          done: {
            cue: "Two copies, two answers",
            body: [
              "Between 16:04 and 16:15 the status index says Delivered and " +
              "the app cache still says Despatched. Both are behaving " +
              "exactly as designed.",
              "Anything reading the cache in those eleven minutes is not " +
              "reading a mistake. It is reading a copy that has not been " +
              "refreshed yet."
            ]
          }
        }
      ],
      principle: {
        cue: "Copies disagree in the gaps",
        body: [
          "The gap is the length of the slowest step between the source and " +
          "what you read, and it is knowable in advance."
        ]
      }
    },

    /* S6 LINEAGE -------------------------------------------------------- */
    {
      signal: "Lineage",
      title: "Why the cache is behind the index",
      keyTerms: ["lineage"],
      clock: 800,
      recorded: ["chg-picked", "chg-despatched", "chg-delivered"],
      attach: { "con-parcel": "place-cache", "con-support": "place-index" },
      offer: [],
      collect: true,
      body: [
        "The app cache does not read the Order Service store. It reads the " +
        "status index, which reads the source. So it carries both delays.",
        "The tracking page reads the cache and the support agent's screen " +
        "reads the index; both are pointed for you. Move the clock until " +
        "the customer and the agent see different statuses."
      ],
      tasks: [
        {
          id: "task-lineage",
          kind: "differConsumers",
          consumers: ["con-parcel", "con-support"],
          text: "Find a moment when the two readers disagree.",
          done: {
            cue: "Same order, two screens, two answers",
            body: [
              "The agent reads the index, about two minutes behind. The " +
              "customer reads a cache of that index, refreshed on the " +
              "quarter hour. The [[lineage]] is source, then index, then " +
              "cache, and the delays add up.",
              "That gap is the support call that starts with 'my app says " +
              "something different'."
            ]
          }
        }
      ],
      principle: {
        cue: "Follow the chain, not the label",
        body: [
          "A copy of a copy is as old as both steps together. Reading the " +
          "lineage tells you that before anybody telephones."
        ]
      }
    },

    /* S7 CHALLENGE ------------------------------------------------------ */
    {
      signal: null,
      title: "Point these three yourself",
      clock: 790,
      recorded: ["chg-picked", "chg-despatched", "chg-delivered"],
      attach: {},
      offer: ["con-checkout", "con-support", "con-monthly"],
      collect: true,
      body: [
        "Three readers of the same status, each with its own tolerance. " +
        "Same four places, same day.",
        "1. Point each reader at a place it can live with all day.",
        "2. Select each reader's name to read what the choice gives it. " +
        "That is what goes into your note."
      ],
      tasks: [
        {
          id: "task-ch-attach",
          kind: "attachedAll",
          text: "Point all three readers somewhere.",
          done: { cue: "All three pointed", body: ["Now check each of them."] }
        },
        {
          id: "task-ch-sound",
          kind: "allSound",
          text: "Make every one of them defensible all day.",
          done: {
            cue: "Three readers, three different answers",
            body: [
              "The Cancel button and the support screen both answer out " +
              "loud, now, so only the source or the index will do. The " +
              "monthly report wants a month that has stopped moving, which " +
              "only the warehouse gives.",
              "The same four places. Three different right answers."
            ]
          }
        },
        {
          id: "task-ch-read",
          kind: "readAll",
          text: "Select each reader to read what its choice gives it.",
          done: {
            cue: "Each one defensible out loud",
            body: [
              "Say it as an age: this reader can be five minutes out of " +
              "date, that one can be a day out of date but must not move."
            ]
          }
        }
      ],
      principle: {
        cue: "Source, copy, age, reader",
        body: [
          "Four questions, in that order. The last one decides, and it is " +
          "the one most often skipped."
        ]
      }
    },

    /* S8 RECAP ---------------------------------------------------------- */
    {
      signal: null,
      title: "Freshness is a number you can ask for",
      recap: true,
      retrieval: true,
      ownWork: true,
      clock: 790,
      recorded: ["chg-picked", "chg-despatched", "chg-delivered"],
      attach: {},
      offer: [],
      body: [
        "That is the activity complete. Below: four questions to ask of any " +
        "value you read, four things this does not settle, four quick " +
        "checks, and three lines about a value of your own.",
        "Your note is ready under Take this away at the foot of the page. " +
        "The checks and the three lines are optional; the lines go into the " +
        "note if you fill them in."
      ],
      closing: [
        "Where is it set, what did it travel through, how old is it now, and " +
        "how old can this reader afford it to be."
      ]
    }
  ],

  /* --- the recap ---------------------------------------------------------- */

  recap: {
    askTitle: "Ask this of any value you read",
    askLines: [
      "Which system sets this value, and is what I am reading that system?",
      "What did the value travel through to reach me, and what does each " +
        "step cost in time?",
      "How old can this reader afford the value to be, in minutes or days?",
      "Does this reader need the value to hold still while it reads?"
    ],
    limitsTitle: "What this does not settle",
    limitLines: [
      "Whether the value is correct. A copy that is perfectly fresh can " +
        "still hold something somebody typed wrongly.",
      "How the copies are kept up to date. The mechanisms here are a delay, " +
        "a timer and a nightly load, and no product was named.",
      "What happens when a copy stops updating. A replica that has silently " +
        "stopped looks exactly like one that is fresh.",
      "How systems agree when two of them can both write. Nothing here has " +
        "two writers, and that is a different subject."
    ]
  },

  /* --- the retrieval check ------------------------------------------------ */

  retrieval: {
    title: "Four quick checks",
    lead: "Nothing is counted. Pick an answer and read why it fits or does not.",
    progress: function (done, total) {
      return done + " of " + total + " answered.";
    },
    items: [
      {
        id: "ret-late",
        text: "The app cache says Picked while the parcel is on a van. What " +
          "is wrong with the cache?",
        options: [
          {
            id: "ret-late-a",
            text: "It holds an incorrect value.",
            why: "It holds a value that was correct, and is now old. Those " +
              "are different faults with different fixes."
          },
          {
            id: "ret-late-b",
            fits: true,
            text: "Nothing. It has not refreshed yet.",
            why: "It reads the index on the quarter hour. Between two of " +
              "those it holds the last value it was given, by design."
          },
          {
            id: "ret-late-c",
            text: "It has lost its connection to the source.",
            why: "It has no connection to the source. It reads the status " +
              "index, which is the point of reading the lineage."
          }
        ]
      },
      {
        id: "ret-report",
        text: "Why is the Order Service store the wrong place for a monthly " +
          "report?",
        options: [
          {
            id: "ret-report-a",
            text: "It is too far behind for a month-end figure.",
            why: "It is never behind at all. That is the problem: it moves " +
              "while the report is reading it."
          },
          {
            id: "ret-report-b",
            text: "Reports should never read a live system.",
            why: "Too strong, and not what this shows. What this reader " +
              "needs is a value that holds still."
          },
          {
            id: "ret-report-c",
            fits: true,
            text: "It changes while the report is running.",
            why: "Two people run the same month and get two totals. A " +
              "snapshot is out of date and steady, which is what was wanted."
          }
        ]
      },
      {
        id: "ret-chain",
        text: "The status index is two minutes behind. The app cache reads " +
          "it every fifteen. How far behind can the cache be?",
        options: [
          {
            id: "ret-chain-a",
            fits: true,
            text: "About seventeen minutes: both delays add up.",
            why: "A change can miss a refresh by a moment and wait for the " +
              "next one, on top of the index's own delay."
          },
          {
            id: "ret-chain-b",
            text: "Fifteen minutes. The refresh interval is what matters.",
            why: "That would be true if the cache read the source. It reads " +
              "a copy that is itself behind."
          },
          {
            id: "ret-chain-c",
            text: "Two minutes. The index is what it reads.",
            why: "It reads the index rarely. The index being fresh does not " +
              "make the cache fresh."
          }
        ]
      },
      {
        id: "ret-choose",
        text: "A reader can be a day out of date but must not change while " +
          "it is read. Which place fits?",
        options: [
          {
            id: "ret-choose-a",
            text: "The status index, because it is close to the source.",
            why: "Closeness is not the requirement. The index changes " +
              "whenever the source does."
          },
          {
            id: "ret-choose-b",
            text: "Whichever is freshest at the moment it runs.",
            why: "Freshest and steadiest are different properties, and this " +
              "reader asked for the second one."
          },
          {
            id: "ret-choose-c",
            fits: true,
            text: "The reporting warehouse: old, and fixed until the next " +
              "load.",
            why: "A snapshot answers both halves of the requirement at once."
          }
        ]
      }
    ],
    fits: "Fits",
    rejected: "Does not follow"
  },

  /* --- what the learner has read ------------------------------------------ */

  found: {
    title: "Readers you have decided",
    lead: "Every reader you pointed somewhere and then selected to read. " +
      "These go into your note.",
    line: function (consumer, place, need, verdict) {
      return consumer + " → " + place + " — " + need + " — " + verdict;
    }
  },

  /* --- the learner's own value -------------------------------------------- */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Three lines about a value you read at work. Optional. They go into " +
      "the note as you type; nothing here is checked.",
    fields: [
      { id: "value", label: "A value you read that is a copy" },
      { id: "source", label: "Which system sets it, and what it travelled through" },
      { id: "age", label: "How old it can afford to be" }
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
        return "Nothing of your own is in the note. The readers you decided " +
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
    ready: "Ready. The clock is at 08:00 and all four places agree.",
    selectedPlace: function (name, holds) { return name + ". " + holds; },
    selectedConsumer: function (name, what) { return name + ". " + what; },
    taskDone: function (cue, reason) { return cue + ". " + reason; },
    stateDone: "Everything on this step is done.",
    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact -------------------------------------------------------- */

  artefactLeadPending: "Ready when you reach step 8, the recap.",
  artefactLead:
    "A note recording every reader you pointed somewhere, what it needed and " +
    "what the choice gives it. Fill in the three lines above and they go in " +
    "too.",
  artefactNotReady:
    "Work through to step 8 first. The note records the readers you " +
    "decided and why each one can live with what it reads.",
  artefactHeading: "Freshness, decided from the reader",
  artefactIntro:
    "Where each reader of one order status should read it from, how old the " +
    "value is allowed to be, and what the choice costs.",
  artefactReadersHeading: "Readers I decided",
  artefactAskHeading: "What to ask of any value you read",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "A value of my own",
  artefactNothingRead:
    "No reader was decided, so there is nothing to record here.",
  artefactNote:
    "The order this came from is an invented example, simplified: one " +
    "field, one day, four places and no product names. The delays are " +
    "declared rather than measured, and nothing in this note is a benchmark."
};
