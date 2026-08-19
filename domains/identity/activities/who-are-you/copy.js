/* =========================================================================
   Who are you, and who says so? — learner copy and the flow data
   -------------------------------------------------------------------------
   Every learner-facing sentence in this activity is in COPY. Read it top to
   bottom and you have read everything a learner is ever shown.

   THE TEACHING MODEL is Guided Technical Apprenticeship, defined in
   docs/interactive-learning-standard.md: orient, pre-teach only what the next
   step needs, show one worked example, let the learner do one, show the
   consequence, name the principle after it has been felt, repeat with less
   support, recap. Ten states, learner-paced.

   THE ARGUMENT, IN ONE LINE. "Who are you?" and "What may you do?" are two
   questions, answered by two different parties, and a flow can stop at either
   of them. Everything below serves that and nothing else.

   THE SIX STATEMENTS THAT ARE EASY TO WRITE AND WRONG. Each one is a sentence
   this activity could have written without noticing, and each is false:

     "Authentication proves who        It checks evidence. Evidence can be
      somebody is."                    stolen, shared or out of date. Every
                                       line here says checked, never proved.
     "A token is an encrypted          The password is checked at the identity
      password."                       provider and does not travel to the
                                       application. A token carries claims
                                       about the account, and the application
                                       validates it before using them.
     "A token carries permissions."    It says which groups the account is in.
                                       What a group may do is the expenses
                                       application's own rule, and state five
                                       exists to make that visible.
     "The identity provider decides    It authenticates, and it says which
      what each application allows."   groups an account is in. It decides
                                       nothing about the expenses
                                       application's actions.
     "Signing in gets you in."         State four signs in perfectly well and
                                       is refused three steps later.
     "Single sign-on sends one         The password is checked in one place.
      password to every application."  Applications receive evidence that the
                                       check happened. Said once, in state
                                       nine, as a denial rather than a claim.

   AND ONE ABOUT THE SESSION. A session is the expenses application's
   continuing interaction with a signed-in user. It is not the token, and it is
   not what authorises the approval: the rule about who may approve is applied
   at the decision step, on every run.

   THE EIGHT TERMS, FOUR AND FOUR. identity, account, authentication and
   authorisation are defined in a visible key-terms block on state two;
   identity provider, credential, token and session on state three. No other
   state carries a key-terms block, which is what keeps this from becoming a
   glossary wall. A term listed in the block on a screen is rendered in the
   teaching panel as plain bold — see components/term-tip.js — so no definition
   is ever on screen twice. On later screens the same term keeps the
   hover-and-focus reminder, and nothing a learner has to DO is ever only in a
   definition.

   WHAT THIS ACTIVITY MUST NOT TEACH: OAuth 2.0, OpenID Connect, SAML, what is
   inside a JWT, claims mapping, RBAC and ABAC, multi-factor implementation,
   conditional access, refreshing a token, certificate authentication, service
   principals, managed identities, federation protocols and Kerberos. One
   protocol is named once, in the recap, only to say that the shape of the flow
   does not depend on which one it is. A learner never needs any of them.

   THE ESTATE IS THE SHARED ONE. Contoso Retail,
   data/estates/retail-reference.json. sys-idp is a vendor SaaS identity
   provider owning staff accounts and group membership; sys-itsm consumes staff
   identity, which is what makes the second application in state nine a fact
   about this estate rather than an invention. The category is the subject and
   the product is only an instance: the vendor example is named once, in state
   three, and nothing here would become wrong if that product were renamed
   tomorrow. The expenses application is a staff application of the same
   organisation and is not in the estate file, because nothing else needs it.

   NOTHING IS MEASURED. No password is checked, no token is issued and no
   timing is modelled. A run is a fixed consequence of three settings, which is
   why the same settings always produce the same board. The delay between steps
   exists to make the order visible and is not a latency figure.
   ========================================================================= */

/* Declared for scripts/check-scenario.py, which reads this file as scenario
   type `identity-flow`. Three opt-ins, each because this activity's argument
   depends on it and would still build without it:

     requireKinds            the two decisions are separate steps, performed by
                             different parties. If they ever collapsed into one
                             step the activity would still run, and would teach
                             the opposite of what it exists to teach.
     requireDistinctStops    a flow that can only end one way cannot show that
                             "denied" is two different failures.
     outcomesInStepOrder     OUTCOMES is declared in flow order and the
                             activity takes the FIRST outcome whose conditions
                             hold, so that order IS the precedence: break the
                             sign-in and the authorisation step is never
                             reached, whatever else is set.

   See the opt-in note in scripts/check-scenario.py. */
var SCENARIO_RULES = {
  requireKinds: ["authentication", "authorisation"],
  requireDistinctStops: 3,
  outcomesInStepOrder: true
};

/* The three lanes of the board, top to bottom. The party performing a stage
   decides which lane its card sits in, and the stage number decides which
   column — which is how "where the decision happened" and "when it happened"
   are drawn rather than asserted. */
var LANES = ["act-user", "act-app", "act-idp"];

