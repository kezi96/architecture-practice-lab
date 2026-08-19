/* =========================================================================
   Read the address — learner copy and trace data
   -------------------------------------------------------------------------
   Every learner-facing sentence in this activity is in COPY. Read it top to
   bottom and you have read everything a learner is ever shown.

   THE TEACHING MODEL is Guided Technical Apprenticeship, defined in
   docs/interactive-learning-standard.md: orient, pre-teach only what the next
   step needs, show one worked example, let the learner do one, show the
   consequence, name the principle after it has been felt, repeat with less
   support, recap. Ten states, learner-paced.

   TEN, AND WHY. Follow one order needs eight and Who owns this record? needs
   seven, because each teaches three or four terms. This one carries eleven
   technical terms and five failure stages, and each stage needs its own
   manipulation: a learner who is told that a port failure differs from a name
   failure has been told, and a learner who breaks one and then the other has
   seen it. The state count follows the subject, not the previous activity.
   See "Clear language is not the same thing as basic content" in the standard.

   ELEVEN TERMS, NONE SOFTENED: URL, hostname, DNS, IP address, port, HTTPS,
   TLS, certificate, HTTP request, HTTP response, status code. Each is defined
   plainly once, at the moment it is first needed, and then used normally.

   THE FIVE STATEMENTS THAT ARE EASY TO WRITE AND WRONG:

     "DNS connects you to the server."   It resolves a name to an address. It
                                         contacts nothing. A DNS failure says
                                         nothing about whether a server runs.
     "TLS encrypts the traffic."         It protects the connection AND checks
                                         the certificate identifies the server
                                         the URL named.
     A status code on a stage before HTTP. There is none. A status exists only
                                         once the server has answered.
     "This is how networks behave."      It is a diagnostic model. The recap
                                         says so, and says where it breaks.
     "The port did not resolve."         Resolving is DNS. Reaching a service
                                         on a port is the stage after it.

   THE MOST VALUABLE THING HERE is the inference, stated as the principle in
   state seven: a status code is evidence that DNS resolved, a connection was
   made, TLS completed and the server understood the request. A 404 is not a
   network problem, and neither is a 500.

   WHAT THIS ACTIVITY MUST NOT TEACH: subnetting, routing tables, NAT,
   load-balancer algorithms, proxies, private endpoints, firewall-rule design,
   OAuth, OIDC, certificate authorities in depth, mTLS, TCP internals, IPv4
   against IPv6, and Kubernetes networking. Every one is a later activity.
   Naming something in passing is not teaching it; explaining how it works is.

   THE APPLICATION STAGE FAILS UNDER A 200, deliberately. An application
   failure that arrived as a 500 would be indistinguishable from an HTTP-layer
   failure for a beginner, and would teach that a bad status is the only
   symptom worth reading. A response that arrives, with a status of 200 and no
   price in it, is the sharper lesson: the protocol worked and the work did
   not.

   ADDRESSES ARE FROM THE DOCUMENTATION RANGES (RFC 5737) and the example
   domain, so nothing here resolves to anybody's real host.
   ========================================================================= */

/* The five stages, in the order a request passes through them. Each is a
   place a failure can be put, and each carries the symptom that puts it
   there — which is what the recap and the exported note are built from.

   The one-line labels are here; the sentence that explains a stage is in
   COPY.stagePurpose, because it is prose and prose belongs where it can be
   read as writing. See scripts/check-copy.py.

   scripts/check-scenario.py reads this as scenario type `request-trace` and
   proves that every stage can actually be made to fail, that every state
   expects a stage that exists, and that the conditions below are declared in
   stage order, because the evaluation uses their order as its precedence. */
