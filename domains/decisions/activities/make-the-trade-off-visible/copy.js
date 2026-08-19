/* =========================================================================
   Make the trade-off visible — learner copy and comparison data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is the domain's own practice question: what would you have to
   believe for the other option to be right? The Foundational activity sorts
   statements; the Intermediate one draws what was found. This one takes
   three options that are all defensible, makes the priorities explicit, and
   shows the ranking moving as they change.

   THE MODEL IS ORDINAL AND IT IS SHOWN. Each option is rated strong,
   adequate or weak against four criteria. Each criterion is weighted
   ignore, matters or decisive by the LEARNER. The total is the sum of
   rating times weight, and the arithmetic is on the page. It is a teaching
   device for making a preference explicit, and the activity says so in
   those words, twice.

   THIS IS NOT A SCORE OF ARCHITECTURE QUALITY. It is a score of the
   learner's own stated priorities, which is a different thing: change the
   priorities and it changes, and the only claim it makes is that these
   priorities favour this option. The debrief and the limits panel both say
   that a number produced this way is an argument rather than a finding.

   THE RATINGS ARE THE SIMPLIFICATION. Real options are not strong, adequate
   or weak; they are better at some volumes and worse at others. Three levels
   is what makes the arithmetic legible, and it is the thing to be most
   careful about carrying into real work.

   WHAT MAKES IT ADVANCED
     * Every option wins under some set of priorities, and the checker
       enforces that.
     * Two of the five stances produce a TIE, which is the honest answer and
       the one a weighted model is worst at reporting.
     * There is no recommendation anywhere, at any point.
     * The closing task is not which option is right but what would have to
       change for the runner-up to win, which the activity computes and does
       not hand over until the learner has committed to a decision.

   DENISTON WATER is invented, and so is every rating in the table.
   ========================================================================= */

/* The argument, declared so scripts/check-scenario.py holds the activity to
   it: every option wins somewhere, and every option is offered everywhere.
   An activity where one option won every stance would teach a
   recommendation. */
var SCENARIO_RULES = {
  minDistinctFits: 3,
  exerciseAllPatterns: true
};

/* How a weight multiplies a rating. Ordinal, small, and on the page: a
   scheme the learner cannot inspect is a scheme they have to trust. */
var WEIGHTS = [
  { id: "ignore", label: "Ignore it", factor: 0 },
  { id: "matters", label: "It matters", factor: 1 },
  { id: "decisive", label: "It decides it", factor: 2 }
];

var RATINGS = [
  { id: "strong", label: "Strong", value: 2 },
  { id: "adequate", label: "Adequate", value: 1 },
  { id: "weak", label: "Weak", value: 0 }
];

