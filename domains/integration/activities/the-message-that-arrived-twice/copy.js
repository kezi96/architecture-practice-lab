/* =========================================================================
   The message that arrived twice — learner copy and the estate
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY.

   WHAT THIS TEACHES: that the same message arriving twice does not have to
   mean the same business action twice. Duplicate DELIVERY and duplicate
   EFFECT are different things, and what separates them is what the receiver
   does with the key.

   THE ONE COMPUTED THING. Nothing about an outcome is authored. Delivering a
   message asks the receiver, in its current mode, whether it has already
   acted on that key:

       naive   -> always a new effect
       keyed   -> a new effect only if the key is not already recorded

   Move the mode and the same queue produces a different ledger. That is the
   whole mechanic.

   THE GUARDRAILS THIS COPY KEEPS
     * no claim that every transport delivers twice — the cause of the retry
       is named, and it is the sender not learning the first attempt worked;
     * the words "exactly once" appear nowhere as a promise;
     * idempotency is the intended business result, not "ignore repeats" —
       state six exists so that a genuinely new message still does its work.

   THE ESTATE IS INVENTED. No broker, queue product or vendor is named.
   ========================================================================= */

/* What the activity asks scripts/check-scenario.py to prove. */
var DELIVERY_RULES = {
  /* A retry of a message already delivered, so duplicate delivery can be
     shown rather than described. */
  requireRetryOfDelivered: true,
  /* A second message with its own key, so deduplication is never taught as
     "ignore anything that arrives twice". */
  requireDistinctKey: true
};

