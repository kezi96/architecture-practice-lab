/* =========================================================================
   Fit the requirement — learner copy and case data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is placement. Read the platform seam teaches a learner to name
   what a change IS. This asks them to decide where a requirement should go
   before anybody has built it, and to live with what that choice costs.

   FOUR PLACES, the same four the Foundational activity taught to read:
   configure it, extend it in the published seam, build beside it, or put it
   outside the platform altogether.

   WHAT MAKES IT INTERMEDIATE
     * More than one variable: supportability, upgrade friction, who operates
       it, how dependent on the vendor it leaves you, and how hard it is to
       leave.
     * Realistic ambiguity: three of the six requirements have more than one
       defensible placement, and the consequence names what each gives up.
     * The learner chooses and the consequence is visible.
     * The explanation connects the choice to the architecture rather than to
       a rule.

   IT IS NOT ADVANCED, and the line is worth stating. There is no release
   sequence, no migration, no cost of leaving worked through over time, and no
   competing requirement pulling the other way. Those are Inside or outside
   the platform?, which is where this domain ends.

   THE PLATFORM is Larkfield again — the same invented service management
   product as Read the platform seam — so a learner who did that activity is
   placing requirements in a product whose seam they already know.
   ========================================================================= */

/* Both are the argument: every place is a legitimate answer somewhere, and
   the six requirements do not all belong in the same one. */
var SCENARIO_RULES = {
  minDistinctFits: 4,
  exerciseAllPatterns: true
};

