/* =========================================================================
   Follow one order — learner copy and flow data
   -------------------------------------------------------------------------
   Every learner-facing sentence in this activity is in COPY. Read it top to
   bottom and you have read everything a learner is ever shown. Prose that
   lives inside a rendering function gets reviewed as code and stops being
   edited like writing — see scripts/check-copy.py.

   THE TEACHING MODEL is Guided Technical Apprenticeship, defined in
   docs/interactive-learning-standard.md: orient, pre-teach only what the next
   step needs, show one worked example, let the learner do one, show the
   technical consequence, name the principle after it has been felt, repeat
   with less support, recap. Eight states, in order, learner-paced.

   FOUR TERMS, AND NO OTHERS: system, responsibility, interface, dependency.
   One term for one concept, every time. "Interface" is never called a
   connection, a link or a channel. Systems send; they do not talk.

   FOUR SYSTEMS, AND NO OTHERS. The shared estate holds twelve. This activity
   uses the four the four terms need. A CRM, an ERP, an identity provider and a
   warehouse of data all exist in the estate and are all deliberately absent
   here, because each belongs to a later activity.

   WHAT THIS ACTIVITY MUST NOT TEACH: system of record, CRM or ERP behaviour,
   REST against SOAP, identity, queues, event-driven architecture, integration
   topology, microservices, containers, eventual consistency, resilience
   patterns, decision records, discovery. Every one has a later activity.

   AND IT MUST NOT TEACH BUSINESS PROCESS. The consequence in state seven is
   architectural: an unavailable system means an interface is not reached, so
   the trace stops. It is not a policy about unpaid orders. If a step here can
   only be explained by a business rule, the step is wrong.
   ========================================================================= */

/* The systems this activity uses, from the shared estate. Not the whole
   estate — see the header. Ids resolve against APL_ESTATE in estate.js. */
var SYSTEMS = [
  { id: "sys-web" },
  { id: "sys-orders" },
  { id: "sys-pay" },
  { id: "sys-warehouse" }
];

/* The trace, as a graph, so scripts/check-scenario.py can prove that every
   system is reached and the trace has an end. */
var TRACE = {
  start: "sys-web",
  hops: [
    { id: "hop-web", system: "sys-web", next: ["sys-orders"] },
    { id: "hop-orders", system: "sys-orders", next: ["sys-pay", "sys-warehouse"] },
    { id: "hop-pay", system: "sys-pay", next: [] },
    { id: "hop-warehouse", system: "sys-warehouse", next: [] }
  ]
};