var STAGES = [
  {
    id: "stage-dns",
    name: "DNS",
    establishes: "Resolves the hostname to an IP address",
    symptom: "the hostname cannot be resolved, and nothing is contacted"
  },
  {
    id: "stage-connect",
    name: "Connection",
    establishes: "Opens a connection to that address, on the port",
    symptom: "the address is known and nothing accepts a connection on the port"
  },
  {
    id: "stage-tls",
    name: "TLS",
    establishes: "Protects the connection and checks the certificate",
    symptom: "the connection opens and the protected session cannot be established"
  },
  {
    id: "stage-http",
    name: "HTTP",
    establishes: "Carries the HTTP request and returns a status code",
    symptom: "a status code such as 404, 401 or 500 comes back"
  },
  {
    id: "stage-application",
    name: "Application",
    establishes: "Does the work and returns the answer",
    symptom: "the response arrives and the work is not done"
  }
];

/* The controls. Six settings, each with two values, one of which breaks
   something. The learner changes them and sends the request again.

   The hostname, the port and the path appear in the URL; the other three do
   not, which is itself worth seeing — a request can be broken by something
   the address does not mention. */
var CONTROLS = [
  {
    id: "hostname",
    label: "Hostname",
    options: [
      { value: "known", text: "orders.shop.example" },
      { value: "unknown", text: "orderz.shop.example" }
    ]
  },
  {
    id: "record",
    label: "The DNS record points at",
    options: [
      { value: "production", text: "The production server" },
      { value: "staging", text: "The staging server" }
    ]
  },
  {
    id: "port",
    label: "Port",
    options: [
      { value: "443", text: "443" },
      { value: "8443", text: "8443" }
    ]
  },
  {
    id: "path",
    label: "Path",
    options: [
      { value: "order", text: "/api/orders/4471" },
      { value: "missing", text: "/api/orders/9999" }
    ]
  },
  {
    id: "key",
    label: "API key",
    options: [
      { value: "sent", text: "Sent with the request" },
      { value: "absent", text: "Not sent" }
    ]
  },
  {
    id: "pricing",
    label: "The pricing service is",
    options: [
      { value: "up", text: "Answering" },
      { value: "down", text: "Not answering" }
    ]
  }
];

/* What breaks where. DECLARED IN STAGE ORDER, and checked to be: activity.js
   takes the first condition whose control is set to its breaking value, so
   this order IS the precedence. Two conditions stop at HTTP and the API key
   is checked first, because a server refuses an unauthenticated request
   before it looks for what was asked for. */
var CONDITIONS = [
  { id: "cond-unknown-name", control: "hostname", value: "unknown", fails: "stage-dns" },
  { id: "cond-closed-port", control: "port", value: "8443", fails: "stage-connect" },
  { id: "cond-other-server", control: "record", value: "staging", fails: "stage-tls" },
  { id: "cond-no-key", control: "key", value: "absent", fails: "stage-http", status: "401 Unauthorized" },
  { id: "cond-missing-path", control: "path", value: "missing", fails: "stage-http", status: "404 Not Found" },
  { id: "cond-pricing-down", control: "pricing", value: "down", fails: "stage-application" }
];

/* The fictional estate this request is sent into. Documentation addresses
   only, so nothing here points at a real host. */
var REQUEST = {
  scheme: "https",
  hostnames: { known: "orders.shop.example", unknown: "orderz.shop.example" },
  addresses: { production: "203.0.113.24", staging: "198.51.100.9" },
  certificates: { production: "orders.shop.example", staging: "shop-staging.example" },
  paths: { order: "/api/orders/4471", missing: "/api/orders/9999" },
  defaultPort: "443",
  order: "4471"
};