var COPY = {

  title: "Fit the requirement",

  lead:
    "Six things the business wants, and one bought platform. Deciding where " +
    "each of them goes is the whole job.",

  scenarioBadge: "Fictional platform — invented extension model",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "place a requirement against a platform's published seam;",
      "say who would operate the result, and who would be woken by it;",
      "weigh upgrade friction against fit rather than treating both as costs;",
      "recognise a requirement that is defensible in two places, and name " +
      "what each gives up."
    ]
  },

  gate: {
    legend:
      "Six requirements against one bought platform. Where do you expect " +
      "most of them to end up?",
    options: [
      { value: "inside", label: "Inside it — that is what it was bought for" },
      { value: "spread", label: "Spread across all four places" },
      { value: "outside", label: "Mostly beside or outside it" }
    ],
    error: "Choose one to open the backlog.",
    submit: "Record my answer and open the backlog",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. It is here so the shape of the answer is something " +
      "you compare against rather than something you are handed."
  },

  brief: {
    title: "Larkfield, and six things people want",
    body: [
      "Larkfield is the service management platform the organisation bought " +
      "two years ago. It ships an administration interface with several " +
      "hundred settings, and a published extension model with a documented, " +
      "versioned seam.",
      "Six requirements have arrived. Nothing has been built yet. For each " +
      "one, decide where it goes — and the question is not only whether it " +
      "CAN be done somewhere, but what doing it there commits the " +
      "organisation to."
    ]
  },

  workspaceLead:
    "For each requirement, choose where it belongs. Every choice has a " +
    "consequence at upgrade time, in who operates it, and in how easy it " +
    "would be to leave the platform later.",

  progress: function (step, total) {
    return "Requirement " + step + " of " + total + ".";
  },

  chooseLegend: "Where should this go?",
  sourceLabel: "Asked for by",
  continueLabel: "Next requirement",
  finishLabel: "See where the six ended up",
  resetMessage:
    "Every requirement is unplaced again and your own answer is cleared.",

  patterns: [
    {
      id: "pat-configure",
      name: "Configure it inside the platform",
      what: "Use a setting the product already ships.",
      forWhat:
        "Survives every upgrade, needs nobody to own it, and is limited to " +
        "what the vendor anticipated."
    },
    {
      id: "pat-extend",
      name: "Extend it in the published seam",
      what: "Write code where the vendor documents and versions it.",
      forWhat:
        "Reaches past what was anticipated, at the cost of somebody reading " +
        "release notes and owning the code."
    },
    {
      id: "pat-beside",
      name: "Build beside the platform",
      what: "A service you own, that talks to the platform's interfaces.",
      forWhat:
        "Your code, your release cycle, your operational burden — and the " +
        "platform stays standard."
    },
    {
      id: "pat-outside",
      name: "Put it outside the platform",
      what: "Somewhere else entirely: another system, or another supplier.",
      forWhat:
        "The platform is not involved at all, which is right when the work " +
        "was never its job."
    }
  ],

  requirements: [

    {
      id: "req-sla-clock",
      statement:
        "Incidents raised outside working hours should not count against the " +
        "response target until the next working day.",
      source: "The service desk manager",
      choices: ["pat-beside", "pat-configure", "pat-outside", "pat-extend"],
      fits: ["pat-configure"],
      onFit: {
        cue: "Configure it",
        body: [
          "Larkfield ships a service calendar. Working hours, holidays and " +
          "the clock that runs against a target are all settings.",
          "This is the outcome to look for first every time. It survives " +
          "every upgrade and nobody has to own it — and it is available only " +
          "because the vendor anticipated the need."
        ]
      },
      onMiss: {
        "pat-extend": {
          cue: "It would work, and it costs you for nothing",
          body: [
            "Writing a rule to pause the clock is entirely possible in the " +
            "published seam.",
            "You would then own code that does what a settings screen does, " +
            "and somebody would read release notes for it twice a year. " +
            "Extending past a setting that already exists is the most common " +
            "way a platform gets expensive."
          ]
        },
        "pat-beside": {
          cue: "The platform owns this",
          body: [
            "A separate service would have to know the calendar, watch every " +
            "incident and write the result back.",
            "Building beside is for work the platform should not be doing. " +
            "The response clock is the platform's own job."
          ]
        },
        "pat-outside": {
          cue: "It is the platform's own subject",
          body: [
            "Response targets against incidents are what a service " +
            "management platform is for."
          ]
        }
      }
    },

    {
      id: "req-site-risk",
      statement:
        "When an incident is raised for a site on the winter risk list, it " +
        "should be routed to the standby team and flagged on the board.",
      source: "The head of operations",
      choices: ["pat-outside", "pat-extend", "pat-configure", "pat-beside"],
      fits: ["pat-extend"],
      onFit: {
        cue: "Extend it",
        body: [
          "The routing rules screen handles teams and categories. It does " +
          "not know about a seasonal list somebody maintains in a " +
          "spreadsheet, and no setting will make it.",
          "This is what a published seam is for: behaviour the vendor did " +
          "not anticipate, in a place they did. The cost is real and small — " +
          "somebody owns a rule, and somebody reads the release notes."
        ]
      },
      onMiss: {
        "pat-configure": {
          cue: "Worth checking, and it does not reach",
          body: [
            "Always ask this question first, and here the answer is no: the " +
            "routing screen has no concept of a list that changes with the " +
            "season.",
            "A setting that nearly does it is not a setting that does it, and " +
            "bending one until it fits is how a platform becomes " +
            "unmaintainable without anybody writing a line of code."
          ]
        },
        "pat-beside": {
          cue: "It would work, and it is a lot of machinery",
          body: [
            "A service watching for new incidents and calling back to reroute " +
            "them would do this.",
            "You would be operating a second thing to change a decision the " +
            "platform makes, milliseconds after it made it. The seam exists " +
            "precisely so this does not have to be built."
          ]
        },
        "pat-outside": {
          cue: "It is the platform's own subject",
          body: [
            "Routing an incident is what this product does."
          ]
        }
      }
    },

    {
      id: "req-pricing",
      statement:
        "Quotes for contract customers should use the organisation's own " +
        "pricing rules, which change quarterly and are owned by finance.",
      source: "The commercial director",
      choices: ["pat-configure", "pat-beside", "pat-extend", "pat-outside"],
      fits: ["pat-beside", "pat-outside"],
      onFit: {
        cue: "Two defensible answers, and both keep it out of the platform",
        body: [
          "Beside it: a pricing service the organisation owns, that Larkfield " +
          "calls. Finance changes the rules on their own cycle, and the " +
          "platform stays standard.",
          "Outside it: pricing lives in the finance system, which is where " +
          "the rules already are, and Larkfield shows the answer.",
          "What both avoid is putting rules that change quarterly inside a " +
          "product that releases twice a year. Which of the two is right " +
          "depends on whether the finance system can answer a question in " +
          "the time a quote screen has, and nobody in this activity has " +
          "asked."
        ]
      },
      onMiss: {
        "pat-configure": {
          cue: "The screen exists and it will not hold this",
          body: [
            "Larkfield has a price list. It holds prices, not rules that " +
            "depend on a contract, a volume and a quarter.",
            "Reaching for a settings screen because it has the right name is " +
            "a recognisable way to get six months in and discover it never " +
            "reached."
          ]
        },
        "pat-extend": {
          cue: "Supported, and the wrong clock",
          body: [
            "The quote screen's pricing behaviour is not in the published " +
            "seam, so this would be a customisation past it, with the " +
            "upgrade cost that carries.",
            "Even if it were supported, the rules change four times a year " +
            "and the platform releases twice. Putting one inside the other " +
            "means every pricing change waits on a platform deployment."
          ]
        }
      }
    },

    {
      id: "req-survey",
      statement:
        "After an incident is closed, the customer should be sent a " +
        "satisfaction survey and the score recorded against the incident.",
      source: "The customer experience lead",
      choices: ["pat-extend", "pat-outside", "pat-configure", "pat-beside"],
      fits: ["pat-configure", "pat-outside"],
      onFit: {
        cue: "Two defensible answers, and they cost different things",
        body: [
          "Configure it: Larkfield ships a survey feature. It is basic, it " +
          "sends one question, and it is free of anything to own.",
          "Outside it: the organisation already pays for a survey tool that " +
          "does this properly, and Larkfield can hand it the details.",
          "The choice is between a worse survey that costs nothing to keep " +
          "and a better one that adds an integration and a second supplier. " +
          "Both are ordinary answers. Recording which one you took, and why, " +
          "is the part people skip."
        ]
      },
      onMiss: {
        "pat-extend": {
          cue: "Building what you already have",
          body: [
            "Writing a survey in the published seam is supported and is a " +
            "considerable amount of work to reproduce something that exists " +
            "twice over.",
            "The seam is for what neither the product nor the estate already " +
            "does."
          ]
        },
        "pat-beside": {
          cue: "Building what you already have",
          body: [
            "A survey service the organisation writes and runs itself would " +
            "work, and would be the most expensive of the four ways to send " +
            "one question."
          ]
        }
      }
    },

    {
      id: "req-asset-scan",
      statement:
        "The list of servers in the platform should match what is actually " +
        "running, and be refreshed nightly from the estate's own scanning " +
        "tool.",
      source: "The infrastructure manager",
      choices: ["pat-beside", "pat-configure", "pat-extend", "pat-outside"],
      fits: ["pat-outside"],
      onFit: {
        cue: "Outside it",
        body: [
          "Discovering what is running is not the platform's job, and it is " +
          "already somebody else's. The scanning tool knows; Larkfield needs " +
          "to be told.",
          "The interesting part is what this leaves behind: something has to " +
          "carry the answer across, and that something is an interface with " +
          "an owner, a failure behaviour and a freshness expectation. This " +
          "activity does not design it, and it should be written down."
        ]
      },
      onMiss: {
        "pat-configure": {
          cue: "Larkfield can hold the list and cannot find it",
          body: [
            "The configuration item list is a settings-managed part of the " +
            "product, and keeping it accurate by hand is exactly the problem " +
            "being complained about.",
            "Holding a list and discovering what is on it are different " +
            "capabilities."
          ]
        },
        "pat-extend": {
          cue: "Scanning is not the platform's job",
          body: [
            "You could write a scanner in the published seam. You would then " +
            "own a second scanner, in the wrong product, competing with the " +
            "one the estate already runs."
          ]
        },
        "pat-beside": {
          cue: "Close, and it duplicates something",
          body: [
            "A service beside the platform that scans and pushes would work.",
            "It is still a second scanner. Building beside is for work " +
            "nothing else does; here something already does it."
          ]
        }
      }
    },

    {
      id: "req-major-incident",
      statement:
        "During a major incident, one page should show every affected " +
        "service, the live customer impact, and the current holding " +
        "statement, updated as things change.",
      source: "The IT director, after the last one",
      choices: ["pat-configure", "pat-extend", "pat-beside", "pat-outside"],
      fits: ["pat-extend", "pat-beside"],
      onFit: {
        cue: "Two defensible answers, and this is the real argument",
        body: [
          "Extend it: the page lives in Larkfield, beside the incident it " +
          "describes, and the people using it are already signed in. It is " +
          "in the published seam, so it survives upgrades with somebody " +
          "reading release notes.",
          "Beside it: the page is a service the organisation owns. It can " +
          "show things Larkfield does not know — the status page, the " +
          "customer contact volumes — and it keeps working when Larkfield " +
          "does not.",
          "That last point is the one that decides it, and it is a question " +
          "nobody has asked yet: should the major incident page depend on the " +
          "platform that the major incident might be about?"
        ]
      },
      onMiss: {
        "pat-configure": {
          cue: "No dashboard will reach this",
          body: [
            "Larkfield ships dashboards, and none of them can show a holding " +
            "statement written for customers alongside impact from a system " +
            "the platform does not know about.",
            "This is the case where the answer is genuinely not " +
            "configuration, and the two hours spent proving it are two hours " +
            "well spent."
          ]
        },
        "pat-outside": {
          cue: "Something has to know the incident",
          body: [
            "Putting it somewhere else entirely leaves the page with no " +
            "access to the incident it is about.",
            "Outside the platform is for work the platform should not be " +
            "involved in. This is work it is at the centre of."
          ]
        }
      }
    }
  ],

  debrief: {
    title: "Where the six ended up",
    sections: [
      {
        heading: "All four places were the right answer somewhere",
        body: [
          "One requirement configured, one extended, one outside, and three " +
          "with more than one defensible home. An organisation that answers " +
          "every requirement the same way is not making a judgement; it has " +
          "a policy.",
          "The two policies are both recognisable. Everything inside gives " +
          "you a platform nobody can upgrade. Everything outside gives you a " +
          "platform you paid for and do not use."
        ]
      },
      {
        heading: "Ask configuration first, and accept the answer",
        body: [
          "Two of the six were settings. Two more had a settings screen with " +
          "the right name that would not have reached, and finding that out " +
          "early is worth the hour.",
          "The failure to avoid is bending a setting until it nearly fits. " +
          "That produces something unmaintainable without anybody writing a " +
          "line of code, and it is invisible in a design review."
        ]
      },
      {
        heading: "The clock is a constraint, not a detail",
        body: [
          "Pricing rules change quarterly; the platform releases twice a " +
          "year. Anything whose rate of change is faster than its container's " +
          "release cycle is in the wrong container.",
          "That is one of the few things in this domain that is close to a " +
          "general rule, and it is still worth testing rather than applying."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "No requirement here has another requirement pulling against it, and " +
        "nothing has a date. Real placement decisions are made against both.",
        "Nothing here works through what leaving the platform would cost, or " +
        "how a change would be released into an estate that cannot stop. " +
        "That is Inside or outside the platform?, the Advanced activity in " +
        "this domain.",
        "Larkfield is invented, including what it does and does not publish. " +
        "The four places are general; every judgement about this product is " +
        "fiction, and the same requirement against a real product needs its " +
        "documentation rather than this page.",
        "Three of the six have more than one defensible answer here, and the " +
        "activity does not choose between them. In a real project somebody " +
        "has to, and what decides it is usually a question nobody has asked " +
        "yet.",
        "Nothing here costs anything. Build cost, licence cost and the price " +
        "of a second supplier are all absent, and all three regularly decide " +
        "these choices in practice."
      ]
    }
  },

  announce: {
    opened: "The backlog is open. Six requirements, one at a time.",
    filed: function (cue) { return cue + "."; },
    finished:
      "All six placed. Where they ended up is below, and your note is ready."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once all six requirements have a home.",
  artefactLead:
    "A platform fit assessment: each requirement, where you placed it, and " +
    "any second placement the activity also accepts. Yours, from your own " +
    "choices.",
  artefactNotReady:
    "Place all six requirements first. The note records where you put them.",
  artefactHeading: "Platform fit assessment — Larkfield",
  artefactTableHead: "| Requirement | Placed | Also defensible |",
  artefactPrediction: function (label) {
    return "Before placing them, I expected: " + label.toLowerCase() + ".";
  },
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "Anything extended needs an owner and a line in the upgrade plan.",
    "Anything beside or outside needs somebody to run, watch and patch it.",
    "Anything with two defensible homes needs the question that would decide it."
  ],
  sortedEmpty: "Nothing placed yet. Each requirement appears here as you place it.",
  artefactNote:
    "A placement exercise on six invented requirements against one invented " +
    "platform, in one twenty-minute sitting. It costs nothing, sequences " +
    "nothing, and three of the six have more than one defensible answer."
};
