/* =========================================================================
   Who owns the work? — learner copy and responsibility data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. See scripts/check-copy.py.

   THE SUBJECT is responsibility, not data. Who owns this record? asks which
   system holds the true value of a field. This asks which system is
   ANSWERABLE for a piece of work that several systems take part in — a
   different question with a different answer, and one that only shows itself
   during an incident.

   THE DISTINCTION THE ACTIVITY EXISTS FOR
     Taking part is not the same as being answerable. Six systems touch an
     order; one decides its status. Four systems hold a customer's address;
     one is asked when they disagree. A system that owns no data at all can
     still be answerable for work — the notification service is the case that
     makes it obvious, and it is deliberately last.

   THE ESTATE IS SHARED. Every system here is Contoso Retail, embedded by
   scripts/build-estates.py, so a learner who met these systems in Follow one
   order meets the same ones again. Everything in this file is a fact about
   THAT estate and about nothing else: another organisation running the same
   products may divide the same work differently, and the activity says so
   wherever it makes an ownership claim.

   WHAT THIS MUST NOT TEACH: which system holds the true value of a field
   (Data and Ownership), how the systems exchange anything (Integration), or
   what an incident process looks like (Reliability). It names who is
   answerable and what stops without them, and stops there.
   ========================================================================= */

/* The systems this activity uses. Names and categories resolve against
   APL_ESTATE in estate.js, which is generated from
   data/estates/retail-reference.json. */
var SYSTEMS = [
  { id: "sys-web" },
  { id: "sys-orders" },
  { id: "sys-pay" },
  { id: "sys-crm" },
  { id: "sys-erp" },
  { id: "sys-warehouse" },
  { id: "sys-notify" }
];

