/* =========================================================================
   Two writers, one truth — learner copy and case data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is what happens after two systems have both written the same
   value. Who owns this record? teaches that one system should be
   authoritative. Same data, four places teaches how old a copy is. This is
   the case those two do not cover: both writes were legitimate, both are in
   the system, they disagree, and "system of record" is not an answer because
   the record disagrees with itself.

   WHAT MAKES IT ADVANCED
     * Six divergences, each with a reconciliation strategy that is
       defensible and one or two that are also defensible for different
       reasons.
     * The consequences are business consequences, not technical ones: what
       the customer is told, what the ledger says, who has to be phoned.
     * Nothing is scaffolded and no strategy is ever the answer twice for the
       same reason.
     * It assumes authority, copies and freshness. It does not re-teach them.

   THE FIVE STRATEGIES are deliberately not a menu of algorithms. Last write
   wins is the one everybody reaches for and is included so that its cost can
   be shown; the other four are the ones that are usually right and are
   usually more work.

   ORDERING. Two of the cases turn on the fact that "last" is not a fact the
   estate holds: clocks disagree, and the order things were WRITTEN is not
   the order they HAPPENED. That is the single hardest idea in the activity
   and it is deliberately not in the first two cases.

   THE ESTATE is Contoso Retail. Every ownership statement is a fact about it
   and about nothing else.
   ========================================================================= */

/* Both are the argument: every strategy is practised, and no single strategy
   wins every case — an activity where one always did would teach a rule
   rather than a judgement. */
var SCENARIO_RULES = {
  minDistinctFits: 4,
  exerciseAllPatterns: true
};

