/* =========================================================================
   Read the API contract — learner copy and the Order API

   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that a contract is a promise in two directions, and
   that whether a change to it is breaking is a fact about the consumers,
   not about the change.

   THE TWO COMPUTED THINGS. Nothing on the page is authored per outcome.

   1. THE RESPONSE TO A REQUEST. The learner builds a request by including
      or leaving out fields. If a required field is missing the API answers
      400 and names the field; otherwise it answers the operation's success
      code with the response body. Nothing else decides it.

   2. WHETHER A CONSUMER SURVIVES A CHANGE. Each consumer declares what it
      SENDS and what it READS, and each change declares its kind and its
      target. Survival falls out of the pair:

        add an optional field          nobody breaks
        make a request field required  breaks anybody not already sending it
        rename a request field         breaks anybody sending the old name
        rename a response field        breaks anybody reading the old name
        remove a response field        breaks anybody reading it
        make a response field optional breaks anybody reading it

      And before any of that: a change to a field the consumer's own
      operation does not carry cannot reach it at all. Making a field of
      POST /orders required says nothing to a system that only ever calls
      GET /orders/{orderId}.

      So "this change is breaking" is never a property of the change. Three
      consumers, six changes, eighteen answers, none of them written down.

   AND A THIRD, SMALLER ONE. A response class comes from who can fix the
   situation: nobody has to (2xx), the caller can (4xx), or only the API's
   owner can (5xx). The exact code is declared, because 400 and 404 are not
   interchangeable and the activity says so.

   THE GUARDRAILS THIS COPY KEEPS
     * no OpenAPI syntax is taught, and none appears;
     * 4xx and 5xx are told apart by who can fix it, and two 4xx codes are
       distinguished from each other;
     * a change is called breaking only against the consumers on screen;
     * every payload is small enough to read in one go.

   THE API IS INVENTED. One order API, three consumers, no vendor.
   ========================================================================= */

var CONTRACT_RULES = {
  /* A change nothing on the board breaks on, so compatible is a real answer
     rather than the polite one. */
  requireSafeChange: true,
  /* A change that breaks on the request side and one on the response side,
     so breaking is not learnt as "something about responses". */
  requireRequestBreak: true,
  /* A consumer that reads a field no other consumer reads, so who breaks is
     visibly a fact about consumers. */
  requireLoneReader: true
};

