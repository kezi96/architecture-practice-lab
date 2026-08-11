/* =========================================================================
   Who can reach what? — learner copy and the reachability map

   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that three different controls answer three different
   questions, and a request needs a yes from more than one of them.

     identity        who is calling
     reachability    whether a network path from there to here exists
     authorisation   what that identity may do once it arrives

   THE ONE COMPUTED THING. Nothing on the page is authored per outcome.

     For one attempt, from a source to a destination:

       network      some rule that is switched on has a source covering the
                    source's zone, this destination, and the port the
                    destination listens on — all three, or there is no path;
       identity     whether the destination's own permission list names the
                    source's identity;
       result       blocked by the network, or reached and refused, or
                    reached and allowed.

     Six attempts against every rule setting, and none of the answers is
     written down. The three columns are the lesson: an attempt can read
     `No path` and `Permitted` on the same line.

   THE GUARDRAILS THIS COPY KEEPS
     * a rule is a source, a destination AND a port; two out of three is no
       path at all;
     * reaching something is not permission to use it — the browser reaching
       the database is refused by the database;
     * private is not a property of the database. It is a property of the
       rules, and one rule takes it away;
     * `Anywhere` is right for the shop front and wrong for the database, so
       over-broad is a judgement about the destination rather than a word;
     * no address ranges, no netmasks, no routing and no product syntax.

   THE ESTATE IS INVENTED. One shop, four zones, five machines, no vendor.
   ========================================================================= */

var REACH_RULES = {
  /* An identity the destination permits that still cannot get a packet to
     it, so identity and reachability can be told apart on the board. */
  requirePermittedButUnreachable: true,
  /* A rule whose port is not the one the destination listens on, so the
     port is demonstrably part of the rule and not decoration. */
  requireWrongPort: true,
  /* A rule whose source is Anywhere, so over-broad is something the learner
     switches on and counts. */
  requireWideSource: true
};

