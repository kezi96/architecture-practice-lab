/* =========================================================================
   Read the deployment diagram — learner copy and the deployment views
   -------------------------------------------------------------------------
   Every learner-facing sentence in this activity is in COPY. Read it top to
   bottom and you have read everything a learner is ever shown.

   THE TEACHING MODEL is Guided Technical Apprenticeship, defined in
   docs/interactive-learning-standard.md: orient, pre-teach only what the next
   step needs, show one worked example, let the learner do one, show the
   consequence, name the principle after it has been felt, repeat with less
   support, recap. Ten states, learner-paced.

   WHAT THIS ACTIVITY TEACHES: how to READ a deployment view. Not how to
   design one, and not which deployment is better. Placement as a decision
   belongs to a later activity, and nothing here asks the learner to choose,
   improve or rank an arrangement.

   ELEVEN TERMS, NONE SOFTENED: deployment, environment, runtime, server,
   virtual machine, container, managed service, host, service, database,
   instance. Each is defined plainly where it is first needed, in a visible
   key-terms block on the state that introduces it, and then used normally.
   components/term-tip.js renders the same word later with its one-sentence
   reminder attached; nothing a learner has to DO is only in a definition.

   THE THREE KINDS ARE THE SCHEMA'S, NOT AN INVENTION HERE. `environment`,
   `host` and `software` are what scripts/check-scenario.py validates, and
   they exist so that a view can be explicit where English is ambiguous. The
   clearest case is the database: a `host` named "Managed database service"
   containing `software` named "Bookings database" says which sense of the
   word is meant, in the data, rather than leaving it to the reader.

   THE STATEMENTS THAT ARE EASY TO WRITE AND WRONG:

     "Two instances means it stays up."   It means two running copies are
                                          drawn. What happens when one stops
                                          is not on a deployment view.
     "A container is a small VM."         It is a packaged runtime unit that
                                          shares more of the machine
                                          underneath it. Say that and stop.
                                          The word "host" is not used in that
                                          definition, because it is defined a
                                          state later than the container is.
     "The database is inside the VM."     Which database? The stored data, the
                                          service running it, or the deployed
                                          component. This view labels the last
                                          two separately and never the first.
     "The service talks to the VM."       A connection joins software to
                                          software. "Inside" and "communicates
                                          with" are different relationships,
                                          and the schema refuses the second
                                          standing in for the first.
     "The report builder runs nightly."   Its name says so. The view does not:
                                          nothing on a deployment view carries
                                          a schedule.

   WHAT THIS ACTIVITY MUST NOT TEACH: Kubernetes, pods, clusters, availability
   zones, regions, autoscaling, load balancers, subnets, routing, serverless,
   containers against virtual machines as a design choice, high availability,
   disaster recovery, orchestration and deployment pipelines. None of them is
   needed to read a view, and every one of them is a later activity.

   THE ESTATE IS INVENTED. No product is named anywhere: every runtime is
   named by its category, so nothing here stops being true if a vendor renames
   something tomorrow.
   ========================================================================= */

/* -------------------------------------------------------------------------
   The deployment views
   -------------------------------------------------------------------------
   Three of them, read by scripts/check-scenario.py as one `deployment-view`
   graph: node, connection and instance ids are unique across all three, every
   `in` resolves, containment never cycles and never runs upside down, every
   connection endpoint is software at both ends, and every instance resolves to
   software and to a place that can hold it.

   TWO OPT-INS ARE DECLARED, because this activity teaches both things they
   describe:

     requireInstances: 2      two components are drawn as more than one
                              running copy — one in the view the activity
                              teaches on, one in the view it tests on.
     requireNestingDepth: 4   the deepest chain is environment, virtual
                              machine, container, software. Reading a chain
                              that long is the point of state three.

   `kind` is the schema's; `type` is the word the box carries on screen, and
   every one of them is a category rather than a product.
   ------------------------------------------------------------------------- */

/* The tiny case, used to pre-teach nesting before anything is asked. The same
   booking system, deployed to a test environment: one virtual machine, one
   service, and the service placed directly because nobody models two copies
   of anything in test. */
var VIEW_TEST = {
  id: "test",
  nodes: [
    { id: "node-t-env", name: "Test", kind: "environment", type: "environment" },
    { id: "node-t-vm", name: "Application server", kind: "host",
      type: "virtual machine", in: "node-t-env" },
    { id: "node-t-app", name: "Booking service", kind: "software",
      type: "software", in: "node-t-vm" }
  ],
  connections: [],
  instances: []
};

/* The view the activity teaches on. One environment, four runtimes at the top
   of it, three containers inside one of them, four pieces of software, and a
   component that runs in two places. */