var COPY = {

  /* --- page furniture -------------------------------------------------- */

  title: "Read the address",

  /* The interesting problem, before anything else. State one says what the
     learner will do with it; this says why it is worth doing. */
  lead:
    "One API call has stopped working. Nothing was deployed and the URL has " +
    "not changed. Between that URL and the application sit five stages: DNS, " +
    "the connection, TLS, HTTP and the application itself. Any one of them " +
    "could be where it stopped.",

  /* Shorter than the opening it sits beside, deliberately. Three things the
     learner will be able to DO, not an inventory of what the activity
     contains. */
  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "read the parts of an HTTPS URL;",
      "say what DNS, a port, TLS and a status code each tell you;",
      "use a symptom to say which stage to look at first."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  resetMessage: "Cleared. The request goes back to its working settings.",

  continueLabel: "Continue",

  /* The control that leads into the recap. "Continue" there implies another
     state is coming; this one says the teaching is done. */
  finishLabel: "Finish",

  /* --- the workspace --------------------------------------------------- */

  addressTitle: "The address",

  /* Revealed at state two, one line each. The workspace teaches the parts;
     the panel beside it only points at what they decide. */
  addressParts: [
    {
      key: "scheme",
      part: "Scheme",
      meaning:
        "https: send an HTTP request over a connection that TLS has " +
        "protected first. HTTP is the request-and-response language of the " +
        "web; TLS is stage 3 below."
    },
    {
      key: "hostname",
      part: "Hostname",
      meaning:
        "The name of the server. A name is not a network address, so it has " +
        "to be looked up (resolved) to an IP address first. That is stage 1, " +
        "DNS."
    },
    {
      key: "port",
      part: "Port",
      meaning:
        "443. A port is a number that picks one service on a server. HTTPS " +
        "uses 443 unless the URL says otherwise, which is why it is not " +
        "written above."
    },
    {
      key: "path",
      part: "Path",
      meaning:
        "/api/orders/4471. Which thing on that server is being asked for: " +
        "here, order 4471."
    }
  ],

  /* --- the scenario, and then the controls ------------------------------
     Before the worked example the settings are shown as READ-ONLY VALUES,
     not as disabled form controls.

     They used to be a disabled <fieldset> of <select>s with a note saying
     when they would open. That note was true and it did not work: a row of
     dropdowns is a promise that you can change something, and a learner who
     tries and cannot concludes the page is broken rather than that they are
     early. A value that is not a control makes no promise, so there is
     nothing to break. See "Affordance honesty" in the standard. */

  scenarioTitle: "The scenario",

  scenarioNote:
    "Fixed for the worked example. From step 4 you change them yourself.",

  controlsLegend: "Your turn",

  controlsReady:
    "Change one setting at a time, then press Send the request. The trace " +
    "below fills in again.",

  /* Two labels for one button, because it does two different things. The
     first press is a demonstration the learner watches; every press after it
     is an experiment they designed. */
  workedSendLabel: "Run worked example",

  sendLabel: "Send the request",

  traceTitle: "What happened, stage by stage",

  stepLabel: function (number) {
    return "Stage " + number;
  },

  /* The three states a stage can be in after a request — succeeded, failed,
     not reached — plus the one it is in before any request and the one it
     holds while the request is still running. Words, in the row, every time:
     the marks and the rules beside them are second copies of these.

     Not reached is not a softer way of saying failed. A stage that was never
     run has told you nothing, and telling those two apart is most of what
     this activity teaches. */
  stageStates: {
    succeeded: "Succeeded",
    failed: "Failed",
    notReached: "Not reached",
    notSent: "Not sent yet",
    waiting: "Waiting"
  },

  marks: {
    succeeded: "✓",
    failed: "✗",
    notReached: "–",
    notSent: "·",
    waiting: "…"
  },

  inspectLabel: "What happened here",

  /* The mark on an answered choice in the challenge. The glyph is decoration;
     the label beside it is what a screen reader reads, and the feedback below
     says the same thing again in a sentence. */
  choiceMarks: {
    correct: { glyph: "✓", label: "Where the evidence points" },
    rejected: { glyph: "✗", label: "Ruled out by the evidence" }
  },

  /* --- what a stage produced ------------------------------------------- */
  /* One short line in the row. The fuller explanation is behind the inspect
     control, so the trace stays readable at a glance. */

  evidence: {
    notSent: "Not sent yet.",

    dnsOk: function (hostname, address) {
      return hostname + " resolved to " + address;
    },
    dnsFailed: function (hostname) {
      return "No address is published for " + hostname;
    },

    connectOk: function (address, port) {
      return "Connected to " + address + " on port " + port;
    },
    connectFailed: function (address, port) {
      return "Nothing accepted a connection to " + address + " on port " + port;
    },

    tlsOk: function (certificate) {
      return "The certificate names " + certificate + ". The connection is protected.";
    },
    tlsFailed: function (certificate, hostname) {
      return "The certificate names " + certificate + ". The request asked for " +
        hostname + ".";
    },

    httpOk: function (path) {
      return "GET " + path + " returned 200 OK";
    },
    httpFailed: function (path, status) {
      return "GET " + path + " returned " + status;
    },

    applicationOk: function (order) {
      return "Order " + order + " returned, with a price";
    },
    applicationFailed: function (order) {
      return "The response carries no price for order " + order;
    },

    notReached: "This stage did not run."
  },

  /* --- what each stage is for ------------------------------------------
     The first paragraph behind every inspect control, and the definition of
     each term at the moment it is first needed. Present before any request
     has been sent: a stage a learner cannot read about is a stage they can
     only guess at. */

  stagePurpose: {
    "stage-dns":
      "DNS resolves a hostname to address information: the IP address the " +
      "network delivers to. It finds where to send the request. It contacts " +
      "nothing.",
    "stage-connect":
      "A service listens on one numbered port at an address. This stage " +
      "opens a connection to that port. HTTPS uses port 443 unless the URL " +
      "says otherwise.",
    "stage-tls":
      "TLS (the S in HTTPS) establishes a protected connection, one that " +
      "others on the network cannot read, and checks the certificate the " +
      "server presents. The certificate is how a server shows it is the one " +
      "the URL named.",
    "stage-http":
      "The HTTP request is sent: a method, a path and headers. The server " +
      "returns an HTTP response, and that response carries a status code: a " +
      "three-digit number saying how the server dealt with it.",
    "stage-application":
      "The application reads the request and does the work. This stage is " +
      "about the work, not about the protocol."
  },

  /* --- the inspect panel ------------------------------------------------ */

  detail: {
    notSent: "Nothing has been sent yet.",

    /* While a request is in flight. An open stage must not still be showing
       what it did last time under a row that now says Waiting. */
    waiting: "This stage has not reported yet.",

    notReached: function (blocker) {
      return blocker + " did not succeed, so this stage never ran. That is " +
        "not the same as failing here.";
    },

    results: {
      "stage-dns": {
        ok:
          "The hostname has an address published for it, and that address " +
          "came back. Nothing has been contacted yet.",
        failed:
          "No address is published for this hostname, so there is nowhere " +
          "to send the request. Nothing was contacted, so this says nothing " +
          "about whether a server is running."
      },
      "stage-connect": {
        ok:
          "A connection is open to that address on that port. Something is " +
          "listening there and accepted it.",
        failed:
          "The address was known and nothing accepted the connection. A " +
          "service listens on one port; nothing was listening on this one."
      },
      "stage-tls": {
        ok:
          "The connection is protected, and the certificate names the " +
          "hostname the request asked for.",
        failed:
          "The server presented a certificate for a different hostname, so " +
          "the client could not accept that this is the server the URL " +
          "named. The connection was open. The identity did not hold."
      },
      "stage-http": {
        ok:
          "The HTTP request was sent and the server returned an HTTP " +
          "response. The status code says how it went.",
        failed: function (status) {
          return "The server answered with " + status + ". It received the " +
            "request and would not serve it as asked.";
        }
      },
      "stage-application": {
        ok: "The application did the work and returned the answer.",
        failed:
          "The application received the request and could not complete the " +
          "work. The status was 200, so HTTP was not the problem."
      }
    }
  },

  /* --- sending something the current step is not about ------------------ */

  offTarget: {
    cue: "Not the request this step is about",
    stopped: function (stage) {
      return "That request stopped at " + stage + ".";
    },
    stoppedWith: function (stage, status) {
      return "That request stopped at " + stage + ", with " + status + ".";
    },
    completed: "That request completed all five stages.",
    looking: function (stage) {
      return "This step is about a request that stops at " + stage + ".";
    },
    lookingWith: function (stage, status) {
      return "This step is about a request that stops at " + stage + ", with " +
        status + ".";
    },
    lookingForSuccess: "This step is about a request that completes."
  },

  /* --- the ten states ---------------------------------------------------- */
  /* `signal` names the concept a state introduces, rendered as CONCEPT · x.
     Seven of the ten carry one; the practice, the challenge and the recap do
     not, which is what keeps the marker worth reading. */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "Where does it stop?",
      body: [
        "This page shows one API request: its address, the settings behind " +
        "it, and the five stages it passes through. Each stage has to " +
        "succeed before the next one runs.",
        "You will send it once as it is, then break one setting at a time " +
        "and see where it stops. Press Start."
      ],
      action: "Start"
    },

    /* S2 PRE-TEACH: THE ADDRESS ---------------------------------------
       Demonstrated, not asked. The parts are labelled in the workspace; the
       panel says only what they decide. */
    {
      signal: "URL",
      title: "Read the address",
      body: [
        "The URL is the address the request is sent to. Four parts of it " +
        "decide what happens next. Press Label the parts to see them."
      ],
      action: "Label the parts",
      parts: true,
      after: {
        cue: "Four parts",
        body: [
          "The scheme decides how the connection is protected. The hostname " +
          "names a server. The port decides which service on it answers. " +
          "The path says what is being asked for.",
          "A hostname is not an address. The first stage turns it into one. " +
          "Press Continue."
        ]
      }
    },

    /* S3 WORKED EXAMPLE ------------------------------------------------
       The first trace the learner sees succeeds. Every stage reveals what it
       produced as it runs, before anything is asked of them. */
    {
      signal: "The five stages",
      title: "One request that works",
      body: [
        "First, watch a request that works. The settings under The scenario " +
        "are fixed so that all five stages succeed.",
        "1. Press Run worked example, under the scenario. 2. Watch the five " +
        "stages fill in. 3. Press What happened here on any stage to read " +
        "more about it."
      ],
      expect: { stopsAt: null },
      onExpect: {
        cue: "All five succeeded",
        body: [
          "DNS found an address. The connection reached it on port 443. TLS " +
          "protected the connection and checked the certificate. HTTP " +
          "carried the request and brought back a status code. Then the " +
          "application did the work.",
          "Press Continue. The settings then open, so you can change them " +
          "yourself and watch where the trace stops."
        ]
      }
    },

    /* S4 GUIDED: DNS --------------------------------------------------- */
    {
      signal: "DNS",
      title: "The name does not resolve",
      body: [
        "1. Under Your turn, set Hostname to orderz.shop.example, a name " +
        "nobody has published. 2. Press Send the request."
      ],
      hint: "Read what the four stages below the first one say. Not reached " +
            "is not the same as failed.",
      expect: { stopsAt: "stage-dns" },
      onExpect: {
        cue: "Stopped at DNS",
        body: [
          "DNS resolves a hostname to address information. Nothing " +
          "publishes an address for orderz.shop.example, so there was " +
          "nowhere to send anything.",
          "Nothing was contacted. The four later stages were not reached, " +
          "so this trace says nothing about whether a server is running."
        ]
      }
    },

    /* S5 GUIDED: THE PORT ----------------------------------------------
       The contrast with state four is the point of this state. */
    {
      signal: "Port",
      title: "Nothing answers on that port",
      body: [
        "1. Set Hostname back to orders.shop.example. 2. Set Port to 8443. " +
        "3. Press Send the request."
      ],
      hint: "One stage gets further this time. Which one, and what did it " +
            "produce?",
      expect: { stopsAt: "stage-connect" },
      onExpect: {
        cue: "Stopped at the connection",
        body: [
          "The hostname resolved this time. DNS produced an address, and " +
          "the request had somewhere to go.",
          "A service listens on one numbered port at that address. Nothing " +
          "was listening on 8443, so no connection was made. The name " +
          "resolved perfectly well; what failed was reaching a service."
        ]
      }
    },

    /* S6 SUPPORT WITHDRAWN: TLS ---------------------------------------- */
    {
      signal: "TLS",
      title: "The certificate names another server",
      body: [
        "The DNS record is the published entry that gives the hostname its " +
        "address. Point it at a different server.",
        "1. Set Port back to 443. 2. Set The DNS record points at to The " +
        "staging server. 3. Press Send the request."
      ],
      expect: { stopsAt: "stage-tls" },
      onExpect: {
        cue: "Stopped at TLS",
        body: [
          "TLS does two things. It establishes a protected connection, and " +
          "it checks the certificate the server presents.",
          "The certificate is how a server shows it is the one the URL " +
          "named. The staging server presented a certificate for " +
          "shop-staging.example, and the request asked for " +
          "orders.shop.example, so the client stopped.",
          "DNS resolved and the connection was made. The address was " +
          "reachable. It was the wrong server."
        ]
      }
    },

    /* S7 THE SERVER ANSWERS, AND THE PRINCIPLE -------------------------
       The principle is stated here rather than in a state of its own,
       because this is the first moment the learner has seen a status code
       come back after three stages that could not produce one. */
    {
      signal: "HTTP",
      title: "The server answers",
      body: [
        "1. Set The DNS record points at back to The production server. " +
        "2. Set Path to /api/orders/9999, an order that does not exist. " +
        "3. Press Send the request."
      ],
      expect: { stopsAt: "stage-http", status: "404 Not Found" },
      onExpect: {
        cue: "404 Not Found",
        body: [
          "The request reached the server as HTTP, and the server answered. " +
          "404 means there is nothing at that path on this server."
        ]
      },
      principle: {
        cue: "A status code is evidence",
        body: [
          "A status code came back. That means the hostname resolved, a " +
          "connection was made, TLS completed, and the server understood " +
          "enough HTTP to answer.",
          "So a 404 is not a network problem, and neither is a 500. Start " +
          "at the first stage that did not succeed."
        ]
      }
    },

    /* S8 THE ANSWER ARRIVES AND THE WORK DOES NOT ----------------------
       A 200 above a failed application, deliberately. See the header. */
    {
      signal: "Application",
      title: "The answer arrives and the work does not",
      body: [
        "To answer, the orders application calls another internal service, " +
        "the pricing service, to work out the price.",
        "1. Set Path back to /api/orders/4471. 2. Set The pricing service is " +
        "to Not answering. 3. Press Send the request."
      ],
      expect: { stopsAt: "stage-application" },
      onExpect: {
        cue: "200 OK, and no price",
        body: [
          "HTTP worked. The status code is 200 and the response arrived. " +
          "The application received the request and could not finish the " +
          "work, because the pricing service it depends on did not answer.",
          "A status of 200 says the protocol worked. It does not say the " +
          "work happened."
        ]
      }
    },

    /* S9 INDEPENDENT DIAGNOSIS -----------------------------------------
       A symptom the activity has not shown, and no trace to read. The
       learner places it from the evidence alone, then produces it. Ending on
       the manipulation rather than on the answer is deliberate. */
    {
      signal: null,
      title: "Place the failure",
      body: [
        "A colleague says the API is down. What they actually have is a " +
        "response: 401 Unauthorized.",
        "Which stage would you look at first? Choose one of the five below."
      ],
      choices: [
        {
          id: "stage-dns",
          feedback: {
            cue: "The evidence rules this out",
            body: [
              "A status code came back, so the hostname had already been " +
              "resolved to an address. Read the evidence again and try " +
              "another stage."
            ]
          }
        },
        {
          id: "stage-connect",
          feedback: {
            cue: "The evidence rules this out",
            body: [
              "A status code came back, so a connection had already been " +
              "made and the server answered over it. Read the evidence " +
              "again and try another stage."
            ]
          }
        },
        {
          id: "stage-tls",
          feedback: {
            cue: "The evidence rules this out",
            body: [
              "The status code arrived over the protected connection, so " +
              "TLS had already completed. Read the evidence again and try " +
              "another stage."
            ]
          }
        },
        {
          id: "stage-http",
          correct: true,
          feedback: {
            cue: "The server answered",
            body: [
              "401 is the server refusing the request it received. " +
              "Everything before HTTP worked, so start at the request " +
              "itself: what it carried, and what the server required.",
              "Now produce it. The API key is a secret the caller sends so " +
              "the server knows who is asking. Set API key to Not sent, " +
              "then press Send the request."
            ]
          }
        },
        {
          id: "stage-application",
          feedback: {
            cue: "Not from this evidence",
            body: [
              "401 says the request was refused, not that the work failed. " +
              "An application failure looks different: a response that " +
              "arrives and does not carry what was asked for. Try another " +
              "stage."
            ]
          }
        }
      ],
      expect: { stopsAt: "stage-http", status: "401 Unauthorized" },
      onExpect: {
        cue: "401 Unauthorized",
        body: [
          "The request reached the server and the server refused it, " +
          "because it carried no API key. The three stages before HTTP all " +
          "succeeded, which is exactly what the status code told you before " +
          "you sent it."
        ]
      }
    },

    /* S10 RECAP --------------------------------------------------------
       Each stage, what it establishes, and the symptom that places a failure
       there. Then the rule, then what the rule does not claim. */
    {
      signal: null,
      title: "Where to start",
      body: [
        "The five stages, in order. Each one has to succeed before the next " +
        "runs."
      ],
      recapStages: true,
      closing: [
        "Start at the first stage that did not succeed. Everything above it " +
        "already worked, and everything below it never ran.",
        "This is a model for deciding where to look first, not a " +
        "description of how every network behaves. Real failures do not " +
        "always fall cleanly into one stage: one change can break two " +
        "stages at once, and a slow stage can look like a failure in the " +
        "stage after it. Placing a failure is where diagnosis starts, not " +
        "where it ends.",
        "That completes the activity. Under Take this away, below the trace, " +
        "copy or download the note: the five stages, the symptom for each, " +
        "and the rule."
      ]
    }
  ],

  /* --- announcements ---------------------------------------------------- */

  announce: {
    ready: "Ready. The request has not been sent.",

    address: function (url) {
      return "The request is now addressed to " + url;
    },

    sending: "Sending.",

    completed: "All five stages succeeded. The response arrived.",

    stopped: function (stage, notReached) {
      return "Stopped at " + stage + ". " + notReached + " not reached.";
    },

    stoppedLast: function (stage) {
      return "Stopped at " + stage + ". Every earlier stage succeeded.";
    },

    answered: function (cue, reason) {
      return cue + ". " + reason;
    },

    finished: "Complete. Start at the first stage that did not succeed. The " +
      "note under Take this away is ready to copy or download."
  },

  /* --- the artefact ----------------------------------------------------- */

  artefactLeadPending:
    "Ready at step 10, after the recap.",

  artefactLead:
    "Ready. A short note recording the five stages, the symptom that places " +
    "a failure at each, and the rule. There is nothing to fill in.",

  artefactNotReady:
    "Work through the five stages first. The note records what each one " +
    "establishes.",

  artefactHeading: "Where to start when a request fails",

  artefactIntro:
    "The stages a request to an HTTPS URL passes through, in order, and " +
    "what each one establishes.",

  artefactStagesHeading: "The five stages",

  artefactRuleHeading: "The rule",

  artefactRule: [
    "A status code is evidence. If a status code came back, the hostname " +
    "resolved, a connection was made, TLS completed, and the server " +
    "understood enough HTTP to answer. A 404 or a 500 is not a network " +
    "problem.",
    "Start at the first stage that did not succeed."
  ],

  artefactNote:
    "This is a simplified diagnostic model, not a description of how every " +
    "network behaves. Real failures do not always fall cleanly into one " +
    "stage. The trace it came from is a simulation: no name was resolved " +
    "and no connection was made.",

  artefactSymptomLabel: "Symptom"
};
