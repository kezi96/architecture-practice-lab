/* =========================================================================
   Draw the boundary — learner copy and the estate
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. Read it top to bottom and you
   have read everything a learner is ever shown.

   WHAT THIS ACTIVITY TEACHES: that a trust boundary marks a place where the
   trust assumptions change and a control has to be established again. Not
   where trust starts. Not where the network ends.

   THE THREE THINGS KEPT APART, AND THE DATA THAT KEEPS THEM APART

     Trust boundary      the learner's line. It is a property of the drawing,
                         not of any system, so no system carries it.
     Network reachability `reach` on each system. The Booking API is on a
                         private network and still demands a signed token;
                         the Admin console is a public endpoint and still
                         sits inside the boundary. Neither fact is the other.
     Identity            `identity` on each system: what it makes a caller
                         prove. Every system has one, including the ones the
                         learner will put inside.

   THE MISREADING THIS EXISTS TO REMOVE is "inside = trusted, outside =
   untrusted", and it is refuted by the estate rather than by a sentence:

     * the Support agent is a colleague, is relied on, and is OUTSIDE the
       boundary, because a person is a party to the system and not a part of
       it;
     * the Booking API to Bookings database leg has both ends INSIDE and
       still carries a control, because the boundary did not make the
       database stop asking who is writing to it;
     * the Admin console is reachable from the public internet and is inside
       the boundary, because who operates a thing and who can reach it are
       different questions.

   NOTHING IS SIMULATED. The estate is fixed data. Which legs cross is
   COMPUTED from the boundary the learner drew — that is the whole mechanic —
   and nothing else on the page is calculated.

   THE ESTATE IS INVENTED. No product and no vendor is named.
   ========================================================================= */

/* What the activity asks the checker to prove about the estate above. Absent
   would mean not wanted; declared means this activity teaches it. */
var BOUNDARY_RULES = {
  /* A leg with both ends inside a boundary that still carries a control.
     This is the whole anti-misconception, held in place as data. */
  requireControlledInsideLeg: true,
  /* A system on a private network that still demands evidence, and a system
     on a public endpoint that the organisation nonetheless operates. */
  requirePrivateWithIdentity: true,
  requirePublicOperated: true,
  /* A party that is relied on and sits outside every boundary the activity
     draws, so that "outside" is never taught as "untrusted". */
  requireTrustedOutsider: "sys-agent"
};