var COPY = {

  title: "Two writers, one truth",

  lead:
    "Two systems wrote the same value. Both writes were legitimate. They " +
    "disagree, and somebody has to decide what is true.",

  scenarioBadge: "Contoso Retail — a fictional estate, invented divergences",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "choose a reconciliation strategy from what the value means, not from " +
      "what is easiest to implement;",
      "explain why last write wins needs an order the estate may not have;",
      "recognise a divergence that should be prevented rather than resolved;",
      "say what a wrong reconciliation costs, in the terms the business uses."
    ]
  },

  gate: {
    legend:
      "Two systems have written different values for the same thing. Before " +
      "you look at any of them, what should usually happen?",
    options: [
      { value: "latest", label: "Keep the most recent write" },
      { value: "owner", label: "Keep whatever the system of record says" },
      { value: "depends", label: "It depends on what the value means" }
    ],
    error: "Choose one to open the ledger.",
    submit: "Record my answer and open the ledger",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. The third answer is the one this activity argues " +
      "for, and it is worthless without the six cases underneath it."
  },

  brief: {
    title: "Six disagreements",
    body: [
      "Every case below is a value that two systems in Contoso Retail have " +
      "written differently. Nobody made a mistake: each write was made by a " +
      "system doing its job, with the information it had.",
      "Naming an owner does not settle any of them. In four of the six the " +
      "owner is not in dispute, and the owner's own record is one of the two " +
      "that disagree.",
      "For each case, choose how the disagreement should be resolved."
    ]
  },

  workspaceLead:
    "Read what each system wrote and why. Then choose a strategy — and the " +
    "question is what the value MEANS, not which write arrived second.",

  progress: function (step, total) {
    return "Divergence " + step + " of " + total + ".";
  },

  chooseLegend: "How should this be resolved?",
  sourceLabel: "The two writes",
  continueLabel: "Next divergence",
  finishLabel: "See what the six have in common",
  resetMessage: "The ledger is clear again and your own answer is cleared.",

  patterns: [
    {
      id: "pat-last-write",
      name: "Keep the later write",
      what: "Whichever was written second is the value.",
      forWhat:
        "Cheap, automatic, and it needs an order the estate can actually " +
        "establish — which is the part that is usually missing."
    },
    {
      id: "pat-authority",
      name: "Keep the authority's value",
      what: "One system decides, and the other write is discarded.",
      forWhat:
        "Right when one system genuinely knows and the other was guessing. " +
        "Useless when the authority is one of the two disagreeing."
    },
    {
      id: "pat-merge",
      name: "Keep both, and combine them",
      what: "The two writes are not competing; they are parts of one answer.",
      forWhat:
        "Values that add up, accumulate or attach to different parts of the " +
        "same thing."
    },
    {
      id: "pat-human",
      name: "Stop, and ask somebody",
      what: "The system records the conflict and a person decides.",
      forWhat:
        "Where getting it wrong costs more than the delay, and where a " +
        "person has information the estate does not."
    },
    {
      id: "pat-prevent",
      name: "Stop it happening again",
      what: "The divergence should not have been possible, and resolving it " +
        "is not the fix.",
      forWhat:
        "Where two systems are both allowed to write something only one of " +
        "them should."
    }
  ],

  requirements: [

    {
      id: "req-address",
      statement:
        "The customer platform holds a new address a customer gave the " +
        "contact centre on Tuesday. The website holds a different address " +
        "the customer typed at checkout on Wednesday. Both are for the same " +
        "customer.",
      source: "Contact centre note; checkout record",
      choices: ["pat-merge", "pat-authority", "pat-last-write", "pat-human"],
      fits: ["pat-authority"],
      onFit: {
        cue: "The authority decides, and this is what that is for",
        body: [
          "The customer platform is authoritative for contact details in " +
          "this estate. The website collected an address in order to deliver " +
          "one order; it was never claiming to update the customer's record.",
          "The two writes are not competing versions of the same claim. One " +
          "is a customer's address and the other is a delivery address for " +
          "one order, and treating them as the same thing is the underlying " +
          "error.",
          "Naming the authority resolves this because the authority is not " +
          "one of the two in dispute. In four of the remaining five it is."
        ]
      },
      onMiss: {
        "pat-last-write": {
          cue: "Later, and about something else",
          body: [
            "Wednesday is after Tuesday, and the Wednesday write was a " +
            "delivery address for one order.",
            "Taking it would silently change where every future letter goes, " +
            "because the customer had something delivered to their office " +
            "once."
          ]
        },
        "pat-merge": {
          cue: "Nothing to combine",
          body: [
            "Two addresses do not add up. What they do is answer two " +
            "different questions, which is a reason to keep both in " +
            "different places rather than to merge them."
          ]
        },
        "pat-human": {
          cue: "It would work, at a cost",
          body: [
            "Asking somebody would produce the right answer and would happen " +
            "on every order delivered anywhere other than home.",
            "Reserve a person for the cases the estate genuinely cannot " +
            "decide. This is not one."
          ]
        }
      }
    },

    {
      id: "req-stock-count",
      statement:
        "Warehouse management says there are four of an item on the shelf, " +
        "from this morning's count. Finance and inventory says six, from the " +
        "goods-in receipt. Neither has been wrong before.",
      source: "Physical count; goods received note",
      choices: ["pat-last-write", "pat-human", "pat-authority", "pat-merge"],
      fits: ["pat-authority", "pat-human"],
      onFit: {
        cue: "Two answers, and the second is what the first cannot tell you",
        body: [
          "The authority: warehouse management is authoritative for where " +
          "stock is, and a physical count beats a receipt. Take four.",
          "A person: two of six items are missing, and that is not a data " +
          "problem. Somebody has to find out whether they were stolen, " +
          "misplaced or never delivered, and the answer changes what the " +
          "right number is.",
          "Both are correct and they are not alternatives. Reconcile to four " +
          "so the estate is consistent, and raise the discrepancy so " +
          "somebody looks. An estate that only does the first quietly " +
          "absorbs its own losses."
        ]
      },
      onMiss: {
        "pat-last-write": {
          cue: "The order tells you nothing",
          body: [
            "The count is more recent than the receipt, and being more recent " +
            "is not why it is right.",
            "If the receipt had been keyed in this afternoon it would be " +
            "later, and it would still be a claim about a delivery rather " +
            "than about a shelf."
          ]
        },
        "pat-merge": {
          cue: "They do not add up",
          body: [
            "Four and six are two claims about one quantity, not two parts " +
            "of it. Ten is not a possible answer."
          ]
        }
      }
    },

    {
      id: "req-order-lines",
      statement:
        "An order shows two items added by the customer on the website, and " +
        "one item added by an agent taking a phone call about the same " +
        "order. The order service received both updates.",
      source: "Website basket update; agent order amendment",
      choices: ["pat-authority", "pat-merge", "pat-prevent", "pat-last-write"],
      fits: ["pat-merge"],
      onFit: {
        cue: "They are parts of one answer",
        body: [
          "Nothing is in dispute. The customer added two items and the agent " +
          "added a third, and the order has three items on it.",
          "This is the case where the word conflict is doing damage. Two " +
          "writes to the same order are not necessarily two claims about the " +
          "same value, and a strategy that picks one of them loses an item " +
          "somebody paid for.",
          "The test is whether the two writes contradict each other. Here " +
          "they do not; they accumulate."
        ]
      },
      onMiss: {
        "pat-last-write": {
          cue: "It would lose two items",
          body: [
            "Taking the later write means the order has one item on it, and " +
            "the customer receives a third of what they ordered.",
            "This is the most expensive thing on the board, and it is what " +
            "an automatic strategy does when nobody has asked whether the " +
            "writes actually compete."
          ]
        },
        "pat-authority": {
          cue: "Both writes came through the authority",
          body: [
            "The order service is authoritative for the order, and it " +
            "received both updates. Naming it settles nothing.",
            "That is the situation four of these six cases are in."
          ]
        },
        "pat-prevent": {
          cue: "Nothing here should be prevented",
          body: [
            "A customer and an agent both adding to an order is ordinary and " +
            "useful.",
            "Preventing it would be solving a problem the estate does not " +
            "have by removing something it needs."
          ]
        }
      }
    },

    {
      id: "req-status-race",
      statement:
        "The order service shows Despatched, set when the warehouse's status " +
        "file arrived. It also shows Cancelled, set when the customer " +
        "cancelled online. The two arrived within a minute of each other and " +
        "the servers' clocks differ by a few seconds.",
      source: "Warehouse status file; customer cancellation",
      choices: ["pat-merge", "pat-last-write", "pat-human", "pat-authority"],
      fits: ["pat-human"],
      onFit: {
        cue: "The estate cannot tell you what happened first",
        body: [
          "Two clocks a few seconds apart, and two events a minute apart. " +
          "The order the writes ARRIVED is not the order the events " +
          "HAPPENED, and nothing in the estate records the second.",
          "The physical question — has the parcel left the building? — is " +
          "the one that decides, and no system holds the answer. Somebody in " +
          "the warehouse does.",
          "Getting this wrong means either despatching a cancelled order or " +
          "refunding one that is already on a van. Both are worth a phone " +
          "call."
        ]
      },
      onMiss: {
        "pat-last-write": {
          cue: "There is no reliable later",
          body: [
            "This is the case that shows what last write wins actually " +
            "needs: a total order over the writes that everybody agrees on.",
            "Two servers whose clocks differ by seconds cannot give you one, " +
            "and events a minute apart are well inside the error."
          ]
        },
        "pat-authority": {
          cue: "The authority holds both",
          body: [
            "The order service is the only system that may set a status, and " +
            "it set both of these.",
            "An authority resolves a disagreement between systems. It cannot " +
            "resolve a disagreement inside itself."
          ]
        },
        "pat-merge": {
          cue: "An order cannot be both",
          body: [
            "Despatched and Cancelled are mutually exclusive. There is " +
            "nothing to combine."
          ]
        }
      }
    },

    {
      id: "req-consent",
      statement:
        "The customer platform records marketing consent as withdrawn, from " +
        "an unsubscribe link. The website records it as given, from a " +
        "checkout tick box the customer used afterwards.",
      source: "Unsubscribe link; checkout preference",
      choices: ["pat-prevent", "pat-last-write", "pat-merge", "pat-human"],
      fits: ["pat-prevent", "pat-human"],
      onFit: {
        cue: "This one should not have been possible",
        body: [
          "Two systems are both allowed to write consent. Only one of them " +
          "is authoritative for it, and until that is true this will happen " +
          "again next week with a different customer.",
          "Resolving this instance is not the fix. The fix is that the " +
          "checkout tick box writes to the customer platform rather than " +
          "keeping its own answer.",
          "Meanwhile somebody has to decide about this customer, and consent " +
          "is not a value to guess at: the safe reading is the more " +
          "restrictive one, and somebody should confirm it."
        ]
      },
      onMiss: {
        "pat-last-write": {
          cue: "It is later, and that is not the risk you are carrying",
          body: [
            "The checkout tick is later. Taking it means marketing a " +
            "customer who pressed unsubscribe, on the strength of a tick box " +
            "they may not have noticed.",
            "For most values later is a reasonable default. For consent the " +
            "cost of being wrong is not symmetrical, and a default that " +
            "ignores that is the wrong default."
          ]
        },
        "pat-authority": {
          cue: "It settles the instance and not the cause",
          body: [
            "The customer platform is authoritative for consent, so taking " +
            "its value is defensible.",
            "It also means accepting that a second system will keep writing " +
            "a value it does not own, and that you will discard that write " +
            "every time. That is a decision to record, not a resolution."
          ]
        },
        "pat-merge": {
          cue: "Consent does not combine",
          body: [
            "Given and withdrawn are not two parts of an answer."
          ]
        }
      }
    },

    {
      id: "req-invoice-total",
      statement:
        "Finance and inventory shows an invoice total that includes a " +
        "manual credit an accountant applied. The order service shows a " +
        "total recalculated from the order lines, which does not.",
      source: "Manual credit note; order recalculation",
      choices: ["pat-human", "pat-last-write", "pat-authority", "pat-prevent"],
      fits: ["pat-authority", "pat-prevent"],
      onFit: {
        cue: "The authority is clear, and something is still wrong",
        body: [
          "Finance is authoritative for the invoice. Its total stands, and " +
          "the accountant's credit is a deliberate act by somebody entitled " +
          "to make it.",
          "It should also not have been possible for the order service to " +
          "overwrite it. Recalculating a total from order lines is correct " +
          "behaviour for a system that owns orders and wrong behaviour for a " +
          "value it does not own.",
          "Both readings are right. One says what this invoice is; the other " +
          "says why you will be here again."
        ]
      },
      onMiss: {
        "pat-last-write": {
          cue: "It would discard the credit",
          body: [
            "The recalculation is later. Taking it removes a credit an " +
            "accountant applied on purpose, and the customer is billed for " +
            "money somebody agreed to waive.",
            "It is also the case that would be discovered by a complaint " +
            "rather than by a check."
          ]
        },
        "pat-merge": {
          cue: "Two totals do not add up",
          body: [
            "They are two claims about one amount. Adding them produces a " +
            "number that is not either of them."
          ]
        },
        "pat-human": {
          cue: "There is a person, and they have already decided",
          body: [
            "The accountant made the call when they applied the credit. " +
            "Asking somebody again treats a deliberate act as an accident.",
            "Save the interruption for the cases where nobody has decided " +
            "yet."
          ]
        }
      }
    }
  ],

  debrief: {
    title: "What the six have in common",
    sections: [
      {
        heading: "The owner was not in dispute, and it did not help",
        body: [
          "In four of the six cases the authoritative system is obvious and " +
          "is one of the two that disagree, or received both writes itself.",
          "\"System of record\" answers the question of who should write a " +
          "value. It does not answer what to do once two writes have already " +
          "landed, and treating it as though it does is how a divergence " +
          "gets closed without being understood."
        ]
      },
      {
        heading: "Later is not a fact this estate holds",
        body: [
          "Two of the six turn on ordering, and in neither of them can the " +
          "estate establish it. Clocks differ; the order writes ARRIVE is " +
          "not the order events HAPPEN; and the gap that matters is often " +
          "smaller than the error.",
          "Keep the later write is a perfectly good strategy where an order " +
          "genuinely exists. Reaching for it because it is automatic, in an " +
          "estate that cannot produce one, is guessing with a mechanism."
        ]
      },
      {
        heading: "Two of them were not conflicts",
        body: [
          "Two items and one item on the same order accumulate. A customer's " +
          "address and a delivery address answer different questions.",
          "Before choosing a strategy, ask whether the two writes actually " +
          "contradict each other. A strategy applied to writes that do not " +
          "compete is how an order loses two of its three items."
        ]
      },
      {
        heading: "One of them should have been prevented",
        body: [
          "Two systems both writing consent is not a case to resolve. It is " +
          "a case to stop, and every resolution until then is somebody " +
          "discarding a legitimate write by hand.",
          "The consistent thing in this domain is not which strategy wins. " +
          "It is that the answer comes from what the value means and what " +
          "being wrong about it costs."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Nothing here is a distributed systems result. There are no vector " +
        "clocks, no consensus and no formal consistency model, and the six " +
        "cases are chosen to be decidable by reading rather than by " +
        "algorithm.",
        "Every case has exactly two writes. Real divergences arrive three " +
        "and four at a time, and some of them are still arriving while you " +
        "are reconciling.",
        "The cost of being wrong is described and never quantified. In " +
        "practice the choice between asking a person and deciding " +
        "automatically is usually made on volume, and no volumes appear here.",
        "Contoso Retail is invented and every divergence in it is made up. " +
        "The ownership claims are facts about this estate and about no " +
        "product category.",
        "Preventing a divergence is named as a strategy and not designed. " +
        "How a second system stops being able to write something is " +
        "Integration and Interfaces, and what it costs to change is Systems " +
        "and Landscapes."
      ]
    }
  },

  announce: {
    opened: "The ledger is open. Six divergences, one at a time.",
    filed: function (cue) { return cue + "."; },
    finished:
      "All six resolved. What they have in common is below, and your note is " +
      "ready."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once you have resolved all six divergences.",
  artefactLead:
    "A reconciliation note: each divergence, the strategy you chose, and any " +
    "second strategy the activity also accepts. Yours, from your own choices.",
  artefactNotReady:
    "Resolve all six divergences first. The note records what you chose.",
  artefactHeading: "Reconciliation note — Contoso Retail",
  artefactTableHead: "| Divergence | Strategy | Also defensible |",
  artefactPrediction: function (label) {
    return "Before reading them, I would have said: " + label.toLowerCase() + ".";
  },
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "Anything resolved by keeping the later write needs an order you can defend.",
    "Anything that should be prevented needs a change, not a resolution.",
    "Anything that needs a person needs somebody to be told, and a queue to wait in."
  ],
  sortedEmpty: "Nothing resolved yet. Each divergence appears here as you resolve it.",
  artefactNote:
    "Six invented divergences in one fictional estate, resolved in one " +
    "twenty-five-minute exercise. Every case has exactly two writes and none " +
    "of them is quantified, which is not what a real reconciliation looks " +
    "like."
};
