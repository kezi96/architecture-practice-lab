/* =========================================================================
   The token that opened the wrong door — learner copy and the scanner

   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that a token being valid and a caller being allowed to
   do something are two different decisions, taken in two different places,
   against two different parts of the same token.

   THE ONE COMPUTED THING. Nothing on the page is authored per outcome.

     A run walks the validation gates in declared order. The FIRST gate whose
     test fails stops the token there, and the finance service never sees it.
     If every gate passes, the claims become trusted and the finance service
     decides the requested action on its own: the action's scope must be
     covered by a scope the token carries, and the action's role — where it
     asks for one — must be among the token's roles.

     So a stop is a position in the path, not a label. Four stations, six
     actions, five tokens; none of the verdicts is written down.

   HOW A SCOPE COVERS AN ACTION. A granted scope covers a required scope when
   the two are the same, or when the granted one ends in `.*` and the
   required one begins with the same prefix. That is one convention among
   several and the limits say so. It is here because it is what makes an
   over-broad grant VISIBLE: `invoices.*` turns on three actions at once, and
   the reporting service needed one of them.

   THE GUARDRAILS THIS COPY KEEPS
     * a token is evidence, not a password, and not permission;
     * a valid token is refused by the application without anything being
       wrong with the token;
     * the five tokens do not carry the same claims as each other — one has
       no roles claim at all;
     * no encoding, no signature algorithm, no grant type and no sign-in
       protocol appears anywhere;
     * nothing here is a real token and no product is named.
   ========================================================================= */

var SCANNER_RULES = {
  /* A valid token that the finance service refuses, so "valid" and "allowed"
     can be told apart on the board rather than in a sentence. */
  requireValidButDenied: true,
  /* An action that asks for a role as well as a scope, and one that asks for
     a scope alone, so a role is not learnt as another word for a scope. */
  requireRoleGate: true,
  /* A scope that covers more than one action, so over-broad is something the
     learner watches happen. */
  requireWideScope: true
};