var COPY = {

  /* --- the estate ---------------------------------------------------------
     Inside COPY because it carries learner-facing prose: what happens on a
     leg, what protects it, and what its crossing has to establish. Read by
     scripts/check-scenario.py as one `trust-boundary` graph.

     `operator` is who runs the thing. It is the only fact a truthful boundary
     is drawn from, and it is deliberately NOT the same field as `reach` or
     `identity`, because the lesson turns on those three disagreeing. */
  estate: {
    systems: [
      {
        id: "sys-guest",
        name: "Public guest",
        kind: "person",
        operator: "Nobody — a member of the public",
        reach: "Arrives over the internet",
        identity: "Proves nothing until they sign in."
      },
      {
        id: "sys-agent",
        name: "Support agent",
        kind: "person",
        /* A colleague, relied on daily, and outside the boundary. This is the
           single most useful row in the estate: it refuses "outside means
           untrusted" without the activity having to say so. */
        operator: "Riverside staff",
        reach: "Works remotely, over the internet",
        identity: "Signs in with a staff account and a second factor."
      },
      {
        id: "sys-site",
        name: "Booking website",
        kind: "service",
        operator: "Riverside",
        reach: "Public endpoint",
        identity: "Accepts anonymous visitors, then signs guests in."
      },
      {
        id: "sys-console",
        name: "Admin console",
        kind: "service",
        /* Public endpoint AND operated by Riverside. Where a learner expects
           "inside the boundary" to mean "off the internet", this is the row
           that says otherwise. */
        operator: "Riverside",
        reach: "Public endpoint",
        identity: "Requires a staff account and a second factor."
      },
      {
        id: "sys-api",
        name: "Booking API",
        kind: "service",
        /* Private network AND still demands evidence. Where a learner expects
           "private network" to mean "no need to check", this is the row that
           says otherwise. */
        operator: "Riverside",
        reach: "Private network",
        identity: "Requires a signed service token on every call."
      },
      {
        id: "sys-db",
        name: "Bookings database",
        kind: "store",
        operator: "Riverside",
        reach: "Private network",
        identity: "Requires database credentials scoped to the bookings tables."
      },
      {
        id: "sys-pay",
        name: "Partner payment API",
        kind: "partner",
        operator: "A payments company",
        reach: "Arrives over the internet",
        identity: "Requires a client certificate the partner issued."
      }
    ],

    /* Each flow is an ordered path. `control` is the evidence that protects the
       leg whether or not it crosses anything; `raises` is the question a
       crossing puts to the receiving end; `abuse` is what an attacker gets if
       the control fails. Every leg carries all three, including the legs that
       never cross — a leg with no control would teach that being inside is
       enough. */
    flows: [
      {
        id: "flow-book",
        name: "A guest books a room",
        legs: [
          {
            id: "leg-b1",
            from: "sys-guest",
            to: "sys-site",
            action: "The guest submits the booking form.",
            control: "A session cookie issued when the guest signed in.",
            raises: "Riverside controls nothing on the other side of this " +
              "leg. What proves who sent this, and what may they book?",
            abuse: "Someone books rooms as another guest, or as nobody."
          },
          {
            id: "leg-b2",
            from: "sys-site",
            to: "sys-api",
            action: "The website asks the API to hold a room.",
            control: "A signed service token naming the website.",
            raises: "The API cannot see the guest. What tells it which " +
              "caller this is, and on whose behalf it is acting?",
            abuse: "Anything that reaches the API can hold rooms at will."
          },
          {
            id: "leg-b3",
            from: "sys-api",
            to: "sys-db",
            action: "The API writes the booking row.",
            control: "Database credentials that reach the bookings tables " +
              "and nothing else.",
            raises: "What may this caller write, and which tables are out " +
              "of its reach?",
            abuse: "A fault in the API becomes a fault in every table."
          }
        ]
      },
      {
        id: "flow-admin",
        name: "An agent looks up a booking",
        legs: [
          {
            id: "leg-a1",
            from: "sys-agent",
            to: "sys-console",
            action: "The agent opens a guest's booking in the console.",
            control: "A staff account and a second factor.",
            raises: "This is a colleague, and the console still has to " +
              "establish which one. Which bookings may this agent open?",
            abuse: "One stolen staff password reads every guest's booking."
          },
          {
            id: "leg-a2",
            from: "sys-console",
            to: "sys-api",
            action: "The console asks the API for the booking.",
            control: "A signed service token naming the console, carrying " +
              "the agent it is acting for.",
            raises: "The API is being asked to act for a person it cannot " +
              "see. What carries that person's identity across?",
            abuse: "The console can act for any agent, or for none."
          },
          {
            id: "leg-a3",
            from: "sys-api",
            to: "sys-db",
            action: "The API reads the booking row.",
            control: "Database credentials that reach the bookings tables " +
              "and nothing else.",
            raises: "What may this caller read, and which tables are out " +
              "of its reach?",
            abuse: "A read path becomes a way to read everything."
          }
        ]
      },
      {
        id: "flow-refund",
        name: "An agent refunds a payment",
        legs: [
          {
            id: "leg-r1",
            from: "sys-agent",
            to: "sys-console",
            action: "The agent starts a refund in the console.",
            control: "A staff account and a second factor.",
            raises: "Refunding moves money. Which agents may do it, and up " +
              "to what amount?",
            abuse: "A stolen staff account pays money out."
          },
          {
            id: "leg-r2",
            from: "sys-console",
            to: "sys-api",
            action: "The console asks the API to reverse the charge.",
            control: "A signed service token naming the console, carrying " +
              "the agent it is acting for.",
            raises: "What records which agent asked for this, and what " +
              "amount was approved?",
            abuse: "Refunds happen with nothing naming who asked."
          },
          {
            id: "leg-r3",
            from: "sys-api",
            to: "sys-pay",
            action: "The API asks the partner to return the money.",
            control: "A client certificate the partner issued to Riverside.",
            raises: "Riverside operates nothing on the other side. What " +
              "proves this request to the partner, and what may it move?",
            abuse: "Anyone holding the certificate can move Riverside's money."
          }
        ]
      }
    ]
  },

  /* --- page furniture -------------------------------------------------- */

  title: "Draw the boundary",

  lead:
    "A trust boundary is a line you draw, not a thing a system owns. Put it " +
    "somewhere on this estate, send three flows across it, and read what " +
    "each crossing has to establish.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "place a trust boundary on a small estate and say why it sits there;",
      "tell where a flow crosses it, and where it does not;",
      "name the question each crossing raises, and what a crossing does not settle."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  continueLabel: "Continue",
  finishLabel: "Finish",

  advanceLead: function (next) {
    return "Next: " + next;
  },

  /* --- the canvas --------------------------------------------------------
     Two regions and the line between them. Membership is position: a system
     drawn inside the boundary IS inside it, which is why nothing has to say
     so in a sentence — though every card does, for a reader who cannot see
     the layout. */

  canvas: {
    title: "The estate, and the boundary you have drawn",
    note:
      "An invented estate, simplified: no networks, no regions and no " +
      "product names.",
    outsideTitle: "Outside the boundary",
    insideTitle: "Inside the boundary",
    outsideEmpty: "Nothing is outside the boundary.",
    insideEmpty: "Nothing is inside the boundary yet.",

    /* Said on every card, for a reader who cannot see which region it is
       drawn in. */
    sideInside: "Inside the boundary.",
    sideOutside: "Outside the boundary.",

    moveIn: "Move inside",
    moveOut: "Move outside",
    movedIn: function (name) {
      return name + " is now inside the boundary.";
    },
    movedOut: function (name) {
      return name + " is now outside the boundary.";
    },

    /* The chips that sit on the line itself. */
    crossingsTitle: "Where this flow crosses the line",
    crossingsNone: "No leg of this flow crosses the boundary.",
    crossingsUnrun: "Run the flow to see where it crosses.",
    crossingLabel: function (from, to) {
      return from + " → " + to;
    },
    crossingWord: "Crosses here"
  },

  kindWords: {
    person: "Person",
    service: "Service",
    store: "Data store",
    partner: "Third party"
  },

  /* What the selection has put on a card. Words, every time: the heavier
     outline beside them is a second copy of the same fact. */
  badges: {
    selected: "Selected",
    shown: "Shown for you",
    fromEnd: "Sending end",
    toEnd: "Receiving end"
  },

  /* --- the flow ----------------------------------------------------------
     One row per leg, in order. A row says what happens and nothing about
     whether it crosses until the learner has run it. */

  flow: {
    title: "The flow",
    runLabel: "Run this flow",
    rerunLabel: "Run it again",
    legLabel: function (at, total) {
      return "Leg " + at + " of " + total;
    },
    unrun: "Not run yet.",
    crosses: "Crosses the boundary",
    inside: "Both ends inside",
    outside: "Both ends outside",
    ran: function (name, count) {
      if (count === 0) {
        return name + " ran. No leg crossed the boundary.";
      }
      return count === 1
        ? name + " ran. One leg crossed the boundary."
        : name + " ran. " + count + " legs crossed the boundary.";
    }
  },

  /* --- the readout -------------------------------------------------------
     The layer that IDENTIFIES what is selected. The canvas shows where
     things are, this says what the selected thing is and what it demands,
     and the panel names the principle. None of the three repeats another. */

  readout: {
    title: "What is selected",
    empty: "Nothing is selected. Choose a system, or a leg of the flow.",

    operatorLabel: "Operated by",
    reachLabel: "Reachable",
    identityLabel: "Requires",
    sideLabel: "Boundary",

    legTitle: function (from, to) {
      return from + " → " + to;
    },
    actionLabel: "What happens",
    controlLabel: "What protects it",
    raisesLabel: "What the crossing has to establish",
    abuseLabel: "If that control fails",

    /* The two states a leg can be in, and the reason each matters. Said
       once, here, rather than repeated on every leg in the data. */
    crossesNote: function (fromSide, toSide) {
      return "This leg leaves the " + fromSide + " and arrives on the " +
        toSide + ". The trust questions change here.";
    },
    holdsNote:
      "Both ends are on the same side of your boundary. The control below " +
      "is still required — the line did not remove it.",
    sideIn: "inside",
    sideOut: "outside"
  },

  /* --- the task block ---------------------------------------------------- */

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    crossingsProgress: function (done, total) {
      return done + " of " + total + " crossings read.";
    }
  },

  /* --- what the learner has found ---------------------------------------- */

  found: {
    title: "Crossings you have read",
    lead: "Every crossing you selected yourself. The note carries them.",
    line: function (from, to, control) {
      return from + " → " + to + " — protected by: " + control;
    }
  },

  keyTermsTitle: "Key terms",

  /* --- the glossary ------------------------------------------------------
     Five terms, each defined visibly on the state that first needs it, in no
     more than two plain sentences. components/term-tip.js renders the same
     word later with its definition attached, and never as the only place it
     is said. */

  glossary: {
    "trust boundary": {
      term: "Trust boundary",
      definition:
        "A line you draw where the trust assumptions change and a control " +
        "has to be established again. It is a claim about the design, not a " +
        "property any single system carries."
    },
    "public endpoint": {
      term: "Public endpoint",
      definition:
        "An address anything on the internet can reach. Being reachable " +
        "says nothing about who is allowed in once they arrive."
    },
    "private network": {
      term: "Private network",
      definition:
        "A network only named machines can reach. It narrows who can knock; " +
        "it does not answer who is knocking."
    },
    "security control": {
      term: "Security control",
      definition:
        "The specific thing that protects one step: a credential, a signed " +
        "token, a certificate, a permission check. A boundary without one is " +
        "a line on a picture."
    },
    "least privilege": {
      term: "Least privilege",
      definition:
        "Granting only the access a caller needs for the job in hand. It " +
        "decides how much damage a stolen credential can do."
    }
  },

  /* --- the eight states ---------------------------------------------------
     `signal` names the concept a state introduces. Five of the eight carry
     one; the two practice states and the recap do not.

     `inside` is where the boundary starts on that state. `target` is the
     placement the state asks for, and it exists only on the states that ask.
     `movable` decides whether the move controls are drawn at all: a control
     with no job on the current state is absent rather than inert. */

  states: [

    /* S1 ORIENT --------------------------------------------------------
       The estate, everything outside, nothing asked. Reading the systems is
       what makes the boundary a decision rather than a guess. */
    {
      signal: null,
      title: "Seven parts, and no line yet",
      keyTerms: ["trust boundary"],
      flow: null,
      inside: [],
      movable: false,
      body: [
        "Riverside sells rooms. Seven parts are involved, and Riverside " +
        "runs only some of them.",
        "Select a few and read who operates them, who can reach them, and " +
        "what each one makes a caller prove. Those are three separate facts.",
        "No [[trust boundary]] is drawn yet. You will place one next."
      ],
      action: "Place the first boundary"
    },

    /* S2 THE WORKED CROSSING --------------------------------------------
       The boundary is drawn for the learner and one flow is run for them.
       Nothing is asked: what a crossing IS gets established before any
       reading of one. */
    {
      signal: "Crossing",
      title: "Where the guest flow meets the line",
      keyTerms: ["public endpoint", "private network"],
      flow: "flow-book",
      /* Drawn around what Riverside operates. The state says why, because a
         boundary placed without a reason is a box. */
      inside: ["sys-site", "sys-console", "sys-api", "sys-db"],
      movable: false,
      body: [
        "The boundary is drawn around the four parts Riverside operates. " +
        "The guest and the payments company are outside it, because " +
        "Riverside runs neither.",
        "Note what the line did not follow: the Admin console is a " +
        "[[public endpoint]] and is inside, and the Booking API is on a " +
        "[[private network]] and still demands a token."
      ],
      workedAction: "Run the guest flow",
      worked: {
        run: true,
        select: "leg-b1",
        cue: "One leg crosses",
        body: [
          "The guest is outside the line and the website is inside it, so " +
          "the first leg crosses and the other two do not.",
          "Read the panel beside it: crossing does not stop the request. It " +
          "changes what has to be established before the request is acted on."
        ]
      },
      principle: {
        cue: "A crossing is a change of question",
        body: [
          "At a crossing, the receiving side can no longer assume what the " +
          "sending side already established. Who is calling, and what may " +
          "they do, have to be answered again."
        ]
      }
    },

    /* S3 THE LEG THAT CROSSES NOTHING -----------------------------------
       The anti-misconception, and it is read off the estate rather than
       asserted. Both ends inside, and a control all the same. */
    {
      signal: "Inside is not a free pass",
      title: "The leg that crosses nothing",
      keyTerms: ["security control"],
      flow: "flow-book",
      inside: ["sys-site", "sys-console", "sys-api", "sys-db"],
      movable: false,
      body: [
        "The same flow. This time look at a leg that stayed on one side.",
        "If a boundary made everything inside it safe, this leg would need " +
        "nothing."
      ],
      hint: "It is the last leg of the flow.",
      tasks: [
        {
          id: "task-inside-leg",
          kind: "leg",
          target: "leg-b3",
          text: "Select the leg from the Booking API to the Bookings " +
            "database.",
          done: {
            cue: "Inside, and still controlled",
            body: [
              "Both ends are inside your boundary, and the leg still " +
              "carries a [[security control]]: credentials that reach the " +
              "bookings tables and nothing else.",
              "The line did not make the database stop asking who is writing."
            ]
          }
        }
      ],
      principle: {
        cue: "The boundary marks where questions change, not where they stop",
        body: [
          "Inside the line is not a place where trust is granted. It is a " +
          "region where one set of assumptions holds — and each step inside " +
          "it is still protected by something of its own."
        ]
      }
    },

    /* S4 THE LEARNER PLACES IT ------------------------------------------
       The boundary starts in a defensible but wrong place: around the one
       part that faces the public. Moving the rest in changes the crossing
       count, which is the consequence the state exists to show. */
    {
      signal: null,
      title: "Put the line where Riverside's control ends",
      flow: "flow-book",
      inside: ["sys-site"],
      target: ["sys-site", "sys-console", "sys-api", "sys-db"],
      movable: true,
      body: [
        "Someone has drawn the boundary around the website alone.",
        "Riverside operates four of these parts and can apply controls to " +
        "all four. Draw the line around what Riverside operates, then run " +
        "the flow again and watch the crossings change."
      ],
      hint: "Read each card's Operated by line. Two of the seven are not " +
        "Riverside's, and two are people.",
      tasks: [
        {
          id: "task-place",
          kind: "boundary",
          text: "Move every part Riverside operates inside the boundary.",
          done: {
            cue: "Four inside, three outside",
            body: [
              "The two people and the payments company are outside, because " +
              "Riverside operates none of them and can apply no control to " +
              "them."
            ]
          }
        },
        {
          id: "task-rerun",
          kind: "run",
          text: "Run the guest flow again.",
          done: {
            cue: "Two crossings became one",
            body: [
              "The website-to-API leg used to cross the line. Now both ends " +
              "sit inside it, so the flow meets the boundary once instead " +
              "of twice.",
              "Nothing about either system changed. The line moved."
            ]
          }
        }
      ],
      principle: {
        cue: "Where you draw it decides what you have to establish",
        body: [
          "A boundary is a design decision with consequences you can count. " +
          "Move it and the number of places you must prove something moves " +
          "with it."
        ]
      }
    },

    /* S5 THE COLLEAGUE OUTSIDE ------------------------------------------
       A second flow, a different crossing, and the other half of the
       misconception: outside is not untrusted. */
    {
      signal: "Least privilege",
      title: "A colleague is still on the other side",
      keyTerms: ["least privilege"],
      flow: "flow-admin",
      inside: ["sys-site", "sys-console", "sys-api", "sys-db"],
      movable: false,
      body: [
        "The Support agent is a colleague and is relied on every day. They " +
        "are still outside the boundary, because a person is a party to the " +
        "system rather than a part of it.",
        "Run the agent's flow and read where it crosses."
      ],
      tasks: [
        {
          id: "task-admin-run",
          kind: "run",
          text: "Run the agent flow.",
          done: {
            cue: "One crossing, and it is a person",
            body: [
              "Being trusted is not the same as being inside. The console " +
              "still has to establish which agent this is."
            ]
          }
        },
        {
          id: "task-admin-leg",
          kind: "leg",
          target: "leg-a1",
          text: "Select the crossing and read what it has to establish.",
          done: {
            cue: "Which colleague, and how much",
            body: [
              "A staff account and a second factor answer who. " +
              "[[least privilege|Least privilege]] answers how much: which " +
              "bookings this agent may open, and what a stolen password " +
              "would reach."
            ]
          }
        }
      ],
      principle: {
        cue: "Outside does not mean untrusted",
        body: [
          "Outside the line sits a colleague, and inside it sits a service " +
          "that still checks every call. The boundary sorts what you " +
          "control from what you do not, and nothing else."
        ]
      }
    },

    /* S6 THE PART THAT MOVED OUT ----------------------------------------
       Exposure changing under the learner's hand: one system leaves, and a
       leg that crossed nothing becomes a crossing with a new question. */
    {
      signal: null,
      title: "The database moves to somebody else's platform",
      flow: "flow-book",
      inside: ["sys-site", "sys-console", "sys-api", "sys-db"],
      target: ["sys-site", "sys-console", "sys-api"],
      movable: true,
      body: [
        "Riverside has moved the Bookings database onto a managed platform. " +
        "The data is the same and the API calls it the same way. Riverside " +
        "no longer operates the thing it runs on.",
        "Redraw the line to match, then run the guest flow again."
      ],
      tasks: [
        {
          id: "task-move-db",
          kind: "boundary",
          text: "Move the Bookings database outside the boundary.",
          done: {
            cue: "The line follows control, not data",
            body: [
              "The database holds the same rows as before. What changed is " +
              "who operates the platform underneath it."
            ]
          }
        },
        {
          id: "task-move-run",
          kind: "run",
          text: "Run the guest flow again.",
          done: {
            cue: "A new crossing appeared",
            body: [
              "The API-to-database leg crossed nothing a moment ago. It " +
              "now leaves everything Riverside controls, and the " +
              "credentials on it have become the only thing standing at " +
              "that line."
            ]
          }
        }
      ],
      principle: {
        cue: "Moving a part moves the questions",
        body: [
          "Nothing in the flow was rewritten. One part changed hands, and a " +
          "step that was internal became a step that has to prove itself."
        ]
      }
    },

    /* S7 THE CHALLENGE ---------------------------------------------------
       A flow the learner has not run, a boundary somebody drew wrongly, and
       no demonstration. Every skill in it has been worked earlier. */
    {
      signal: null,
      title: "Read the refund flow yourself",
      flow: "flow-refund",
      /* The plausible mistake: we integrate with them closely, so they must
         be part of us. */
      inside: ["sys-site", "sys-console", "sys-api", "sys-db", "sys-pay"],
      target: ["sys-site", "sys-console", "sys-api", "sys-db"],
      movable: true,
      collect: true,
      body: [
        "A refund moves money out. The boundary on this estate was drawn by " +
        "somebody else, and nothing here says whether it is right.",
        "Produce a line you could defend, and a reason for every crossing " +
        "the refund flow makes against it.",
        "Nothing will tell you which part to look at, or how many crossings " +
        "there are."
      ],
      /* TWO OUTCOMES, NOT A ROUTE. The earlier states walk a learner through
         move, run, read, and this one used to say which part had been drawn
         on the wrong side. It now states what has to be true at the end and
         names nothing — which is the difference between the Intermediate
         version of this activity and this one.

         `boundary` still has to be satisfied before the crossings can be,
         because a flow run against the wrong line produces the wrong
         crossings. The learner is not told that; they find it by running it. */
      tasks: [
        {
          id: "task-fix",
          kind: "boundary",
          text: "A line that matches who operates what.",
          done: {
            cue: "Close integration is not operation",
            body: [
              "Riverside calls the payments company constantly and operates " +
              "none of it. How often two parties talk says nothing about " +
              "where the line goes.",
              "Nothing on the page said which part was on the wrong side. " +
              "Every card's Operated by line did."
            ]
          }
        },
        {
          id: "task-refund-cross",
          kind: "crossings",
          text: "A reason for every crossing this flow makes.",
          done: {
            cue: "Two crossings, two different questions",
            body: [
              "One asks which colleague is spending money and up to what " +
              "amount. The other asks what proves Riverside to the partner " +
              "and how much it may move.",
              "Both are crossings. Neither question would answer the other."
            ]
          }
        }
      ],
      principle: {
        cue: "Read the line, then read both directions",
        body: [
          "A flow can meet the boundary more than once, going out as well " +
          "as coming in. Each meeting has its own question and its own " +
          "control."
        ]
      }
    },

    /* S8 RECAP -----------------------------------------------------------
       Three questions to ask of any crossing, four things a boundary does
       not settle, a short unscored check, and the learner's own estate. */
    {
      signal: null,
      title: "Asking a boundary the right questions",
      recap: true,
      retrieval: true,
      ownWork: true,
      flow: null,
      inside: [],
      movable: false,
      body: [
        "Three questions to ask at every crossing, and four things a line " +
        "on a diagram does not settle."
      ],
      closing: [
        "A [[trust boundary]] is a claim about where your assumptions stop " +
        "holding. It is not a wall, it is not the edge of your network, and " +
        "it does not sort the trustworthy from the rest."
      ]
    }
  ],

  /* --- the recap ---------------------------------------------------------- */

  recap: {
    askTitle: "Ask this at every crossing",
    askLines: [
      "Who or what is crossing, named — a guest, an agent, a service, a partner.",
      "What evidence protects the crossing, and who issued it.",
      "What the caller may do once it is accepted, and what is out of reach.",
      "What an attacker gets if that evidence is stolen or forged."
    ],
    limitsTitle: "What the line does not settle",
    limitLines: [
      "Whether anything inside it is trustworthy. Each step inside still " +
        "carries its own control.",
      "Whether anything outside it is untrustworthy. Colleagues and " +
        "partners live out there.",
      "Where the network ends. A public endpoint can sit inside, and a " +
        "private network still asks who is calling.",
      "Whether the controls are any good. The line shows where one is " +
        "needed, not whether it works."
    ]
  },

  /* --- the retrieval check -------------------------------------------------
     Six items, unscored, nothing counted. The fitting answer sits in a
     different position in each, authored rather than shuffled, so the order
     is the same on a reload and the same for two learners.

     THE LAST TWO CANNOT BE ANSWERED FROM THIS ACTIVITY. One needs the
     reachability model from Who can reach what?, and one needs the claims
     model from The token that opened the wrong door. A boundary drawn
     correctly can still be crossed by a caller who reached something they
     should not, or by a token that proved the right identity and carried the
     wrong scope, and neither of those is visible on this board. */

  retrieval: {
    title: "Six quick checks",
    lead:
      "Nothing is counted. Two of these need what the other Identity " +
      "activities taught; the rest are about the line you drew.",
    progress: function (done, total) {
      return done + " of " + total + " answered.";
    },
    items: [
      {
        id: "ret-inside",
        text: "A service sits inside your trust boundary. What follows?",
        options: [
          {
            id: "ret-inside-a",
            text: "Callers reaching it no longer need to prove anything.",
            why: "Inside the line is not a place where checking stops. The " +
              "API-to-database leg sat inside and still carried credentials."
          },
          {
            id: "ret-inside-b",
            fits: true,
            text: "You operate it, so you can apply controls to it.",
            why: "That is the whole of what being inside says. It is a " +
              "statement about who can act, not about who deserves trust."
          },
          {
            id: "ret-inside-c",
            text: "It is unreachable from the internet.",
            why: "The Admin console is a public endpoint and sits inside. " +
              "Where a thing is reachable from is a separate fact."
          }
        ]
      },
      {
        id: "ret-outside",
        text: "The Support agent is outside the boundary. What follows?",
        options: [
          {
            id: "ret-outside-a",
            text: "They are not trusted.",
            why: "They are a colleague and are relied on daily. Outside " +
              "means Riverside does not operate them, nothing more."
          },
          {
            id: "ret-outside-b",
            text: "Their access should be removed.",
            why: "Nothing here argues for removing access. It argues for " +
              "establishing which agent this is, and limiting what they reach."
          },
          {
            id: "ret-outside-c",
            fits: true,
            text: "Their identity has to be established at the crossing.",
            why: "A person is a party to the system, not a part of it, so " +
              "every entry point has to answer which person this is."
          }
        ]
      },
      {
        id: "ret-private",
        text: "The Booking API is on a private network. What follows?",
        options: [
          {
            id: "ret-private-a",
            fits: true,
            text: "Fewer machines can reach it; it still checks every call.",
            why: "A private network narrows who can knock. It does not " +
              "answer who is knocking, which is why the API demands a token."
          },
          {
            id: "ret-private-b",
            text: "It is inside the trust boundary by definition.",
            why: "Network location does not place the line. You place it, " +
              "and you placed it around what Riverside operates."
          },
          {
            id: "ret-private-c",
            text: "Service tokens are unnecessary between internal services.",
            why: "That is the assumption this activity exists to remove. " +
              "Reachability is not identity."
          }
        ]
      },
      {
        id: "ret-move",
        text: "You move the database to a platform somebody else operates. " +
          "What changes?",
        options: [
          {
            id: "ret-move-a",
            text: "The data becomes less accurate.",
            why: "Nothing about the rows changed. What changed is who runs " +
              "the platform underneath them."
          },
          {
            id: "ret-move-b",
            text: "Nothing, as long as the API code is unchanged.",
            why: "The code is unchanged and the picture is not. A leg that " +
              "crossed nothing now leaves everything you control."
          },
          {
            id: "ret-move-c",
            fits: true,
            text: "A step that was internal becomes a crossing with its own " +
              "question.",
            why: "The credentials on that leg are now the only thing " +
              "standing at a boundary, which is a different job from before."
          }
        ]
      },
      {
        id: "ret-reach",
        text: "A part inside your boundary cannot be reached from outside " +
          "the network at all. What does that establish about crossings?",
        options: [
          {
            id: "ret-reach-a",
            text: "Nothing crosses the boundary to reach it.",
            why: "A flow that starts outside and ends there still crosses, " +
              "however many hops it takes. What cannot reach it directly is " +
              "one thing; what eventually acts on it is another."
          },
          {
            id: "ret-reach-b",
            fits: true,
            text: "Only that one route to it is closed. The crossing " +
              "happens wherever the flow first enters.",
            why: "Reachability tells you which doors exist. A boundary tells " +
              "you where your assumptions stop holding, and a flow can pass " +
              "the second without ever touching the first."
          },
          {
            id: "ret-reach-c",
            text: "It is no longer inside the boundary.",
            why: "Where a thing sits is about who operates it. Whether " +
              "anything can connect to it is a separate question with a " +
              "separate answer."
          }
        ]
      },
      {
        id: "ret-scope",
        text: "A crossing carries a token, issued by the right provider, " +
          "for the right person, and still lets them do something they " +
          "should not. What was missing?",
        options: [
          {
            id: "ret-scope-a",
            text: "Nothing. The crossing was protected.",
            why: "It established who was calling and stopped there. That is " +
              "half of what a crossing has to answer."
          },
          {
            id: "ret-scope-b",
            text: "The token should have been checked against the boundary.",
            why: "A boundary is not something a token is checked against. It " +
              "is the place at which somebody has to decide what checking " +
              "means."
          },
          {
            id: "ret-scope-c",
            fits: true,
            text: "What the token said they were allowed to do, and whether " +
              "the receiver read it.",
            why: "Identity established and authority granted are two " +
              "questions. A crossing that answers the first and assumes the " +
              "second is exactly how a valid token opens the wrong door."
          }
        ]
      }
    ],
    fits: "Fits",
    rejected: "Does not follow"
  },

  /* --- the learner's own estate -------------------------------------------
     Adapt it to your own problem. Nothing is checked, and a blank line is
     left out of the note. */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Three lines about an estate you actually work on. They go into the " +
      "note as you type them; nothing here is checked.",
    fields: [
      { id: "estate", label: "A system you work on" },
      { id: "crossing", label: "One crossing in it, named end to end" },
      { id: "evidence", label: "What protects that crossing today" }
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
        return "Nothing of your own is in the note. The crossings you read " +
          "still are.";
      }
      return done === 1
        ? "One line of yours is in the note below."
        : done + " lines of yours are in the note below.";
    },
    note:
      "Kept in this page and nowhere else. Nothing is sent anywhere, and " +
      "Start again clears it."
  },

  /* --- announcements ------------------------------------------------------ */

  announce: {
    ready: "Ready. No boundary is drawn yet.",
    selectedSystem: function (name, kind, side) {
      return name + ". " + kind + ". " + side;
    },
    selectedLeg: function (line, verdict) {
      return line + ". " + verdict;
    },
    taskDone: function (cue, reason) { return cue + ". " + reason; },
    stateDone: "Everything on this step is done.",
    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact -------------------------------------------------------
     What the learner did: the boundary they ended with, the crossings they
     read, and three lines about an estate of their own. A crossing the
     activity selected for them is not in it. */

  artefactLeadPending: "Ready when you have worked through to the recap.",

  artefactLead:
    "A note recording the boundary you drew, the crossings you read and what " +
    "protects each one. Fill in the three lines above and they go in too.",

  artefactNotReady:
    "Work through to the recap first. The note records the crossings you " +
    "read and what protects each one.",

  artefactHeading: "A trust boundary and its crossings",

  artefactIntro:
    "Where I drew a trust boundary on an example estate, which flows crossed " +
    "it, and what each crossing has to establish.",

  artefactBoundaryHeading: "The boundary I ended with",
  artefactInsideHeading: "Inside",
  artefactOutsideHeading: "Outside",
  artefactCrossingsHeading: "Crossings I read",
  artefactAskHeading: "What to ask at any crossing",
  artefactLimitsHeading: "What a boundary does not settle",
  artefactOwnHeading: "An estate of my own",

  artefactNothingRead:
    "No crossing was read, so there is nothing to record here.",

  artefactNote:
    "The estate this came from is an invented example, simplified: no " +
    "networks, no regions and no product names. Nothing in this note is " +
    "measured."
};