var COPY = {

  /* --- the map ------------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `reachability-map`. */
  map: {

    estate: "Shop estate",

    /* Four zones. `outside` marks the one the organisation does not run. */
    zones: [
      {
        id: "net-internet",
        name: "Public internet",
        outside: true,
        what: "Everything the organisation does not run. Nothing here is " +
          "trusted and anybody can be in it."
      },
      {
        id: "net-office",
        name: "Office network",
        what: "Staff machines. Inside the organisation, and not the same " +
          "place as the subnets the shop runs in."
      },
      {
        id: "net-public",
        name: "Public subnet",
        what: "The subnet the shop's own front end runs in. Rules let the " +
          "internet reach some of it."
      },
      {
        id: "net-private",
        name: "Private subnet",
        what: "No rule lets the internet reach this subnet, which is the " +
          "only thing that makes it private."
      }
    ],

    /* The five machines. `listens` is the port a destination answers on;
       a machine that listens on nothing is only ever a source. */
    nodes: [
      {
        id: "end-browser",
        name: "Customer browser",
        in: "net-internet",
        listens: null,
        identity: "id-anon",
        what: "A shopper's browser, anywhere in the world."
      },
      {
        id: "end-laptop",
        name: "Sam Okafor's laptop",
        in: "net-office",
        listens: null,
        identity: "id-sam",
        what: "A support engineer's machine, plugged into the office network."
      },
      {
        id: "end-web",
        name: "Shop web app",
        in: "net-public",
        listens: 443,
        identity: "id-web",
        what: "The shop's front end. It answers the browser and calls the " +
          "Order API."
      },
      {
        id: "end-api",
        name: "Order API",
        in: "net-private",
        listens: 443,
        identity: "id-api",
        what: "Where orders are created and read. It calls the Orders " +
          "database."
      },
      {
        id: "end-db",
        name: "Orders database",
        in: "net-private",
        listens: 5432,
        identity: null,
        what: "Every order the shop has ever taken. It calls nothing."
      }
    ],

    /* Who each machine is when it calls. Read only by a destination's own
       permission list, and never by a rule. */
    identities: [
      { id: "id-anon", name: "anonymous visitor",
        what: "Nobody has signed in. The shop front end expects this." },
      { id: "id-web", name: "shop-web service account",
        what: "The account the Shop web app calls the Order API as." },
      { id: "id-api", name: "order-api service account",
        what: "The account the Order API queries the Orders database as." },
      { id: "id-sam", name: "sam.okafor", what: "A support engineer, named " +
        "on the Order API's and the Orders database's permission lists." }
    ],

    /* Which identities each destination's own application permits. Nothing
       to do with the network. */
    permits: {
      "end-web": ["id-anon"],
      "end-api": ["id-web", "id-sam"],
      "end-db": ["id-api", "id-sam"]
    },

    /* The rules. `from` is a zone or the word any; `to` is a destination;
       `port` has to be the one that destination listens on. */
    rules: [
      {
        id: "rule-public-web",
        from: "any",
        to: "end-web",
        port: 443,
        what: "The shop has to be reachable from anywhere. That is what a " +
          "shop front is for."
      },
      {
        id: "rule-web-api-8080",
        from: "net-public",
        to: "end-api",
        port: 8080,
        what: "Written when somebody remembered the wrong port. The Order " +
          "API does not answer on 8080."
      },
      {
        id: "rule-web-api-443",
        from: "net-public",
        to: "end-api",
        port: 443,
        what: "The Shop web app has to reach the Order API to create an " +
          "order."
      },
      {
        id: "rule-private-db",
        from: "net-private",
        to: "end-db",
        port: 5432,
        what: "The Order API has to reach the Orders database, and it is " +
          "already in the private subnet."
      },
      {
        id: "rule-office-api",
        from: "net-office",
        to: "end-api",
        port: 443,
        what: "So support engineers can read an order from their own " +
          "machines."
      },
      {
        id: "rule-any-db",
        from: "any",
        to: "end-db",
        port: 5432,
        what: "Written during an incident, to let somebody connect from " +
          "home, and never taken out again."
      }
    ],

    /* The six attempts. Every answer about each one is derived. */
    attempts: [
      {
        id: "try-browser-web",
        from: "end-browser",
        to: "end-web",
        what: "A shopper loads the shop."
      },
      {
        id: "try-browser-db",
        from: "end-browser",
        to: "end-db",
        what: "Somebody on the internet connects straight to the database."
      },
      {
        id: "try-web-api",
        from: "end-web",
        to: "end-api",
        what: "The Shop web app creates an order."
      },
      {
        id: "try-api-db",
        from: "end-api",
        to: "end-db",
        what: "The Order API writes the order down."
      },
      {
        id: "try-sam-api",
        from: "end-laptop",
        to: "end-api",
        what: "Sam Okafor reads an order to answer a customer."
      },
      {
        id: "try-sam-db",
        from: "end-laptop",
        to: "end-db",
        what: "Sam Okafor queries the database directly."
      }
    ]
  },

  title: "Who can reach what?",

  lead:
    "Three different controls decide whether one machine can do something " +
    "to another. Identity says who is calling. Reachability says whether a " +
    "network path from there to here exists at all. The destination's own " +
    "permission list says what that identity may do once it arrives. Switch " +
    "rules on and off and watch the three answers come apart.",

  objectives: {
    title: "By the end of this activity",
    lead: "You will be able to:",
    items: [
      "Read a rule as three things at once: a source, a destination and a " +
        "port.",
      "Say what makes an endpoint public and what makes one private, and " +
        "why private is not the same as safe.",
      "Explain why a permitted identity can still be unable to reach " +
        "something, and why that is two controls doing two jobs.",
      "Spot a rule whose source is wider than the destination deserves, and " +
        "count what it opened.",
      "Configure reachability for a small estate so that the paths that are " +
        "needed exist and the one that is not does not."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the map's own words -------------------------------------------------- */

  board: {
    title: "Shop estate reachability",
    note: "Invented estate. Every zone, machine, rule and identity here is " +
      "written for this activity, and no product is named.",

    mapTitle: "The estate",
    mapLead: "Four zones and the machines in them. The attempt you are " +
      "making is marked on its source and its destination.",
    outsideMark: "Not run by the organisation",
    listensOn: function (port) { return "Listens on " + port; },
    listensNothing: "Listens on nothing. It only ever calls out.",
    identityIs: function (name) { return "Calls as " + name; },
    fromMark: "From",
    toMark: "To",

    exposureTitle: "Reachable over the network",
    exposureLine: function (name, open, total) {
      return name + ": " + open + " of " + total + " machines can reach it.";
    },

    rulesTitle: "The rules",
    rulesLead: "Each one names a source, a destination and a port. All " +
      "three have to match, or the rule does nothing for that attempt.",
    ruleLine: function (from, to, port) {
      return from + " → " + to + " : " + port;
    },
    anySource: "Anywhere",
    ruleOn: "On",
    ruleOff: "Off",
    switchOn: "Switch on",
    switchOff: "Switch off",

    attemptsTitle: "Six attempts",
    attemptsLead: "Three answers each, and they are not the same question.",
    colNetwork: "Network",
    colIdentity: "Identity",
    colResult: "Result",
    reaches: "Path exists",
    noPath: "No path",
    permitted: "Permitted",
    notPermitted: "Not permitted",
    resultBlocked: "Blocked by the network",
    resultRefused: "Reached, then refused",
    resultAllowed: "Reached and allowed",
    tryLabel: "Try it",
    tryCurrent: "Trying"
  },

  outcomes: {
    blocked: function (source, dest, port) {
      return "No rule lets " + source + " reach " + dest + " on port " +
        port + ". Nothing at " + dest + " was asked anything.";
    },
    refused: function (source, dest, identity) {
      return dest + " answered " + source + " and refused it. " + identity +
        " is not on its permission list.";
    },
    allowed: function (source, dest) {
      return dest + " answered " + source + " and allowed it. A path " +
        "existed and the identity was permitted.";
    }
  },

  /* Why an attempt stands where it does. Looked up by reason, never by the
     source-and-destination pair. */
  whyAttempt: {
    noRule: "No rule that is switched on names this source, this " +
      "destination and this port together.",
    wrongPort: "A rule names this source and this destination, and on a " +
      "port the destination does not answer on. All three have to match.",
    pathOnly: "A rule lets the packet arrive. What happens next is decided " +
      "by the destination, not by the network.",
    pathAndPermit: "A rule lets the packet arrive and the destination's " +
      "permission list names this identity."
  },

  readout: {
    title: "Selected",
    empty: "Select a machine, a rule or an attempt to read it here.",

    nodeZone: "In",
    nodeListens: "Listens on",
    nodeListensNothing: "Nothing. It only calls out.",
    nodeIdentity: "Calls as",
    nodeIdentityNone: "It never calls anything.",
    nodePermits: "Permits",
    nodePermitsNobody: "It is not a destination.",
    nodeWhat: "What it is",
    nodeReachedBy: "Can be reached by",
    nodeReachedByNobody: "Nothing on this board.",

    ruleFrom: "Source",
    ruleTo: "Destination",
    rulePort: "Port",
    ruleState: "Now",
    ruleWhat: "Why it exists",
    ruleNote: "Note",
    ruleNoteWrongPort: "The destination does not answer on this port, so " +
      "this rule cannot make anything reachable.",
    ruleNoteWide: "The source is Anywhere, so this rule applies to every " +
      "zone including the public internet.",

    tryWhat: "What it is",
    tryNetwork: "Network",
    tryIdentity: "Identity",
    tryResult: "Result",
    tryWhy: "Why"
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    readOf: function (seen, total) { return "Read " + seen + " of " + total; },
    metOf: function (made, total) { return "Met " + made + " of " + total; }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    reachability: {
      term: "Reachability",
      definition:
        "Whether a network path from one machine to another exists at all. " +
        "It is decided before anything at the destination is asked, and it " +
        "knows nothing about who is calling."
    },
    firewallRule: {
      term: "Firewall rule",
      definition:
        "A statement that traffic from one source to one destination on one " +
        "port is allowed. Where no rule allows it, there is no path."
    },
    publicEndpoint: {
      term: "Public endpoint",
      definition:
        "Something a rule lets the public internet reach. It is a fact " +
        "about the rules, not about the machine."
    },
    privateEndpoint: {
      term: "Private endpoint",
      definition:
        "Something no rule lets the public internet reach. Private says " +
        "where it can be reached from; it says nothing about how well it is " +
        "protected once somebody arrives."
    },
    destination: {
      term: "Destination",
      definition:
        "The machine a rule allows traffic to, together with the port it " +
        "answers on. A machine listening on nothing is never a destination."
    },
    port: {
      term: "Port",
      definition:
        "The number a destination answers on, so one machine can offer more " +
        "than one thing. A rule on the wrong port allows nothing."
    },
    source: {
      term: "Source",
      definition:
        "Where a rule allows traffic to come from — a zone, or Anywhere. " +
        "The wider it is, the more machines the destination has to survive."
    }
  },

  /* --- the seven states ----------------------------------------------------
     `on` is the rules switched on when the state opens; `offer` is the rules
     that carry a switch; `attempt` is the attempt being made. */

  states: [

    /* S1 ORIENT ------------------------------------------------------------ */
    {
      signal: "Reachability",
      title: "Four zones, five machines, one rule",
      keyTerms: ["reachability", "firewallRule"],
      on: ["rule-public-web"],
      attempt: "try-browser-web",
      body: [
        "The shop runs in four zones. A machine in one zone cannot send " +
        "anything to a machine in another unless a [[firewallRule|firewall " +
        "rule]] says it can. That is [[reachability]], and it is settled " +
        "before anybody asks who is calling.",
        "One rule is switched on. Everything else in this estate can " +
        "currently reach nothing.",
        "Select a machine, then the rule, then an attempt, and read what " +
        "each one is."
      ],
      tasks: [
        {
          id: "task-read-three",
          kind: "readParts",
          text: "Read a machine, the rule and an attempt.",
          done: {
            cue: "Three columns, and they answer three questions",
            body: [
              "The Network column is decided by the rules. The Identity " +
              "column is decided by the destination's own permission list. " +
              "The Result column is the only one that says what happened.",
              "Nothing in a rule mentions an identity, and nothing in a " +
              "permission list mentions a port. That separation is the whole " +
              "activity."
            ]
          }
        }
      ],
      action: "See one attempt made"
    },

    /* S2 WORKED ------------------------------------------------------------- */
    {
      signal: "Public endpoint",
      title: "One attempt that arrives, and one that does not",
      keyTerms: ["publicEndpoint", "privateEndpoint"],
      on: ["rule-public-web"],
      attempt: "try-browser-web",
      body: [
        "The same rule, and two attempts from the same customer browser.",
        "Watch where each one gets to."
      ],
      workedIntro: "Load the shop from a browser",
      worked: {
        stages: [
          {
            attempt: "try-browser-web",
            select: { kind: "try", id: "try-browser-web" },
            next: "Next: connect the same browser to the database",
            cue: "It arrives, and it is allowed",
            body: [
              "One rule allows anywhere to reach the Shop web app on 443, so " +
              "the path exists. The Shop web app permits an anonymous " +
              "visitor, so the shop loads. That rule is what makes it a " +
              "[[publicEndpoint|public endpoint]].",
              "Two yeses, from two different things. The rule said a packet " +
              "may arrive; the Shop web app said this caller may load a page."
            ]
          },
          {
            attempt: "try-browser-db",
            select: { kind: "node", id: "end-db" },
            next: null,
            cue: "It never gets there",
            body: [
              "No rule names the public internet, the Orders database and " +
              "5432 together, so there is no path and nothing at the " +
              "database was asked anything. It is a " +
              "[[privateEndpoint|private endpoint]] for exactly that reason " +
              "and no other.",
              "Look at the Identity column on that row. It says Not " +
              "permitted, and that answer had no part in what happened."
            ]
          }
        ]
      },
      principle: {
        cue: "Reachability is settled first, and separately",
        body: [
          "A firewall rule knows a source, a destination and a port. It does " +
          "not know who is calling and cannot be told.",
          "So an attempt that fails at the network fails without the " +
          "destination hearing about it, which is why the destination's logs " +
          "are empty when somebody asks why their connection times out."
        ]
      }
    },

    /* S3 THE PORT ------------------------------------------------------------ */
    {
      signal: "Port",
      title: "A rule that names the wrong port",
      keyTerms: ["destination", "port"],
      on: ["rule-public-web", "rule-web-api-8080"],
      offer: ["rule-web-api-8080", "rule-web-api-443"],
      attempt: "try-web-api",
      body: [
        "The Shop web app has to create an order, so it has to reach the " +
        "Order API. Somebody has already written a rule for it and the path " +
        "still does not exist.",
        "A rule names a source, a [[destination]] and a [[port]]. Read the " +
        "rule that is on, then fix it."
      ],
      hint: "The Order API says which port it answers on, on its own card.",
      tasks: [
        {
          id: "task-port",
          kind: "rulesAre",
          rules: ["rule-web-api-443"],
          text: "Leave only the rule that reaches the Order API.",
          done: {
            cue: "Same source, same destination, different port",
            body: [
              "The Order API answers on 443. A rule to it on 8080 is a rule " +
              "to a port nothing is listening on, and it allows exactly " +
              "nothing.",
              "This is the commonest reachability fault there is, and it " +
              "looks identical from the caller: a connection that hangs and " +
              "then gives up."
            ]
          }
        }
      ],
      principle: {
        cue: "A rule is three things, and two of them is none",
        body: [
          "Source, destination, port. Every one of the three has to match " +
          "the attempt, and there is no partial credit.",
          "It is worth reading a rule out loud in that order when " +
          "diagnosing, because the one that is wrong is usually the one " +
          "nobody said."
        ]
      }
    },

    /* S4 IDENTITY IS NOT REACHABILITY ----------------------------------------- */
    {
      signal: "Identity",
      title: "Permitted, and still unable to connect",
      on: ["rule-public-web", "rule-web-api-443"],
      offer: ["rule-office-api"],
      attempt: "try-web-api",
      body: [
        "Sam Okafor is a support engineer. Sam is named on the Order API's " +
        "permission list and on the Orders database's permission list.",
        "Try Sam's two attempts and read the Network column beside the " +
        "Identity column."
      ],
      hint: "Both of Sam's rows are already on the board. Press Try it on " +
        "one of them.",
      tasks: [
        {
          id: "task-sam-db",
          kind: "tried",
          attempt: "try-sam-db",
          text: "Try Sam's connection to the Orders database.",
          done: {
            cue: "Permitted, and no path",
            body: [
              "The Orders database would allow Sam. Nothing from the office " +
              "network can get a packet to it, so the database never finds " +
              "out that Sam asked.",
              "Two controls, and they are not in the same system. Giving Sam " +
              "a database login did not create a network path, and creating " +
              "a network path would not have given Sam a login."
            ]
          }
        },
        {
          id: "task-sam-api",
          kind: "rulesAndTry",
          rules: ["rule-web-api-443", "rule-office-api"],
          attempt: "try-sam-api",
          text: "Open the office path to the Order API and try it.",
          done: {
            cue: "Both say yes, so it works",
            body: [
              "One rule from the office network to the Order API on 443, and " +
              "Sam already on the Order API's permission list. Neither on " +
              "its own would have done anything.",
              "Notice what did not happen: Sam's database row has not moved. " +
              "A rule to the Order API says nothing about the Orders " +
              "database."
            ]
          }
        }
      ],
      principle: {
        cue: "Identity answers who, reachability answers whether",
        body: [
          "A permission list is a statement about people and accounts. A " +
          "rule is a statement about zones and ports. Neither one can be " +
          "read off the other.",
          "Which is why an access problem is worth diagnosing in that order: " +
          "if there is no path, no amount of granting will help, and the " +
          "destination's logs will show nothing at all."
        ]
      }
    },

    /* S5 THE WIDE SOURCE ------------------------------------------------------ */
    {
      signal: "Source",
      title: "Anywhere is right once and wrong once",
      keyTerms: ["source"],
      on: ["rule-public-web", "rule-web-api-443", "rule-office-api"],
      offer: ["rule-any-db", "rule-private-db"],
      attempt: "try-browser-db",
      body: [
        "The Orders database is reachable from nothing at all. Two rules " +
        "would change that, and they do not change it by the same amount.",
        "Watch the line above the rules while you switch them."
      ],
      tasks: [
        {
          id: "task-wide",
          kind: "rulesAre",
          rules: ["rule-any-db"],
          text: "Switch on the rule from Anywhere to the database.",
          done: {
            cue: "Every machine on the board can now reach it",
            body: [
              "The [[source]] is Anywhere, so the public internet is " +
              "included. The Orders database is not a private endpoint any " +
              "more, and nothing about the database itself changed.",
              "The browser's row still says Not permitted, which is the only " +
              "thing standing between the internet and every order the shop " +
              "has taken. That is one credential, not a network."
            ]
          }
        },
        {
          id: "task-narrow",
          kind: "rulesAre",
          rules: ["rule-private-db"],
          text: "Switch that off and open the private path instead.",
          done: {
            cue: "One machine can reach it, and it is the one that needs to",
            body: [
              "The Order API is in the private subnet, so a rule from that " +
              "subnet to the database on 5432 does the whole job. The " +
              "internet is back outside.",
              "Anywhere was the right source for the Shop web app and the " +
              "wrong one here. Over-broad is a judgement about the " +
              "destination, not a rule about the word."
            ]
          }
        }
      ],
      principle: {
        cue: "Private is a fact about the rules",
        body: [
          "Nothing about the Orders database changed between those two " +
          "settings. What changed was one line in a rule list, written by " +
          "somebody during an incident.",
          "So private is worth checking rather than assuming, and it is " +
          "never the whole answer: a private endpoint still needs the " +
          "destination to refuse the identities it should refuse."
        ]
      }
    },

    /* S6 THE CHALLENGE --------------------------------------------------------- */
    {
      signal: null,
      title: "Make the shop work, and close the back door",
      on: ["rule-public-web", "rule-web-api-8080", "rule-any-db"],
      offer: ["rule-public-web", "rule-web-api-8080", "rule-web-api-443",
              "rule-private-db", "rule-office-api", "rule-any-db"],
      attempt: "try-browser-web",
      body: [
        "The estate arrives configured by somebody in a hurry. The shop does " +
        "not work and the database is reachable from the internet.",
        "Set the rules so that a shopper can load the shop, the Shop web app " +
        "can reach the Order API, the Order API can reach the Orders " +
        "database, and nothing on the internet can reach the database at all."
      ],
      tasks: [
        {
          id: "task-configure",
          kind: "outcomes",
          wants: [
            { attempt: "try-browser-web", reach: true },
            { attempt: "try-web-api", reach: true },
            { attempt: "try-api-db", reach: true },
            { attempt: "try-browser-db", reach: false }
          ],
          text: "Meet all four requirements at once.",
          done: {
            cue: "Four requirements, and more than one rule set meets them",
            body: [
              "Nothing here asked for a particular list of rules. Whether " +
              "the office path to the Order API is open, and whether the " +
              "rule on the wrong port is left switched on, change nothing " +
              "about the four things that were asked for.",
              "A reachability requirement is a statement about paths. The " +
              "rules are one way of arranging them, and there is usually " +
              "more than one arrangement that works."
            ]
          }
        }
      ],
      principle: {
        cue: "Say which paths must exist, then write the rules",
        body: [
          "A rule list read on its own answers no question anybody has. " +
          "Which machine has to reach which, on what port, is the thing to " +
          "agree first, and it is short enough to fit on one page.",
          "The rule that let the internet reach the database was not a " +
          "mistake anybody made twice. It was a temporary change during an " +
          "incident that nobody wrote down, which is how most of them arrive."
        ]
      }
    },

    /* S7 RECAP ------------------------------------------------------------------ */
    {
      signal: null,
      title: "Who, whether, and what they may do",
      recap: true,
      retrieval: true,
      ownWork: true,
      body: [
        "Identity answers who is calling. Reachability answers whether a " +
        "path exists. The destination's permission list answers what that " +
        "identity may do. A request needs all three, and each one is " +
        "configured somewhere different.",
        "Write three lines about a path in an estate you actually work on."
      ],
      closing: [
        "The rule settings you left, and what each attempt did under them, " +
        "are in the note below."
      ]
    }
  ],

  recap: {
    askTitle: "Four questions to ask of any reachability rule",
    askLines: [
      "What is the source, exactly? A zone, a machine, or Anywhere — and if " +
        "it is Anywhere, is this the shop front or the database?",
      "What is the destination, and on which port does it actually listen? " +
        "A rule to a port nothing answers on allows nothing.",
      "Which path does this rule exist to create, and who agreed that path " +
        "was needed?",
      "If somebody reaches this destination, what stops them using it? " +
        "Private is where it can be reached from, not what happens when " +
        "somebody arrives."
    ],
    limitsTitle: "What this map does not settle",
    limitLines: [
      "Address ranges and netmasks. Sources here are named zones, on " +
        "purpose; the reading skill is the same and the arithmetic is a " +
        "separate job.",
      "How rules are actually written. Every platform has its own syntax and " +
        "none is shown here.",
      "Routing, address translation and load balancers. All of them sit " +
        "between a source and a destination in a real estate and none of " +
        "them changes what this activity is about.",
      "Whether a private endpoint is safe. It is only harder to reach. What " +
        "it does with an identity that arrives is a separate decision, and " +
        "one this activity keeps in a separate column for that reason."
    ]
  },

  retrieval: {
    title: "Before you go",
    lead: "Five questions. Nothing here is marked; every answer explains " +
      "itself.",
    progress: function (done, total) {
      return "Answered " + done + " of " + total + ".";
    },
    fits: "Fits",
    rejected: "Does not fit",
    items: [
      {
        id: "ret-timeout",
        text: "A service calls another and the connection times out. The " +
          "destination's logs show nothing at all. What does that suggest?",
        options: [
          {
            id: "ret-timeout-a",
            text: "The caller's credentials were rejected",
            fits: false,
            why: "A rejection is something the destination did, so it would " +
              "be in its logs. Empty logs mean it was never asked."
          },
          {
            id: "ret-timeout-b",
            text: "Nothing arrived, so look at the path before the " +
              "permissions",
            fits: true,
            why: "No rule, the wrong port or the wrong source all look like " +
              "this from the caller. Granting the caller more permission " +
              "cannot change it."
          },
          {
            id: "ret-timeout-c",
            text: "The destination is private, which is the cause",
            fits: false,
            why: "Private means no rule lets the internet reach it. It says " +
              "nothing about whether this particular caller has a path, and " +
              "many private things are reachable from plenty of places."
          }
        ]
      },
      {
        id: "ret-permit",
        text: "An engineer is added to a database's permission list and " +
          "still cannot connect from their laptop. Why?",
        options: [
          {
            id: "ret-permit-a",
            text: "Because a permission list and a firewall rule are two " +
              "different controls",
            fits: true,
            why: "One says which identities the database will serve; the " +
              "other says which zones may send it a packet. Both have to " +
              "say yes, and they are configured in different places."
          },
          {
            id: "ret-permit-b",
            text: "Because the permission has not propagated yet",
            fits: false,
            why: "Sometimes true and rarely the answer. If no rule allows " +
              "the laptop's network to reach the database on its port, " +
              "waiting changes nothing."
          },
          {
            id: "ret-permit-c",
            text: "Because a laptop cannot hold a database identity",
            fits: false,
            why: "It can, and here it does. What it does not have is a " +
              "network path from the office to that subnet."
          }
        ]
      },
      {
        id: "ret-private",
        text: "A team says their database is safe because it is private. " +
          "What is worth asking?",
        options: [
          {
            id: "ret-private-a",
            text: "Nothing — a private endpoint is not reachable, so there " +
              "is no risk",
            fits: false,
            why: "Private means no rule lets the internet reach it today. " +
              "One rule changes that, and rules are edited during incidents " +
              "by people in a hurry."
          },
          {
            id: "ret-private-b",
            text: "Whether the network is segmented into enough zones",
            fits: false,
            why: "A reasonable question and not this one. Even inside one " +
              "zone, what the database does with an identity that reaches it " +
              "is the thing the word private does not cover."
          },
          {
            id: "ret-private-c",
            text: "Which sources can reach it, and what it does with an " +
              "identity that arrives",
            fits: true,
            why: "Private is a fact about the rules and it can be undone by " +
              "one line. What the database refuses once somebody arrives is " +
              "the control that does not change when a rule does."
          }
        ]
      },
      {
        id: "ret-port",
        text: "A rule allows the app subnet to reach a service on port 8080. " +
          "The service answers on 443. What does the rule allow?",
        options: [
          {
            id: "ret-port-a",
            text: "The connection, because the source and destination are " +
              "right",
            fits: false,
            why: "Two of the three. A rule is a source, a destination and a " +
              "port, and nothing is listening on the port this one names."
          },
          {
            id: "ret-port-b",
            text: "Nothing at all, for that service",
            fits: true,
            why: "It permits traffic to a port the service does not answer " +
              "on, so it creates no usable path. It also survives review, " +
              "because it looks like the rule somebody wanted."
          },
          {
            id: "ret-port-c",
            text: "The connection, after the service is restarted",
            fits: false,
            why: "The service answers on 443 whether it is restarted or not. " +
              "The rule would have to name 443, or the service would have to " +
              "start answering on 8080."
          }
        ]
      },
      {
        id: "ret-any",
        text: "Two rules have Anywhere as their source: one to a public shop " +
          "front, one to an internal API. Is Anywhere wrong?",
        options: [
          {
            id: "ret-any-a",
            text: "Yes — Anywhere is always too wide",
            fits: false,
            why: "A shop that only some of the internet can reach is a " +
              "broken shop. Anywhere is exactly what a public endpoint " +
              "means."
          },
          {
            id: "ret-any-b",
            text: "No — the source is a matter of preference",
            fits: false,
            why: "It decides how many machines the destination has to " +
              "survive. On the internal API, Anywhere hands that job to " +
              "whatever the API does with an unknown caller."
          },
          {
            id: "ret-any-c",
            text: "It depends on what the destination is and who is supposed " +
              "to call it",
            fits: true,
            why: "The same source is right for the shop front and wrong for " +
              "the API, and the question that separates them is which " +
              "machines are supposed to be able to reach this one."
          }
        ]
      }
    ]
  },

  found: {
    title: "The rules you left switched on",
    lead: "One line for each rule that is on, and what the six attempts do " +
      "under them.",
    ruleLine: function (from, to, port) {
      return from + " → " + to + " : " + port;
    },
    tryLine: function (what, result) { return what + " " + result + "."; },
    noRules: "No rule is switched on."
  },

  ownWork: {
    title: "A path you depend on",
    lead: "Three lines about reachability in an estate you actually work on.",
    fields: [
      { id: "path", label: "One path that has to exist: source, destination " +
        "and port" },
      { id: "who", label: "What decides the identity, and where that is " +
        "configured" },
      { id: "wide", label: "One source in your estate that is wider than it " +
        "needs to be" }
    ],
    previewTitle: "Your three lines so far",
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
    ready: "Who can reach what is ready. Step 1 of 7.",
    selectedNode: function (name, zone) { return name + ", in " + zone + "."; },
    selectedRule: function (line, state) { return line + ". " + state + "."; },
    selectedTry: function (what, result) { return what + " " + result; },
    switched: function (line, state) { return line + " is now " + state + "."; },
    tried: function (what, result) { return what + " " + result; },
    taskDone: function (cue, body) { return cue + ". " + body; },
    stateDone: "This step is complete. Continue when you are ready.",
    finished: "Last step. The recap, five questions, and a path of your own."
  },

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "The rules you left switched on and what each attempt does under them, " +
    "the four questions to ask of a rule, and the three lines you wrote " +
    "about your own estate.",
  artefactNotReady:
    "Work through to the recap first. The note carries the rules you left " +
    "on, so there is nothing to put in it yet.",

  artefactHeading: "Reachability, identity and permission",
  artefactIntro:
    "Written against an invented shop estate. Every zone, machine, rule and " +
    "identity in it was declared for the activity.",
  artefactRulesHeading: "The rules I left switched on",
  artefactTriesHeading: "What each attempt does under them",
  artefactAskHeading: "Four questions to ask of any reachability rule",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "A path I depend on",
  artefactNote:
    "From an invented example, simplified. No address ranges, no routing and " +
    "no product syntax were taught, and no product or vendor is named."
};
