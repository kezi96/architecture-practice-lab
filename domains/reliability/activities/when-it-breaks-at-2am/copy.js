/* =========================================================================
   When it breaks at 2am — learner copy and the three incidents

   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that metrics, traces and logs answer three different
   questions, and that an investigation is the act of narrowing — a metric
   names the minute, a trace names the hop, a log names the local event.

   THE ONE COMPUTED THING. Nothing on any of the three panes is authored
   against a minute or a request. An incident declares one fault:

       service   which hop stopped behaving
       from      the first minute it did
       kind      "error" — it fails; "slow" — it answers, late

   and everything on the console falls out of that:

     * a metric's ten minutes are its baseline until the fault minute and
       its faulted value from then on, and only if the metric moves at all;
     * a request's hops are answered up to the faulty hop, carry the fault
       at the faulty hop from the fault minute, and are never reached after
       it when the fault is an error;
     * a service's log for a request carries its routine lines, and the one
       line that matters only at the faulty hop, only from the fault minute.

   So the three panes agree with each other by construction. A trace that
   contradicts its own metric is not possible to author here.

   THE GUARDRAILS THIS COPY KEEPS
     * every incident carries a metric that does NOT move, so the learner
       reads scope rather than assuming the whole estate is down;
     * one incident has no errors anywhere — it is slow, not broken — so
       "search the logs for ERROR" is shown failing rather than warned about;
     * the unfiltered log volume is on screen before the filtered one, so
       noise is experienced rather than asserted;
     * a correlation ID is presented as something an estate may or may not
       have, and what you do without one is stated;
     * no observability product, agent, query language or vendor is named.

   THE INCIDENTS ARE INVENTED. Every count, duration and log line is
   declared here, not measured anywhere.
   ========================================================================= */

var INCIDENT_RULES = {
  /* A metric that stays flat through the fault, so the blast radius can be
     read off the console rather than guessed. */
  requireQuietMetric: true,
  /* A request sampled before the fault minute, so "this is what normal looks
     like" is on screen rather than described. */
  requireCleanTrace: true,
  /* An incident where nothing errors at all, so slow-not-broken is
     experienced. */
  requireSlowIncident: true
};