var VIEW_PRODUCTION = {
  id: "production",
  nodes: [
    { id: "node-a-prod", name: "Production", kind: "environment",
      type: "environment" },

    { id: "node-a-web-vm", name: "Web server", kind: "host",
      type: "virtual machine", in: "node-a-prod" },
    { id: "node-a-site", name: "Booking website", kind: "software",
      type: "software", in: "node-a-web-vm" },

    { id: "node-a-app-vm", name: "Application server", kind: "host",
      type: "virtual machine", in: "node-a-prod" },
    { id: "node-a-box-1", name: "Booking service container 1", kind: "host",
      type: "container", in: "node-a-app-vm" },
    { id: "node-a-box-2", name: "Booking service container 2", kind: "host",
      type: "container", in: "node-a-app-vm" },
    { id: "node-a-report-box", name: "Report builder container", kind: "host",
      type: "container", in: "node-a-app-vm" },
    { id: "node-a-report", name: "Overnight report builder", kind: "software",
      type: "software", in: "node-a-report-box" },

    { id: "node-a-db-svc", name: "Managed database service", kind: "host",
      type: "managed service", in: "node-a-prod" },
    { id: "node-a-db", name: "Bookings database", kind: "software",
      type: "software", in: "node-a-db-svc" },

    /* Placed through its instances rather than directly. The checker requires
       one or the other and refuses both, which is what stops a component
       being in three places at once by accident. */
    { id: "node-a-booking", name: "Booking service", kind: "software",
      type: "software" }
  ],
  connections: [
    { id: "conn-a-site-booking", from: "node-a-site", to: "node-a-booking" },
    { id: "conn-a-booking-db", from: "node-a-booking", to: "node-a-db" },
    { id: "conn-a-report-db", from: "node-a-report", to: "node-a-db" }
  ],
  instances: [
    { id: "inst-a-booking-1", of: "node-a-booking", in: "node-a-box-1" },
    { id: "inst-a-booking-2", of: "node-a-booking", in: "node-a-box-2" }
  ]
};

/* The view the learner reads unaided. Richer means more to read, not more
   kinds of thing: five runtimes at the top level instead of three, five
   pieces of software instead of four, and one more connection. Every kind of
   box in it has already been met. */
var VIEW_CLAIMS = {
  id: "claims",
  nodes: [
    { id: "node-b-prod", name: "Production", kind: "environment",
      type: "environment" },

    { id: "node-b-gw-vm", name: "Gateway server", kind: "host",
      type: "virtual machine", in: "node-b-prod" },
    { id: "node-b-api", name: "Public API", kind: "software",
      type: "software", in: "node-b-gw-vm" },

    { id: "node-b-app-vm", name: "Application server", kind: "host",
      type: "virtual machine", in: "node-b-prod" },
    { id: "node-b-box-1", name: "Claims service container 1", kind: "host",
      type: "container", in: "node-b-app-vm" },
    { id: "node-b-box-2", name: "Claims service container 2", kind: "host",
      type: "container", in: "node-b-app-vm" },
    { id: "node-b-claims", name: "Claims service", kind: "software",
      type: "software" },

    { id: "node-b-batch-vm", name: "Batch server", kind: "host",
      type: "virtual machine", in: "node-b-prod" },
    { id: "node-b-export", name: "Nightly export job", kind: "software",
      type: "software", in: "node-b-batch-vm" },

    { id: "node-b-db-svc", name: "Managed database service", kind: "host",
      type: "managed service", in: "node-b-prod" },
    { id: "node-b-db", name: "Claims database", kind: "software",
      type: "software", in: "node-b-db-svc" },

    { id: "node-b-files-svc", name: "Managed file storage service",
      kind: "host", type: "managed service", in: "node-b-prod" },
    { id: "node-b-docs", name: "Document store", kind: "software",
      type: "software", in: "node-b-files-svc" }
  ],
  connections: [
    { id: "conn-b-api-claims", from: "node-b-api", to: "node-b-claims" },
    { id: "conn-b-claims-db", from: "node-b-claims", to: "node-b-db" },
    { id: "conn-b-claims-docs", from: "node-b-claims", to: "node-b-docs" },
    { id: "conn-b-export-db", from: "node-b-export", to: "node-b-db" }
  ],
  instances: [
    { id: "inst-b-claims-1", of: "node-b-claims", in: "node-b-box-1" },
    { id: "inst-b-claims-2", of: "node-b-claims", in: "node-b-box-2" }
  ]
};

/* What the activity asks the checker to prove about the three views above.
   Absent would mean not wanted; declared means this activity teaches it. */
var VIEW_RULES = {
  requireInstances: 2,
  requireNestingDepth: 4
};

var VIEWS = [VIEW_TEST, VIEW_PRODUCTION, VIEW_CLAIMS];

