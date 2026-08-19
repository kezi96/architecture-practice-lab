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

   HOW THE SENTENCES ARE WRITTEN. Every line here names the system that acts.
   Not "the starter", "the far side", "the holder" or "the requesting party" —
   the customer platform, the order service, finance and inventory. Where a
   line genuinely has to speak about any system, it says "the system that
   has the new information" rather than inventing a role noun for it. See
   "Concrete technical language" in docs/interactive-learning-standard.md.

   EVERY IMPORTANT TERM IS DEFINED IN A SENTENCE FIRST AND NAMED AFTERWARDS.
   The learner watches the order service wait, reads that it could not carry
   on until finance answered, and only then meets the word "synchronous". A
   term written [[like this]] is rendered by components/term-tip.js as a bold
   word carrying its one-line definition from COPY.glossary on hover, on
   focus and on tap. NOTHING A LEARNER HAS TO DO IS ONLY IN A DEFINITION;
   markers appear in the teaching panel and nowhere else, so no definition
   can ever sit over the workspace.

   TWO AXES, KEPT APART, AND NO GRID
     Push and pull    which system sends the FIRST message.
     Sync and async   whether that system has to wait for the exchange to
                      finish before it can carry on.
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

     "Asynchronous means slower."   It means the sending system does not need
                                    the receiving work finished in the same
                                    interaction. The queue run raises the
                                    invoice thirteen seconds later and the copy
                                    says so.
     "Push is asynchronous."        A webhook is a push and the sender waits
                                    for the receiver to accept it. Stated in
                                    the reading of every webhook run.
     "Request-response is a pull."  Only when the system that asks is the one
                                    that wants something back. The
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

  /* Concrete, and short. An earlier version warned that none of the six was
     picked for being modern — an answer to an argument the learner has not
     had yet, and a claim they have no way to evaluate on the first screen.
     The cases make that point by themselves: six requirements, six different
     mechanisms, each winning on what its exchange needs. */
  lead:
    "Six ways to move one piece of information between two systems. Run " +
    "each one, watch what it does, then choose one for each of six " +
    "requirements.",

  /* Three sentences a learner could say out loud afterwards. They are on
     screen from the first moment, so they carry no marked terms: a definition
     for a word the learner has not met yet is a glossary, and this is not
     where the teaching happens. */
  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "say which system sends the first message in an exchange, and whether that system has to wait for a reply;",
      "say what a REST API, a SOAP service, a webhook, polling, a message queue and a scheduled file transfer are each for;",
      "choose one of them by reading what a requirement needs, and say what happens to it when the other system stops answering."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  /* --- finishing a step --------------------------------------------------
     A learner who has just watched two worked examples must never have to
     wonder whether that was the whole activity. So the moment a step is
     complete the panel says what the NEXT one is, by name, immediately above
     the control that goes there. "Continue" on its own answers "what do I
     press"; it does not answer "is there more". */

  advanceLead: function (nextTitle) {
    return "Step complete. Next: " + nextTitle;
  },

  /* Shown after one of a pair of worked examples has been run, on whichever
     one the learner ran first. It used to be a sentence at the end of one
     mechanism's feedback, which meant a learner who happened to run the other
     one first was told nothing and saw no control — the step looked finished
     when it was half done. */
  stillToRun: function (name) {
    return "One still to run: " + name + ". Run it and compare the two.";
  },

  /* --- key terms ----------------------------------------------------------
     The block under the workbench. The visual shows the behaviour; this names
     it and defines it, in the fewest words that are still true.

     ONLY THE TERMS THE CURRENT INTERACTION NEEDS. A state that introduces a
     concept carries its terms here; a state that practises one carries none,
     and the same rule decides whether a state carries a signal. That is what
     stops this becoming a glossary wall.

     AND ONLY ONCE PER SCREEN. A term listed here is rendered in the teaching
     panel as bold text with no definition attached to it, because the
     definition is already on screen, six inches away. Terms taught on an
     EARLIER screen keep the hover-and-focus reminder, which is the one job
     that treatment is still doing. */

  keyTermsTitle: "Key terms",

  resetMessage: "Cleared. Back to the first step, with nothing run.",

  continueLabel: "Continue",

  /* The control that leads into the recap. "Continue" there implies another
     state is coming; this one says the teaching is done. */
  finishLabel: "Finish",

  /* --- the nutshell definitions ------------------------------------------
     Eleven terms arrive inside twenty minutes. Keeping the real ones is the
     standard's rule and it is not negotiable; assuming they are already
     understood is the failure this block exists to stop.

     WHAT A DEFINITION HERE IS. One or two plain sentences, naming the system
     that acts. It is a REMINDER: the term is always explained in the
     sentence that first uses it, and the run on the board has always shown
     the behaviour before the word arrives. A learner who never opens one of
     these can still finish the activity. That is the test.

     WHAT EACH ONE IS CAREFUL ABOUT
       push / pull        say who sends first, and nothing about waiting.
       synchronous        waiting for the exchange, not "being fast".
       asynchronous       not needing the receiving WORK finished, which is
                          not a claim about speed and not a promise that it
                          happens at all.
       queue              a place a message waits. Not a product, and no
                          claim about how long it is held.
       webhook            an address the receiving system gave out first —
                          which is why a webhook is only available when the
                          other system offers one.
       SOAP               a category with a contract, in production now.
       REST               an interface over HTTP. No maturity levels.
     ---------------------------------------------------------------------- */

  glossary: {
    push: {
      term: "Push",
      definition:
        "The system that has the new information sends it, without being " +
        "asked for it."
    },
    pull: {
      term: "Pull",
      definition:
        "The system that wants the information asks the other system for it."
    },
    polling: {
      term: "Polling",
      definition:
        "Asking again and again, on a timer, whether anything has changed."
    },
    webhook: {
      term: "Webhook",
      definition:
        "A message one system sends to another the moment a particular " +
        "event happens, to an address the receiving system gave it in advance."
    },
    synchronous: {
      term: "Synchronous",
      definition:
        "The system that sent the first message waits for the exchange to " +
        "finish before it carries on."
    },
    asynchronous: {
      term: "Asynchronous",
      definition:
        "The system that sent the first message does not need the receiving " +
        "work finished before it carries on. That says nothing about how " +
        "long the work takes."
    },
    queue: {
      term: "Message queue",
      definition:
        "A place a message waits until a receiving system takes it."
    },
    batch: {
      term: "Batch",
      definition:
        "A group of records moved together, usually on a schedule, rather " +
        "than one at a time as each one happens."
    },
    sftp: {
      term: "SFTP",
      definition:
        "A way of moving files between two systems over an encrypted " +
        "connection."
    },
    rest: {
      term: "REST API",
      definition:
        "An endpoint, a request and a response over HTTP: a common way for " +
        "one system to ask another for data, or to change it."
    },
    soap: {
      term: "SOAP",
      definition:
        "A web-service approach in which two systems exchange XML messages " +
        "whose structure is set by a formal contract."
    },
    http: {
      term: "HTTP",
      definition:
        "The request-and-response protocol the web runs on. One system " +
        "sends a request to an address and gets a response back."
    },
    endpoint: {
      term: "Endpoint",
      definition:
        "One address on a system that another system can send a request to."
    },
    contract: {
      term: "Formal service contract",
      definition:
        "A declaration, agreed by both systems in advance, of exactly what a " +
        "message must contain. The receiving system checks every message " +
        "against it."
    },
    "temporal-coupling": {
      term: "Temporal coupling",
      definition:
        "Two systems have to be working at the same moment, or the exchange " +
        "between them does not happen."
    }
  },

  /* --- the workspace ---------------------------------------------------- */

  exchangeTitle: "The exchange",

  /* Above the transcript. The bench above it names the same two systems,
     so this says what the block underneath is: the same run, written out
     tick by tick. */
  transcriptTitle: "The run, tick by tick",

  runEmpty: "Nothing has run yet.",

  /* Always under the board, because it settles two things at once. A run of a
     mechanism the other system does not offer still shows what that mechanism
     WOULD do — which is the only way to compare it — and the feedback beside
     it is where "and it is not on offer here" belongs. */
  runNote:
    "A run shows what a mechanism would do between these two systems, " +
    "whether or not the other system offers it; the feedback beside the run " +
    "says whether it is on offer. The times are part of the scenario, so " +
    "that order and gaps are visible. Nothing here is measured.",

  previousLine: function (name, summary) {
    return "Previous run — " + name + ": " + summary;
  },

  /* The two things a run reports, kept as two readings rather than one
     coordinate. A third line carries whatever this particular run does not
     fit neatly, which is the point.

     Both are written as the questions a lecturer would ask over a diagram,
     because that is what the learner is meant to be able to ask of any
     interface afterwards. */
  readingLabels: {
    starts: "Which system sent the first message",
    waits: "Did that system have to wait",
    note: "Worth noticing"
  },

  /* The state of the system that sent the first message, tick by tick. Words,
     in the row: the alignment and the rule beside them are second copies of
     these. */
  runStates: {
    waiting: "Waiting",
    carrying: "Carrying on"
  },

  /* --- the bench --------------------------------------------------------
     Words for the spatial view. Every one of them is also a word the
     transcript uses, because the bench is aria-hidden and must not be the
     only place anything is said. */

  bench: {
    idle: "Idle",
    working: "Working",
    changed: "Changed",
    silent: "Not answering",

    /* What travels, per mechanism. Short enough to sit on a token that
       moves, and specific enough to be worth reading. */
    token: {
      "pat-rest": "REQUEST",
      "pat-soap": "SOAP · XML",
      "pat-webhook": "EVENT",
      "pat-poll": "CHECK",
      "pat-queue": "MESSAGE",
      "pat-file": "FILE"
    },

    /* The two mechanisms that put something between the systems, and what
       that something is called. */
    bay: {
      "pat-queue": "Queue",
      "pat-file": "SFTP folder"
    },

    /* SOAP carries the same shape as a REST call and is told apart by its
       contract, not by inventing different movement for it. */
    contract: "Formal service contract",

    held: "Waiting to be processed",

    /* Two empty-slot lines, because the truth changes. Before Start there
       are no mechanisms to press or drop, so the slot must not invite it. */
    slotBeforeStart: "Press Start to load the mechanisms",
    slotEmpty: "Press a mechanism below, or drag one here",

    /* The tray label says what to do, because the tiles sit below the
       exchange and "Mechanisms" alone did not say that pressing one and then
       pressing Run is the flow. */
    trayLabel: function (kind) {
      return (kind === "demo" ? "Worked examples" : "Mechanisms") +
        ": press one, then press Run";
    },

    run: function (name) { return "Run " + name; },
    runAgain: function (name) { return "Run " + name + " again"; },

    /* pat-file accumulates before it moves, which is the whole reason a
       scheduled transfer exists. The pile is the visible form of that. */
    pileNote: function (count) {
      return count + " records waiting for tonight";
    }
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

  /* --- the switch for the system at the other end -------------------------
     A real fieldset of real radios, and it does not exist at all until the
     state that needs it. Nothing in this activity is ever a disabled form
     control: a control the learner cannot use is a question they can only
     answer by pressing it. See "Affordance honesty" in the standard.

     THE NOTE NAMES BOTH SYSTEMS rather than saying "the far side". Which one
     a mechanism has to reach depends on the mechanism — the notification
     service reaches left when it polls, the customer platform reaches right
     when it sends a webhook — so the note names the pair and the run shows
     which of them the message went to. */

  farSide: {
    /* Named. "The system at the other end" on its own left the learner to
       work out which system that was; the box now names the system on the
       right of the exchange, which is the one the bench marks Not answering. */
    legend: function (ctx) {
      return "The system at the other end: " + ctx.target;
    },
    note:
      "Set it to Not answering, then run a mechanism. Each run shows what " +
      "that mechanism does when the system it has to reach is not there.",
    answering: "Answering",
    notAnswering: "Not answering",
    valueTitle: function (ctx) {
      return "The system at the other end: " + ctx.target;
    },
    valueNote:
      "It is answering in these worked examples. In a later step you set " +
      "it yourself and watch what changes when it stops answering.",
    valueTerm: "Right now"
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
      what: "One system calls another's web service, and a formal contract " +
        "sets exactly what the message must contain.",
      forWhat:
        "Call a service whose message structure both systems agreed in " +
        "advance, and which checks every message against that agreement as " +
        "it arrives."
    },
    {
      id: "pat-webhook",
      name: "Webhook",
      short: "Webhook",
      what: "The system with the new information sends it to the other one, " +
        "the moment it changes.",
      forWhat:
        "Have the system that holds the information send it the moment it " +
        "changes — where that system offers to."
    },
    {
      id: "pat-poll",
      name: "Polling",
      short: "Polling",
      what: "One system asks another, again and again, whether anything changed.",
      forWhat:
        "Find out that something changed, when the other system will not " +
        "tell you and a gap between the change and knowing about it is " +
        "acceptable."
    },
    {
      id: "pat-queue",
      name: "Message queue",
      short: "Queue",
      what: "One system leaves a message somewhere, and the other system " +
        "takes it later.",
      forWhat:
        "Send work to another system without needing that work finished " +
        "before you carry on."
    },
    {
      id: "pat-file",
      name: "Scheduled file transfer",
      short: "File transfer",
      what: "One system writes a group of records to a file, and the other " +
        "collects it on a schedule.",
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
        "The notification service uses that address on everything it sends, " +
        "so it needs the new one.",
        "Here are two ways the notification service can get it."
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
        "The customer confirms order 4471. Finance and inventory has to " +
        "raise the invoice for it.",
        "Here are two ways the order service can send that message."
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
      /* THE READING BESIDE THE RUN ALREADY STATES BOTH AXES. So every onFit
         block below answers the one question the reading does not: why this
         mechanism fits THIS REQUIREMENT. Saying "it is a pull, and it is
         synchronous" here as well would be the third telling of something
         the learner has watched and can still read. */
      onFit: {
        cue: "One request, one response",
        body: [
          "GET /api/stock/SKU-4471 answered 200 OK with " +
          '{"sku": "SKU-4471", "available": 42}.',
          "It fits because the customer website cannot finish the page " +
          "without that number, and one [[http|HTTP]] request and response " +
          "puts it there."
        ]
      },
      onMiss: {
        "pat-queue": {
          cue: "Nothing came back to show",
          body: [
            "The customer website put a message on the queue and carried on " +
            "immediately. No answer came back, because a queue does not " +
            "return one.",
            "The requirement says the figure has to be in the page. A " +
            "mechanism that lets the website carry on without an answer " +
            "cannot meet that."
          ]
        },
        "pat-file": {
          cue: "A figure from last night",
          body: [
            "The file moves once a night. The number in the page would be as " +
            "old as the last transfer.",
            "There is nothing wrong with a scheduled file transfer. It is " +
            "the wrong shape for a question asked while a page is loading."
          ]
        },
        "pat-poll": {
          cue: "Asking repeatedly does not make it arrive sooner",
          body: [
            "[[polling|Polling]] is the same request and response, repeated " +
            "on a timer. The customer website would still have to ask " +
            "finance and inventory for this figure and wait for the answer, " +
            "and the checks in between would find nothing worth having.",
            "Polling earns its place when the other system will not tell you " +
            "anything and a gap is acceptable. Here there is no gap to accept."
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
        "finance and inventory offers no way of telling you when an invoice " +
        "is raised, and an hour's delay is acceptable",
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
          "It fits because finance and inventory will not tell anybody when " +
          "an invoice is raised, and because the requirement allows about an " +
          "hour.",
          "The order service pays for that with repeated calls and a delay. " +
          "In return it needs nothing at all from finance.",
          "That is not a fallback. It is the mechanism that matches what " +
          "finance actually offers."
        ]
      },
      onMiss: {
        "pat-webhook": {
          cue: "There is no webhook to use",
          body: [
            "A [[webhook]] is sent by the system that has the new " +
            "information, which here is finance and inventory. Finance does " +
            "not offer one, and it is a bought product nobody here can " +
            "change.",
            "A mechanism the other system does not offer is not available to " +
            "you, however well it would fit."
          ]
        },
        "pat-queue": {
          cue: "Somebody still has to put a message on it",
          body: [
            "A [[queue|message queue]] carries messages a system has already " +
            "decided to send. Finance and inventory sends nothing.",
            "The order service would be waiting for a message that nobody " +
            "puts there."
          ]
        },
        "pat-rest": {
          cue: "That is one request",
          body: [
            "One request and one response answers the question once: is " +
            "there an invoice at this moment. Finance raises it later, so " +
            "the answer is no.",
            "Repeat that request on a timer and you have polling, which is " +
            "the mechanism this requirement is asking for."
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
          "It fits because the order service does not need any of that work " +
          "finished before it can confirm the order.",
          "The order service and the three systems never have to be working " +
          "at the same moment. The order service and the integration " +
          "platform still do: something had to accept the message."
        ]
      },
      onMiss: {
        "pat-rest": {
          cue: "Three calls, three waits",
          body: [
            "The order service called warehouse management and waited for an " +
            "answer. Do that for each of the three systems and confirming an " +
            "order takes as long as the slowest of them, and fails if any " +
            "one of them does not answer.",
            "The requirement says the customer must not wait for those three " +
            "systems. A [[synchronous]] call makes whether they are up the " +
            "order service's problem."
          ]
        },
        "pat-webhook": {
          cue: "A push is still a call",
          body: [
            "The order service sent the notification and then waited for " +
            "warehouse management to accept it. A [[webhook]] is a " +
            "[[push]], and it is still an [[http|HTTP]] request that the " +
            "sending system makes and waits on.",
            "So the same problem comes back: three receiving systems, three " +
            "calls, and an order that cannot be confirmed while one of them " +
            "is not answering. Push does not mean asynchronous."
          ]
        },
        "pat-file": {
          cue: "Hours after the customer pressed the button",
          body: [
            "The order goes into a file, and the file moves on the next " +
            "schedule. Warehouse management would start picking that night.",
            "A scheduled file transfer is a good answer for a group of " +
            "records on a schedule. This is one event that three systems " +
            "need to know about soon."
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
        "the change has to be acted on the moment it happens, and the " +
        "customer platform offers to tell you",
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
          "It fits because the customer platform offers a [[webhook]] on " +
          "record change, and because the requirement is about acting the " +
          "moment consent changes rather than some time later."
        ]
      },
      onMiss: {
        "pat-poll": {
          cue: "This would work, and here is what it costs",
          body: [
            "Polling ran four checks and found the change on the fourth. To " +
            "act as quickly as a webhook does, the notification service " +
            "would have to ask the customer platform every minute, and " +
            "nearly every one of those checks would find nothing.",
            "That is worth doing when the other system will not tell you " +
            "anything. The customer platform does tell you, so the extra " +
            "checks buy nothing."
          ]
        },
        "pat-rest": {
          cue: "One question, asked once",
          body: [
            "A single request tells the notification service whether consent " +
            "has changed at that moment. Nothing tells it when to ask.",
            "Consent changes without warning, so some system has to send a " +
            "message at the moment it happens."
          ]
        },
        "pat-queue": {
          cue: "The customer platform does not put messages on your queue",
          body: [
            "A queue would mean the two systems never had to be working at " +
            "the same moment — but it needs the customer platform to send a " +
            "message to that queue. The customer platform is a vendor " +
            "product, and what it offers is webhooks and an API.",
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
          "It fits because the requirement is a [[batch]] — a group of " +
          "records moved together, on a schedule — and because stock " +
          "forecasting reads a file and nothing else.",
          "One transfer, and it was a push at the writing end and a pull at " +
          "the collecting end."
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
            "A queue would carry each stock movement as its own message, to " +
            "a system that reads one file a night.",
            "Stock forecasting's only interface is a file. That constraint " +
            "does not go away because messages feel more up to date."
          ]
        },
        "pat-webhook": {
          cue: "Nothing to notify, and nothing to receive it",
          body: [
            "A webhook tells another system that one thing has happened. " +
            "Stock forecasting publishes no [[endpoint]] for warehouse " +
            "management to send one to.",
            "It could not act on a single movement in any case. Stock " +
            "forecasting recalculates from a whole day at once."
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
        "the tax authority publishes one web service with a formal contract, " +
        "and you do not choose another organisation's interface",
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
          "[[soap|SOAP]] is a structured web-service approach: one " +
          "[[endpoint]], a named operation, an XML message whose structure " +
          "is declared in a formal contract, and a response. The tax " +
          "authority validated the submission against that contract before " +
          "it answered.",
          "It fits for one reason: it is what the tax authority publishes. A " +
          "contract agreed in advance and checked on arrival is why SOAP is " +
          "still carrying traffic in established estates.",
          "Finance sent the first message, and sent the information rather " +
          "than asking for it. A request and a response is not always a pull."
        ]
      },
      onMiss: {
        "pat-rest": {
          cue: "Not on offer",
          body: [
            "A [[rest|REST API]] over HTTP would be a reasonable thing to " +
            "want, and the run above shows it doing the same job.",
            "The tax authority does not publish one. You choose your own " +
            "side of an interface. You do not choose the tax authority's."
          ]
        },
        "pat-webhook": {
          cue: "The wrong way round",
          body: [
            "A webhook is the system that has the new information telling " +
            "another system about it. Here finance and inventory has a " +
            "return to submit, and the tax authority has not asked for " +
            "anything.",
            "There is no endpoint at finance for the tax authority to call, " +
            "either."
          ]
        },
        "pat-poll": {
          cue: "Nothing to check for",
          body: [
            "Polling is for finding out that something has changed somewhere " +
            "else. Finance and inventory already knows the quarter has " +
            "closed.",
            "The requirement is to submit a return, not to notice one."
          ]
        },
        "pat-queue": {
          cue: "The queue is inside your own estate",
          body: [
            "A message on the integration platform is accepted by the " +
            "integration platform. The tax authority never sees it.",
            "Something would still have to call the tax authority's service. " +
            "A queue moves the wait somewhere else; it does not make the " +
            "submission."
          ]
        },
        "pat-file": {
          cue: "The tax authority reads no folder",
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
            return "A push is still a call that the sending system makes and " +
              "waits on. Push and asynchronous are not the same thing.";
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
      /* Task first. The learner needs to know what to do before the axes
         and the lanes are explained; those arrive at the steps that use
         them. */
      body: [
        "You will run six mechanisms for moving information between two " +
        "systems, watch what each one does, then choose one for each of " +
        "six requirements.",
        "1. Press Start to load the first two mechanisms.",
        "2. Press a mechanism below the exchange, or drag one onto it.",
        "3. Press Run and watch what happens."
      ],
      action: "Start"
    },

    /* S2 PRE-TEACH: WHO STARTS ----------------------------------------
       Demonstrated, not asked. Both runs are watched before anything is
       required of the learner, and neither is presented as the better one. */
    {
      signal: "Push and pull",
      title: "Which system sends the first message?",
      case: "change",
      runKind: "demo",
      demos: ["pat-poll", "pat-webhook"],
      body: [
        "Run both worked examples, and watch which system sends the first " +
        "message each time. The two are below the exchange: press one, then " +
        "press Run."
      ],
      /* The four words this screen is about, defined under the workbench that
         has just shown them. The feedback below NAMES each one against what
         the learner watched; it does not define it a second time. */
      keyTerms: [
        { key: "polling",
          definition:
            "The notification service checks the customer platform again " +
            "and again, to see whether the email address has changed." },
        { key: "webhook",
          definition:
            "The customer platform sends the new email address to the " +
            "notification service the moment it changes." },
        { key: "pull",
          definition:
            "The system that wants the information starts the exchange." },
        { key: "push",
          definition:
            "The system that has the new information starts the exchange." }
      ],
      /* SAY THE RESULT ONCE. The bench showed the four checks and the
         transcript beside it lists every one of them, so neither of these
         retells the sequence. They give the result and the name. */
      demoFeedback: {
        "pat-poll": {
          cue: "The notification service asked, four times",
          body: [
            "Three of the four checks found nothing.",
            "The notification service started every exchange, and it is the " +
            "system that wants the address. That is [[polling]], and it is a " +
            "[[pull]]."
          ]
        },
        "pat-webhook": {
          cue: "The customer platform sent one message",
          body: [
            "One message, and no gap between the change and the notification " +
            "service knowing about it.",
            "The customer platform started the exchange, and it is the " +
            "system that has the new address. That is a [[webhook]], and it " +
            "is a [[push]]."
          ]
        }
      },
      complete: {
        cue: "The same change, sent two different ways",
        body: [
          "Push and pull answer one question only: which system sends the " +
          "first message.",
          "Neither is better. A push needs the customer platform to offer " +
          "one. A pull needs nothing at all from the customer platform."
        ]
      }
    },

    /* S3 PRE-TEACH: DOES THE STARTER WAIT ------------------------------
       Both runs are pushes, so the second axis cannot be read off the first.
       That is the whole reason this pair of systems was chosen. */
    {
      signal: "Synchronous and asynchronous",
      title: "Does the order service have to wait?",
      case: "order",
      runKind: "demo",
      demos: ["pat-rest", "pat-queue"],
      body: [
        "Both of these are sent by the order service. Run them both, and " +
        "watch the last column of each row: it says what the order service " +
        "can do at that moment."
      ],
      keyTerms: [
        { key: "synchronous",
          definition:
            "The order service waits for finance and inventory to answer " +
            "before it carries on." },
        { key: "asynchronous",
          definition:
            "The order service carries on without waiting for the invoice " +
            "to be raised. It says nothing about how long that takes." },
        { key: "queue",
          definition:
            "A place a message waits until a receiving system takes it." }
      ],
      demoFeedback: {
        "pat-rest": {
          cue: "The order service waited",
          body: [
            "It could not carry on until finance and inventory answered, " +
            "because the invoice number comes back in that answer. That is " +
            "[[synchronous]].",
            "The order service sent first, so this is also a push. A push " +
            "can wait."
          ]
        },
        "pat-queue": {
          cue: "The order service carried on",
          body: [
            "The integration platform accepted the message and the order " +
            "service continued. Finance raised the invoice thirteen seconds " +
            "later. That is [[asynchronous]], and the integration platform " +
            "is the [[queue]].",
            "Asynchronous is not a statement about speed. The order service " +
            "simply did not have to wait for the invoice."
          ]
        }
      },
      complete: {
        cue: "Both were pushes. Only one waited",
        body: [
          "The order service sent first in both runs.",
          "With the REST call it waited for finance and inventory. With the " +
          "queue it waited for the integration platform to accept the " +
          "message, and nothing more.",
          "Push and pull asks which system starts. Synchronous and " +
          "asynchronous asks whether it waits."
        ]
      }
    },

    /* S4 THE OUTAGE, RUN BY THE LEARNER -------------------------------
       The switch opens here and the learner runs the same two mechanisms on
       the same pair of systems, with one thing changed. The principle is
       named afterwards, once it has been watched. */
    {
      signal: "Coupling in time",
      title: "Finance and inventory stops answering",
      case: "order",
      runKind: "run",
      demos: ["pat-rest", "pat-queue"],
      /* Every mechanism is runnable here. A step about what an outage does to
         each of them cannot offer only two of them; the two in `demos` are
         what carries the step on, and the other four are there to be tried,
         because their outcomes are all different and all worth seeing. */
      offers: ["pat-rest", "pat-queue", "pat-webhook", "pat-poll", "pat-file", "pat-soap"],
      /* Where "Run another mechanism" on the recap goes back to. Every one of
         the six is runnable here, which is what makes it the one state worth
         returning to when a learner wants to watch a mechanism again. */
      replayTarget: true,
      requireOutage: true,
      farSide: true,
      body: [
        "Finance and inventory goes down. Set the system at the other end to " +
        "Not answering, then run the REST API and the queue again on the " +
        "same two systems.",
        "The other four mechanisms are here to try as well. Each one does " +
        "something different when the system it has to reach is not there."
      ],
      hint: "The switch is above the exchange. Set it before you run anything.",
      keyTerms: [
        { key: "temporal-coupling",
          definition:
            "The order service and finance and inventory have to be working " +
            "at the same moment, or the exchange does not happen at all." }
      ],
      demoFeedback: {
        "pat-rest": {
          cue: "The order service is stuck",
          body: [
            "Finance and inventory is not answering, so the order cannot be " +
            "confirmed at all."
          ]
        },
        "pat-queue": {
          cue: "The order service carried on. The work did not happen",
          body: [
            "The integration platform accepted the message, so the order " +
            "service may carry on. The invoice has not been raised.",
            "Nothing in this scenario says how long the integration platform " +
            "holds the message."
          ]
        }
      },
      offOutage: {
        cue: "Finance and inventory is still answering",
        body: [
          "Set the switch above the exchange to Not answering, then run the " +
          "same mechanism again."
        ]
      },
      /* The technical qualification — that a queue moves the dependency
         rather than removing it — is made ONCE, concretely, on the step that
         teaches queues, and again in the recap. It is not repeated every
         time a queue is mentioned. */
      principle: {
        cue: "Coupling in time",
        body: [
          "If the order service must wait for finance and inventory, both " +
          "have to be available at the same moment. That is " +
          "[[temporal-coupling|temporal coupling]].",
          "A queue moves that dependency to the integration platform. " +
          "Finance can do the work later."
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
        "Choose a mechanism and run it. Run as many as you like before you " +
        "settle on one; each run shows what that mechanism would do here."
      ],
      /* NOT `rest`. This is a choose state, so the REST tile on the bench is
         already showing its own one-line description a few inches above —
         and a key term that repeats a visible tile is the duplication this
         block exists to avoid. What the tile does NOT explain is the two
         words it uses, so those are what this defines. The general REST
         definition is still a hover reminder, from COPY.glossary. */
      keyTerms: [
        { key: "http" },
        { key: "endpoint" }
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
        "Same again. Run whichever mechanisms you like before you settle on " +
        "one."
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
        "No hint from here on. Read the second paragraph of the requirement: " +
        "it says what must not happen."
      ]
    },

    /* S8 ---------------------------------------------------------------- */
    {
      signal: null,
      title: "A customer withdraws marketing consent",
      requirement: "req-consent-change",
      runKind: "choose",
      body: [
        "Two of these would get the change to the notification service. Only " +
        "one of them matches what the requirement asks for."
      ]
    },

    /* S9 NEW MECHANISM, NO HINT --------------------------------------- */
    {
      signal: "Batch and file transfer",
      title: "The forecast needs a day of stock movements",
      requirement: "req-forecast-file",
      runKind: "choose",
      body: [
        "Read what stock forecasting can accept before you read anything " +
        "else."
      ],
      keyTerms: [
        { key: "batch",
          definition:
            "A group of records moved together, on a schedule, rather than " +
            "one at a time as each one happens." },
        { key: "sftp",
          definition:
            "A secure way to move files between two systems." }
      ]
    },

    /* S10 INDEPENDENT: ALL SIX OFFERED, NO HINT ----------------------- */
    {
      signal: "SOAP",
      title: "The VAT return goes to the tax authority",
      requirement: "req-vat-return",
      runKind: "choose",
      body: [
        "All six mechanisms this time. And the tax authority is outside your " +
        "organisation, so you do not get to choose what it publishes."
      ],
      /* NOT `soap`, for the same reason: the SOAP tile is on the bench with
         its own description. The word the tile leans on and never explains
         is "contract", and that is the whole reason SOAP fits here. */
      keyTerms: [
        { key: "contract" }
      ]
    },

    /* S11 RECAP -------------------------------------------------------- */
    {
      signal: null,
      title: "Two questions to ask",
      /* The recap is a two-column reference: the six mechanisms on the left,
         in the workspace column the rest of the activity uses for the bench,
         and the two questions on the right. Neither column repeats the
         other — the left is what each mechanism DID here, the right is the
         pair of questions to ask of any interface. */
      body: [
        "Who sends the first message? [[push|Push]]: the system that has " +
        "the information sends it. [[pull|Pull]]: the system that wants it " +
        "asks for it.",
        "Who has to wait? [[synchronous|Synchronous]]: the calling system " +
        "waits for the exchange to finish. [[asynchronous|Asynchronous]]: " +
        "it does not need the receiving work finished in the same " +
        "interaction."
      ],
      recapPatterns: true,
      closing: [
        "Choose the mechanism that fits what the exchange needs.",
        "Those are two separate questions, and the answers do not fall into " +
        "a tidy grid. Polling is a pull " +
        "whose checks are each synchronous. A file transfer is a push at one " +
        "end and a pull at the other. A queue takes the wait off the " +
        "receiving system and leaves a short one on whatever accepts the " +
        "message. A grid that puts each of those in one box is wrong about " +
        "the mechanism.",
        "There is no generally correct mechanism here. Six requirements, six " +
        "different answers, each decided by a property of the requirement.",
        "This is one fictional estate. Nothing here is measured."
      ]
    }
  ],

  /* --- the recap's left column -------------------------------------------
     One line per mechanism, and each one recalls what the learner actually
     WATCHED rather than defining the term again. `forWhat` — the general
     "what it is architecturally for" line — is still what the exported note
     carries, because a note taken away from here has to stand on its own.
     This is the opposite job: it is a memory hook for a page the learner is
     still looking at. */

  recapMechanismsTitle: "The six mechanisms",

  recapMechanisms: [
    { id: "pat-rest",
      saw: "The customer website asked for a stock figure and waited for " +
        "the reply." },
    { id: "pat-soap",
      saw: "A request and a response again, in XML, against the tax " +
        "authority's formal contract." },
    { id: "pat-webhook",
      saw: "The customer platform sent the change the moment it happened." },
    { id: "pat-poll",
      saw: "The notification service asked again and again whether anything " +
        "had changed." },
    { id: "pat-queue",
      saw: "The order service handed the work over and carried on once the " +
        "message was accepted." },
    { id: "pat-file",
      saw: "412,000 records piled up and moved together as a scheduled " +
        "file over [[sftp|SFTP]]." }
  ],

  /* --- the recap's actions ------------------------------------------------
     Three, and the hierarchy is deliberate. Finish is the completion of the
     activity and leads to the thing the learner takes away. The other two
     are ways back in. */

  finishRecapLabel: "Finish",
  quickCheckLabel: "Quick check",
  replayLabel: "Run another mechanism",

  finished: {
    cue: "Activity complete",
    body: [
      "Your note is ready below, under Take this away. It records the " +
      "mechanism you chose for each requirement and what decided it."
    ]
  },

  /* --- the quick check ----------------------------------------------------
     RETRIEVAL PRACTICE, NOT ANOTHER LESSON. Five questions, one at a time,
     each one about a decision rather than about a word. Nothing is counted:
     there is no score, no total, no badge and no percentage, because the
     value is in answering and reading why, and a number at the end changes
     what the learner is doing it for.

     Every wrong answer is answered with one technical sentence — the same
     rule the activity's own feedback follows. */

  /* WHERE THE FITTING ANSWER SITS, question by question: 2, 1, 2, 3, 3.
     Authored, not shuffled — a runtime shuffle would give two learners
     different pages, break a reload, and make this untestable. Three of the
     three possible positions are used, and the first option is the answer
     once in five, so "always press the top one" is not a strategy. Checked
     in scripts/test-pick-the-pipe.py. */
  quickCheck: {
    title: "Quick check",
    lead:
      "Five questions about choosing a mechanism. Nothing is scored, and " +
      "you can leave at any point.",
    progress: function (at, total) {
      return "Question " + at + " of " + total + ".";
    },
    nextLabel: "Next question",
    backLabel: "Back to the recap",
    doneCue: "That is the check",
    done:
      "Nothing was scored. Run a mechanism again if any of those felt " +
      "uncertain, or take your note away.",

    questions: [
      {
        stem:
          "The customer website cannot finish loading its page until it has " +
          "a stock figure from another system. Which style of exchange fits?",
        options: [
          { text: "A message on a queue",
            why:
              "A queue takes the message and returns nothing to put in the " +
              "page." },
          { text: "A synchronous request and response",
            fits: true,
            why:
              "The answer has to arrive inside the same interaction, which " +
              "is what a synchronous request and response is for." },
          { text: "A scheduled file transfer overnight",
            why:
              "The figure in the page would be as old as the last nightly " +
              "transfer." }
        ]
      },
      {
        stem:
          "The notification service asks the customer platform every minute " +
          "whether an address has changed. Is that a push or a pull?",
        options: [
          { text: "A pull",
            fits: true,
            why:
              "The system that wants the information starts the exchange, " +
              "every time." },
          { text: "A push",
            why:
              "A push is started by the system that has the new " +
              "information. Here the notification service has nothing to " +
              "send." }
        ]
      },
      {
        stem:
          "The order service must not wait while warehouse management picks " +
          "an order, and confirming an order must not fail if warehouse " +
          "management is busy. Which style fits?",
        options: [
          { text: "Synchronous",
            why:
              "A synchronous call makes whether warehouse management is up " +
              "the order service's problem." },
          { text: "Asynchronous",
            fits: true,
            why:
              "The order service does not need the receiving work finished " +
              "before it can carry on." }
        ]
      },
      {
        stem:
          "Stock forecasting needs 412,000 records once a night, and reads " +
          "a file and nothing else. Which mechanism is plausible?",
        options: [
          { text: "A REST API call for each record",
            why:
              "Stock forecasting publishes no API, and this is 412,000 " +
              "records rather than one." },
          { text: "A webhook for each stock movement",
            why:
              "Stock forecasting recalculates from a whole day at once, and " +
              "publishes no endpoint to send one to." },
          { text: "A scheduled file transfer over SFTP",
            fits: true,
            why:
              "A group of records, on a schedule, into a system whose only " +
              "interface is a file." }
        ]
      },
      {
        stem:
          "A webhook and polling can both get the same change to the " +
          "notification service. What is the important difference?",
        options: [
          { text: "One of them uses HTTP and the other does not",
            why: "Both of them are HTTP requests." },
          { text: "One of them is always faster",
            why:
              "A webhook usually closes the gap, but the difference that " +
              "decides the design is who starts — and whether the other " +
              "system offers a webhook at all." },
          { text: "Which system sends the first message",
            fits: true,
            why:
              "A webhook is started by the system that has the change; " +
              "polling is started by the system that wants it." }
        ]
      }
    ]
  },

  /* --- what a run is answered with in a step that is not about it ------- */

  offTarget: {
    cue: "Worth seeing, but not what this step needs",
    body: [
      "Every mechanism does something different when the system it has to " +
      "reach stops answering, and this is one of them.",
      "To finish the step, run the REST API and the message queue with " +
      "Finance and inventory set to Not answering."
    ]
  },

  /* --- the marks on an answered choice ---------------------------------
     The glyph is decoration; the label beside it is what a screen reader
     reads, and the feedback below says the same thing again in a sentence.
     Nothing is ever taken out of play: every choice stays pressable, so a
     learner can go back and run the others after settling. */

  choiceMarks: {
    fits: { glyph: "✓", label: "Fits this requirement" },
    tried: { glyph: "·", label: "Tried: does not meet this requirement" },
    /* On a worked-example step there is no right answer to mark, but there
       is progress to show: which of the pair the learner has already run. */
    ran: { glyph: "✓", label: "Run" }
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
      return "The system at the other end is now set to " + state + ".";
    },

    /* The bench is aria-hidden, so fitting a mechanism has to be said. */
    fitted: function (name) {
      return name + " is between the two systems now. Run it to see what it " +
        "does.";
    },

    answered: function (cue, reason) {
      return cue + ". " + reason;
    },

    finished: "Complete. Two questions, six mechanisms, and no general winner.",

    /* Returning to an earlier state keeps every requirement already settled,
       so this says what changed and what did not. */
    replayed: function (title) {
      return "Back at " + title + ". Every mechanism can be run here, and " +
        "nothing you have already settled has been cleared.";
    },

    quickCheckOpened: "Quick check. Five questions, and nothing is scored.",

    exportReady: "Your note is ready, under Take this away."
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
    "**Which system sends the first message?** The system that holds the " +
    "information starts a push. The system that wants it starts a pull.",
    "**Does that system have to wait?** Synchronous means it needs the " +
    "exchange finished before it can carry on. Asynchronous means it does " +
    "not need the receiving work finished in the same interaction. That is " +
    "not a statement about speed.",
    "They are separate questions. A webhook is a push, and the sending " +
    "system still waits for the receiving system to accept the message. " +
    "Polling is a pull whose checks are each synchronous, serving a process " +
    "that is not. A file transfer is a push at the writing end and a pull at " +
    "the collecting end."
  ],

  artefactPatternsHeading: "The six mechanisms",

  artefactChoicesHeading: "What was chosen, and why",

  artefactChoiceLine: function (title, name, decider) {
    return "- **" + title + "** — " + name + ". Chosen because " + decider + ".";
  },

  artefactOutageHeading: "If the other system stops answering",

  artefactOutage: [
    "**Synchronous request and response.** The calling system cannot get the " +
    "answer it needs now, and the other system's outage is immediately its " +
    "own.",
    "**Asynchronous through a queue.** The sending system may continue if " +
    "the messaging layer accepted the message. The receiving work has not " +
    "happened, and how long the message is held is a property of that layer, " +
    "not something a mechanism guarantees.",
    "**Webhook.** Nothing accepts the notification. Whether the sending " +
    "system offers it again is a property of that system.",
    "**Polling.** The check gets no answer and the next one happens anyway. " +
    "The change is still in the system that holds it.",
    "**Scheduled file transfer.** The file is written and sits in the " +
    "folder. Nothing has read it, and nothing in the scenario says when " +
    "anything will."
  ],

  artefactNote:
    "These six requirements are from Contoso Retail, one fictional estate " +
    "used across this collection. This is a record of six decisions and the " +
    "reasoning behind them, not an integration standard: another " +
    "organisation with the same systems could reasonably decide differently. " +
    "Nothing in the activity was measured, and the times in the exchanges " +
    "were part of the scenario."
};