var COPY = {

  /* --- the console -------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `incident-evidence` console. */
  console: {

    /* Ten one-minute buckets. Everything on the page is indexed by these. */
    buckets: ["01:52", "01:53", "01:54", "01:55", "01:56",
              "01:57", "01:58", "01:59", "02:00", "02:01"],

    /* Every service any incident can name. `ms` is what this service adds
       to a request when it is behaving; `volume` is how many lines it writes
       in a minute, which is what makes an unfiltered log unusable. */
    services: [
      {
        id: "svc-checkout-web",
        name: "Checkout web",
        what: "The page a customer buys from.",
        ms: 40,
        volume: 6200,
        lines: [
          "GET /checkout/summary 200",
          "POST /checkout/confirm accepted"
        ]
      },
      {
        id: "svc-order-api",
        name: "Order API",
        what: "Takes the order and asks for the payment.",
        ms: 65,
        volume: 9400,
        lines: [
          "order accepted, 3 lines, 41.90",
          "calling authorise"
        ]
      },
      {
        id: "svc-payment",
        name: "Payment gateway",
        what: "Authorises the card with the card network.",
        ms: 210,
        volume: 3100,
        lines: [
          "authorise: opening connection to the card network",
          "authorise: 200, approved"
        ]
      },
      {
        id: "svc-ledger",
        name: "Ledger service",
        what: "Records the money movement.",
        ms: 90,
        volume: 2400,
        lines: [
          "posting 2 entries",
          "posted, balance updated"
        ]
      },
      {
        id: "svc-case-portal",
        name: "Case portal",
        what: "Where an agent updates a case.",
        ms: 35,
        volume: 5100,
        lines: [
          "PATCH /case/48219 received",
          "PATCH /case/48219 200"
        ]
      },
      {
        id: "svc-case-api",
        name: "Case API",
        what: "Reads and writes cases.",
        ms: 70,
        volume: 18400,
        lines: [
          "update accepted for case 48219",
          "asking the rules service"
        ]
      },
      {
        id: "svc-rules",
        name: "Rules service",
        what: "Decides what a case update is allowed to change.",
        ms: 120,
        volume: 41312,
        lines: [
          "update 48219 received, 14 rules to evaluate",
          "14 rules evaluated, update allowed"
        ]
      },
      {
        id: "svc-case-store",
        name: "Case store",
        what: "Holds the cases.",
        ms: 80,
        volume: 7700,
        lines: [
          "write case 48219 revision 31",
          "written, revision 31"
        ]
      },
      {
        id: "svc-indexer",
        name: "Search indexer",
        what: "Turns case changes into search documents.",
        ms: 150,
        volume: 12900,
        lines: [
          "batch of 240 changes picked up",
          "batch sent to the search cluster"
        ]
      },
      {
        id: "svc-search",
        name: "Search cluster",
        what: "Answers search queries.",
        ms: 60,
        volume: 8300,
        lines: [
          "index batch received",
          "batch committed, 240 documents"
        ]
      }
    ],

    /* --- the three incidents ---------------------------------------------
       Each declares one fault. Nothing else about the console is authored. */
    incidents: [

      /* A. The worked one. Something fails outright, and the hops after it
         are never reached. */
      {
        id: "inc-checkout",
        name: "Checkout failures",
        alertTitle: "Checkout error rate above 5%",
        alertText: "Fired at 02:00. The checkout error rate has been above " +
          "5% of requests for five minutes.",
        chain: ["svc-checkout-web", "svc-order-api", "svc-payment",
                "svc-ledger"],
        fault: {
          service: "svc-payment",
          from: 5,
          kind: "error",
          ms: 30,
          event: "authorise: the card network refused the connection, " +
            "3 attempts, giving up",
          why: "The Payment gateway cannot open a connection to the card " +
            "network, so it fails fast instead of authorising."
        },
        metrics: [
          {
            id: "met-checkout-errors",
            service: "svc-checkout-web",
            name: "Checkout errors",
            unit: "per minute",
            base: 2,
            faulted: 341,
            moves: true
          },
          {
            id: "met-checkout-orders",
            service: "svc-order-api",
            name: "Orders completed",
            unit: "per minute",
            base: 316,
            faulted: 11,
            moves: true
          },
          {
            id: "met-checkout-cases",
            service: "svc-case-api",
            name: "Case updates",
            unit: "per minute",
            base: 142,
            faulted: 142,
            moves: false
          }
        ],
        traces: [
          { id: "tr-checkout-1", bucket: 2, correlation: "c-4f19a8" },
          { id: "tr-checkout-2", bucket: 4, correlation: "c-71bd02" },
          { id: "tr-checkout-3", bucket: 6, correlation: "c-2ad7e5" },
          { id: "tr-checkout-4", bucket: 8, correlation: "c-91ec36" }
        ]
      },

      /* B. The one the learner works. Nothing errors. Searching the logs for
         a failure finds nothing at all, because there is no failure. */
      {
        id: "inc-cases",
        name: "Case updates are slow",
        alertTitle: "Case update time above 3 seconds",
        alertText: "Fired at 02:00. The slowest 5% of case updates have " +
          "taken longer than 3 seconds for four minutes.",
        chain: ["svc-case-portal", "svc-case-api", "svc-rules",
                "svc-case-store"],
        fault: {
          service: "svc-rules",
          from: 4,
          kind: "slow",
          ms: 4180,
          event: "waited 4,131 ms for a free connection in the pool",
          why: "The Rules service holds a fixed pool of database " +
            "connections. Requests queue for one, and the wait is the whole " +
            "of the delay."
        },
        metrics: [
          {
            id: "met-cases-p95",
            service: "svc-case-portal",
            name: "Case update time, slowest 5%",
            unit: "ms",
            base: 430,
            faulted: 4580,
            moves: true
          },
          {
            id: "met-cases-errors",
            service: "svc-case-portal",
            name: "Case update errors",
            unit: "per minute",
            base: 0,
            faulted: 0,
            moves: false
          },
          {
            id: "met-cases-volume",
            service: "svc-case-api",
            name: "Case updates accepted",
            unit: "per minute",
            base: 142,
            faulted: 139,
            moves: false
          }
        ],
        traces: [
          { id: "tr-cases-1", bucket: 1, correlation: "c-06be14" },
          { id: "tr-cases-2", bucket: 3, correlation: "c-5c8f70" },
          { id: "tr-cases-3", bucket: 6, correlation: "c-a3d219" },
          { id: "tr-cases-4", bucket: 8, correlation: "c-bf4470" }
        ]
      },

      /* C. The challenge. The alert is raised a long way from the fault, and
         two of the three metrics never move. */
      {
        id: "inc-search",
        name: "Search results are stale",
        alertTitle: "Search results 20 minutes behind",
        alertText: "Fired at 02:00. An agent reports that a case they " +
          "updated at 01:40 still shows the old status in search.",
        chain: ["svc-case-api", "svc-indexer", "svc-search"],
        fault: {
          service: "svc-indexer",
          from: 3,
          kind: "error",
          ms: 45,
          event: "batch rejected by the search cluster: mapping conflict " +
            "on the field caseStatus",
          why: "The Search indexer is sending a field the search cluster " +
            "will not accept, so every batch is rejected and nothing new " +
            "is indexed."
        },
        metrics: [
          {
            id: "met-search-indexed",
            service: "svc-indexer",
            name: "Documents indexed",
            unit: "per minute",
            base: 2410,
            faulted: 0,
            moves: true
          },
          {
            id: "met-search-updates",
            service: "svc-case-api",
            name: "Case updates accepted",
            unit: "per minute",
            base: 142,
            faulted: 141,
            moves: false
          },
          {
            id: "met-search-queries",
            service: "svc-search",
            name: "Search queries answered",
            unit: "per minute",
            base: 904,
            faulted: 911,
            moves: false
          }
        ],
        traces: [
          { id: "tr-search-1", bucket: 1, correlation: "c-3e7701" },
          { id: "tr-search-2", bucket: 2, correlation: "c-d40b95" },
          { id: "tr-search-3", bucket: 5, correlation: "c-88a1cf" },
          { id: "tr-search-4", bucket: 7, correlation: "c-1c6de8" }
        ]
      }
    ]
  },

  title: "When it breaks at 2am",

  lead:
    "An alert has fired. Three panes of evidence are open in front of you, " +
    "and each one answers a different question. Narrow from the alert to " +
    "the minute, from the minute to the hop, and from the hop to the line " +
    "that says what happened.",

  objectives: {
    title: "By the end of this activity",
    lead: "You will be able to:",
    items: [
      "Say what a metric, a trace and a log each answer, and what each one " +
        "cannot answer.",
      "Use a metric to find the minute a problem began, and a second metric " +
        "to bound how far it reaches.",
      "Read one request's hops and name the one that holds the failure or " +
        "the time.",
      "Use a correlation ID to get from a trace to the log lines for that " +
        "one request, and narrow by service and minute when there is no " +
        "correlation ID to use.",
      "Choose the next evidence source from the question you are asking, " +
        "and hand the investigation over in three lines."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the console's own words -------------------------------------------- */

  board: {
    title: "Incident console",
    note: "Invented incident. Every count, duration and log line here is " +
      "declared for this activity, not measured anywhere.",

    alertLabel: "Alert",

    sourcesTitle: "The three evidence sources",
    sourcesLead: "Select each one and read what it answers.",

    metricsTitle: "Metrics",
    metricsQuestion: "When did this begin, and how far does it reach?",
    metricsWhat: "One number per minute, added up across every request. " +
      "You see the shape of the whole system and no individual request at " +
      "all.",
    metricsCannot: "A metric cannot tell you which request failed, or why.",

    tracesTitle: "Traces",
    tracesQuestion: "Which hop?",
    tracesWhat: "One request, drawn as the hops it made in order, with what " +
      "each hop did and how long it took.",
    tracesCannot: "A trace cannot tell you why a hop behaved that way, and " +
      "it is one request rather than the pattern.",

    logsTitle: "Logs",
    logsQuestion: "What happened at that hop?",
    logsWhat: "Lines a service wrote as it worked. The most detail of the " +
      "three, and the most of it.",
    logsCannot: "A log cannot tell you the shape across the estate, and it " +
      "is unreadable until you have narrowed it down.",

    chartLead: function (name, unit) {
      return name + ", " + unit + ", one point per minute.";
    },
    chartScale: "Drawn against this metric's own highest minute, so bars " +
      "cannot be compared between metrics.",
    chartPick: "Metric",
    bucketLabel: function (time, value, unit) {
      return time + ": " + value + " " + unit;
    },
    noWindow: "No minute selected.",
    windowIs: function (time) { return "Minute selected: " + time + "."; },

    tracesLead: function (time) {
      return "Requests sampled around " + time + ".";
    },
    traceCorrelation: function (id) { return "Correlation ID " + id; },
    spanMs: function (ms) { return ms + " ms"; },
    spanNone: "—",
    hopLabel: function (at) { return "Hop " + at; },

    logsAll: "Show every line for this minute",
    logsFilter: function (id) { return "Filter by " + id; },
    logsVolume: function (name, time, count) {
      return name + " wrote " + count + " lines in the minute at " + time +
        ". These are three of them.";
    },
    logsFiltered: function (name, time, id, count) {
      return name + ", the minute at " + time + ", the " + count +
        " lines carrying " + id + ".";
    },
    logsNoneFiltered: "No lines at all. This service was never called for " +
      "this request, so its silence says nothing about what went wrong.",
    logsNotOpen: "The log is not open.",
    logKey: "The line that answers it",

    evidenceTitle: "Which evidence answers this?",
    evidenceOpen: "Opened"
  },

  outcomes: {
    ok: "Answered",
    error: "Failed",
    slow: "Answered, late",
    unreached: "Not reached"
  },

  outcomeWhy: {
    ok: "This hop did its work and answered.",
    error: "This hop did not answer. Whatever it was asked for did not " +
      "happen.",
    slow: "This hop answered, and took far longer than it does when the " +
      "system is behaving.",
    unreached: "The hop before this one failed, so nothing ever called it. " +
      "An empty log here means nothing."
  },

  traceOutcome: {
    ok: function (ms) { return "Answered in " + ms + " ms"; },
    error: "Failed"
  },

  readout: {
    title: "Selected",
    empty: "Select a metric, a minute, a request, a hop or an evidence " +
      "source to read it here.",

    sourceAnswers: "Answers",
    sourceWhat: "What it is",
    sourceCannot: "What it cannot say",

    metricLabel: "Metric",
    metricOn: "Measured on",
    metricShape: "Across the ten minutes",
    metricBefore: "First minute",
    metricAfter: "Last minute",
    metricFlat: "This metric does not change across the ten minutes.",
    metricMoved: function (time) {
      return "This metric changes at " + time + " and stays there.";
    },

    bucketValue: "Value",
    bucketRequests: "Requests sampled",
    bucketNone: "No request in this activity was sampled in this minute.",

    traceLabel: "Request",
    traceWhen: "Sampled at",
    traceResult: "Result",
    traceHops: "Hops",
    traceCorrelation: "Correlation ID",

    spanLabel: "Hop",
    spanService: "Service",
    spanDoes: "What it does",
    spanTook: "Took",
    spanOutcome: "Outcome",
    spanMeans: "What that means",

    logService: "What it does",
    logMinute: "Minute",
    logShowing: "Showing",
    logLinesLabel: "Lines on screen",
    logLines: function (shown, total) {
      return shown + ", out of " + total + " written that minute";
    }
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    readOf: function (seen, total) {
      return "Read " + seen + " of " + total;
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    alert: {
      term: "Alert",
      definition:
        "A rule watching a metric that tells somebody when the metric " +
        "crosses a line. It says something is wrong, not what."
    },
    metric: {
      term: "Metric",
      definition:
        "A number recorded again and again on a timer, aggregated across " +
        "every request. A count per minute, or a duration at a percentile."
    },
    trace: {
      term: "Trace",
      definition:
        "The record of one request across every service it touched, in " +
        "order, with what each one did and how long it took."
    },
    log: {
      term: "Log",
      definition:
        "The lines a single service wrote as it worked. Local detail, in " +
        "the volume the service chose to write it."
    },
    correlationId: {
      term: "Correlation ID",
      definition:
        "One identifier attached to a request and passed to every service " +
        "it reaches, so their separate log lines can be pulled together."
    },
    runbook: {
      term: "Runbook",
      definition:
        "Written instructions for a known failure: how to confirm it, what " +
        "to do about it, and who to wake if that does not work."
    }
  },

  /* --- the seven states ---------------------------------------------------
     `incident` names which incident the console is showing. `set` is what
     the state hands the learner as already found; `opens` is which evidence
     panes are available without being unlocked by a choice. */

  states: [

    /* S1 ORIENT ----------------------------------------------------------- */
    {
      signal: "Observability evidence",
      title: "Three sources, three questions",
      keyTerms: ["alert", "metric", "trace", "log"],
      incident: "inc-checkout",
      sources: true,
      body: [
        "It is 02:00. An [[alert]] has woken you: the checkout error rate " +
        "has been above 5% for five minutes. The alert says that much and " +
        "nothing else.",
        "Three sources of evidence are available, and they are not three " +
        "views of the same thing. Each one records something different and " +
        "answers a different question.",
        "Select each source and read what it answers."
      ],
      tasks: [
        {
          id: "task-read-sources",
          kind: "readSources",
          text: "Read all three evidence sources.",
          done: {
            cue: "Three records, not three views",
            body: [
              "A [[metric]] is counted across every request and keeps no " +
              "request. A [[trace]] keeps one request and knows nothing " +
              "about the others. A [[log]] is one service writing down what " +
              "it did.",
              "Nothing is ranked here. The question you are holding decides " +
              "which one is useful."
            ]
          }
        }
      ],
      action: "See one alert worked through"
    },

    /* S2 WORKED ------------------------------------------------------------ */
    {
      signal: null,
      title: "One alert, narrowed to one line",
      keyTerms: ["correlationId"],
      incident: "inc-checkout",
      console: true,
      body: [
        "The same alert, worked through in three moves. Each move uses one " +
        "source and hands the next move something it needs.",
        "Watch what each move adds."
      ],
      workedIntro: "Work the alert: start with the metric",
      worked: {
        stages: [
          {
            set: { metric: "met-checkout-errors", window: 5 },
            select: { kind: "bucket", id: 5 },
            next: "Next: follow one request from that minute",
            cue: "01:57, and it did not drift there",
            body: [
              "Checkout errors sit at 2 a minute until 01:57 and at 341 a " +
              "minute from 01:57 on. That is a step, not a slope, so " +
              "something changed at one moment rather than degrading.",
              "The other two metrics are one press away on the same " +
              "control. Orders completed fell at the same minute; case " +
              "updates did not move at all, which puts a boundary around " +
              "what is affected.",
              "The metric has now given up everything it has. It does not " +
              "hold a single request."
            ]
          },
          {
            set: { trace: "tr-checkout-3", span: "svc-payment" },
            select: { kind: "span", id: "svc-payment" },
            next: "Next: open the log for that hop",
            cue: "The Payment gateway failed and the Ledger service was " +
              "never called",
            body: [
              "One request sampled at 01:58. Checkout web and the Order API " +
              "both answered. The Payment gateway failed after 30 ms. The " +
              "Ledger service was never reached, so it has nothing to say " +
              "about this at all.",
              "The trace names the hop. It does not say why the Payment " +
              "gateway failed — no trace does."
            ]
          },
          {
            set: { logMode: "filtered" },
            select: { kind: "log", id: "svc-payment" },
            next: null,
            cue: "Two lines, out of 3,100 that minute",
            body: [
              "The trace carried a [[correlationId|correlation ID]], and " +
              "the Payment gateway wrote it on every line for this request. " +
              "Filtering the minute by it leaves two lines, and the second " +
              "is the answer: the card network refused the connection.",
              "Alert, metric, trace, log. Four steps, each narrower than " +
              "the one before it."
            ]
          }
        ]
      },
      principle: {
        cue: "Each source answers a different question",
        body: [
          "A [[metric]] gave the minute. A [[trace]] gave the hop. A " +
          "[[log]] gave the event. None of the three could have given " +
          "another's answer.",
          "This is why an investigation narrows. Each source hands the next " +
          "one the thing it needs to be usable."
        ]
      }
    },

    /* S3 THE LEARNER ACTS -------------------------------------------------- */
    {
      signal: "Metric",
      title: "A second alert, and a first question",
      incident: "inc-cases",
      console: true,
      body: [
        "A different alert, ten minutes later. Case updates have gone from " +
        "fast to slow, and nobody has said anything is broken.",
        "You are holding one question: when did this begin? Only one of the " +
        "three sources answers it."
      ],
      hint: "Select a metric to draw it, then select the minute it changes.",
      tasks: [
        {
          id: "task-cases-window",
          kind: "windowAtFault",
          text: "Select the minute the case update time changed.",
          done: {
            cue: "01:56, and it holds",
            body: [
              "430 ms until 01:56, then 4,580 ms and no recovery. The " +
              "slowest 5% of case updates went from under half a second to " +
              "over four and a half, in one minute.",
              "You now have a window. Every other source is worth reading " +
              "only inside it."
            ]
          }
        },
        {
          id: "task-cases-errors",
          kind: "readMetric",
          metric: "met-cases-errors",
          text: "Read the case update errors metric.",
          done: {
            cue: "Nothing is failing",
            body: [
              "Zero errors a minute, before and after. Case updates are " +
              "still being accepted at close to the usual rate.",
              "So there is nothing to find by searching the logs for a " +
              "failure. Slow is not broken, and the two leave different " +
              "evidence."
            ]
          }
        }
      ],
      principle: {
        cue: "A metric says when, and how far",
        body: [
          "A [[metric]] is every request added together, so it is the only " +
          "source that shows a shape over time. That is what makes it the " +
          "right first move and the wrong last one.",
          "Two metrics did the work here: one named the minute, and one " +
          "that stayed flat said the failure has not spread."
        ]
      }
    },

    /* S4 -------------------------------------------------------------------- */
    {
      signal: "Trace",
      title: "Which hop holds the four seconds?",
      incident: "inc-cases",
      console: true,
      set: { metric: "met-cases-p95", window: 6 },
      body: [
        "The window is 01:56 onwards. A case update crosses four services, " +
        "and somewhere in those four hops there are four extra seconds.",
        "The metric cannot say which. It never held a request."
      ],
      tasks: [
        {
          id: "task-cases-trace",
          kind: "traceAfterFault",
          text: "Open a request sampled after the change.",
          done: {
            cue: "Four hops, one of them enormous",
            body: [
              "Case portal 35 ms. Case API 70 ms. Rules service 4,180 ms. " +
              "Case store 80 ms. Every hop answered — the outcome column " +
              "says so — and one of them holds 96% of the time.",
              "Open a request from before 01:56 and the same four hops come " +
              "back in 305 ms."
            ]
          }
        },
        {
          id: "task-cases-span",
          kind: "spanIsFault",
          text: "Select the hop that holds the time.",
          done: {
            cue: "The Rules service, and a correlation ID",
            body: [
              "Selecting the hop gives you two things you did not have: the " +
              "name of the service to ask, and the " +
              "[[correlationId|correlation ID]] this request carried " +
              "through all four of them.",
              "The trace stops here. It knows the Rules service took 4,180 " +
              "ms and has no idea what it was doing."
            ]
          }
        }
      ],
      principle: {
        cue: "A trace says which hop, not why",
        body: [
          "A [[trace]] is one request's path, so it is the only source that " +
          "shows where in a chain of services something went wrong.",
          "It is also one request. A trace confirms a shape the metric " +
          "found; on its own it could be the unlucky one."
        ]
      }
    },

    /* S5 -------------------------------------------------------------------- */
    {
      signal: "Correlation ID",
      title: "What was the Rules service doing?",
      incident: "inc-cases",
      console: true,
      set: {
        metric: "met-cases-p95", window: 6, trace: "tr-cases-3",
        span: "svc-rules"
      },
      body: [
        "The hop is named and the minute is known. The Rules service wrote " +
        "down what it was doing at the time.",
        "Open its log for that minute as it comes, then narrow it."
      ],
      tasks: [
        {
          id: "task-cases-logs-all",
          kind: "logsAll",
          text: "Open the Rules service log for that minute.",
          done: {
            cue: "41,312 lines, and no way in",
            body: [
              "Every line is routine, because almost every line always is. " +
              "There is no error to search for, no unusual word to grep, " +
              "and 41,312 of them for one minute of one service.",
              "This is what people mean when they say the logs showed " +
              "nothing. The lines were there."
            ]
          }
        },
        {
          id: "task-cases-logs-filtered",
          kind: "logsFiltered",
          text: "Filter the log by the correlation ID from the hop.",
          done: {
            cue: "Three lines, and the answer is the middle one",
            body: [
              "The Rules service waited 4,131 ms for a free connection in " +
              "its pool. It was not computing anything for four seconds; it " +
              "was queueing.",
              "That is a different fix from a slow query, and no metric or " +
              "trace could have told you which of the two it was."
            ]
          }
        }
      ],
      principle: {
        cue: "A log says what happened locally",
        body: [
          "A [[log]] holds the detail the other two throw away, and it " +
          "throws away everything the other two keep. It is only usable " +
          "after something else has narrowed it.",
          "A [[correlationId|correlation ID]] is what makes that narrowing " +
          "exact. Many estates do not pass one between services. Where " +
          "yours does not, the trace still gives you a service and a " +
          "minute, and a minute of one service is a far smaller haystack " +
          "than a morning of all of them."
        ]
      }
    },

    /* S6 THE CHALLENGE ------------------------------------------------------- */
    {
      signal: null,
      title: "A third alert, and nothing opened for you",
      incident: "inc-search",
      console: true,
      challenge: true,
      body: [
        "02:00 again. An agent updated a case at 01:40 and search still " +
        "shows the old status. Nothing has errored where anybody can see it.",
        "Nothing is open. For each question, choose the source that answers " +
        "it, then use what it gives you."
      ],
      tasks: [
        {
          id: "task-search-when",
          kind: "chose",
          question: "q-when",
          text: "Choose the source that answers: when did this begin?",
          done: {
            cue: "Indexing stopped at 01:55",
            body: [
              "Documents indexed drops from 2,410 a minute to zero at 01:55 " +
              "and stays there. Case updates and search queries never move, " +
              "so cases are still being written and searches are still " +
              "being answered — with old data."
            ]
          }
        },
        {
          id: "task-search-hop",
          kind: "chose",
          question: "q-hop",
          text: "Choose the source that answers: which hop stopped?",
          done: {
            cue: "The Search indexer, and the cluster was never reached",
            body: [
              "The Case API answered. The Search indexer failed after 45 " +
              "ms. The Search cluster was never called, so its own log for " +
              "this is empty and that empty log means nothing at all.",
              "The alert pointed at search. The failure is one hop before it."
            ]
          }
        },
        {
          id: "task-search-why",
          kind: "chose",
          question: "q-why",
          text: "Choose the source that answers: why did that hop stop?",
          done: {
            cue: "A mapping conflict on one field",
            body: [
              "The search cluster is rejecting every batch because the " +
              "Search indexer is sending a field it will not accept. That " +
              "is a deployment or a schema change, and it is a sentence " +
              "somebody can act on."
            ]
          }
        },
        {
          id: "task-search-name",
          kind: "namedBoth",
          text: "Leave the minute and the hop selected.",
          done: {
            cue: "One service, one minute, one next step",
            body: [
              "The Search indexer, from 01:55. That is what the next person " +
              "needs, and it took three sources in a fixed order to get it.",
              "The alert named a symptom two hops away from the cause. " +
              "Alerts usually do."
            ]
          }
        }
      ],
      principle: {
        cue: "Hold the question, then choose the source",
        body: [
          "Nothing about this incident said which pane to open. The " +
          "question you were holding did, three times.",
          "This is the habit worth taking away, because at 02:00 the " +
          "temptation is to open whichever pane is already on the screen."
        ]
      }
    },

    /* S7 RECAP -------------------------------------------------------------- */
    {
      signal: null,
      title: "What each source is for",
      keyTerms: ["runbook"],
      recap: true,
      retrieval: true,
      ownWork: true,
      body: [
        "Metrics show the pattern. Traces show the path. Logs show the " +
        "local detail. An investigation is the act of getting from the " +
        "first to the third without reading everything in between.",
        "Write the three lines you would hand to whoever picks this up next."
      ],
      closing: [
        "A [[runbook]] is where those three lines end up once the same " +
        "failure has happened twice."
      ]
    }
  ],

  recap: {
    askTitle: "Four questions, in this order",
    askLines: [
      "When did it begin, and is it a step or a slope? Ask a metric.",
      "How far does it reach? Ask a second metric that should not have " +
        "moved.",
      "Which hop? Ask a trace from inside the window the metric gave you.",
      "What happened at that hop? Ask that service's log, narrowed by a " +
        "correlation ID, or by the service and the minute."
    ],
    limitsTitle: "What this console does not settle",
    limitLines: [
      "Whether the hop that holds the time is the cause. The Rules service " +
        "was queueing for connections; something else may have taken them.",
      "What to do about it. Evidence names the fault; the fix is a " +
        "decision, and a runbook is where a known one is written down.",
      "Whether your estate has any of this. Sampling, retention, coverage " +
        "and correlation IDs are all things somebody had to build.",
      "What a single trace proves. One request can be unlucky; the metric " +
        "is what says it is a pattern."
    ]
  },

  retrieval: {
    title: "Before you go",
    lead: "Four questions. Nothing here is marked; every answer explains " +
      "itself.",
    progress: function (done, total) {
      return "Answered " + done + " of " + total + ".";
    },
    fits: "Fits",
    rejected: "Does not fit",
    items: [
      {
        id: "ret-when",
        text: "Checkout errors went from 2 a minute to 341 a minute at " +
          "01:57. Which source showed that?",
        options: [
          {
            id: "ret-when-a",
            text: "A trace",
            fits: false,
            why: "A trace is one request. It can show you a request that " +
              "failed, and it cannot show you that the rate changed at " +
              "01:57, because it never held the other requests."
          },
          {
            id: "ret-when-b",
            text: "A metric",
            fits: true,
            why: "A metric is every request added together, one number per " +
              "minute. A change in rate at a particular minute is the shape " +
              "only a metric has."
          },
          {
            id: "ret-when-c",
            text: "A log",
            fits: false,
            why: "The lines are there, and counting 341 of them a minute " +
              "across a service means reading the whole minute first. That " +
              "is a metric, built the hard way."
          }
        ]
      },
      {
        id: "ret-hop",
        text: "One checkout request failed at the Payment gateway, and the " +
          "Ledger service was never called. Which source shows that?",
        options: [
          {
            id: "ret-hop-a",
            text: "A trace",
            fits: true,
            why: "A trace is one request's hops in order, with what each " +
              "one did. A hop that was never reached is visible only " +
              "against the path the request was supposed to take."
          },
          {
            id: "ret-hop-b",
            text: "The Ledger service log",
            fits: false,
            why: "The Ledger service wrote nothing about this request, " +
              "because it was never called. An empty log looks exactly the " +
              "same as a service nobody asked anything of."
          },
          {
            id: "ret-hop-c",
            text: "A metric on the Ledger service",
            fits: false,
            why: "It would show ledger postings falling, which is true and " +
              "is a symptom. It would not show that the Payment gateway is " +
              "what stopped them."
          }
        ]
      },
      {
        id: "ret-why",
        text: "You need the exact message the Rules service wrote while it " +
          "was slow. Which source, and what do you need to use it?",
        options: [
          {
            id: "ret-why-a",
            text: "Its log, narrowed by the correlation ID from the trace",
            fits: true,
            why: "The message exists only in the log, and the log is 41,312 " +
              "lines a minute. The correlation ID is what turns that into " +
              "three lines."
          },
          {
            id: "ret-why-b",
            text: "The trace, opened wider",
            fits: false,
            why: "A trace records that the hop took 4,180 ms. There is no " +
              "wider setting that makes it record what the service was " +
              "doing during them."
          },
          {
            id: "ret-why-c",
            text: "A metric on the Rules service",
            fits: false,
            why: "A connection-pool wait metric would be useful, and it " +
              "would still be a number rather than the message. It also " +
              "has to have been built before tonight."
          }
        ]
      },
      {
        id: "ret-nocorrelation",
        text: "Your estate does not pass a correlation ID between services. " +
          "What still narrows the log?",
        options: [
          {
            id: "ret-nocorrelation-a",
            text: "Nothing — the log is unusable without one",
            fits: false,
            why: "Most estates have run without one for years. It is harder " +
              "and slower, not impossible."
          },
          {
            id: "ret-nocorrelation-b",
            text: "Search every service for the word error",
            fits: false,
            why: "The Rules service incident had no errors at all. That " +
              "search returns nothing and the absence reads as good news."
          },
          {
            id: "ret-nocorrelation-c",
            text: "The service the trace named, and the minute the metric " +
              "named",
            fits: true,
            why: "The other two sources were doing that work all along. A " +
              "correlation ID gets you three lines; a service and a minute " +
              "get you one minute of one service, which is a haystack you " +
              "can read."
          }
        ]
      }
    ]
  },

  found: {
    title: "What you have narrowed",
    lead: "One line for each incident you took to a service and a minute.",
    line: function (incident, service, time) {
      return incident + ": " + service + ", from " + time + ".";
    }
  },

  ownWork: {
    title: "Your three-line handoff",
    lead: "The three lines somebody woken at 03:00 needs before they open " +
      "anything.",
    fields: [
      { id: "broken", label: "What is not working, in one line" },
      { id: "since", label: "Since when, and the evidence that says so" },
      { id: "next", label: "What the next person should open first" }
    ],
    previewTitle: "Your handoff so far",
    fieldEmpty: "Empty",
    fieldSaved: "In the note",
    lineCount: function (written, total) {
      return written + " of " + total + " lines written.";
    },
    action: "Put these in the note",
    confirmed: function (count) {
      return count + " lines are in the note below. Copy or download it.";
    },
    note: "Nothing you type leaves your browser."
  },

  announce: {
    ready: "When it breaks at 2am is ready. Step 1 of 7.",
    selectedSource: function (name, question) {
      return name + " selected. It answers: " + question;
    },
    selectedMetric: function (name, unit) {
      return name + " drawn, in " + unit + " per minute.";
    },
    selectedBucket: function (time, value, unit) {
      return "Minute " + time + " selected. " + value + " " + unit + ".";
    },
    selectedTrace: function (time, outcome) {
      return "Request sampled at " + time + " opened. " + outcome + ".";
    },
    selectedSpan: function (name, outcome, ms) {
      return name + " selected. " + outcome + ", " + ms + ".";
    },
    logsAll: function (count) {
      return "Log opened unfiltered. " + count + " lines that minute.";
    },
    logsFiltered: function (count, id) {
      return "Log filtered to " + count + " lines carrying " + id + ".";
    },
    evidenceOpened: function (name) {
      return name + " opened.";
    },
    taskDone: function (cue, body) { return cue + ". " + body; },
    stateDone: "This step is complete. Continue when you are ready.",
    finished: "Last step. The recap, four questions, and your handoff."
  },

  evidenceChoices: {
    questions: {
      "q-when": {
        prompt: "When did this begin?",
        answer: "metrics",
        why: {
          metrics: "A metric holds one number per minute across every " +
            "request, so a change of rate has a minute attached to it.",
          traces: "A trace is one request. Opening one tells you about that " +
            "request and gives you no idea whether it is typical.",
          logs: "The Search indexer writes 12,900 lines a minute. Reading " +
            "for the minute something changed means reading all of them."
        }
      },
      "q-hop": {
        prompt: "Which hop stopped?",
        answer: "traces",
        why: {
          metrics: "Documents indexed at zero says the pipeline stopped. It " +
            "does not say whether the indexer failed, the cluster refused, " +
            "or nothing was sent.",
          traces: "A trace is the request's hops in order, so the hop that " +
            "failed and the hops that were never reached are both visible.",
          logs: "You would be picking a service to read before knowing " +
            "which service to read, which is the guess this order exists " +
            "to remove."
        }
      },
      "q-why": {
        prompt: "Why did that hop stop?",
        answer: "logs",
        why: {
          metrics: "No metric was built for this. A rejection reason is a " +
            "sentence, and a metric is a number.",
          traces: "The trace already gave you everything it has: the hop, " +
            "the 45 ms, and the correlation ID. It does not record what " +
            "the service was told.",
          logs: "The rejection message exists in exactly one place, and the " +
            "correlation ID from the trace is what makes it findable."
        }
      }
    },
    sourceNames: {
      metrics: "Metrics",
      traces: "Traces",
      logs: "Logs"
    }
  },

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "Your handoff, what you narrowed in each incident, and the order the " +
    "four questions go in.",
  artefactNotReady:
    "Work through to the recap first. The note carries what you found, so " +
    "there is nothing to put in it yet.",

  artefactHeading: "Incident handoff",
  artefactIntro:
    "Written during an invented incident exercise. The incidents, counts, " +
    "durations and log lines in it were declared for the activity and " +
    "measured nowhere.",
  artefactFoundHeading: "What I narrowed",
  artefactAskHeading: "Four questions, in this order",
  artefactLimitsHeading: "What the three sources do not settle",
  artefactOwnHeading: "My three-line handoff",
  artefactNothingFound:
    "No incident was narrowed to a service and a minute in this run.",
  artefactNote:
    "From an invented example, simplified. Nothing in it is a benchmark and " +
    "no product is named."
};