var COPY = {

  /* --- the contract ------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `api-contract`. */
  contract: {

    name: "Order API",
    owner: "The order service",
    what: "The order service publishes it. Three other systems call it.",

    /* Every field either operation names. `in` says which side of the
       exchange it is on. */
    fields: [
      {
        id: "fld-orderId-path",
        name: "orderId",
        in: "path",
        type: "string",
        required: true,
        what: "Which order to read. It goes in the address, not the body."
      },
      {
        id: "fld-customerId",
        name: "customerId",
        in: "request",
        type: "string",
        required: true,
        what: "Who the order is for. The order service will not create an " +
          "order without it."
      },
      {
        id: "fld-lines",
        name: "lines",
        in: "request",
        type: "array",
        required: true,
        what: "What is being ordered. One entry per product, with a quantity."
      },
      {
        id: "fld-deliveryNote",
        name: "deliveryNote",
        in: "request",
        type: "string",
        required: false,
        what: "A message for the courier. The order is created without it."
      },
      {
        id: "fld-requestedDate",
        name: "requestedDate",
        in: "request",
        type: "string",
        required: false,
        what: "When the customer would like it. The order service treats a " +
          "missing date as as soon as possible."
      },
      {
        id: "fld-orderId",
        name: "orderId",
        in: "response",
        type: "string",
        required: true,
        what: "The identifier the order service gave this order. Everything " +
          "afterwards is done with it."
      },
      {
        id: "fld-status",
        name: "status",
        in: "response",
        type: "string",
        required: true,
        what: "Where the order has got to. One of accepted, picking, " +
          "despatched or cancelled."
      },
      {
        id: "fld-total",
        name: "total",
        in: "response",
        type: "number",
        required: true,
        what: "What the order comes to, in pence, before delivery."
      },
      {
        id: "fld-createdAt",
        name: "createdAt",
        in: "response",
        type: "string",
        required: true,
        what: "When the order service accepted it. A date and a time."
      }
    ],

    /* The two operations. `sample` is the value each field takes in the
       example exchange, which is the only place any value appears. */
    operations: [
      {
        id: "op-get",
        method: "GET",
        path: "/orders/{orderId}",
        summary: "Read one order.",
        success: "200",
        request: ["fld-orderId-path"],
        response: ["fld-orderId", "fld-status", "fld-total", "fld-createdAt"]
      },
      {
        id: "op-post",
        method: "POST",
        path: "/orders",
        summary: "Create an order.",
        success: "201",
        request: ["fld-customerId", "fld-lines", "fld-deliveryNote",
                  "fld-requestedDate"],
        response: ["fld-orderId", "fld-status", "fld-total", "fld-createdAt"]
      }
    ],

    /* The one example exchange. Small on purpose. */
    samples: {
      "fld-orderId-path": "\"ORD-4471\"",
      "fld-customerId": "\"CUS-1180\"",
      "fld-lines": "[{ \"sku\": \"BK-22\", \"quantity\": 2 }]",
      "fld-deliveryNote": "\"Leave with the neighbour\"",
      "fld-requestedDate": "\"2026-08-19\"",
      "fld-orderId": "\"ORD-4471\"",
      "fld-status": "\"accepted\"",
      "fld-total": "3480",
      "fld-createdAt": "\"2026-08-11T09:14:22Z\""
    },

    /* The three systems that call it. What each SENDS and READS is the only
       thing that decides whether a change breaks it. */
    consumers: [
      {
        id: "con-portal",
        name: "Customer portal",
        what: "Creates an order when a customer presses Buy, then shows " +
          "them where it got to.",
        uses: "op-post",
        sends: ["fld-customerId", "fld-lines", "fld-deliveryNote"],
        reads: ["fld-orderId", "fld-status"]
      },
      {
        id: "con-despatch",
        name: "Despatch service",
        what: "Reads an order before picking it, and will not pick one that " +
          "is not accepted.",
        uses: "op-get",
        sends: ["fld-orderId-path"],
        reads: ["fld-orderId", "fld-status"]
      },
      {
        id: "con-finance",
        name: "Finance export",
        what: "Reads every order once a night and writes one line per order " +
          "into the ledger file.",
        uses: "op-get",
        sends: ["fld-orderId-path"],
        reads: ["fld-orderId", "fld-total", "fld-createdAt"]
      }
    ],

    /* Proposed changes. `kind` and `target` are all the derivation needs. */
    changes: [
      {
        id: "chg-add-channel",
        kind: "addOptionalResponse",
        target: "fld-status",
        name: "channel",
        what: "Add an optional field channel to the response, saying whether " +
          "the order came from the website or the call centre."
      },
      {
        id: "chg-rename-total",
        kind: "renameResponse",
        target: "fld-total",
        name: "totalAmount",
        what: "Rename the response field total to totalAmount, because two " +
          "other services already call it that."
      },
      {
        id: "chg-add-promo",
        kind: "addOptionalRequest",
        target: "fld-lines",
        name: "promotionCode",
        what: "Add an optional field promotionCode to the request, so a " +
          "caller can apply a discount."
      },
      {
        id: "chg-require-date",
        kind: "makeRequiredRequest",
        target: "fld-requestedDate",
        name: "requestedDate",
        what: "Make requestedDate required, so every order has a date the " +
          "warehouse can plan against."
      },
      {
        id: "chg-optional-status",
        kind: "makeOptionalResponse",
        target: "fld-status",
        name: "status",
        what: "Make status optional, so the order service can answer before " +
          "it has worked one out."
      },
      {
        id: "chg-remove-created",
        kind: "removeResponse",
        target: "fld-createdAt",
        name: "createdAt",
        what: "Remove createdAt from the response, because nobody on the " +
          "order team uses it."
      }
    ],

    /* Four situations. The class comes from who can fix it; the code is
       declared, because two 4xx codes are not the same answer. */
    situations: [
      {
        id: "sit-created",
        text: "The customer portal sends a complete order.",
        cause: "nobody",
        code: "201",
        why: "The order service did what it was asked. 201 says a new order " +
          "exists, and its identifier is in the response."
      },
      {
        id: "sit-missing",
        text: "The customer portal sends an order with no customerId.",
        cause: "caller",
        code: "400",
        why: "The request did not meet the contract. 400 says the caller " +
          "sent something the API cannot accept, and the fix is in the " +
          "caller's code."
      },
      {
        id: "sit-unknown",
        text: "The despatch service asks for order ORD-9999, which does not " +
          "exist.",
        cause: "caller",
        code: "404",
        why: "The request was well formed and asked for something that is " +
          "not there. 404 and 400 are both the caller's problem and they are " +
          "not the same problem: one is a bad request, the other is a fine " +
          "request for a missing thing."
      },
      {
        id: "sit-database",
        text: "The order service cannot reach its own database.",
        cause: "owner",
        code: "500",
        why: "Nothing the caller did caused this and nothing the caller can " +
          "change will fix it. 500 says the API failed, and retrying later " +
          "is a reasonable thing for the caller to do."
      }
    ]
  },

  title: "Read the API contract",

  lead:
    "An API contract says what a caller must send, what it will get back, " +
    "and what happens when it sends the wrong thing. Build a request " +
    "against one, read the answer, then propose six changes to it and watch " +
    "which of the three systems that call it survive each one.",

  objectives: {
    title: "By the end of this activity",
    lead: "You will be able to:",
    items: [
      "Read an operation off a contract: its method, its address, what goes " +
        "in the request and what comes back.",
      "Tell a required field from an optional one, and say what the API " +
        "does when a required one is missing.",
      "Say what a 2xx, a 4xx and a 5xx mean by who can fix the situation, " +
        "and tell two 4xx codes apart.",
      "Match a response field to the system that reads it.",
      "Work out whether a proposed change breaks a consumer from what that " +
        "consumer sends and reads, rather than from the shape of the change."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the inspector's own words ------------------------------------------ */

  board: {
    title: "Order API",
    note: "Invented API. Every field, value and consumer here is written for " +
      "this activity.",

    contractTitle: "The contract",
    operationLabel: "Operation",
    requestTitle: "Request",
    responseTitle: "Response",
    requiredMark: "required",
    optionalMark: "optional",
    fieldLine: function (name, type) { return name + " · " + type; },
    inPath: "in the address",
    inBody: "in the body",

    exchangeTitle: "The exchange",
    exchangeLead: "The request as you have built it, and what the order " +
      "service answers.",
    requestLine: function (method, path) { return method + " " + path; },
    includeLabel: "Include in the request",
    includedYes: "In the request",
    includedNo: "Left out",
    bodyEmpty: "No body. This operation carries everything in the address.",
    responseLabel: function (code) { return "Response " + code; },

    consumersTitle: "The three systems that call it",
    consumerSends: "Sends",
    consumerReads: "Reads",
    consumerNothing: "Nothing in the body",
    survives: "Still works",
    breaks: "Breaks",
    untested: "No change applied",

    changesTitle: "Proposed changes",
    changesLead: "Apply one and read what happens to each consumer.",
    applyLabel: "Apply",
    appliedLabel: "Applied",
    clearLabel: "Take it back",
    noChange: "No change is applied.",
    changeApplied: function (what) { return "Applied: " + what; },

    situationsTitle: "Four situations",
    situationsLead: "For each one, choose the class the order service answers " +
      "with.",
    classLabel: function (name) { return name; }
  },

  classes: [
    { id: "2xx", name: "2xx", what: "It worked. Nobody has to do anything." },
    { id: "4xx", name: "4xx", what: "The caller sent something the API " +
      "cannot accept or cannot find. The caller can fix it." },
    { id: "5xx", name: "5xx", what: "The API failed. Only whoever runs the " +
      "API can fix it." }
  ],

  /* What a class means, worked out from who can fix the situation. */
  causeClass: {
    nobody: "2xx",
    caller: "4xx",
    owner: "5xx"
  },

  classMismatch: {
    "2xx": "Something did go wrong here, so a 2xx would tell the caller " +
      "everything was fine and leave it to find out later.",
    "4xx": "A 4xx tells the caller to change what it sent. Here there is " +
      "nothing about the request to change.",
    "5xx": "A 5xx tells the caller the API failed and it should try again. " +
      "Here the API worked exactly as the contract says."
  },

  outcomes: {
    ok: function (code) { return code + " — the order service accepted it"; },
    rejected: function (code, field) {
      return code + " — " + field + " is required and was not sent";
    }
  },

  breakWhy: {
    untouched: "This consumer calls the other operation, and that operation " +
      "does not carry the field the change touches. Nothing about it changes.",
    addOptionalResponse: "An optional field the API did not send before. A " +
      "consumer reading fields by name never asks for it, so nothing " +
      "changes for anybody.",
    addOptionalRequest: "An optional field the API did not accept before. " +
      "Nobody has to start sending it, so nothing changes for anybody.",
    makeRequiredRequest: {
      broken: "This consumer does not send that field today. From the day " +
        "the change ships, every request it makes is rejected.",
      safe: "This consumer already sends that field on every request, so " +
        "making it required asks nothing new of it."
    },
    renameRequest: {
      broken: "This consumer sends the old name. The API stops recognising " +
        "it, so the field is treated as missing.",
      safe: "This consumer never sends that field, so the name it goes by " +
        "makes no difference to it."
    },
    renameResponse: {
      broken: "This consumer reads the old name. It will find nothing there " +
        "and carry on with an empty value, which is worse than failing.",
      safe: "This consumer does not read that field, so it does not care " +
        "what it is called."
    },
    removeResponse: {
      broken: "This consumer reads that field. It is not there any more, and " +
        "nothing in the response says why.",
      safe: "This consumer does not read that field, so removing it changes " +
        "nothing it does."
    },
    makeOptionalResponse: {
      broken: "This consumer reads that field and the contract no longer " +
        "promises it. It works until the first response that leaves it out.",
      safe: "This consumer does not read that field, so a contract that " +
        "stops promising it asks nothing of it."
    }
  },

  readout: {
    title: "Selected",
    empty: "Select an operation, a field, a consumer or a change to read it " +
      "here.",

    fieldName: "Field",
    fieldWhere: "Where it goes",
    fieldType: "Type",
    fieldNeeded: "Required?",
    fieldWhat: "What it is",
    fieldValue: "In the example",
    fieldReadBy: "Read by",
    fieldSentBy: "Sent by",
    fieldNobody: "Nobody on this board.",

    opMethod: "Method",
    opPath: "Address",
    opWhat: "What it does",
    opSuccess: "When it works",

    conWhat: "What it does",
    conUses: "Calls",
    conSends: "Sends",
    conReads: "Reads",
    conStatus: "Under the applied change",

    chgWhat: "The change",
    chgKind: "What kind of change it is",
    chgBreaks: "Breaks",
    chgBreaksNobody: "Nobody on this board.",

    kinds: {
      addOptionalResponse: "Adds an optional field to the response",
      addOptionalRequest: "Adds an optional field to the request",
      makeRequiredRequest: "Makes a request field required",
      renameRequest: "Renames a request field",
      renameResponse: "Renames a response field",
      removeResponse: "Removes a response field",
      makeOptionalResponse: "Stops promising a response field"
    }
  },

  badges: { selected: "Selected", shown: "Shown for you" },

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    readOf: function (seen, total) { return "Read " + seen + " of " + total; },
    answeredOf: function (made, total) {
      return "Answered " + made + " of " + total;
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    apiContract: {
      term: "API contract",
      definition:
        "The written promise an API makes: which addresses it answers, what " +
        "a caller must send, and what comes back."
    },
    endpoint: {
      term: "Endpoint",
      definition:
        "One address the API answers on, together with the method used " +
        "against it. GET /orders/{orderId} is one; POST /orders is another."
    },
    method: {
      term: "Method",
      definition:
        "The verb in an HTTP request. GET asks for something without " +
        "changing it; POST asks the API to create something."
    },
    schema: {
      term: "Schema",
      definition:
        "The shape of a request or a response: which fields it has, what " +
        "type each one is, and which of them must be there."
    },
    requiredField: {
      term: "Required field",
      definition:
        "A field the caller must send. Leave it out and the API rejects the " +
        "whole request rather than guessing."
    },
    response: {
      term: "Response",
      definition:
        "What the API sends back: a status code saying how it went, and " +
        "usually a body."
    },
    breakingChange: {
      term: "Breaking change",
      definition:
        "A change to a contract that stops a working consumer working. " +
        "Which changes are breaking depends on what the consumers actually " +
        "send and read."
    }
  },

  /* --- the seven states ---------------------------------------------------
     `operation` is which operation the inspector shows; `include` is the
     request the state hands the learner. */

  states: [

    /* S1 ORIENT ----------------------------------------------------------- */
    {
      signal: "API contract",
      title: "What a contract actually says",
      keyTerms: ["apiContract", "endpoint", "method"],
      operation: "op-get",
      include: ["fld-orderId-path"],
      body: [
        "The order service publishes an [[apiContract|API contract]]. Three " +
        "other systems call it, and none of them can see its code.",
        "This operation is one [[endpoint]]: a [[method]] and an address. " +
        "Everything a caller needs to use it is on the contract beside you.",
        "Select the operation, then a request field, then a response field, " +
        "and read what each one is."
      ],
      tasks: [
        {
          id: "task-read-three",
          kind: "readParts",
          text: "Read the operation, a request field and a response field.",
          done: {
            cue: "Three questions, answered on the page",
            body: [
              "Where do I send it, what do I have to send, and what comes " +
              "back. A contract exists so that a caller can answer those " +
              "without asking anybody.",
              "This operation carries its one field in the address rather " +
              "than in a body, which is normal for a GET."
            ]
          }
        }
      ],
      action: "See one request sent"
    },

    /* S2 WORKED ------------------------------------------------------------ */
    {
      signal: null,
      title: "One request, and one rejected request",
      operation: "op-post",
      include: ["fld-customerId", "fld-lines", "fld-deliveryNote",
                "fld-requestedDate"],
      body: [
        "A different operation on the same contract. This one creates an " +
        "order, so it carries a body.",
        "Watch what the order service does with a complete request, and then " +
        "with one field taken out."
      ],
      workedIntro: "Send the complete request",
      worked: {
        stages: [
          {
            include: ["fld-customerId", "fld-lines", "fld-deliveryNote",
                      "fld-requestedDate"],
            select: { kind: "op", id: "op-post" },
            next: "Next: take customerId out and send it again",
            cue: "201, and the order exists",
            body: [
              "Every field the contract asks for is there, so the order " +
              "service creates the order and answers with the four fields it " +
              "promised. The identifier in the response is what every later " +
              "call uses.",
              "Nothing was negotiated. The caller met the contract and the " +
              "API met the contract."
            ]
          },
          {
            include: ["fld-lines", "fld-deliveryNote", "fld-requestedDate"],
            select: { kind: "field", id: "fld-customerId" },
            next: null,
            cue: "400, and no order was created",
            body: [
              "customerId is marked required, so the order service rejects " +
              "the whole request rather than creating an order for nobody. " +
              "It names the field, which is what makes the rejection useful.",
              "Nothing partial happened. That is what required means on a " +
              "contract, and it is a stronger promise than it looks."
            ]
          }
        ]
      },
      principle: {
        cue: "A contract is a promise in two directions",
        body: [
          "The caller promises to send what is marked required. The API " +
          "promises to answer with what it says it answers with, and to " +
          "reject anything else clearly rather than doing half of it.",
          "Neither side can see the other's code, which is exactly why the " +
          "promise has to be written down."
        ]
      }
    },

    /* S3 THE LEARNER ACTS -------------------------------------------------- */
    {
      signal: "Required field",
      title: "Which fields can you leave out?",
      keyTerms: ["schema", "requiredField"],
      operation: "op-post",
      include: ["fld-customerId", "fld-lines", "fld-deliveryNote",
                "fld-requestedDate"],
      body: [
        "The request has four fields and the [[schema]] marks two of them " +
        "required. Build the request yourself and read the answer.",
        "Take out one of the optional fields first."
      ],
      hint: "Each field says required or optional beside its type.",
      tasks: [
        {
          id: "task-drop-optional",
          kind: "sends",
          without: ["fld-deliveryNote"],
          text: "Send the request without deliveryNote.",
          done: {
            cue: "201 again, and the order is the same order",
            body: [
              "An optional field is one the order service has a sensible " +
              "answer for when it is absent. There is no courier message; " +
              "everything else is unchanged.",
              "Optional is not decoration. It is the contract saying which " +
              "parts a caller is allowed not to know."
            ]
          }
        },
        {
          id: "task-drop-required",
          kind: "sends",
          without: ["fld-lines"],
          text: "Now send it without lines.",
          done: {
            cue: "400, and the order service names the field",
            body: [
              "A [[requiredField|required field]] missing is not a smaller " +
              "order. The order service cannot work out what was being " +
              "ordered, so it refuses the request and says which field it " +
              "wanted.",
              "The status code says the caller has something to fix. The " +
              "body says what."
            ]
          }
        }
      ],
      principle: {
        cue: "Required is a refusal, not a warning",
        body: [
          "There is no partial success here. Either the request met the " +
          "contract and an order exists, or it did not and nothing happened.",
          "That is what makes a contract usable from a system that cannot " +
          "see inside the one it is calling."
        ]
      }
    },

    /* S4 RESPONSE CLASSES --------------------------------------------------- */
    {
      signal: "Response",
      title: "Who can fix it decides the class",
      keyTerms: ["response"],
      operation: "op-post",
      include: ["fld-customerId", "fld-lines", "fld-deliveryNote",
                "fld-requestedDate"],
      situations: true,
      body: [
        "Every [[response]] carries a status code, and the first digit says " +
        "who has a problem.",
        "Four situations. For each one, choose the class the order service " +
        "answers with."
      ],
      tasks: [
        {
          id: "task-classes",
          kind: "classedAll",
          text: "Choose a class for all four situations.",
          done: {
            cue: "Three classes, one question",
            body: [
              "2xx means nobody has to do anything. 4xx means the caller " +
              "can fix it. 5xx means only the order service's own team can.",
              "The exact code narrows it further, and the two 4xx codes here " +
              "are not the same answer: 400 says the request was malformed, " +
              "404 says a well-formed request asked for something that is " +
              "not there."
            ]
          }
        }
      ],
      principle: {
        cue: "The class tells the caller what to do next",
        body: [
          "A caller that cannot tell 4xx from 5xx retries a request that " +
          "will be rejected every time, or gives up on one that would have " +
          "worked a minute later.",
          "That is why the class is worth reading before the message."
        ]
      }
    },

    /* S5 COMPATIBILITY ------------------------------------------------------ */
    {
      signal: "Breaking change",
      title: "Two changes, and three systems to answer to",
      keyTerms: ["breakingChange"],
      operation: "op-post",
      include: ["fld-customerId", "fld-lines", "fld-deliveryNote",
                "fld-requestedDate"],
      changes: ["chg-add-channel", "chg-rename-total"],
      body: [
        "The order team wants to change the contract. Three systems call it, " +
        "and each one is on the board with what it sends and what it reads.",
        "Apply each change and read what happens to all three."
      ],
      tasks: [
        {
          id: "task-safe",
          kind: "applied",
          change: "chg-add-channel",
          text: "Apply the new optional response field.",
          done: {
            cue: "Nobody breaks, and nobody noticed",
            body: [
              "A consumer reading fields by name never asks for a field it " +
              "does not know about, so an extra one costs it nothing.",
              "This is why adding is the cheap direction and taking away is " +
              "not."
            ]
          }
        },
        {
          id: "task-break",
          kind: "applied",
          change: "chg-rename-total",
          text: "Now apply the rename.",
          done: {
            cue: "One breaks, and it is the one that reads it",
            body: [
              "The Finance export reads total. The Customer portal and the " +
              "Despatch service do not, so the same change is breaking for " +
              "one system and invisible to the other two.",
              "Whether a change is [[breakingChange|breaking]] is a fact " +
              "about the consumers, not about the change."
            ]
          }
        }
      ],
      principle: {
        cue: "Breaking is measured against the consumers you have",
        body: [
          "There is no list of breaking changes that is true everywhere. " +
          "Renaming a field nobody reads costs nothing; renaming one that " +
          "three systems read costs three releases.",
          "Which is why the first question about a change is who calls this, " +
          "and the second is what do they use."
        ]
      }
    },

    /* S6 THE CHALLENGE -------------------------------------------------------- */
    {
      signal: null,
      title: "Three proposals, and one you can ship",
      operation: "op-post",
      include: ["fld-customerId", "fld-lines", "fld-deliveryNote",
                "fld-requestedDate"],
      changes: ["chg-add-promo", "chg-require-date", "chg-optional-status",
                "chg-remove-created"],
      body: [
        "Four changes are on the table and the order team wants to ship one " +
        "this week without asking anybody to change their code.",
        "Try them. Only one of the four breaks nobody."
      ],
      tasks: [
        {
          id: "task-try-all",
          kind: "triedAll",
          text: "Try each of the four changes.",
          done: {
            cue: "Three break somebody, one does not",
            body: [
              "Two break on the response side, for consumers reading a field " +
              "that is going away or is no longer promised. One breaks on " +
              "the request side, for the consumer that does not send a field " +
              "that is about to be required.",
              "Nothing about how the change is phrased predicted that."
            ]
          }
        },
        {
          id: "task-ship",
          kind: "leftApplied",
          change: "chg-add-promo",
          text: "Leave the one you can ship applied.",
          done: {
            cue: "An optional field nobody has to send",
            body: [
              "Every consumer keeps sending exactly what it sends today and " +
              "keeps working. A caller that wants the discount starts " +
              "sending the new field; nobody else does anything.",
              "That is the shape of a change that ships on a Tuesday."
            ]
          }
        }
      ],
      principle: {
        cue: "Add, and you owe nobody anything",
        body: [
          "Adding an optional field to either side asks nothing of anybody. " +
          "Requiring, renaming, removing and un-promising all ask somebody " +
          "for a release.",
          "When one of those is genuinely needed, the answer is usually a " +
          "second version of the endpoint rather than a quiet edit to this " +
          "one."
        ]
      }
    },

    /* S7 RECAP ---------------------------------------------------------------- */
    {
      signal: null,
      title: "Endpoint, request, response, compatibility",
      recap: true,
      retrieval: true,
      ownWork: true,
      body: [
        "A contract answers four questions: where do I send it, what must I " +
        "send, what comes back, and what happens when I get it wrong. A " +
        "change to it is breaking or not depending on who is calling.",
        "Write three lines about an API you actually depend on."
      ],
      closing: [
        "Every change you tried is in the note below, with which consumers " +
        "it broke and why."
      ]
    }
  ],

  recap: {
    askTitle: "Four questions to ask of any contract",
    askLines: [
      "Which method, and which address? That pair is one endpoint, and two " +
        "methods on the same address are two endpoints.",
      "Which request fields are required? A missing one is a refusal, not a " +
        "smaller request.",
      "What does the response promise, and what does the status code say " +
        "about who can fix a failure?",
      "Who calls this, and which fields do they send and read? That is the " +
        "only thing that decides whether a change is breaking."
    ],
    limitsTitle: "What this inspector does not settle",
    limitLines: [
      "How to write a contract. This is reading one; authoring, versioning " +
        "and publishing it are separate jobs.",
      "Consumers you cannot see. Three are on the board; a public API has " +
        "callers who never told you they existed.",
      "What to do when a breaking change is genuinely needed. A second " +
        "version of the endpoint is the usual answer and is not covered here.",
      "Anything about the format the contract is written in. No syntax was " +
        "taught, on purpose."
    ]
  },

  retrieval: {
    title: "Before you go",
    lead: "Four questions. Nothing here is marked; every answer explains " +
      "itself.",
    progress: function (done, total) {
      return "Answered " + done + " of " + total + ".";
    },
    fits: "Fits",
    rejected: "Does not fit",
    items: [
      {
        id: "ret-required",
        text: "A caller sends a POST without one of the required fields. " +
          "What does a well-behaved API do?",
        options: [
          {
            id: "ret-required-a",
            text: "Create what it can and fill the rest with defaults",
            fits: false,
            why: "Then the caller believes it created one thing and the API " +
              "created another. The mismatch surfaces days later, in a " +
              "system that did nothing wrong."
          },
          {
            id: "ret-required-b",
            text: "Reject the whole request and name the field",
            fits: true,
            why: "Nothing partial happens, and the caller is told exactly " +
              "what to change. Required means the API refuses rather than " +
              "guesses."
          },
          {
            id: "ret-required-c",
            text: "Answer 500, because it could not do what it was asked",
            fits: false,
            why: "5xx says the API failed. Here the API worked perfectly and " +
              "the request was wrong, which is the caller's to fix."
          }
        ]
      },
      {
        id: "ret-class",
        text: "A caller gets 503 from an API. Should it retry the same " +
          "request?",
        options: [
          {
            id: "ret-class-a",
            text: "Yes — 5xx means the API failed, and it may not next time",
            fits: true,
            why: "Nothing about the request caused it, so sending the same " +
              "request later is reasonable. Retrying a 4xx is not, because " +
              "the same request will be rejected again."
          },
          {
            id: "ret-class-b",
            text: "No — a failed request should never be repeated",
            fits: false,
            why: "That throws away the one class of failure that retrying " +
              "genuinely fixes. What matters is whether repeating it can " +
              "safely happen twice, which is a different question."
          },
          {
            id: "ret-class-c",
            text: "Only if it changes the request first",
            fits: false,
            why: "Changing the request is what a 4xx asks for. A 5xx says " +
              "the request was fine and the API was not."
          }
        ]
      },
      {
        id: "ret-add",
        text: "You add an optional field to a response. One consumer reads " +
          "three fields by name and ignores the rest. Does it break?",
        options: [
          {
            id: "ret-add-a",
            text: "Yes, because the response is a different shape",
            fits: false,
            why: "The three fields it reads are all still there, under the " +
              "same names. A consumer that reads by name never sees the " +
              "difference."
          },
          {
            id: "ret-add-b",
            text: "It depends on how that consumer reads the response",
            fits: true,
            why: "By name, it survives. A consumer that rejects any field it " +
              "was not expecting, or reads by position, does not — which is " +
              "why the answer is about the consumer rather than the change."
          },
          {
            id: "ret-add-c",
            text: "No, adding is always safe",
            fits: false,
            why: "Nearly always, and nearly is the word that matters. The " +
              "safety comes from how consumers read, not from a rule about " +
              "adding."
          }
        ]
      },
      {
        id: "ret-breaking",
        text: "Two teams disagree about whether renaming a response field is " +
          "a breaking change. Who is right?",
        options: [
          {
            id: "ret-breaking-a",
            text: "The team saying it is breaking — renaming always is",
            fits: false,
            why: "Renaming a field nothing reads breaks nothing. The rule " +
              "sounds safe and stops the conversation that would have " +
              "settled it."
          },
          {
            id: "ret-breaking-b",
            text: "Neither, until somebody says which consumers read that " +
              "field",
            fits: true,
            why: "It is not a question about the change. Two systems reading " +
              "the field makes it breaking for two systems; none reading it " +
              "makes it free."
          },
          {
            id: "ret-breaking-c",
            text: "The team saying it is not — consumers should be resilient",
            fits: false,
            why: "A consumer reading a field that no longer exists usually " +
              "carries on with an empty value rather than failing, which is " +
              "worse than breaking loudly."
          }
        ]
      }
    ]
  },

  found: {
    title: "What each change did",
    lead: "One line for each change you applied.",
    line: function (what, names) { return what + " Breaks: " + names + "."; },
    nobody: "nobody on this board"
  },

  ownWork: {
    title: "An API you depend on",
    lead: "Three lines about a contract you actually call.",
    fields: [
      { id: "api", label: "The API, and one operation you call" },
      { id: "uses", label: "The fields you send and the fields you read" },
      { id: "risk", label: "One change to it that would break you" }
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
    ready: "Read the API contract is ready. Step 1 of 7.",
    selectedField: function (name, needed) {
      return name + " selected. " + needed + ".";
    },
    selectedOp: function (method, path) {
      return method + " " + path + " selected.";
    },
    selectedConsumer: function (name, what) { return name + ". " + what; },
    selectedChange: function (what) { return what; },
    included: function (name, state) { return name + ": " + state + "."; },
    answered: function (code) { return "The order service answers " + code; },
    applied: function (what, count) {
      return what + " " + count + " consumers break.";
    },
    cleared: "The change was taken back.",
    classed: function (situation, code) {
      return situation + " The order service answers " + code + ".";
    },
    taskDone: function (cue, body) { return cue + ". " + body; },
    stateDone: "This step is complete. Continue when you are ready.",
    finished: "Last step. The recap, four questions, and an API of your own."
  },

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "Every change you applied and who it broke, the four questions to ask of " +
    "a contract, and the three lines you wrote about an API you depend on.",
  artefactNotReady:
    "Work through to the recap first. The note carries the changes you " +
    "tried, so there is nothing to put in it yet.",

  artefactHeading: "Reading an API contract",
  artefactIntro:
    "Written against an invented order API. Every field, value and consumer " +
    "in it was declared for the activity.",
  artefactChangesHeading: "Changes I applied, and who they broke",
  artefactAskHeading: "Four questions to ask of any contract",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "An API I depend on",
  artefactNothingApplied: "No change was applied in this run.",
  artefactNote:
    "From an invented example, simplified. No contract format was taught, " +
    "and no product or vendor is named."
};
