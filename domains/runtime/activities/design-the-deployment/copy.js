/* =========================================================================
   Design the deployment — learner copy and placement board
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is making a placement rather than reading one. Read the
   deployment diagram teaches a learner to read containment and communication.
   Where does it run? teaches them to judge one placement. This asks them to
   place six components across five runtimes, with needs that compete, and to
   live with what each choice costs operationally.

   HOW A PLACEMENT IS JUDGED. Every component declares needs as TAGS, and
   every runtime declares the tags it MEETS. A placement is assessed by
   comparing the two, so nothing on this board has an authored verdict: the
   findings are computed, and scripts/check-scenario.py proves that every tag
   needed is met somewhere and every tag offered is needed by something.

   WHY TWO RUNTIMES MEET EXACTLY THE SAME NEEDS. The virtual machine and the
   scheduled job host are identical in capability and different in everything
   else: who operates them, what else is on them, and what a restart costs.
   That is the point of having both. An activity where capability decided
   every placement would teach that a deployment is a lookup table.

   WHAT THIS MUST NOT TEACH: how the components talk to each other
   (Integration), what proves who is calling (Identity), or what to do when a
   location is lost (Reliability). It places things and says what each
   placement costs.

   THE ESTATE is Contoso Retail. Every runtime here is one Contoso has, and
   what each of them can do is a fact about this estate rather than about a
   hosting model.
   ========================================================================= */

/* The teaching constraints, declared so scripts/check-scenario.py holds this
   board to them: one component that can only run on the customer's device,
   at least one that cannot, and two server-side runtimes that meet exactly
   the same needs so that the difference between them has to be argued on
   something other than capability. */
var BOARD_RULES = {
  requireBrowserOnlyNeed: true,
  requireServerOnlyNeed: true,
  requireResponsibilitySplit: true
};

