/* =========================================================================
   GENERATED FILE — do not edit. Source: data/pathway.json + data/projects/retail-guided.json + data/domains.json + the per-activity metadata. Rebuild with scripts/check-all.py --fix.
   -------------------------------------------------------------------------
   The guided pathway, compiled from the canonical JSON so that the page works
   when it is opened from disk. Read it as APL_PATHWAY.

   It is DATA, never state. Nothing the learner does is written here; their
   project lives in their own browser and is handled by
   components/project-store.js.

   Everything under `scenario` is fictional and belongs to one invented
   organisation. No figure in it is a measurement, and every ownership claim
   is a fact about this estate rather than a property of a product category.
   ========================================================================= */

var APL_PATHWAY = {
  "schemaVersion": 1,
  "lenses": [
    {
      "id": "context",
      "label": "Context",
      "shows": "The estate, the people outside it, and what this project is for."
    },
    {
      "id": "systems",
      "label": "Systems",
      "shows": "Systems, what each is responsible for, and what depends on what."
    },
    {
      "id": "integration",
      "label": "Integration",
      "shows": "Connections: direction, mechanism, and whether the caller waits."
    },
    {
      "id": "identity",
      "label": "Identity",
      "shows": "Zones, trust boundaries, and what protects each crossing."
    },
    {
      "id": "data",
      "label": "Data",
      "shows": "Which system is authoritative for each value, and where the copies are."
    },
    {
      "id": "runtime",
      "label": "Runtime",
      "shows": "Where each component runs, and what can reach it."
    },
    {
      "id": "reliability",
      "label": "Reliability",
      "shows": "The critical path, what degrades, and what is watched."
    }
  ],
  "stages": [
    {
      "title": "Frame the request",
      "lead": "Contoso has told you what to build. Read the evidence behind it, decide what changes the design, and write the problem down.",
      "kind": "evidence-board",
      "stateSection": "discovery",
      "lens": "context",
      "focusLab": "what-are-we-actually-solving",
      "produces": "A problem statement, the outcomes wanted, the constraints that bind, the assumptions nobody has checked, and the drivers your architecture will be judged against.",
      "id": "discovery",
      "domain": "discovery",
      "name": "Discovery and Framing",
      "shortName": "Discovery",
      "practiceQuestion": "What are we actually solving?",
      "labs": [
        {
          "slug": "what-are-we-actually-solving",
          "domain": "discovery",
          "title": "What are we actually solving?",
          "summary": "A retailer asks you to move their customer portal to microservices and Kubernetes before November. Say whether you would design from that, spend one meeting asking the client questions and watch the problem statement change, then apply the same questions to a request of your own and export a framing note.",
          "difficulty": "Foundational",
          "minutes": 20,
          "artefact": "A discovery and problem-framing note",
          "status": "published",
          "href": "../domains/discovery/activities/what-are-we-actually-solving/index.html"
        },
        {
          "slug": "which-facts-change-the-design",
          "domain": "discovery",
          "title": "Which facts change the design?",
          "summary": "A fortnight of discovery has produced nine true, well-sourced facts, and three decisions are still open. Predict how many of the nine will matter, hold each one against the three decisions, and export a triage that says which facts moved something, which moved two things at once, and which moved nothing.",
          "difficulty": "Intermediate",
          "minutes": 22,
          "artefact": "A discovery triage note",
          "status": "draft",
          "href": "../domains/discovery/activities/which-facts-change-the-design/index.html"
        },
        {
          "slug": "frame-it-when-people-disagree",
          "domain": "discovery",
          "title": "Frame it when people disagree",
          "summary": "A housing association's business case says one thing; the three people who signed it mean three different things. Say whose description you would design from, ask what you think is worth asking, watch the frame and the three positions fill in with evidence that cuts both ways, then choose which framing you would put on the wall and see what it leaves unserved.",
          "difficulty": "Advanced",
          "minutes": 30,
          "artefact": "A problem frame for a contested request",
          "status": "draft",
          "href": "../domains/discovery/activities/frame-it-when-people-disagree/index.html"
        }
      ]
    },
    {
      "title": "Decide it explicitly",
      "lead": "The request contains a solution. Turn the choice underneath it into a decision with options, a rationale and a trigger to revisit it.",
      "kind": "decision-record",
      "stateSection": "decisions",
      "lens": "context",
      "focusLab": "draw-what-you-found",
      "produces": "One or more decision records, each tied to the drivers it serves and the ones it costs.",
      "id": "decisions",
      "domain": "decisions",
      "name": "Decisions and Trade-offs",
      "shortName": "Decisions",
      "practiceQuestion": "What would you have to believe for the other option to be right?",
      "labs": [
        {
          "slug": "fact-assumption-decision-question",
          "domain": "decisions",
          "title": "Fact, assumption, decision, or question?",
          "summary": "One page of handover notes from an architect who has left, six sentences written with identical confidence, and four kinds of statement inside them. Predict how much of it is established, sort each statement, read what that filing would commit you to, and export a sorted reading you can hand back.",
          "difficulty": "Foundational",
          "minutes": 18,
          "artefact": "A sorted reading of a handover note",
          "status": "draft",
          "href": "../domains/decisions/activities/fact-assumption-decision-question/index.html"
        },
        {
          "slug": "draw-what-you-found",
          "domain": "decisions",
          "title": "Draw what you found",
          "summary": "A week of discovery notes and an empty architecture view. File each note by where its claim came from: a file somebody can open, somebody's memory, a decision nobody has built yet, or a question nobody could answer. The view draws each kind in a different notation, so the drawing shows how much of it is actually known.",
          "difficulty": "Intermediate",
          "minutes": 14,
          "artefact": "Architecture view, with its claims",
          "status": "draft",
          "href": "../domains/decisions/activities/draw-what-you-found/index.html"
        },
        {
          "slug": "make-the-trade-off-visible",
          "domain": "decisions",
          "title": "Make the trade-off visible",
          "summary": "Three defensible ways to get job information to a field engineer, four things that matter, and a ranking that moves every time you say what matters most. Weight the criteria, watch the arithmetic, answer five people who each want something different, then record a decision — and only then find out what would have to change for the runner-up to lead.",
          "difficulty": "Advanced",
          "minutes": 28,
          "artefact": "A decision record with its trade-off",
          "status": "draft",
          "href": "../domains/decisions/activities/make-the-trade-off-visible/index.html"
        }
      ]
    },
    {
      "title": "Give the work an owner",
      "lead": "Assign each business responsibility to a system, and see what stops when one of them does.",
      "kind": "responsibility-map",
      "stateSection": "systems",
      "lens": "systems",
      "focusLab": "follow-one-order",
      "produces": "A responsibility map with its gaps and overlaps, and the dependencies the acceptance path runs through.",
      "id": "systems",
      "domain": "systems",
      "name": "Systems and Landscapes",
      "shortName": "Systems",
      "practiceQuestion": "What is this system responsible for, and what stops working without it?",
      "labs": [
        {
          "slug": "follow-one-order",
          "domain": "systems",
          "title": "Follow one order",
          "summary": "Follow one customer order through the four systems that complete it. See what each system is responsible for, how it sends data to the next, and what stops when one of them does not answer.",
          "difficulty": "Foundational",
          "minutes": 10,
          "artefact": "A short technical trace note",
          "status": "draft",
          "href": "../domains/systems/activities/follow-one-order/index.html"
        },
        {
          "slug": "who-owns-the-work",
          "domain": "systems",
          "title": "Who owns the work?",
          "summary": "Six pieces of work in the Contoso Retail estate, each with three or four systems taking part in it. Predict how far responsibility is spread, choose which system should be answerable for each, and see what stops without it — including the piece of work owned by a system that stores nothing at all.",
          "difficulty": "Intermediate",
          "minutes": 20,
          "artefact": "A responsibility map",
          "status": "draft",
          "href": "../domains/systems/activities/who-owns-the-work/index.html"
        },
        {
          "slug": "redraw-the-boundary",
          "domain": "systems",
          "title": "Redraw the boundary",
          "summary": "Six proposals to move one responsibility from one system to another in the Contoso Retail estate, each put forward by somebody with a real problem. Predict how many are straightforward, work out what each move would drag along with it, and find that two of the six are not boundary problems at all.",
          "difficulty": "Advanced",
          "minutes": 26,
          "artefact": "A boundary change assessment",
          "status": "draft",
          "href": "../domains/systems/activities/redraw-the-boundary/index.html"
        }
      ]
    },
    {
      "title": "Connect the architecture",
      "lead": "Wire the systems that have to exchange something, and say what each connection does when the other end is not there.",
      "kind": "interface-board",
      "stateSection": "integration",
      "lens": "integration",
      "focusLab": "wire-them-up",
      "produces": "An interface catalogue: direction, mechanism, whether the caller waits, who owns the contract, and the behaviour on failure.",
      "id": "integration",
      "domain": "integration",
      "name": "Integration and Interfaces",
      "shortName": "Integration",
      "practiceQuestion": "What crosses this interface, and what does the receiver do when it arrives twice?",
      "labs": [
        {
          "slug": "pick-the-pipe",
          "domain": "integration",
          "title": "Pick the pipe",
          "summary": "Run six ways of moving information between two systems, from a REST call to a nightly file, and watch which system starts each exchange and whether it has to wait. Then choose a mechanism for each of six requirements.",
          "difficulty": "Foundational",
          "minutes": 20,
          "artefact": "How this interface was chosen",
          "status": "draft",
          "href": "../domains/integration/activities/pick-the-pipe/index.html"
        },
        {
          "slug": "read-the-api-contract",
          "domain": "integration",
          "title": "Read the API contract",
          "summary": "One small order API, its two operations, and the three systems that call it. Build a request field by field and read what the order service answers, match four situations to their response class, then propose six changes and see which consumers survive each one. Whether a change is breaking is a fact about the callers, not about the change.",
          "difficulty": "Intermediate",
          "minutes": 13,
          "artefact": "Reading an API contract",
          "status": "draft",
          "href": "../domains/integration/activities/read-the-api-contract/index.html"
        },
        {
          "slug": "the-message-that-arrived-twice",
          "domain": "integration",
          "title": "The message that arrived twice",
          "summary": "A sender that never hears back sends again. Hand the same PaymentConfirmed message to a receiver twice and watch a customer get charged twice; give the receiver a key it can recognise and hand it over again. Same arrivals, different ledger.",
          "difficulty": "Intermediate",
          "minutes": 12,
          "artefact": "Duplicate delivery, and what it cost",
          "status": "draft",
          "href": "../domains/integration/activities/the-message-that-arrived-twice/index.html"
        },
        {
          "slug": "wire-them-up",
          "domain": "integration",
          "title": "Wire them up",
          "summary": "Six systems, five things the business needs them to do, and one estate to wire. Choose which published interface carries each requirement, run the estate, and watch the second wire lengthen the first one's wait — then do the whole thing again on a trade you have never seen, with nothing telling you the order to work in or which interface to reach for.",
          "difficulty": "Advanced",
          "minutes": 22,
          "artefact": "Wires, and what each one costs",
          "status": "draft",
          "href": "../domains/integration/activities/wire-them-up/index.html"
        }
      ]
    },
    {
      "title": "Establish trust",
      "lead": "Put your systems in trust zones, and say what proves who is calling wherever a connection leaves one zone for another.",
      "kind": "trust-board",
      "stateSection": "identity",
      "lens": "identity",
      "focusLab": "draw-the-boundary",
      "produces": "A trust model: zones, the actors in them, and a recorded control on every crossing.",
      "id": "identity",
      "domain": "identity",
      "name": "Identity and Security",
      "shortName": "Identity",
      "practiceQuestion": "Who is making this call, and who vouches for them?",
      "labs": [
        {
          "slug": "who-are-you",
          "domain": "identity",
          "title": "Who are you, and who says so?",
          "summary": "Watch one sign-in run between a member of staff, an expenses application and an identity provider. Then break it in two different places and say which question failed: who is this, or what may they do?",
          "difficulty": "Foundational",
          "minutes": 20,
          "artefact": "A trust boundary and access map for one sign-in",
          "status": "draft",
          "href": "../domains/identity/activities/who-are-you/index.html"
        },
        {
          "slug": "the-token-that-opened-the-wrong-door",
          "domain": "identity",
          "title": "The token that opened the wrong door",
          "summary": "One invented finance API, one caller, and a token that has to pass three validation gates before the finance service is asked anything. Change the audience, issuer, expiry, scope and role one at a time, and watch where the token stops. A valid token settles whether the evidence counts, and nothing about what the caller may do.",
          "difficulty": "Intermediate",
          "minutes": 14,
          "artefact": "Validating a token, and authorising the action",
          "status": "draft",
          "href": "../domains/identity/activities/the-token-that-opened-the-wrong-door/index.html"
        },
        {
          "slug": "who-can-reach-what",
          "domain": "identity",
          "title": "Who can reach what?",
          "summary": "One invented shop estate: four zones, five machines and six firewall rules you can switch on and off. Every attempt shows three answers side by side: whether a network path exists, whether the destination permits the identity, and what actually happened. A row reading No path and Permitted at once shows why reachability and permission are two different controls.",
          "difficulty": "Intermediate",
          "minutes": 13,
          "artefact": "Reachability, identity and permission",
          "status": "draft",
          "href": "../domains/identity/activities/who-can-reach-what/index.html"
        },
        {
          "slug": "draw-the-boundary",
          "domain": "identity",
          "title": "Draw the boundary",
          "summary": "Seven parts of one estate, and a trust boundary you place yourself. Move a part across the line and the same three flows cross it in different places, so you can read what each crossing has to establish. A trust boundary is a claim about where your assumptions stop holding, not a box drawn around a diagram.",
          "difficulty": "Advanced",
          "minutes": 20,
          "artefact": "A trust boundary and its crossings",
          "status": "draft",
          "href": "../domains/identity/activities/draw-the-boundary/index.html"
        }
      ]
    },
    {
      "title": "Settle authority and copies",
      "lead": "Name the authority for each value that matters, say who may write it, and state how old a copy is allowed to be.",
      "kind": "authority-board",
      "stateSection": "data",
      "lens": "data",
      "focusLab": "who-owns-this-record",
      "produces": "A data ownership table with writers, copies and a stated freshness expectation for each value.",
      "id": "data",
      "domain": "data",
      "name": "Data and Ownership",
      "shortName": "Data",
      "practiceQuestion": "Which system is authoritative for this field, and how old is the copy you are reading?",
      "labs": [
        {
          "slug": "who-owns-this-record",
          "domain": "data",
          "title": "Who owns this record?",
          "summary": "One customer is stored in three systems and the copies disagree. Work out which system to trust for each fact, then see what a service sends when it reads the wrong one.",
          "difficulty": "Foundational",
          "minutes": 10,
          "artefact": "A short note on authoritative sources",
          "status": "draft",
          "href": "../domains/data/activities/who-owns-this-record/index.html"
        },
        {
          "slug": "same-data-four-places",
          "domain": "data",
          "title": "Same data, four places",
          "summary": "One order status, held in four places, over one working day. Move the clock and watch the copies fall behind at different rates, then choose which place each reader should read from.",
          "difficulty": "Intermediate",
          "minutes": 13,
          "artefact": "Freshness, decided from the reader",
          "status": "draft",
          "href": "../domains/data/activities/same-data-four-places/index.html"
        },
        {
          "slug": "two-writers-one-truth",
          "domain": "data",
          "title": "Two writers, one truth",
          "summary": "Six values in the Contoso Retail estate that two systems have written differently, with no mistake in any of them. Say what you think should usually happen, then work each case and find that naming the system of record settles almost none of them, that two of the six are not conflicts at all, and that keeping the later write needs an ordering the estate cannot produce.",
          "difficulty": "Advanced",
          "minutes": 26,
          "artefact": "A reconciliation note",
          "status": "draft",
          "href": "../domains/data/activities/two-writers-one-truth/index.html"
        }
      ]
    },
    {
      "title": "Place the architecture",
      "lead": "Put each component somewhere it can actually run, and check what is able to reach it.",
      "kind": "placement-board",
      "stateSection": "runtime",
      "lens": "runtime",
      "focusLab": "where-does-it-run",
      "produces": "A deployment and reachability view, with the placements that fight a driver called out.",
      "id": "runtime",
      "domain": "runtime",
      "name": "Runtime and Infrastructure",
      "shortName": "Runtime",
      "practiceQuestion": "Where does this run, and what is able to reach it?",
      "labs": [
        {
          "slug": "read-the-address",
          "domain": "runtime",
          "title": "Read the address",
          "summary": "Send one HTTPS request and watch it pass through five stages: DNS, the connection, TLS, HTTP and the application. Break each stage in turn, then use a symptom to say which stage to look at first.",
          "difficulty": "Foundational",
          "minutes": 15,
          "artefact": "Where to start when a request fails",
          "status": "draft",
          "href": "../domains/runtime/activities/read-the-address/index.html"
        },
        {
          "slug": "read-the-deployment-diagram",
          "domain": "runtime",
          "title": "Read the deployment diagram",
          "summary": "Read the deployment diagram of an invented booking system: select boxes to find where each component runs, follow connections to both ends, count the running copies, and sort out what the view shows from what it does not settle.",
          "difficulty": "Foundational",
          "minutes": 18,
          "artefact": "A reading of one deployment view",
          "status": "draft",
          "href": "../domains/runtime/activities/read-the-deployment-diagram/index.html"
        },
        {
          "slug": "where-does-it-run",
          "domain": "runtime",
          "title": "Where does it run?",
          "summary": "Four pieces of an ordering system, three runtimes to put them in, and a day of ordinary events that tests every choice. Place a nightly job in a browser tab and watch two o'clock in the morning arrive with nobody there to run it.",
          "difficulty": "Intermediate",
          "minutes": 14,
          "artefact": "Placement, argued from need",
          "status": "draft",
          "href": "../domains/runtime/activities/where-does-it-run/index.html"
        },
        {
          "slug": "design-the-deployment",
          "domain": "runtime",
          "title": "Design the deployment",
          "summary": "Six components of Contoso Retail's order capture, five runtimes to put them on, and needs that do not all fit in the same place. Predict how many components have one possible home, place all six, and read what each placement leaves unmet and who ends up operating the result.",
          "difficulty": "Advanced",
          "minutes": 26,
          "artefact": "A deployment and reachability view",
          "status": "draft",
          "href": "../domains/runtime/activities/design-the-deployment/index.html"
        }
      ]
    },
    {
      "title": "Fit the platform",
      "lead": "Decide where each requirement belongs relative to a product Contoso bought, and see what the choice costs at upgrade time.",
      "kind": "platform-board",
      "stateSection": "platforms",
      "lens": "systems",
      "focusLab": "inside-or-outside-the-platform",
      "produces": "A platform fit assessment: what is configured, what is extended, what is owned beside it, and where upgrade pressure has been accepted.",
      "id": "platforms",
      "domain": "platforms",
      "name": "Platforms and Vendors",
      "shortName": "Platforms",
      "practiceQuestion": "Does this belong inside the platform, beside it, or outside it altogether?",
      "labs": [
        {
          "slug": "read-the-platform-seam",
          "domain": "platforms",
          "title": "Read the platform seam",
          "summary": "Eight changes have already been made to a bought service management platform, and all eight work. Predict how many will survive the next release, read each one, and find out that the same visible outcome can be reached four ways with four different fates.",
          "difficulty": "Foundational",
          "minutes": 18,
          "artefact": "A platform seam reading",
          "status": "draft",
          "href": "../domains/platforms/activities/read-the-platform-seam/index.html"
        },
        {
          "slug": "fit-the-requirement",
          "domain": "platforms",
          "title": "Fit the requirement",
          "summary": "Six things the business wants, one bought service management platform, and four places each of them could go. Predict where most will land, place each one, and find out what the choice commits the organisation to at upgrade time, in who operates it, and in how hard it would be to leave.",
          "difficulty": "Intermediate",
          "minutes": 24,
          "artefact": "A platform fit assessment",
          "status": "draft",
          "href": "../domains/platforms/activities/fit-the-requirement/index.html"
        },
        {
          "slug": "inside-or-outside-the-platform",
          "domain": "platforms",
          "title": "Inside or outside the platform?",
          "summary": "Place seven requirements of an invented, bought case platform in one of three places: its own settings, a published extension point, or a service of your own outside it. Then run the vendor's next release and see which placements survive.",
          "difficulty": "Advanced",
          "minutes": 15,
          "artefact": "Inside, on an extension point, or outside",
          "status": "draft",
          "href": "../domains/platforms/activities/inside-or-outside-the-platform/index.html"
        }
      ]
    },
    {
      "title": "Stress the architecture",
      "lead": "Run failure scenarios against the architecture you have built, decide what should happen, then change the design if you do not like the answer.",
      "kind": "stress-board",
      "stateSection": "reliability",
      "lens": "reliability",
      "focusLab": "when-it-breaks-at-2am",
      "produces": "A degradation plan: what continues, what stops, what is held and caught up, and what anybody would notice.",
      "id": "reliability",
      "domain": "reliability",
      "name": "Reliability and Operations",
      "shortName": "Reliability",
      "practiceQuestion": "When this degrades rather than dies, what happens next?",
      "labs": [
        {
          "slug": "what-fails-with-it",
          "domain": "reliability",
          "title": "What fails with it?",
          "summary": "Seven systems complete one order in the Contoso Retail estate. Predict how far one system's unavailability travels, then make three of them unavailable in turn and read what the trace does — including the failure that stops nothing at all and leaves every monitoring screen green.",
          "difficulty": "Foundational",
          "minutes": 18,
          "artefact": "A blast-radius note",
          "status": "draft",
          "href": "../domains/reliability/activities/what-fails-with-it/index.html"
        },
        {
          "slug": "it-got-slow-not-broken",
          "domain": "reliability",
          "title": "It got slow, not broken",
          "summary": "One checkout request through five systems, drawn as a latency waterfall. Slow one dependency and watch the customer's wait grow, push another past its caller's timeout and watch the same request turn into an error, then diagnose three real complaints from their waterfalls alone.",
          "difficulty": "Intermediate",
          "minutes": 14,
          "artefact": "Where the time goes",
          "status": "draft",
          "href": "../domains/reliability/activities/it-got-slow-not-broken/index.html"
        },
        {
          "slug": "when-it-breaks-at-2am",
          "domain": "reliability",
          "title": "When it breaks at 2am",
          "summary": "An incident console with three panes of evidence. Start from an alert, use a metric to find the minute, a trace to find the hop, and a log to find the line that says what happened. Then work a second incident where nothing has errored at all, and a third with nothing opened for you.",
          "difficulty": "Advanced",
          "minutes": 15,
          "artefact": "Incident handoff",
          "status": "draft",
          "href": "../domains/reliability/activities/when-it-breaks-at-2am/index.html"
        }
      ]
    }
  ],
  "studio": {
    "title": "Architecture Studio",
    "lead": "Everything you have decided, in one place. Switch the lens, read the coherence review, stress it, revise it, and take the pack away.",
    "sections": [
      {
        "id": "canvas",
        "title": "The architecture"
      },
      {
        "id": "coherence",
        "title": "Coherence review"
      },
      {
        "id": "profile",
        "title": "Architecture pressure profile"
      },
      {
        "id": "evolution",
        "title": "Evolution and sequencing"
      },
      {
        "id": "pack",
        "title": "Architecture Design Pack"
      }
    ],
    "packSections": [
      {
        "id": "brief",
        "title": "Architecture brief",
        "from": "discovery.problemStatement"
      },
      {
        "id": "drivers",
        "title": "Architectural drivers",
        "from": "discovery.drivers"
      },
      {
        "id": "context",
        "title": "Context view",
        "from": "canvas.context"
      },
      {
        "id": "responsibilities",
        "title": "System responsibility map",
        "from": "systems.responsibilities"
      },
      {
        "id": "dependencies",
        "title": "Key dependencies",
        "from": "systems.dependencies"
      },
      {
        "id": "decisions",
        "title": "Architecture decisions",
        "from": "decisions"
      },
      {
        "id": "integration",
        "title": "Integration view",
        "from": "integration.interfaces"
      },
      {
        "id": "identity",
        "title": "Identity and trust model",
        "from": "identity"
      },
      {
        "id": "data",
        "title": "Data ownership and flow",
        "from": "data.authorities"
      },
      {
        "id": "runtime",
        "title": "Runtime and deployment view",
        "from": "runtime.placements"
      },
      {
        "id": "platforms",
        "title": "Platform decisions",
        "from": "platforms.placements"
      },
      {
        "id": "reliability",
        "title": "Reliability and degradation",
        "from": "reliability.responses"
      },
      {
        "id": "profile",
        "title": "Architecture pressure profile",
        "from": "derived.profile"
      },
      {
        "id": "risks",
        "title": "Risks",
        "from": "derived.risks"
      },
      {
        "id": "assumptions",
        "title": "Assumptions",
        "from": "discovery.assumptions"
      },
      {
        "id": "questions",
        "title": "Open questions",
        "from": "discovery.openQuestions"
      },
      {
        "id": "coherence",
        "title": "Coherence review",
        "from": "derived.findings"
      },
      {
        "id": "evolution",
        "title": "Evolution roadmap",
        "from": "evolution.placements"
      }
    ]
  },
  "scenario": {
    "schemaVersion": 1,
    "id": "retail-guided",
    "estate": "retail-reference",
    "title": "Order capture that keeps trading",
    "summary": "Contoso Retail loses orders whenever the warehouse system is unavailable, and has asked for a specific fix. Work out what is actually being asked for, decide it explicitly, and design the architecture that follows.",
    "request": {
      "quote": "We are losing orders every time the warehouse system goes down. Put the order service and the warehouse on one database, so an order cannot be taken unless the stock is reserved. We need it before the autumn range.",
      "speaker": "Trading Director",
      "channel": "Forwarded email, no attachments",
      "note": "A request with a solution already inside it. The solution may still be the right one; it has not yet been separated from the problem it is meant to solve."
    },
    "evidence": [
      {
        "id": "ev-lost-orders",
        "speaker": "Trading Director",
        "source": "Trading's own tally of checkout errors, kept in a spreadsheet",
        "provenance": "Counted by the trading team, never reconciled against the order service's own log. The number of customers who came back later is not known.",
        "quote": "On the days the warehouse was down last quarter we turned people away at checkout.",
        "kind": "claim",
        "changesDesign": true,
        "why": "If order capture can be separated from fulfilment, this is the thing the separation buys."
      },
      {
        "id": "ev-maintenance-window",
        "speaker": "Warehouse Operations Manager",
        "source": "Change records in Service management",
        "provenance": "Recorded changes, raised and closed by the warehouse team. As reliable as the estate gets.",
        "quote": "Warehouse management is offline every Sunday night for its own maintenance, and the building loses its line a couple of times a year.",
        "kind": "fact",
        "changesDesign": true,
        "why": "The outage is planned and regular, not rare and unforeseeable. An architecture may not treat it as an exception."
      },
      {
        "id": "ev-customers-mind-failure",
        "speaker": "Customer Services Lead",
        "source": "Contact-centre call themes, summarised by hand",
        "provenance": "One person's reading of what calls were about. No transcript sampling, no counts.",
        "quote": "Customers do not mind waiting for a despatch date. They mind being told the order failed.",
        "kind": "opinion",
        "changesDesign": true,
        "why": "It says which of two bad outcomes is worse, which is exactly what the decision turns on."
      },
      {
        "id": "ev-refund-costs",
        "speaker": "Finance Controller",
        "source": "Refund handling cost, from the finance system",
        "provenance": "A real figure in their ledger, for handling cost. Whether it applies to an order accepted-then-cancelled has not been tested.",
        "quote": "If we take orders we cannot fill, we refund them, and handling a refund costs more than the margin on the order.",
        "kind": "claim",
        "changesDesign": true,
        "why": "It is the counterweight. Accepting every order has a cost, and this is where it lands."
      },
      {
        "id": "ev-warehouse-files-only",
        "speaker": "Integration Lead",
        "source": "The warehouse vendor's interface documentation",
        "provenance": "Vendor documentation, current release. The vendor's roadmap is not public.",
        "quote": "Warehouse management exchanges files over SFTP. There is no API, and none is on the vendor's published roadmap.",
        "kind": "fact",
        "changesDesign": true,
        "why": "It removes an option. Anything requiring the warehouse to answer a call in the moment cannot be built as described."
      },
      {
        "id": "ev-assumed-realtime",
        "speaker": "Trading Director",
        "source": "Said in the meeting",
        "provenance": "Nobody has checked it, and the integration lead's answer points the other way.",
        "quote": "I assume the warehouse can tell us what is in stock as we need it.",
        "kind": "assumption",
        "changesDesign": true,
        "why": "The whole request rests on it, and it is the one statement here that another statement contradicts."
      },
      {
        "id": "ev-shared-database-scars",
        "speaker": "Chief Information Officer",
        "source": "A previous programme, recalled from memory",
        "provenance": "Institutional memory. The details are not written down anywhere that could be checked.",
        "quote": "I will not have two systems sharing one database again. We did that with finance and could not upgrade either for four years.",
        "kind": "constraint",
        "changesDesign": true,
        "why": "It is the request's own proposed solution, refused by the person who can refuse it."
      },
      {
        "id": "ev-cards-never-enter",
        "speaker": "Head of Information Security",
        "source": "The card-handling scope statement",
        "provenance": "A written, signed scope statement. Not negotiable within this project.",
        "quote": "Card details do not enter our estate. That is what the hosted payment page is for.",
        "kind": "constraint",
        "changesDesign": true,
        "why": "It fixes where a trust boundary runs before any design work begins."
      },
      {
        "id": "ev-stores-want-live",
        "speaker": "Store Operations Manager",
        "source": "Store manager forum notes",
        "provenance": "What store managers asked for. Whether the store colleague can act on it any sooner is not established.",
        "quote": "The store wants to see the order the moment the customer places it, not tomorrow morning.",
        "kind": "request",
        "changesDesign": true,
        "why": "It puts a freshness expectation on a value somebody else owns."
      },
      {
        "id": "ev-forecast-nightly",
        "speaker": "Integration Lead",
        "source": "The stock forecasting interface, as built",
        "provenance": "Observed behaviour of a system nobody maintains. Reliable because nothing has changed it in years.",
        "quote": "Stock forecasting takes one file a night. Nobody left here has changed it.",
        "kind": "fact",
        "changesDesign": false,
        "why": "It is true, it constrains forecasting, and nothing on the order-acceptance path depends on it."
      },
      {
        "id": "ev-board-pack-yesterday",
        "speaker": "Head of Reporting",
        "source": "The board pack, as circulated",
        "provenance": "The document itself. Its footer states the extract date.",
        "quote": "The board pack runs on yesterday's figures, and that has never been a problem.",
        "kind": "fact",
        "changesDesign": false,
        "why": "A freshness expectation that is already satisfied. Worth recording, and it changes no decision here."
      },
      {
        "id": "ev-autumn-date",
        "speaker": "Marketing Director",
        "source": "The trading calendar",
        "provenance": "A published internal calendar. The date is fixed by trading, not by this project.",
        "quote": "The autumn range goes live in six weeks and the date is not moving.",
        "kind": "constraint",
        "changesDesign": true,
        "why": "It is a date nobody in the project controls, which is what makes it a constraint rather than a target."
      },
      {
        "id": "ev-microservices-suggestion",
        "speaker": "Delivery Manager",
        "source": "Said in the meeting",
        "provenance": "An opinion about mechanism, offered before the problem was agreed.",
        "quote": "While we are in there we should break the order service into microservices.",
        "kind": "opinion",
        "changesDesign": false,
        "why": "It proposes a mechanism, names no outcome, and no evidence here asks for it."
      }
    ],
    "classifications": [
      {
        "id": "cls-fact",
        "label": "Fact",
        "note": "Established, and you could point at where."
      },
      {
        "id": "cls-assumption",
        "label": "Assumption",
        "note": "Being treated as settled by somebody who has not established it."
      },
      {
        "id": "cls-constraint",
        "label": "Constraint",
        "note": "Fixed outside this design. Plan around it; you cannot trade it away."
      },
      {
        "id": "cls-opinion",
        "label": "Opinion",
        "note": "A judgement. It may be the right one, and it is not evidence."
      },
      {
        "id": "cls-request",
        "label": "Request",
        "note": "Something somebody wants. Not yet an outcome and not yet a constraint."
      }
    ],
    "candidateDrivers": [
      {
        "id": "drv-capture-continues",
        "text": "Order capture continues when warehouse fulfilment is unavailable.",
        "kind": "availability",
        "evidence": [
          "ev-lost-orders",
          "ev-maintenance-window",
          "ev-customers-mind-failure"
        ]
      },
      {
        "id": "drv-no-routine-refunds",
        "text": "An accepted order does not routinely become a refund.",
        "kind": "correctness",
        "evidence": [
          "ev-refund-costs"
        ]
      },
      {
        "id": "drv-cards-outside",
        "text": "Card details never enter the estate.",
        "kind": "security",
        "evidence": [
          "ev-cards-never-enter"
        ]
      },
      {
        "id": "drv-no-shared-database",
        "text": "No two systems share one database.",
        "kind": "changeability",
        "evidence": [
          "ev-shared-database-scars"
        ]
      },
      {
        "id": "drv-store-sees-order",
        "text": "A store can see an order within minutes of it being placed.",
        "kind": "freshness",
        "evidence": [
          "ev-stores-want-live"
        ]
      },
      {
        "id": "drv-live-before-autumn",
        "text": "Whatever is built is live before the autumn range.",
        "kind": "schedule",
        "evidence": [
          "ev-autumn-date"
        ]
      },
      {
        "id": "drv-microservices",
        "text": "The order service is split into microservices.",
        "kind": "mechanism",
        "evidence": [
          "ev-microservices-suggestion"
        ],
        "note": "A mechanism, not a driver. It names no outcome, so nothing can be judged against it. Offered here because a request usually contains one."
      }
    ],
    "candidateOutcomes": [
      {
        "id": "out-no-order-refused",
        "text": "A customer who wants to order is never told the order failed.",
        "evidence": [
          "ev-lost-orders",
          "ev-customers-mind-failure"
        ]
      },
      {
        "id": "out-promise-honest",
        "text": "What the customer is promised at checkout is what happens.",
        "evidence": [
          "ev-refund-costs",
          "ev-customers-mind-failure"
        ]
      },
      {
        "id": "out-store-acts-same-day",
        "text": "A store can act on an order the day it is placed.",
        "evidence": [
          "ev-stores-want-live"
        ]
      },
      {
        "id": "out-warehouse-window-invisible",
        "text": "The Sunday maintenance window is invisible to customers.",
        "evidence": [
          "ev-maintenance-window"
        ]
      }
    ],
    "candidateConstraints": [
      {
        "id": "con-warehouse-file-only",
        "text": "Warehouse management can only be integrated by file exchange.",
        "evidence": [
          "ev-warehouse-files-only"
        ]
      },
      {
        "id": "con-no-shared-database",
        "text": "Two systems may not share one database.",
        "evidence": [
          "ev-shared-database-scars"
        ]
      },
      {
        "id": "con-cards-external",
        "text": "Card details are handled outside the estate.",
        "evidence": [
          "ev-cards-never-enter"
        ]
      },
      {
        "id": "con-autumn-date",
        "text": "Six weeks to the autumn range, and the date is fixed.",
        "evidence": [
          "ev-autumn-date"
        ]
      },
      {
        "id": "con-forecast-nightly",
        "text": "Stock forecasting accepts one file a night and cannot be changed.",
        "evidence": [
          "ev-forecast-nightly"
        ]
      }
    ],
    "candidateAssumptions": [
      {
        "id": "asm-realtime-stock",
        "text": "The warehouse can report a stock position on demand.",
        "evidence": [
          "ev-assumed-realtime"
        ],
        "contradictedBy": "con-warehouse-file-only"
      },
      {
        "id": "asm-refund-applies",
        "text": "The recorded refund handling cost applies to an order cancelled before despatch.",
        "evidence": [
          "ev-refund-costs"
        ]
      },
      {
        "id": "asm-customers-return",
        "text": "Customers turned away at checkout do not come back later.",
        "evidence": [
          "ev-lost-orders"
        ]
      }
    ],
    "candidateQuestions": [
      {
        "id": "oq-fail-rate",
        "text": "Of orders accepted without a stock check, how many would actually fail?",
        "evidence": [
          "ev-refund-costs",
          "ev-lost-orders"
        ]
      },
      {
        "id": "oq-stock-age",
        "text": "How old is the stock position the website already shows?",
        "evidence": [
          "ev-warehouse-files-only",
          "ev-assumed-realtime"
        ]
      },
      {
        "id": "oq-store-latency",
        "text": "How quickly can a store colleague actually act on a new order?",
        "evidence": [
          "ev-stores-want-live"
        ]
      },
      {
        "id": "oq-window-length",
        "text": "How long is the Sunday window, and could it move?",
        "evidence": [
          "ev-maintenance-window"
        ]
      }
    ],
    "decisionQuestions": [
      {
        "id": "dq-order-acceptance",
        "stage": "decisions",
        "question": "Should accepting a customer order depend on warehouse fulfilment being available?",
        "note": "A question about outcome rather than mechanism. How it would be built is a later question, and settling that first is how the mechanism ends up choosing the outcome.",
        "relatedDrivers": [
          "drv-capture-continues",
          "drv-no-routine-refunds"
        ],
        "options": [
          {
            "id": "opt-require-warehouse",
            "label": "Require warehouse confirmation before the order is accepted",
            "gives": "What the customer is told at checkout is backed by a real stock position.",
            "costs": "Order capture stops whenever the warehouse does, including every Sunday night.",
            "supports": [
              "drv-no-routine-refunds"
            ],
            "opposes": [
              "drv-capture-continues"
            ]
          },
          {
            "id": "opt-accept-independently",
            "label": "Accept the order, then fulfil it",
            "gives": "Order capture survives a warehouse outage, planned or not.",
            "costs": "Some accepted orders will need a delay or a refund, and somebody has to handle those.",
            "supports": [
              "drv-capture-continues"
            ],
            "opposes": [
              "drv-no-routine-refunds"
            ]
          },
          {
            "id": "opt-accept-against-held-position",
            "label": "Accept against a stock position the order service already holds",
            "gives": "Capture survives the outage, and the exposure is bounded by how old the held position is.",
            "costs": "A copy of somebody else's data now exists, and its freshness becomes an architectural concern.",
            "supports": [
              "drv-capture-continues",
              "drv-no-routine-refunds"
            ],
            "opposes": []
          }
        ],
        "revisitTriggers": [
          "The warehouse vendor publishes an interface that answers in the moment.",
          "The rate of accepted orders that cannot be filled rises above what refunds can absorb.",
          "The Sunday maintenance window is removed.",
          "Stock is held in more than one location."
        ]
      },
      {
        "id": "dq-shared-database",
        "stage": "decisions",
        "question": "Should the order service and warehouse management share one database?",
        "note": "The request asked for this by name. Recording it as a decision is the point: an option refused for a stated reason is a decision, and an option nobody wrote down is a rumour.",
        "relatedDrivers": [
          "drv-no-shared-database",
          "drv-live-before-autumn"
        ],
        "options": [
          {
            "id": "opt-share-database",
            "label": "Share one database",
            "gives": "One place holds both the order and the stock reservation, so they cannot disagree.",
            "costs": "Neither system can be upgraded or replaced without the other, and the estate has been here before.",
            "supports": [],
            "opposes": [
              "drv-no-shared-database"
            ]
          },
          {
            "id": "opt-separate-stores",
            "label": "Keep separate stores and exchange data between them",
            "gives": "Either system can change without the other, which is what the constraint asks for.",
            "costs": "The two can now disagree, and something has to say for how long that is acceptable.",
            "supports": [
              "drv-no-shared-database"
            ],
            "opposes": []
          }
        ],
        "revisitTriggers": [
          "The two systems are replaced by one product.",
          "The cost of reconciling them exceeds the cost of coupling them."
        ]
      },
      {
        "id": "dq-stock-position-source",
        "stage": "data",
        "question": "Where does the stock position shown at checkout come from?",
        "note": "Offered at the Data stage rather than the Decisions stage, because it is only answerable once authority and copies have been separated.",
        "relatedDrivers": [
          "drv-no-routine-refunds"
        ],
        "options": [
          {
            "id": "opt-stock-from-warehouse",
            "label": "Read it from warehouse management at checkout",
            "gives": "The freshest position the estate has.",
            "costs": "Checkout now waits on a system that only exchanges files.",
            "supports": [],
            "opposes": [
              "drv-capture-continues"
            ]
          },
          {
            "id": "opt-stock-from-copy",
            "label": "Read a copy held by the order service",
            "gives": "Checkout does not wait on the warehouse.",
            "costs": "The copy has an age, and somebody has to state how old is too old.",
            "supports": [
              "drv-capture-continues"
            ],
            "opposes": []
          },
          {
            "id": "opt-stock-not-shown",
            "label": "Do not show a stock position at all",
            "gives": "Nothing can be wrong, because nothing is claimed.",
            "costs": "The customer finds out after ordering, which is the outcome Customer Services described.",
            "supports": [],
            "opposes": [
              "drv-no-routine-refunds"
            ]
          }
        ],
        "revisitTriggers": [
          "The held copy's age stops being measurable.",
          "Stock moves between locations faster than the copy is refreshed."
        ]
      },
      {
        "id": "dq-store-visibility",
        "stage": "integration",
        "question": "How does a store find out that an order has been placed?",
        "relatedDrivers": [
          "drv-store-sees-order"
        ],
        "options": [
          {
            "id": "opt-store-polls",
            "label": "The store view asks the order service when a colleague opens it",
            "gives": "No new interface, and the store sees the current position.",
            "costs": "Load lands on the order service at whatever rate stores open the view.",
            "supports": [
              "drv-store-sees-order"
            ],
            "opposes": []
          },
          {
            "id": "opt-store-event",
            "label": "The order service publishes an event the store view consumes",
            "gives": "The store view holds what it needs without asking.",
            "costs": "Another copy, and another thing that can fall behind unnoticed.",
            "supports": [
              "drv-store-sees-order"
            ],
            "opposes": []
          },
          {
            "id": "opt-store-nightly",
            "label": "The store list is refreshed with the nightly file",
            "gives": "Nothing new to build or operate.",
            "costs": "A store cannot act on an order the day it was placed.",
            "supports": [],
            "opposes": [
              "drv-store-sees-order"
            ]
          }
        ],
        "revisitTriggers": [
          "Store colleagues start acting on orders within the hour.",
          "The event stream falls behind without anybody noticing."
        ]
      }
    ],
    "capabilities": [
      {
        "id": "cap-accept-order",
        "name": "Accepting a customer order",
        "candidates": [
          "sys-web",
          "sys-orders",
          "sys-warehouse"
        ],
        "estateAuthority": "sys-orders",
        "estateNote": "The order service owns the order in this estate. The website owns only the basket before checkout."
      },
      {
        "id": "cap-order-status",
        "name": "Deciding an order's status",
        "candidates": [
          "sys-orders",
          "sys-warehouse",
          "sys-erp",
          "sys-crm"
        ],
        "estateAuthority": "sys-orders",
        "estateNote": "The order service is the only system that may change an order's status. Everything else reads it."
      },
      {
        "id": "cap-stock-position",
        "name": "Knowing where stock is",
        "candidates": [
          "sys-warehouse",
          "sys-erp",
          "sys-orders"
        ],
        "estateAuthority": "sys-warehouse",
        "estateNote": "Warehouse management owns stock location and despatch."
      },
      {
        "id": "cap-reserve-stock",
        "name": "Reserving stock against an order",
        "candidates": [
          "sys-warehouse",
          "sys-orders",
          "sys-erp"
        ],
        "estateAuthority": null,
        "estateNote": "The estate does not say. Nothing in Contoso reserves stock today, which is why the request exists."
      },
      {
        "id": "cap-take-payment",
        "name": "Taking payment",
        "candidates": [
          "sys-pay",
          "sys-web",
          "sys-orders"
        ],
        "estateAuthority": "sys-pay",
        "estateNote": "The payment provider owns the payment and the card details, and sits outside the estate entirely."
      },
      {
        "id": "cap-tell-customer",
        "name": "Telling the customer what is happening",
        "candidates": [
          "sys-notify",
          "sys-crm",
          "sys-web"
        ],
        "estateAuthority": "sys-notify",
        "estateNote": "The notification service sends, and owns nothing. What it says is only as current as what it read."
      },
      {
        "id": "cap-customer-contact",
        "name": "Knowing how to contact the customer",
        "candidates": [
          "sys-crm",
          "sys-erp",
          "sys-web"
        ],
        "estateAuthority": "sys-crm",
        "estateNote": "The customer platform is authoritative for contact details and consent in this estate. Finance holds a separate billing record that is reconciled, not shared."
      },
      {
        "id": "cap-invoice",
        "name": "Raising the invoice",
        "candidates": [
          "sys-erp",
          "sys-orders",
          "sys-crm"
        ],
        "estateAuthority": "sys-erp",
        "estateNote": "Finance and inventory owns the invoice and the ledger."
      }
    ],
    "dependencies": [
      {
        "id": "dep-web-orders",
        "from": "sys-web",
        "to": "sys-orders",
        "note": "Checkout hands the basket to the order service."
      },
      {
        "id": "dep-web-pay",
        "from": "sys-web",
        "to": "sys-pay",
        "note": "The customer is redirected to the hosted payment page."
      },
      {
        "id": "dep-orders-db",
        "from": "sys-orders",
        "to": "sys-db",
        "note": "The order service keeps its state here."
      },
      {
        "id": "dep-orders-ipaas",
        "from": "sys-orders",
        "to": "sys-ipaas",
        "note": "Order events are published to the integration platform."
      },
      {
        "id": "dep-ipaas-warehouse",
        "from": "sys-ipaas",
        "to": "sys-warehouse",
        "note": "Orders to fulfil are dropped as files."
      },
      {
        "id": "dep-ipaas-erp",
        "from": "sys-ipaas",
        "to": "sys-erp",
        "note": "Confirmed orders reach finance overnight."
      },
      {
        "id": "dep-notify-crm",
        "from": "sys-notify",
        "to": "sys-crm",
        "note": "The notification service reads contact details it does not own."
      },
      {
        "id": "dep-notify-orders",
        "from": "sys-notify",
        "to": "sys-orders",
        "note": "It reads the status it reports."
      },
      {
        "id": "dep-bi-db",
        "from": "sys-warehouse-bi",
        "to": "sys-db",
        "note": "Reporting captures changes from the operational database."
      },
      {
        "id": "dep-legacy-ipaas",
        "from": "sys-legacy",
        "to": "sys-ipaas",
        "note": "Stock forecasting is fed one file a night."
      }
    ],
    "values": [
      {
        "id": "val-order-status",
        "name": "Order status",
        "capability": "cap-order-status",
        "estateAuthority": "sys-orders",
        "freshnessSensitive": true,
        "readers": [
          "sys-notify",
          "sys-crm",
          "sys-warehouse-bi",
          "sys-web"
        ],
        "note": "A customer reading a status expects the current one."
      },
      {
        "id": "val-stock-position",
        "name": "Stock position",
        "capability": "cap-stock-position",
        "estateAuthority": "sys-warehouse",
        "freshnessSensitive": true,
        "readers": [
          "sys-web",
          "sys-orders",
          "sys-legacy"
        ],
        "note": "Shown at checkout, and the request turns on how old it is."
      },
      {
        "id": "val-customer-contact",
        "name": "Customer contact details",
        "capability": "cap-customer-contact",
        "estateAuthority": "sys-crm",
        "freshnessSensitive": false,
        "readers": [
          "sys-notify",
          "sys-erp"
        ],
        "note": "Wrong for a while is inconvenient. Wrong at the moment of sending is a message to the wrong person."
      },
      {
        "id": "val-invoice",
        "name": "The invoice",
        "capability": "cap-invoice",
        "estateAuthority": "sys-erp",
        "freshnessSensitive": false,
        "readers": [
          "sys-crm",
          "sys-warehouse-bi"
        ]
      },
      {
        "id": "val-reorder-forecast",
        "name": "The reorder forecast",
        "estateAuthority": "sys-legacy",
        "freshnessSensitive": false,
        "readers": [
          "sys-erp",
          "sys-warehouse-bi"
        ],
        "note": "A day old by construction, and nobody has ever needed it fresher."
      }
    ],
    "freshnessLevels": [
      {
        "id": "fresh-immediate",
        "label": "Current when read",
        "note": "The reader gets the authority's value, not a copy of it."
      },
      {
        "id": "fresh-minutes",
        "label": "Minutes behind",
        "note": "A copy kept close behind by events or polling."
      },
      {
        "id": "fresh-overnight",
        "label": "A day behind",
        "note": "Refreshed by a scheduled extract."
      },
      {
        "id": "fresh-unstated",
        "label": "Not stated",
        "note": "Nobody has said. This is the answer that causes arguments during an incident."
      }
    ],
    "actors": [
      {
        "id": "act-customer",
        "name": "A customer",
        "zone": "zone-customer",
        "identitySource": "The website's own sign-in",
        "note": "Customer identity is separate from staff identity in this estate."
      },
      {
        "id": "act-store-colleague",
        "name": "A store colleague",
        "zone": "zone-contoso",
        "identitySource": "The identity provider"
      },
      {
        "id": "act-warehouse-job",
        "name": "The file exchange job",
        "zone": "zone-contoso",
        "identitySource": "A service principal in the identity provider"
      },
      {
        "id": "act-support-engineer",
        "name": "A support engineer",
        "zone": "zone-contoso",
        "identitySource": "The identity provider"
      },
      {
        "id": "act-payment-webhook",
        "name": "The payment provider's webhook",
        "zone": "zone-external",
        "identitySource": "A shared secret held by the provider"
      }
    ],
    "zones": [
      {
        "id": "zone-customer",
        "name": "The customer's device",
        "kind": "untrusted",
        "note": "Nothing here can be trusted, including anything the page appears to enforce."
      },
      {
        "id": "zone-contoso",
        "name": "Contoso's own network",
        "kind": "internal"
      },
      {
        "id": "zone-vendor",
        "name": "A vendor's service, under contract",
        "kind": "contracted",
        "note": "Not Contoso's network, and not a stranger's either. Whose identities apply is a question rather than an assumption."
      },
      {
        "id": "zone-external",
        "name": "Outside the organisation",
        "kind": "external"
      }
    ],
    "estateZones": {
      "sys-web": "zone-contoso",
      "sys-orders": "zone-contoso",
      "sys-db": "zone-contoso",
      "sys-notify": "zone-contoso",
      "sys-warehouse": "zone-contoso",
      "sys-legacy": "zone-contoso",
      "sys-erp": "zone-contoso",
      "sys-crm": "zone-vendor",
      "sys-idp": "zone-vendor",
      "sys-itsm": "zone-vendor",
      "sys-ipaas": "zone-vendor",
      "sys-warehouse-bi": "zone-vendor",
      "sys-pay": "zone-external"
    },
    "failureBehaviours": [
      {
        "id": "on-wait",
        "label": "Wait, and fail if it does not answer",
        "holds": false,
        "note": "The caller's own work stops with it."
      },
      {
        "id": "on-hold",
        "label": "Hold the work and catch up later",
        "holds": true,
        "note": "Somebody has to decide how long is too long, and what happens then."
      },
      {
        "id": "on-skip",
        "label": "Carry on without it",
        "holds": true,
        "note": "Only honest where the work is genuinely optional."
      },
      {
        "id": "on-fallback",
        "label": "Use a fallback",
        "holds": true,
        "note": "A fallback is a second thing to build, operate and test."
      }
    ],
    "interactionStyles": [
      {
        "id": "sync",
        "label": "The caller waits for an answer",
        "note": "Whatever the receiver's availability is, the caller has now inherited it."
      },
      {
        "id": "async",
        "label": "The caller hands it over and continues",
        "note": "The work still has to happen; the caller is no longer waiting for it."
      },
      {
        "id": "batch",
        "label": "An exchange of files on a schedule",
        "note": "Nothing is current, and nothing waits."
      }
    ],
    "controls": [
      {
        "id": "ctl-none",
        "label": "Nothing recorded",
        "protects": false
      },
      {
        "id": "ctl-network",
        "label": "Network reachability only",
        "protects": false,
        "note": "A firewall rule says who may connect. It says nothing about who is calling."
      },
      {
        "id": "ctl-token",
        "label": "A token the receiver validates",
        "protects": true
      },
      {
        "id": "ctl-mtls",
        "label": "Mutual certificates",
        "protects": true
      },
      {
        "id": "ctl-signed-payload",
        "label": "A signature on the payload",
        "protects": true
      },
      {
        "id": "ctl-shared-secret",
        "label": "A shared secret in the request",
        "protects": true,
        "note": "Proves the sender knew a secret. It does not expire and it cannot be scoped."
      }
    ],
    "components": [
      {
        "id": "cmp-order-api",
        "name": "Order acceptance endpoint",
        "system": "sys-orders",
        "needs": {
          "reachableFrom": "zone-customer",
          "withoutUserSession": false,
          "mustRemainAvailable": true
        },
        "note": "The customer's checkout calls it. If it is unreachable there is no order."
      },
      {
        "id": "cmp-status-view",
        "name": "Store order view",
        "system": "sys-orders",
        "needs": {
          "reachableFrom": "zone-contoso",
          "withoutUserSession": false,
          "mustRemainAvailable": false
        }
      },
      {
        "id": "cmp-file-exchange",
        "name": "Warehouse file exchange job",
        "system": "sys-ipaas",
        "needs": {
          "reachableFrom": null,
          "withoutUserSession": true,
          "mustRemainAvailable": false
        },
        "note": "Runs on a schedule, including at night, with nobody signed in."
      },
      {
        "id": "cmp-notification-worker",
        "name": "Notification worker",
        "system": "sys-notify",
        "needs": {
          "reachableFrom": null,
          "withoutUserSession": true,
          "mustRemainAvailable": false
        }
      },
      {
        "id": "cmp-stock-refresh",
        "name": "Stock position refresh",
        "system": "sys-orders",
        "needs": {
          "reachableFrom": null,
          "withoutUserSession": true,
          "mustRemainAvailable": false
        },
        "note": "Whatever keeps the held stock position current."
      }
    ],
    "runtimes": [
      {
        "id": "rt-browser",
        "name": "The customer's browser",
        "zone": "zone-customer",
        "needsUserSession": true,
        "ephemeral": true,
        "singleLocation": false
      },
      {
        "id": "rt-web-farm",
        "name": "Web servers behind the load balancer",
        "zone": "zone-contoso",
        "needsUserSession": false,
        "ephemeral": false,
        "singleLocation": false,
        "reaches": [
          "zone-customer",
          "zone-contoso"
        ]
      },
      {
        "id": "rt-single-vm",
        "name": "One virtual machine in the data centre",
        "zone": "zone-contoso",
        "needsUserSession": false,
        "ephemeral": false,
        "singleLocation": true,
        "reaches": [
          "zone-contoso"
        ]
      },
      {
        "id": "rt-container-pool",
        "name": "A container pool across two locations",
        "zone": "zone-contoso",
        "needsUserSession": false,
        "ephemeral": false,
        "singleLocation": false,
        "reaches": [
          "zone-customer",
          "zone-contoso"
        ]
      },
      {
        "id": "rt-scheduled-host",
        "name": "The scheduled job host",
        "zone": "zone-contoso",
        "needsUserSession": false,
        "ephemeral": false,
        "singleLocation": true,
        "reaches": [
          "zone-contoso"
        ]
      },
      {
        "id": "rt-warehouse-server",
        "name": "The server in the warehouse building",
        "zone": "zone-contoso",
        "needsUserSession": false,
        "ephemeral": false,
        "singleLocation": true,
        "reaches": [
          "zone-contoso"
        ]
      },
      {
        "id": "rt-vendor-managed",
        "name": "Inside the vendor's own service",
        "zone": "zone-vendor",
        "needsUserSession": false,
        "ephemeral": false,
        "singleLocation": false,
        "reaches": [
          "zone-vendor",
          "zone-contoso"
        ]
      }
    ],
    "platform": {
      "system": "sys-crm",
      "name": "Customer platform",
      "note": "A bought product with a published extension model. What that model covers is a fact about the product; where a requirement belongs is a judgement about this estate.",
      "seams": [
        {
          "id": "seam-config",
          "label": "Configure it inside the platform",
          "note": "Supported by the product, survives an upgrade, owned by whoever administers it."
        },
        {
          "id": "seam-extension",
          "label": "Build on the platform's published extension model",
          "note": "Supported, versioned by the vendor, and only as stable as the model itself."
        },
        {
          "id": "seam-beside",
          "label": "Build a service beside the platform that you own",
          "note": "You own the code and the running of it. The platform stays standard."
        },
        {
          "id": "seam-outside",
          "label": "Put it outside the platform altogether",
          "note": "Somewhere else entirely — another system, or another vendor."
        }
      ],
      "requirements": [
        {
          "id": "preq-consent",
          "text": "Record the marketing consent a customer gives at checkout.",
          "beyondSeam": [],
          "note": "The platform owns consent in this estate and has a field for it."
        },
        {
          "id": "preq-case-routing",
          "text": "Route a delivery complaint to the store that despatched it.",
          "beyondSeam": [],
          "note": "Case routing is what the platform's extension model is for."
        },
        {
          "id": "preq-order-history",
          "text": "Show the customer's last five orders to an agent.",
          "beyondSeam": [],
          "note": "The orders are owned elsewhere. Where this belongs depends on whether the platform should hold a copy."
        },
        {
          "id": "preq-pricing-rules",
          "text": "Apply Contoso's own trade pricing rules inside the platform's quote screen.",
          "beyondSeam": [
            "seam-config",
            "seam-extension"
          ],
          "beyondReason": "The quote screen's pricing behaviour is not part of the platform's published extension model. Changing it means editing what the vendor ships.",
          "note": "This is the one that generates upgrade pressure."
        },
        {
          "id": "preq-bulk-send",
          "text": "Send the autumn campaign to every consenting customer.",
          "beyondSeam": [],
          "note": "Sending at volume is a different job from owning consent."
        }
      ]
    },
    "failureScenarios": [
      {
        "id": "fs-warehouse-down",
        "name": "Warehouse management is unavailable",
        "touches": [
          "sys-warehouse"
        ],
        "prompt": "It is Sunday night. The warehouse is in its maintenance window and a customer is at checkout."
      },
      {
        "id": "fs-payment-slow",
        "name": "The payment provider is slow, not down",
        "touches": [
          "sys-pay"
        ],
        "prompt": "The hosted payment page still answers, but takes far longer than usual. Nothing has failed."
      },
      {
        "id": "fs-ipaas-down",
        "name": "The integration platform is unavailable",
        "touches": [
          "sys-ipaas"
        ],
        "prompt": "The platform that owns no data is down, so everything that routes through it stops at once."
      },
      {
        "id": "fs-one-location-lost",
        "name": "One runtime location is lost",
        "touches": [],
        "prompt": "A power event takes out one of Contoso's two locations."
      },
      {
        "id": "fs-duplicate-delivery",
        "name": "A message is delivered twice",
        "touches": [
          "sys-ipaas",
          "sys-orders"
        ],
        "prompt": "The same order event arrives at a receiver a second time."
      },
      {
        "id": "fs-reporting-late",
        "name": "The reporting extract did not run",
        "touches": [
          "sys-warehouse-bi"
        ],
        "prompt": "Nobody notices until the board pack is due."
      }
    ],
    "responseOptions": [
      {
        "id": "resp-continues",
        "label": "Continues normally"
      },
      {
        "id": "resp-degrades",
        "label": "Continues, with something missing"
      },
      {
        "id": "resp-queues",
        "label": "Holds the work and catches up"
      },
      {
        "id": "resp-stops",
        "label": "Stops"
      },
      {
        "id": "resp-unknown",
        "label": "Nobody has said"
      }
    ],
    "changeTemplates": [
      {
        "id": "chg-resolve-ownership",
        "label": "Give one system authority for the value two can write",
        "fromFinding": "two-writers-one-value"
      },
      {
        "id": "chg-protect-crossing",
        "label": "Establish identity on the crossing that has none",
        "fromFinding": "unprotected-crossing"
      },
      {
        "id": "chg-replace-sync",
        "label": "Replace the synchronous dependency on the acceptance path",
        "fromFinding": "driver-vs-sync-dependency"
      },
      {
        "id": "chg-move-responsibility",
        "label": "Move the responsibility to the system that has the authority",
        "fromFinding": "authority-vs-responsibility"
      },
      {
        "id": "chg-state-freshness",
        "label": "State how old the copy may be",
        "fromFinding": "freshness-unstated"
      },
      {
        "id": "chg-move-off-single-location",
        "label": "Move the capability off a single location",
        "fromFinding": "availability-vs-single-location"
      },
      {
        "id": "chg-bring-inside-seam",
        "label": "Bring the customisation back inside the platform's published seam",
        "fromFinding": "platform-beyond-seam"
      },
      {
        "id": "chg-plan-degradation",
        "label": "Decide what the failure scenario should do",
        "fromFinding": "degradation-unplanned"
      },
      {
        "id": "chg-move-off-session-runtime",
        "label": "Move the unattended work off a runtime that needs a session",
        "fromFinding": "placement-needs-session"
      },
      {
        "id": "chg-record-rationale",
        "label": "Record why the decision was made and what would reopen it",
        "fromFinding": "decision-missing-rationale"
      },
      {
        "id": "chg-retire-old-interface",
        "label": "Retire the interface the new path replaces",
        "fromFinding": null,
        "requires": "chg-replace-sync",
        "note": "Always offered. It is the one whose sequence can go wrong."
      }
    ],
    "waves": [
      {
        "id": "wave-now",
        "label": "Now",
        "note": "Started before anything else depends on it."
      },
      {
        "id": "wave-next",
        "label": "Next",
        "note": "Once the work in Now has landed."
      },
      {
        "id": "wave-later",
        "label": "Later",
        "note": "Worth doing, and nothing is waiting on it."
      },
      {
        "id": "wave-revisit",
        "label": "Revisit",
        "note": "Not a change yet. A decision to look at again, with a trigger."
      }
    ],
    "layout": {
      "columns": 4,
      "cells": {
        "sys-web": [
          0,
          0
        ],
        "sys-orders": [
          1,
          0
        ],
        "sys-pay": [
          2,
          0
        ],
        "sys-crm": [
          3,
          0
        ],
        "sys-db": [
          0,
          1
        ],
        "sys-ipaas": [
          1,
          1
        ],
        "sys-warehouse": [
          2,
          1
        ],
        "sys-erp": [
          3,
          1
        ],
        "sys-notify": [
          0,
          2
        ],
        "sys-idp": [
          1,
          2
        ],
        "sys-legacy": [
          2,
          2
        ],
        "sys-warehouse-bi": [
          3,
          2
        ],
        "sys-itsm": [
          0,
          3
        ]
      }
    }
  },
  "estate": {
    "id": "retail-reference",
    "name": "Contoso Retail",
    "summary": "A mid-sized retailer selling online and through a small number of stores. Enough systems to be realistic, few enough to hold in your head.",
    "ownsNote": "Authoritative in this estate. Another organisation running the same products may distribute ownership differently.",
    "systems": [
      {
        "id": "sys-web",
        "name": "Customer website",
        "category": "Bespoke web application",
        "sourcing": "bespoke",
        "vendorExample": null,
        "owns": [
          "the basket before checkout"
        ],
        "consumes": [
          "product catalogue",
          "customer identity"
        ],
        "interfaces": [
          "HTTPS to the order service",
          "redirect to the payment provider"
        ],
        "note": "Written in-house. Holds nothing durable: a basket that is never checked out is lost, and that is deliberate."
      },
      {
        "id": "sys-orders",
        "name": "Order service",
        "category": "Bespoke application",
        "sourcing": "bespoke",
        "vendorExample": null,
        "owns": [
          "the order",
          "order status"
        ],
        "consumes": [
          "customer record",
          "stock position",
          "payment result"
        ],
        "interfaces": [
          "REST API",
          "publishes order events to the integration platform"
        ],
        "note": "The only system that may change an order's status. Everything else reads it."
      },
      {
        "id": "sys-crm",
        "name": "Customer platform",
        "category": "CRM",
        "sourcing": "vendor SaaS",
        "vendorExample": "Microsoft Dynamics 365; Salesforce is the same category",
        "owns": [
          "customer contact details",
          "consent and marketing preferences",
          "cases"
        ],
        "consumes": [
          "order history"
        ],
        "interfaces": [
          "vendor REST API",
          "webhooks on record change"
        ],
        "note": "Authoritative for who the customer is and how they may be contacted — in this estate. It is not authoritative for what they bought."
      },
      {
        "id": "sys-erp",
        "name": "Finance and inventory",
        "category": "ERP",
        "sourcing": "COTS, self-hosted",
        "vendorExample": "SAP; Dynamics 365 Finance is the same category",
        "owns": [
          "the invoice",
          "the general ledger",
          "supplier records"
        ],
        "consumes": [
          "confirmed orders",
          "stock movements"
        ],
        "interfaces": [
          "nightly batch export",
          "vendor API for invoice retrieval"
        ],
        "note": "Also holds a customer record, for billing. It is not the same record as the CRM's, and the two are reconciled rather than shared."
      },
      {
        "id": "sys-idp",
        "name": "Identity provider",
        "category": "Identity provider",
        "sourcing": "vendor SaaS",
        "vendorExample": "Microsoft Entra ID; Okta is the same category",
        "owns": [
          "staff accounts",
          "group membership",
          "service principals"
        ],
        "consumes": [],
        "interfaces": [
          "OpenID Connect",
          "SAML for older applications"
        ],
        "note": "Owns staff identity. Customer identity is separate and lives with the website's own sign-in."
      },
      {
        "id": "sys-itsm",
        "name": "Service management",
        "category": "ITSM",
        "sourcing": "vendor SaaS",
        "vendorExample": "ServiceNow",
        "owns": [
          "incidents",
          "changes",
          "the configuration item list"
        ],
        "consumes": [
          "staff identity",
          "system health alerts"
        ],
        "interfaces": [
          "vendor REST API",
          "inbound email"
        ],
        "note": "Owns how work on systems is tracked. It does not own the systems, and its configuration item list is a description that can be wrong."
      },
      {
        "id": "sys-ipaas",
        "name": "Integration platform",
        "category": "iPaaS",
        "sourcing": "vendor SaaS",
        "vendorExample": null,
        "owns": [
          "nothing of its own"
        ],
        "consumes": [
          "everything it routes"
        ],
        "interfaces": [
          "connectors to each system",
          "a message queue",
          "scheduled file transfers"
        ],
        "note": "Owns no business data. That is the point of it, and also why an outage here is felt everywhere at once."
      },
      {
        "id": "sys-db",
        "name": "Operational database",
        "category": "Relational database",
        "sourcing": "self-hosted",
        "vendorExample": "SQL Server; PostgreSQL is the same category",
        "owns": [
          "storage for the order service"
        ],
        "consumes": [],
        "interfaces": [
          "private network only, reachable from the order service"
        ],
        "note": "Not a system in its own right so much as where one system keeps its state. Drawn separately because its availability and backup are separate questions."
      },
      {
        "id": "sys-pay",
        "name": "Payment provider",
        "category": "External service",
        "sourcing": "external third party",
        "vendorExample": null,
        "owns": [
          "the payment",
          "card details"
        ],
        "consumes": [
          "an amount and a reference"
        ],
        "interfaces": [
          "hosted payment page",
          "webhook on settlement"
        ],
        "note": "Outside the organisation entirely. Card details deliberately never enter this estate."
      },
      {
        "id": "sys-warehouse",
        "name": "Warehouse management",
        "category": "COTS",
        "sourcing": "COTS, self-hosted",
        "vendorExample": null,
        "owns": [
          "stock location",
          "picking and despatch"
        ],
        "consumes": [
          "orders to fulfil"
        ],
        "interfaces": [
          "file drop over SFTP",
          "status file returned"
        ],
        "note": "Runs in the warehouse building. Exchanges files rather than calls, which is why fulfilment is not immediate."
      },
      {
        "id": "sys-legacy",
        "name": "Stock forecasting",
        "category": "Legacy application",
        "sourcing": "bespoke, unmaintained",
        "vendorExample": null,
        "owns": [
          "the reorder forecast"
        ],
        "consumes": [
          "a nightly extract of stock movements"
        ],
        "interfaces": [
          "overnight file only"
        ],
        "note": "Nobody left has changed it. It accepts a file once a night and that constraint shapes anything that depends on it."
      },
      {
        "id": "sys-warehouse-bi",
        "name": "Reporting",
        "category": "Data warehouse and BI",
        "sourcing": "vendor SaaS",
        "vendorExample": "Power BI over a cloud warehouse; the category is the same everywhere",
        "owns": [
          "copies, and nothing original"
        ],
        "consumes": [
          "extracts from most other systems"
        ],
        "interfaces": [
          "scheduled extracts",
          "change data capture from the operational database"
        ],
        "note": "Every figure here is a copy of a fact owned somewhere else, and is as old as its last extract."
      },
      {
        "id": "sys-notify",
        "name": "Notification service",
        "category": "Bespoke application",
        "sourcing": "bespoke",
        "vendorExample": null,
        "owns": [
          "nothing at all"
        ],
        "consumes": [
          "customer contact details",
          "order status"
        ],
        "interfaces": [
          "email and SMS delivery",
          "reads the details it sends from another system"
        ],
        "note": "Sends messages to customers and stores none of what it sends. Whatever it puts in a message is only as current as the source it read it from."
      }
    ]
  },
  "difficultyMeaning": {
    "Foundational": "start here; nothing earlier is assumed",
    "Intermediate": "builds on a Foundational activity in the same domain",
    "Advanced": "brings several ideas together on one case"
  }
};
