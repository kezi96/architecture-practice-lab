/* =========================================================================
   Pick the pipe — learner copy, the mechanisms, the cases and the runs
   -------------------------------------------------------------------------
   Every learner-facing sentence in this activity is in COPY. Read it top to
   bottom and you have read everything a learner is ever shown.

   THE TEACHING MODEL is Guided Technical Apprenticeship, defined in
   docs/interactive-learning-standard.md: orient, pre-teach only what the next
   step needs, show one worked example, let the learner do one, show the
   consequence, name the principle after it has been felt, repeat with less
   support, recap. Eleven states, learner-paced.

   THE WORD "PIPE" IS NOT USED IN THE BODY. It is in the title and nowhere
   else. The standard asks for one term per concept and forbids "channel",
   "link" and "pipe" as loose synonyms, so the thing between two systems is an
   INTERFACE throughout, and the kind of exchange it carries is a MECHANISM.

   TWO AXES, KEPT APART, AND NO GRID
     Push and pull    which system STARTS the exchange.
     Sync and async   whether the starter needs the exchange finished before
                      it can carry on.
   They are taught in separate states, in that order, and every run reports
   them as two separate readings rather than as one coordinate. There is
   deliberately no two-by-two anywhere in this activity, because three of the
   six mechanisms do not fit in one cell:

     Polling      is a pull, each check is synchronous, and the process it
                  serves is asynchronous — the change is found on a later check.
     File         is a push where the sender writes it and a pull where the
                  receiver collects it. One run shows both ends.
     Queue        is asynchronous with respect to the receiving work AND has a
                  short synchronous wait on the thing that accepts the message.

   THE SIX STATEMENTS THAT ARE EASY TO WRITE AND WRONG:

     "Asynchronous means slower."   It means the starter does not need the
                                    receiving work finished in the same
                                    interaction. The queue run raises the
                                    invoice thirteen seconds later and the copy
                                    says so.
     "Push is asynchronous."        A webhook is a push and the sender waits
                                    for the receiver to accept it. Stated in
                                    the reading of every webhook run.
     "Request-response is a pull."  Only when the asker wants something. The
                                    VAT submission is a request and a response
                                    started by the sender.
     "SOAP is old REST."            It is a structured web-service approach
                                    with a formal contract that the receiver
                                    validates against. It is in production.
     "The message is safe."         Only if something accepted it, and only
                                    for as long as that something holds it.
                                    Every queue outcome says MAY and IF.
     "APIs are modern, files are    412,000 rows once a night into a system
      legacy."                      whose only interface is a file is a file
                                    transfer, and that is the right answer.

   WHAT THIS ACTIVITY MUST NOT TEACH: named brokers and messaging products,
   event sourcing, CQRS, delivery semantics, idempotency, dead-letter queues,
   sending again and backing off as a design, API gateways, service mesh,
   integration-platform products, schema registries, choreography against
   orchestration, authentication detail, and REST design detail such as
   maturity levels. Naming one in passing where accuracy demands it is fine;
   explaining how it works is not.

   THE ESTATE IS THE SHARED ONE. Contoso Retail, data/estates/retail-reference.json.
   The order service publishes order events to the integration platform;
   warehouse management exchanges files over SFTP; the customer platform has
   webhooks on record change; finance runs a nightly batch export and a vendor
   API; the integration platform has a message queue and scheduled file
   transfers; stock forecasting accepts one file a night and cannot be changed.
   Every requirement below is one of those facts. The tax authority is the one
   party from outside the estate, and is named as outside it.

   NOTHING IS MEASURED. The clock in an exchange is part of the scenario, so
   that order and gaps are visible. It is not a latency figure and the recap,
   the exported note and modelNotes all say so.
   ========================================================================= */

/* Declared for scripts/check-scenario.py, which reads this file as scenario
   type `pattern-fit`. minDistinctFits proves the activity is not quietly
   teaching that one mechanism always wins; exerciseAllPatterns proves every
   mechanism it teaches is also offered as a choice somewhere. This activity's
   whole argument depends on both, so both are declared rather than left off.
   See the opt-in note in scripts/check-scenario.py. */
var SCENARIO_RULES = {
  minDistinctFits: 3,
  exerciseAllPatterns: true
};

/* The three lanes an exchange can use, left to right. The system that HOLDS
   the information is always on the left and the system that NEEDS it is
   always on the right, so the direction of the first arrow is the push/pull
   axis, drawn rather than asserted. */
var LANES = ["source", "middle", "target"];

