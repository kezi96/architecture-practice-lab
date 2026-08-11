/* =========================================================================
   It got slow, not broken — learner copy and the request

   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that end-to-end response time is built from the waits
   along one path, that the step holding most of it is where to look first,
   and that what turns a slow request into a failed one is a timeout rather
   than the size of the delay.

   THE ONE COMPUTED THING. No time on the page is authored against a state.
   Each segment declares its own work for a given reading and the calls it
   makes, and everything else is derived by walking the call tree:

       elapsed(segment) = own work
                        + for each call, in order:
                              elapsed(call)               if it answers in time
                              the call's timeout, and stop if it does not

   The end-to-end response time is elapsed(the root). Each segment's
   contribution is its own work, or the timeout its caller waited, or nothing
   at all when the caller gave up before reaching it. The contributions add up
   to the total, which is what makes a waterfall readable.

   THE GUARDRAILS THIS COPY KEEPS
     * the longest BAR is not the answer — a caller's bar contains every call
       it waits for, and reading b is built against exactly that mistake;
     * a step with no bar is not a step that is fast — in reading c the order
       database was never called;
     * a larger delay is not a worse outcome — 4,500 ms added to the payment
       provider fails at 3,190 ms, and the same 4,500 ms added to the order
       database answers at 5,055 ms;
     * the slow request is one recorded request, so its segments may be added
       up; a set of per-segment percentiles may not;
     * queueing, capacity and load are absent, and the recap says so.

   THE REQUEST IS INVENTED. One checkout, five systems, no product names.
   ========================================================================= */

var WATERFALL_RULES = {
  /* A segment somebody else runs, so "we cannot make it faster" is a real
     position rather than an aside. */
  requireExternalSegment: true,
  /* A segment that is both called and calls, so a parent's bar can be shown
     to contain its children. */
  requireNestedSegment: true,
  /* At least one reading where a call does not answer inside its timeout, so
     slow and broken can be told apart from the drawing. */
  requireTimeoutReading: true
};

