/* =========================================================================
   Which facts change the design? — learner copy and case data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is triage. Discovery produces more facts than any design needs,
   and the Foundational activity in this domain teaches a learner to gather
   them. This one teaches the next thing: holding a fact against the decisions
   that are actually open, and being willing to say that a true, interesting,
   carefully sourced fact changes nothing you would do.

   THE MODEL. Three decisions are open. Nine facts arrive. For each fact the
   learner says which of the open decisions it moves — none, one, or more than
   one. `pat-` ids are the open DECISIONS rather than categories of statement,
   which is what makes this activity different in kind from the Foundational
   one in Decisions and Trade-offs: there the question is what sort of thing a
   sentence is; here it is what a sentence does to work already in flight.

   THREE FACTS CHANGE NOTHING, and that is the argument. An activity where
   every fact mattered would teach that discovery is collection.

   WHAT THIS MUST NOT TEACH: how to make any of the three decisions. The
   learner never chooses hosting, or an integration mechanism, or an
   availability target. They say only which decision a fact bears on. Making
   the decisions belongs to Decisions and Trade-offs, and to the domains that
   own each mechanism.

   THE ORGANISATION is Meridian Health, invented, and deliberately not Contoso
   Retail: this activity is about a set of open decisions rather than about an
   estate, and a second organisation keeps the two apart.
   ========================================================================= */

/* Declared so scripts/check-scenario.py holds this activity to the two things
   that are its argument: every open decision is moved by something, and the
   facts do not all point at one decision. */
var SCENARIO_RULES = {
  minDistinctFits: 3,
  exerciseAllPatterns: true
};

