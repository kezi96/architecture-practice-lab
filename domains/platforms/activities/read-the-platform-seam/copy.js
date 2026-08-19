/* =========================================================================
   Read the platform seam — learner copy and case data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is reading, not deciding. Inside or outside the platform? asks
   a learner to place a requirement and live with the consequence. This asks
   the question underneath it, which most people cannot answer: given a change
   somebody has already made, WHAT KIND of change is it?

   FOUR KINDS, and the whole activity is telling them apart:

     configuration          a switch the product ships for you to set
     supported extension    code you write, in a seam the vendor publishes
                            and versions
     beyond the seam        a change to what the vendor ships, or a use of
                            something they never published
     outside the platform   a separate thing that talks to the platform

   WHY IT MATTERS. The four behave completely differently at upgrade time, and
   the difference is invisible in the running system: all four work on a
   Tuesday afternoon. It only shows itself when the vendor ships a release,
   which is exactly why somebody has to be able to read it before then.

   WHAT THIS MUST NOT TEACH: where a requirement BELONGS. That is Fit the
   requirement, the Intermediate activity in this domain, and Inside or
   outside the platform?, the Advanced one. This activity looks at changes
   that have already been made and names what they are.

   THE PRODUCT IS FICTIONAL. Larkfield is an invented service management
   platform, and every fact about what it does and does not publish is
   invented with it. Nothing here is a claim about any real product, and the
   four categories are general while every example of them is not.
   ========================================================================= */

/* Both are the argument of this activity: all four kinds are practised, and
   the eight changes are not all one kind. */
var SCENARIO_RULES = {
  minDistinctFits: 4,
  exerciseAllPatterns: true
};

