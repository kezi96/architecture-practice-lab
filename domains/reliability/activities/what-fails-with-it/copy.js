/* =========================================================================
   What fails with it? — learner copy and dependency graph
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is blast radius, at the level a learner can read off a
   dependency graph. It is the Foundational entry to Reliability and
   Operations, and it comes before It got slow, not broken and long before
   When it breaks at 2am.

   FOUR WORDS, AND NO OTHERS: dependency, critical path, blast radius,
   degradation. Each is introduced once, in place, after the thing it names
   has been watched.

   THE MODEL is deliberately binary. A system is available or it is not;
   nothing here is slow, and nothing is partly working. Slowness is the whole
   subject of the Intermediate activity in this domain, and mixing it in here
   would mean teaching two failure modes to somebody still learning to read
   one. The page says so in its limits panel.

   THE ARGUMENT is that "what fails with it" is a different list for every
   system, and that two of the three failures leave the estate technically up
   while the customer's experience is not. A learner who leaves believing
   that every dependency is equally load-bearing has not got it.

   WHAT THIS MUST NOT TEACH: timeouts, retries, queues, redundancy, recovery
   objectives, incident process, or how to make any of it better. All of them
   are later activities. This one reads a graph and names what stops.

   THE ESTATE is Contoso Retail, embedded by scripts/build-estates.py, so
   the systems are the ones a learner met in Follow one order.
   ========================================================================= */

/* The systems on the order path. Names resolve against APL_ESTATE. */
var SYSTEMS = [
  { id: "sys-web" },
  { id: "sys-orders" },
  { id: "sys-db" },
  { id: "sys-pay" },
  { id: "sys-ipaas" },
  { id: "sys-warehouse" },
  { id: "sys-notify" }
];

/* The order journey as a graph, so scripts/check-scenario.py can prove that
   every system is reached, every destination exists, and the trace ends.
   `next` is what this system hands work to.

   THE WEBSITE HANDS TO PAYMENT FIRST, and the order service is reached
   through it. That is a fact about THIS estate — checkout redirects to the
   hosted payment page, and the order is created once payment succeeds —
   rather than a general design. It is also what makes the first failure
   teach anything: three of its four outcomes stop, and only one of them is
   about payment.

   The graph and the authored outcomes have to agree, because the marks on
   the trace are DERIVED from this and the outcomes are written by hand. If
   an outcome ever says an order is accepted while the walk says the order
   service was never reached, one of the two is wrong. */
var TRACE = {
  start: "sys-web",
  hops: [
    { id: "hop-web", system: "sys-web", next: ["sys-pay"] },
    { id: "hop-pay", system: "sys-pay", next: ["sys-orders"] },
    { id: "hop-orders", system: "sys-orders", next: ["sys-db", "sys-ipaas"] },
    { id: "hop-db", system: "sys-db", next: [] },
    { id: "hop-ipaas", system: "sys-ipaas", next: ["sys-warehouse", "sys-notify"] },
    { id: "hop-warehouse", system: "sys-warehouse", next: [] },
    { id: "hop-notify", system: "sys-notify", next: [] }
  ]
};