var COPY = {

  /* --- the scanner -------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `claim-decision`. */
  scanner: {

    service: "Finance service",
    audience: "finance-api",
    issuer: "idp.internal",

    /* The six claims the board draws. `name` is what appears on the token. */
    claims: [
      {
        id: "clm-iss",
        name: "iss",
        label: "Issuer",
        what: "Which identity provider issued this token. The finance " +
          "service trusts one of them."
      },
      {
        id: "clm-sub",
        name: "sub",
        label: "Subject",
        what: "Who or what the token is about. Here it is a service " +
          "account, not a person."
      },
      {
        id: "clm-aud",
        name: "aud",
        label: "Audience",
        what: "Which API this token was issued for. A token issued for " +
          "another API is not evidence here."
      },
      {
        id: "clm-exp",
        name: "exp",
        label: "Expires",
        what: "When the token stops being accepted. The request carries a " +
          "time; the gate compares the two."
      },
      {
        id: "clm-scope",
        name: "scope",
        label: "Scope",
        what: "What the caller asked to be allowed to do, and the issuer " +
          "agreed to. The finance service reads it."
      },
      {
        id: "clm-roles",
        name: "roles",
        label: "Roles",
        what: "What the subject is in the organisation. Some actions ask " +
          "for one; not every token carries this claim."
      }
    ],

    /* The validation gates, in the order they run. The first one that fails
       stops the token, and nothing after it is reached. */
    gates: [
      {
        id: "gate-issuer",
        name: "Issuer gate",
        reads: "clm-iss",
        asks: "Did an identity provider this service trusts issue it?",
        passLine: "Issued by idp.internal, which the finance service trusts.",
        stopLine: "Issued somewhere the finance service does not trust, so " +
          "nothing on the token counts as evidence."
      },
      {
        id: "gate-expiry",
        name: "Expiry gate",
        reads: "clm-exp",
        asks: "Is it still inside its lifetime?",
        passLine: "The request is at 13:20 and the token runs to 14:05.",
        stopLine: "The token ran out at 12:40 and the request is at 13:20. " +
          "Nothing about who the caller is has changed; the evidence is " +
          "simply out of date."
      },
      {
        id: "gate-audience",
        name: "Audience gate",
        reads: "clm-aud",
        asks: "Was it issued for this API?",
        passLine: "Issued for finance-api, which is this service.",
        stopLine: "Issued for another API. A genuine, unexpired token that " +
          "was never meant for this service is still refused here."
      }
    ],

    /* The application's own decision. Not a validation gate: it runs only
       when every gate above it has passed. */
    decision: {
      id: "gate-app",
      name: "Finance service",
      asks: "Is this caller allowed to do the thing it asked for?",
      reads: ["clm-scope", "clm-roles"]
    },

    /* The scope values the board knows. `wide` says the value ends in .* and
       therefore covers a family rather than one action. */
    scopes: [
      { id: "sc-inv-read", name: "invoices.read",
        what: "Read the invoice list." },
      { id: "sc-inv-export", name: "invoices.export",
        what: "Take a copy of the invoice list out of the service." },
      { id: "sc-inv-write", name: "invoices.write",
        what: "Change an invoice that already exists." },
      { id: "sc-inv-all", name: "invoices.*", wide: true,
        what: "Everything the service files under invoices, including " +
          "whatever is added to it next year." },
      { id: "sc-pay-read", name: "payments.read",
        what: "Read the payment list." },
      { id: "sc-pay-approve", name: "payments.approve",
        what: "Approve a payment for release." },
      { id: "sc-led-close", name: "ledger.close",
        what: "Close an accounting period." }
    ],

    /* The two roles. A role is not a scope: it says what the subject is,
       and the finance service asks for both on the actions that need both. */
    roles: [
      { id: "role-approver", name: "payment-approver",
        what: "A person the finance team has made responsible for releasing " +
          "money." },
      { id: "role-manager", name: "finance-manager",
        what: "A person who can close a period and change a posted " +
          "invoice." }
    ],

    /* The six actions the finance service offers, and what each one asks
       for. Whether a token may do one is derived from the pair. */
    permissions: [
      {
        id: "perm-read-invoices",
        name: "Read the invoice list",
        needs: "sc-inv-read",
        role: null,
        what: "Return every invoice with its number, its total and its state."
      },
      {
        id: "perm-export-invoices",
        name: "Export the invoice list",
        needs: "sc-inv-export",
        role: null,
        what: "Write the whole list to a file the caller then holds itself."
      },
      {
        id: "perm-edit-invoice",
        name: "Change an invoice",
        needs: "sc-inv-write",
        role: null,
        what: "Alter an invoice the service has already issued."
      },
      {
        id: "perm-read-payments",
        name: "Read the payment list",
        needs: "sc-pay-read",
        role: null,
        what: "Return every payment with its amount and its state."
      },
      {
        id: "perm-approve-payment",
        name: "Approve a payment",
        needs: "sc-pay-approve",
        role: "role-approver",
        what: "Release money. The finance service asks for a role here as " +
          "well as a scope."
      },
      {
        id: "perm-close-period",
        name: "Close the accounting period",
        needs: "sc-led-close",
        role: "role-manager",
        what: "Shut the month so nothing else can be posted into it."
      }
    ],

    /* The five tokens. Note that they do not carry the same claims: the
       nightly export token has no roles claim at all. */
    tokens: [
      {
        id: "tok-report",
        name: "Reporting service token",
        holder: "The reporting service, called at 13:20",
        iss: "idp.internal",
        sub: "svc-reporting",
        aud: "finance-api",
        exp: "valid",
        scope: ["sc-inv-read"],
        roles: []
      },
      {
        id: "tok-reader",
        name: "Invoice reader token",
        holder: "A read-only service account the finance team issued",
        iss: "idp.internal",
        sub: "svc-invoice-reader",
        aud: "finance-api",
        exp: "valid",
        scope: ["sc-inv-read"],
        roles: null
      },
      {
        id: "tok-stale",
        name: "Yesterday's reader token",
        holder: "The same service account, presented late",
        iss: "idp.internal",
        sub: "svc-invoice-reader",
        aud: "finance-api",
        exp: "past",
        scope: ["sc-inv-read"],
        roles: null
      },
      {
        id: "tok-portal",
        name: "Partner portal token",
        holder: "A partner's portal, calling on a supplier's behalf",
        iss: "idp.internal",
        sub: "svc-partner-portal",
        aud: "reporting-api",
        exp: "valid",
        scope: ["sc-inv-read"],
        roles: null
      },
      {
        id: "tok-priya",
        name: "Priya Shah's staff token",
        holder: "A finance controller, signed in at her desk",
        iss: "idp.internal",
        sub: "user-pshah",
        aud: "finance-api",
        exp: "valid",
        scope: ["sc-inv-all", "sc-pay-approve"],
        roles: ["role-approver"]
      }
    ],

    /* The values an editable claim can take. A claim with no entry here is
       shown as a value and never as a control. */
    options: {
      "clm-iss": [
        { id: "opt-iss-internal", value: "idp.internal",
          label: "idp.internal" },
        { id: "opt-iss-partner", value: "idp.partner",
          label: "idp.partner" }
      ],
      "clm-aud": [
        { id: "opt-aud-finance", value: "finance-api",
          label: "finance-api" },
        { id: "opt-aud-reporting", value: "reporting-api",
          label: "reporting-api" }
      ],
      "clm-exp": [
        { id: "opt-exp-valid", value: "valid", label: "14:05" },
        { id: "opt-exp-past", value: "past", label: "12:40" }
      ]
    },

    /* Three calls to diagnose. Each names a token and an action; where it
       ended is derived, never declared. The three land on the three
       different answers, in three different positions. */
    diagnoses: [
      {
        id: "dg-portal",
        token: "tok-portal",
        permission: "perm-read-invoices",
        text: "The partner portal presents its token to the finance " +
          "service and asks to read the invoice list."
      },
      {
        id: "dg-reader",
        token: "tok-reader",
        permission: "perm-approve-payment",
        text: "The invoice reader service presents its token and asks to " +
          "approve a payment."
      },
      {
        id: "dg-priya",
        token: "tok-priya",
        permission: "perm-read-invoices",
        text: "Priya Shah's token is presented and asks to read the " +
          "invoice list."
      }
    ]
  },

  title: "The token that opened the wrong door",

  lead:
    "A caller presents a token. Token validation checks that the token is " +
    "genuine, unexpired and meant for this API. The application then makes " +
    "a separate, later decision about whether the caller may do the thing " +
    "it asked for. Change one claim at a time and watch which of the two " +
    "decisions moves.",

  objectives: {
    title: "By the end of this activity",
    lead: "You will be able to:",
    items: [
      "Read the few claims on a token that an architect actually argues " +
        "about: issuer, audience, expiry, scope and role.",
      "Say where token validation ends and where the application's own " +
        "decision begins.",
      "Explain why a genuine, unexpired token is still refused when it was " +
        "issued for another API.",
      "Diagnose a denial: whether the token was refused, or accepted and " +
        "the action refused.",
      "Spot a scope that grants more than the caller needed, and say what " +
        "it opened."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the scanner's own words --------------------------------------------- */

  board: {
    title: "Finance API token scanner",
    note: "Invented API. Every token, claim and action here is written for " +
      "this activity, and no product is named.",

    tokenTitle: "The token presented",
    tokenLead: function (holder) { return holder + "."; },
    claimAbsent: "not on this token",
    claimNone: "none",
    claimLine: function (name, value) { return name + ": " + value; },

    pathTitle: "What happens to it",
    pathLead: "Three gates check the token. The finance service decides the " +
      "action, and only if the token got that far.",
    stageValidation: "Token validation",
    stageApplication: "Application decision",
    hereLabel: "The token is here",
    passed: "Passed",
    stopped: "Stopped here",
    unreached: "Not reached",
    allowed: "Allowed",
    denied: "Denied",
    gateStopLabel: "Stopped",

    trustedTitle: "Trusted claims",
    trustedLead: "What the finance service is now entitled to believe.",
    trustedNone: "Nothing. The token did not get past validation, so the " +
      "finance service has no claims to read and no decision to take.",

    attemptTitle: "The action asked for",
    attemptLabel: "Ask for this one",
    attemptCurrent: "Asked for",

    permsTitle: "What this token can do",
    permsLead: "Every action the finance service offers, judged against the " +
      "token as it stands.",
    needsScope: "Needs scope",
    needsRole: "and role",
    exposure: function (open, total) {
      return "Allowed: " + open + " of " + total + " actions.";
    },
    exposureNone: function (total) {
      return "Allowed: 0 of " + total + ". The token never reached the " +
        "finance service.";
    },

    tokensTitle: "Four tokens",
    tokensLead: "Present each one and read what the finance service does " +
      "with it.",
    presentLabel: "Present it",
    presentedLabel: "On the scanner",
    notPresentedLabel: "Not presented",

    scopeTitle: "Scope claim",
    rolesTitle: "Roles claim",
    grantedYes: "Granted",
    grantedNo: "Not granted",

    diagnosesTitle: "Three calls",
    diagnosesLead: "For each one, say where it ended.",

    editHint: "Change it to:"
  },

  /* Where a run can stop. The learner chooses one of these three for each
     denial; which one is right is derived from the run. */
  stops: [
    {
      id: "stop-validation",
      name: "The token was refused",
      what: "A validation gate stopped it, so the finance service never " +
        "saw the request."
    },
    {
      id: "stop-application",
      name: "The token was accepted and the action refused",
      what: "Every gate passed. The finance service read the claims and " +
        "decided this caller may not do this."
    },
    {
      id: "stop-none",
      name: "It was allowed",
      what: "The token passed validation and carried what the action asks " +
        "for."
    }
  ],

  stopMismatch: {
    "stop-validation": "Nothing about this token is wrong. It passed every " +
      "gate, and what refused the request was the finance service reading " +
      "the claims it had been handed.",
    "stop-application": "The finance service was never asked. A gate " +
      "stopped the token before any claim on it counted as evidence.",
    "stop-none": "The request did not go through. Something refused it, and " +
      "which of the two things it was decides who has to fix it."
  },

  outcomes: {
    stoppedAt: function (gate) {
      return "Stopped at the " + gate + ". The finance service was not asked.";
    },
    allowedBy: function (action) {
      return "Allowed. The finance service ran " + action + ".";
    },
    deniedScope: function (action, scope) {
      return "Denied. " + action + " asks for " + scope +
        ", and no scope on this token covers it.";
    },
    deniedRole: function (action, role) {
      return "Denied. The scope is there. " + action + " also asks for the " +
        role + " role, which this token does not carry.";
    }
  },

  /* Why an action stands where it does. Looked up by reason, never by pair. */
  whyPerm: {
    unreached: "The token did not reach the finance service, so nothing was " +
      "decided about this action either way.",
    allowedExact: "A scope on the token names exactly what this action asks " +
      "for, and the action asks for no role.",
    allowedWide: "A scope on the token ends in .* and this action falls " +
      "inside it. Nobody granted this action; it arrived with the family.",
    allowedRole: "The token carries the scope and the role this action asks " +
      "for.",
    missingScope: "No scope on this token covers what this action asks for.",
    missingRole: "The scope is there. The role is not, and this action asks " +
      "for both."
  },

  readout: {
    title: "Selected",
    empty: "Select a claim, a gate, an action or a token to read it here.",

    claimName: "Claim",
    claimValue: "On this token",
    claimWhat: "What it is",
    claimReadBy: "Read by",
    claimNobody: "Nothing on this board reads it.",

    gateAsks: "What it asks",
    gateReads: "Reads",
    gateNow: "Against this token",

    permWhat: "What it does",
    permNeeds: "Asks for",
    permRole: "And the role",
    permRoleNone: "No role.",
    permNow: "Against this token",
    permWhy: "Why",

    tokenHolder: "Who presents it",
    tokenScope: "Scope",
    tokenRoles: "Roles",
    tokenNow: "Against the finance API",
    tokenCan: "Actions allowed"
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
    claim: {
      term: "Claim",
      definition:
        "One statement inside a token, such as who it is about or what API " +
        "it is for. A claim is only worth anything once the token it sits " +
        "in has been validated."
    },
    tokenValidation: {
      term: "Token validation",
      definition:
        "Checking that a token is genuine, unexpired and meant for this " +
        "API. It answers whether the evidence counts, not what the caller " +
        "may do."
    },
    audience: {
      term: "Audience",
      definition:
        "The API a token was issued for. A service that accepts a token " +
        "issued for a different API accepts evidence nobody meant it to see."
    },
    scope: {
      term: "Scope",
      definition:
        "What the caller asked to be allowed to do, written into the token " +
        "when it was issued. It narrows what the token can be used for; it " +
        "does not by itself grant anything."
    },
    role: {
      term: "Role",
      definition:
        "What the subject is in the organisation, rather than what one " +
        "caller asked for. An application may ask for a role, a scope, or " +
        "both."
    },
    leastPrivilege: {
      term: "Least privilege",
      definition:
        "Granting the narrowest permission that does the job. The cost of " +
        "a wider one is paid on the day the token is stolen or misused."
    }
  },

  /* --- the eight states ---------------------------------------------------
     `present` is the token the state starts from; `edit` lists the claims
     that become controls; `attempt` is the action asked for. */

  states: [

    /* S1 ORIENT ------------------------------------------------------------ */
    {
      signal: "Claim",
      title: "One token, and two decisions",
      keyTerms: ["claim", "tokenValidation"],
      present: "tok-report",
      attempt: "perm-read-invoices",
      body: [
        "The reporting service calls the finance API and presents a token. " +
        "A token is a signed set of [[claim|claims]] issued by an identity " +
        "provider. It is evidence, not a password: anybody holding it can " +
        "present it, which is why it expires and why it says which API it " +
        "is for.",
        "[[tokenValidation|Token validation]] runs first, at three gates. " +
        "The finance service decides the action afterwards, and only if the " +
        "token reached it.",
        "Select a claim, then a gate, then an action, and read what each " +
        "one is."
      ],
      tasks: [
        {
          id: "task-read-three",
          kind: "readParts",
          text: "Read a claim, a gate and an action.",
          done: {
            cue: "Two decisions, and they read different claims",
            body: [
              "The gates read iss, exp and aud. The finance service reads " +
              "scope and roles. No gate reads a scope, and the finance " +
              "service does not re-check the expiry.",
              "That split is the whole architecture. Everything else in " +
              "this activity is a consequence of it."
            ]
          }
        }
      ],
      action: "See one token presented"
    },

    /* S2 WORKED ------------------------------------------------------------- */
    {
      signal: null,
      title: "One run through, and one that stops",
      present: "tok-report",
      attempt: "perm-read-invoices",
      body: [
        "The same token, asking to read the invoice list.",
        "Watch it go through, and then watch what one changed claim does to " +
        "it."
      ],
      workedIntro: "Present the token",
      worked: {
        stages: [
          {
            token: { exp: "valid" },
            select: { kind: "perm", id: "perm-read-invoices" },
            next: "Next: let the token expire and present it again",
            cue: "Through all three gates, and allowed",
            body: [
              "Every gate passed, so the claims became trusted and the " +
              "finance service read them. invoices.read is on the token and " +
              "the action asks for nothing else, so the invoice list is " +
              "returned.",
              "Two separate yeses. The gates said this evidence counts; the " +
              "finance service said this caller may do this."
            ]
          },
          {
            token: { exp: "past" },
            select: { kind: "gate", id: "gate-expiry" },
            next: null,
            cue: "Stopped at the expiry gate",
            body: [
              "One claim changed. The token is still genuine, still issued " +
              "for this API, and still says invoices.read — and none of " +
              "that is read, because the run ended two stations earlier.",
              "The finance service was not consulted and cannot tell you " +
              "why. Every action on the board says the same thing: not " +
              "reached."
            ]
          }
        ]
      },
      principle: {
        cue: "Validation first, and then a separate question",
        body: [
          "A gate answers whether the token counts as evidence. Nothing at " +
          "that end of the path knows what an invoice is.",
          "The finance service answers what this caller may do. It only " +
          "ever runs on claims that have already been validated, which is " +
          "why the order is not an implementation detail."
        ]
      }
    },

    /* S3 THE LEARNER ACTS, ON VALIDATION ------------------------------------- */
    {
      signal: "Audience",
      title: "A genuine token for the wrong API",
      keyTerms: ["audience"],
      present: "tok-report",
      attempt: "perm-read-invoices",
      edit: ["clm-aud", "clm-iss"],
      body: [
        "The [[audience]] claim says which API a token was issued for. " +
        "Change it and watch where the run ends.",
        "Then put it back and change the issuer instead."
      ],
      hint: "The gates run left to right. The first one that fails is where " +
        "the token stops.",
      tasks: [
        {
          id: "task-audience",
          kind: "claimIs",
          claim: "clm-aud",
          value: "reporting-api",
          text: "Set aud to reporting-api.",
          done: {
            cue: "Stopped at the audience gate",
            body: [
              "Nothing is wrong with this token. It is genuine, it has not " +
              "expired, and the reporting service really did get it from " +
              "the identity provider — for a different API.",
              "A service that skips this gate accepts tokens meant for " +
              "every other service the same identity provider issues for."
            ]
          }
        },
        {
          id: "task-issuer",
          kind: "claimIs",
          claim: "clm-iss",
          value: "idp.partner",
          text: "Put aud back, then set iss to idp.partner.",
          needs: [{ claim: "clm-aud", value: "finance-api" }],
          done: {
            cue: "Stopped one station earlier",
            body: [
              "The audience gate is fine now and is never reached. An " +
              "issuer the finance service does not trust means nothing on " +
              "the token is evidence of anything, including the audience " +
              "claim that says it is for this API.",
              "Anybody can write finance-api into a token. Which identity " +
              "provider signed it is what makes the claim worth reading."
            ]
          }
        }
      ],
      principle: {
        cue: "A valid token is valid for something in particular",
        body: [
          "Genuine, unexpired and for this API are three separate " +
          "questions, and a token can pass two of them.",
          "The gate order is what makes a denial diagnosable: the token " +
          "stops at the first thing that is wrong, and the gates after it " +
          "never ran."
        ]
      }
    },

    /* S4 VALID, AND STILL DENIED ---------------------------------------------- */
    {
      signal: "Scope",
      title: "Past every gate, and refused anyway",
      keyTerms: ["scope", "role"],
      present: "tok-report",
      attempt: "perm-approve-payment",
      edit: ["clm-scope", "clm-roles"],
      scopeChips: ["sc-inv-read", "sc-pay-read", "sc-pay-approve"],
      roleChips: ["role-approver"],
      body: [
        "The token is valid again, and this time the reporting service asks " +
        "to approve a payment. It passes all three gates and is refused.",
        "The finance service reads two claims here. [[scope]] says what the " +
        "caller asked to be allowed to do. A [[role]] says what the subject " +
        "is. Grant them one at a time."
      ],
      hint: "Read the answer under the finance service after each change. " +
        "It names what is still missing.",
      tasks: [
        {
          id: "task-scope",
          kind: "scopeIs",
          scopes: ["sc-inv-read", "sc-pay-approve"],
          text: "Grant payments.approve as well as invoices.read.",
          done: {
            cue: "Still denied, and now for a different reason",
            body: [
              "The scope is there and the answer changed: approving a " +
              "payment asks for the payment-approver role as well, and this " +
              "token carries no roles at all.",
              "A scope is what one caller asked for. A role is what the " +
              "subject is. An application is entitled to want both, and " +
              "many do for anything that moves money."
            ]
          }
        },
        {
          id: "task-role",
          kind: "roleIs",
          roles: ["role-approver"],
          text: "Now grant the payment-approver role.",
          done: {
            cue: "Allowed, by the finance service and by nothing else",
            body: [
              "Not one gate behaved differently across those three runs. " +
              "The token was valid the whole time, and what moved was the " +
              "finance service's answer.",
              "This is the sentence the activity exists for: a valid token " +
              "is not permission to do everything, and it is often not " +
              "permission to do the thing that was asked."
            ]
          }
        }
      ],
      principle: {
        cue: "Validation says the evidence counts; the application says what it buys",
        body: [
          "A service that treats a valid token as a yes has one decision " +
          "where it needs two, and the one it kept is the one that knows " +
          "nothing about invoices.",
          "Which is why a denial is worth reading carefully. Refused at a " +
          "gate is somebody's identity configuration. Refused by the " +
          "application is somebody's permission."
        ]
      }
    },

    /* S5 LEAST PRIVILEGE ------------------------------------------------------- */
    {
      signal: "Least privilege",
      title: "One wider scope, and three doors",
      keyTerms: ["leastPrivilege"],
      present: "tok-report",
      attempt: "perm-read-invoices",
      edit: ["clm-scope"],
      scopeChips: ["sc-inv-read", "sc-inv-export", "sc-inv-all"],
      body: [
        "The reporting service reads invoices. Somebody is about to widen " +
        "its token because a second report needs the export.",
        "Watch the count under the action list."
      ],
      tasks: [
        {
          id: "task-wide",
          kind: "scopeIs",
          scopes: ["sc-inv-all"],
          text: "Replace invoices.read with invoices.*.",
          done: {
            cue: "One grant, three actions",
            body: [
              "invoices.* covers everything filed under invoices, so " +
              "changing an invoice arrived with the export nobody asked " +
              "about. It will also cover whatever the finance team files " +
              "under invoices next year, without anybody revisiting this " +
              "token.",
              "A scope that ends in .* is one convention among several. " +
              "What travels between them is the shape of the mistake."
            ]
          }
        },
        {
          id: "task-tight",
          kind: "scopeIs",
          scopes: ["sc-inv-read", "sc-inv-export"],
          text: "Now grant invoices.read and invoices.export instead.",
          done: {
            cue: "Two actions, and both of them wanted",
            body: [
              "The second report works and changing an invoice does not. " +
              "The token is longer to write and there is nothing on it " +
              "nobody asked for.",
              "[[leastPrivilege|Least privilege]] costs a line in a " +
              "configuration file today and is worth having on the day the " +
              "token turns up somewhere it should not be."
            ]
          }
        }
      ],
      principle: {
        cue: "A scope is a blast radius",
        body: [
          "A token is presented by whoever holds it. If it is logged, " +
          "copied into a support ticket, or read out of a compromised " +
          "container, everything in its scope is available for as long as " +
          "the token has left to run.",
          "Which makes the width of the grant, and the length of the " +
          "expiry, the two things worth arguing about."
        ]
      }
    },

    /* S6 THE CHALLENGE --------------------------------------------------------- */
    {
      signal: null,
      title: "Four tokens, and one nightly job",
      tokens: ["tok-reader", "tok-stale", "tok-portal", "tok-priya"],
      present: "tok-report",
      attempt: "perm-read-invoices",
      body: [
        "A nightly job has to read the invoice list from the finance API and " +
        "must not be able to approve a payment. The reporting service's own " +
        "token is still on the scanner and belongs to a different job.",
        "Four other tokens are available. Present each one, then leave the " +
        "one the nightly job should use."
      ],
      tasks: [
        {
          id: "task-try-tokens",
          kind: "triedAll",
          text: "Present each of the four tokens.",
          done: {
            cue: "Three are wrong in three different ways",
            body: [
              "One expired, so it never reaches the finance service. One " +
              "was issued for another API, so it does not either. One " +
              "reaches the finance service and can approve a payment, which " +
              "is the failure nobody notices, because reading the invoice " +
              "list works perfectly.",
              "Two of those denials are identity configuration and one is " +
              "an over-broad grant. They look the same from the job's log."
            ]
          }
        },
        {
          id: "task-choose",
          kind: "presented",
          token: "tok-reader",
          text: "Leave the token the nightly job should use.",
          done: {
            cue: "Reads invoices, cannot approve anything",
            body: [
              "It reaches the finance service, invoices.read covers the one " +
              "action the job needs, and nothing on it covers a payment.",
              "This token carries no roles claim at all. Tokens from one " +
              "identity provider do not all have the same claims, and an " +
              "application that assumes they do breaks on the first service " +
              "account."
            ]
          }
        }
      ],
      principle: {
        cue: "Choose the token by what it may do, not by whether it works",
        body: [
          "Priya Shah's token would have made the nightly job run tonight. " +
          "It also puts payment approval inside a job nobody watches.",
          "The question to ask of any credential is not does it work. It is " +
          "what else does it open."
        ]
      }
    },

    /* S7 DIAGNOSE --------------------------------------------------------------- */
    {
      signal: null,
      title: "Three calls, and where each one ended",
      present: "tok-reader",
      attempt: "perm-read-invoices",
      diagnoses: true,
      body: [
        "Three calls reached the finance API. Two of them were refused, and " +
        "the two refusals are not the same event.",
        "The scanner still holds the token you left on it, and the three " +
        "cases below carry tokens of their own. Say where each one ended."
      ],
      tasks: [
        {
          id: "task-diagnose",
          kind: "diagnosedAll",
          text: "Say where all three ended.",
          done: {
            cue: "Two refusals, and they go to different teams",
            body: [
              "A token refused at a gate is a question for whoever issues " +
              "tokens: wrong audience, expired, or an issuer this service " +
              "does not trust. Nothing inside the finance service fixes it.",
              "A request refused by the finance service is a question about " +
              "permission: the token was accepted and this caller may not " +
              "do this. Sending that one to the identity team wastes a day."
            ]
          }
        }
      ],
      principle: {
        cue: "Read the refusal before you route it",
        body: [
          "The two refusals arrive at a caller looking similar. One says " +
          "your evidence was refused; the other says your evidence was " +
          "accepted and the answer is still no.",
          "The third call shows why the over-broad token is the hardest to " +
          "find: it works. Priya Shah's token reads the invoice list " +
          "perfectly, and nothing in that run says what else it opens."
        ]
      }
    },

    /* S8 RECAP ------------------------------------------------------------------ */
    {
      signal: null,
      title: "Validate the evidence, then authorise the action",
      recap: true,
      retrieval: true,
      ownWork: true,
      body: [
        "Token validation asks whether the evidence counts. The application " +
        "asks what this caller may do with it. A valid token answers the " +
        "first question and none of the second.",
        "Write three lines about a token your own systems accept."
      ],
      closing: [
        "Every token you presented is in the note below, with what it could " +
        "do and where it stopped."
      ]
    }
  ],

  recap: {
    askTitle: "Four questions to ask of any token",
    askLines: [
      "Who issued it, and does this service trust that issuer? Nothing else " +
        "on the token means anything until that is settled.",
      "Which API is it for, and how long does it last? A token that is " +
        "genuine and not for you is still refused.",
      "What does the application read to decide the action — a scope, a " +
        "role, or both? That is a different decision from validation, taken " +
        "somewhere else.",
      "What else does this token open? Count the actions it allows, not the " +
        "one it was issued for."
    ],
    limitsTitle: "What this scanner does not settle",
    limitLines: [
      "How a token is encoded or how a signature is checked. Both were left " +
        "out on purpose; the architecture is the same whichever is used.",
      "How the caller got the token. Sign-in, consent and machine-to-machine " +
        "issuing are separate subjects with their own failure modes.",
      "How permissions should be modelled. Scopes and roles here are two " +
        "claims an application reads, not a recommended design.",
      "Whether scopes ending in .* are a good idea. They are one convention; " +
        "some systems have no wildcard at all, and the over-granting they " +
        "make visible happens either way."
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
        id: "ret-valid",
        text: "A service checks the signature, the issuer, the audience and " +
          "the expiry, and then runs whatever was asked. What is missing?",
        options: [
          {
            id: "ret-valid-a",
            text: "Nothing — a valid token is what authorisation means",
            fits: false,
            why: "Then every caller the identity provider issues a token to " +
              "can do everything the service offers. Validation says the " +
              "evidence counts; it says nothing about the action."
          },
          {
            id: "ret-valid-b",
            text: "A decision about whether this caller may do this action",
            fits: true,
            why: "The claims are trustworthy now, which is the point of " +
              "validating them. Reading scope or role and deciding the " +
              "action is a second question, and it belongs to the service."
          },
          {
            id: "ret-valid-c",
            text: "A second check of the signature after the action runs",
            fits: false,
            why: "Checking the same thing twice answers the same question " +
              "twice. What was never asked is what the caller may do."
          }
        ]
      },
      {
        id: "ret-audience",
        text: "A service accepts any token its identity provider issued, " +
          "without reading the audience claim. What has it done?",
        options: [
          {
            id: "ret-audience-a",
            text: "Made itself reachable by every caller of every other " +
              "service that provider issues for",
            fits: true,
            why: "A token issued for the reporting API is now evidence at " +
              "the finance API. Whoever holds one can present it here, and " +
              "the audience claim was the thing that would have said no."
          },
          {
            id: "ret-audience-b",
            text: "Nothing much — the issuer is trusted, so the token is " +
              "trustworthy",
            fits: false,
            why: "It is trustworthy about what it says, and what it says is " +
              "that it was issued for another API. Trusting the issuer is " +
              "what makes that claim worth reading."
          },
          {
            id: "ret-audience-c",
            text: "Broken sign-in for its own callers",
            fits: false,
            why: "Its own callers are unaffected; their tokens name this " +
              "API and pass either way. What changed is who else gets in."
          }
        ]
      },
      {
        id: "ret-denial",
        text: "A caller gets a refusal from an API. Why is it worth knowing " +
          "whether validation or the application refused it?",
        options: [
          {
            id: "ret-denial-a",
            text: "It is not — a refusal is a refusal and the caller has to " +
              "stop either way",
            fits: false,
            why: "The caller stops either way and somebody has to fix it. " +
              "One is a token the identity provider issues wrongly; the " +
              "other is a permission in the application."
          },
          {
            id: "ret-denial-b",
            text: "Because retrying works for one of them",
            fits: false,
            why: "Neither is fixed by retrying with the same token. An " +
              "expired token might be fixed by getting a new one, which is " +
              "not the same as repeating the call."
          },
          {
            id: "ret-denial-c",
            text: "Because they are fixed by different people, in different " +
              "systems",
            fits: true,
            why: "Refused at a gate is issuer, audience or expiry, and " +
              "lives with whoever issues tokens. Refused by the application " +
              "is a permission, and lives with whoever owns the API."
          }
        ]
      },
      {
        id: "ret-scope",
        text: "A team widens a service's scope from invoices.read to " +
          "invoices.* so a new report can export. What have they bought?",
        options: [
          {
            id: "ret-scope-a",
            text: "The export, and every other invoice action the API has " +
              "or later adds",
            fits: true,
            why: "The grant is a family, not a list. Whatever the finance " +
              "team files under invoices next year is inside it, and " +
              "nobody will revisit the token to notice."
          },
          {
            id: "ret-scope-b",
            text: "Only the export, because that is the only extra thing " +
              "the report calls",
            fits: false,
            why: "What the report calls and what the token permits are " +
              "different things. The scope is what anybody holding the " +
              "token may do with it."
          },
          {
            id: "ret-scope-c",
            text: "Nothing extra, as long as the roles claim stays empty",
            fits: false,
            why: "Only the actions that ask for a role are held back by an " +
              "empty roles claim. Reading, exporting and changing an " +
              "invoice ask for a scope alone."
          }
        ]
      },
      {
        id: "ret-claims",
        text: "An application reads the roles claim on every token it " +
          "accepts. One caller is a service account. What should it expect?",
        options: [
          {
            id: "ret-claims-a",
            text: "The same claims as a person's token, with the roles list " +
              "empty",
            fits: false,
            why: "Sometimes, and it is not safe to assume. An empty list " +
              "and an absent claim are different things, and code that " +
              "reads one and gets the other fails on the first service " +
              "account."
          },
          {
            id: "ret-claims-b",
            text: "That the claim may not be there at all",
            fits: true,
            why: "A service account has no roles in an organisation. Which " +
              "claims a token carries depends on who it is about and how it " +
              "was issued, and an application has to cope with both."
          },
          {
            id: "ret-claims-c",
            text: "That the identity provider will add a default role",
            fits: false,
            why: "Some do, and relying on it puts a permission decision in " +
              "the identity provider's default configuration, where nobody " +
              "reviewing the API will find it."
          }
        ]
      }
    ]
  },

  found: {
    title: "What each token could do",
    lead: "One line for each token you presented.",
    line: function (name, where, count) {
      return name + " — " + where + " Actions allowed: " + count + ".";
    },
    stoppedAt: function (gate) { return "Stopped at the " + gate + "."; },
    reached: "Reached the finance service."
  },

  ownWork: {
    title: "A token your systems accept",
    lead: "Three lines about an access decision you actually depend on.",
    fields: [
      { id: "who", label: "The API, and who presents a token to it" },
      { id: "checks", label: "What it validates, and what it reads to " +
        "decide the action" },
      { id: "wide", label: "One permission on it that is wider than the job " +
        "needs" }
    ],
    previewTitle: "Your three lines so far",
    fieldEmpty: "Empty",
    fieldSaved: "In the note",
    lineCount: function (written, total) {
      return written + " of " + total + " lines written.";
    },
    action: "Go to the note",
    confirmed: function (count) {
      return count + " lines are in the note below. Copy or download it.";
    },
    note: "Nothing you type leaves your browser."
  },

  announce: {
    ready: "The token that opened the wrong door is ready. Step 1 of 8.",
    selectedClaim: function (name, value) {
      return name + " selected. Value: " + value + ".";
    },
    selectedGate: function (name, state) { return name + ". " + state + "."; },
    selectedPerm: function (name, state) { return name + ". " + state + "."; },
    selectedToken: function (name, holder) { return name + ". " + holder; },
    claimSet: function (name, value) {
      return name + " set to " + value + ".";
    },
    scopeSet: function (name, state) { return name + ": " + state + "."; },
    roleSet: function (name, state) { return name + ": " + state + "."; },
    attempted: function (name) { return "Asking for " + name + "."; },
    ran: function (line) { return line; },
    presented: function (name, count) {
      return name + " presented. " + count + " actions allowed.";
    },
    diagnosed: function (text, name) { return text + " " + name + "."; },
    taskDone: function (cue, body) { return cue + ". " + body; },
    stateDone: "This step is complete. Continue when you are ready.",
    finished: "Last step. The recap, five questions, and a token of your own."
  },

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "Every token you presented and what it could do, the four questions to " +
    "ask of a token, and the three lines you wrote about your own.",
  artefactNotReady:
    "Work through to the recap first. The note carries the tokens you " +
    "presented, so there is nothing to put in it yet.",

  artefactHeading: "Reading a token, and the two decisions after it",
  artefactIntro:
    "Written against an invented finance API. Every token, claim and action " +
    "in it was declared for the activity.",
  artefactTokensHeading: "Tokens I presented, and what each could do",
  artefactAskHeading: "Four questions to ask of any token",
  artefactLimitsHeading: "What this does not settle",
  artefactOwnHeading: "A token my systems accept",
  artefactNothingPresented: "No token was presented in this run.",
  artefactNote:
    "From an invented example, simplified. No encoding, signature algorithm " +
    "or sign-in protocol was taught, and no product or vendor is named."
};