var COPY = {

  title: "Read the platform seam",

  lead:
    "Eight changes somebody already made to a bought product. All eight work " +
    "today. Only some of them will survive the next release.",

  scenarioBadge: "Fictional platform — invented extension model",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell configuration from code somebody wrote;",
      "recognise a supported extension by what the vendor publishes about it;",
      "spot a change that reaches past the seam the vendor offered;",
      "say what each kind costs at upgrade time, before the upgrade."
    ]
  },

  gate: {
    legend:
      "Eight changes, all working. How many would you expect to survive an " +
      "upgrade untouched?",
    options: [
      { value: "most", label: "Most — the vendor supports its own product" },
      { value: "half", label: "About half" },
      { value: "few", label: "A few at best" }
    ],
    error: "Choose one to open the platform.",
    submit: "Record my answer and open the platform",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. It is here so the answer is something you compare " +
      "against rather than something you are told."
  },

  brief: {
    title: "Larkfield, and what has been done to it",
    body: [
      "Larkfield is a service management platform. It is bought, not built: " +
      "the vendor ships releases twice a year, and what those releases " +
      "overwrite is the whole subject of this activity.",
      "Larkfield publishes an extension model: a documented set of places " +
      "where you may add your own code, with the promise that the vendor " +
      "will not break them without notice. It also has an administration " +
      "interface with several hundred settings in it.",
      "Somebody has made eight changes. All eight work. Read each one and " +
      "say what kind of change it is."
    ]
  },

  workspaceLead:
    "Take one change at a time. The question is not whether it was a good " +
    "idea. It is what kind of change it is, which decides what happens to it " +
    "in six months.",

  progress: function (step, total) {
    return "Change " + step + " of " + total + ".";
  },

  chooseLegend: "What kind of change is this?",
  sourceLabel: "Where it lives",
  continueLabel: "Next change",
  finishLabel: "See what the eight come to",
  resetMessage: "The platform is closed again and your own answer is cleared.",

  patterns: [
    {
      id: "pat-config",
      name: "Configuration",
      what: "A setting the product ships for you to change.",
      forWhat:
        "Behaviour the vendor anticipated, offered as a switch, and carries " +
        "forward across releases."
    },
    {
      id: "pat-extension",
      name: "Supported extension",
      what: "Your own code, in a place the vendor publishes and versions.",
      forWhat:
        "Behaviour the vendor did not anticipate, in a seam they did — and " +
        "which they undertake not to break without notice."
    },
    {
      id: "pat-beyond",
      name: "Beyond the seam",
      what: "A change to what the vendor ships, or a use of something they " +
        "never published.",
      forWhat:
        "Behaviour reached by going around the extension model rather than " +
        "through it. It works, and nobody has promised it will keep working."
    },
    {
      id: "pat-outside",
      name: "Outside the platform",
      what: "A separate thing of your own, that talks to the platform.",
      forWhat:
        "Behaviour that lives in something you run, using an interface the " +
        "platform offers to anybody."
    }
  ],

  requirements: [

    {
      id: "req-approval-levels",
      statement:
        "Change requests above a certain value now need a second approver. " +
        "It was set in the administration screen for approval rules.",
      source: "An administration setting, recorded in the change log",
      choices: ["pat-extension", "pat-config", "pat-beyond", "pat-outside"],
      fits: ["pat-config"],
      onFit: {
        cue: "Configuration",
        body: [
          "The product ships an approval rules screen. Somebody used it.",
          "This is the cheapest kind of change there is: no code, no build, " +
          "and the setting carries forward across every release. If a " +
          "requirement can be met here, it should be."
        ]
      },
      onMiss: {
        "pat-extension": {
          cue: "Nobody wrote any code",
          body: [
            "An extension is code you write and deploy. This is a value " +
            "somebody typed into a screen the vendor built.",
            "The test is not how much the behaviour changed. It is whether " +
            "anything was written."
          ]
        },
        "pat-beyond": {
          cue: "Nothing was reached past",
          body: [
            "The approval rules screen is part of the product. Using it as " +
            "intended is the opposite of going around the seam."
          ]
        },
        "pat-outside": {
          cue: "It is inside",
          body: [
            "Nothing new is running anywhere. The change lives in the " +
            "platform's own configuration."
          ]
        }
      }
    },

    {
      id: "req-priority-script",
      statement:
        "When an incident is raised for a site on the critical list, its " +
        "priority is raised automatically. It is a script in the platform's " +
        "documented rules engine.",
      source: "A script in the rules engine, under the vendor's own folder",
      choices: ["pat-config", "pat-beyond", "pat-extension", "pat-outside"],
      fits: ["pat-extension"],
      onFit: {
        cue: "Supported extension",
        body: [
          "Somebody wrote code, and they wrote it where the vendor said to. " +
          "The rules engine is documented, versioned, and covered by the " +
          "vendor's promise not to break it without notice.",
          "It still has a cost that configuration does not: somebody has to " +
          "read the release notes, and somebody has to own the script."
        ]
      },
      onMiss: {
        "pat-config": {
          cue: "Somebody wrote this",
          body: [
            "There is a script. A setting is chosen from what the vendor " +
            "offered; a script is written, tested and owned.",
            "The distinction matters because only one of the two needs " +
            "somebody to read the release notes."
          ]
        },
        "pat-beyond": {
          cue: "It is in the published seam",
          body: [
            "The rules engine is documented and versioned by the vendor. " +
            "Writing code is not the same as going past the seam.",
            "What would make it beyond the seam is writing it somewhere the " +
            "vendor never published."
          ]
        },
        "pat-outside": {
          cue: "It runs inside",
          body: [
            "The script executes in the platform, on the platform's own " +
            "schedule, using the platform's own data. Nothing new is being " +
            "operated."
          ]
        }
      }
    },

    {
      id: "req-form-file",
      statement:
        "The incident form has a new field on it. To add it, somebody edited " +
        "the file the vendor ships that defines that form.",
      source: "A vendor file, edited in place on the server",
      choices: ["pat-outside", "pat-beyond", "pat-config", "pat-extension"],
      fits: ["pat-beyond"],
      onFit: {
        cue: "Beyond the seam",
        body: [
          "The file belongs to the vendor. The next release ships its own " +
          "copy, and the edit is gone — or the upgrade refuses to run.",
          "Nothing about this is visible in the running system. It works " +
          "perfectly until a Tuesday in six months, which is why somebody " +
          "has to be able to read it now."
        ]
      },
      onMiss: {
        "pat-config": {
          cue: "A form is not always configuration",
          body: [
            "Larkfield does have a form designer. Somebody chose not to use " +
            "it, and editing the shipped file instead is a different kind of " +
            "change with a different fate.",
            "The same visible outcome can be reached three ways, and only " +
            "the route decides what happens at upgrade."
          ]
        },
        "pat-extension": {
          cue: "Not in a published seam",
          body: [
            "An extension goes where the vendor said. This went into a file " +
            "the vendor owns and will replace.",
            "The vendor has made no promise about a file they ship."
          ]
        },
        "pat-outside": {
          cue: "It is very much inside",
          body: [
            "The change is in the vendor's own installation, on their own " +
            "file. Nothing could be further inside."
          ]
        }
      }
    },

    {
      id: "req-dashboard",
      statement:
        "Managers see a weekly dashboard of incident trends. It is built in " +
        "the organisation's own reporting tool, reading Larkfield's public " +
        "reporting interface.",
      source: "A separate reporting service, run by the data team",
      choices: ["pat-config", "pat-outside", "pat-extension", "pat-beyond"],
      fits: ["pat-outside"],
      onFit: {
        cue: "Outside the platform",
        body: [
          "Nothing was changed in Larkfield at all. Something else reads from " +
          "it, over an interface the vendor offers to anybody.",
          "This is the kind that survives an upgrade most reliably and costs " +
          "the most to operate: it is a service somebody has to run, watch " +
          "and be woken by."
        ]
      },
      onMiss: {
        "pat-extension": {
          cue: "Nothing runs in the platform",
          body: [
            "An extension executes inside the product. This executes in a " +
            "tool the organisation runs, and could be pointed at something " +
            "else tomorrow.",
            "Where the code RUNS is the test, not where the data came from."
          ]
        },
        "pat-config": {
          cue: "Nothing in Larkfield changed",
          body: [
            "Not a setting was touched. A separate tool reads a public " +
            "interface."
          ]
        },
        "pat-beyond": {
          cue: "The interface is published",
          body: [
            "Reading a documented reporting interface is using the platform " +
            "as offered.",
            "It would be beyond the seam if it read the platform's database " +
            "directly, which is a different change with a different fate."
          ]
        }
      }
    },

    {
      id: "req-direct-database",
      statement:
        "A nightly job copies incidents into the data warehouse by reading " +
        "Larkfield's database tables directly.",
      source: "A scheduled job on the data team's server",
      choices: ["pat-beyond", "pat-outside", "pat-extension", "pat-config"],
      fits: ["pat-beyond"],
      onFit: {
        cue: "Beyond the seam",
        body: [
          "The job runs outside the platform, and that is not what decides " +
          "this. What decides it is that the database schema is not " +
          "something the vendor published or promised to keep.",
          "A release can rename a column, and nothing in the vendor's " +
          "contract or their release notes would consider that a breaking " +
          "change."
        ]
      },
      onMiss: {
        "pat-outside": {
          cue: "Close, and it is the interface that decides",
          body: [
            "It genuinely does run outside the platform, and that is why " +
            "this is the hardest one on the board.",
            "Outside the platform means using an interface offered to " +
            "anybody. A database schema is not one. Where the code runs and " +
            "what it reaches for are two separate questions, and the second " +
            "is the one that decides what happens at upgrade."
          ]
        },
        "pat-extension": {
          cue: "Not in a published seam",
          body: [
            "Nothing here is in Larkfield's extension model, and the code " +
            "does not run in Larkfield at all."
          ]
        },
        "pat-config": {
          cue: "Somebody wrote this",
          body: [
            "There is a job with code in it. No setting produced this."
          ]
        }
      }
    },

    {
      id: "req-branding",
      statement:
        "The platform shows the organisation's colours and logo, set in the " +
        "theme screen.",
      source: "The theme screen in administration",
      choices: ["pat-extension", "pat-outside", "pat-config", "pat-beyond"],
      fits: ["pat-config"],
      onFit: {
        cue: "Configuration",
        body: [
          "The vendor built a theme screen and somebody used it. It carries " +
          "forward, and there is nothing to own.",
          "It is worth noticing how much of what a platform looks like is " +
          "this, and how easily the same appearance can be reached the " +
          "expensive way."
        ]
      },
      onMiss: {
        "pat-beyond": {
          cue: "Not this time",
          body: [
            "Overwriting the vendor's stylesheet WOULD be beyond the seam, " +
            "and is how this is often done.",
            "It was not done that way here, and the difference is invisible " +
            "on screen and total at upgrade."
          ]
        },
        "pat-extension": {
          cue: "Nobody wrote any code",
          body: [
            "A colour picker is not an extension, however different the " +
            "product then looks."
          ]
        },
        "pat-outside": {
          cue: "It is inside",
          body: [
            "The change is in Larkfield's own theme settings."
          ]
        }
      }
    },

    {
      id: "req-widget",
      statement:
        "Engineers see a panel of the site's recent outages beside each " +
        "incident. It was built with the platform's published component " +
        "interface and deployed as a package.",
      source: "A package in the platform's own extension registry",
      choices: ["pat-beyond", "pat-config", "pat-outside", "pat-extension"],
      fits: ["pat-extension"],
      onFit: {
        cue: "Supported extension",
        body: [
          "Code, in a seam the vendor publishes, deployed the way the vendor " +
          "documents. It appears in the platform's own registry, which is " +
          "how anybody upgrading finds out it exists.",
          "That last part is the practical difference between this and the " +
          "change to the shipped form: one of them is discoverable and the " +
          "other is found during the upgrade."
        ]
      },
      onMiss: {
        "pat-beyond": {
          cue: "It is in the published seam",
          body: [
            "The component interface is documented and the package is " +
            "registered. Both are things the vendor offers.",
            "Writing a lot of code is not the same as writing it in the " +
            "wrong place."
          ]
        },
        "pat-config": {
          cue: "Somebody wrote this",
          body: [
            "There is a package with code in it, and somebody has to own it."
          ]
        },
        "pat-outside": {
          cue: "It runs inside",
          body: [
            "The panel renders in Larkfield's own interface, in Larkfield's " +
            "process. Nothing separate is being operated."
          ]
        }
      }
    },

    {
      id: "req-sso",
      statement:
        "Staff sign in to Larkfield with their normal work account, using " +
        "the identity provider the organisation already runs.",
      source: "Configured in Larkfield, against an existing identity provider",
      choices: ["pat-outside", "pat-beyond", "pat-extension", "pat-config"],
      fits: ["pat-config", "pat-outside"],
      onFit: {
        cue: "Two readings, and both are useful",
        body: [
          "From inside Larkfield it is configuration: a settings screen, " +
          "pointed at an identity provider, no code.",
          "From the estate it is a dependency on something outside the " +
          "platform entirely, which is run by somebody else and which " +
          "Larkfield now cannot work without.",
          "Both readings are worth writing down, because they answer " +
          "different questions. One says what happens at upgrade; the other " +
          "says what happens when the identity provider is down."
        ]
      },
      onMiss: {
        "pat-extension": {
          cue: "Nobody wrote any code",
          body: [
            "Standard sign-in is a settings screen in most platforms, " +
            "including this one.",
            "Writing your own would be an extension, and would be a great " +
            "deal of work to reach a worse result."
          ]
        },
        "pat-beyond": {
          cue: "It is exactly what was offered",
          body: [
            "Signing in against an external identity provider is what the " +
            "settings screen exists for."
          ]
        }
      }
    }
  ],

  debrief: {
    title: "What the eight come to",
    sections: [
      {
        heading: "All eight work. Three will not survive",
        body: [
          "Two configuration settings and two supported extensions carry " +
          "forward. The edited vendor file and the direct database read do " +
          "not, and the sign-in arrangement depends on something outside the " +
          "platform whatever the release does.",
          "None of that is visible in the running system. That is the whole " +
          "reason for being able to read the seam: the difference shows " +
          "itself on the day of the upgrade and not before."
        ]
      },
      {
        heading: "The same outcome, reached four ways",
        body: [
          "A new field on a form can be configuration, an extension, or an " +
          "edit to a vendor file. Branding can be a theme screen or an " +
          "overwritten stylesheet.",
          "What the change does is identical. What happens to it in six " +
          "months is not, and only the route decides that."
        ]
      },
      {
        heading: "Where the code runs is not the test",
        body: [
          "The dashboard and the nightly database job both run outside the " +
          "platform. One uses an interface the vendor offers to anybody; the " +
          "other reaches into a schema nobody published.",
          "The test is what the change reaches for, and whether the vendor " +
          "has said anything about keeping it."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Nothing here says where a requirement should go. That is Fit the " +
        "requirement, and then Inside or outside the platform?, in this same " +
        "domain.",
        "Beyond the seam is not a synonym for wrong. It is sometimes the " +
        "only way to meet a real requirement, and the point of naming it is " +
        "so somebody chooses it deliberately and records what it will cost.",
        "Larkfield is invented, and so is its extension model. The four " +
        "categories are general; every example of them here is fiction, and " +
        "a real product's boundary is only ever found in its documentation.",
        "Vendors move the seam. Something beyond it today can be published " +
        "tomorrow, and something published today can be withdrawn. Reading " +
        "the seam is something you do again at every release, not once.",
        "Nothing here covers what a change costs to build, only what it " +
        "costs to keep."
      ]
    }
  },

  announce: {
    opened: "The platform is open. Eight changes, one at a time.",
    filed: function (cue) { return cue + "."; },
    finished:
      "All eight read. What they come to is below, and your note is ready."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once you have read all eight changes.",
  artefactLead:
    "A reading of eight changes to a bought platform, with what each kind " +
    "means at upgrade time. Yours, from your own readings.",
  artefactNotReady:
    "Read all eight changes first. The note records how you read them.",
  artefactHeading: "Platform seam reading",
  artefactTableHead: "| Change | Read as | Also defensible |",
  artefactPrediction: function (label) {
    return "Before reading them, I expected: " + label.toLowerCase() + ".";
  },
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "Anything beyond the seam needs an owner and a note in the upgrade plan.",
    "Anything outside the platform needs somebody to run, watch and patch it.",
    "Read the seam again at every release. Vendors move it in both directions."
  ],
  sortedEmpty: "Nothing read yet. Each change appears here as you read it.",
  artefactNote:
    "A reading of eight invented changes to one invented platform, in one " +
    "twenty-minute exercise. It is not an upgrade impact assessment, and one " +
    "of the eight has more than one defensible reading."
};
