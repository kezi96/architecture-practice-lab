/* =========================================================================
   Who owns this record? — learner copy and flow data
   -------------------------------------------------------------------------
   Every learner-facing sentence in this activity is in COPY. Read it top to
   bottom and you have read everything a learner is ever shown.

   THE TEACHING MODEL is Guided Technical Apprenticeship, defined in
   docs/interactive-learning-standard.md: orient, pre-teach only what the next
   step needs, show one worked example, let the learner do one, withdraw the
   support, show the consequence, recap. Seven states, learner-paced.

   SEVEN, NOT EIGHT. Follow one order needs a separate state to name the
   dependency, because the learner meets that idea once. Here the principle —
   authority is held attribute by attribute — is only worth stating after it
   has been felt TWICE, so it is the resolution of the second practice rather
   than a state of its own. Copying the eight-state shape would have added a
   state with nothing in it.

   THREE TERMS TAUGHT, AND ONE QUALIFIED: duplicated data, authoritative
   source and attribute-level authority are taught. "System of record" is
   named twice — in the principle and in the recap — and only ever to say what
   it does NOT mean. It is in the recap because a learner will meet the phrase
   elsewhere within a week and should meet the qualification first.

   CHOICES ARE LISTED IN THE TABLE'S COLUMN ORDER, in every state, so their
   position means the same thing every time and never correlates with which
   one is authoritative. Ordering them any other way invites a learner to
   answer from position rather than from responsibility.

   EVERY CLAIM IS SCOPED TO THIS ESTATE. The facts below come from
   data/estates/retail-reference.json — the `owns` list of each system — and
   not from what a CRM or an ERP is generally for. No sentence here may say
   that a CRM owns the customer. The whole activity exists to take that
   sentence apart.

   WHAT THIS ACTIVITY MUST NOT TEACH: master data management, golden records,
   deduplication or matching, data quality scoring, CDC and replication
   mechanics, eventual consistency, data contracts, governance roles,
   stewardship, GDPR. Every one is a later activity. It must also not teach
   the business process behind any value: an address differs because a copy is
   older, never because someone was supposed to do something and did not.

   AND IT MUST NOT TEACH MAJORITY VOTING. Two of the three systems hold the
   same stale email in the worked example, and the authoritative source is the
   one that disagrees with both. That is deliberate: a learner who leaves here
   believing that the value most systems agree on is the right one has learned
   something actively false.
   ========================================================================= */

/* The systems this activity compares. Three of the estate's twelve, chosen
   because their `owns` lists divide one customer between them. Ids resolve
   against APL_ESTATE in estate.js. */
var SYSTEMS = [
  { id: "sys-crm" },
  { id: "sys-orders" },
  { id: "sys-warehouse-bi" }
];

/* One entity. The activity never compares two. */
var ENTITY = {
  name: "Maya Patel",
  description: "a customer of this estate"
};

/* The facts under comparison, and which system is authoritative for each.
   `value: null` means the system does not store the fact at all — which is
   different from storing a copy of it, and is shown differently.

   scripts/check-scenario.py reads this as scenario type `attribute-authority`
   and proves that no system is authoritative for a fact it does not hold,
   that every id resolves, and that authority is genuinely split. An estate
   where one system were authoritative for everything would still build, and
   would teach the opposite of the point. */
var ATTRIBUTES = [
  {
    id: "attr-email",
    name: "Contact email",
    authoritative: "sys-crm",
    reason: "owns customer contact details",
    values: [
      { system: "sys-crm", value: "maya.patel@example.com" },
      { system: "sys-orders", value: "maya@oldmail.example" },
      { system: "sys-warehouse-bi", value: "maya@oldmail.example" }
    ],
    /* What the authoritative source holds after the learner changes it in
       state six. Only the authoritative source moves; the copies hold what
       they last received, and the activity does not say how or when they
       received it — that is the integration activity's subject. */
    updatedValue: "maya.patel@newmail.example"
  },
  {
    id: "attr-status",
    name: "Status of order 4471",
    authoritative: "sys-orders",
    reason: "owns the order and its status",
    values: [
      { system: "sys-crm", value: "Being packed" },
      { system: "sys-orders", value: "Dispatched" },
      { system: "sys-warehouse-bi", value: "Being packed" }
    ]
  },
  {
    id: "attr-consent",
    name: "Marketing consent",
    authoritative: "sys-crm",
    reason: "owns consent and marketing preferences",
    values: [
      { system: "sys-crm", value: "Given, 12 March" },
      { system: "sys-orders", value: "Given, at checkout" },
      { system: "sys-warehouse-bi", value: null }
    ]
  }
];