var COPY = {

  /* --- the request --------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `latency-waterfall` graph.

     TIMES ARE MILLISECONDS. A segment's `timeout` is how long ITS CALLER
     waits for it before giving up. The root has no timeout because nothing
     calls it: the customer waits as long as it takes. */
  request: {

    what: "Place order",
    who: "A customer presses Place order on the retail website.",

    segments: [
      {
        id: "seg-web",
        name: "Web front end",
        role: "own",
        what: "The server that builds the checkout page the customer sees.",
        work: "Reads the session and builds the confirmation page.",
        calls: ["seg-api"]
      },
      {
        id: "seg-api",
        name: "Order API",
        role: "own",
        timeout: 10000,
        what: "The service that turns a basket into an order.",
        work: "Validates the basket, then makes three calls in order.",
        calls: ["seg-stock", "seg-payment", "seg-db"]
      },
      {
        id: "seg-stock",
        name: "Stock service",
        role: "own",
        timeout: 2000,
        what: "The service holding what is on the shelf.",
        work: "Reserves each line of the basket.",
        calls: []
      },
      {
        id: "seg-payment",
        name: "Payment provider",
        role: "external",
        timeout: 3000,
        what: "The company that takes the card payment. Your organisation " +
          "does not run it and cannot make it faster.",
        work: "Authorises the card and answers.",
        calls: []
      },
      {
        id: "seg-db",
        name: "Order database",
        role: "own",
        timeout: 5000,
        what: "Where the order is written once payment is authorised.",
        work: "Writes the order and its lines.",
        calls: []
      }
    ],

    /* A reading is one recorded request. Every segment declares what its own
       work took in that request, so the numbers on the board may be added up
       without pretending a set of percentiles can be. */
    readings: [
      {
        id: "read-typical",
        name: "A typical request",
        note: "The middle of yesterday's recorded requests.",
        self: {
          "seg-web": 40,
          "seg-api": 60,
          "seg-stock": 90,
          "seg-payment": 320,
          "seg-db": 45
        }
      },
      {
        id: "read-slow",
        name: "The slow one in twenty",
        note: "One recorded request at the 95th percentile of yesterday. " +
          "One request in twenty was at least this slow.",
        self: {
          "seg-web": 55,
          "seg-api": 85,
          "seg-stock": 140,
          "seg-payment": 2600,
          "seg-db": 70
        }
      },
      {
        id: "read-a",
        name: "Complaint one",
        complaint: "Checkout has been slow since two o'clock. Every order " +
          "goes through in the end.",
        suspect: "seg-db",
        why: "The order database took 2,300 ms of the 2,835 ms the customer " +
          "waited. Nothing else moved from what it usually takes.",
        misses: {
          "seg-web": "The web front end did 45 ms of its own work. Its bar " +
            "is the longest because it contains every call it waits for.",
          "seg-api": "The order API did 65 ms of its own work. The rest of " +
            "its bar is the three calls it makes.",
          "seg-stock": "The stock service took 95 ms, which is what it takes " +
            "in a typical request.",
          "seg-payment": "The payment provider took 330 ms, which is what it " +
            "takes in a typical request."
        },
        self: {
          "seg-web": 45,
          "seg-api": 65,
          "seg-stock": 95,
          "seg-payment": 330,
          "seg-db": 2300
        }
      },
      {
        id: "read-b",
        name: "Complaint two",
        complaint: "The whole site feels sluggish. Nothing fails.",
        suspect: "seg-api",
        why: "The order API spent 1,400 ms of the 1,920 ms doing its own " +
          "work. It was not waiting for anything; it was busy.",
        misses: {
          "seg-web": "The web front end's bar is the longest on the board, " +
            "and 45 ms of it is its own work. The rest is the order API.",
          "seg-stock": "The stock service took 95 ms, which is what it takes " +
            "in a typical request.",
          "seg-payment": "The payment provider took 330 ms, which is what it " +
            "takes in a typical request.",
          "seg-db": "The order database took 50 ms, which is what it takes " +
            "in a typical request."
        },
        self: {
          "seg-web": 45,
          "seg-api": 1400,
          "seg-stock": 95,
          "seg-payment": 330,
          "seg-db": 50
        }
      },
      {
        id: "read-c",
        name: "Complaint three",
        complaint: "Some orders fail with an error. Most go through.",
        suspect: "seg-payment",
        why: "The payment provider did not answer inside the 3,000 ms the " +
          "order API waits for it. The order API gave up, and the customer " +
          "got an error after 3,205 ms.",
        misses: {
          "seg-web": "The web front end did 45 ms of its own work and then " +
            "waited for the order API to answer or fail.",
          "seg-api": "The order API did 65 ms of its own work, then waited " +
            "3,000 ms for the payment provider and stopped.",
          "seg-stock": "The stock service took 95 ms and answered.",
          "seg-db": "The order database has no bar at all. It was never " +
            "called, because the order API gave up before it got there. A " +
            "step with no bar is not a step that is fast."
        },
        self: {
          "seg-web": 45,
          "seg-api": 65,
          "seg-stock": 95,
          "seg-payment": 4800,
          "seg-db": 50
        }
      }
    ],

    /* What the learner may add to a segment's own work. */
    delays: [0, 400, 1800, 4500]
  },

  /* --- page furniture ---------------------------------------------------- */

  title: "It got slow, not broken",

  lead:
    "One checkout request through five systems, drawn as a waterfall. Slow " +
    "one dependency and watch the customer's wait grow, then find which " +
    "step is holding the time.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "read a latency waterfall and say where the time went;",
      "tell a step's own work from the time it spends waiting;",
      "say what turns a slow response into a failed one;",
      "choose which component to investigate first, from evidence."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },
  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the board ---------------------------------------------------------- */

  board: {
    title: "One Place order request, five systems",
    note: "An invented checkout, simplified: one request at a time, and no " +
      "product names. The times are declared, not measured.",

    readingTitle: "Which request is drawn",
    readingSwitchTitle: "Choose a request",
    complaintLabel: "What was reported",

    totalLabel: "End-to-end response time",
    answered: "The confirmation page. The order was placed.",
    failedBy: function (caller, callee, timeout) {
      return caller + " stopped waiting for " + callee + " after " + timeout +
        " and returned an error. The order was not placed.";
    },
    waited: function (spoken) { return "The customer waited " + spoken + "."; },
    largestLabel: "Most of that time",
    largestIs: function (name, ms, percent) {
      return name + " — " + ms + ", " + percent + " of the total";
    },

    stepsTitle: "Where the time went",
    ownWork: function (ms, percent) {
      return ms + " of the total, " + percent;
    },
    waitedFor: function (ms) {
      return "Its bar covers " + ms + ", including the calls it waits for.";
    },
    stateAnswered: "Answered",
    stateCut: function (caller, timeout) {
      return caller + " stopped waiting after " + timeout;
    },
    stateNotCalled: "Not called",
    externalWord: "External",
    addedLabel: function (ms) { return ms + " added by you"; },
    timeoutLabel: function (ms) { return "Its caller waits " + ms; },

    delayTitle: "Add delay to a dependency",
    delayFor: function (name) { return "Slow down " + name; },
    delayNone: "No added delay",
    delayPlus: function (ms) { return "Add " + ms; },
    delayAnnounce: function (name, ms, total) {
      return name + ", " + ms + " added. The customer now waits " + total + ".";
    },
    readingAnnounce: function (name, total) {
      return name + ". End-to-end response time " + total + ".";
    },

    diagnoseLabel: "Investigate first",
    diagnosed: function (reading, name) {
      return reading + ": you would look at " + name + " first.";
    },
    notDiagnosed: "No first suspect chosen yet.",

    ms: function (value) {
      var text = String(Math.round(value));
      var out = "";
      var at = text.length;
      while (at > 3) {
        out = "," + text.slice(at - 3, at) + out;
        at -= 3;
      }
      return text.slice(0, at) + out + " ms";
    },
    percent: function (part, whole) {
      if (!whole) { return "0%"; }
      return String(Math.round((part / whole) * 100)) + "%";
    },
    spoken: function (value) {
      if (value < 1000) { return "under a second"; }
      return (Math.round(value / 100) / 10).toFixed(1) + " seconds";
    }
  },

  /* --- the readout -------------------------------------------------------- */

  readout: {
    title: "What is selected",
    empty: "Nothing is selected. Choose a step in the list.",
    whatLabel: "What it is",
    workLabel: "What its own work is",
    runLabel: "Who runs it",
    runOwn: "Your organisation.",
    runExternal: "Somebody else. You cannot make it faster.",
    callsLabel: "What it calls, in order",
    callsNone: "Nothing. It is the end of the path.",
    calledByLabel: "What calls it",
    calledByNone: "Nothing. The customer waits for it.",
    timeoutLabel: "How long its caller waits",
    timeoutNone: "There is no caller, so there is no timeout.",
    ownLabel: "Its own work in this request",
    shareLabel: "Its share of the response time",
    spanLabel: "How long its bar covers",
    stateLabel: "What happened to it",
    addedLabel: "Added by you"
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  /* Naming a first suspect is answered with what the waterfall shows, never
     with a score. A choice that does not follow stays choosable. */
  diagnose: {
    rightCue: "That is where the evidence points",
    wrongCue: "Not the first place to look"
  },

  /* --- the task block ----------------------------------------------------- */

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    diagnosedOf: function (done, total) {
      return done + " of " + total + " named.";
    },
    rightOf: function (done, total) {
      return done + " of " + total + " defensible.";
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    latency: {
      term: "Latency",
      definition:
        "How long one call takes to come back, measured from the caller. " +
        "Every call on the path has its own."
    },
    responseTime: {
      term: "Response time",
      definition:
        "The whole time the customer waits: the first system's own work plus " +
        "every call it waits for, added together."
    },
    waterfall: {
      term: "Waterfall",
      definition:
        "A drawing of one request, with a bar for each step showing when it " +
        "started and how long it lasted."
    },
    bottleneck: {
      term: "Bottleneck",
      definition:
        "The step holding most of the response time. Making anything else " +
        "faster barely changes the total."
    },
    timeout: {
      term: "Timeout",
      definition:
        "How long a caller waits for an answer before it stops waiting and " +
        "treats the call as failed."
    },
    percentile: {
      term: "Percentile",
      definition:
        "A way of describing a set of measurements. The 95th percentile " +
        "response time is the time one request in twenty is at or above."
    }
  },

  /* --- the seven states ---------------------------------------------------
     `reading` is the request the board draws. `added` preloads delay the
     learner would otherwise have added. `offer` is what this step hands over
     to be slowed; `readings` puts a switch on the board. */

  states: [

    /* S1 ORIENT --------------------------------------------------------- */
    {
      signal: "Response time",
      title: "One request, five systems, one number",
      keyTerms: ["latency", "responseTime", "waterfall"],
      reading: "read-typical",
      added: {},
      offer: [],
      showLargest: true,
      body: [
        "A customer presses Place order. The web front end calls the order " +
        "API, and the order API calls three more systems in turn.",
        "The [[waterfall]] draws one recorded request. A bar starts when a " +
        "step starts and ends when it answers. Select each step and read " +
        "what it does.",
        "The customer waits 555 ms. Every millisecond of it is one of these " +
        "five steps."
      ],
      action: "See one of them slow down"
    },

    /* S2 WORKED --------------------------------------------------------- */
    {
      signal: null,
      title: "The order database slows down",
      reading: "read-typical",
      added: {},
      offer: [],
      showLargest: true,
      body: [
        "A slow index is left on the order table overnight. The write that " +
        "took 45 ms now takes nearly two seconds.",
        "Nothing here has failed. Watch which number moves and which do not."
      ],
      workedAction: "Add 1,800 ms to the order database",
      worked: {
        add: { segment: "seg-db", ms: 1800 },
        select: "seg-db",
        cue: "555 ms became 2,355 ms",
        body: [
          "The order database went from 45 ms to 1,845 ms. Nothing else " +
          "changed, and the customer's wait grew by exactly the 1,800 ms " +
          "that was added.",
          "The order confirmation still arrives. Every system answered, and " +
          "every system answered correctly. It is slow, and it is not broken."
        ]
      },
      principle: {
        cue: "The total is the sum of the waits",
        body: [
          "End-to-end [[responseTime|response time]] is built from the time " +
          "spent at each step along one path. Change one step and the total " +
          "moves by that much."
        ]
      }
    },

    /* S3 THE LEARNER ACTS ------------------------------------------------ */
    {
      signal: "Bottleneck",
      title: "Put the time somewhere else",
      keyTerms: ["bottleneck"],
      reading: "read-typical",
      added: { "seg-db": 1800 },
      offer: ["seg-db", "seg-payment"],
      showLargest: true,
      collect: false,
      body: [
        "The order database is still slow from the last step. Put it back to " +
        "no added delay and watch the total return.",
        "Then slow the payment provider instead, and read which step is now " +
        "holding the response time."
      ],
      hint: "The share beside each step is that step's own work, not its bar.",
      tasks: [
        {
          id: "task-db-back",
          kind: "addedIs",
          segment: "seg-db",
          ms: 0,
          text: "Put the order database back to no added delay.",
          done: {
            cue: "Back to 555 ms",
            body: [
              "The 1,800 ms came out of the total exactly as it went in. " +
              "Nothing else had to be touched.",
              "That is what makes a waterfall worth drawing: the steps add up, " +
              "so a change in one of them is visible in the total."
            ]
          }
        },
        {
          id: "task-payment-slow",
          kind: "slowedTo",
          segment: "seg-payment",
          total: 2000,
          text: "Slow the payment provider past two seconds end to end.",
          done: {
            cue: "The bottleneck moved",
            body: [
              "The payment provider now holds most of the response time. The " +
              "order database, the stock service and the order API are doing " +
              "exactly what they were doing before.",
              "This one is external. Your organisation does not run it, so " +
              "making it faster is not a change anybody here can make."
            ]
          }
        }
      ],
      principle: {
        cue: "Find the step, not the system",
        body: [
          "The [[bottleneck]] is one step on one path. Making any other step " +
          "faster changes the total by almost nothing."
        ]
      }
    },

    /* S4 SLOW BECOMES BROKEN ---------------------------------------------- */
    {
      signal: "Timeout",
      title: "The wait that gets cut short",
      keyTerms: ["timeout"],
      reading: "read-typical",
      added: { "seg-payment": 1800 },
      offer: ["seg-payment", "seg-db"],
      showLargest: true,
      showTimeouts: true,
      body: [
        "Each call now shows its [[timeout]] as a marker on the bar. The " +
        "order API waits 3,000 ms for the payment provider and 5,000 ms for " +
        "the order database.",
        "Push the payment provider past its marker. Then take that delay off " +
        "and put the same amount on the order database instead."
      ],
      tasks: [
        {
          id: "task-cross",
          kind: "failed",
          text: "Make the order API give up on the payment provider.",
          done: {
            cue: "3,190 ms, and an error",
            body: [
              "The order API waited 3,000 ms, stopped, and returned an error. " +
              "The order database was never called at all — the request ended " +
              "before it got there.",
              "The delay added was 4,500 ms. The customer waited 3,190 ms, " +
              "because nobody waits for a call that has already been " +
              "abandoned."
            ]
          }
        },
        {
          id: "task-not-cross",
          kind: "slowNotFailed",
          segment: "seg-db",
          ms: 4500,
          text: "Put the same delay on the order database instead.",
          done: {
            cue: "5,055 ms, and a confirmation",
            body: [
              "The same 4,500 ms. This time the customer waits 5,055 ms and " +
              "gets the order confirmation, because the order API waits " +
              "5,000 ms for the order database and 4,545 ms is inside that.",
              "The failing request was faster than this one. Speed did not " +
              "decide the outcome; the timeout did."
            ]
          }
        }
      ],
      principle: {
        cue: "A timeout draws the line",
        body: [
          "Slow becomes broken at the caller's [[timeout]], not at any " +
          "particular number of milliseconds. Two systems on the same path " +
          "can hold the same delay and give the customer different answers."
        ]
      }
    },

    /* S5 THE SLOW REQUEST -------------------------------------------------- */
    {
      signal: "Percentile",
      title: "The request the average hides",
      keyTerms: ["percentile"],
      reading: "read-typical",
      readings: ["read-typical", "read-slow"],
      added: {},
      offer: [],
      showLargest: false,
      body: [
        "Two recorded requests from the same day. One is typical. The other " +
        "sits at the 95th [[percentile]] — one request in twenty was at " +
        "least this slow.",
        "Switch between them, then select the step that accounts for almost " +
        "all of the difference."
      ],
      tasks: [
        {
          id: "task-seen-both",
          kind: "readingsSeen",
          text: "Look at both requests.",
          done: {
            cue: "555 ms and 2,950 ms",
            body: [
              "The same five systems, the same order, the same path. One " +
              "customer waited half a second and another waited nearly three.",
              "Neither request failed, and neither would appear on a chart of " +
              "errors."
            ]
          }
        },
        {
          id: "task-tail",
          kind: "selectedIn",
          segment: "seg-payment",
          reading: "read-slow",
          text: "Select the step that grew.",
          done: {
            cue: "2,600 ms instead of 320 ms",
            body: [
              "The payment provider took 2,280 ms longer. Everything else " +
              "grew by tens of milliseconds.",
              "Averaging the day would report a few hundred milliseconds and " +
              "describe nobody's request. This customer is real, and there " +
              "is one of them in every twenty."
            ]
          }
        }
      ],
      principle: {
        cue: "Ask how bad, and how often",
        body: [
          "A [[percentile]] answers both at once. An average answers neither, " +
          "because a small number of very slow requests barely move it."
        ]
      }
    },

    /* S6 THE INDEPENDENT DIAGNOSIS ------------------------------------------ */
    {
      signal: null,
      title: "Three complaints, three waterfalls",
      reading: "read-a",
      readings: ["read-a", "read-b", "read-c"],
      added: {},
      offer: [],
      showLargest: false,
      showTimeouts: true,
      diagnose: true,
      collect: true,
      body: [
        "Three recorded requests, each behind a real complaint. Nothing is " +
        "added and nothing can be changed.",
        "For each one, select the step you would investigate first."
      ],
      tasks: [
        {
          id: "task-name-all",
          kind: "diagnosedAll",
          text: "Name a first suspect for all three complaints.",
          done: {
            cue: "Three named",
            body: ["Now check each one against what the waterfall shows."]
          }
        },
        {
          id: "task-name-right",
          kind: "diagnosedRight",
          text: "Get all three to a defensible first suspect.",
          done: {
            cue: "Three complaints, three different answers",
            body: [
              "One was a step doing slow work of its own. One was a step " +
              "waiting on somebody else's system. One never ran at all, " +
              "because the call before it was abandoned.",
              "The same drawing answered all three, and the answer was never " +
              "the longest bar on the board."
            ]
          }
        }
      ],
      principle: {
        cue: "Own work, waiting, or never reached",
        body: [
          "Three questions of any step: how much of this bar is its own work, " +
          "what is it waiting for, and did it run at all."
        ]
      }
    },

    /* S7 RECAP -------------------------------------------------------------- */
    {
      signal: null,
      title: "Where the time goes, and where it stops",
      recap: true,
      retrieval: true,
      ownWork: true,
      reading: "read-typical",
      added: {},
      offer: [],
      body: [
        "Four questions to ask of a slow request, and four things a waterfall " +
        "does not settle."
      ],
      closing: [
        "Which step holds the time, is it that step's own work, how close is " +
        "the wait to the timeout, and how often does a request get this slow."
      ]
    }
  ],

  /* --- the recap ----------------------------------------------------------- */

  recap: {
    askTitle: "Ask this of a slow request",
    askLines: [
      "What is the end-to-end response time, and which single step holds " +
        "most of it?",
      "Is that time the step's own work, or is it waiting for something it " +
        "calls?",
      "What is the timeout on that call, and how close is the wait to it?",
      "How slow does a slow request get here, and how often does one happen?"
    ],
    limitsTitle: "What this does not settle",
    limitLines: [
      "Why a step is slow. A waterfall says where the time went. It does not " +
        "say what the query, the code or the network was doing.",
      "That the longest bar is the cause. It is where to look first. A step " +
        "can be slow because it is waiting on something this drawing does " +
        "not show.",
      "What happens under load. Every request here runs on its own. Queueing, " +
        "contention and capacity are a different subject.",
      "Anything measured. The times are declared for this example, and none " +
        "of them is a benchmark for any real system."
    ]
  },

  /* --- the retrieval check -------------------------------------------------- */

  retrieval: {
    title: "Four quick checks",
    lead: "Nothing is counted. Pick one and read why.",
    progress: function (done, total) {
      return done + " of " + total + " answered.";
    },
    items: [
      {
        id: "ret-cut",
        text: "The payment provider takes 4,800 ms. The order API waits " +
          "3,000 ms and gives up. How much of the response time is the " +
          "payment provider?",
        options: [
          {
            id: "ret-cut-a",
            text: "4,800 ms, because that is how long it took.",
            why: "Nobody waited 4,800 ms. The order API stopped at 3,000 ms, " +
              "and what the payment provider did after that reached no one."
          },
          {
            id: "ret-cut-b",
            fits: true,
            text: "3,000 ms, because that is how long the order API waited.",
            why: "A response time is made of waits. The wait ended at the " +
              "timeout, so 3,000 ms is what it cost the customer."
          },
          {
            id: "ret-cut-c",
            text: "Nothing, because the request failed.",
            why: "The customer still waited 3,205 ms before the error " +
              "arrived. A failed request is not a free one."
          }
        ]
      },
      {
        id: "ret-parent",
        text: "Web front end 1,920 ms. Order API 1,875 ms, of which 1,400 ms " +
          "is its own work. Which do you investigate first?",
        options: [
          {
            id: "ret-parent-a",
            fits: true,
            text: "The order API, because 1,400 ms is its own work.",
            why: "Its own work is time it spent busy rather than waiting. " +
              "That is the step that has something to answer for."
          },
          {
            id: "ret-parent-b",
            text: "The web front end, because its bar is the longest.",
            why: "A caller's bar contains every call it waits for. The web " +
              "front end's bar is longest because everything else is inside it."
          },
          {
            id: "ret-parent-c",
            text: "The payment provider, because external calls are the " +
              "usual cause.",
            why: "That is a guess about systems in general, not a reading of " +
              "this request. This waterfall says nothing about the payment " +
              "provider."
          }
        ]
      },
      {
        id: "ret-line",
        text: "A dependency slows by 4,500 ms. What decides whether the " +
          "customer gets a slow page or an error?",
        options: [
          {
            id: "ret-line-a",
            text: "Whether the total passes five seconds.",
            why: "There is no general threshold. A request here answered at " +
              "5,055 ms and another failed at 3,190 ms."
          },
          {
            id: "ret-line-b",
            text: "Whether the dependency is external.",
            why: "Who runs it decides what you can do about it. It does not " +
              "decide whether the caller keeps waiting."
          },
          {
            id: "ret-line-c",
            fits: true,
            text: "Whether the wait passes the caller's timeout.",
            why: "The caller stops at its timeout and treats the call as " +
              "failed. Everything after that point never happens."
          }
        ]
      },
      {
        id: "ret-tail",
        text: "Nineteen requests in twenty take about 555 ms. The twentieth " +
          "takes 2,950 ms. What does the 95th percentile tell you?",
        options: [
          {
            id: "ret-tail-a",
            text: "That the payment provider is broken.",
            why: "Nothing failed in that request. It answered, correctly, " +
              "and slowly."
          },
          {
            id: "ret-tail-b",
            fits: true,
            text: "How bad it gets for the unlucky customers, and how many " +
              "of them there are.",
            why: "One number carries both. That is why a percentile is worth " +
              "recording and an average is not."
          },
          {
            id: "ret-tail-c",
            text: "The longest a request has ever taken.",
            why: "That is the maximum, and it is usually one request with an " +
              "explanation of its own."
          }
        ]
      }
    ],
    fits: "Fits",
    rejected: "Does not follow"
  },

  /* --- what the learner diagnosed -------------------------------------------- */

  found: {
    title: "Complaints you have diagnosed",
    lead: "Each complaint, the step you would investigate first, and what " +
      "the waterfall shows. The note carries them.",
    line: function (complaint, name, why) {
      return complaint + " → " + name + " — " + why;
    }
  },

  /* --- the learner's own request ----------------------------------------------- */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Three lines about a slow request at work. They go into the note as " +
      "you type them; nothing here is checked.",
    fields: [
      { id: "request", label: "A request your users call slow" },
      { id: "path", label: "The systems it passes through, in order" },
      { id: "first", label: "The step you would time first, and why" }
    ],
    fieldEmpty: "Not written",
    fieldSaved: "In the note",
    lineCount: function (done, total) {
      return done + " of " + total + " lines will go in the note.";
    },
    previewTitle: "What the note will carry from here",
    action: "Go to the note",
    confirmed: function (done) {
      if (!done) {
        return "Nothing of your own is in the note. The complaints you " +
          "diagnosed still are.";
      }
      return done === 1
        ? "One line of yours is in the note below."
        : done + " lines of yours are in the note below.";
    },
    note:
      "Kept in this page and nowhere else. Nothing is sent anywhere, and " +
      "Start again clears it."
  },

  /* --- announcements --------------------------------------------------------- */

  announce: {
    ready: "Ready. A typical request, 555 ms end to end.",
    selected: function (name, share) { return name + ". " + share; },
    taskDone: function (cue, reason) { return cue + ". " + reason; },
    stateDone: "Everything on this step is done.",
    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact ----------------------------------------------------------- */

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "A note recording each complaint you diagnosed, the step you would " +
    "investigate first and why. Fill in the three lines above and they go in " +
    "too.",
  artefactNotReady:
    "Work through to the recap first. The note records the complaints you " +
    "diagnosed and the evidence you read them from.",
  artefactHeading: "Where the time goes",
  artefactIntro:
    "Reading a latency waterfall: which step holds the response time, " +
    "whether that time is its own work, and where slow becomes broken.",
  artefactFoundHeading: "Complaints I diagnosed",
  artefactAskHeading: "What to ask of a slow request",
  artefactLimitsHeading: "What a waterfall does not settle",
  artefactOwnHeading: "A request of my own",
  artefactNothingFound:
    "No complaint was diagnosed, so there is nothing to record here.",
  artefactNote:
    "The checkout this came from is an invented example, simplified: one " +
    "request at a time, five systems and no product names. The times are " +
    "declared rather than measured, and nothing in this note is a benchmark."
};