var COPY = {

  /* --- page furniture --------------------------------------------------- */

  title: "Who are you, and who says so?",

  lead:
    "Maya Patel is a member of staff. She signs in to an expenses " +
    "application, and a separate service checks her password. Watch one " +
    "sign-in run between the three, then break it in two different places " +
    "and say which of two questions failed: who is this, or what may she do?",

  /* On screen from the first moment, and therefore written without any of the
     eight terms. Two reasons, and the second is the stronger. A definition for
     a word the learner has not met yet is a glossary, and this is not where
     the teaching happens; and a term used here would be a term used before it
     is defined, which is the one thing the language standard will not have.
     Stating the capability rather than the vocabulary is also the better
     objective. */
  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "say which system checked who somebody is, and which system decided what they may do;",
      "read a sign-in as a flow between three parties, and say where it stopped;",
      "read an access failure and say which of those two questions was answered no."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },

  resetMessage: "Cleared. Back to the first step, with nothing run.",

  continueLabel: "Continue",

  /* The control that leads into the recap. "Continue" there implies another
     state is coming; this one says the teaching is done. */
  finishLabel: "Finish",

  /* The control on the recap. Finish has already been pressed to get here,
     so this one says what it does: it takes the learner to the note. */
  takeAwayLabel: "Take this away",

  /* A learner who has just watched a worked example must never have to wonder
     whether that was the whole activity, so the panel names the next step by
     its own title the moment this one is complete. */
  advanceLead: function (nextTitle) {
    return "Step complete. Next: " + nextTitle;
  },

  /* --- the three parties -------------------------------------------------
     The lanes of the board. `holds` is what a party is responsible for and
     never changes; the status line beneath it is what is true right now and
     changes with every run. Two different kinds of statement, so they are two
     lines rather than one. */

  partiesTitle: "The parties in this flow",

  /* THE THIRD PARTY ARRIVES ON STATE THREE, and the first two carry no
     technical term at all. Both facts follow from the same rule: a term is
     defined where it is first needed and is not used before that. The cards
     are on screen from the first moment, so a card that said "no session" or
     that was headed "Identity provider" would put two of the eight terms in
     front of a learner two states before anything defines them.

     Holding the third party back is not a workaround. State three is where
     the expenses application turns out not to be able to answer the first
     question itself, and a third lane appearing at exactly that moment is the
     point being made.

     EVERY LINE NAMES ITS ACTOR. "It does not know who this is" was one of
     these once. It is two pronouns and a demonstrative, and a learner reading
     the board has to work out which system "it" is and which person "this" is
     before they can read the fact. Naming both costs six words and removes
     the puzzle. */
  actors: [
    {
      id: "act-user",
      name: "Maya Patel",
      holds: "A member of the finance team.",
      resting: "Maya has not signed in yet."
    },
    {
      id: "act-app",
      name: "Expenses application",
      holds: "Holds the expense claims, and the rules about who may do what to them.",
      resting: "The expenses application does not yet know which user is signing in."
    },
    {
      id: "act-idp",
      name: "Identity provider",
      holds: "Holds staff accounts, and the groups each account is in.",
      resting: "The identity provider has not been asked anything yet."
    }
  ],

  /* --- the flow ----------------------------------------------------------
     Nine stages in a fixed order, drawn left to right. `actor` performs the
     stage and decides which lane it sits in; `to` is the lane the thing moves
     to; `kind` says what sort of stage it is — and the two kinds that matter
     are authentication and authorisation, because they are the two decisions
     this whole activity is about.

     `what` is the stage, and never changes. `ok` and `stopped` are what it
     produced this time, and do. `carries` is the label on the thing that
     moves, and it is the reason the board can be read without reading the
     board: a learner who takes in nothing but the chips sees CREDENTIAL go to
     the identity provider, TOKEN come back to the expenses application, and
     ACCESS REQUEST go to the expenses application afterwards.

     WHY MAYA PRESENTING HER PASSWORD IS ITS OWN STAGE. It was implicit once,
     folded into the identity provider checking it, and that left the single
     most misread fact in the whole subject to inference: the password does
     not travel through the expenses application. A stage that goes from
     Maya's lane to the identity provider lane, skipping the lane in between,
     says so in the geometry. Nothing else here says it as cheaply.

     THE LOCAL LIST is the same errand with the expenses application checking
     the password itself. It is the comparison in state nine, and it is a
     second list rather than a variation of the first because the difference a
     learner has to see is structural: the credential chip goes to a different
     lane, and one lane ends up with nothing in it at all. */

  flow: {
    start: "act-user",

    steps: [
      {
        id: "step-open",
        actor: "act-user",
        to: "act-app",
        kind: "request",
        carries: "Opens the app",
        what: "Opens the expenses application.",
        ok: null
      },
      {
        id: "step-send",
        actor: "act-app",
        to: "act-idp",
        kind: "redirect",
        carries: "Sign in here",
        what: "Sends Maya to the identity provider.",
        ok: "It stores no password for Maya."
      },
      {
        id: "step-credential",
        actor: "act-user",
        to: "act-idp",
        kind: "credential",
        carries: "Credential",
        what: "Types her password at the identity provider.",
        ok: "The expenses application never sees it."
      },
      {
        id: "step-check",
        actor: "act-idp",
        kind: "authentication",
        carries: null,
        what: "Checks the password against Maya's account.",
        ok: "It matches. The evidence held up.",
        stopped: "It does not match. Nothing is issued."
      },
      {
        id: "step-token",
        actor: "act-idp",
        to: "act-app",
        kind: "evidence",
        carries: "Token",
        what: "Issues a token to the expenses application.",
        ok: null
      },
      {
        id: "step-session",
        actor: "act-app",
        kind: "session",
        carries: "Session",
        what: "Validates the token and starts a session.",
        ok: "It checks where the token came from first."
      },
      {
        id: "step-ask",
        actor: "act-user",
        to: "act-app",
        kind: "request",
        carries: "Access request",
        what: "Asks for an action on a claim.",
        ok: null
      },
      {
        id: "step-decide",
        actor: "act-app",
        kind: "authorisation",
        carries: null,
        what: "Applies its own rule to the groups in the token.",
        ok: null,
        stopped: "Needs Expense approvers. The token does not list it."
      },
      {
        id: "step-do",
        actor: "act-app",
        to: "act-user",
        kind: "result",
        carries: null,
        what: "Carries out the action.",
        ok: null
      }
    ],

    local: [
      {
        id: "step-local-open",
        actor: "act-user",
        to: "act-app",
        kind: "request",
        carries: "Opens the app",
        what: "Opens the expenses application.",
        ok: null
      },
      {
        id: "step-local-type",
        actor: "act-user",
        to: "act-app",
        kind: "credential",
        carries: "Credential",
        what: "Types her password into the application's own form.",
        ok: "Her password goes here, and no further."
      },
      {
        id: "step-local-check",
        actor: "act-app",
        kind: "authentication",
        carries: null,
        what: "Checks it against the password it stores for Maya.",
        ok: "It matches. The evidence held up.",
        stopped: "It does not match. The sign-in is refused."
      },
      {
        id: "step-local-session",
        actor: "act-app",
        kind: "session",
        carries: "Session",
        what: "Starts a session for Maya.",
        ok: "No token to validate: it checked the evidence itself."
      },
      {
        id: "step-local-ask",
        actor: "act-user",
        to: "act-app",
        kind: "request",
        carries: "Access request",
        what: "Asks for an action on a claim.",
        ok: null
      },
      {
        id: "step-local-decide",
        actor: "act-app",
        kind: "authorisation",
        carries: null,
        what: "Applies its own rule to its own list of Maya's groups.",
        ok: null,
        stopped: "Needs Expense approvers. Its own list does not."
      },
      {
        id: "step-local-do",
        actor: "act-app",
        to: "act-user",
        kind: "result",
        carries: null,
        what: "Carries out the action.",
        ok: null
      }
    ]
  },

  /* --- how a run can end -------------------------------------------------
     DECLARED IN FLOW ORDER, and checked to be: the activity takes the first
     outcome whose conditions all hold, so this order is the precedence. Break
     the sign-in and the authorisation step is never reached, whatever the
     other settings say.

     `out-allowed` carries no conditions and is the fallback. A flow that ran
     to the end is the only one that reports access allowed, which is the one
     rule scripts/check-scenario.py enforces for this scenario type. */

  outcomes: [
    {
      id: "out-refused",
      stopsAt: "step-check",
      result: "denied",
      when: { placement: "idp", credential: "old" },
      status: "refused",
      label: "Sign-in refused at the identity provider",
      happened: "The identity provider refused Maya's password, so she never signed in."
    },
    {
      id: "out-denied",
      stopsAt: "step-decide",
      result: "denied",
      when: { placement: "idp", action: "approve", groups: "staff" },
      status: "denied",
      label: "Signed in, and the approval refused by the expenses application",
      happened: "Maya signed in, and the expenses application refused the approval."
    },
    {
      id: "out-allowed",
      stopsAt: null,
      result: "allowed",
      fallback: true,
      status: "allowed",
      label: "Signed in, and the action carried out",
      happened: "Maya signed in, and the expenses application carried out the action."
    },
    {
      id: "out-local-refused",
      stopsAt: "step-local-check",
      result: "denied",
      when: { placement: "local", credential: "old" },
      status: "localRefused",
      label: "Sign-in refused by the expenses application itself",
      happened: "The expenses application refused Maya's password, so she never signed in."
    },
    {
      id: "out-local-denied",
      stopsAt: "step-local-decide",
      result: "denied",
      when: { placement: "local", action: "approve", groups: "staff" },
      status: "localDenied",
      label: "Signed in locally, and the approval refused",
      happened: "Maya signed in, and the expenses application refused the approval."
    }
  ],

  /* --- what is true after a run ------------------------------------------
     The status line on each party card. This is the state layer: the board
     shows the sequence, these say what is true now, and the panel names the
     principle. No one of the three does the job of another. */

  status: {
    allowed: {
      "act-user": "Maya is signed in.",
      "act-app": function (done) {
        return "Session for Maya Patel. " + done;
      },
      "act-idp": "Checked Maya's password, and issued a token."
    },
    refused: {
      "act-user": "Maya is not signed in.",
      "act-app": "No session. The expenses application never received an identity for Maya.",
      "act-idp": "Checked Maya's password. It did not match her account."
    },
    denied: {
      "act-user": "Maya is signed in.",
      "act-app": "Session for Maya Patel. The approval was refused.",
      "act-idp": "Checked Maya's password, and issued a token."
    },
    localAllowed: {
      "act-user": "Maya is signed in.",
      "act-app": function (done) {
        return "Session for Maya Patel. " + done;
      },
      "act-idp": "Took no part in this sign-in."
    },
    localRefused: {
      "act-user": "Maya is not signed in.",
      "act-app": "No session. The expenses application refused the password Maya typed.",
      "act-idp": "Took no part in this sign-in."
    },
    localDenied: {
      "act-user": "Maya is signed in.",
      "act-app": "Session for Maya Patel. The approval was refused.",
      "act-idp": "Took no part in this sign-in."
    }
  },

  /* --- the settings the learner owns -------------------------------------
     Three, each with two values, and every one of them changes what a run does
     on every state that offers a run — so none of them is ever on screen doing
     nothing. The fourth, where the password is checked, belongs to state nine
     alone and is put back the moment the learner leaves it. */

  settings: [
    {
      id: "credential",
      label: "The password Maya types",
      options: [
        { value: "current", text: "Her current one" },
        { value: "old", text: "One she changed last week" }
      ]
    },
    {
      id: "groups",
      label: "The groups Maya's account is in",
      options: [
        { value: "staff", text: "All staff" },
        { value: "approvers", text: "All staff, and Expense approvers" }
      ]
    },
    {
      id: "action",
      label: "What Maya asks the expenses application to do",
      options: [
        { value: "submit", text: "Submit her own claim" },
        { value: "approve", text: "Approve a colleague's claim" }
      ]
    }
  ],

  placement: {
    id: "placement",
    label: "Where the expenses application checks the password",
    options: [
      { value: "idp", text: "At the organisation's identity provider" },
      { value: "local", text: "In its own table of staff passwords" }
    ]
  },

  /* The same three settings as read-only values, for the state before the
     learner owns them. A description list, not a form: there is nothing here
     to press, so nothing here can disappoint. See "Affordance honesty" in
     docs/interactive-learning-standard.md. */
  scenarioTitle: "Settings for this sign-in",

  scenarioNote: "Fixed for the worked example. You set these yourself afterwards.",

  settingsLegend: "Your turn",

  settingsNote: "Change one, then run the flow again.",

  /* --- what the settings produce in a run --------------------------------- */

  actions: {
    submit: {
      asked: "Submit her own claim 4471.",
      done: "Claim 4471 submitted."
    },
    approve: {
      asked: "Approve a colleague's claim 4471.",
      done: "Claim 4471 approved."
    }
  },

  /* Which rule was applied, and what it was applied to. Two versions, because
     under the local arrangement there is no token to read. */
  decisions: {
    idp: {
      submit: "Needs a signed-in member of staff. The token says so.",
      approve: "Needs Expense approvers. The token lists it."
    },
    local: {
      submit: "Needs a signed-in member of staff. Its own list says so.",
      approve: "Needs Expense approvers. Its own list includes it."
    }
  },

  tokenLine: function (groups) {
    return "maya.patel, groups " + groups + ".";
  },

  groupNames: {
    staff: "All staff",
    approvers: "All staff, Expense approvers"
  },

  /* --- the board ---------------------------------------------------------
     THE BOARD IS THE MAIN VISUAL, and it reads left to right. Three lanes,
     one per party, and one column per stage: so time runs across and the
     party runs down, and "which party did this" is answered by which lane the
     card is in rather than by a sentence claiming it.

     The stage number is on every card because a lane is not an order. On a
     narrow screen the lanes stack and the columns become one list, and the
     numbers are then the only thing carrying the sequence — which is why they
     are text rather than a decoration. */

  flowTitle: "Maya signs in, and asks for an action",

  /* TWO EMPTY BOARDS, BECAUSE THERE ARE TWO REASONS FOR ONE. On a state that
     offers a run, saying so is the instruction. On a state that does not, the
     same sentence would promise a control that is not there. */
  flowEmptyReady: function (label) {
    return "Press " + label + " and watch the board fill in from left to " +
      "right.";
  },

  flowEmptyWaiting: "Nothing has run yet.",

  stepLabel: function (number) { return "Stage " + number; },

  stageOf: function (number, total) {
    return "Stage " + number + " of " + total;
  },

  /* Words on the card, every time. The mark and the rule beside them are
     second copies of these, so nothing here rests on colour. "Never happened"
     is not a softer way of saying "Stopped here": a stage that never ran has
     told you nothing at all about itself. */
  stepStates: {
    done: "Happened",
    stopped: "Stopped here",
    notRun: "Never happened"
  },

  marks: {
    done: "✓",
    stopped: "✗",
    notRun: "–"
  },

  /* The two stages where somebody decides something say so, in the lane of
     the party that decided. That is the whole reason the board has lanes. */
  decisionLabels: {
    authentication: "Authentication check",
    authorisation: "Authorisation check"
  },

  /* The question each check answers, under its name. Two elements rather than
     one sentence, because the name is the word the activity is about and the
     question is what makes it mean something — and because one sentence of
     fifty characters in a column this narrow is five lines of the card. */
  decisionQuestions: {
    authentication: "Is the evidence good enough?",
    authorisation: "May this identity do this?"
  },

  /* The banner under the board once a run has finished: the one fact a
     learner should carry away from the picture, in the two words the activity
     is about. Named after the run, never before it. */
  verdicts: {
    allowed: {
      mark: "Allowed",
      line: "Authentication succeeded. Authorisation allowed the action."
    },
    denied: {
      mark: "Denied",
      line: "Authentication succeeded. Authorisation denied the action."
    },
    refused: {
      mark: "Refused",
      line: "Authentication failed. The authorisation check was never reached."
    }
  },

  /* The label on the thing that moves out of the last stage. */
  resultCarries: {
    allowed: "Allowed",
    denied: "Denied"
  },

  /* The mark on an answered classification. The glyph is decoration; the label
     beside it is what a screen reader reads, and the feedback below says the
     same thing again in a sentence. */
  choiceMarks: {
    correct: { glyph: "✓", label: "Where the evidence points" },
    rejected: { glyph: "✗", label: "Ruled out by the evidence" }
  },

  /* What a chip reads as, for anybody who cannot see where it landed. One
     sentence rather than three fragments around the visible parts, because
     "Maya Patel sends to Credential sends to Identity provider" is what three
     fragments produce. */
  chipReading: function (from, what, to) {
    return from + " sends " + what + " to " + to + ".";
  },

  runLabel: "Run the flow",

  workedRunLabel: "Run worked example",

  /* THE SAME CONTROL, AND WHAT IT DOES IS WHAT IT SAYS AT EVERY MOMENT.
     Before a run it starts one; during a run it starts one again from the
     top; after a completed run with nothing changed it replays the same run,
     and says so. Change a setting and it goes back to Run the flow, because
     the next press will not be a replay. */
  replayLabel: "Replay the flow",

  /* The second control, for a learner who would rather move the flow one
     stage at a time than watch it. It is absent once the last stage is drawn,
     because there is then no next stage for it to move to. */
  stepThroughLabel: "Step through",

  nextStageLabel: "Next stage",

  /* --- a run other than the one this state is waiting for ------------------
     TWO SENTENCES, AND NEITHER OF THEM IS ABOUT THE ACTIVITY. What happened,
     named as systems and people doing things; then the control to move and
     the value to move it to, named exactly as they are written on the control
     itself, so the learner can find it by reading rather than by hunting.

     This used to say "Not the run this step is about", and then "This step is
     about a run that ends: signed in, and the approval refused". That is
     authoring language: it describes what the lesson wants rather than what
     the systems did, and — worse — it named no control, so a learner who had
     moved a second setting was told the run was wrong and never told what to
     change. State four became impossible to leave that way. The change lines
     below are computed from the model in activity.js, not authored per state,
     so a state cannot be shipped without them. */

  offTarget: {
    /* The control and the value are quoted rather than folded into the
       sentence, for two reasons. They are then findable by eye on the control
       itself; and "Set what Maya asks the expenses application to do to
       approve a colleague's claim" is a sentence with two toes stepped on. */
    change: function (label, value) {
      return "Set “" + label + "” to “" + value + "”.";
    },
    then: "Then run the flow again."
  },

  /* --- the nutshell definitions ------------------------------------------
     Eight terms, none softened and none assumed. A definition here is a
     REMINDER: every term is explained where it is first needed, and the board
     has always shown the behaviour before the word arrives. A learner who never
     opens one of these can still finish the activity. That is the test. */

  keyTermsTitle: "Key terms",

  glossary: {
    identity: {
      term: "Identity",
      definition:
        "The person or system an account represents. Here it is Maya Patel, " +
        "one member of the finance team."
    },
    account: {
      term: "Account",
      definition:
        "The record a system keeps for one identity. The identity provider " +
        "holds Maya Patel's staff account."
    },
    authentication: {
      term: "Authentication",
      definition:
        "Checking evidence that a party is who it claims to be. It answers " +
        "who, and nothing else."
    },
    authorisation: {
      term: "Authorisation",
      definition:
        "Deciding what an authenticated identity may do. Here the expenses " +
        "application decides it, because it holds the action."
    },
    "identity-provider": {
      term: "Identity provider",
      definition:
        "A service that authenticates identities and gives applications " +
        "evidence of that authentication. It does not decide what an " +
        "application allows."
    },
    credential: {
      term: "Credential",
      definition:
        "The evidence a party presents in support of a claim about who it " +
        "is. A password is one kind."
    },
    token: {
      term: "Token",
      definition:
        "Data the identity provider issues when a sign-in succeeds. It " +
        "carries claims, statements about the account such as which groups " +
        "it is in, and the application validates it before using them."
    },
    session: {
      term: "Session",
      definition:
        "An application's continuing interaction with a user after sign-in, " +
        "so she is not sent to sign in again on every page."
    }
  },

  /* --- the ten states -----------------------------------------------------
     `signal` names the concept a state introduces, rendered as CONCEPT · x.
     Five of the ten carry one; the practice state, the two diagnoses and the
     recap do not, which is what keeps the marker worth reading. */

  states: [

    /* S1 ORIENT ---------------------------------------------------------
       Two parties, not three. The third arrives on state three, at the moment
       the expenses application turns out not to be able to answer the first
       question itself. */
    {
      signal: null,
      title: "Two questions, not one",
      body: [
        "Maya Patel, a member of the finance team, opens the expenses " +
        "application. Before it does anything for her, two questions have to " +
        "be answered: who is this, and what may she do here?",
        "The expenses application answers only one of those questions itself. " +
        "Press Start to see where the other answer comes from."
      ],
      parties: 2,
      action: "Start"
    },

    /* S2 PRE-TEACH: THREE WORDS ------------------------------------------
       Demonstrated, not asked, and on one concrete case before any flow runs.

       THREE JOBS, THREE PLACES, AND NO SENTENCE DOING TWO OF THEM. The
       revealed rows put the three questions on ONE CONCRETE CASE and name
       which word each of them is; the key-terms block under the workspace
       DEFINES those words; and the feedback afterwards adds the one thing
       neither of them says and sends the learner on. An earlier version had
       the rows defining the terms as well as instancing them, and then had the
       feedback restate all three a level higher — the same content in three
       places on one screen, which is exactly what the standard calls a tiring
       screen. */
    {
      signal: "Identity, authentication and authorisation",
      title: "Three words for three different things",
      body: [
        "Signing in looks like one thing. It is three: who the account stands " +
        "for ([[identity]]), whether the evidence, such as a password, really " +
        "is theirs ([[authentication]]), and what they may then do " +
        "([[authorisation]]). Press Split the question to see all three on " +
        "Maya's case."
      ],
      action: "Split the question",
      reveal: {
        aside: {
          title: "One person, one application",
          rows: [
            {
              term: "Who does this account represent?",
              meaning: "Maya Patel, of the finance team. That is her identity."
            },
            {
              term: "Is the evidence good enough?",
              meaning: "The password she types is checked against her account. That check is authentication."
            },
            {
              term: "May she approve a colleague's claim?",
              meaning: "A different question, answered by the expenses application. That decision is authorisation."
            }
          ]
        },
        feedback: {
          cue: "Three questions",
          body: [
            "The third cannot be answered until the first has been. That is " +
            "the only thing the three have in common.",
            "Now run one sign-in, and watch which party produces each answer."
          ]
        }
      },
      parties: 2,
      keyTerms: [
        { key: "identity" },
        { key: "account" },
        { key: "authentication" },
        { key: "authorisation" }
      ]
    },

    /* S3 WORKED EXAMPLE ---------------------------------------------------
       The first sign-in the learner sees succeeds, and is watched rather than
       predicted. The settings are read-only values here, so nothing on screen
       promises a control the learner does not have yet. */
    {
      signal: "Identity provider",
      title: "One sign-in that works",
      body: [
        "The expenses application stores no staff passwords, so it cannot " +
        "answer the first question itself. It relies on the organisation's " +
        "[[identity-provider|identity provider]]: a separate service that " +
        "holds every staff account, checks passwords, and tells applications " +
        "which account signed in. It is the third lane on the board.",
        "Microsoft Entra ID and Okta are both examples of identity providers. " +
        "The flow works the same way whichever provider an organisation uses.",
        "Press Run worked example and watch the board fill in from left to " +
        "right. Two stages are marked as checks: notice which lane each one " +
        "lands in. Step through draws one stage per press instead."
      ],
      settingsMode: "values",
      run: "worked",
      expect: "out-allowed",
      onExpect: {
        cue: "Signed in, and the claim went in",
        body: [
          "Two parties decided something, in two different lanes. The " +
          "identity provider decided the evidence held up. The expenses " +
          "application decided this account may submit its own claim.",
          "The [[token]] is what carried the first decision to the second. It " +
          "says which account signed in and which groups it is in; it does " +
          "not say what the expenses application allows. The application " +
          "checks where the token came from before it reads anything in it."
        ]
      },
      keyTerms: [
        { key: "identity-provider" },
        { key: "credential" },
        { key: "token" },
        { key: "session" }
      ]
    },

    /* S4 SIGNED IN, AND REFUSED ------------------------------------------
       The centre of the activity. Authentication succeeds exactly as it did in
       state three, and the run is refused anyway. */
    {
      signal: "Authorisation",
      title: "Signed in, and refused",
      body: [
        "The settings are yours now. Set “What Maya asks the expenses " +
        "application to do” to “Approve a colleague's claim”, then press Run " +
        "the flow."
      ],
      hint: "The first six stages are the sign-in you just watched, unchanged. The refusal comes later in the flow.",
      settingsMode: "controls",
      run: true,
      expect: "out-denied",
      onExpect: {
        cue: "Refused at the expenses application",
        body: [
          "Nothing in the sign-in changed. The evidence was checked, the " +
          "token was issued, the [[session]] started. The run still ended " +
          "in a refusal, three stages later, in the expenses application's " +
          "lane."
        ]
      },
      principle: {
        cue: "Signing in is not access",
        body: [
          "[[authentication|Authentication]] answers one question: is the " +
          "evidence for this claimed identity good enough. A sign-in that " +
          "succeeds says nothing about what that identity may then do.",
          "Every application still decides its own actions, which is what " +
          "[[authorisation]] is. Being signed in is where that decision " +
          "starts, not where it ends."
        ]
      }
    },

    /* S5 WHERE THE RULE LIVES ---------------------------------------------
       The same action, refused and then allowed, with one fact changed at the
       identity provider. This is the state that stops "the identity provider
       decides what you may do" from surviving the activity. */
    {
      signal: null,
      title: "One fact changes, and the answer changes",
      body: [
        "Now change one fact at the identity provider. Set “The groups " +
        "Maya's account is in” to “All staff, and Expense approvers”, keep " +
        "the same approval request, and press Run the flow."
      ],
      hint: "Watch the token leave the identity provider, and then the authorisation check two stages later.",
      settingsMode: "controls",
      run: true,
      expect: "out-allowed",
      expectSettings: { action: "approve", groups: "approvers" },
      onExpect: {
        cue: "Approved",
        body: [
          "The identity provider records which groups the account is in. The " +
          "expenses application decides that approving a claim needs the " +
          "Expense approvers group.",
          "Two facts, held in two places. The identity provider did not " +
          "decide that Maya may approve anything: it said which groups she " +
          "is in, and the expenses application read that and applied its own " +
          "rule."
        ]
      }
    },

    /* S6 A SIGN-IN THAT FAILS --------------------------------------------
       The hint is withdrawn here. The second kind of failure, stopping before
       the expenses application has an identity at all. */
    {
      signal: "Authentication",
      title: "A sign-in that does not get that far",
      body: [
        "Set “The password Maya types” to “One she changed last week”, and " +
        "press Run the flow."
      ],
      settingsMode: "controls",
      run: true,
      expect: "out-refused",
      onExpect: {
        cue: "Stopped at the identity provider",
        body: [
          "The [[credential]] she presented did not match, so the expenses " +
          "application never had an identity to decide anything about: no " +
          "token, no session, and nothing to apply a rule to.",
          "Her groups are still exactly what they were. Nothing got as far " +
          "as reading them, so they made no difference at all."
        ]
      },
      principle: {
        cue: "Where it stops tells you which question failed",
        body: [
          "A run that stops in the identity provider's lane failed the " +
          "first question. A run that stops in the expenses application's " +
          "lane answered the first and failed the second.",
          "So “access denied” is not one problem. It is two, and they are " +
          "put right in different places by different people."
        ]
      }
    },

    /* S7 GUIDED DIAGNOSIS -------------------------------------------------
       Both kinds have now been demonstrated, with their explanation. The
       incident is read rather than run: a run would answer the question, and
       the board is put away for the same reason — an empty board with no run
       control on it is a promise the state is not keeping. */
    {
      signal: null,
      hideBoard: true,
      title: "Read the incident",
      body: [
        "A ticket arrives from a colleague in the same team. Read it, then " +
        "press the question that failed: Authentication or Authorisation."
      ],
      hint: "One line says how far the colleague got. Another says whether the identity provider is answering at all.",
      aside: {
        title: "Service desk ticket",
        lines: [
          "“The expenses page keeps sending me back to the sign-in screen and " +
          "it will not let me in. Nothing has changed at my end. The person " +
          "next to me signs in fine.”"
        ]
      },
      choices: [
        {
          id: "authentication",
          correct: true,
          feedback: {
            cue: "Authentication",
            body: [
              "They never got past the sign-in, so the expenses application " +
              "received no token and made no access decision at all. The " +
              "evidence for this one account is where to look, and the " +
              "colleague signing in fine says the identity provider is " +
              "answering.",
              "Nothing here is about permissions, because nothing reached " +
              "the step where permissions are read."
            ]
          }
        },
        {
          id: "authorisation",
          feedback: {
            cue: "Not from this evidence",
            body: [
              "An authorisation refusal happens after a sign-in has " +
              "succeeded: the person is inside the application and is told " +
              "they may not do one particular thing. This person cannot get " +
              "in at all.",
              "Read the ticket again and try the other one."
            ]
          }
        }
      ]
    },

    /* S8 REDUCED SUPPORT: DIAGNOSE, THEN PRODUCE --------------------------
       No hint. The classification comes first, because a run before it would
       hand over the answer; the settings open once it is settled.

       THE TITLE NAMES THE TICKET AND THE TASK. It read "And this one" once,
       which meant nothing on its own: a title that only works if you have just
       read the one before it is a fragment leaning on conversation, and a
       learner who comes back to this screen after a break gets nothing from
       it. Every title in this activity names its own subject. */
    {
      signal: null,
      title: "A second ticket, and the run that matches it",
      body: [
        "This ticket is from somebody who has been approving claims for " +
        "months. Read it, then press the question that failed. The settings " +
        "open once you have."
      ],
      aside: {
        title: "Service desk ticket",
        lines: [
          "“I signed in this morning exactly as usual. I opened a claim to " +
          "approve it and was told I cannot approve claims. I approved four " +
          "of them last month.”"
        ]
      },
      choices: [
        {
          id: "authentication",
          feedback: {
            cue: "Not from this evidence",
            body: [
              "They signed in, so the evidence was checked and it held up. A " +
              "person who gets far enough to be told what they may not do has " +
              "already passed the question about who they are.",
              "Read the ticket again and try the other one."
            ]
          }
        },
        {
          id: "authorisation",
          correct: true,
          feedback: {
            cue: "Authorisation",
            body: [
              "The sign-in succeeded, and the refusal came from the expenses " +
              "application's rule about who may approve. Something the rule " +
              "reads has changed, most likely the groups their account is " +
              "in, which is a fact the identity provider holds.",
              "Now produce it. Set the password to “Her current one”, the " +
              "groups to “All staff” and the request to “Approve a " +
              "colleague's claim”, then press Run the flow."
            ]
          }
        }
      ],
      opensAfterChoice: true,
      settingsMode: "controls",
      run: true,
      expect: "out-denied",
      onExpect: {
        cue: "The same shape as the ticket",
        body: [
          "Signed in, and refused at the step where the expenses application " +
          "applies its rule. Changing the password would move the stop into " +
          "the other lane; changing her groups would remove it altogether.",
          "That is what the diagnosis gives you: not “it is broken”, but " +
          "which question was answered no, and so whose fact to go and look " +
          "at."
        ]
      }
    },

    /* S9 THE ARCHITECTURE COMPARISON --------------------------------------
       Run on the same board, so the difference is one lane emptying rather
       than a paragraph claiming something. */
    {
      signal: "Where sign-in lives",
      title: "Two places the password could be checked",
      body: [
        "Applications do not have to work this way. The expenses application " +
        "could keep its own table of staff passwords and check them itself.",
        "Set “Where the expenses application checks the password” to “In " +
        "its own table of staff passwords”, set the request to “Submit her " +
        "own claim”, and press Run the flow."
      ],
      settingsMode: "controls",
      placement: true,
      run: true,
      expect: "out-allowed",
      expectPlacement: "local",
      onExpect: {
        cue: "Same result, one party fewer",
        body: [
          "The identity provider's lane is empty. The expenses application " +
          "checked the password itself and read its own list of her groups, " +
          "so it answered both questions itself."
        ]
      },
      principle: {
        cue: "What each arrangement costs",
        body: [
          "Its own table is the simpler thing to build. Nothing else has to " +
          "be running, nothing has to be agreed between two systems, and a " +
          "small application with a handful of users may never need more " +
          "than that.",
          "In this estate it is the poorer trade. Maya signs in to service " +
          "management as well. With local passwords she keeps a password in " +
          "each application, sign-in policy is set once per application, and " +
          "when she leaves somebody has to remember every one of them. With " +
          "one identity provider there is one account to disable and one " +
          "place to set the policy.",
          "One sign-in that several applications accept is called single " +
          "sign-on. The password is checked in one place; it is not sent to " +
          "each application."
        ]
      }
    },

    /* S10 RECAP -----------------------------------------------------------
       The flow in order with the two decisions marked, the eight words, and
       then what this does not show. The panel carries the two questions and
       the limits; the panel beside it carries the map. Neither repeats the
       other. */
    {
      signal: null,
      title: "Who answered which question",
      body: [
        "Two questions. The identity provider answered the first, from the " +
        "evidence presented and the account it holds. The expenses " +
        "application answered the second, from its own rule and what the " +
        "token told it.",
        "A refusal is only useful once you know which of the two it was.",
        "That is the activity complete. Your note is ready under Take this " +
        "away at the foot of the page. The quick check is optional."
      ],
      recap: true,
      ownWork: true,
      closing: [
        "This is one fictional estate and one simplified flow. The messages " +
        "between an application and an identity provider follow a standard " +
        "protocol (OpenID Connect, in this estate), and the shape above does " +
        "not depend on which one it is.",
        "Nothing here was measured. No password was checked and no token was " +
        "issued: a run is a fixed consequence of three settings, which is why " +
        "the same settings always produce the same board.",
        "Most of the subject is left out. How evidence is strengthened, how a " +
        "token is validated in detail, how permissions are modelled inside an " +
        "application, and what happens when the caller is another system " +
        "rather than a person are all later activities."
      ]
    }
  ],

  /* --- the recap map ------------------------------------------------------
     One line per step, in order, saying who performs it. The two decisions
     carry the question they answer. This is the compact reference the learner
     reads at the end, and the shape the exported note takes. */

  recap: {
    flowTitle: "The flow, in order",
    termsTitle: "The eight words",
    decisionNote: "Decision",
    lines: [
      { party: "Maya Patel", text: "opens the expenses application." },
      { party: "Expenses application", text: "sends her to the identity provider; it stores no password for her." },
      { party: "Identity provider", text: "checks the evidence presented against her account.", decision: "authentication" },
      { party: "Identity provider", text: "issues a token saying which account signed in, and which groups it is in." },
      { party: "Expenses application", text: "validates the token and starts a session." },
      { party: "Maya Patel", text: "asks for an action on a claim." },
      { party: "Expenses application", text: "applies its own rule for that action to the groups in the token.", decision: "authorisation" },
      { party: "Expenses application", text: "carries out the action, or refuses it." }
    ]
  },

  /* --- one of the learner own systems --------------------------------------
     Three fields, and the point of them is that the two questions are worth
     asking about a system nobody here has seen. Empty fields are simply left
     out of the exported note.

     No apostrophe appears in any comment inside COPY. scripts/check-copy.py
     finds the end of this object by counting braces and skipping strings, and
     it does not strip comments first — so a lone apostrophe in one starts a
     string that runs to the next one, and every brace in between stops being
     counted. Found by writing one. */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Answer these for an application you work on. They go into the note you " +
      "take away; leave them blank and the note leaves them out.",
    fields: [
      { id: "app", label: "An application you work on" },
      { id: "authn", label: "Which system checks who its users are?" },
      { id: "authz", label: "Which system decides what each of them may do there?" }
    ]
  },

  /* --- the quick check ----------------------------------------------------
     Four questions, one at a time, on the distinctions the states did not put
     to the learner directly. Nothing is counted: there is no score here,
     because there is no score anywhere in this product.

     The fitting answer sits at position 2, 3, 1 and 2. Authored, never
     shuffled: a runtime shuffle would give two learners different pages and
     would change under a reload. */

  quickCheck: {
    title: "Quick check",
    lead: "Four questions. Nothing is scored, and you can leave at any point.",
    progress: function (at, total) {
      return "Question " + at + " of " + total + ".";
    },
    nextLabel: "Next question",
    backLabel: "Back to the recap",
    doneCue: "That is the check",
    done:
      "Nothing was scored. Run the flow again if any of those felt uncertain, " +
      "or take your note away.",
    questions: [
      {
        stem:
          "Somebody signs in successfully and is then told they may not view " +
          "another team's claims. Which question was answered no?",
        options: [
          {
            text: "Authentication: the sign-in did not really succeed.",
            why:
              "The sign-in succeeded. The refusal came afterwards, from the " +
              "application's own rule about that action."
          },
          {
            text: "Authorisation: the application decided this identity may not do that.",
            fits: true,
            why:
              "Authentication answered who. The application then answered " +
              "what they may do, and the answer was no."
          },
          {
            text: "Neither: the identity provider refused them.",
            why:
              "The identity provider had already said who they were. The " +
              "refusal came from the application that holds the claims."
          }
        ]
      },
      {
        stem: "What does a token from the identity provider carry?",
        options: [
          {
            text: "The user's password, in an encrypted form.",
            why:
              "The password is checked at the identity provider and does not " +
              "travel to the application. A token is not a password in " +
              "another form."
          },
          {
            text: "The permissions the application should grant.",
            why:
              "It carries claims about the account, such as which groups it " +
              "is in. What those groups may do is the application's own rule."
          },
          {
            text: "Claims about the account that signed in, which the application validates and uses.",
            fits: true,
            why:
              "That is the token's job: evidence of an authentication, in a " +
              "form the application can check came from the identity provider " +
              "it trusts."
          }
        ]
      },
      {
        stem:
          "The expenses application relies on the identity provider. Who " +
          "decides that approving a claim needs the Expense approvers group?",
        options: [
          {
            text: "The expenses application.",
            fits: true,
            why:
              "It holds the action, so it holds the rule. The identity " +
              "provider only says which groups the account is in."
          },
          {
            text: "The identity provider, because it holds the groups.",
            why:
              "It records which groups an account is in. What a group may do " +
              "belongs to the application that holds the action."
          },
          {
            text: "Nobody: the name of the group decides it.",
            why:
              "A group name is a label. Something has to read it and apply a " +
              "rule to it, and here that is the expenses application."
          }
        ]
      },
      {
        stem:
          "A colleague says single sign-on means one password is sent to " +
          "every application. What is wrong with that?",
        options: [
          {
            text: "Nothing: that is how it works.",
            why:
              "The password is checked in one place. Applications receive " +
              "evidence that the check happened, not the password."
          },
          {
            text: "The password is checked in one place, and applications receive evidence of that check rather than the password.",
            fits: true,
            why:
              "One authentication authority, and a token to each " +
              "application. The password never leaves the identity provider."
          },
          {
            text: "It is true for staff applications and not for customer ones.",
            why:
              "Who the person is does not change it. In either case the " +
              "password is checked in one place and the application receives " +
              "evidence."
          }
        ]
      }
    ]
  },

  /* --- announcements ------------------------------------------------------ */

  announce: {
    ready: "Ready. Nothing has run.",
    running: "Running.",
    ranTo: function (label) { return label + ". The flow ran to the end."; },
    stopped: function (label, step, party) {
      return label + ". It stopped at step " + step + ", with " + party + ".";
    },
    setting: function (label, value) { return label + ": " + value + "."; },
    stage: function (at, total) {
      return "Stage " + at + " of " + total + " drawn.";
    },
    answered: function (cue, reason) { return cue + ". " + reason; },
    finished: "Complete. Two questions, and two places a flow can stop."
  },

  /* --- the artefact -------------------------------------------------------
     Built from what the learner did: the runs they produced, the way they read
     the two tickets, and whatever they wrote about a system of their own. It
     reports nothing they did not do. */

  artefactLeadPending: "Ready when you have worked through the flow.",

  artefactLead:
    "A short access map: what you ran, how you read the two tickets, and the " +
    "same two questions asked about an application of your own.",

  artefactNotReady:
    "Work through the flow first. The note records the runs you produce and " +
    "the way you read the two tickets.",

  artefactHeading: "Who checks who you are, and who decides what you may do",

  artefactIntro:
    "From one sign-in flow between a member of staff, an application and an " +
    "identity provider.",

  artefactBoundaryHeading: "The two questions, and who answered each",

  artefactBoundary: [
    "**Who is this?** Answered by the identity provider, by checking the " +
    "evidence presented against the account it holds. It issues a token " +
    "carrying claims about the account, including which groups it is in.",
    "**What may they do here?** Answered by the expenses application, by " +
    "applying its own rule for the action to what the token says. A sign-in " +
    "that succeeds does not settle it."
  ],

  artefactRunsHeading: "The runs I produced",

  artefactRun: function (label, where) { return "- **" + label + "** — " + where; },

  artefactRanToEnd: "the flow ran to the end.",

  artefactStoppedAt: function (party, question) {
    return "stopped with " + party + ", at the step that answers " + question + ".";
  },

  artefactQuestions: {
    authentication: "who this is",
    authorisation: "what they may do"
  },

  artefactDiagnosesHeading: "How I read two tickets",

  artefactOwnHeading: "The same two questions, about one of mine",

  artefactNote:
    "This came from one fictional estate and a simplified flow. It is a way of " +
    "reading an access failure, not a security standard, and it says nothing " +
    "about how evidence should be strengthened or how a token is validated in " +
    "detail.",

  artefactVerdicts: {
    authentication: "an authentication failure",
    authorisation: "an authorisation refusal"
  }
};
