/* =========================================================================
   Frame it when people disagree — learner copy and evidence graph
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT. The Foundational activity in this domain interrogates one
   request from one person. Everything is harder when three people describe
   three different problems, all sincerely, all from real experience, and the
   organisation has written one sentence that pretends they agree.

   WHAT MAKES IT ADVANCED
     * Competing concerns: three positions, none of them wrong, and evidence
       that supports parts of each.
     * Reduced scaffolding: questions are not ordered, most are available from
       the start, and nothing says which ones matter.
     * No single correct answer: the closing task offers three framings, all
       defensible, and reports what each COSTS rather than marking one.
     * Earlier knowledge assumed: it does not re-teach fact, assumption,
       constraint or driver. Those are the Foundational activities in this
       domain and in Decisions and Trade-offs.
     * The learner has to justify and revise: the framing they choose is
       quoted back with the positions it leaves unserved.

   TWO QUESTIONS CHANGE NOTHING, on purpose. Their facts end in the suffixes
   scripts/check-scenario.py exempts from the "every fact drives something"
   rule, which is exactly what that exemption is for: an activity where every
   question paid off would teach that discovery is a checklist.

   NOTHING HERE RESOLVES THE DISAGREEMENT. It cannot be resolved; three people
   want three different things and the evidence does not adjudicate between
   them. What the activity teaches is how to write a frame that says so.

   THE ORGANISATION is Ashcombe Trust, invented, and not Contoso Retail: the
   subject is a room of people rather than an estate.
   ========================================================================= */