var COPY = {

  title: "Make the trade-off visible",

  lead:
    "Three options, four things that matter, and a ranking that changes " +
    "every time you say what matters most.",

  scenarioBadge: "Fictional client — invented ratings",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "make a preference explicit instead of arguing about the options;",
      "say what would have to change for the runner-up to win;",
      "recognise a tie, and why a weighted model is worst at reporting one;",
      "record a decision so that somebody can disagree with the reasoning " +
      "rather than with you."
    ]
  },

  gate: {
    legend:
      "Three ways to get job information to a field engineer. Before you see " +
      "what matters to anybody, which would you pick?",
    options: [
      { value: "online", label: "A live connection, no offline working" },
      { value: "cached", label: "An app that holds the day's jobs and syncs back" },
      { value: "paper", label: "Printed run sheets and a phone-in process" }
    ],
    error: "Choose one to open the comparison.",
    submit: "Record my answer and open the comparison",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked, and quoted back at the end beside what you decided. " +
      "All three are reasonable in front of a table nobody has weighted."
  },

  brief: {
    title: "Deniston Water",
    body: [
      "Deniston Water runs about four hundred field engineers across a rural " +
      "region. Each of them starts the day with a list of jobs, and the list " +
      "changes: emergencies are added, and jobs are reassigned.",
      "Three options are on the table. All three have been built by " +
      "somebody, somewhere, and all three are defensible.",
      "Nothing below recommends any of them. What it does is let you say " +
      "what matters, and watch what that commits you to."
    ]
  },

  workspaceLead:
    "Set how much each of the four things matters. The ranking underneath is " +
    "the sum of each option's rating multiplied by the weight you gave, and " +
    "the arithmetic is shown so you can disagree with it.",

  optionsTitle: "The three options",
  criteriaTitle: "What matters, and how much",
  rankingTitle: "What your priorities favour",
  workingTitle: "The arithmetic",
  flipTitle: "What would have to change",

  ratingLabel: "Rating",
  weightLabel: function (name) { return "How much does this matter: " + name; },

  modelWarning:
    "This is a teaching device for making a preference explicit. It is not a " +
    "measure of architecture quality: it scores your stated priorities, and " +
    "it changes when you change them.",

  tieCue: "A tie, and that is the honest answer",
  tieBody:
    "Two options come out level on your priorities. A weighted model is " +
    "worst at exactly this: it will report a winner as soon as one rating " +
    "moves, and nothing about the options has changed.",

  noWeights:
    "Nothing weighted yet. With everything ignored, every option scores " +
    "nothing, which is a fair description of a decision nobody has stated a " +
    "priority for.",

  flipLead: function (leader, runner) {
    return "Your priorities currently favour " + leader + ". For " + runner +
      " to lead instead:";
  },
  flipNone:
    "Nothing you could change about the weights alone would put another " +
    "option in front. That is worth knowing: it means the decision does not " +
    "turn on priorities, it turns on whether the ratings are right.",
  flipStep: function (criterion, from, to) {
    return "raise " + criterion + " from " + from.toLowerCase() + " to " +
      to.toLowerCase();
  },

  /* --- the three options ------------------------------------------------- */

  patterns: [
    {
      id: "pat-online",
      name: "Live connection only",
      what:
        "The engineer's device asks the scheduling system for the job list " +
        "whenever it is opened.",
      forWhat:
        "Nothing new to build, nothing held on the device, and nothing that " +
        "works without a signal."
    },
    {
      id: "pat-cached",
      name: "An app that holds the day's jobs",
      what:
        "The device downloads the day's list in the depot and sends its " +
        "results back when it next has a signal.",
      forWhat:
        "Works anywhere, at the cost of a real piece of software and a list " +
        "that can be out of date."
    },
    {
      id: "pat-paper",
      name: "Printed run sheets",
      what:
        "The list is printed at the depot, and changes are handled by a " +
        "phone call to the control room.",
      forWhat:
        "Works everywhere and needs almost nothing built, at the cost of a " +
        "day-old list and no record of what was actually done."
    }
  ],

  /* --- the four criteria, and how each option rates ---------------------- */

  criteria: [
    {
      id: "crit-coverage",
      name: "Works where there is no signal",
      note:
        "Roughly half the region has no usable mobile coverage on any given " +
        "day.",
      ratings: {
        "pat-online": "weak",
        "pat-cached": "strong",
        "pat-paper": "strong"
      },
      why: {
        "pat-online": "Without a signal there is no job list at all.",
        "pat-cached": "The list is on the device before the engineer leaves.",
        "pat-paper": "Paper does not need a signal."
      }
    },
    {
      id: "crit-freshness",
      name: "The list is current",
      note:
        "Emergencies are added during the day, and jobs are reassigned " +
        "between engineers.",
      ratings: {
        "pat-online": "strong",
        "pat-cached": "adequate",
        "pat-paper": "weak"
      },
      why: {
        "pat-online": "Every time it is opened it shows what is true now.",
        "pat-cached": "As current as the last sync, which may be this morning.",
        "pat-paper": "As current as the moment it was printed."
      }
    },
    {
      id: "crit-cost",
      name: "What it costs to build and run",
      note:
        "Deniston has one small development team and no budget line for this " +
        "year.",
      ratings: {
        "pat-online": "strong",
        "pat-cached": "weak",
        "pat-paper": "adequate"
      },
      why: {
        "pat-online": "The scheduling system already offers what is needed.",
        "pat-cached": "A device application, a sync mechanism, and both of " +
          "them for years.",
        "pat-paper": "Printing and a control room that already exists."
      }
    },
    {
      id: "crit-record",
      name: "The engineer can prove what was done",
      note:
        "Some jobs are on regulated assets, and the record is what an " +
        "inspector reads.",
      ratings: {
        "pat-online": "strong",
        "pat-cached": "strong",
        "pat-paper": "weak"
      },
      why: {
        "pat-online": "The result is entered into the system at the time.",
        "pat-cached": "The result is captured on the device and syncs back.",
        "pat-paper": "A note on a sheet, typed up by somebody else later."
      }
    }
  ],

  stancesTitle: "Five people, five stances",
  stancesLead:
    "Each of them has said what matters to them. Which option would that " +
    "person end up with? Set the weights above if it helps; nothing here " +
    "reads them.",
  stanceChoose: function (who) { return "What " + who + " would end up with"; },
  stancesDone:
    "All five answered. The decision is below, and it is yours rather than " +
    "any of theirs.",

  /* --- five stances, and what each favours -------------------------------
     These are the checker's `req-` blocks, and they are also the closing
     task. Two of them declare two fitting options, because two of them
     genuinely tie — an activity that reported a winner for all five would be
     teaching the model rather than the subject. */

  requirements: [
    {
      id: "req-stance-signal",
      statement:
        "“Half my patch has no signal. Nothing else matters until that " +
        "is solved.”",
      source: "A district supervisor",
      choices: ["pat-online", "pat-cached", "pat-paper"],
      fits: ["pat-cached", "pat-paper"],
      onFit: {
        cue: "Two options, level",
        body: [
          "Coverage alone does not separate the app from the paper: both " +
          "work without a signal, and the live connection does not.",
          "One criterion made decisive on its own almost never picks a " +
          "winner. It rules one out, which is useful and is not the same " +
          "thing."
        ]
      },
      onMiss: {
        "pat-online": {
          cue: "It is the one this rules out",
          body: [
            "A live connection is the only option that stops working where " +
            "there is no signal.",
            "If this supervisor is right about the region, this is the " +
            "option the decision has to argue against rather than for."
          ]
        }
      }
    },
    {
      id: "req-stance-inspector",
      statement:
        "“If we cannot prove what was done on a regulated asset, none " +
        "of the rest matters.”",
      source: "The compliance manager",
      choices: ["pat-cached", "pat-paper", "pat-online"],
      fits: ["pat-online", "pat-cached"],
      onFit: {
        cue: "Two options, level again",
        body: [
          "Both the live connection and the app capture the result where the " +
          "work happened. Paper does not: somebody types it up afterwards, " +
          "and that is the version an inspector reads.",
          "Notice that this stance and the coverage stance rule out " +
          "different options. Together they leave one, and neither of them " +
          "on its own does."
        ]
      },
      onMiss: {
        "pat-paper": {
          cue: "It is the one this rules out",
          body: [
            "A note on a sheet, typed up later by somebody who was not " +
            "there, is the weakest record on the table.",
            "That may still be acceptable. It is a decision somebody has to " +
            "make with the compliance manager in the room."
          ]
        }
      }
    },
    {
      id: "req-stance-budget",
      statement:
        "“There is no budget line for this and one small team. " +
        "Whatever we do has to be nearly free.”",
      source: "The delivery manager",
      choices: ["pat-paper", "pat-online", "pat-cached"],
      fits: ["pat-online"],
      onFit: {
        cue: "One option, clearly",
        body: [
          "Cost decisive puts the live connection in front on its own: the " +
          "scheduling system already offers what is needed and there is " +
          "nothing to build.",
          "It is also the option the coverage stance rules out entirely. " +
          "This is the real decision, and no amount of arithmetic settles it."
        ]
      },
      onMiss: {
        "pat-cached": {
          cue: "It is the most expensive thing on the table",
          body: [
            "A device application and a sync mechanism, built by a small " +
            "team, and then maintained for as long as engineers carry it.",
            "That may well be worth it. It is not what this stance would " +
            "choose."
          ]
        },
        "pat-paper": {
          cue: "Cheap, and not the cheapest",
          body: [
            "Printing and a control room are close to free, and the live " +
            "connection needs nothing built at all.",
            "The gap between them is small, which is the sort of thing a " +
            "weighted model hides."
          ]
        }
      }
    },
    {
      id: "req-stance-emergency",
      statement:
        "“We reassign jobs all day. An engineer working from this " +
        "morning's list is the actual problem.”",
      source: "The control room manager",
      choices: ["pat-cached", "pat-online", "pat-paper"],
      fits: ["pat-online"],
      onFit: {
        cue: "One option, clearly",
        body: [
          "Only the live connection shows what is true now. The app shows " +
          "what was true at the last sync, and paper shows what was true at " +
          "the printer.",
          "Two stances now favour the live connection and one rules it out. " +
          "That is what a real decision looks like, and it is why the " +
          "ranking is not the answer."
        ]
      },
      onMiss: {
        "pat-cached": {
          cue: "Better than paper, and not current",
          body: [
            "A sync in the depot and another when a signal appears is a " +
            "genuine improvement on a printout.",
            "It is still a list from earlier, and the control room manager's " +
            "complaint is about exactly that."
          ]
        },
        "pat-paper": {
          cue: "It is the one this rules out",
          body: [
            "A printout is as current as the moment it was printed and never " +
            "gets better."
          ]
        }
      }
    },
    {
      id: "req-stance-combined",
      statement:
        "“Coverage decides it, and the record still has to hold up.”",
      source: "The head of field operations, after the other four",
      choices: ["pat-paper", "pat-cached", "pat-online"],
      fits: ["pat-cached"],
      onFit: {
        cue: "Two criteria, and now there is a winner",
        body: [
          "Coverage decisive rules out the live connection; the record " +
          "mattering rules out paper. What is left is the app, and it is " +
          "left rather than chosen.",
          "This is the useful shape of a trade-off argument: not which " +
          "option is best, but which survives the two things nobody will " +
          "give up.",
          "It is also the most expensive option, and the delivery manager is " +
          "still in the room."
        ]
      },
      onMiss: {
        "pat-online": {
          cue: "Coverage rules it out",
          body: [
            "Whatever it does for the record, it does nothing without a " +
            "signal, and coverage was made decisive here."
          ]
        },
        "pat-paper": {
          cue: "The record rules it out",
          body: [
            "Paper handles coverage perfectly and produces the weakest " +
            "record on the table."
          ]
        }
      }
    }
  ],

  /* --- the decision -------------------------------------------------- */

  decision: {
    title: "Now record it",
    lead:
      "Choose the option you would take to a decision record, and write the " +
      "sentence that would let somebody disagree with your reasoning rather " +
      "than with you.",
    legend: "The option I would record",
    rationaleLabel: "Why this one, in your words",
    rationaleHint:
      "One or two sentences. The reason, not the choice, and not a summary " +
      "of the ranking.",
    triggerLabel: "What would make you revisit it?",
    triggerHint: "A condition, not a date.",
    confirm: "Record the decision",
    recorded: function (name) {
      return "Recorded: " + name + ". What would have to change for the " +
        "runner-up is below.";
    },
    incomplete:
      "Choose an option and write a reason. The trade-off is the reason, not " +
      "the ranking."
  },

  debrief: {
    title: "What the table showed",
    sections: [
      {
        heading: "Every option won something",
        body: [
          "Cost decisive favours the live connection. Coverage decisive " +
          "rules it out. Coverage and the record together leave the app, and " +
          "the app is the most expensive thing on the table.",
          "No option on this board is wrong, and the ranking never told you " +
          "which to take. What it did was make the disagreement legible."
        ]
      },
      {
        heading: "Two of the five stances tied",
        body: [
          "One criterion made decisive on its own usually rules an option " +
          "out rather than choosing one. That is genuinely useful and it is " +
          "not a decision.",
          "A weighted model reports a winner the moment one rating moves, " +
          "with nothing about the options having changed. Treat a narrow " +
          "lead as a tie, and say so out loud."
        ]
      },
      {
        heading: "The number was never the argument",
        body: [
          "The arithmetic on this page exists to make a preference explicit, " +
          "so that two people arguing about options discover they are " +
          "actually disagreeing about priorities.",
          "That is the whole value of it. A decision record that says " +
          "“scored highest” has recorded the model; one that says " +
          "which two things nobody will give up has recorded the decision."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Strong, adequate and weak are a simplification, and they are the " +
        "thing to be most careful about carrying into real work. Real " +
        "options are better at some volumes and worse at others, and none " +
        "of that fits in three levels.",
        "Every rating in the table is invented. Nothing here is evidence " +
        "about field working, mobile coverage or device applications.",
        "The four criteria were given. Choosing which four is most of the " +
        "job, and a criterion nobody wrote down has a weight of zero " +
        "whatever anybody believes.",
        "Nothing is costed in money, and nothing is sequenced. Both regularly " +
        "decide choices of this shape.",
        "A weighted comparison is one technique among several, and it is " +
        "poor at anything with a threshold in it — a rating that is fine " +
        "until it is catastrophic cannot be represented on a scale at all."
      ]
    }
  },

  announce: {
    opened: "Comparison open. Three options, four criteria.",
    weighted: function (criterion, weight) {
      return criterion + ": " + weight + ".";
    },
    ranked: function (leader, total) {
      return "Your priorities favour " + leader + ", on " + total + ".";
    },
    tied: "Two options are level on your priorities.",
    stance: function (cue) { return cue + "."; },
    recorded: "Decision recorded. The debrief and your note are below."
  },

  artefactTitle: "Take this away",
  artefactLeadPending:
    "Ready once you have weighted the criteria and recorded a decision.",
  artefactLead:
    "A decision record with the trade-off in it: the options, how they rate, " +
    "what you said mattered, what you chose and why, and what would have to " +
    "change for the runner-up.",
  artefactNotReady:
    "Weight at least one criterion and record a decision. The note is built " +
    "from your own priorities.",
  artefactHeading: "Decision record — field job information",
  artefactPrediction: function (label) {
    return "Before weighting anything, I would have chosen: " + label + ".";
  },
  artefactOptionsTitle: "Options considered",
  artefactPrioritiesTitle: "What we said mattered",
  artefactDecisionTitle: "Decision",
  artefactFlipTitle: "What would reopen it",
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "A narrow lead is a tie. Say so rather than reporting a winner.",
    "Record which two things nobody will give up, not which option scored.",
    "Any criterion nobody wrote down weighs nothing, whatever anybody believes."
  ],
  artefactNote:
    "Built from an ordinal comparison used as a teaching device. The ranking " +
    "in it scores stated priorities rather than architecture quality, every " +
    "rating is invented, and Deniston Water does not exist."
};
