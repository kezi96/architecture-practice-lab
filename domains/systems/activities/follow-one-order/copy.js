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

  lead:
    "A customer places an order on a website. The website does not complete " +
    "the order on its own. Four systems do the work together.",

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  resetMessage: "Cleared. The trace starts again from the beginning.",

  continueLabel: "Continue",

  diagramEmpty:
    "The diagram is empty. It fills as you follow the order.",

  traceTitle: "Current trace",

  traceEmpty: "No interface has been used yet.",

  /* --- the eight states ------------------------------------------------ */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "What happens between click and delivery?",
      body: [
        "A customer places an order on a website. The website does not " +
        "complete the order on its own. Four systems do the work together.",
        "Follow one order through them. You will see what each system does.",
        "You will learn four terms: system, responsibility, interface and " +
        "dependency."
      ],
      action: "Start"
    },

    /* S2 SYSTEM AND RESPONSIBILITY ------------------------------------ */
    {
      signal: "A system has a responsibility in this estate.",
      title: "The customer website",
      body: [
        "This is the customer website. It is a system.",
        "In this estate, the website collects the order. The website does " +
        "not take the payment. The website does not send the goods.",
        "What a system does is its responsibility."
      ],
      action: "Add the customer website"
    },

    /* S3 WORKED INTERFACE --------------------------------------------- */
    {
      signal: "Two systems communicate through an interface.",
      title: "The website sends the order",
      body: [
        "The website collects the order. It cannot complete the order.",
        "The website sends the order to the order service. The order " +
        "service records the order and tracks its progress.",
        "Watch what appears between the two systems."
      ],
      action: "Show me",
      after: [
        "The line between the two systems is an interface. An interface is " +
        "how one system sends data to another system."
      ]
    },

    /* S4 GUIDED HOP ---------------------------------------------------- */
    {
      signal: "Your turn.",
      title: "The order needs payment",
      body: [
        "The order service must take the payment. It cannot take the " +
        "payment itself.",
        "Which system should the order service use?"
      ],
      hint:
        "Read what each system is responsible for. Only one of them takes " +
        "payments.",
      choices: [
        {
          id: "sys-pay",
          label: "Payment provider",
          correct: true,
          feedback:
            "The order service sends a payment request to the payment " +
            "provider. The payment provider takes the payment. It is " +
            "external: your organisation does not run it."
        },
        {
          id: "sys-web",
          label: "Customer website",
          feedback:
            "In this estate, the customer website collects the order. It " +
            "does not take payments. Choose again."
        },
        {
          id: "sys-warehouse",
          label: "Warehouse management",
          feedback:
            "In this estate, the warehouse management system sends the " +
            "goods. It does not take payments. Choose again."
        }
      ]
    },

    /* S5 NAME THE DEPENDENCY ------------------------------------------ */
    {
      signal: "A dependency is one system needing another.",
      title: "The order service depends on the payment provider",
      body: [
        "The order service cannot take the payment on its own. It needs the " +
        "payment provider.",
        "The order service depends on the payment provider for this step. " +
        "That is a dependency."
      ],
      action: "Continue"
    },

    /* S6 LESS-GUIDED HOP ---------------------------------------------- */
    {
      signal: null,
      title: "The goods must reach the customer",
      body: [
        "The payment is complete. Which system should the order service use " +
        "next?"
      ],
      choices: [
        {
          id: "sys-warehouse",
          label: "Warehouse management",
          correct: true,
          feedback:
            "The order service sends the order to the warehouse management " +
            "system. The warehouse management system sends the goods. The " +
            "order service now has a second dependency."
        },
        {
          id: "sys-pay",
          label: "Payment provider",
          feedback:
            "The payment provider took the payment. It does not send goods " +
            "in this estate. Choose again."
        },
        {
          id: "sys-web",
          label: "Customer website",
          feedback:
            "The customer website collected the order. It does not send " +
            "goods in this estate. Choose again."
        }
      ]
    },

    /* S7 ONE TECHNICAL CONSEQUENCE ------------------------------------ */
    {
      signal: "A dependency tells you what stops.",
      title: "The payment provider is not available",
      body: [
        "The payment provider does not answer. The order service sends the " +
        "payment request and gets no reply.",
        "Which of these still happen? Choose all that apply."
      ],
      options: [
        { id: "record", label: "The order service records the order", holds: true },
        { id: "payment", label: "The payment step completes", holds: false },
        { id: "warehouse", label: "The order service reaches the warehouse management system", holds: false }
      ],
      action: "Check my answer",
      resolution: [
        "The order service still records the order. That work needs no other " +
        "system.",
        "The payment step does not complete. The order service waits for a " +
        "reply that does not arrive, so the trace stops at the payment " +
        "provider.",
        "Because the trace stops there, the order service never uses the " +
        "interface to the warehouse management system. An unavailable system " +
        "stops the systems that depend on it, and every interface after them."
      ]
    },

    /* S8 RECAP -------------------------------------------------------- */
    {
      signal: null,
      title: "What you traced",
      body: [
        "You followed one order through four systems. Each system did one " +
        "part of the work."
      ],
      terms: [
        { term: "System", meaning: "A part of the estate with a responsibility." },
        { term: "Responsibility", meaning: "What that system does in this estate." },
        { term: "Interface", meaning: "How one system sends data to another system." },
        { term: "Dependency", meaning: "One system needs another system to complete work." }
      ],
      closing: [
        "Every fact here describes this estate. Another organisation can " +
        "divide the same work between different systems."
      ]
    }
  ],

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

    reconsider: "That system has a different responsibility. Choose again.",

    finished: "Trace complete. Four terms, four systems."
  },

  /* --- the artefact ----------------------------------------------------- */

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