var COPY = {

  /* --- page furniture -------------------------------------------------- */

  title: "Read the deployment diagram",

  lead:
    "A deployment view says where software runs. The view below has twelve " +
    "boxes, and each is one of three kinds: an environment, a runtime, or a " +
    "piece of software. You will select boxes and connections to read what " +
    "runs where, and then say what the view does not tell you.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell software apart from the runtime that holds it;",
      "read where a component runs, all the way out to the environment;",
      "say what a deployment view does not settle."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  continueLabel: "Continue",

  /* The control that leads into the recap. "Continue" there implies another
     teaching state is coming; this one says the reading is done. */
  finishLabel: "Finish",

  advanceLead: function (next) {
    return "Next: " + next;
  },

  /* --- the views -------------------------------------------------------- */

  viewTitles: {
    test: "Bookings, in the test environment",
    production: "Bookings, in the production environment",
    claims: "Claims, in the production environment"
  },

  /* One home for the simplification, on the page, beside the thing it is
     about. The exported note carries it once more, because the note leaves
     the page. */
  viewNote:
    "An invented estate, and a simplified one: versions, sizes, networks and " +
    "configuration are all left out of it.",

  /* Every box says which of the three it is, in a word, before it says
     anything else. The distinction is never carried by a tint. */
  kindWords: {
    environment: "Environment",
    host: "Runtime",
    software: "Software"
  },

  /* The word the box carries after its kind, once state two has named the
     types. `environment` and `software` repeat the kind word rather than
     inventing a second vocabulary for them. */
  typeWords: {
    environment: "",
    "virtual machine": "virtual machine",
    container: "container",
    "managed service": "managed service",
    software: ""
  },

  instanceLabel: function (at, total) {
    return "Instance " + at + " of " + total;
  },

  /* The key to the drawing convention, and nothing else. It names no box on
     any view and makes no claim about this estate, so it stays true of all
     three views and does not have to be read twice. The word on each box is
     still the first carrier of its kind; this says what the edge around it
     is doing. */
  key: {
    title: "How the three kinds are drawn",
    items: [
      { kind: "environment", label: "Environment", note: "dashed edge" },
      { kind: "host", label: "Runtime", note: "solid edge" },
      { kind: "software", label: "Software", note: "thick left edge" }
    ]
  },

  /* On a state that narrows the view. It says the one thing the narrowing
     could otherwise be mistaken for: that something was taken away. */
  focusNote:
    "This step is about the boxes drawn in full. The quieter ones are still " +
    "there, and still answer a click.",

  /* What the selection has put on a box. Words, every time: the heavier
     outline beside them is a second copy of the same fact. */
  badges: {
    selected: "Selected",
    shown: "Shown for you",
    contains: "Contains it",
    endOne: "One end",
    endTwo: "The other end"
  },

  /* The diagram is nested markup rather than a drawing, so containment is in
     reading order already. This is the sentence a screen reader gets on each
     box so that "where does it run" is answerable without seeing the
     nesting. */
  insideReading: function (parent) {
    return "Runs inside " + parent + ".";
  },

  linksTitle: "Connections",

  linksEmpty: "This view draws no connections.",

  /* The arrow between two names is decoration and is hidden from assistive
     technology; this is what is read instead. */
  linkReading: "communicates with",

  emphasis: {
    legend: "Emphasise",
    note: "No box changes what it says.",
    options: [
      { value: "none", label: "Nothing" },
      { value: "host", label: "Runtimes" },
      { value: "software", label: "Software" }
    ]
  },

  /* --- the readout -------------------------------------------------------
     The layer that IDENTIFIES what is selected. The diagram shows the
     relationship, this names the object and its path, and the teaching panel
     names the principle. None of the three repeats another. */

  readout: {
    title: "What is selected",

    empty: "Nothing is selected yet. Select a box on the view and it is " +
      "described here.",

    pathTitle: "Where it runs, from the outside in",

    /* A root has no chain to walk. Said plainly rather than left blank. */
    rootNote: "This is the environment. Nothing on this view contains it.",

    runtime: function (name) {
      return "Its runtime is " + name + ".";
    },

    /* A runtime inside another runtime. The learner has just been told that
       software has a runtime; a container inside a virtual machine needs the
       same sentence with the right noun in it. */
    within: function (name) {
      return "It sits inside " + name + ".";
    },

    drawnTwice: function (name, total, places) {
      return "The view draws " + total + " instances of " + name + ": " +
        places + ".";
    },

    connection: function (a, b) {
      return a + " and " + b + " communicate.";
    },

    endsTitle: "Both ends, and where each one runs",

    endAt: function (name, place) {
      return name + " runs in " + place + ".";
    },

    /* Read outwards, joined with the word rather than a glyph, because this
       line is also what the live region says. */
    chain: function (names) {
      return names.join(", inside ");
    },

    andJoin: " and "
  },

  /* --- the task list -----------------------------------------------------
     What this state is waiting for, one line each, with a word saying whether
     it is done. Nothing here is scored and nothing is timed. */

  tasks: {
    /* The marker on every block in this activity that asks for something,
       and the only word that carries it. The accent edge beside it is a
       second copy of this word, not a substitute for it, and no block that
       only explains is allowed to wear either. */
    title: "Task",
    titleMany: "Tasks",
    todo: "To read",
    done: "Read",
    statementsTitle: "Six statements about this view",
    statementsLead:
      "For each one, press the button that says whether this view shows " +
      "it. Nothing is counted: a wrong answer explains itself and the " +
      "statement stays open until it is read right.",
    statementProgress: function (done, total) {
      return done + " of " + total + " settled.";
    },
    shownLabel: "The view shows this",
    notShownLabel: "The view does not show this",
    settledShown: "Read as: the view shows this",
    settledNotShown: "Read as: the view does not show this"
  },

  /* --- what the learner has read ----------------------------------------
     Their own work, collected as they do it, and the only thing the exported
     note reports. Empty until they select something themselves: a box the
     activity selected for them is not their reading. */

  reading: {
    title: "What you have read",
    lead: "Everything you selected yourself. The note at the bottom carries it.",
    componentsTitle: "Components you located",
    connectionsTitle: "Connections you traced",
    componentLine: function (name, chain) {
      return name + ", inside " + chain + ".";
    },
    connectionLine: function (a, b) {
      return a + " and " + b + ".";
    }
  },

  keyTermsTitle: "Key terms",

  /* --- the glossary ------------------------------------------------------
     Eleven terms. Each is defined visibly, in the key-terms block of the
     state that first needs it, in no more than two plain sentences. On later
     states the same word carries the definition as a reminder — see
     components/term-tip.js — and never as the only place it is said. */

  glossary: {
    deployment: {
      term: "Deployment",
      definition:
        "Putting software somewhere it can run, and the arrangement that " +
        "results. A deployment view is a picture of that arrangement."
    },
    environment: {
      term: "Environment",
      definition:
        "A named place a system is deployed to, such as production or test. " +
        "Everything on this view sits inside one."
    },
    runtime: {
      term: "Runtime",
      definition:
        "The thing that runs a piece of software. On this view every runtime " +
        "is a box with other boxes inside it."
    },
    server: {
      term: "Server",
      definition:
        "A computer that runs software for other machines. A server is a " +
        "place software runs, not the software itself."
    },
    "virtual machine": {
      term: "Virtual machine",
      definition:
        "A software-defined computer with its own operating-system " +
        "environment. It runs on hardware it does not have to itself."
    },
    container: {
      term: "Container",
      definition:
        "A packaged runtime unit that runs one piece of software. It shares " +
        "more of the machine underneath it than a virtual machine does."
    },
    "managed service": {
      term: "Managed service",
      definition:
        "A runtime somebody else operates. You deploy software into it and " +
        "do not run the machine underneath."
    },
    host: {
      term: "Host",
      definition:
        "The runtime a particular piece of software runs in. A server, a " +
        "virtual machine, a container and a managed service can all be one."
    },
    service: {
      term: "Service",
      definition:
        "Software that runs and answers requests from other software. The " +
        "Booking service is one; the Managed database service is a runtime, " +
        "whatever its name says."
    },
    database: {
      term: "Database",
      definition:
        "Three things share this word: the stored data, the software that " +
        "manages it, and the deployed component on a view. This view labels " +
        "the component and the runtime holding it separately, and never the " +
        "data."
    },
    instance: {
      term: "Instance",
      definition:
        "One running copy of a piece of software. One component can be " +
        "deployed as several, and each of them is an instance."
    }
  },

  /* --- the ten states -----------------------------------------------------
     `signal` names the concept a state introduces, rendered as CONCEPT · x.
     Six of the ten carry one; the collecting state, the challenge and the
     recap do not, which is what keeps the marker worth reading.

     TWO DECLARATIONS CONTROL HOW MUCH IS IN FRONT OF THE LEARNER AT ONCE.

       focus        the boxes this step is about. Everything that contains
                    one of them is added automatically, because a chain with
                    a link missing is not a chain; everything else is drawn
                    quietly. Absent means the whole view is the point, which
                    is true of the opening state, the state that asks how
                    many places the system is in, the six statements and the
                    challenge — on each of those, scanning the whole view IS
                    the reading.
       connections  whether the connection list is on screen. On a state
                    about containment it is three controls that answer a
                    question nobody asked, so it is put away; it is back
                    wherever a connection is worth following, and on the
                    statements, one of which is about one. */

  states: [

    /* S1 ORIENT --------------------------------------------------------
       The whole view, and nothing asked of it. Reading it is what the next
       nine states are for; this one says what kind of thing it is. */
    {
      signal: null,
      title: "One system, several places to look",
      view: "production",
      connections: true,
      body: [
        "This is one booking system, deployed to one place: twelve boxes, " +
        "of three kinds. The small word under each name says which kind the " +
        "box is, and the key above the view says how each kind is drawn.",
        "A box drawn inside another box runs inside it.",
        "You can select any box, or any connection listed under the view, " +
        "at any step. To begin, a smaller view: three boxes instead of " +
        "twelve."
      ],
      action: "Start with three boxes"
    },

    /* S2 PRE-TEACH: NESTING ---------------------------------------------
       A three-box view and a demonstration. Nothing is asked here: how to
       read a nested boundary is established before any interpretation. */
    {
      signal: "Nesting",
      title: "A box inside a box",
      view: "test",
      keyTerms: ["deployment", "environment", "runtime", "server",
        "virtual machine"],
      body: [
        "The same booking system, deployed to the test [[environment]]. " +
        "Three boxes: Test, the Application server inside it, and the " +
        "Booking service inside that.",
        "The Application server is a [[server]]: a place software runs. On " +
        "this [[deployment]] view it is labelled with the kind of server it " +
        "is: a [[virtual machine]].",
        "Press the button below and the view selects the Booking service " +
        "for you."
      ],
      workedAction: "Read what contains what",
      worked: {
        select: { kind: "node", target: "node-t-app" },
        cue: "Read outwards",
        body: [
          "The Booking service sits inside the Application server, which " +
          "sits inside Test. The Application server is its [[runtime]], and " +
          "that is the whole answer to where it runs."
        ]
      },
      principle: {
        cue: "Nesting means runs inside",
        body: [
          "One box drawn inside another says the inner one runs in the " +
          "outer one. It never says the reverse, and it never means anything " +
          "else."
        ]
      }
    },

    /* S3 A CONTAINMENT PATH, WORKED THEN PRACTISED ----------------------
       The worked path comes first, then the learner reads one four boxes
       deep. The two remaining kinds of runtime are defined here, because
       this is the state whose path runs through them. */
    {
      signal: "Containment path",
      title: "Where does the Booking website run?",
      view: "production",
      keyTerms: ["container", "managed service"],
      /* The two paths this state reads, and nothing else. The chains bring
         in the Web server, the Application server and Production; the
         database service and the two Booking service containers are drawn
         quietly, because neither is on either path. The runtime-inside-a-
         runtime lesson survives it: the Report builder container is one. */
      focus: ["node-a-site", "node-a-report"],
      body: [
        "Back to production. Two of the [[runtime|runtimes]] here are " +
        "[[virtual machine|virtual machines]], three are [[container|" +
        "containers]] inside one of those, and one is a [[managed service]].",
        "The Booking website is read for you first. Then you select one " +
        "yourself."
      ],
      hint: "For the Overnight report builder, look inside the Application " +
        "server.",
      workedAction: "Read the Booking website",
      worked: {
        select: { kind: "node", target: "node-a-site" },
        cue: "Three boxes",
        body: [
          "The Web server is its runtime. Production is the environment the " +
          "whole system is deployed to, and it is where the chain stops: " +
          "nothing on a view contains an environment."
        ]
      },
      tasks: [
        {
          id: "task-report",
          kind: "node",
          target: "node-a-report",
          text: "Select the Overnight report builder.",
          done: {
            cue: "Four boxes, not two",
            body: [
              "The Report builder container is its runtime, and that " +
              "container is itself inside the Application server. A runtime " +
              "can sit inside another runtime."
            ]
          }
        }
      ],
      principle: {
        cue: "The path is the answer",
        body: [
          "Where a component runs is the whole chain out to the " +
          "environment, not just the nearest box around it."
        ]
      }
    },

    /* S4 SOFTWARE, OR THE THING RUNNING IT ------------------------------
       The distinction the whole reading rests on, and the database is where
       English stops helping. Two selections, one for each sense. */
    {
      signal: "Software and runtime",
      title: "Which of these is the database?",
      view: "production",
      keyTerms: ["host", "database"],
      emphasis: true,
      /* The two boxes the question is about. Both are named in the tasks, so
         drawing them in full gives nothing away — what it removes is the
         other nine boxes, which have nothing to do with the word. */
      focus: ["node-a-db-svc", "node-a-db"],
      body: [
        "Two boxes on this view have the word [[database]] in their name, and " +
        "they are not the same kind of thing.",
        "Select each one and read what the view calls it."
      ],
      hint: "One of the two boxes is drawn inside the other.",
      tasks: [
        {
          id: "task-db-svc",
          kind: "node",
          target: "node-a-db-svc",
          text: "Select the Managed database service.",
          done: {
            cue: "A runtime",
            body: [
              "This is the [[host]]: the thing that runs a database, operated " +
              "by somebody else. It holds software; it is not software."
            ]
          }
        },
        {
          id: "task-db",
          kind: "node",
          target: "node-a-db",
          text: "Select the Bookings database.",
          done: {
            cue: "Software",
            body: [
              "This is the deployed component: the database this system " +
              "uses, running inside that runtime. The data it stores is not " +
              "on the view at all."
            ]
          }
        }
      ],
      principle: {
        cue: "Every box is one or the other",
        body: [
          "A box on a deployment view is either software or a place " +
          "software runs. The word on the box says which, so a name that " +
          "could mean either does not have to be guessed at."
        ]
      }
    },

    /* S5 FOLLOW A CONNECTION --------------------------------------------
       Demonstrated once with both ends and both locations, then one traced
       by the learner. The hint is withdrawn from here on. */
    {
      signal: "Connection",
      title: "Which two things are joined?",
      view: "production",
      emphasis: true,
      connections: true,
      body: [
        "Under the view is a list of the three connections it draws. Select " +
        "one and both of its ends are marked on the view, where they are " +
        "deployed.",
        "The first is traced for you. Then you trace one."
      ],
      workedAction: "Trace the first connection",
      worked: {
        select: { kind: "conn", target: "conn-a-site-booking" },
        cue: "Both ends are software",
        body: [
          "The Booking website end is in the Web server. The Booking " +
          "service end is marked twice, because the view draws it in two " +
          "containers.",
          "Neither end is a runtime."
        ]
      },
      tasks: [
        {
          id: "task-conn-db",
          kind: "conn",
          target: "conn-a-booking-db",
          text: "Trace the connection between the Booking service and the " +
            "Bookings database.",
          done: {
            cue: "Not to the runtime that holds it",
            body: [
              "The connection reaches the Bookings database, which is " +
              "inside the Managed database service. It does not reach the " +
              "Managed database service itself."
            ]
          }
        }
      ],
      principle: {
        cue: "Inside is not the same as talks to",
        body: [
          "A connection joins two pieces of software. Nesting says what runs " +
          "where; a connection says what communicates. Keep the two apart."
        ]
      }
    },

    /* S6 ONE SYSTEM, SEVERAL DEPLOYED PARTS -----------------------------
       Four selections, collected into the reading the learner takes away.
       No hint, and no demonstration: selecting a component was worked twice
       already. */
    {
      signal: "One system, several parts",
      title: "How many places is this system in?",
      view: "production",
      emphasis: true,
      keyTerms: ["service"],
      body: [
        "The booking system is four pieces of software: a website, a " +
        "[[service]], a database and a job that builds reports.",
        "Find each of them and read where it runs."
      ],
      collect: true,
      tasks: [
        {
          id: "task-part-site",
          kind: "node",
          target: "node-a-site",
          text: "Select the Booking website.",
          done: {
            cue: "One runtime, one piece of software",
            body: ["The Web server holds nothing else."]
          }
        },
        {
          id: "task-part-booking",
          kind: "node",
          target: "node-a-booking",
          text: "Select either copy of the Booking service.",
          done: {
            cue: "Two boxes, one component",
            body: [
              "The Booking service is not in a single place. The view draws " +
              "it inside two containers, and both of those are inside the " +
              "Application server."
            ]
          }
        },
        {
          id: "task-part-db",
          kind: "node",
          target: "node-a-db",
          text: "Select the Bookings database.",
          done: {
            cue: "A runtime nobody here operates",
            body: [
              "The Bookings database runs in the managed service rather than " +
              "on either of the two virtual machines."
            ]
          }
        },
        {
          id: "task-part-report",
          kind: "node",
          target: "node-a-report",
          text: "Select the Overnight report builder.",
          done: {
            cue: "A container of its own",
            body: [
              "The Report builder container sits beside the two the Booking " +
              "service runs in, inside the same Application server."
            ]
          }
        }
      ],
      principle: {
        cue: "One system is not one server",
        body: [
          "Four parts, in three kinds of runtime, and no single box holds " +
          "them.",
          "One system does not have to be deployed in one place. The view is " +
          "where you find out where its parts actually run."
        ]
      }
    },

    /* S7 HOW MANY COPIES ARE RUNNING? -----------------------------------
       Demonstrated, then a question about what the count does and does not
       carry. The two rejected answers are the two readings this activity
       most needs to remove, and they are stated as plainly as the right one
       so that refusing them means something. */
    {
      signal: "Instance",
      title: "How many copies are running?",
      view: "production",
      emphasis: true,
      keyTerms: ["instance"],
      /* The component and the two containers holding it. The website, the
         database and the report builder have no part in a question about
         copies, and drawing them quietly leaves five boxes to look at
         instead of twelve. */
      focus: ["node-a-booking"],
      body: [
        "In the test view, the Booking service was drawn once. Here it is " +
        "drawn twice, inside two [[container|containers]].",
        "Each drawn copy is an [[instance]].",
        "Press the button below to see both copies selected. Then answer " +
        "the question that follows."
      ],
      /* THE DEMONSTRATION SHOWS THE MECHANIC AND THE DISTINCTION, AND STOPS.
         It used to end by saying how many copies there were and where they
         were, which is the answer to the question underneath it — a worked
         example may show a reading, and may not hand over the interpretation
         the learner is about to be asked for. What it teaches instead is the
         one thing the boxes cannot say for themselves: the component and the
         running copy are not the same object. */
      workedAction: "Read both copies",
      worked: {
        select: { kind: "node", target: "node-a-booking" },
        cue: "One selection, two boxes",
        body: [
          "Selecting the Booking service marks every box drawn for it, and " +
          "the readout lists a path for each one. That is how a component " +
          "deployed in more than one place is read."
        ]
      },
      tasks: [
        {
          id: "task-instances",
          kind: "choice",
          text: "Say what those two instances show."
        }
      ],
      /* The answer that fits is second here and third on state nine, so that
         its position is never what a learner is really reading. The order is
         authored, so it is the same on a reload and the same for two
         learners. */
      choices: [
        {
          id: "choice-one-stops",
          feedback: {
            cue: "Not from this view",
            body: [
              "The view says where the two copies are. What happens when " +
              "one of them stops is behaviour, and no deployment view " +
              "carries behaviour."
            ]
          }
        },
        {
          id: "choice-copies",
          correct: true,
          feedback: {
            cue: "Placement, and only placement",
            body: [
              "The view records two copies and the boxes they sit in. What " +
              "either copy does, and what happens when one of them stops, " +
              "belong on a different diagram."
            ]
          }
        },
        {
          id: "choice-shared",
          feedback: {
            cue: "Not from this view",
            body: [
              "How work reaches either copy is not drawn here. The " +
              "connection into the Booking service is one line, and one " +
              "line says nothing about how requests are divided."
            ]
          }
        }
      ],
      principle: {
        cue: "Two instances means two instances",
        body: [
          "The count is a count of drawn copies and their places. Anything " +
          "more is an assumption, not a reading."
        ]
      }
    },

    /* S8 WHAT THE VIEW DOES NOT TELL YOU --------------------------------
       Six statements, three readable off the view and three not. The three
       that are not each turn on something a deployment view has no field
       for: a schedule, behaviour under failure, and the contents of a
       store. */
    {
      signal: "What is not on the view",
      title: "What this view does not settle",
      view: "production",
      emphasis: true,
      /* One of the six statements is about a connection, so the list has to
         be reachable to settle it. */
      connections: true,
      body: [
        "A [[deployment|deployment view]] says where things are deployed. " +
        "Many questions about a system are about something else.",
        "Under the view are six statements about it. Three can be read off " +
        "the view and three cannot. Settle each one there."
      ],
      statements: true,
      principle: {
        cue: "Ask what the view encodes",
        body: [
          "The three it does not show each turn on something this view has " +
          "no way of saying: when software runs, what it does when part of " +
          "it stops, and what any store contains.",
          "A deployment view records boxes, what contains what, what " +
          "communicates, and how many copies are drawn. Anything else you " +
          "read off one came from somewhere else. Say so when you repeat it."
        ]
      }
    },

    /* S9 READ THIS ONE YOURSELF -----------------------------------------
       A view the learner has not seen, three readings, no hint and no
       demonstration. Every one of the three has been worked earlier. */
    {
      signal: null,
      title: "Read this view yourself",
      view: "claims",
      emphasis: true,
      collect: true,
      /* No focus declared, and the whole view on screen. Deciding which part
         of a view to look at is the reading being tested. */
      connections: true,
      body: [
        "A different system, for insurance claims, in the same production " +
        "environment. Nothing new in it: seven runtimes, five pieces of " +
        "software, four connections.",
        "Three tasks below, in any order, and no help this time."
      ],
      tasks: [
        {
          id: "task-b-export",
          kind: "node",
          target: "node-b-export",
          text: "Select the Nightly export job and read where it runs.",
          done: {
            cue: "Batch server, then Production",
            body: [
              "The Nightly export job is the only software in the Batch " +
              "server, and the chain stops at Production because nothing on " +
              "a view contains an environment."
            ]
          }
        },
        {
          id: "task-b-docs",
          kind: "conn",
          target: "conn-b-claims-docs",
          text: "Trace the connection between the Claims service and the " +
            "Document store.",
          done: {
            cue: "One end drawn twice",
            body: [
              "The Claims service end is marked in both containers. The " +
              "Document store end is inside the Managed file storage " +
              "service, and that service is not an end of the connection."
            ]
          }
        },
        {
          id: "task-b-instances",
          kind: "choice",
          text: "Say what the two Claims service containers show."
        }
      ],
      /* Third here, second on state seven. */
      choices: [
        {
          id: "choice-b-spare",
          feedback: {
            cue: "Not from this view",
            body: [
              "Both instances are drawn the same way, and the view has no " +
              "way of marking one of them as doing something different."
            ]
          }
        },
        {
          id: "choice-b-data",
          feedback: {
            cue: "Not from this view",
            body: [
              "What either copy holds or handles is not on a deployment " +
              "view. It shows placement."
            ]
          }
        },
        {
          id: "choice-b-copies",
          correct: true,
          feedback: {
            cue: "Two running copies",
            body: [
              "One in each container, both inside the Application server. " +
              "The view says where they are and how many there are."
            ]
          }
        }
      ],
      principle: {
        cue: "Read without help",
        body: [
          "A path, a connection with both its ends placed, and a count that " +
          "stops at what is drawn. That is reading a deployment view."
        ]
      }
    },

    /* S10 RECAP ---------------------------------------------------------
       How to read one, then what not to assume from one, kept apart. Then
       three fields about a system the learner actually works on, which are
       the only thing in the exported note that is not their own reading of
       these views. */
    {
      signal: null,
      title: "Reading a deployment view",
      recap: true,
      ownWork: true,
      body: [
        "That is the end of the activity. On this page now: six things to " +
        "do with the next deployment view you are shown, four things not to " +
        "conclude from it, and three lines about a system of your own.",
        "Then take the note away, under Take this away at the bottom of the " +
        "page."
      ],
      closing: [
        "A [[deployment|deployment view]] is a claim about where software is " +
        "deployed. It is not a description of what the system does, and it " +
        "is not evidence about how the system behaves."
      ]
    }
  ],

  /* --- the six statements -------------------------------------------------
     Every statement marked as shown is readable off the production view.
     Every statement marked as not shown turns on something the view has no
     field for, which is why the checker cannot validate this list and the
     focused suite does. */

  statements: [
    {
      id: "stm-website-host",
      text: "The Booking website runs on the Web server.",
      shown: true,
      feedback: {
        cue: "Read it off the boxes",
        body: [
          "The Booking website is drawn inside the Web server, and nothing " +
          "else contains it."
        ]
      },
      wrong: {
        cue: "Readable off the view",
        body: [
          "The Booking website sits inside the Web server box. That is what " +
          "nesting says."
        ]
      }
    },
    {
      id: "stm-different-runtimes",
      text: "The Bookings database and the Overnight report builder run in " +
        "different runtimes.",
      shown: true,
      feedback: {
        cue: "Two paths, read separately",
        body: [
          "The Bookings database is inside the Managed database service. " +
          "The Overnight report builder is inside the Report builder " +
          "container."
        ]
      },
      wrong: {
        cue: "Readable off the view",
        body: [
          "Follow each of them outwards. They do not share a box until " +
          "Production."
        ]
      }
    },
    {
      id: "stm-report-talks-db",
      text: "The Overnight report builder and the Bookings database " +
        "communicate.",
      shown: true,
      feedback: {
        cue: "A connection is drawn",
        body: [
          "A line joins them in the connection list, and both of its ends " +
          "are software."
        ]
      },
      wrong: {
        cue: "Readable off the view",
        body: [
          "The connection list carries it. A view that draws a connection " +
          "is claiming those two communicate."
        ]
      }
    },
    {
      id: "stm-nightly",
      text: "The Overnight report builder runs once a night.",
      shown: false,
      missing: "schedule",
      feedback: {
        cue: "Its name says so, and the view does not",
        body: [
          "Nothing on a deployment view carries a schedule. A name is worth " +
          "reading, but it is not evidence."
        ]
      },
      wrong: {
        cue: "Nothing on the view carries it",
        body: [
          "Look for the box or the label that carries it. The name is the " +
          "only thing on the view that suggests it, and a name is not a " +
          "statement about when anything runs."
        ]
      }
    },
    {
      id: "stm-one-stops",
      text: "The Booking service keeps working if one of its two containers " +
        "stops.",
      shown: false,
      missing: "behaviour",
      feedback: {
        cue: "Placement, not behaviour",
        body: [
          "The view shows two instances and where they are. What happens " +
          "when one of them stops is not on it."
        ]
      },
      wrong: {
        cue: "Two copies are drawn, and that is all",
        body: [
          "The view draws two copies. It says nothing about what happens " +
          "when one of them stops."
        ]
      }
    },
    {
      id: "stm-every-booking",
      text: "The Bookings database holds a record of every booking.",
      shown: false,
      missing: "contents",
      feedback: {
        cue: "The component, not its contents",
        body: [
          "The view names a deployed database and the runtime holding it. " +
          "What data is in it is a different question and a different " +
          "diagram."
        ]
      },
      wrong: {
        cue: "Nothing here is about data",
        body: [
          "A deployment view names components and places. It has no way of " +
          "saying what is stored in one."
        ]
      }
    }
  ],

  /* --- the three answers offered at state seven and state nine ----------- */

  choiceText: {
    /* A claim about what the count LICENSES, not a second copy of what the
       boxes already say. The view has told the learner there are two and
       where they are; what it has not told them is that this is all it
       carries, and that is what is being asked. */
    "choice-copies":
      "Only where the two copies are deployed, and how many there are.",
    "choice-one-stops":
      "If one container stops, the other carries on serving bookings.",
    "choice-shared":
      "Work is divided between the two copies.",
    "choice-b-copies":
      "Two copies of the Claims service are running, one in each container.",
    "choice-b-spare":
      "One copy is doing the work and the other is a spare.",
    "choice-b-data":
      "The two copies hold different claims."
  },

  /* The mark on an answered control. The glyph is decoration; the label
     beside it is what a screen reader reads, and the feedback below says the
     same thing again in a sentence. */
  choiceMarks: {
    correct: { glyph: "✓", label: "What the view shows" },
    rejected: { glyph: "✗", label: "Not readable off the view" }
  },

  /* --- the recap ---------------------------------------------------------
     How to read one, and what not to conclude from one, kept visibly apart.
     Neither list re-teaches: each line is a thing to do or not do next
     time. */

  recap: {
    readTitle: "How to read one",
    readLines: [
      "Read the word on the box first: environment, runtime or software.",
      "Read outwards to find where something runs, and do not stop at the " +
        "first box.",
      "Expect runtimes inside runtimes: a container inside a virtual machine " +
        "is ordinary.",
      "Treat a connection as software to software, never software to the box " +
        "around it.",
      "Count the drawn copies of a component, and call them instances.",
      "Where a name is ambiguous, let the view's own labels settle it."
    ],
    limitsTitle: "What it does not settle",
    limitLines: [
      "When anything runs, or how often.",
      "What happens when one instance, one runtime or one connection stops.",
      "What data any store holds.",
      "Whether the arrangement is a good one. That is a different question."
    ]
  },

  /* --- the learner's own system ------------------------------------------
     Step three of the product's promise: adapt it to your own problem.
     Nothing here is checked or scored, and an empty field is left out of the
     exported note. */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Three lines about a system you actually work on. They go into the " +
      "note as you type them; nothing here is checked.",
    fields: [
      { id: "system", label: "A system you work on" },
      { id: "where", label: "One component of it, and the runtime it runs in" },
      { id: "unknown", label: "Something its deployment diagram does not tell you" }
    ],

    /* Beside each field, so the answer to "did that do anything?" is in the
       same place as the typing. Two words, and a word rather than a tick. */
    fieldEmpty: "Not written",
    fieldSaved: "In the note",

    lineCount: function (done, total) {
      return done + " of " + total + " lines will go in the note.";
    },

    /* The lines themselves, redrawn as they are written. Showing the note's
       own content is the only acknowledgement that cannot be wrong. */
    previewTitle: "What the note will carry from here",

    action: "Go to the note",

    confirmed: function (done) {
      if (!done) {
        return "Nothing of your own is in the note. What you read off the " +
          "views still is.";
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
    ready: "Ready. Nothing is selected yet.",

    selectedNode: function (name, kind, where) {
      return name + ". " + kind + ". " + where;
    },

    selectedConnection: function (line) {
      return line;
    },

    shownForYou: function (line) {
      return "Shown for you. " + line;
    },

    emphasis: function (label) {
      return "Emphasising " + label + ".";
    },

    taskDone: function (cue, reason) {
      return cue + ". " + reason;
    },

    statement: function (verdict, reason) {
      return verdict + ". " + reason;
    },

    stateDone: "Every reading on this step is done.",

    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact -------------------------------------------------------
     A reading of one deployment view, made of what the learner actually did:
     the components they located, the connections they traced, how they read
     the six statements, and three lines about a system of their own. A
     component the activity selected for them is not in it. */

  artefactLeadPending:
    "Ready when you have worked through to the recap.",

  artefactLead:
    "A note recording what you read off these views, and what you concluded " +
    "they do not settle. Fill in the three lines above and they go in too.",

  artefactNotReady:
    "Work through to the recap first. The note records the components you " +
    "located and the statements you settled.",

  artefactHeading: "Reading a deployment view",

  artefactIntro:
    "What I read off two example deployment views, and what I concluded they " +
    "do not settle.",

  artefactComponentsHeading: "Components I located",
  artefactConnectionsHeading: "Connections I traced",
  artefactShownHeading: "What I read as shown",
  artefactNotShownHeading: "What I read as not settled by the view",
  artefactOwnHeading: "A system of my own",

  artefactNothingRead:
    "Nothing was selected on the views, so there is nothing to record here.",

  artefactNote:
    "The views this came from are invented examples, simplified: versions, " +
    "sizes, networks and configuration are left out of them. Nothing in this " +
    "note is measured."
};