var COPY = {

  title: "Who owns the work?",

  lead:
    "Six systems take part in one order. For each piece of the work, one of " +
    "them has to be answerable.",

  estateNote:
    "Contoso Retail, the same estate as the other activities in this domain.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell taking part in work from being answerable for it;",
      "name the one system that decides when several disagree;",
      "say what stops when a system is unavailable, and what carries on;",
      "recognise that a system owning no data can still own work."
    ]
  },

  gate: {
    legend:
      "Six pieces of work, seven systems. Before you look, how many systems " +
      "do you expect to be answerable for something?",
    options: [
      { value: "one", label: "One or two — the order service does most of it" },
      { value: "three", label: "Three or four" },
      { value: "five", label: "Five or more — responsibility is spread" }
    ],
    error: "Choose one to open the estate.",
    submit: "Record my answer and open the estate",
    readback: function (label) { return "You said: " + label; },
    note:
      "Kept, not marked. It is here so that the shape of the answer is " +
      "something you compare against rather than something you are handed."
  },

  brief: {
    title: "The work, and the systems that touch it",
    body: [
      "One customer order passes through seven systems. Each of them does " +
      "something, and doing something is not the same as being answerable " +
      "for it.",
      "For each piece of work below you are shown every system that takes " +
      "part and what it does. Choose the one that should be answerable."
    ]
  },

  workspaceLead:
    "Answerable means: this system decides, and when something goes wrong " +
    "with this work, this is the team that gets the call.",

  progress: function (step, total) {
    return "Piece of work " + step + " of " + total + ".";
  },

  takesPartTitle: "What each system does towards it",
  takesPartNone: "Plays no part in this work",
  chooseLegend: "Which system should be answerable?",
  continueLabel: "Next piece of work",
  finishLabel: "See the responsibility map",
  resetMessage: "The estate is closed again and your own answer is cleared.",

  mapTitle: "Your responsibility map",
  mapEmpty: "Nothing assigned yet. Each choice appears here as you make it.",

  /* --- the six pieces of work --------------------------------------------
     Inside COPY because most of what is in them is prose a learner reads —
     what each system does, why one of them is answerable, what stops without
     it. scripts/check-scenario.py reads this file as scenario type
     `attribute-authority` wherever the ids live, and proves that no system is
     answerable for work it does not take part in, that every id resolves, and
     that responsibility is genuinely split. An estate where one system were
     answerable for everything would still build, and would teach the opposite
     of the point.

     `value` is what that system DOES towards the work. `value: null` means it
     plays no part at all, which is different from playing a small one and is
     drawn differently. */

  attributes: [
    {
      id: "attr-accept",
      name: "Accepting a customer order",
      authoritative: "sys-orders",
      reason:
        "It creates the order and is the only system that can say the order " +
        "exists.",
      stops:
        "No order can be accepted. The website can still show a basket, and " +
        "nothing the customer does with it becomes an order.",
      values: [
        { system: "sys-web", value: "Collects the basket and shows the confirmation" },
        { system: "sys-orders", value: "Creates the order and records it" },
        { system: "sys-pay", value: "Takes the money for it" },
        { system: "sys-warehouse", value: null }
      ]
    },
    {
      id: "attr-status",
      name: "Deciding an order's status",
      authoritative: "sys-orders",
      reason:
        "It is the only system that may change a status. Everything else " +
        "reports into it or reads from it.",
      stops:
        "Nothing can move an order forward. The warehouse can still pick and " +
        "despatch; nobody outside it can find out that it did.",
      values: [
        { system: "sys-orders", value: "Sets the status" },
        { system: "sys-warehouse", value: "Reports that picking is done" },
        { system: "sys-crm", value: "Shows the status to an agent" },
        { system: "sys-erp", value: null }
      ]
    },
    {
      id: "attr-stock",
      name: "Knowing where stock is",
      authoritative: "sys-warehouse",
      reason:
        "It is where the stock physically is, and the only system that finds " +
        "out when a shelf turns out to be empty.",
      stops:
        "Nobody can find out what is really on a shelf. Two other systems will " +
        "carry on showing a figure, and neither of them will know it is wrong.",
      values: [
        { system: "sys-warehouse", value: "Holds where each item is" },
        { system: "sys-erp", value: "Holds a stock value for the ledger" },
        { system: "sys-orders", value: "Holds a position it was last told" },
        { system: "sys-web", value: null }
      ]
    },
    {
      id: "attr-payment",
      name: "Taking payment",
      authoritative: "sys-pay",
      reason:
        "It takes the money and holds the card details, and it is outside the " +
        "organisation entirely.",
      stops:
        "No payment can be taken. Whether an order can still be accepted " +
        "depends on a decision nobody in this activity has made yet.",
      values: [
        { system: "sys-pay", value: "Takes the payment and holds the card" },
        { system: "sys-web", value: "Sends the customer to the payment page" },
        { system: "sys-orders", value: "Records that payment succeeded" },
        { system: "sys-crm", value: null }
      ]
    },
    {
      id: "attr-contact",
      name: "Knowing how to contact the customer",
      authoritative: "sys-crm",
      reason:
        "It is where a change of address is made, and where consent to " +
        "contact somebody is recorded.",
      stops:
        "Nothing can be changed or checked. Messages already in flight will " +
        "still go out, to whatever address the sender last read.",
      values: [
        { system: "sys-crm", value: "Holds the contact details and consent" },
        { system: "sys-erp", value: "Holds a separate record, for billing" },
        { system: "sys-web", value: "Collected an address at checkout" },
        { system: "sys-notify", value: "Reads an address to send to" }
      ]
    },
    {
      /* Last, and the point of the activity. A system that owns nothing at all
         is answerable for something. */
      id: "attr-telling",
      name: "Telling the customer what is happening",
      authoritative: "sys-notify",
      reason:
        "It is the system that sends, and the only one that can say whether a " +
        "customer was told.",
      stops:
        "Nobody is told anything. Every order still progresses exactly as " +
        "before, and the first the customer hears is when it arrives.",
      values: [
        { system: "sys-notify", value: "Sends the email or the message" },
        { system: "sys-orders", value: "Provides the status being reported" },
        { system: "sys-crm", value: "Provides the address it is sent to" },
        { system: "sys-warehouse", value: null }
      ]
    }
  ],

  /* --- the order they are worked in --------------------------------------
     Declared rather than implied by the order of ATTRIBUTES, so
     scripts/check-scenario.py can prove that every piece of work defined is
     one the learner actually meets — an unexamined responsibility would
     appear in the artefact and never on screen.

     The first two carry a hint. The last four do not: this is Intermediate,
     and withdrawing the support is what the level means. */

  states: [
    {
      attribute: "attr-accept",
      hint:
        "Three systems take part. Ask which one could say the order exists " +
        "if the other two were asked."
    },
    {
      attribute: "attr-status",
      hint:
        "One of these reports what it did. Reporting is not deciding."
    },
    { attribute: "attr-stock" },
    { attribute: "attr-payment" },
    { attribute: "attr-contact" },
    { attribute: "attr-telling" }
  ],

  /* --- what a choice produces ------------------------------------------
     Never a mark. The estate's answer is stated as a fact about Contoso,
     and what the learner chose is followed through to what it would mean. */

  onEstate: {
    cue: "That is how Contoso settled it",
    lead: function (name) { return name + " is answerable here."; }
  },

  onOther: {
    cue: "Not how Contoso settled it, and worth following through",
    lead: function (chosen, actual) {
      return "You chose " + chosen + ". In this estate it is " + actual + ".";
    },
    body: [
      "That is a fact about Contoso rather than a rule. Moving a " +
      "responsibility is a legitimate decision, and it is a decision rather " +
      "than a correction.",
      "What it would cost is the part worth writing down: the system you " +
      "chose would have to be able to decide, and the one that does it today " +
      "would have to stop."
    ]
  },

  stopsLabel: "What stops if the answerable system is unavailable",

  ownsNothingCue: "A system that owns nothing owns this work",
  ownsNothingBody: [
    "The notification service stores nothing at all. It reads a status from " +
    "one system and an address from another, and sends a message.",
    "It is still the only system that can say whether the customer was told, " +
    "which is what makes it answerable. Owning data and owning work are two " +
    "different things, and an estate that conflates them ends up with " +
    "nobody answerable for anything that has no database."
  ],

  debrief: {
    title: "What the map shows",
    sections: [
      {
        heading: "Taking part is not being answerable",
        body: [
          "Every piece of work on this map involves three or four systems. " +
          "One of them decides.",
          "The question that separates them is not which does the most. It " +
          "is which one is asked when the others disagree, and which team " +
          "the call goes to at two in the morning."
        ]
      },
      {
        heading: "Responsibility is spread, and that is normal",
        body: [
          "Five different systems are answerable for something. An estate " +
          "where one system owned everything would not be simpler; it would " +
          "be one system doing six jobs badly, and every change to any of " +
          "them would be a change to all.",
          "What matters is that each piece has exactly one answer, not that " +
          "the answers are the same."
        ]
      },
      {
        heading: "What stops is a different list every time",
        body: [
          "The order service being unavailable stops orders being accepted " +
          "and leaves the warehouse picking. The notification service being " +
          "unavailable stops nothing at all except the customer finding out.",
          "That difference is the beginning of a resilience conversation, and " +
          "it is worth having before anybody decides what to make redundant."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Every answer here is a fact about Contoso Retail and about nothing " +
        "else. Another organisation running the same products may divide " +
        "the same work differently, and be right to.",
        "Nothing here says how the systems exchange anything. Which system " +
        "tells which, and what happens when the message does not arrive, is " +
        "Integration and Interfaces.",
        "Nothing here says which system holds the true value of a field. " +
        "That is a related and different question, and it is Data and " +
        "Ownership.",
        "\"What stops\" is stated at the level of the work, not of a " +
        "timeout, a retry or a queue. Those belong to Reliability and " +
        "Operations.",
        "Six pieces of work is not an estate. A real responsibility map has " +
        "the awkward ones on it: the work two teams both claim, and the work " +
        "nobody does."
      ]
    }
  },

  announce: {
    opened: "Estate open. Six pieces of work, one at a time.",
    assigned: function (work, system) { return work + ": " + system + "."; },
    finished: "All six assigned. The map and your note are below."
  },

  artefactTitle: "Take this away",
  artefactLeadPending: "Ready once all six pieces of work have an owner.",
  artefactLead:
    "A responsibility map: each piece of work, the system you made " +
    "answerable, the systems that take part, and what stops without the " +
    "answerable one.",
  artefactNotReady:
    "Assign all six pieces of work first. The map records your assignments, " +
    "not the estate's.",
  artefactHeading: "Responsibility map — Contoso Retail",
  artefactTableHead: "| Work | Answerable | Also takes part | What stops without it |",
  artefactPrediction: function (label) {
    return "Before looking, I expected: " + label.toLowerCase() + ".";
  },
  artefactNextTitle: "What to do with it",
  artefactNext: [
    "Any row with two candidates is an argument waiting for an incident.",
    "Any row whose answerable system owns no data is worth checking twice.",
    "The what-stops column is where a resilience conversation starts."
  ],
  artefactNote:
    "A responsibility map for one fictional estate, produced in one " +
    "twenty-minute exercise. Every ownership statement in it is a fact about " +
    "Contoso Retail and not a property of any product category."
};