var COPY = {

  /* --- the estate ---------------------------------------------------------
     Inside COPY because it carries learner-facing prose. Read by
     scripts/check-scenario.py as one `message-delivery` graph. */
  estate: {
    parties: [
      {
        id: "party-pay",
        name: "Payments service",
        role: "sender",
        note: "Takes the money, then tells the rest of the estate."
      },
      {
        id: "party-orders",
        name: "Orders service",
        role: "receiver",
        note: "Records what has been paid for."
      },
      {
        id: "party-fulfil",
        name: "Fulfilment service",
        role: "receiver",
        note: "Creates the shipment that a warehouse picks."
      }
    ],

    /* `key` is the value a receiver would deduplicate on. It is a separate
       field from `id` on purpose: the lesson is that the receiver needs
       something stable to recognise, and that something is carried WITH the
       message rather than invented on arrival. */
    messages: [
      {
        id: "msg-p1",
        name: "PaymentConfirmed",
        key: "payment-8841",
        to: "party-orders",
        body: "Order 8841, £240 taken from the card.",
        effect: "Payment recorded against order 8841.",
        unit: "payment"
      },
      {
        id: "msg-p2",
        name: "PaymentConfirmed",
        key: "payment-8842",
        to: "party-orders",
        body: "Order 8842, £95 taken from the card.",
        effect: "Payment recorded against order 8842.",
        unit: "payment"
      },
      {
        id: "msg-o1",
        name: "OrderReady",
        key: "order-8841",
        to: "party-fulfil",
        body: "Order 8841 is picked and packed.",
        effect: "Shipment created for order 8841.",
        unit: "shipment"
      },
      {
        id: "msg-o2",
        name: "OrderReady",
        key: "order-8842",
        to: "party-fulfil",
        body: "Order 8842 is picked and packed.",
        effect: "Shipment created for order 8842.",
        unit: "shipment"
      }
    ],

    /* One arrival of one message. `cause` says why it turned up, because a
       retry that arrives without a reason teaches that transports are
       capricious rather than that senders are careful. */
    deliveries: [
      {
        id: "del-a1",
        of: "msg-p1",
        cause: "first",
        why: "The Payments service sent it after taking the money."
      },
      {
        id: "del-a2",
        of: "msg-p1",
        cause: "retry",
        why: "The acknowledgement never came back, so the Payments service " +
          "sent the same message again."
      },
      {
        id: "del-a3",
        of: "msg-p2",
        cause: "first",
        why: "A different order was paid for."
      },
      {
        id: "del-b1",
        of: "msg-o1",
        cause: "first",
        why: "The warehouse finished picking order 8841."
      },
      {
        id: "del-b2",
        of: "msg-o1",
        cause: "retry",
        why: "The acknowledgement was lost on the way back."
      },
      {
        id: "del-b3",
        of: "msg-o2",
        cause: "first",
        why: "A different order finished picking."
      }
    ]
  },

  /* --- page furniture -------------------------------------------------- */

  title: "The message that arrived twice",

  lead:
    "A sender that never hears back sends again. The receiver decides " +
    "whether that becomes one business effect or two. Deliver the messages " +
    "yourself and watch the ledger.",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell duplicate delivery apart from duplicate business effect;",
      "say what a receiver needs in order to recognise a message it has already acted on;",
      "keep a receiver idempotent without making it deaf to new work."
    ]
  },

  progress: function (step, total) {
    return "Step " + step + " of " + total + ".";
  },
  continueLabel: "Continue",
  finishLabel: "Finish",
  advanceLead: function (next) { return "Next: " + next; },

  /* --- the bench ---------------------------------------------------------- */

  bench: {
    title: "One sender, one receiver, one ledger",
    note:
      "An invented estate, simplified: no broker, no queue product and no " +
      "network between the boxes.",

    senderTitle: "Sender",
    receiverTitle: "Receiver",

    waitingTitle: "Waiting to be delivered",
    waitingEmpty: "Nothing is waiting.",
    deliveredTitle: "Delivered",
    deliveredEmpty: "Nothing has been delivered yet.",
    ledgerTitle: "Business effects",
    ledgerEmpty: "No effect has been recorded.",

    deliver: "Deliver",
    causeFirst: "First send",
    causeRetry: "Retry",

    /* The outcome of one delivery. Words, before anything else. */
    outcomeNew: "New effect recorded",
    outcomeSkipped: "Already processed — no new effect",

    seenTitle: "Keys this receiver has recorded",
    seenEmpty: "None yet.",
    seenOff: "This receiver records nothing, so it recognises nothing.",

    modeLegend: "How this receiver handles an arrival",
    modeNaive: "Act on every message",
    modeKeyed: "Check the message key first",
    modeNaiveNow: "Acting on every message.",
    modeKeyedNow: "Checking the message key first.",

    effectLine: function (at, text) { return at + ". " + text; },
    ledgerCount: function (count, unit) {
      if (count === 1) { return "1 " + unit + " recorded."; }
      return count + " " + unit + "s recorded.";
    }
  },

  /* What the selection has put on a token. Words, every time. */
  badges: {
    selected: "Selected",
    shown: "Shown for you"
  },

  /* --- the readout -------------------------------------------------------- */

  readout: {
    title: "What is selected",
    empty: "Nothing is selected. Choose a message, or the receiver.",

    messageLabel: "Message",
    keyLabel: "Message key",
    bodyLabel: "What it says",
    causeLabel: "Why it arrived",
    wouldLabel: "What delivering it would do",
    didLabel: "What delivering it did",
    effectLabel: "The effect it names",

    receiverLabel: "Receiver",
    modeLabel: "Handling",
    recordedLabel: "Keys recorded",

    /* Said before a delivery, so the learner can predict rather than read an
       answer off the page. */
    unknown: "Deliver it and see.",

    sameKey: function (key) {
      return "This arrival carries the key " + key + ", which the receiver " +
        "has already recorded.";
    },
    newKey: function (key) {
      return "This arrival carries the key " + key + ", which the receiver " +
        "has not recorded.";
    }
  },

  /* --- the task block ----------------------------------------------------- */

  tasks: {
    title: "Task",
    titleMany: "Tasks",
    todo: "To do",
    done: "Done",
    deliveredOf: function (done, total) {
      return done + " of " + total + " delivered.";
    }
  },

  keyTermsTitle: "Key terms",

  glossary: {
    "duplicate delivery": {
      term: "Duplicate delivery",
      definition:
        "The same message arriving at a receiver more than once. It is a " +
        "fact about the delivery, not about what the sender meant."
    },
    retry: {
      term: "Retry",
      definition:
        "A sender sending again because it never learned that the first " +
        "attempt worked. The first attempt often did."
    },
    "message ID": {
      term: "Message key",
      definition:
        "A value carried with a message that identifies the thing it is " +
        "about. Two deliveries of the same message carry the same one."
    },
    idempotent: {
      term: "Idempotent",
      definition:
        "An operation that reaches the intended business result whether it " +
        "runs once or several times. It is not the same as ignoring repeats."
    },
    deduplication: {
      term: "Deduplication",
      definition:
        "A receiver recognising a key it has already acted on and declining " +
        "to repeat the effect. It needs somewhere to record what it has seen."
    }
  },

  /* --- the seven states ---------------------------------------------------
     `queue` is what is waiting when the state opens. `mode` is how the
     receiver starts, and `modeTarget` exists only where the state asks the
     learner to change it — the mode control is drawn only then, because a
     control with no job on the current state is absent rather than inert. */

  states: [

    /* S1 ORIENT ------------------------------------------------------- */
    {
      signal: null,
      title: "One message, waiting to be delivered",
      keyTerms: ["message ID"],
      receiver: "party-orders",
      queue: ["del-a1"],
      mode: "naive",
      modeChoice: false,
      body: [
        "The Payments service has taken £240 for order 8841 and has a " +
        "message to hand over. The Orders service will act on it.",
        "Select the message and read what it carries. The [[message ID|" +
        "message key]] is the part that matters later."
      ],
      action: "See what one delivery does"
    },

    /* S2 WORKED ------------------------------------------------------- */
    {
      signal: "One delivery, one effect",
      title: "What a single delivery does",
      receiver: "party-orders",
      queue: ["del-a1"],
      mode: "naive",
      modeChoice: false,
      body: [
        "The receiver is acting on every message it is handed. Watch one " +
        "arrive."
      ],
      workedAction: "Hand it over",
      worked: {
        deliver: "del-a1",
        cue: "One effect",
        body: [
          "The Orders service recorded the payment against order 8841. " +
          "Nothing here is surprising yet, and this is the behaviour the " +
          "rest of the activity measures against."
        ]
      },
      principle: {
        cue: "The ledger is the thing to watch",
        body: [
          "The message is what arrived. The effect is what it changed. " +
          "Keeping those two apart is the whole of this activity."
        ]
      }
    },

    /* S3 THE RETRY ---------------------------------------------------- */
    {
      signal: "Duplicate delivery",
      title: "The acknowledgement that never came back",
      keyTerms: ["retry", "duplicate delivery"],
      receiver: "party-orders",
      queue: ["del-a1", "del-a2"],
      mode: "naive",
      modeChoice: false,
      collect: true,
      body: [
        "The Payments service handed the message over and waited. No " +
        "acknowledgement came back, so it sent the same message again — " +
        "same key, same content.",
        "It has no way of knowing whether the first attempt worked. Deliver " +
        "both and read the ledger."
      ],
      hint: "Deliver them one at a time and watch the count after each.",
      tasks: [
        {
          id: "task-retry",
          kind: "deliverAll",
          text: "Deliver both arrivals.",
          done: {
            cue: "One payment, charged twice",
            body: [
              "Two arrivals, two effects. The customer paid once and the " +
              "ledger says otherwise.",
              "The [[retry]] was correct behaviour by the sender: it never " +
              "learned the first attempt worked. The fault is on the " +
              "receiving side."
            ]
          }
        }
      ],
      principle: {
        cue: "Duplicate delivery is not duplicate intent",
        body: [
          "The sender meant one payment. The transport handed over two " +
          "copies. Nothing has gone wrong until the receiver turns the " +
          "second copy into a second effect."
        ]
      }
    },

    /* S4 THE KEY ------------------------------------------------------ */
    {
      signal: "Deduplication",
      title: "Giving the receiver something to recognise",
      keyTerms: ["idempotent", "deduplication"],
      receiver: "party-orders",
      queue: ["del-a1", "del-a2"],
      mode: "naive",
      modeTarget: "keyed",
      modeChoice: true,
      collect: true,
      body: [
        "Same two arrivals. This time change how the receiver handles them, " +
        "then deliver both.",
        "A receiver that records the key it has acted on can recognise the " +
        "second copy."
      ],
      tasks: [
        {
          id: "task-mode",
          kind: "mode",
          text: "Switch the receiver to check the message key.",
          done: {
            cue: "Now it has a memory",
            body: [
              "The receiver will record each key it acts on, and compare " +
              "the next arrival against what it has recorded."
            ]
          }
        },
        {
          id: "task-keyed",
          kind: "deliverAll",
          text: "Deliver both arrivals again.",
          done: {
            cue: "Two arrivals, one effect",
            body: [
              "The second arrival was recognised by its key and changed " +
              "nothing. The receiver is now [[idempotent]] for this " +
              "message: handling it twice reaches the same business result " +
              "as handling it once.",
              "Note what did not happen — the message was not rejected and " +
              "no error was raised. It was acknowledged and had no further " +
              "effect."
            ]
          }
        }
      ],
      principle: {
        cue: "Idempotency lives in the receiver",
        body: [
          "Nothing about the sender or the transport changed. The receiver " +
          "gained somewhere to record what it had already done, and a key " +
          "worth recording."
        ]
      }
    },

    /* S5 STILL DOING NEW WORK ----------------------------------------- */
    {
      signal: null,
      title: "A different order, and the same receiver",
      receiver: "party-orders",
      queue: ["del-a1", "del-a2", "del-a3"],
      mode: "keyed",
      modeChoice: false,
      collect: true,
      body: [
        "Three arrivals now. The first two are the pair you have already " +
        "seen. The third is a different order with its own key.",
        "Deliver all three."
      ],
      tasks: [
        {
          id: "task-new",
          kind: "deliverAll",
          text: "Deliver all three arrivals.",
          done: {
            cue: "Two effects, from three arrivals",
            body: [
              "The repeat was recognised and the genuinely new message was " +
              "acted on. Deduplication is not the receiver ignoring " +
              "anything that looks familiar — it is the receiver comparing " +
              "keys."
            ]
          }
        }
      ],
      principle: {
        cue: "Recognising a repeat is not refusing work",
        body: [
          "A receiver that dropped every second message would be quiet and " +
          "wrong. What makes this one correct is that it decides on the key " +
          "and nothing else."
        ]
      }
    },

    /* S6 CHALLENGE ---------------------------------------------------- */
    {
      signal: null,
      title: "Two shipments, and not three",
      receiver: "party-fulfil",
      queue: ["del-b1", "del-b2", "del-b3"],
      mode: "naive",
      modeTarget: "keyed",
      modeChoice: true,
      collect: true,
      body: [
        "A different receiver. The Fulfilment service creates a shipment " +
        "for every OrderReady it acts on, and a shipment is a van and a " +
        "picker.",
        "Three arrivals are waiting. Order 8841 is in there twice. Get the " +
        "shipments right."
      ],
      tasks: [
        {
          id: "task-fulfil-mode",
          kind: "mode",
          text: "Set the receiver's handling.",
          done: {
            cue: "Same fix, different receiver",
            body: [
              "Nothing about fulfilment is special. It needs a key it can " +
              "recognise and somewhere to record it."
            ]
          }
        },
        {
          id: "task-fulfil-deliver",
          kind: "deliverAll",
          text: "Deliver all three arrivals.",
          done: {
            cue: "Two shipments",
            body: [
              "Order 8841 arrived twice and is going out once. Order 8842 " +
              "arrived once and is going out.",
              "One van, not two, and the second order was not held up by " +
              "the fix."
            ]
          }
        }
      ],
      principle: {
        cue: "The key belongs to the work, not to the transport",
        body: [
          "The key that made this safe names an order. A receiver that " +
          "deduplicated on something the transport invented would start " +
          "again from nothing the next time the transport changed."
        ]
      }
    },

    /* S7 RECAP -------------------------------------------------------- */
    {
      signal: null,
      title: "Same message twice, one business action",
      recap: true,
      retrieval: true,
      ownWork: true,
      receiver: "party-orders",
      queue: [],
      mode: "keyed",
      modeChoice: false,
      body: [
        "Four things to check on any receiver, and four things this does " +
        "not give you."
      ],
      closing: [
        "A [[retry]] is a sender being careful. A second effect is a " +
        "receiver being careless. The gap between them is a key and " +
        "somewhere to record it."
      ]
    }
  ],

  /* --- the recap ---------------------------------------------------------- */

  recap: {
    askTitle: "Ask this of any receiver",
    askLines: [
      "What key identifies the work, and does the message carry it?",
      "Where does this receiver record the keys it has acted on, and how long does that record last?",
      "What happens on the second arrival — no effect, or a second effect?",
      "Does a genuinely new message still get acted on?"
    ],
    limitsTitle: "What this does not give you",
    limitLines: [
      "A promise that a message arrives only once. The receiver is what " +
        "makes the repeat harmless, not the transport.",
      "Protection against two different messages that mean the same work. " +
        "Two keys, two effects.",
      "A record that lasts forever. A receiver that forgets a key will act " +
        "on that message again.",
      "Ordering. Nothing here says which message arrives first, and some " +
        "work cares."
    ]
  },

  /* --- the retrieval check -------------------------------------------------
     Four items, unscored. The fitting answer sits in a different position in
     each, authored so the order is the same on a reload and for two
     learners. */

  retrieval: {
    title: "Four quick checks",
    lead: "Nothing is counted. Pick one and read why.",
    progress: function (done, total) {
      return done + " of " + total + " answered.";
    },
    items: [
      {
        id: "ret-cause",
        text: "The same message arrived twice. What is the most likely reason?",
        options: [
          {
            id: "ret-cause-a",
            text: "The transport is faulty.",
            why: "Nothing had to break. The sender did not learn that the " +
              "first attempt worked, so it sent again."
          },
          {
            id: "ret-cause-b",
            fits: true,
            text: "The sender never learned the first attempt worked.",
            why: "That is the ordinary case, and it is the sender behaving " +
              "correctly. The acknowledgement is what went missing."
          },
          {
            id: "ret-cause-c",
            text: "Somebody pressed the button twice.",
            why: "That would be two different pieces of work with two " +
              "keys. A retry carries the same key as the first attempt."
          }
        ]
      },
      {
        id: "ret-idem",
        text: "What makes a receiver idempotent?",
        options: [
          {
            id: "ret-idem-a",
            text: "It ignores any message that looks familiar.",
            why: "Then a second, genuinely new order would be dropped. The " +
              "receiver compares keys rather than impressions."
          },
          {
            id: "ret-idem-b",
            text: "It raises an error on the second arrival.",
            why: "An error tells the sender the message failed, so it will " +
              "retry. The second arrival should be accepted and change " +
              "nothing."
          },
          {
            id: "ret-idem-c",
            fits: true,
            text: "Handling the message twice reaches the same business result as once.",
            why: "That is the whole definition, and it says nothing about " +
              "how — a recorded key is one way to get there."
          }
        ]
      },
      {
        id: "ret-key",
        text: "Which key should the Fulfilment service deduplicate on?",
        options: [
          {
            id: "ret-key-a",
            fits: true,
            text: "One that names the order the work is about.",
            why: "The key belongs to the work. It survives a change of " +
              "transport, a resend and a redeploy."
          },
          {
            id: "ret-key-b",
            text: "The time the message arrived.",
            why: "A retry arrives at a different time from the first " +
              "attempt, so the two would not match."
          },
          {
            id: "ret-key-c",
            text: "A number the transport assigns on the way through.",
            why: "The transport may assign a fresh one per attempt, and it " +
              "means nothing to the business."
          }
        ]
      },
      {
        id: "ret-limit",
        text: "The receiver records every key it has acted on. What is still true?",
        options: [
          {
            id: "ret-limit-a",
            text: "Every message now arrives exactly once.",
            why: "Nothing changed about delivery. The repeats still arrive; " +
              "they just stop causing a second effect."
          },
          {
            id: "ret-limit-b",
            fits: true,
            text: "If the record is lost or expires, the message will be acted on again.",
            why: "The record is where the safety lives. How long it lasts " +
              "is a design decision worth writing down."
          },
          {
            id: "ret-limit-c",
            text: "Messages will now be processed in order.",
            why: "Nothing here says anything about order. Two arrivals can " +
              "be handled in either sequence."
          }
        ]
      }
    ],
    fits: "Fits",
    rejected: "Does not follow"
  },

  /* --- what the learner has run ------------------------------------------- */

  found: {
    title: "Deliveries you have run",
    lead: "Every arrival you handed over yourself. The note carries them.",
    line: function (message, key, cause, outcome) {
      return message + " (" + key + ", " + cause + ") — " + outcome;
    }
  },

  /* --- the learner's own system ------------------------------------------- */

  ownWork: {
    title: "Now one of yours",
    lead:
      "Three lines about a receiver you actually work on. They go into the " +
      "note as you type them; nothing here is checked.",
    fields: [
      { id: "receiver", label: "A receiver you work on" },
      { id: "key", label: "The key it could deduplicate on" },
      { id: "risk", label: "What a second effect would cost" }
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
        return "Nothing of your own is in the note. The deliveries you ran " +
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
    ready: "Ready. One message is waiting.",
    selectedMessage: function (name, key, cause) {
      return name + ". Key " + key + ". " + cause + ".";
    },
    selectedReceiver: function (name, mode) { return name + ". " + mode; },
    modeSet: function (mode) { return mode; },
    delivered: function (name, outcome, count) {
      return name + " delivered. " + outcome + ". " + count;
    },
    taskDone: function (cue, reason) { return cue + ". " + reason; },
    stateDone: "Everything on this step is done.",
    finished: "Complete. The note is ready to take away."
  },

  /* --- the artefact -------------------------------------------------------- */

  artefactLeadPending: "Ready when you have worked through to the recap.",
  artefactLead:
    "A note recording the deliveries you ran and what each one did. Fill in " +
    "the three lines above and they go in too.",
  artefactNotReady:
    "Work through to the recap first. The note records the deliveries you " +
    "ran and what each one did.",
  artefactHeading: "Duplicate delivery, and what it cost",
  artefactIntro:
    "What happened when I delivered the same message twice to a receiver " +
    "that recorded keys and to one that did not.",
  artefactRunsHeading: "Deliveries I ran",
  artefactAskHeading: "What to ask of any receiver",
  artefactLimitsHeading: "What this does not give you",
  artefactOwnHeading: "A receiver of my own",
  artefactNothingRun:
    "No delivery was run, so there is nothing to record here.",
  artefactNote:
    "The estate this came from is an invented example, simplified: no " +
    "broker, no queue product and no network between the boxes. Nothing in " +
    "this note is measured."
};