var COPY = {

  title: "Which facts change the design?",

  lead:
    "Three decisions are open. Nine facts have arrived. Most discovery is " +
    "working out which of them meet.",

  scenarioBadge: "Fictional client — invented facts",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "hold a new fact against the decisions that are actually open;",
      "say that a true and well-sourced fact changes nothing you would do;",
      "notice when one fact bears on two decisions at once;",
      "explain why a fact matters, in terms of the option it removes."
    ]
  },

  gate: {
    legend:
      "Of nine facts gathered in a fortnight of discovery, how many would " +
      "you expect to change a decision?",
    options: [
      { value: "most", label: "Most — that is what the fortnight was for" },
      { value: "half", label: "Around half" },
      { value: "few", label: "A third or fewer" }
    ],
    error: "Choose one to open the board.",
    submit: "Record my answer and open the board",
    readback: function (label) { return "You said: " + label; },
    note:
      "Nothing is marked. It is here so the answer is something you can " +
      "compare against rather than something you are told."
  },

  brief: {
    title: "Where the work has got to",
    body: [
      "Meridian Health runs a patient booking service. A fortnight of " +
      "discovery has just finished, and three decisions are open.",
      "Every fact below is true, sourced, and was worth gathering. That is " +
      "not the question. The question is which of the three decisions each " +
      "one moves."
    ]
  },

  openTitle: "The three open decisions",

  workspaceLead:
    "Take one fact at a time. Choose which open decision it moves, or say " +
    "that it moves none of them. The board on the right records what you " +
    "decide.",

  progress: function (step, total) {
    return "Fact " + step + " of " + total + ".";
  },

  chooseLegend: "Which open decision does this fact move?",
  sourceLabel: "Source",
  continueLabel: "Next fact",
  finishLabel: "See what nine facts came to",
  resetMessage: "The board is clear and the facts are unread again.",

  boardTitle: "What each fact moved",
  boardEmpty: "Nothing placed yet. Each fact appears here as you place it.",

  /* --- the three open decisions, plus the honest fourth answer ---------- */

  patterns: [
    {
      id: "pat-hosting",
      name: "Where the booking service runs",
      what: "In Meridian's own data centre, or on somebody else's platform.",
      forWhat:
        "A decision about where software runs and who operates it."
    },
    {
      id: "pat-records",
      name: "How patient records are reached",
      what: "Read from the records system each time, or held as a copy.",
      forWhat:
        "A decision about where a value is read from, and how old it may be."
    },
    {
      id: "pat-availability",
      name: "What happens when booking is unavailable",
      what: "Nothing, a queue, or a fallback that takes bookings by phone.",
      forWhat:
        "A decision about the behaviour the service is designed to have when " +
        "something is not there."
    },
    {
      id: "pat-none",
      name: "None of them",
      what: "True, worth knowing, and it moves nothing that is open.",
      forWhat:
        "A fact that belongs in the record and changes no decision in flight."
    }
  ],

  /* --- the nine facts ----------------------------------------------------
     Ordered so the first two are unambiguous and single-answer, the middle
     ones introduce the honest none, and the last two bear on two decisions
     at once. The last is the hardest: it looks decisive and is not. */

  requirements: [

    {
      id: "req-datacentre-lease",
      statement:
        "The lease on Meridian's data centre ends in fourteen months and " +
        "will not be renewed.",
      source: "The signed lease, and a board minute",
      choices: ["pat-records", "pat-hosting", "pat-none", "pat-availability"],
      fits: ["pat-hosting"],
      onFit: {
        cue: "It removes an option",
        body: [
          "Running the booking service in Meridian's own data centre stops " +
          "being available within the life of this design.",
          "That is the strongest thing a fact can do: it does not weigh " +
          "against an option, it takes it off the table."
        ]
      },
      onMiss: {
        "pat-records": {
          cue: "It touches this, and does not move it",
          body: [
            "Moving out of a building changes where things run. It says " +
            "nothing about whether a record is read live or held as a copy — " +
            "both would follow the service wherever it went.",
            "A fact that affects the same systems is not the same as a fact " +
            "that moves the decision."
          ]
        },
        "pat-availability": {
          cue: "Not this one",
          body: [
            "A move is a project risk and a real one. The behaviour the " +
            "service should have when it is unavailable is the same question " +
            "before the move and after it.",
            "Risk to a decision's delivery is not the same as evidence about " +
            "the decision."
          ]
        },
        "pat-none": {
          cue: "This one does move something",
          body: [
            "One of the three open decisions is where the booking service " +
            "runs, and this fact removes one of its two options outright.",
            "Worth revisiting: it is the clearest case on the board."
          ]
        }
      }
    },

    {
      id: "req-records-api",
      statement:
        "The patient records system answers a query in well under a second, " +
        "and its supplier supports live queries at this volume.",
      source: "The supplier's support statement, and a load test",
      choices: ["pat-availability", "pat-records", "pat-hosting", "pat-none"],
      fits: ["pat-records"],
      onFit: {
        cue: "It opens an option",
        body: [
          "Reading the record live was in doubt, and this fact removes the " +
          "doubt. Both options are now genuinely available.",
          "A fact that opens an option is as useful as one that closes one, " +
          "and is much rarer."
        ]
      },
      onMiss: {
        "pat-hosting": {
          cue: "Not this one",
          body: [
            "How quickly the records system answers does not say where the " +
            "booking service should run.",
            "It would if the answer depended on being in the same building. " +
            "Nothing here says it does."
          ]
        },
        "pat-availability": {
          cue: "Nearly, and not yet",
          body: [
            "A live read makes booking depend on the records system being " +
            "there, which is about availability. But this fact says the read " +
            "is possible, not that it is chosen.",
            "It becomes an availability fact the moment the live read is " +
            "decided on. That is the next decision, not this one."
          ]
        },
        "pat-none": {
          cue: "This one does move something",
          body: [
            "How patient records are reached is one of the three open " +
            "decisions, and this fact settles whether one of its options is " +
            "possible at all."
          ]
        }
      }
    },

    /* The first honest none. Deliberately interesting, well sourced, and
       about a system the learner has already met. */
    {
      id: "req-records-upgrade",
      statement:
        "The patient records system will be upgraded to its supplier's next " +
        "major version in about two years.",
      source: "The supplier's published roadmap",
      choices: ["pat-records", "pat-none", "pat-hosting", "pat-availability"],
      fits: ["pat-none"],
      onFit: {
        cue: "Nothing, for now",
        body: [
          "It is true, it is sourced, and it is worth having in the record. " +
          "It changes none of the three decisions that are open today.",
          "Facts like this are what a revisit trigger is for: it belongs " +
          "beside the records decision as the thing that would reopen it, " +
          "not as evidence for making it."
        ]
      },
      onMiss: {
        "pat-records": {
          cue: "It will, and it does not yet",
          body: [
            "A future version might change the interface, or might not. " +
            "Nothing published says which, so there is nothing here to " +
            "design against.",
            "Treating a roadmap as evidence is how a design ends up serving " +
            "a system that was never built."
          ]
        },
        "pat-hosting": {
          cue: "Not this one",
          body: [
            "The records system's version has no bearing on where Meridian " +
            "runs its own booking service."
          ]
        },
        "pat-availability": {
          cue: "Not this one",
          body: [
            "An upgrade in two years is an outage to plan for on the day. It " +
            "is not evidence about the behaviour the service should have " +
            "when booking is unavailable."
          ]
        }
      }
    },

    {
      id: "req-clinic-phones",
      statement:
        "Every clinic reception already takes bookings by telephone, and did " +
        "so throughout the last outage.",
      source: "Reception logs from the outage in March",
      choices: ["pat-hosting", "pat-availability", "pat-none", "pat-records"],
      fits: ["pat-availability"],
      onFit: {
        cue: "The fallback already exists",
        body: [
          "A fallback that is already running, already staffed and already " +
          "used is a very different starting point from one that would have " +
          "to be built.",
          "It does not decide the question. It changes what the options " +
          "cost, which is the second most useful thing a fact can do."
        ]
      },
      onMiss: {
        "pat-none": {
          cue: "This one does move something",
          body: [
            "One of the three open decisions is what happens when booking is " +
            "unavailable, and this fact says one of the answers is already " +
            "in place at no additional cost."
          ]
        },
        "pat-hosting": {
          cue: "Not this one",
          body: [
            "A telephone fallback works wherever the booking service runs.",
            "It would bear on hosting if the fallback depended on being in " +
            "the building. It does not."
          ]
        },
        "pat-records": {
          cue: "Not this one",
          body: [
            "Taking a booking by telephone says nothing about where the " +
            "patient record is read from when the service is running."
          ]
        }
      }
    },

    /* The second honest none. This one is a genuine constraint on the
       project and still moves no open decision. */
    {
      id: "req-training",
      statement:
        "Reception staff cannot be released for training between November " +
        "and February.",
      source: "The staffing calendar, agreed with the union",
      choices: ["pat-availability", "pat-none", "pat-records", "pat-hosting"],
      fits: ["pat-none"],
      onFit: {
        cue: "Nothing, for now",
        body: [
          "It is a hard constraint and it will shape the plan. It does not " +
          "change which of the three architectural options is right.",
          "A constraint on delivery and a constraint on design are different " +
          "things. Both belong in the record; only one belongs in this " +
          "column."
        ]
      },
      onMiss: {
        "pat-availability": {
          cue: "Close, and it is about the plan",
          body: [
            "If a fallback needed training, this would set when it could go " +
            "live. It would still not change whether a fallback is the right " +
            "answer.",
            "That distinction is the whole of this activity."
          ]
        },
        "pat-hosting": {
          cue: "Not this one",
          body: [
            "Where the software runs is not something reception staff are " +
            "trained on."
          ]
        },
        "pat-records": {
          cue: "Not this one",
          body: [
            "A training window says nothing about where a record is read " +
            "from."
          ]
        }
      }
    },

    /* The third honest none, and the one that most looks like it matters. */
    {
      id: "req-satisfaction",
      statement:
        "Patient satisfaction with booking fell by a fifth over the last " +
        "two years.",
      source: "The annual patient survey",
      choices: ["pat-records", "pat-hosting", "pat-availability", "pat-none"],
      fits: ["pat-none"],
      onFit: {
        cue: "It is why, not what",
        body: [
          "It is the reason this work exists, and it is the thing to put in " +
          "front of anybody who asks whether it is worth doing.",
          "It still does not distinguish between any two options in front of " +
          "you. A fact that supports doing something is not a fact that " +
          "chooses how."
        ]
      },
      onMiss: {
        "pat-availability": {
          cue: "It would, with one more thing",
          body: [
            "If the survey said WHY satisfaction fell, and the answer was " +
            "outages, it would move this decision decisively.",
            "It does not say. That missing sentence is worth more than " +
            "everything else on this board, and it is the question to ask " +
            "next."
          ]
        },
        "pat-records": {
          cue: "Not on what it says",
          body: [
            "Nothing in the survey mentions stale information, so there is " +
            "nothing here that bears on where a record is read from."
          ]
        },
        "pat-hosting": {
          cue: "Not this one",
          body: [
            "Patients do not experience where software runs. They experience " +
            "what it does."
          ]
        }
      }
    },

    {
      id: "req-network",
      statement:
        "The link between the clinics and the data centre drops for a few " +
        "minutes about once a week.",
      source: "Twelve months of network monitoring",
      choices: ["pat-none", "pat-availability", "pat-hosting", "pat-records"],
      fits: ["pat-availability"],
      onFit: {
        cue: "It makes the question real",
        body: [
          "The behaviour when booking is unavailable stops being a " +
          "hypothetical and becomes something that happens weekly.",
          "A decision about a rare event and a decision about a weekly one " +
          "are not the same decision."
        ]
      },
      onMiss: {
        "pat-hosting": {
          cue: "Worth arguing, and it is a second step",
          body: [
            "You could argue the link matters less if the service is not in " +
            "the data centre. That is a conclusion drawn from this fact plus " +
            "a design idea, rather than the fact itself.",
            "Keep the two apart while triaging, or every fact ends up moving " +
            "every decision."
          ]
        },
        "pat-records": {
          cue: "Not on its own",
          body: [
            "It would bear on this if the records system were on the far " +
            "side of that link. Nothing here says it is.",
            "That is a question worth asking, and it is not yet a fact."
          ]
        },
        "pat-none": {
          cue: "This one does move something",
          body: [
            "A weekly interruption is direct evidence about what the service " +
            "should do when it is unavailable."
          ]
        }
      }
    },

    /* Two decisions at once, and the pairing is genuine rather than a
       technicality. */
    {
      id: "req-records-onsite",
      statement:
        "The patient records system runs on a server in the same data " +
        "centre, and its supplier will not expose it outside the network.",
      source: "The supplier's contract, and a network diagram",
      choices: ["pat-hosting", "pat-records", "pat-availability", "pat-none"],
      fits: ["pat-hosting", "pat-records"],
      onFit: {
        cue: "Two decisions at once",
        body: [
          "Where the booking service runs is now tied to how it reaches " +
          "records: a live read means being inside that network, and being " +
          "outside it means holding a copy.",
          "Two decisions that looked separate are one decision with two " +
          "faces. Finding that out is worth more than either answer.",
          "It is also why the data centre lease matters more than it first " +
          "appeared."
        ]
      },
      onMiss: {
        "pat-availability": {
          cue: "It follows from this, and is not this",
          body: [
            "Once you have chosen the live read, availability becomes a " +
            "consequence of it. That is a later step.",
            "This fact constrains where the service can run and how it can " +
            "read. What that then costs is the next question."
          ]
        },
        "pat-none": {
          cue: "This one moves two",
          body: [
            "It removes a combination rather than a single option, which is " +
            "why it is easy to miss.",
            "Worth another look: read it against each of the three decisions " +
            "in turn."
          ]
        }
      }
    },

    /* The last one: it reads as decisive and is the weakest fact here. */
    {
      id: "req-board-cloud",
      statement:
        "The board has said it would prefer new services to run on somebody " +
        "else's platform.",
      source: "A line in the last board pack",
      choices: ["pat-availability", "pat-hosting", "pat-none", "pat-records"],
      fits: ["pat-hosting"],
      onFit: {
        cue: "A preference, and it is still a fact about the decision",
        body: [
          "It is not evidence about the systems. It is evidence about who " +
          "will have to be persuaded, and that is a real input to a hosting " +
          "decision.",
          "Record it as what it is. A preference dressed up as a requirement " +
          "is how a design ends up with a rationale nobody believes."
        ]
      },
      onMiss: {
        "pat-none": {
          cue: "Defensible, and it costs you",
          body: [
            "Read strictly, a preference is not evidence, and filing it here " +
            "is an honest position.",
            "It has a cost. The hosting decision will be taken to that board, " +
            "and a design that has not recorded what they already think will " +
            "be surprised by it."
          ]
        },
        "pat-availability": {
          cue: "Not this one",
          body: [
            "Nothing in a hosting preference says what should happen when " +
            "booking is unavailable."
          ]
        },
        "pat-records": {
          cue: "Not on its own",
          body: [
            "It bears on this only through the fact about the records " +
            "supplier's network. On its own it says nothing about how a " +
            "record is reached."
          ]
        }
      }
    }
  ],

  debrief: {
    title: "What nine facts came to",
    sections: [
      {
        heading: "Three of nine changed nothing",
        body: [
          "A roadmap, a training window and a satisfaction figure. All true, " +
          "all sourced, all worth having, and none of them distinguishes " +
          "between any two options that are open.",
          "That is not a failure of discovery. It is what discovery looks " +
          "like when it is done honestly, and the ability to say it is what " +
          "separates a two-week discovery from a six-week one."
        ]
      },
      {
        heading: "One fact moved two decisions",
        body: [
          "The records supplier's network constraint tied hosting and record " +
          "access together. Two things that were being decided separately " +
          "turned out to be one decision with two faces.",
          "Those are the facts worth the fortnight. They are also the ones " +
          "most often filed under a single heading and lost."
        ]
      },
      {
        heading: "The best question on the board is one nobody asked",
        body: [
          "The satisfaction survey says booking got worse and does not say " +
          "why. If the answer were outages, it would settle the availability " +
          "decision on its own.",
          "Noticing which missing fact would be decisive is the same skill as " +
          "noticing which present fact is not."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Nothing here decides any of the three questions. Which fact bears " +
        "on which decision is a different skill from making the decision, " +
        "and the second one belongs to Decisions and Trade-offs.",
        "Real discovery does not arrive as nine tidy statements with the " +
        "open decisions written down beside them. Getting to that state is " +
        "most of the work.",
        "Meridian Health is invented. Every fact, source and figure here is " +
        "made up, and none of it is evidence about health services, records " +
        "systems or hosting.",
        "A fact that changes nothing today can become decisive tomorrow. " +
        "Nothing here should be read as a reason to stop recording one."
      ]
    }
  },

  announce: {
    opened: "The board is open. Nine facts, one at a time.",
    placed: function (cue) { return cue + "."; },
    finished:
      "All nine placed. What the fortnight came to is below, and your note " +
      "is ready."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once you have placed all nine facts.",
  artefactLead:
    "A triage of the discovery, showing which open decision each fact moves " +
    "and which facts move none. Yours, from your own placements.",
  artefactNotReady:
    "Place all nine facts first. The note records where you put them.",
  artefactHeading: "Discovery triage",
  artefactTableHead: "| Fact | Moves | Also moves |",
  artefactPrediction: function (label) {
    return "Before triaging, I expected: " + label.toLowerCase() + ".";
  },
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "A fact that moves nothing still belongs in the record, filed by subject.",
    "A fact that moves two decisions means those decisions are really one.",
    "The question worth asking next is the one whose answer would be decisive."
  ],
  artefactNote:
    "One triage of nine invented facts against three invented decisions, in " +
    "one twenty-minute exercise. It is not a discovery report, and a fact " +
    "recorded here as moving nothing may move a decision that is not open yet."
};