var COPY = {

  title: "Frame it when people disagree",

  lead:
    "Three people, three problems, one sentence in the business case that " +
    "pretends they are the same problem.",

  scenarioBadge: "Fictional client — invented positions and evidence",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "separate three problems hiding inside one agreed request;",
      "test a stated position against evidence without taking a side;",
      "write a frame that names a disagreement rather than smoothing it;",
      "say what a chosen framing leaves unserved, and who will notice."
    ]
  },

  gate: {
    legend:
      "Three people describe the problem differently. Before you ask " +
      "anything, whose description would you design from?",
    options: [
      { value: "housing", label: "Head of Housing — staff cannot answer a call" },
      { value: "finance", label: "Finance Director — we pay four times for one thing" },
      { value: "it", label: "Head of IT — the data disagrees with itself" },
      { value: "none", label: "None yet — I would not design from any of them" }
    ],
    error: "Choose one to open the discovery.",
    submit: "Record my answer and open the discovery",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. It is quoted back at the end beside the framing you " +
      "settle on, and all four answers are reasonable before a single " +
      "question has been asked."
  },

  brief: {
    title: "The request",
    quote:
      "Deliver a single view of the tenant so that staff can serve tenants " +
      "from one place.",
    attribution: "Ashcombe Trust, business case, one sentence, approved",
    body: [
      "Ashcombe Trust is a housing association with about nine thousand " +
      "homes. The business case above was signed off by all three people " +
      "below, each of whom believes it means something different.",
      "None of them is being difficult. Each is describing something they " +
      "see every week."
    ]
  },

  positionsTitle: "The three positions",
  positionsNote:
    "What each of them says the problem is. Evidence appears under a " +
    "position as you find it, whether it helps that position or not.",

  questionsTitle: "Ask",
  questionsNote:
    "Ask in any order. A few only become available once you know something " +
    "else. Not every question is worth asking, and nothing marks which.",
  questionsLocked: function (reason) { return "Available once " + reason; },

  frameTitle: "The frame, as it stands",
  frameEmpty:
    "Nothing established yet. The frame is written from what you find, and " +
    "it starts empty because the business case is not evidence.",

  askedCount: function (asked, total) {
    return asked + " of " + total + " questions asked.";
  },

  workspaceLead:
    "Ask the questions you think are worth asking. Each answer goes under " +
    "the position it bears on, and the frame beside it is rewritten from " +
    "what you now know.",

  resetMessage:
    "Nothing asked, nothing framed, and your opening answer is cleared.",

  /* --- the three positions ---------------------------------------------
     `also` is how scripts/check-scenario.py knows a fact drives something.
     A position collects the facts that bear on it, in either direction. */

  positions: [
    {
      id: "pos-housing",
      who: "Head of Housing",
      says:
        "A tenant rings about a repair and the officer has to look in four " +
        "systems before they can answer. It takes minutes, on every call.",
      evidence: [
        {
          also: "f-call-length",
          text:
            "Calls average four minutes, and about half of that is spent " +
            "before the officer says anything useful.",
          bears: "supports"
        },
        {
          also: "f-complaint-cause",
          text:
            "Complaints about repairs are about the repair not happening, " +
            "not about the length of the call.",
          bears: "complicates"
        },
        {
          also: "f-two-systems-used",
          text:
            "Officers open two systems on a typical call, not four. The " +
            "other two are opened by different teams.",
          bears: "complicates"
        }
      ]
    },
    {
      id: "pos-finance",
      who: "Finance Director",
      says:
        "We are paying four licences to hold the same tenant four times. " +
        "Consolidate them and the saving pays for the work.",
      evidence: [
        {
          also: "f-licence-split",
          text:
            "Three of the four are licensed per user and one is a fixed " +
            "annual fee, so the saving depends entirely on which one goes.",
          bears: "complicates"
        },
        {
          also: "f-overlap-partial",
          text:
            "The four systems hold the tenant's name and address in common " +
            "and almost nothing else in common.",
          bears: "complicates"
        },
        {
          also: "f-none-retirable",
          text:
            "No one of the four can be retired without moving work that " +
            "only it does today.",
          bears: "opposes"
        }
      ]
    },
    {
      id: "pos-it",
      who: "Head of IT",
      says:
        "They are not four copies of one thing. They disagree, and nobody " +
        "can say which of them is right.",
      evidence: [
        {
          also: "f-address-conflict",
          text:
            "Two of the four hold a different current address for about one " +
            "tenant in fourteen.",
          bears: "supports"
        },
        {
          also: "f-no-authority",
          text:
            "Nothing records which of the four is authoritative for an " +
            "address, and the two teams involved each believe it is theirs.",
          bears: "supports"
        },
        {
          also: "f-no-deadline",
          text:
            "Nothing in the business case is dated, so there is no deadline " +
            "forcing a shortcut past this.",
          bears: "complicates"
        }
      ]
    }
  ],

  /* --- the questions ----------------------------------------------------
     Twelve, and two of them are deliberately worthless. Their facts end in
     the suffixes check-scenario.py exempts from the "every fact drives
     something" rule, which is what that exemption exists for. */

  questions: [
    {
      id: "q-what-systems",
      ask: "Which four systems are we talking about?",
      answer:
        "A housing management system, a repairs system, a rent account " +
        "system, and a contact record the call centre keeps.",
      reveals: "f-four-systems"
    },
    {
      id: "q-which-fields",
      ask: "What do the four actually hold in common?",
      requires: ["f-four-systems"],
      answer:
        "Name and address, in all four. After that they diverge almost " +
        "completely: tenancy terms, repair history, rent ledger and call " +
        "notes each live in one place only.",
      reveals: "f-overlap-partial"
    },
    {
      id: "q-call-time",
      ask: "How long does a repairs call take, and what happens during it?",
      answer:
        "About four minutes. Roughly half of it is the officer finding the " +
        "tenant before the conversation can start.",
      reveals: "f-call-length"
    },
    {
      id: "q-who-switches",
      ask: "On a typical call, how many of the four does an officer open?",
      requires: ["f-four-systems"],
      answer:
        "Two. Housing management and repairs. The rent system and the call " +
        "record are opened by other teams, on other kinds of call.",
      reveals: "f-two-systems-used"
    },
    {
      id: "q-licence-cost",
      ask: "How are the four licensed?",
      answer:
        "Three are charged per named user. The fourth, the housing " +
        "management system, is a fixed annual fee that does not move with " +
        "usage.",
      reveals: "f-licence-split"
    },
    {
      id: "q-retire-any",
      ask: "Could any one of the four be retired?",
      requires: ["f-overlap-partial"],
      answer:
        "Not without moving work. Each of the four is the only place " +
        "something is done, whatever else it duplicates.",
      reveals: "f-none-retirable"
    },
    {
      id: "q-data-disagree",
      ask: "Do the four ever disagree with each other?",
      requires: ["f-four-systems"],
      answer:
        "Yes. About one tenant in fourteen has a different current address " +
        "in the repairs system and in housing management.",
      reveals: "f-address-conflict"
    },
    {
      id: "q-authority",
      ask: "When they disagree about an address, which one is right?",
      requires: ["f-address-conflict"],
      answer:
        "Nothing records an answer. The housing team say theirs, because " +
        "they hold the tenancy; the repairs team say theirs, because a van " +
        "went to it last week.",
      reveals: "f-no-authority"
    },
    {
      id: "q-complaints",
      ask: "What are tenants actually complaining about?",
      answer:
        "Repairs that did not happen, and appointments that were missed. " +
        "Call length appears in none of the top five themes.",
      reveals: "f-complaint-cause"
    },
    {
      id: "q-deadline",
      ask: "Is anything in the business case dated?",
      answer:
        "No. There is no date in it at all, and nobody has been asked for " +
        "one.",
      reveals: "f-no-deadline"
    },
    /* The two that change nothing. Both are reasonable questions, and both
       are the kind that fill a discovery log without moving anything. */
    {
      id: "q-user-count",
      ask: "How many staff use these systems altogether?",
      answer:
        "About two hundred and forty, across housing, repairs, income and " +
        "the call centre.",
      reveals: "f-staff-users"
    },
    {
      id: "q-where-hosted",
      ask: "Where are the four systems hosted?",
      answer:
        "Two with their suppliers, one in a data centre the Trust rents " +
        "space in, and one on a server in the head office.",
      reveals: "f-estate-hosting"
    }
  ],

  /* --- the frame, rewritten from what is known -------------------------- */

  frameRows: [
    {
      label: "What was asked for",
      always:
        "A single view of the tenant, so that staff can serve tenants from " +
        "one place."
    },
    {
      label: "What is actually happening",
      when: "f-two-systems-used",
      text:
        "An officer opens two systems on a repairs call, and spends about " +
        "half the call finding the tenant."
    },
    {
      label: "What the four share",
      when: "f-overlap-partial",
      text:
        "Name and address. Everything else lives in one system only, so " +
        "there is far less duplication than the business case assumes."
    },
    {
      label: "Where they disagree",
      when: "f-address-conflict",
      text:
        "Two of the four hold different current addresses for about one " +
        "tenant in fourteen."
    },
    {
      label: "Why nobody can settle it",
      when: "f-no-authority",
      text:
        "Nothing records which system is authoritative for an address, and " +
        "both teams believe it is theirs."
    },
    {
      label: "What consolidation would save",
      when: "f-licence-split",
      text:
        "It depends entirely on which system goes: three are per user and " +
        "one is a fixed fee that does not move."
    },
    {
      label: "What could be retired",
      when: "f-none-retirable",
      text:
        "Nothing, without moving work that only that system does today."
    },
    {
      label: "What tenants complain about",
      when: "f-complaint-cause",
      text:
        "Repairs that did not happen, and missed appointments. Call length " +
        "is not in the top five themes."
    },
    {
      label: "What is fixed",
      when: "f-no-deadline",
      text:
        "Nothing is dated, which means there is time to answer the " +
        "ownership question before designing around it."
    }
  ],

  /* --- the closing task -------------------------------------------------
     THREE FRAMINGS, ALL DEFENSIBLE. This is what makes the activity
     Advanced: there is no key, the consequence of each is what somebody
     will say in the room afterwards, and every one of them leaves at least
     one position unserved. */

  challenge: {
    title: "Now write the frame",
    lead:
      "You have four minutes with all three of them in a room. Which of " +
      "these do you put on the wall?",
    unlockNote: function (needed) {
      return "Available once " + needed + " of the frame rows have been " +
        "established.";
    },
    legend: "The framing you would take forward",
    options: [
      {
        id: "frame-authority",
        label:
          "Nobody owns the tenant's address, and everything else follows " +
          "from that.",
        consequence: {
          cue: "It names the thing nothing else can proceed without",
          body: [
            "Head of IT will recognise this immediately. Head of Housing " +
            "will accept it, because a wrong address is why a van goes to " +
            "the wrong door.",
            "The Finance Director will not hear a saving in it, and will ask " +
            "what it costs. You will need an answer.",
            "It is the framing that unblocks the others: consolidation and " +
            "faster calls both depend on knowing which record is right, and " +
            "neither can be designed until it is settled."
          ]
        },
        unserved: ["pos-finance"]
      },
      {
        id: "frame-call",
        label:
          "An officer should be able to answer a repairs call without " +
          "leaving one screen.",
        consequence: {
          cue: "It is the outcome somebody actually wants",
          body: [
            "Head of Housing will recognise this, and it is measurable in a " +
            "way the others are not.",
            "It is also the framing most likely to produce a screen that " +
            "shows two systems side by side and changes nothing underneath. " +
            "The addresses still disagree; the officer now sees both.",
            "Worth taking only if the ownership question is written down " +
            "beside it as the thing that would make it worthless."
          ]
        },
        unserved: ["pos-finance", "pos-it"]
      },
      {
        id: "frame-three",
        label:
          "There are three problems here, and this business case funds one " +
          "of them.",
        consequence: {
          cue: "It is accurate, and it is the hardest to say",
          body: [
            "It is what the evidence supports. Nothing you found makes the " +
            "three into one problem, and the business case's single sentence " +
            "is the only thing claiming otherwise.",
            "It costs you the room's comfort. Somebody will hear it as the " +
            "architect refusing to help, and the answer to that is to bring " +
            "the sequence with you rather than only the objection.",
            "If you take this one, the next sentence has to be which of the " +
            "three you would do first and why. Without it, this is a " +
            "criticism rather than a frame."
          ]
        },
        unserved: []
      }
    ],
    unservedLabel: "Positions this framing does not serve",
    unservedNone:
      "None of the three positions is left out — which is why it is also the " +
      "one most likely to be argued with.",
    chooseFirst: "Choose a framing to see what it would do in the room."
  },

  debrief: {
    title: "What just happened",
    sections: [
      {
        heading: "The evidence did not pick a side",
        body: [
          "Every one of the three positions came out of the questioning with " +
          "something supporting it and something complicating it. That is " +
          "not a failure of the discovery; it is what a real disagreement " +
          "looks like once it has been checked.",
          "A frame that reported a winner would have had to leave evidence " +
          "out to do it."
        ]
      },
      {
        heading: "One problem is underneath the other two",
        body: [
          "Consolidating the systems and shortening the call both need " +
          "somebody to decide which record is right, and nothing records " +
          "that today.",
          "Finding the question that blocks the others is worth more than " +
          "answering any of them, and it is usually the one nobody in the " +
          "room has raised because it does not belong to any of them."
        ]
      },
      {
        heading: "Two of the twelve questions changed nothing",
        body: [
          "How many staff there are, and where the systems are hosted. Both " +
          "reasonable, both answerable, neither of any use here.",
          "A discovery log full of answered questions is not evidence of a " +
          "discovery that worked."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "None of the three framings is the right one. The activity reports " +
        "what each costs and what it leaves unserved, and stops there.",
        "Nobody in real discovery answers twelve questions accurately, " +
        "immediately, and without contradicting themselves. Every answer " +
        "here is straight, which is the largest simplification on the page.",
        "The three positions are held by three people. Real disagreements " +
        "have factions, history and people who are not in the room.",
        "Ashcombe Trust is invented, and so is every figure. One tenant in " +
        "fourteen, four minutes and nine thousand homes are scenario values " +
        "and are not measurements of anything.",
        "This teaches nothing about how to fix any of it. Deciding who owns " +
        "a record belongs to Data and Ownership; sequencing the three " +
        "problems belongs to the Architecture Studio."
      ]
    }
  },

  announce: {
    opened: "Discovery open. Twelve questions, three positions, empty frame.",
    answered: function (row) { return row; },
    nothingChanged: "Answered. Nothing in the frame moved.",
    unlocked: "The framing task is open below.",
    chosen: function (cue) { return cue + "."; },
    finished: "Framing recorded. The debrief and your note are below."
  },

  artefactTitle: "Take this away",
  artefactLeadPending:
    "Ready once you have established enough of the frame and chosen a " +
    "framing.",
  artefactLead:
    "The frame you established, the three positions with the evidence you " +
    "found for and against each, and the framing you would take into the " +
    "room. Built from your own questioning.",
  artefactNotReady:
    "Ask enough questions to establish the frame, then choose a framing. " +
    "The note records what you found, not what was available to find.",
  artefactHeading: "Ashcombe Trust — problem frame",
  artefactPrediction: function (label) {
    return "Before asking anything, I would have designed from: " + label;
  },
  artefactFrameTitle: "The frame",
  artefactPositionsTitle: "The three positions, after questioning",
  artefactFramingTitle: "The framing I would take forward",
  artefactUnservedTitle: "What it leaves unserved",
  artefactNextTitle: "What has to happen next",
  artefactNext: [
    "Somebody has to decide which system is authoritative for an address.",
    "The business case funds one problem; say which one, in writing.",
    "The two questions that changed nothing still belong in the log."
  ],
  artefactNote:
    "One framing exercise on a fictional organisation, from twelve questions " +
    "that all had straight answers. It is not a discovery report, and the " +
    "framing recorded here is one defensible reading rather than the right " +
    "one."
};