var COPY = {

  title: "Design the deployment",

  lead:
    "Six components, five places to run them, and needs that do not all fit " +
    "in the same place.",

  estateNote: "Contoso Retail — a fictional estate, invented runtimes.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "place a component from what it needs rather than from where things " +
      "usually go;",
      "tell a blocking need from one worth recording;",
      "choose between two runtimes that can both do the job;",
      "say who operates each part of the result, and what that commits them " +
      "to."
    ]
  },

  gate: {
    legend:
      "Six components across five runtimes. How many of them do you expect " +
      "to have exactly one possible home?",
    options: [
      { value: "most", label: "Most — needs usually decide it" },
      { value: "some", label: "One or two" },
      { value: "none", label: "None — it is always a judgement" }
    ],
    error: "Choose one to open the board.",
    submit: "Record my answer and open the board",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. It is quoted back beside the deployment you end up " +
      "with."
  },

  brief: {
    title: "What has to run somewhere",
    body: [
      "Contoso is building order capture. Six components have been " +
      "identified, and each of them declares what it needs from wherever it " +
      "runs.",
      "Five runtimes are available. Each says what it can meet, who operates " +
      "it, and what the organisation is responsible for if something is " +
      "placed there.",
      "Place each component. A placement that does not meet a need is not " +
      "refused — it is recorded, with what the gap would cost."
    ]
  },

  workspaceLead:
    "Place the components offered at this step. Every unmet need appears " +
    "under the board with what it would mean in practice, and you can move " +
    "anything at any time.",

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  zonesTitle: "Where things can run",
  componentsTitle: "What has to run",
  placeLegend: function (name) { return "Where should " + name + " run?"; },
  unplaced: "Not placed yet",

  findingsTitle: "What the placements cost",
  findingsNone:
    "Nothing unmet so far. That is worth knowing and is not the same as " +
    "finished — a placement can meet every need and still be the wrong one.",

  operationsTitle: "What Contoso now operates",
  operationsNone: "Nothing placed yet.",
  operationsYouRun: "Contoso runs",
  operationsTheyRun: "Somebody else runs",

  severityLabels: {
    blocking: "Blocking",
    serious: "Serious",
    record: "Worth recording"
  },

  continueLabel: "Next components",
  finishLabel: "See the deployment",
  resetMessage: "The board is empty again and your own answer is cleared.",

  /* --- the five runtimes -------------------------------------------------
     `meets` is the whole of what a runtime can do, and it is what a
     placement is judged against. `youRun` and `theyRun` are the second axis:
     two runtimes with identical `meets` can still be very different places
     to put something, and this board deliberately contains such a pair. */

  zones: [
    {
      id: "zone-browser",
      name: "The customer's browser",
      kind: "client",
      note:
        "Runs on somebody else's machine, for as long as the page is open, " +
        "and stops the moment it is closed.",
      meets: ["on-the-device"],
      youRun: ["the code you sent"],
      theyRun: ["the machine", "the browser", "the network", "how long it stays open"]
    },
    {
      id: "zone-edge",
      name: "Web servers behind the load balancer",
      kind: "server",
      note:
        "Several identical servers across two locations. Anything placed " +
        "here has to work with any one of them handling any request.",
      meets: ["internet-reachable", "unattended", "two-locations",
        "private-network"],
      youRun: ["the application", "the deployment", "the capacity"],
      theyRun: ["the load balancer", "the two locations"]
    },
    {
      id: "zone-vm",
      name: "A virtual machine in the data centre",
      kind: "server",
      note:
        "One machine, in one place, with several other things already on it. " +
        "A restart affects all of them.",
      meets: ["unattended", "private-network", "durable-state"],
      youRun: ["the operating system", "the patching", "everything else on it"],
      theyRun: ["the hardware"]
    },
    {
      id: "zone-jobs",
      name: "The scheduled job host",
      kind: "server",
      note:
        "One machine, in one place, owned by the platform team and running " +
        "nothing but scheduled work. Everything on it is expected to be " +
        "restartable.",
      meets: ["unattended", "private-network", "durable-state"],
      youRun: ["the job", "what it does when it is run twice"],
      theyRun: ["the machine", "the schedule", "the alerting"]
    },
    {
      id: "zone-vendor",
      name: "Inside a vendor's service",
      kind: "vendor",
      note:
        "Somebody else's platform, reached over the internet. It cannot see " +
        "anything on Contoso's private network.",
      meets: ["internet-reachable", "unattended", "two-locations"],
      youRun: ["the configuration", "the contract"],
      theyRun: ["everything else", "the release schedule", "the outage you " +
        "cannot fix"]
    }
  ],

  /* --- the six components ------------------------------------------------
     Every need carries `why` (what it is for), `ifMissing` (what happens
     without it) and `severity`. A need with no consequence reads as a
     placement being fine, which is the failure scripts/check-scenario.py
     exists to prevent. */

  components: [
    {
      id: "cmp-checkout-ui",
      name: "The checkout screen",
      set: "Order capture",
      what:
        "What the customer types into: the basket, the address form and the " +
        "validation that happens as they type.",
      needs: [
        {
          tag: "on-the-device",
          why: "It has to respond to a keystroke without asking anything.",
          ifMissing:
            "Every character typed becomes a round trip, and the form is " +
            "unusable on a slow connection.",
          severity: "blocking"
        }
      ]
    },
    {
      id: "cmp-order-api",
      name: "The order acceptance endpoint",
      set: "Order capture",
      what:
        "What the checkout screen calls to turn a basket into an order.",
      needs: [
        {
          tag: "internet-reachable",
          why: "The customer's browser calls it directly.",
          ifMissing:
            "Nothing the customer does can reach it, and no order can be " +
            "placed at all.",
          severity: "blocking"
        },
        {
          tag: "two-locations",
          why: "Order capture is meant to survive a location being lost.",
          ifMissing:
            "One power event stops every order in the business until " +
            "somebody rebuilds it somewhere else.",
          severity: "serious"
        },
        {
          tag: "private-network",
          why: "It writes to the order service's database.",
          ifMissing:
            "It cannot record the order it just accepted, which is worse " +
            "than refusing it.",
          severity: "blocking"
        }
      ]
    },
    {
      id: "cmp-file-exchange",
      name: "The warehouse file exchange",
      set: "Fulfilment",
      what:
        "Writes the night's orders to a file the warehouse collects, and " +
        "reads the status file it writes back.",
      needs: [
        {
          tag: "unattended",
          why: "It runs at two in the morning with nobody signed in.",
          ifMissing:
            "The exchange only happens when somebody happens to be using " +
            "the system, which is never at two in the morning.",
          severity: "blocking"
        },
        {
          tag: "private-network",
          why: "The warehouse's file drop is on the internal network.",
          ifMissing:
            "It cannot reach the warehouse at all, and the orders sit " +
            "unfulfilled until somebody notices.",
          severity: "blocking"
        },
        {
          tag: "durable-state",
          why: "It has to remember which file it last collected.",
          ifMissing:
            "It re-sends orders it already sent, or skips a night, and " +
            "nothing on the board tells you which.",
          severity: "serious"
        }
      ]
    },
    {
      id: "cmp-stock-refresh",
      name: "The stock position refresh",
      set: "Fulfilment",
      what:
        "Keeps the stock figure the checkout screen shows in step with what " +
        "the warehouse last reported.",
      needs: [
        {
          tag: "unattended",
          why: "It runs on a schedule, whether anybody is using the site.",
          ifMissing:
            "The figure is only refreshed while somebody is looking at it, " +
            "which is the wrong way round.",
          severity: "blocking"
        },
        {
          tag: "private-network",
          why: "It reads what the warehouse reported and writes the copy.",
          ifMissing:
            "It cannot read the source, so the copy stops being refreshed " +
            "and nothing says so.",
          severity: "blocking"
        }
      ]
    },
    {
      id: "cmp-notification-worker",
      name: "The notification worker",
      set: "Telling the customer",
      what:
        "Picks up order events and sends the customer an email or a message.",
      needs: [
        {
          tag: "unattended",
          why: "Orders are placed at all hours and messages follow them.",
          ifMissing:
            "Messages are sent only while somebody is signed in, so an " +
            "order placed overnight is silent until morning.",
          severity: "blocking"
        },
        {
          tag: "private-network",
          why: "It reads the order status and the customer's address from " +
            "systems inside the estate.",
          ifMissing:
            "It has nothing to put in the message, and sends either nothing " +
            "or something stale.",
          severity: "serious"
        }
      ]
    },
    {
      id: "cmp-price-check",
      name: "The promotion price check",
      set: "Order capture",
      what:
        "Works out whether a basket qualifies for a promotion, from rules " +
        "marketing maintain.",
      needs: [
        {
          tag: "internet-reachable",
          why: "The checkout screen calls it while the customer is waiting.",
          ifMissing:
            "The basket cannot be priced, and the customer sees a total " +
            "that may be wrong.",
          severity: "blocking"
        },
        {
          tag: "unattended",
          why: "It answers whenever a basket is priced, with nobody " +
            "involved.",
          ifMissing:
            "It answers only when somebody is signed in, which is not how a " +
            "shop works.",
          severity: "blocking"
        }
      ]
    }
  ],

  /* --- the three steps ---------------------------------------------------
     Progressive, so the board is never six unplaced components at once, and
     nothing is fixed: everything placed stays movable, because the third
     step is where somebody usually wants to change the first. */

  states: [
    {
      title: "The customer-facing part",
      lead:
        "Two components the customer meets. One of them can only run in one " +
        "place, and the other has three needs that do not obviously sit " +
        "together.",
      placeable: ["cmp-checkout-ui", "cmp-order-api"]
    },
    {
      title: "The unattended part",
      lead:
        "Two components that run when nobody is there. Both can go in more " +
        "than one place, and the choice is not about capability.",
      placeable: ["cmp-file-exchange", "cmp-stock-refresh"]
    },
    {
      title: "The rest of it",
      lead:
        "The last two. One of them is the reason people reach for a vendor's " +
        "platform, and the other is the reason that turns out to be " +
        "expensive.",
      placeable: ["cmp-notification-worker", "cmp-price-check"]
    }
  ],

  /* --- what the board says once things are placed ----------------------- */

  splitCue: "Two runtimes, the same capability, a different bargain",
  splitBody: [
    "The virtual machine and the scheduled job host meet exactly the same " +
    "needs. Nothing about capability distinguishes them.",
    "What does distinguish them is who operates them and what else is on " +
    "them. On the virtual machine you own the operating system, the patching " +
    "and everything else sharing it; on the job host the platform team own " +
    "the machine, the schedule and the alerting, and you own the job and " +
    "what it does when it is run twice.",
    "That second sentence is the whole of the choice, and it is invisible on " +
    "a diagram that shows only boxes."
  ],

  vendorCue: "The vendor's platform cannot see the private network",
  vendorBody: [
    "It is reachable, it is unattended, and it survives a location being " +
    "lost. It is a good home for anything that needs those three and nothing " +
    "else.",
    "The moment a component has to read something inside the estate, that " +
    "stops being true, and no amount of the other three makes up for it."
  ],

  debrief: {
    title: "The deployment you built",
    sections: [
      {
        heading: "One component had one possible home",
        body: [
          "The checkout screen needs to respond to a keystroke without " +
          "asking anything, and only the customer's browser can do that.",
          "Everything else on the board had a choice, and in most cases more " +
          "than one placement met every declared need. A deployment is not a " +
          "lookup from needs to runtimes; the needs narrow it and somebody " +
          "still decides."
        ]
      },
      {
        heading: "Two runtimes were identical and not interchangeable",
        body: [
          "The virtual machine and the scheduled job host meet the same " +
          "needs. What separates them is who patches them, what else is on " +
          "them, and what happens when one is restarted.",
          "None of that appears in a capability list, and all of it is what " +
          "somebody will be woken by."
        ]
      },
      {
        heading: "Reaching the private network is the constraint that bites",
        body: [
          "Four of the six components need it, and the vendor's platform " +
          "cannot offer it. That single line removes the option that " +
          "otherwise looks best for most of the board.",
          "Constraints of that shape — one runtime cannot do one thing — do " +
          "more to decide a deployment than any amount of preference."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Nothing here says how the components reach each other, what proves " +
        "who is calling, or what happens when one of them is unavailable. " +
        "Those are Integration, Identity and Reliability, and all three " +
        "would change some of these placements.",
        "Needs are declared as tags and are either met or not. Real needs " +
        "are matters of degree, and most arguments about a deployment are " +
        "about how much of one is enough.",
        "Nothing is costed. Money, licences and the price of a second " +
        "environment are absent, and all three decide deployments in " +
        "practice.",
        "Five runtimes is a simplification of any real estate, and the two " +
        "that meet identical needs are there to make one point rather than " +
        "because estates usually have such a pair.",
        "Contoso Retail is invented, and what each of its runtimes can do is " +
        "a fact about this fiction rather than about any hosting model."
      ]
    }
  },

  announce: {
    opened: "The board is open. Six components, five runtimes.",
    placed: function (component, zone) {
      return component + " placed on " + zone + ".";
    },
    unmet: function (count) {
      return count + " unmet need" + (count === 1 ? "" : "s") + " recorded " +
        "below.";
    },
    clean: "Every declared need is met by where it is placed.",
    finished: "The deployment is below, and your note is ready."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once every component has been placed.",
  artefactLead:
    "A deployment and reachability view: where each component runs, what it " +
    "needs, what is unmet, and who operates the result. Built from your own " +
    "placements.",
  artefactNotReady:
    "Place all six components first. The note records where you put them, " +
    "including anything you left unmet.",
  artefactHeading: "Deployment view — Contoso Retail order capture",
  artefactPrediction: function (label) {
    return "Before placing anything, I expected: " + label.toLowerCase() + ".";
  },
  artefactPlacementsTitle: "Placements",
  artefactFindingsTitle: "Unmet needs",
  artefactFindingsNone: "Every declared need is met by where it is placed.",
  artefactOperationsTitle: "Who operates what",
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "Every unmet need is either accepted in writing or it is a change.",
    "Every runtime Contoso operates is somebody's patching and somebody's night.",
    "Two runtimes that meet the same needs still need a reason for the choice."
  ],
  artefactNote:
    "A placement exercise on six invented components across five invented " +
    "runtimes, in one twenty-five-minute sitting. Needs are met or unmet " +
    "rather than matters of degree, nothing is costed, and nothing here says " +
    "how the components reach each other."
};