var COPY = {

  title: "What fails with it?",

  lead:
    "One order, seven systems, and three of them unavailable in turn. What " +
    "stops is a different list every time.",

  estateNote: "Contoso Retail — the same estate as Follow one order.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "read what depends on what from a trace you can see;",
      "name the systems on the path an order cannot complete without;",
      "tell what stops from what carries on without part of its job;",
      "say why a system being available is not the same as the customer " +
      "being served."
    ]
  },

  gate: {
    legend:
      "Seven systems complete one order. If one of them is unavailable, how " +
      "many of the other six would you expect to be affected?",
    options: [
      { value: "one", label: "Usually just the one next to it" },
      { value: "some", label: "Two or three, depending which" },
      { value: "all", label: "Most of them — everything is connected" }
    ],
    error: "Choose one to open the trace.",
    submit: "Record my answer and open the trace",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. All three are reasonable in front of a trace nobody " +
      "has read."
  },

  brief: {
    title: "The order, and the systems that complete it",
    body: [
      "A customer places an order on the website. Six other systems take " +
      "part before the goods leave the building and the customer is told.",
      "The trace below shows which system hands work to which. Read it once, " +
      "then make one system unavailable and see what happens to the rest."
    ]
  },

  traceTitle: "The order trace",
  traceLead:
    "Each row is one system and what it hands work to. A system a row hands " +
    "to is a dependency of that row.",
  traceHandsTo: "hands work to",
  traceHandsToNone: "ends here",

  workspaceLead:
    "Take the three failures in order. For each one, say which of the four " +
    "outcomes still happen, then check what the trace actually does.",

  progress: function (step, total) {
    return "Failure " + step + " of " + total + ".";
  },

  outcomesLegend: "Which of these still happen? Choose all that apply.",
  checkLabel: "Check what the trace does",
  continueLabel: "Next failure",
  finishLabel: "See what the three have in common",
  resetMessage: "Every system is available again and your own answer is cleared.",

  resultCue: "What the trace does",
  stateLabels: {
    happens: "Still happens",
    stops: "Does not happen",
    degraded: "Happens, without part of it"
  },

  recordTitle: "What you found",
  recordEmpty: "Nothing checked yet. Each failure appears here as you work it.",

  /* --- the three failures ------------------------------------------------
     Ordered so the blast radius grows and then stops growing: one system,
     then four, then none at all. The third is the one that changes what a
     learner thinks the subject is. */

  failures: [
    {
      id: "fail-pay",
      system: "sys-pay",
      title: "The payment provider is unavailable",
      body: [
        "The hosted payment page does not answer. Everything else in the " +
        "estate is running normally."
      ],
      /* `state` is what the trace does, and it is reported whatever the
         learner ticked. This is a consequence to understand, not an answer
         to be scored. */
      outcomes: [
        {
          id: "out-basket",
          label: "The customer can put things in a basket",
          state: "happens",
          why:
            "The website holds the basket itself and hands nothing to the " +
            "payment provider until checkout."
        },
        {
          id: "out-paid",
          label: "The payment is taken",
          state: "stops",
          why:
            "Nothing else in this estate can take a payment. The payment " +
            "provider is the only system that does."
        },
        {
          id: "out-order",
          label: "The order reaches the order service",
          state: "stops",
          why:
            "In this estate the website only hands the order on after " +
            "payment succeeds. Whether it should is a design decision, and " +
            "not one this activity makes."
        },
        {
          id: "out-picked",
          label: "The warehouse picks the goods",
          state: "stops",
          why:
            "The warehouse is two hops further along. Nothing reaches it, " +
            "because nothing reached the order service."
        }
      ],
      signal: "Dependency",
      teaching: [
        "The payment provider is a dependency of the website: the website " +
        "needs it to complete this step.",
        "Three of the four outcomes stopped, and only one of them is about " +
        "payment. The other two stopped because they were further along the " +
        "same path."
      ]
    },
    {
      id: "fail-ipaas",
      system: "sys-ipaas",
      title: "The integration platform is unavailable",
      body: [
        "The platform that routes messages between systems is down. It holds " +
        "no business data of its own, and every other system is running."
      ],
      outcomes: [
        {
          id: "out-accept",
          label: "The order is accepted and recorded",
          state: "happens",
          why:
            "The order service writes to its own database, which is not " +
            "behind the integration platform."
        },
        {
          id: "out-picked2",
          label: "The warehouse picks the goods",
          state: "stops",
          why:
            "Orders reach the warehouse through the integration platform. " +
            "Nothing reaches it, so nothing is picked."
        },
        {
          id: "out-told",
          label: "The customer is told the order was received",
          state: "stops",
          why:
            "The notification service is reached the same way, and is not " +
            "reached."
        },
        {
          id: "out-status",
          label: "An agent can see the order's status",
          state: "happens",
          why:
            "The status lives in the order service, which is available. " +
            "Reading it does not go through the integration platform."
        }
      ],
      signal: "Blast radius",
      teaching: [
        "The integration platform owns no data at all, and two of the four " +
        "outcomes stopped. What it holds is not the point; what passes " +
        "through it is.",
        "The set of things that stop when one system is unavailable is its " +
        "blast radius. It is a different set for every system, and it is not " +
        "predicted by how important the system feels."
      ]
    },
    {
      id: "fail-notify",
      system: "sys-notify",
      title: "The notification service is unavailable",
      body: [
        "The service that sends emails and messages is down. It stores " +
        "nothing, and everything else is running normally."
      ],
      outcomes: [
        {
          id: "out-accept2",
          label: "The order is accepted and recorded",
          state: "happens",
          why: "Nothing about accepting an order passes through it."
        },
        {
          id: "out-picked3",
          label: "The warehouse picks the goods",
          state: "happens",
          why:
            "The warehouse is reached through the integration platform, " +
            "which is available."
        },
        {
          id: "out-delivered",
          label: "The goods are despatched to the customer",
          state: "happens",
          why: "Every system on that path is available."
        },
        {
          id: "out-customer-knows",
          label: "The customer knows any of this has happened",
          state: "stops",
          why:
            "Nothing else in this estate tells them. Every system reports " +
            "healthy, and the customer's experience is silence."
        }
      ],
      signal: "Degradation",
      teaching: [
        "Nothing on the order path stopped. Every monitoring screen in the " +
        "estate is green, and the order completes.",
        "What the customer gets is the goods, with no confirmation, no " +
        "despatch note and no explanation. The estate is working and the " +
        "service is not.",
        "That gap has a name: the service has degraded rather than failed. " +
        "It is the failure people notice last and complain about most."
      ]
    }
  ],

  debrief: {
    title: "What the three have in common",
    sections: [
      {
        heading: "The list is different every time",
        body: [
          "One system unavailable stopped three of four outcomes. Another " +
          "stopped two. The third stopped nothing on the order path at all.",
          "None of that is predicted by how important a system sounds, how " +
          "much data it holds, or how much it cost. It is read off which " +
          "systems hand work to which."
        ]
      },
      {
        heading: "The path is what matters, not the neighbour",
        body: [
          "When the payment provider was unavailable, the warehouse stopped " +
          "picking. The warehouse does not depend on the payment provider; " +
          "it depends on something that depends on something that does.",
          "The systems an order cannot complete without are its critical " +
          "path, and everything on it inherits everything upstream of it."
        ]
      },
      {
        heading: "Available is not the same as serving",
        body: [
          "In the third failure every system reported healthy and every " +
          "order completed. The customer heard nothing.",
          "A monitoring screen that watches systems will show that estate as " +
          "entirely well. Deciding what a customer should still get when " +
          "part of the service is missing is the work this domain does next."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Everything here is available or unavailable, and nothing is slow. A " +
        "system that answers eventually behaves differently from one that " +
        "does not answer at all, and that is the whole subject of It got " +
        "slow, not broken.",
        "Nothing here makes anything better. Timeouts, retries, queues, " +
        "redundancy and recovery objectives are all absent, and all of them " +
        "change these answers.",
        "One system fails at a time. Real incidents rarely oblige, and two " +
        "unavailable systems are not the union of two blast radiuses.",
        "The trace is one order in one fictional estate. Contoso Retail is " +
        "invented, and another organisation could hand the same work between " +
        "systems in a different order and get a different list.",
        "Nothing here says what SHOULD happen. That every one of these " +
        "failures could be designed for is true, and it is a later " +
        "conversation."
      ]
    }
  },

  announce: {
    opened: "Trace open. Three failures, one at a time.",
    checked: function (title) { return title + ". What the trace does is below."; },
    finished: "All three worked. What they have in common is below."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once you have worked all three failures.",
  artefactLead:
    "A blast-radius note: for each failure, what stops, what carries on, and " +
    "what the customer experiences. Built from the trace you read.",
  artefactNotReady:
    "Work all three failures first. The note records what the trace does.",
  artefactHeading: "Blast radius — Contoso Retail order path",
  artefactPrediction: function (label) {
    return "Before reading the trace, I expected: " + label.toLowerCase() + ".";
  },
  artefactTraceTitle: "The trace",

  artefactExpected: "_(I expected this to still happen.)_",
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "Everything on the critical path inherits everything upstream of it.",
    "A system that holds no data can still stop half of what you do.",
    "Watching systems will not tell you the customer heard nothing."
  ],
  artefactNote:
    "One order trace through one fictional estate, worked in one " +
    "twenty-minute exercise. Everything in it is available or unavailable, " +
    "nothing is slow, and one system fails at a time."
};