var COPY = {

  /* --- page furniture --------------------------------------------------- */

  title: "Pick the pipe",

  /* The interesting problem, before anything else. */
  lead:
    "The systems in this estate exchange information in six different ways. " +
    "None of them was picked because it was modern. You will run each one, " +
    "watch what it does, and then choose one from a requirement rather than " +
    "from preference.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "say which system starts an exchange, and whether the starter has to wait;",
      "say what a REST API, a SOAP service, a webhook, polling, a queue and a scheduled file transfer are each for;",
      "choose a mechanism from what a requirement needs, and say what happens when the far side stops answering."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  resetMessage: "Cleared. Back to the first step, with nothing run.",

  continueLabel: "Continue",

  /* The control that leads into the recap. "Continue" there implies another
     state is coming; this one says the teaching is done. */
  finishLabel: "Finish",

  /* --- the workspace ---------------------------------------------------- */

  exchangeTitle: "The exchange",

  runEmpty: "Nothing has run yet.",

  /* Always under the board, because it settles two things at once. A run of a
     mechanism the other system does not offer still shows what that mechanism
     WOULD do — which is the only way to compare it — and the feedback beside
     it is where "and it is not on offer here" belongs. */
  runNote:
    "A run shows what a mechanism would do between these two systems. " +
    "Whether the other system offers it is a separate question. The times " +
    "are part of the scenario, so that order and gaps are visible; nothing " +
    "here is measured.",

  previousLine: function (name, summary) {
    return "Previous run — " + name + ": " + summary;
  },

  /* The two things a run reports, kept as two readings rather than one
     coordinate. A third line carries whatever this particular run does not
     fit neatly, which is the point. */
  readingLabels: {
    starts: "Who started",
    waits: "Did the starter have to wait",
    note: "Worth noticing"
  },

  /* The initiator's state, tick by tick. Words, in the row: the alignment and
     the rule beside them are second copies of these. */
  runStates: {
    waiting: "Waiting",
    carrying: "Carrying on"
  },

  /* Read out for anyone who cannot see which way the arrow points. */
  directions: {
    forward: "to",
    back: "back to"
  },

  changeLabel: "Something changed",

  /* Two labels for one kind of control, because it does two different things.
     A demonstration is something the learner watches; a run is an experiment
     they set up. A control whose label does not match what pressing it will
     do misdescribes the moment, so the label says which it is. */
  labels: {
    demo: function (name) { return "Worked example — " + name; },
    run: function (name) { return "Run — " + name; }
  },

  /* --- the far-side switch ----------------------------------------------
     A real fieldset of real radios, and it does not exist at all until the
     state that needs it. Nothing in this activity is ever a disabled form
     control: a control the learner cannot use is a question they can only
     answer by pressing it. See "Affordance honesty" in the standard. */

  farSide: {
    legend: "The far side of this interface",
    note: "Whichever system this mechanism has to reach.",
    answering: "Answering",
    notAnswering: "Not answering",
    valueTitle: "The far side of this interface",
    valueNote: "Answering, for these worked examples. You set it yourself in a moment.",
    valueTerm: "State"
  },

  /* --- the six mechanisms ------------------------------------------------
     `what` is the line under a choice control: what the mechanism IS, so the
     learner is choosing from categories rather than guessing. What it DOES is
     only ever shown by running it. `forWhat` is the recap line: what it is
     architecturally for. Neither ranks anything. */

  patterns: [
    {
      id: "pat-rest",
      name: "REST API over HTTP",
      short: "REST API",
      what: "One system asks another over HTTP and waits for the answer.",
      forWhat:
        "Ask one system for something, or send it something, and get the " +
        "answer in the same interaction."
    },
    {
      id: "pat-soap",
      name: "SOAP web service",
      short: "SOAP",
      what: "A web service whose message structure is set by a formal contract.",
      forWhat:
        "Exchange messages whose structure both sides agreed in advance and " +
        "the receiver validates on arrival."
    },
    {
      id: "pat-webhook",
      name: "Webhook",
      short: "Webhook",
      what: "The system holding the information tells the other one it changed.",
      forWhat:
        "Let the system that holds the information tell you the moment it " +
        "changes, if it offers to."
    },
    {
      id: "pat-poll",
      name: "Polling",
      short: "Polling",
      what: "One system asks another, again and again, whether anything changed.",
      forWhat:
        "Find out that something changed when the other system will not tell " +
        "you, and a gap is acceptable."
    },
    {
      id: "pat-queue",
      name: "Message queue",
      short: "Queue",
      what: "A message is left somewhere the receiver takes it from separately.",
      forWhat:
        "Hand work over without needing it finished before you carry on."
    },
    {
      id: "pat-file",
      name: "Scheduled file transfer",
      short: "File transfer",
      what: "Groups of records move as a file, on a schedule.",
      forWhat:
        "Move a group of records on a schedule, especially into a system " +
        "whose interface is a file."
    }
  ],

  /* --- the two demonstration cases --------------------------------------
     Both are facts of the shared estate. The second is used twice, by the
     asynchronous state and by the outage state, so that the outage changes
     exactly one thing about something the learner has already watched. */

  cases: {
    change: {
      needLabel: "The situation",
      brief: [
        "A customer changes their email address in the customer platform. " +
        "The notification service uses that address on everything it sends.",
        "Two ways for the notification service to end up with the new one."
      ],
      source: "Customer platform",
      sourceRole: "Holds the customer's contact details",
      target: "Notification service",
      targetRole: "Sends messages to customers",
      middle: "Integration platform",
      middleRole: "Holds the message until it is taken",
      subject: "the new email address",
      endpoint: "/api/customers/8812",
      hook: "/hooks/customer-changed",
      payload: '{"customer": 8812, "email": "…"}',
      reference: "CR-8812",
      operation: "GetCustomer",
      change: "A customer changes their email address.",
      work: "uses the new address on the next message it sends",
      file: "customers-2026-08-09.csv",
      rows: "31 rows",
      initiator: "target"
    },
    order: {
      needLabel: "The situation",
      brief: [
        "Order 4471 is confirmed. Finance and inventory has to raise the invoice.",
        "The same message, sent two ways."
      ],
      source: "Order service",
      sourceRole: "Confirms the order",
      target: "Finance and inventory",
      targetRole: "Raises the invoice",
      middle: "Integration platform",
      middleRole: "Holds the message until it is taken",
      subject: "order 4471",
      endpoint: "/api/invoices",
      hook: "/hooks/order-confirmed",
      payload: '{"invoice": "INV-90218", "order": 4471}',
      reference: "INV-90218",
      operation: "RaiseInvoice",
      change: "The customer confirms order 4471.",
      work: "raises the invoice for order 4471",
      file: "orders-2026-08-09.csv",
      rows: "1 row",
      initiator: "source"
    }
  },

  /* --- the six requirements ----------------------------------------------
     Read as scenario type `pattern-fit` by scripts/check-scenario.py: every
     `choices` entry and every `fits` resolves to a defined pattern, and every
     fitting pattern is among the choices the learner is actually offered.

     SIX REQUIREMENTS, SIX DIFFERENT ANSWERS. That is the argument of the
     activity and it is what minDistinctFits holds in place. Each `decider` is
     the property of the requirement that selects the mechanism — not the name
     of a mechanism — and it is what the exported note records.

     THE FITTING MECHANISM IS NEVER FIRST IN ITS OWN LIST, and never in the
     same position twice running: the order below is 2nd, 3rd, 4th, 2nd, 4th,
     3rd. A learner who has noticed that the answer is always at the top has
     stopped reading the requirement, which is the one thing this activity
     asks them to do. It is checked, in scripts/test-pick-the-pipe.py. */

  requirements: [

    /* R1 — guided, with a hint. Introduces REST properly, with an endpoint,
       a request, a response and a payload. */
    {
      id: "req-stock-check",
      choices: ["pat-queue", "pat-rest", "pat-file", "pat-poll"],
      fits: "pat-rest",
      needLabel: "The requirement",
      brief: [
        "The customer website shows whether an item is in stock before the " +
        "customer adds it to the basket. The figure lives in finance and " +
        "inventory, which publishes an API.",
        "The answer has to be in the page before it finishes loading."
      ],
      decider: "the answer is needed inside the same interaction",
      source: "Finance and inventory",
      sourceRole: "Holds the stock figure",
      target: "Customer website",
      targetRole: "Needs it before the page finishes loading",
      middle: "Integration platform",
      middleRole: "Holds the message until it is taken",
      subject: "the stock figure for SKU-4471",
      endpoint: "/api/stock/SKU-4471",
      hook: "/hooks/stock-changed",
      payload: '{"sku": "SKU-4471", "available": 42}',
      reference: "42 available",
      operation: "GetStockLevel",
      change: "A picker despatches an order and the stock figure drops.",
      work: "shows 42 in stock",
      file: "stock-2026-08-09.csv",
      rows: "9,400 rows",
      initiator: "target",
      onFit: {
        cue: "One request, one response",
        body: [
          "A REST API over HTTP is an endpoint, a request and a response. The " +
          "website asked GET /api/stock/SKU-4471 and got back 200 OK with " +
          '{"sku": "SKU-4471", "available": 42}.',
          "It fits because the website needs the answer to finish what it is " +
          "doing. That is what a synchronous request and response is for.",
          "It is a pull here. The website started, because the website is the " +
          "one that wants the figure."
        ]
      },
      onMiss: {
        "pat-queue": {
          cue: "Nothing came back to show",
          body: [
            "The website put a message on the queue and carried on " +
            "immediately. There is no answer, because a queue does not " +
            "return one.",
            "The requirement says the figure has to be in the page. A " +
            "mechanism that hands control back without an answer cannot " +
            "meet that."
          ]
        },
        "pat-file": {
          cue: "A figure from last night",
          body: [
            "The file moves once a night. The number in the page would be as " +
            "old as the last transfer.",
            "There is nothing wrong with a scheduled file transfer. It is the " +
            "wrong shape for a question asked while a page is loading."
          ]
        },
        "pat-poll": {
          cue: "Asking repeatedly does not make it arrive sooner",
          body: [
            "Polling is repeated request and response. The website would " +
            "still have to ask for this figure and wait for it, and the " +
            "checks in between buy nothing.",
            "Polling earns its place when the other system will not tell you " +
            "and a gap is acceptable. Here there is no gap to accept."
          ]
        }
      }
    },

    /* R2 — guided, with a hint. Polling wins on the merits, and the REST
       rejection is where the learner is told that polling IS repeated
       request-response. */
    {
      id: "req-invoice-poll",
      choices: ["pat-webhook", "pat-queue", "pat-poll", "pat-rest"],
      fits: "pat-poll",
      needLabel: "The requirement",
      brief: [
        "Finance and inventory raises invoices. The order service has to " +
        "record the invoice number against the order, within about an hour.",
        "Finance is a bought product nobody here can change. It publishes an " +
        "API for retrieving invoices and offers no way of telling anybody " +
        "when one is raised."
      ],
      decider:
        "the other system offers no way of telling you, and an hour's delay " +
        "is acceptable",
      source: "Finance and inventory",
      sourceRole: "Raises the invoice",
      target: "Order service",
      targetRole: "Needs the invoice number, within the hour",
      middle: "Integration platform",
      middleRole: "Holds the message until it is taken",
      subject: "the invoice for order 4471",
      endpoint: "/api/invoices?raisedSince=09:00",
      hook: "/hooks/invoice-raised",
      payload: '{"invoice": "INV-90218", "order": 4471}',
      reference: "INV-90218",
      operation: "ListInvoices",
      change: "Finance raises the invoice for order 4471.",
      work: "records INV-90218 against order 4471",
      file: "invoices-2026-08-09.csv",
      rows: "780 rows",
      initiator: "target",
      onFit: {
        cue: "Ask, and accept the gap",
        body: [
          "Polling is a pull: the order service asks whether anything has " +
          "changed, again and again. It found the invoice on the check after " +
          "it was raised.",
          "It fits because finance will not tell anybody, and because the " +
          "requirement allows about an hour. Polling trades repeated calls " +
          "and a delay for needing nothing at all from the other system.",
          "That is not a fallback. Here it is the mechanism that matches what " +
          "is actually on offer."
        ]
      },
      onMiss: {
        "pat-webhook": {
          cue: "There is no webhook to use",
          body: [
            "A webhook is sent by the system that holds the information. " +
            "Finance does not offer one, and it is a bought product nobody " +
            "here changes.",
            "A mechanism the other system does not offer is not available to " +
            "you, however well it would fit."
          ]
        },
        "pat-queue": {
          cue: "Somebody still has to put a message on it",
          body: [
            "A queue carries work a sender has already decided to send. " +
            "Finance sends nothing.",
            "The order service would be waiting for a message nobody produces."
          ]
        },
        "pat-rest": {
          cue: "That is one request",
          body: [
            "One request and one response answers the question once: is there " +
            "an invoice at this moment. The invoice is raised later, so the " +
            "answer is no.",
            "Repeat that request on a timer and you have polling. That is the " +
            "mechanism this requirement is asking for."
          ]
        }
      }
    },

    /* R3 — the hint is withdrawn from here on. The webhook rejection is where
       push and asynchronous are pulled apart for the second time. */
    {
      id: "req-order-events",
      choices: ["pat-rest", "pat-webhook", "pat-file", "pat-queue"],
      fits: "pat-queue",
      needLabel: "The requirement",
      brief: [
        "When an order is confirmed, warehouse management, the notification " +
        "service and reporting all have to act on it.",
        "The customer must not wait for any of the three, and confirming an " +
        "order must not fail because one of them is busy."
      ],
      decider:
        "the order service must not wait for the three systems, and must not " +
        "fail with them",
      source: "Order service",
      sourceRole: "Confirms the order",
      target: "Warehouse management",
      targetRole: "One of three systems that must react",
      middle: "Integration platform",
      middleRole: "Holds the message until each system takes it",
      subject: "order 4471 is confirmed",
      endpoint: "/api/despatches",
      hook: "/hooks/order-confirmed",
      payload: '{"despatch": "D-8812", "order": 4471}',
      reference: "D-8812",
      operation: "CreateDespatch",
      change: "The customer confirms order 4471.",
      work: "starts picking order 4471",
      file: "orders-2026-08-09.csv",
      rows: "1 row",
      initiator: "source",
      onFit: {
        cue: "Sent once, taken separately",
        body: [
          "The order service sent one message to the integration platform, " +
          "the platform accepted it, and the order service carried on. " +
          "Warehouse management took the message and started picking " +
          "afterwards.",
          "It fits because the order service does not need any of that work " +
          "finished to confirm the order. That is what asynchronous means, " +
          "and it is not a statement about speed.",
          "The order service is decoupled in time from the three systems. It " +
          "is not decoupled from the integration platform: something still " +
          "had to accept the message."
        ]
      },
      onMiss: {
        "pat-rest": {
          cue: "Three calls, three waits",
          body: [
            "The order service called and waited. Do that for each of the " +
            "three systems and confirming an order is as slow as the slowest " +
            "of them, and fails if any one does not answer.",
            "The requirement says the customer must not wait for them. A " +
            "synchronous call makes their availability the order service's " +
            "problem."
          ]
        },
        "pat-webhook": {
          cue: "A push is still a call",
          body: [
            "The order service sent the notification and waited for it to be " +
            "accepted. A webhook is a push, and it is still an HTTP request " +
            "the sender makes and waits on.",
            "So the same problem returns: three receivers, three calls, and " +
            "an order that cannot be confirmed while one of them is not " +
            "answering. Push does not mean asynchronous."
          ]
        },
        "pat-file": {
          cue: "Hours after the customer pressed the button",
          body: [
            "The order goes into a file and moves on the next schedule. The " +
            "warehouse would start picking that night.",
            "A scheduled file transfer is a good answer for groups of records " +
            "on a schedule. This is one event that three systems need soon."
          ]
        }
      }
    },

    /* R4 — no hint. Polling is rejected here on cost, never on principle,
       because it is a genuinely reasonable answer that this requirement
       happens not to need. */
    {
      id: "req-consent-change",
      choices: ["pat-poll", "pat-webhook", "pat-rest", "pat-queue"],
      fits: "pat-webhook",
      needLabel: "The requirement",
      brief: [
        "A customer withdraws marketing consent in the customer platform. The " +
        "notification service must not include them in anything sent after " +
        "that.",
        "Consent changes a few dozen times a day. The customer platform " +
        "offers webhooks on record change."
      ],
      decider:
        "the change has to be acted on when it happens, and the platform " +
        "offers to tell you",
      source: "Customer platform",
      sourceRole: "Holds consent and marketing preferences",
      target: "Notification service",
      targetRole: "Must stop including the customer",
      middle: "Integration platform",
      middleRole: "Holds the message until it is taken",
      subject: "the withdrawn consent",
      endpoint: "/api/customers/8812/consent",
      hook: "/hooks/consent-changed",
      payload: '{"customer": 8812, "marketing": false}',
      reference: "CR-8812",
      operation: "GetConsent",
      change: "A customer withdraws marketing consent.",
      work: "takes the customer off the next send",
      file: "consent-2026-08-09.csv",
      rows: "18 rows",
      initiator: "target",
      onFit: {
        cue: "Told at the moment it changed",
        body: [
          "A push: the customer platform started the exchange, because it is " +
          "the system that knows the consent changed.",
          "It fits because the platform offers to tell you, and because the " +
          "requirement is about acting when it happens rather than within a " +
          "gap.",
          "The exchange itself was synchronous — the platform waited for the " +
          "notification service to accept the message. Push is about who " +
          "starts, not about waiting."
        ]
      },
      onMiss: {
        "pat-poll": {
          cue: "This would work, and here is what it costs",
          body: [
            "Polling ran four checks and found the change on the fourth. To " +
            "be as current, the notification service would have to check " +
            "every minute, and nearly every check would find nothing.",
            "That trade is worth making when the other system will not tell " +
            "you. This one does, so the checks buy nothing."
          ]
        },
        "pat-rest": {
          cue: "One question, asked once",
          body: [
            "A single request answers whether consent has changed at that " +
            "moment. Nothing prompts the notification service to ask.",
            "The requirement is about a change that happens without warning, " +
            "so something has to start the exchange when it happens."
          ]
        },
        "pat-queue": {
          cue: "The platform does not put messages on your queue",
          body: [
            "A queue would decouple the two systems in time, and it needs the " +
            "customer platform to send to it. That platform is a vendor " +
            "product offering webhooks and an API.",
            "What the other system offers is a constraint on the design, not " +
            "a detail."
          ]
        }
      }
    },

    /* R5 — no hint. Introduces batch and file transfer, and the run shows a
       push and a pull inside one mechanism, which is the clearest refutation
       of a tidy grid this activity has. */
    {
      id: "req-forecast-file",
      /* Five, not four. SOAP is offered here as well as at the requirement it
         wins, so that the last state is not answerable by noticing which
         mechanism has not been used yet. It is also the place where a
         contract can be separated from SOAP: the file has one too. */
      choices: ["pat-rest", "pat-queue", "pat-soap", "pat-file", "pat-webhook"],
      fits: "pat-file",
      needLabel: "The requirement",
      brief: [
        "Stock forecasting recalculates the reorder forecast once a night. It " +
        "reads one file, and nobody left here can change it.",
        "It needs the day's stock movements from warehouse management: " +
        "412,000 rows."
      ],
      decider:
        "a large group of records, once a night, into a system whose only " +
        "interface is a file",
      source: "Warehouse management",
      sourceRole: "Records every stock movement",
      target: "Stock forecasting",
      targetRole: "Accepts one file a night and cannot be changed",
      middle: "Integration platform",
      middleRole: "Holds the file until it is collected",
      subject: "the day's stock movements",
      endpoint: "/api/stock-movements",
      hook: "/hooks/stock-moved",
      payload: '{"accepted": true}',
      reference: "412,000 accepted",
      operation: "PostStockMovements",
      change: "The warehouse finishes despatching for the day.",
      work: "recalculates the reorder forecast",
      file: "stock-movements-2026-08-09.csv",
      rows: "412,000 rows",
      initiator: "source",
      onFit: {
        cue: "412,000 rows, once",
        body: [
          "Warehouse management wrote the file and uploaded it. Stock " +
          "forecasting collected it at 02:00 and loaded it in twelve minutes.",
          "It fits because the requirement is a group of records on a " +
          "schedule, and because the receiving system reads a file and " +
          "nothing else.",
          "Watch who started. The warehouse pushed the file to the folder; " +
          "stock forecasting pulled it out. The same transfer is a push at " +
          "one end and a pull at the other."
        ]
      },
      onMiss: {
        "pat-rest": {
          cue: "412,000 requests",
          body: [
            "One request and one response moves one thing. This requirement " +
            "moves 412,000 rows into a system that has no API at all.",
            "An API is not a better version of a file. It is a different " +
            "shape, for a different requirement."
          ]
        },
        "pat-queue": {
          cue: "412,000 messages",
          body: [
            "A queue would carry each movement as its own message, to a " +
            "system that reads one file a night.",
            "The receiving system's only interface is a file. That constraint " +
            "does not go away because messages feel more current."
          ]
        },
        "pat-webhook": {
          cue: "Nothing to notify, and nothing to receive it",
          body: [
            "A webhook tells another system that one thing happened. Stock " +
            "forecasting publishes no endpoint to call.",
            "It could not act on a single movement in any case. It " +
            "recalculates from a whole day at once."
          ]
        },
        "pat-soap": {
          cue: "A contract, and no service to send it to",
          body: [
            "SOAP is a request and a response against a service with a " +
            "declared contract. Stock forecasting publishes no service at " +
            "all, so there is nothing to call.",
            "There is a contract here, though, and it is the file: its " +
            "columns, its order and its name, agreed between the two systems " +
            "and unchanged for years. A formal contract is not something " +
            "only a web service can have."
          ]
        }
      }
    },

    /* R6 — no hint, and all six mechanisms offered. Introduces SOAP as a
       category with a contract, and closes the loop on request-response not
       being a pull. */
    {
      id: "req-vat-return",
      choices: ["pat-rest", "pat-webhook", "pat-soap", "pat-poll", "pat-queue", "pat-file"],
      fits: "pat-soap",
      needLabel: "The requirement",
      brief: [
        "Finance and inventory has to submit the quarterly VAT return to the " +
        "tax authority, which is outside the organisation entirely.",
        "The tax authority publishes one web service. Its message structure " +
        "is set by a formal contract, it validates every submission against " +
        "that contract, and it offers nothing else."
      ],
      decider:
        "the other party publishes one web service with a formal contract, " +
        "and you do not choose their interface",
      source: "Finance and inventory",
      sourceRole: "Holds the figures for the quarter",
      target: "The tax authority",
      targetRole: "Outside the organisation. Publishes one web service",
      middle: "Integration platform",
      middleRole: "Holds the message until it is taken",
      subject: "the quarterly VAT return",
      endpoint: "/VatSubmissionService",
      hook: "/hooks/vat-accepted",
      payload: '{"reference": "VR-3391"}',
      reference: "VR-3391",
      operation: "SubmitReturn",
      change: "The quarter closes.",
      work: "records the submission reference VR-3391",
      file: "vat-q2-2026.xml",
      rows: "1 return",
      initiator: "source",
      onFit: {
        cue: "Their service, their contract",
        body: [
          "SOAP is a structured web-service approach: one endpoint, a named " +
          "operation, an XML message whose shape is declared in a formal " +
          "contract, and a response. The tax authority validated the " +
          "submission against that contract before answering.",
          "It fits for one reason: it is what the tax authority publishes. A " +
          "contract agreed in advance and checked on arrival is the point of " +
          "it, and it is why SOAP is still carrying traffic in established " +
          "estates.",
          "It is a request and a response, like the stock call in the first " +
          "requirement — except that finance started it and finance sent the " +
          "information. A request and a response is not always a pull."
        ]
      },
      onMiss: {
        "pat-rest": {
          cue: "Not on offer",
          body: [
            "A REST API over HTTP would be a reasonable thing to want, and " +
            "the run above shows it doing the same job.",
            "The tax authority does not publish one. You choose your side of " +
            "an interface; you do not choose the other party's."
          ]
        },
        "pat-webhook": {
          cue: "The wrong way round",
          body: [
            "A webhook is the system holding the information telling another " +
            "one that it changed. Here finance has something to submit and " +
            "the tax authority is not asking.",
            "There is no endpoint at finance for the tax authority to call " +
            "either."
          ]
        },
        "pat-poll": {
          cue: "Nothing to check for",
          body: [
            "Polling is for finding out that something changed somewhere " +
            "else. Finance already knows the quarter has closed.",
            "The requirement is to submit a return, not to notice one."
          ]
        },
        "pat-queue": {
          cue: "The queue is inside your own estate",
          body: [
            "A message on the integration platform is accepted by the " +
            "integration platform. The tax authority never sees it.",
            "Something would still have to call their service. A queue moves " +
            "the wait; it does not replace the submission."
          ]
        },
        "pat-file": {
          cue: "They read no folder",
          body: [
            "A scheduled file transfer moves records into a location the " +
            "other system reads. The tax authority publishes a web service " +
            "and validates what arrives at it.",
            "This is one submission on a fixed date, not a group of records " +
            "on a nightly schedule."
          ]
        }
      }
    }
  ],

  /* --- the runs -----------------------------------------------------------
     What each mechanism actually DOES, tick by tick, for whichever pair of
     systems the current step is about. Two variants each: the far side
     answering, and the far side not answering.

     A tick is { clock, by, to, text, wait }.
       by / to   a lane key, or null for something that happens with no
                 message crossing the interface. The lane order is
                 source -> middle -> target, so `by` and `to` decide which way
                 the arrow points and the learner sees the push/pull axis
                 rather than reading it.
       wait      the state of the system that STARTED the exchange, at the end
                 of this tick: true is Waiting, false is Carrying on, null is
                 nothing to report. This column is the sync/async axis.

     REQUEST AND RESPONSE HAS TWO VARIANTS, keyed on the case's `initiator`.
     When the asker wants something it is a pull; when the holder submits
     something it is a push. Same mechanism, opposite ends of one axis, which
     is the single most useful thing here and the reason it is modelled as
     data rather than assumed.

     The outcomes when the far side is not answering are deliberately
     DIFFERENT for every mechanism, and the queue and webhook ones are
     conditional. Nothing here promises delivery, durability or eventual
     processing, because no scenario in this activity establishes any of them. */

  runs: {

    "pat-rest": {
      ask: {
        available: {
          summary: "One request, one answer, inside a second.",
          ticks: [
            { clock: "09:20:01", by: "target", to: "source", wait: true,
              text: function (c) { return "GET " + c.endpoint; } },
            { clock: "09:20:01", by: "source", to: null, wait: true,
              text: function (c) { return "Looks up " + c.subject + "."; } },
            { clock: "09:20:02", by: "source", to: "target", wait: false,
              text: function (c) { return "200 OK — " + c.payload; } },
            { clock: "09:20:02", by: "target", to: null, wait: false,
              text: function (c) { return "Has the answer and " + c.work + "."; } }
          ],
          reading: {
            starts: function (c) {
              return "Pull. " + c.target + " started, because it is the " +
                "system that wants " + c.subject + ".";
            },
            waits: function (c) {
              return "Synchronous. " + c.target + " could not carry on until " +
                "the answer came back.";
            },
            note: function () {
              return "One endpoint, one request, one response. The answer " +
                "arrives inside the same interaction.";
            }
          }
        },
        unavailable: {
          summary: "One request, no answer.",
          ticks: [
            { clock: "09:20:01", by: "target", to: "source", wait: true,
              text: function (c) { return "GET " + c.endpoint; } },
            { clock: "09:20:03", by: null, to: null, wait: true,
              text: function () { return "Nothing comes back."; } },
            { clock: "09:20:31", by: null, to: null, wait: true,
              text: function (c) {
                return c.target + " cannot get the answer it needs now.";
              } }
          ],
          reading: {
            starts: function (c) {
              return "Pull. " + c.target + " started, and there is nobody to " +
                "answer it.";
            },
            waits: function (c) {
              return "Synchronous, and still waiting. " + c.target +
                " cannot get the answer it needs now.";
            },
            note: function (c) {
              return c.source + "'s availability is immediately " + c.target +
                "'s problem. That is what a synchronous call costs.";
            }
          }
        }
      },
      send: {
        available: {
          summary: "One submission, one answer, inside a second.",
          ticks: [
            { clock: "09:20:01", by: "source", to: "target", wait: true,
              text: function (c) { return "POST " + c.endpoint + " — " + c.subject; } },
            { clock: "09:20:01", by: "target", to: null, wait: true,
              text: function (c) { return "Records it and " + c.work + "."; } },
            { clock: "09:20:02", by: "target", to: "source", wait: false,
              text: function (c) { return "200 OK — " + c.payload; } },
            { clock: "09:20:02", by: "source", to: null, wait: false,
              text: function (c) { return "Has " + c.reference + " and carries on."; } }
          ],
          reading: {
            starts: function (c) {
              return "Push. " + c.source + " started, because it is the " +
                "system with something to send.";
            },
            waits: function (c) {
              return "Synchronous. " + c.source + " could not carry on until " +
                c.target + " answered.";
            },
            note: function () {
              return "A request and a response is not always a pull. Here the " +
                "system holding the information starts it.";
            }
          }
        },
        unavailable: {
          summary: "One submission, no answer.",
          ticks: [
            { clock: "09:20:01", by: "source", to: "target", wait: true,
              text: function (c) { return "POST " + c.endpoint + " — " + c.subject; } },
            { clock: "09:20:03", by: null, to: null, wait: true,
              text: function () { return "Nothing comes back."; } },
            { clock: "09:20:31", by: null, to: null, wait: true,
              text: function (c) {
                return c.source + " cannot get the answer it needs now.";
              } }
          ],
          reading: {
            starts: function (c) {
              return "Push. " + c.source + " started, and there is nobody to " +
                "answer it.";
            },
            waits: function (c) {
              return "Synchronous, and still waiting. " + c.source +
                " cannot get the answer it needs now.";
            },
            note: function (c) {
              return c.source + " and " + c.target + " have to be working at " +
                "the same moment, or this exchange does not happen.";
            }
          }
        }
      }
    },

    "pat-soap": {
      ask: {
        available: {
          summary: "One call against the published contract, one response.",
          ticks: [
            { clock: "11:00:00", by: "target", to: "source", wait: true,
              text: function (c) {
                return "POST " + c.endpoint + " — operation " + c.operation;
              } },
            { clock: "11:00:01", by: "source", to: null, wait: true,
              text: function () {
                return "Validates the message against the published contract.";
              } },
            { clock: "11:00:02", by: "source", to: "target", wait: false,
              text: function (c) { return "Response — " + c.reference; } }
          ],
          reading: {
            starts: function (c) {
              return "Pull. " + c.target + " started, because it wants " +
                c.subject + ".";
            },
            waits: function (c) {
              return "Synchronous. " + c.target + " could not carry on until " +
                "the response came back.";
            },
            note: function () {
              return "One endpoint and a named operation, with the message " +
                "structure set by a contract both sides hold.";
            }
          }
        },
        unavailable: {
          summary: "One call, no response.",
          ticks: [
            { clock: "11:00:00", by: "target", to: "source", wait: true,
              text: function (c) {
                return "POST " + c.endpoint + " — operation " + c.operation;
              } },
            { clock: "11:00:03", by: null, to: null, wait: true,
              text: function () { return "Nothing comes back."; } },
            { clock: "11:00:31", by: null, to: null, wait: true,
              text: function (c) {
                return c.target + " cannot get the answer it needs now.";
              } }
          ],
          reading: {
            starts: function (c) { return "Pull. " + c.target + " started."; },
            waits: function (c) {
              return "Synchronous, and still waiting. " + c.target +
                " cannot get the answer it needs now.";
            },
            note: function () {
              return "A formal contract says what a message must look like. " +
                "It says nothing about the other system being up.";
            }
          }
        }
      },
      send: {
        available: {
          summary: "One submission, validated against the contract, one response.",
          ticks: [
            { clock: "11:00:00", by: "source", to: "target", wait: true,
              text: function (c) {
                return "POST " + c.endpoint + " — XML envelope, operation " +
                  c.operation;
              } },
            { clock: "11:00:01", by: "target", to: null, wait: true,
              text: function () {
                return "Validates the message against the published contract.";
              } },
            { clock: "11:00:02", by: "target", to: "source", wait: false,
              text: function (c) { return "Response — accepted, " + c.reference; } },
            { clock: "11:00:02", by: "source", to: null, wait: false,
              text: function (c) { return "Records the reference and carries on."; } }
          ],
          reading: {
            starts: function (c) {
              return "Push. " + c.source + " started, because it is the one " +
                "with something to submit.";
            },
            waits: function (c) {
              return "Synchronous. " + c.source + " could not carry on until " +
                c.target + " answered.";
            },
            note: function () {
              return "A request and a response, with the message structure " +
                "agreed in advance and checked on arrival.";
            }
          }
        },
        unavailable: {
          summary: "One submission, no response.",
          ticks: [
            { clock: "11:00:00", by: "source", to: "target", wait: true,
              text: function (c) {
                return "POST " + c.endpoint + " — XML envelope, operation " +
                  c.operation;
              } },
            { clock: "11:00:03", by: null, to: null, wait: true,
              text: function () { return "Nothing comes back."; } },
            { clock: "11:00:31", by: null, to: null, wait: true,
              text: function (c) {
                return c.source + " cannot get the answer it needs now.";
              } }
          ],
          reading: {
            starts: function (c) { return "Push. " + c.source + " started."; },
            waits: function (c) {
              return "Synchronous, and still waiting. " + c.source +
                " cannot get the answer it needs now.";
            },
            note: function (c) {
              return "The submission has not happened. " + c.source +
                " has to be working at the same moment as " + c.target + ".";
            }
          }
        }
      }
    },

    "pat-webhook": {
      available: {
        summary: "One message, sent at the moment the change happened.",
        ticks: [
          { clock: "09:02:30", by: "source", to: null, wait: null, mark: "change",
            text: function (c) { return c.change; } },
          { clock: "09:02:30", by: "source", to: "target", wait: true,
            text: function (c) { return "POST " + c.hook + " — " + c.subject; } },
          { clock: "09:02:31", by: "target", to: "source", wait: false,
            text: function () { return "200 OK — accepted"; } },
          { clock: "09:02:31", by: "target", to: null, wait: false,
            text: function (c) { return "Now " + c.work + "."; } }
        ],
        reading: {
          starts: function (c) {
            return "Push. " + c.source + " started, at the moment " +
              c.subject + " changed.";
          },
          waits: function (c) {
            return "Synchronous, briefly. " + c.source + " waited for " +
              c.target + " to accept the message, then carried on.";
          },
          note: function () {
            return "A push is still a call the sender makes and waits on. " +
              "Push and asynchronous are not the same thing.";
          }
        }
      },
      unavailable: {
        summary: "One message, and nothing received it.",
        ticks: [
          { clock: "09:02:30", by: "source", to: null, wait: null, mark: "change",
            text: function (c) { return c.change; } },
          { clock: "09:02:30", by: "source", to: "target", wait: true,
            text: function (c) { return "POST " + c.hook + " — " + c.subject; } },
          { clock: "09:02:33", by: null, to: null, wait: true,
            text: function () { return "Nothing accepts the notification."; } },
          { clock: "09:02:33", by: null, to: null, wait: false,
            text: function (c) { return c.target + " does not know."; } }
        ],
        reading: {
          starts: function (c) {
            return "Push. " + c.source + " started, and nothing was listening.";
          },
          waits: function (c) {
            return "Synchronous, briefly, and the wait ended with no " +
              "acceptance. " + c.source + " carried on regardless.";
          },
          note: function (c) {
            return "Nothing accepted the notification. Whether " + c.source +
              " sends it again is a property of that system, and this " +
              "scenario does not say.";
          }
        }
      }
    },

    "pat-poll": {
      available: {
        summary: "Four checks. Three found nothing. The fourth found the change.",
        ticks: [
          { clock: "09:00:00", by: "target", to: "source", wait: true,
            text: function (c) { return "GET " + c.endpoint; } },
          { clock: "09:00:00", by: "source", to: "target", wait: false,
            text: function () { return "200 OK — nothing has changed"; } },
          { clock: "09:01:00", by: "target", to: "source", wait: true,
            text: function (c) { return "GET " + c.endpoint; } },
          { clock: "09:01:00", by: "source", to: "target", wait: false,
            text: function () { return "200 OK — nothing has changed"; } },
          { clock: "09:02:00", by: "target", to: "source", wait: true,
            text: function (c) { return "GET " + c.endpoint; } },
          { clock: "09:02:00", by: "source", to: "target", wait: false,
            text: function () { return "200 OK — nothing has changed"; } },
          { clock: "09:02:30", by: "source", to: null, wait: null, mark: "change",
            text: function (c) { return c.change; } },
          { clock: "09:03:00", by: "target", to: "source", wait: true,
            text: function (c) { return "GET " + c.endpoint; } },
          { clock: "09:03:00", by: "source", to: "target", wait: false,
            text: function (c) { return "200 OK — " + c.payload; } },
          { clock: "09:03:00", by: "target", to: null, wait: false,
            text: function (c) {
              return "Now " + c.work + ", half a minute after it changed.";
            } }
        ],
        reading: {
          starts: function (c) {
            return "Pull. " + c.target + " started, every time.";
          },
          waits: function () {
            return "Each check is synchronous. The process is not: the change " +
              "was found on a later check rather than when it happened.";
          },
          note: function (c) {
            return "Three of the four checks found nothing. That is what a " +
              "pull costs, and it is the price of needing nothing at all " +
              "from " + c.source + ".";
          }
        }
      },
      unavailable: {
        summary: "Three checks, no answers. Nothing found.",
        ticks: [
          { clock: "09:00:00", by: "target", to: "source", wait: true,
            text: function (c) { return "GET " + c.endpoint; } },
          { clock: "09:00:03", by: null, to: null, wait: false,
            text: function () { return "No answer."; } },
          { clock: "09:01:00", by: "target", to: "source", wait: true,
            text: function (c) { return "GET " + c.endpoint; } },
          { clock: "09:01:03", by: null, to: null, wait: false,
            text: function () { return "No answer."; } },
          { clock: "09:02:30", by: "source", to: null, wait: null, mark: "change",
            text: function (c) { return c.change; } },
          { clock: "09:03:00", by: "target", to: "source", wait: true,
            text: function (c) { return "GET " + c.endpoint; } },
          { clock: "09:03:03", by: null, to: null, wait: false,
            text: function () { return "No answer."; } },
          { clock: "09:03:03", by: null, to: null, wait: false,
            text: function (c) {
              return "The change is still in " + c.source + ".";
            } }
        ],
        reading: {
          starts: function (c) {
            return "Pull. " + c.target + " started, and kept starting.";
          },
          waits: function () {
            return "Each check is synchronous and each one ended with " +
              "nothing. The next check happens anyway.";
          },
          note: function (c) {
            return c.target + " has nothing yet. The change is still in " +
              c.source + ", and the next check that gets an answer finds it.";
          }
        }
      }
    },

    "pat-queue": {
      available: {
        summary: "Accepted in a second. The work happened thirteen seconds later.",
        ticks: [
          { clock: "09:20:01", by: "source", to: "middle", wait: true,
            text: function (c) { return "Sends " + c.subject + "."; } },
          { clock: "09:20:01", by: "middle", to: "source", wait: false,
            text: function () { return "Accepted."; } },
          { clock: "09:20:01", by: "source", to: null, wait: false,
            text: function (c) { return "Carries on. It does not wait for " + c.target + "."; } },
          { clock: "09:20:14", by: "target", to: "middle", wait: null,
            text: function () { return "Takes the next message."; } },
          { clock: "09:20:15", by: "target", to: null, wait: null,
            text: function (c) { return "Now " + c.work + "."; } }
        ],
        reading: {
          starts: function (c) {
            return "Push. " + c.source + " started, and " + c.target +
              " took the message when it was ready.";
          },
          waits: function (c) {
            return "Asynchronous. " + c.source + " did not need the work " +
              "finished to carry on — though it did wait for " + c.middle +
              " to accept the message.";
          },
          note: function (c) {
            return c.source + " and " + c.target + " never had to be working " +
              "at the same moment. Asynchronous is about that, not about " +
              "being slow.";
          }
        }
      },
      unavailable: {
        summary: "Accepted. The work has not happened.",
        ticks: [
          { clock: "09:20:01", by: "source", to: "middle", wait: true,
            text: function (c) { return "Sends " + c.subject + "."; } },
          { clock: "09:20:01", by: "middle", to: "source", wait: false,
            text: function () { return "Accepted."; } },
          { clock: "09:20:01", by: "source", to: null, wait: false,
            text: function (c) { return "Carries on. It does not wait for " + c.target + "."; } },
          { clock: "09:20:14", by: null, to: null, wait: false,
            text: function (c) { return c.target + " is not answering. Nothing takes the message."; } },
          { clock: "09:23:00", by: null, to: null, wait: false,
            text: function (c) { return "The message is still on " + c.middle + "."; } }
        ],
        reading: {
          starts: function (c) {
            return "Push. " + c.source + " started, and nothing has taken " +
              "the message.";
          },
          waits: function (c) {
            return "Asynchronous. " + c.source + " may carry on, if " +
              c.middle + " accepted the message — and it did here.";
          },
          note: function (c) {
            return "The work has not happened. The message waits, and " +
              "nothing in this scenario says how long " + c.middle +
              " holds it or what it does when it fills up.";
          }
        }
      }
    },

    "pat-file": {
      available: {
        summary: "One file, written at 23:00 and collected at 02:00.",
        ticks: [
          { clock: "23:00", by: "source", to: null, wait: null,
            text: function (c) { return "Writes " + c.subject + " to " + c.file + "."; } },
          { clock: "23:04", by: "source", to: "middle", wait: false,
            text: function (c) { return "Uploads " + c.file + " over SFTP — " + c.rows + "."; } },
          { clock: "02:00", by: "target", to: "middle", wait: null,
            text: function (c) { return "Collects " + c.file + "."; } },
          { clock: "02:12", by: "target", to: null, wait: null,
            text: function (c) { return "Loads " + c.rows + " and " + c.work + "."; } }
        ],
        reading: {
          starts: function (c) {
            return "Both. " + c.source + " pushed the file to the folder, " +
              "and " + c.target + " pulled it out at 02:00.";
          },
          waits: function () {
            return "Asynchronous. Neither system waited for the other, and " +
              "the two never ran at the same moment.";
          },
          note: function () {
            return "The same transfer is a push at one end and a pull at the " +
              "other. Which one it is depends on who moves the file.";
          }
        }
      },
      unavailable: {
        summary: "The file was written. Nothing collected it.",
        ticks: [
          { clock: "23:00", by: "source", to: null, wait: null,
            text: function (c) { return "Writes " + c.subject + " to " + c.file + "."; } },
          { clock: "23:04", by: "source", to: "middle", wait: false,
            text: function (c) { return "Uploads " + c.file + " over SFTP — " + c.rows + "."; } },
          { clock: "02:00", by: null, to: null, wait: false,
            text: function (c) { return c.target + " does not collect it."; } },
          { clock: "06:00", by: null, to: null, wait: false,
            text: function () { return "The file is still in the folder. Nothing has read it."; } }
        ],
        reading: {
          starts: function (c) {
            return "A push with nothing pulling. " + c.source +
              " wrote and uploaded the file; nobody collected it.";
          },
          waits: function (c) {
            return "Asynchronous. " + c.source + " finished its night either " +
              "way and never waited for " + c.target + ".";
          },
          note: function (c) {
            return "The file is where it was put. Whether " + c.target +
              " picks it up on the next schedule is a property of " + c.target +
              ", and this scenario does not say.";
          }
        }
      }
    }
  },

  /* --- the eleven states --------------------------------------------------
     `signal` names the concept a state introduces, rendered as CONCEPT · x.
     Six of the eleven carry one; the states that practise something already
     named, and the recap, carry none — which is what keeps the marker worth
     reading.

     THE SHAPE, and why each state is the kind it is:

       1  orient          read only     six ways, one interface
       2  push and pull   WORKED ×2     watched, before anything is asked
       3  sync and async  WORKED ×2     watched, on one pair of systems
       4  the outage      LEARNER RUN   the switch opens; the principle lands
       5  stock figure    guided, hint  REST, with an endpoint and a payload
       6  the invoice     guided, hint  polling wins on the merits
       7  order events    guided        the hint is withdrawn from here
       8  consent         guided        polling rejected on cost, not principle
       9  the forecast    guided        batch and file, push and pull at once
      10  the VAT return  INDEPENDENT   all six offered, SOAP, and no hint
      11  recap           read only     two axes, six mechanisms, no ranking */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "Six ways to move the same thing",
      case: "change",
      body: [
        "One interface: the system that holds the information on the left, " +
        "the system that needs it on the right, and whatever happens between " +
        "them in the middle.",
        "You will run each mechanism, watch the exchange, and then choose one " +
        "for six requirements this estate actually has."
      ],
      action: "Start"
    },

    /* S2 PRE-TEACH: WHO STARTS ----------------------------------------
       Demonstrated, not asked. Both runs are watched before anything is
       required of the learner, and neither is presented as the better one. */
    {
      signal: "Push and pull",
      title: "Who starts?",
      case: "change",
      runKind: "demo",
      demos: ["pat-poll", "pat-webhook"],
      body: [
        "Run both worked examples. Watch which system sends the first message."
      ],
      demoFeedback: {
        "pat-poll": {
          cue: "The notification service asked, four times",
          body: [
            "This is a pull. The system that wants the information starts the " +
            "exchange, and it has to keep asking, because nothing tells it " +
            "when the address changes.",
            "Three of the four checks found nothing. Now run the other one."
          ]
        },
        "pat-webhook": {
          cue: "The customer platform sent one message",
          body: [
            "This is a push. The system that holds the information starts the " +
            "exchange, at the moment the information changes.",
            "One message instead of four checks, and no gap between the change " +
            "and the notification service knowing about it."
          ]
        }
      },
      complete: {
        cue: "Same change, two starters",
        body: [
          "Push and pull is one question only: which system begins the " +
          "exchange. It says nothing yet about waiting.",
          "Neither is better. A push needs the holding system to offer one and " +
          "to know where to send it. A pull needs nothing from the other " +
          "system at all, and that is often exactly why it wins."
        ]
      }
    },

    /* S3 PRE-TEACH: DOES THE STARTER WAIT ------------------------------
       Both runs are pushes, so the second axis cannot be read off the first.
       That is the whole reason this pair of systems was chosen. */
    {
      signal: "Synchronous and asynchronous",
      title: "Does the starter wait?",
      case: "order",
      runKind: "demo",
      demos: ["pat-rest", "pat-queue"],
      body: [
        "Run both worked examples. Watch the right-hand column: what the " +
        "order service can do while the exchange is under way."
      ],
      demoFeedback: {
        "pat-rest": {
          cue: "The order service waited",
          body: [
            "Synchronous. The order service cannot carry on until finance " +
            "answers, because it needs the invoice number that comes back in " +
            "the answer.",
            "Note who started: the order service. This is a push, and it " +
            "waited. Now run the other one."
          ]
        },
        "pat-queue": {
          cue: "The order service carried on",
          body: [
            "Asynchronous. The order service did not need the invoice raised " +
            "in the same interaction. It sent the message, the integration " +
            "platform accepted it, and the order service continued.",
            "Asynchronous is not a statement about speed. Finance raised the " +
            "invoice thirteen seconds later."
          ]
        }
      },
      complete: {
        cue: "Both were pushes. Only one waited",
        body: [
          "Push and pull is about which system starts. Synchronous and " +
          "asynchronous is about whether the starter needs the exchange " +
          "finished before it can carry on. Two questions, asked separately.",
          "And notice what the order service still waited for in the queue " +
          "run: it waited for the integration platform to accept the message. " +
          "A queue takes away the wait on finance. It does not take away " +
          "every wait."
        ]
      }
    },

    /* S4 THE OUTAGE, RUN BY THE LEARNER -------------------------------
       The switch opens here and the learner runs the same two mechanisms on
       the same pair of systems, with one thing changed. The principle is
       named afterwards, once it has been watched. */
    {
      signal: "Coupling in time",
      title: "The far side stops answering",
      case: "order",
      runKind: "run",
      demos: ["pat-rest", "pat-queue"],
      /* Every mechanism is runnable here. A step about what an outage does to
         each of them cannot offer only two of them; the two in `demos` are
         what carries the step on, and the other four are there to be tried,
         because their outcomes are all different and all worth seeing. */
      offers: ["pat-rest", "pat-queue", "pat-webhook", "pat-poll", "pat-file", "pat-soap"],
      requireOutage: true,
      farSide: true,
      body: [
        "Finance stops answering. Set the far side to Not answering, then run " +
        "the REST API and the queue again.",
        "The other four are here to try as well. Each one does something " +
        "different when the far side is not there."
      ],
      hint: "The switch is above the exchange. Set it before you run anything.",
      demoFeedback: {
        "pat-rest": {
          cue: "The order service is stuck",
          body: [
            "The order service cannot get the answer it needs now. Finance is " +
            "not answering, so the order cannot be confirmed.",
            "Now run the queue, with the far side still not answering."
          ]
        },
        "pat-queue": {
          cue: "The order service carried on. The work did not happen",
          body: [
            "The order service may carry on, because the integration platform " +
            "accepted the message. If nothing had accepted it there would be " +
            "nothing to carry on from.",
            "The invoice has not been raised. The message waits, and nothing " +
            "in this scenario says how long the integration platform holds it."
          ]
        }
      },
      offOutage: {
        cue: "The far side is still answering",
        body: [
          "That run went through, because the far side is set to Answering.",
          "Set it to Not answering and run it again. The point of this step is " +
          "what each mechanism does when the other system is not there."
        ]
      },
      principle: {
        cue: "Coupling in time",
        body: [
          "If one system cannot continue until another answers, the two have " +
          "to be working at the same moment, and the second one's outage is " +
          "the first one's outage. That is temporal coupling.",
          "Taking the work off the interaction moves that dependency. It does " +
          "not remove it: something still has to accept the message, and the " +
          "work still has to happen afterwards."
        ]
      }
    },

    /* S5 GUIDED, WITH A HINT ------------------------------------------- */
    {
      signal: "REST and HTTP",
      title: "The website needs a stock figure",
      requirement: "req-stock-check",
      runKind: "choose",
      body: [
        "Choose a mechanism. Pressing one runs it, so you can try any of them " +
        "and watch what it does."
      ],
      hint: "Read the last sentence of the requirement again. It says when the answer is needed."
    },

    /* S6 GUIDED, WITH A HINT ------------------------------------------- */
    {
      signal: null,
      title: "The order service wants to know an invoice exists",
      requirement: "req-invoice-poll",
      runKind: "choose",
      body: [
        "Same again. Run whichever you like before you settle on one."
      ],
      hint: "Two of these need the other system to offer something. Read what finance offers."
    },

    /* S7 THE HINT IS WITHDRAWN ---------------------------------------- */
    {
      signal: null,
      title: "Three systems must react to a confirmed order",
      requirement: "req-order-events",
      runKind: "choose",
      body: [
        "No hint from here. Read what the requirement will not accept."
      ]
    },

    /* S8 ---------------------------------------------------------------- */
    {
      signal: null,
      title: "A customer withdraws marketing consent",
      requirement: "req-consent-change",
      runKind: "choose",
      body: [
        "Two of these would get the notification service there. Only one of " +
        "them matches what the requirement asks for."
      ]
    },

    /* S9 NEW MECHANISM, NO HINT --------------------------------------- */
    {
      signal: "Batch and file transfer",
      title: "The forecast needs a day of stock movements",
      requirement: "req-forecast-file",
      runKind: "choose",
      body: [
        "Read what the receiving system can accept before you read anything " +
        "else."
      ]
    },

    /* S10 INDEPENDENT: ALL SIX OFFERED, NO HINT ----------------------- */
    {
      signal: "SOAP",
      title: "The VAT return goes to the tax authority",
      requirement: "req-vat-return",
      runKind: "choose",
      body: [
        "All six this time, and the other party is outside the organisation."
      ]
    },

    /* S11 RECAP -------------------------------------------------------- */
    {
      signal: null,
      title: "Two questions, six mechanisms",
      body: [
        "Who starts the exchange? The system that holds the information " +
        "starts a push. The system that wants it starts a pull.",
        "Does the starter have to wait? Synchronous means it needs the " +
        "exchange finished before it can carry on. Asynchronous means it does " +
        "not need the receiving work finished in the same interaction — which " +
        "is not the same as saying it is slow."
      ],
      recapPatterns: true,
      closing: [
        "Those are two separate questions, and the answers do not fall into a " +
        "tidy grid. Polling is a pull, each check is synchronous, and the " +
        "process it serves is not: the change is found on a later check.",
        "A file transfer is a push where the sending system writes it and a " +
        "pull where the receiving system collects it, and you watched both " +
        "ends of one transfer. A queue takes the wait off the receiving " +
        "system and leaves a short one on whatever accepts the message. Any " +
        "grid that puts each of those in exactly one box is wrong about the " +
        "mechanism, not the other way round.",
        "There is no generally correct mechanism here. Six requirements, six " +
        "different answers, and each was decided by a property of the " +
        "requirement: when the answer is needed, what the other system " +
        "offers, how much is moving, and what it costs you if the far side " +
        "stops answering.",
        "This is one fictional estate and six requirements. Nothing here is " +
        "measured, and the times in the exchange are part of the scenario " +
        "rather than a figure from anywhere."
      ]
    }
  ],

  /* --- what a run is answered with in a step that is not about it ------- */

  offTarget: {
    cue: "Worth seeing, and not what this step is waiting for",
    body: [
      "That run is real and the reading beside it is true. Every mechanism " +
      "does something different when the far side stops answering, and this " +
      "is one of them.",
      "The step carries on once you have run the request and response, and " +
      "then the queue, with the far side not answering."
    ]
  },

  /* --- the marks on an answered choice ---------------------------------
     The glyph is decoration; the label beside it is what a screen reader
     reads, and the feedback below says the same thing again in a sentence.
     Nothing is ever taken out of play: every choice stays pressable, so a
     learner can go back and run the others after settling. */

  choiceMarks: {
    fits: { glyph: "✓", label: "Fits this requirement" },
    tried: { glyph: "·", label: "Tried: does not meet this requirement" }
  },

  /* --- announcements ---------------------------------------------------- */

  announce: {
    ready: "Ready. Nothing has run yet.",

    ran: function (name, summary) {
      return name + ". " + summary;
    },

    reading: function (starts, waits) {
      return starts + " " + waits;
    },

    farSide: function (state) {
      return "The far side of this interface is now set to " + state + ".";
    },

    answered: function (cue, reason) {
      return cue + ". " + reason;
    },

    finished: "Complete. Two questions, six mechanisms, and no general winner."
  },

  /* --- the artefact -----------------------------------------------------
     The learner's own work: the mechanism they settled on for each of the six
     requirements, and the property of the requirement that decided it. It
     reads nothing the learner did not do, it records no requirement that was
     not settled, and it says on its face that it came from one fictional
     estate and is not a standard. */

  artefactLeadPending:
    "Ready once you have settled all six requirements.",

  artefactLead:
    "A short note recording the two questions, the six mechanisms, and what " +
    "you chose for each requirement. There is nothing to fill in.",

  artefactNotReady:
    "Settle all six requirements first. The note records the mechanism you " +
    "chose for each one.",

  artefactHeading: "Choosing an integration mechanism",

  artefactIntro:
    "Two questions to ask about any interface, the six mechanisms this " +
    "activity covered, and what was chosen for each requirement.",

  artefactAxesHeading: "The two questions",

  artefactAxes: [
    "**Which system starts the exchange?** The system holding the " +
    "information starts a push. The system that wants it starts a pull.",
    "**Does the starter have to wait?** Synchronous means it needs the " +
    "exchange finished before it can carry on. Asynchronous means it does not " +
    "need the receiving work finished in the same interaction. That is not a " +
    "statement about speed.",
    "They are separate questions. A webhook is a push and the sender still " +
    "waits for the receiver to accept it. Polling is a pull whose checks are " +
    "each synchronous, serving a process that is not. A file transfer is a " +
    "push at the writing end and a pull at the collecting end."
  ],

  artefactPatternsHeading: "The six mechanisms",

  artefactChoicesHeading: "What was chosen, and why",

  artefactChoiceLine: function (title, name, decider) {
    return "- **" + title + "** — " + name + ". Chosen because " + decider + ".";
  },

  artefactOutageHeading: "If the far side stops answering",

  artefactOutage: [
    "**Synchronous request and response.** The caller cannot get the answer " +
    "it needs now, and the far side's outage is immediately its own.",
    "**Asynchronous through a queue.** The sender may continue if the " +
    "messaging layer accepted the message. The receiving work has not " +
    "happened, and how long the message is held is a property of that layer, " +
    "not something a mechanism guarantees.",
    "**Webhook.** Nothing accepts the notification. Whether the sending " +
    "system offers it again is a property of that system.",
    "**Polling.** The check gets no answer and the next one happens anyway. " +
    "The change is still in the system that holds it.",
    "**Scheduled file transfer.** The file is written and nothing reads it, " +
    "until something does."
  ],

  artefactNote:
    "These six requirements are from Contoso Retail, one fictional estate " +
    "used across this collection. This is a record of six decisions and the " +
    "reasoning behind them, not an integration standard: another " +
    "organisation with the same systems could reasonably decide differently. " +
    "Nothing in the activity was measured, and the times in the exchanges " +
    "were part of the scenario."
};