var COPY = {

  /* --- page furniture -------------------------------------------------- */

  title: "Who owns this record?",

  /* Identity and context only. The orientation is state one's job. */
  lead:
    "One customer, three systems, and the question of which copy to trust.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "recognise when the same fact is stored in more than one system;",
      "identify the authoritative source for a fact in an estate;",
      "explain why authority can differ from one attribute to the next."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  resetMessage: "Cleared. The record starts again with nothing revealed.",

  continueLabel: "Continue",

  /* The control that leads into the recap. "Continue" there implies another
     state is coming; this one says the teaching is done. */
  finishLabel: "Finish",

  /* --- the workspace --------------------------------------------------- */

  tableCaption:
    "What each system holds about Maya Patel. Rows appear as you examine them.",

  attributeHeading: "Fact",

  tableEmpty: "No fact has been examined yet.",

  /* Shown in a cell, and read out with it. `authoritative` and `copy` are the
     whole vocabulary of this table. */
  cellStates: {
    authoritative: "Authoritative",
    copy: "Copy",
    absent: "Not stored"
  },

  /* --- the lineage view -------------------------------------------------
     The consequence workspace, shown only at state six. Every label here is
     about WHICH SOURCE WAS READ and HOW OLD THE VALUE IS. None of it says how
     a copy is kept in step, because that is the integration activity's
     subject and naming a mechanism here would teach it badly in passing. */

  lineage: {
    title: "Contact email, and who reads it",
    sourcesLabel: "Systems holding a contact email",
    holdsLabel: "Holds",

    /* What a card says before the learner presses the control. The values
       are deliberately not on screen until then: this state teaches that the
       divergence is the learner's own doing, and printing the disagreement
       on arrival would hand them a before-and-after they never caused. */
    holdsPending: "Value shown after the change",

    consumerRole: "Sends Maya a delivery notification. Stores nothing.",
    readsFrom: "Reads from",
    sends: "Sends to",
    noSource: "No source chosen yet",
    noValue: "—",
    select: "Read from this source",
    reading: "Being read",
    changeMarks: {
      updated: "Updated",
      unchanged: "Unchanged"
    },
    valueStates: {
      current: "Current value",
      stale: "Stale value"
    }
  },

  /* --- the seven states ------------------------------------------------ */
  /* `signal` names the concept a state introduces, rendered as CONCEPT · x.
     Three of the seven carry one. */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "One customer, three records",
      body: [
        "Maya Patel is one customer. Three systems in this estate store " +
        "details about her, and their copies do not all agree.",
        "Work out which system should be trusted for each fact."
      ],
      action: "Start"
    },

    /* S2 PRE-TEACH THE ONE IDEA THE NEXT STEP NEEDS -------------------- */
    {
      signal: "Authoritative source",
      title: "Which copy should be trusted?",
      body: [
        "When several systems hold the same fact, the architecture has to " +
        "say which one to trust. That system is the authoritative source " +
        "for that fact.",
        "Authority is granted for a defined fact in a defined estate. It is " +
        "not a property of the product."
      ],
      action: "Show me one"
    },

    /* S3 WORKED EXAMPLE -----------------------------------------------
       Demonstrated, not asked. Two systems hold the same stale value and
       neither is authoritative — see the header. */
    {
      signal: null,
      title: "Contact email",
      attribute: "attr-email",
      body: [
        "Three systems hold an email address for Maya. Two of them agree " +
        "with each other."
      ],
      action: "Reveal the authoritative source",
      after: {
        cue: "Customer platform",
        body: [
          "In this estate the customer platform owns customer contact " +
          "details, so it is authoritative for the contact email.",
          "Two systems agreed and neither was authoritative. Authority " +
          "follows responsibility, not agreement."
        ]
      }
    },

    /* S4 GUIDED PRACTICE ----------------------------------------------- */
    {
      signal: null,
      title: "Status of order 4471",
      attribute: "attr-status",
      body: [
        "The same order has a status in all three systems.",
        "Which one is authoritative for it?"
      ],
      hint: "Ask which system is allowed to change this fact.",
      choices: [
        {
          id: "sys-crm",
          feedback: {
            cue: "Not this system",
            body: [
              "In this estate the customer platform is authoritative for " +
              "contact details and consent. Its order status is a copy.",
              "The order and its status are owned by the order service, " +
              "which is what makes it the source for this fact. Try " +
              "another system."
            ]
          }
        },
        {
          id: "sys-orders",
          correct: true,
          feedback: {
            cue: "Order service",
            body: [
              "The order service owns the order and its status. In this " +
              "estate it is the only system that may change it.",
              "So the customer platform is authoritative for her contact " +
              "email, and not for this."
            ]
          }
        },
        {
          id: "sys-warehouse-bi",
          feedback: {
            cue: "Not this system",
            body: [
              "In this estate Reporting holds copies and nothing original. " +
              "A copy can be older than the value it was taken from.",
              "The order and its status are owned by the order service, " +
              "which is what makes it the source for this fact. Try " +
              "another system."
            ]
          }
        }
      ]
    },

    /* S5 SUPPORT WITHDRAWN, THEN THE PRINCIPLE ------------------------
       No hint. The principle is stated here rather than in a state of its
       own, because this is the first moment the learner has felt it twice. */
    {
      signal: null,
      title: "Marketing consent",
      attribute: "attr-consent",
      body: [
        "Which system is authoritative for whether Maya has given marketing " +
        "consent?"
      ],
      choices: [
        {
          id: "sys-crm",
          correct: true,
          feedback: {
            cue: "Customer platform",
            body: [
              "The customer platform owns consent and marketing preferences " +
              "in this estate."
            ]
          }
        },
        {
          id: "sys-orders",
          feedback: {
            cue: "Not this system",
            body: [
              "The order service owns the order in this estate. Its consent " +
              "value was copied at checkout.",
              "Consent and marketing preferences are owned by the customer " +
              "platform, which is what makes it the source. Try another " +
              "system."
            ]
          }
        },
        {
          id: "sys-warehouse-bi",
          feedback: {
            cue: "Not this system",
            body: [
              "In this estate Reporting holds copies and nothing original, " +
              "and it stores no consent value at all.",
              "Consent and marketing preferences are owned by the customer " +
              "platform, so the value it holds is the one to trust. Try " +
              "another system."
            ]
          }
        }
      ],
      principle: {
        cue: "Authority is held attribute by attribute",
        body: [
          "The customer platform is authoritative for the contact email and " +
          "the consent. The order service is authoritative for the order " +
          "status. One customer, three facts, two authoritative sources.",
          "System of record is the common term for an authoritative source. " +
          "It is often used as though one system were authoritative for a " +
          "whole entity, and in an estate like this one it is not."
        ]
      }
    },

    /* S6 CAUSE AND EFFECT ---------------------------------------------
       Three phases in one state, and the only state where the learner
       changes the estate rather than reading it:

         press   the authoritative value moves and the copies do not
         choose  a source is wired to the notification service
         see     the value that actually arrives, and how old it is

       The wrong answers are not dead ends. Choosing a copy DELIVERS the old
       address, visibly, before the explanation says a word — which is the
       whole reason this is not a fourth multiple-choice question.

       It says nothing about how the copies are refreshed. "Holds what it last
       received" is the entire model, and it is enough to see the consequence.
       ETL, CDC, streaming and replication are later activities. */
    {
      signal: null,
      title: "Maya changes her email",
      attribute: "attr-email",
      lineage: true,
      body: [
        "Maya updates her email address. Watch what each system holds " +
        "afterwards."
      ],
      action: "Maya changes her email",
      after: {
        cue: "One system moved",
        body: [
          "The customer platform holds the new address. The two copies hold " +
          "what they last received.",
          "The notification service has to read the address from somewhere. " +
          "Choose its source."
        ]
      },
      choices: [
        {
          id: "sys-crm",
          correct: true,
          feedback: {
            cue: "The message reaches her",
            body: [
              "The notification service sends to the address Maya just set, " +
              "because it read the system that is authoritative for it.",
              "Nothing about the other two systems changed. They were never " +
              "the source of this fact."
            ]
          }
        },
        {
          id: "sys-orders",
          feedback: {
            cue: "The message goes to the old address",
            body: [
              "The order service holds an email copied when the order was " +
              "placed. In this estate it is authoritative for the order, " +
              "not for the contact email.",
              "Customer contact details are owned by the customer platform, " +
              "which is what makes it the source for this address. Try " +
              "another source."
            ]
          }
        },
        {
          id: "sys-warehouse-bi",
          feedback: {
            cue: "The message goes to the old address",
            body: [
              "In this estate Reporting holds copies and nothing original. " +
              "What it holds is whatever it last received, which is now " +
              "out of date.",
              "Customer contact details are owned by the customer platform, " +
              "so its value is the current one. Try another source."
            ]
          }
        }
      ]
    },

    /* S7 RECAP ---------------------------------------------------------
       Retrieval, not accidental duplication. The learner meets each term
       again after using it, which is where it consolidates. */
    {
      signal: null,
      title: "What you worked out",
      body: [
        "Three facts about one customer, held in three systems, with two " +
        "authoritative sources between them."
      ],
      terms: [
        {
          term: "Duplicated data",
          meaning: "The same fact stored in more than one system."
        },
        {
          term: "Authoritative source",
          meaning: "The system to trust for that fact in this estate."
        },
        {
          term: "Attribute-level authority",
          meaning: "Different systems can be authoritative for different " +
                   "facts about the same entity."
        },
        {
          term: "System of record",
          meaning: "A common term for an authoritative source. It does not " +
                   "mean one system is authoritative for a whole entity."
        }
      ],
      closing: [
        "Every line above describes this estate. Another organisation " +
        "running the same kinds of system can divide authority differently."
      ]
    }
  ],

  /* --- the mark on an answered choice ----------------------------------- */

  marks: {
    correct: { glyph: "✓", label: "Authoritative" },
    rejected: { glyph: "✗", label: "Not authoritative" }
  },

  /* --- announcements ---------------------------------------------------- */

  announce: {
    ready: "Ready. One customer, three systems.",

    revealed: function (attribute) {
      return attribute + " added to the table.";
    },

    resolved: function (attribute, system) {
      return system + " is authoritative for " + attribute + ".";
    },

    changed: function (system, value) {
      return system + " now holds " + value + ". The two copies are " +
        "unchanged.";
    },

    delivered: function (source, value, state) {
      return "Notification service reads from " + source + " and sends to " +
        value + ". " + state + ".";
    },

    answered: function (cue, reason) {
      return cue + ". " + reason;
    },

    finished: "Complete. Three facts, two authoritative sources."
  },

  /* --- the artefact ----------------------------------------------------- */

  artefactLeadPending:
    "Ready when you have examined all three facts.",

  artefactLead:
    "A short note recording which source was authoritative for each fact. " +
    "There is nothing to fill in.",

  artefactNotReady:
    "Examine the three facts first. The note records what you found.",

  artefactHeading: "Who owns this record?",

  artefactTableHeading: "Authoritative sources",

  /* Four, not three: the three taught, plus the one qualified. */
  artefactTermsHeading: "Four terms",

  artefactNote:
    "This describes one fictional estate. It is not a system-of-record rule " +
    "for any real organisation, and it is not a claim about what a CRM, an " +
    "order service or a reporting platform is generally authoritative for. " +
    "Authority is decided per estate, and per attribute."
};