var COPY = {

  /* --- page furniture -------------------------------------------------- */

  title: "Follow one order",

  /* Identity and context only. The orientation belongs to state one, which is
     where the teaching starts; a lead that sets the scene as well leaves the
     learner reading the same three sentences twice before doing anything. */
  lead:
    "Follow one customer order through the four systems that complete it.",

  /* Stated once, at the top, and never repeated in the states. A learner
     should be able to see what they are being asked to be able to do before
     they agree to spend ten minutes on it. Deliberately the four capabilities
     the activity actually practises — not the formal objectives in
     metadata.json, which are the record rather than the promise. */
  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "identify a system's responsibility in an estate;",
      "recognise an interface between two systems;",
      "explain when one system depends on another;",
      "trace one transaction across several systems."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  resetMessage: "Cleared. The trace starts again from the beginning.",

  continueLabel: "Continue",

  /* The control that leads into the recap. "Continue" there implies another
     state is coming; this one says the teaching is done. */
  finishLabel: "Finish",

  /* The empty trace list below already says nothing has been used yet, so
     this says only what will happen, not that the diagram is empty. */
  diagramEmpty:
    "The diagram fills as you follow the order.",

  traceTitle: "Current trace",

  traceEmpty: "No interface has been used yet.",

  /* --- the eight states ------------------------------------------------ */
  /* `signal` names the concept the state introduces, and is rendered as
     CONCEPT · <term>. It is a marker, not a sentence: the teaching copy does
     the explaining. A state that introduces no new concept has no signal,
     which is what keeps the marker worth reading. */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "What happens between click and delivery?",
      /* The four terms are named in the objectives box above, so this does
         not list them again. */
      body: [
        "A customer places an order on a website. The website does not " +
        "complete it alone. Four systems do the work between them.",
        "Press Start to follow one order through them, one step at a time."
      ],
      action: "Start"
    },

    /* S2 SYSTEM AND RESPONSIBILITY ------------------------------------ */
    {
      signal: "Responsibility",
      title: "The customer website",
      body: [
        "This is the customer website.",
        "In this estate (the set of systems the organisation runs), its " +
        "responsibility is to collect the customer's order. Payment and " +
        "fulfilment belong to other systems.",
        "A system's responsibility is the work it performs in this estate."
      ],
      action: "Add the customer website"
    },

    /* S3 WORKED INTERFACE ---------------------------------------------
       Responsibility was established in state two, so it is not restated
       here. The new information is the line between the two systems. */
    {
      signal: "Interface",
      title: "The website sends the order",
      body: [
        "The website sends the order to the order service, which records it " +
        "and tracks its progress.",
        "Watch what appears between them."
      ],
      action: "Show me",
      after: [
        "That line is an interface: a way for one system to send data to " +
        "another."
      ]
    },

    /* S4 GUIDED HOP ----------------------------------------------------
       No signal: this state practises responsibility rather than introducing
       a concept. The hint points back at the concept without naming the
       system, because state two already gave the learner what they need. */
    {
      signal: null,
      title: "The order needs payment",
      body: [
        "The order now needs a payment.",
        "Which system should the order service use? Choose one."
      ],
      hint: "Use each system's responsibility to decide.",
      /* Every feedback leads with a cue saying WHAT HAPPENED, then says WHY.
         A cue is a result, not a mark: the one for a system that fits names
         the system, and the one for a system that does not says so plainly
         and hands the choice back. Neither says right or wrong. */
      choices: [
        {
          id: "sys-pay",
          label: "Payment provider",
          correct: true,
          feedback: {
            cue: "Payment provider",
            body: [
              "The order service sends a payment request to the payment " +
              "provider.",
              "The payment provider handles the payment in this estate. It " +
              "is an external service: your organisation does not run it."
            ]
          }
        },
        {
          id: "sys-web",
          label: "Customer website",
          feedback: {
            cue: "Not this system",
            body: [
              "In this estate, the customer website collects the order. It " +
              "does not take payments.",
              "Try another system."
            ]
          }
        },
        {
          id: "sys-warehouse",
          label: "Warehouse management",
          feedback: {
            cue: "Not this system",
            body: [
              "In this estate, the warehouse management system handles " +
              "fulfilment. It does not take payments.",
              "Try another system."
            ]
          }
        }
      ]
    },

    /* S5 NAME THE DEPENDENCY ------------------------------------------ */
    {
      signal: "Dependency",
      title: "The order service depends on the payment provider",
      body: [
        "The order service needs the payment provider to complete this " +
        "step. That makes the payment provider a dependency.",
        "A dependency is another system that this work relies on."
      ],
      action: "Continue"
    },

    /* S6 LESS-GUIDED HOP ---------------------------------------------- */
    {
      signal: null,
      title: "The goods must reach the customer",
      body: [
        "The payment is complete. Which system should the order service use " +
        "next? Choose one."
      ],
      choices: [
        {
          id: "sys-warehouse",
          label: "Warehouse management",
          correct: true,
          feedback: {
            cue: "Warehouse management",
            body: [
              "The order service sends the order to the warehouse " +
              "management system for fulfilment.",
              "That is a second dependency."
            ]
          }
        },
        {
          id: "sys-pay",
          label: "Payment provider",
          feedback: {
            cue: "Not this system",
            body: [
              "The payment provider took the payment. It does not handle " +
              "fulfilment in this estate.",
              "Try another system."
            ]
          }
        },
        {
          id: "sys-web",
          label: "Customer website",
          feedback: {
            cue: "Not this system",
            body: [
              "The customer website collected the order. It does not " +
              "handle fulfilment in this estate.",
              "Try another system."
            ]
          }
        }
      ]
    },

    /* S7 ONE TECHNICAL CONSEQUENCE ------------------------------------
       The closing principle is scoped to a step and hedged with "can". A
       dependency does not tell you what stops in general; it tells you what
       this step relies on. Resilience belongs to a later activity. */
    {
      signal: "Dependency",
      title: "The payment provider is unavailable",
      body: [
        "The payment provider does not answer.",
        "Which of these still happen? Choose all that apply."
      ],
      /* `outcome` is shown against each option once the learner checks. It
         reports what the trace does, not what they ticked — the same three
         outcomes appear whatever was selected, because this is a consequence
         to understand and not an answer to be scored. */
      options: [
        {
          id: "record",
          label: "The order service records the order",
          holds: true,
          outcome: "Still happens"
        },
        {
          id: "payment",
          label: "The payment step completes",
          holds: false,
          outcome: "Does not complete"
        },
        {
          id: "warehouse",
          label: "The order service reaches the warehouse management system",
          holds: false,
          outcome: "Not reached"
        }
      ],
      action: "Check my answer",
      resolutionCue: "What the trace does",
      resolution: [
        "The order service still records the order. That work needs no other " +
        "system.",
        "The payment request cannot complete, so this trace stops at the " +
        "payment provider. The order service never uses the interface to the " +
        "warehouse management system.",
        "If a system depends on another system for a step, that step can be " +
        "interrupted when the dependency is unavailable."
      ]
    },

    /* S8 RECAP ---------------------------------------------------------
       The four terms are restated on purpose. This is retrieval, not the
       accidental repetition the rest of this file works to avoid: the
       learner meets each term again after using it, which is where it
       consolidates. Do not thin it out to match the states above. */
    {
      signal: null,
      title: "What you traced",
      body: [
        "You followed one order through four systems. Each did one part of " +
        "the work."
      ],
      terms: [
        { term: "System", meaning: "A part of the estate with a responsibility." },
        { term: "Responsibility", meaning: "What that system does in this estate." },
        { term: "Interface", meaning: "How one system sends data to another system." },
        { term: "Dependency", meaning: "One system needs another system to complete work." }
      ],
      closing: [
        "Every fact here describes this estate. Another organisation can " +
        "divide the same work between different systems.",
        "That is the whole activity. Your note is ready under Take this " +
        "away, below."
      ]
    }
  ],

  /* --- the mark on an answered choice -----------------------------------
     The glyph is the visible signal and the label is its text equivalent,
     announced but not shown, because the cue below the choices already says
     the same thing in words. Between them, the border, the glyph and the cue
     carry the state three ways, none of which is colour. */

  marks: {
    correct: { glyph: "✓", label: "Fits" },
    rejected: { glyph: "✗", label: "Does not fit" }
  },

  /* --- announcements ---------------------------------------------------- */

  announce: {
    ready: "Ready. Four systems, one order.",

    entered: function (title) {
      return title + ".";
    },

    added: function (name) {
      return name + " added to the diagram.";
    },

    interface_: function (from, to) {
      return from + " now sends data to " + to + ".";
    },

    /* The cue and the first line of the reason, so a screen-reader user gets
       the same two things a sighted one sees: what happened, and why. */
    answered: function (cue, reason) {
      return cue + ". " + reason;
    },

    finished: "Trace complete. Four terms, four systems."
  },

  /* --- the artefact ----------------------------------------------------- */

  /* Two leads, because the block is present from the start but is not the
     learner's business until the trace is finished. While the activity is
     running it says only when it becomes useful; at the recap it describes
     what it contains. See activity.css for the matching de-emphasis. */
  artefactLeadPending:
    "Ready when the trace is complete.",

  artefactLead:
    "A short note recording the trace you followed and the four terms it " +
    "taught. There is nothing to fill in.",

  artefactNotReady:
    "Finish the trace first. The note records what you followed.",

  artefactHeading: "Follow one order",

  artefactTraceHeading: "The trace",

  artefactTermsHeading: "Four terms",

  artefactNote:
    "This is one technical trace through one fictional estate. It is not a " +
    "complete architecture document. Another organisation can divide the " +
    "same work between different systems."
};
