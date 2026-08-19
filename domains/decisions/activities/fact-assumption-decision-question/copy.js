/* =========================================================================
   Fact, assumption, decision, or question? — learner copy and case data
   -------------------------------------------------------------------------
   Every learner-facing sentence is in COPY. Read it top to bottom and you
   have read everything a learner is shown. See scripts/check-copy.py.

   THE SUBJECT is one page of somebody else's notes, and the skill is telling
   four kinds of statement apart before designing anything from them. It is
   the Foundational entry to Decisions and Trade-offs: a learner who cannot
   separate an assumption from a fact will record a decision whose rationale
   rests on something nobody established.

   WHAT THIS ACTIVITY MUST NOT TEACH: how to choose between options, how to
   weigh a trade-off, how to write an ADR, or anything about mechanisms.
   Those are the Intermediate and Advanced activities in this domain. This one
   sorts statements and stops.

   THE FOUR CATEGORIES ARE NOT A HIERARCHY. A fact is not better than an
   assumption; an assumption you have named is far better than one you have
   not. The cost of mis-filing is different in each direction and is what each
   consequence explains.

   TWO STATEMENTS HAVE MORE THAN ONE DEFENSIBLE FILING, and that is the point
   rather than an inconvenience. Statements in real notes are regularly two
   things at once, and an activity that marked one reading correct would teach
   that the categories are cleaner than they are. `fits` carries every
   defensible reading, and scripts/check-scenario.py holds the activity to
   offering all of them.

   THE ORGANISATION IS FICTIONAL and is not Contoso Retail. This activity
   reasons about a document rather than about an estate, so it does not need
   one, and a second organisation keeps "read the note in front of you" from
   turning into "remember which system does what".
   ========================================================================= */

/* Two teaching constraints, declared so scripts/check-scenario.py holds this
   activity to them rather than to a general rule. Both are the argument of
   this activity: all four categories are practised, and the six statements
   are not all one kind — an activity where five of six were facts would
   teach that notes are mostly reliable. */
var SCENARIO_RULES = {
  minDistinctFits: 4,
  exerciseAllPatterns: true
};

var COPY = {

  title: "Fact, assumption, decision, or question?",

  lead:
    "One page of handover notes, and four kinds of statement inside it. " +
    "Tell them apart before you design anything from them.",

  scenarioBadge: "Fictional client — invented notes",

  objectives: {
    title: "What you will learn",
    lead: "By the end, you should be able to:",
    items: [
      "tell an established fact from something being taken on trust;",
      "recognise a decision that has already been made in passing;",
      "spot the open question inside a confident sentence;",
      "say what it costs when a statement is filed as the wrong kind."
    ]
  },

  /* --- the gate ---------------------------------------------------------
     A judgement before the reveal, and one there is no marking for. The
     interesting thing is the distance between what a learner expects and
     what six statements turn out to be. */

  gate: {
    legend:
      "Of the six statements in these notes, how many do you expect to be " +
      "established facts?",
    options: [
      { value: "most", label: "Most of them — they read as settled" },
      { value: "half", label: "About half" },
      { value: "few", label: "One or two at most" }
    ],
    error: "Choose one to open the notes.",
    submit: "Record my answer and open the notes",
    readback: function (label) {
      return "You said: " + label;
    },
    note:
      "Nothing is marked. This is here so that what the notes turn out to " +
      "contain is something you can compare against."
  },

  /* --- framing ---------------------------------------------------------- */

  brief: {
    title: "The handover",
    body: [
      "Northmoor Mutual, a small insurer, is replacing the portal its " +
      "customers use to make a claim. The architect who started the work has " +
      "left, and this page of notes is what they left behind.",
      "Nothing here is labelled. Every sentence is written with the same " +
      "confidence."
    ]
  },

  workspaceLead:
    "Take one statement at a time. Choose what kind of statement it is, and " +
    "the note will tell you what that filing commits you to.",

  progress: function (step, total) {
    return "Statement " + step + " of " + total + ".";
  },

  chooseLegend: "What kind of statement is this?",

  sourceLabel: "Where it appears",

  continueLabel: "Next statement",
  finishLabel: "See what the six add up to",

  resetMessage: "The notes are unread again, and your own answer is cleared.",

  /* --- the four kinds ---------------------------------------------------
     `what` is the line under the control: what the category IS. `costOf`
     says what goes wrong when something else is filed here, and is used in
     the consequence for a filing that does not fit. */

  patterns: [
    {
      id: "pat-fact",
      name: "Fact",
      what: "Established, and you could point at where.",
      forWhat:
        "Something checkable. A release note, a contract, a record somebody " +
        "can open."
    },
    {
      id: "pat-assumption",
      name: "Assumption",
      what: "Treated as settled by somebody who has not established it.",
      forWhat:
        "Something the design will rest on that nobody has actually checked."
    },
    {
      id: "pat-decision",
      name: "Decision",
      what: "A choice that has been made, whether or not it was written down.",
      forWhat:
        "Something that closed off other options, and that somebody could " +
        "reopen."
    },
    {
      id: "pat-question",
      name: "Open question",
      what: "Nobody knows yet, and the answer would change something.",
      forWhat:
        "Something still to find out, where finding out is worth the delay."
    }
  ],

  /* --- the six statements -----------------------------------------------
     Ordered so the two single-answer, unambiguous ones come first: the
     learner needs the grammar of the interaction before they meet a
     statement that is two things at once.

     Every `fits` entry is a reading somebody could defend in a room. Every
     `onMiss` entry says what the filing would cost rather than that it is
     wrong, because for most of these the filing is not wrong so much as
     lossy. */

  requirements: [

    /* S1 — a plain fact, so the interaction is learned on something easy. */
    {
      id: "req-released",
      statement:
        "The claims portal was released in 2016 and has had no major change " +
        "since.",
      source: "Under a heading marked 'background'",
      choices: ["pat-assumption", "pat-fact", "pat-question", "pat-decision"],
      fits: ["pat-fact"],
      onFit: {
        cue: "Fact",
        body: [
          "There is a release note and a change history. Somebody could open " +
          "either of them and disagree with you, which is what makes this a " +
          "fact rather than a recollection.",
          "The test is not confidence. It is whether you could say where to " +
          "look."
        ]
      },
      onMiss: {
        "pat-assumption": {
          cue: "It would cost you time",
          body: [
            "Filing a checkable fact as an assumption is the safe direction " +
            "to be wrong in: you would go and check, and find it holds.",
            "It still has a cost. A list of assumptions that includes things " +
            "already established stops being read."
          ]
        },
        "pat-question": {
          cue: "It would cost you time",
          body: [
            "There is nothing open here. The date is recorded and the change " +
            "history is recorded.",
            "An open question is one where nobody knows the answer, not one " +
            "where you have not looked yet."
          ]
        },
        "pat-decision": {
          cue: "Nothing was chosen here",
          body: [
            "A release date is something that happened, not something " +
            "somebody chose between options for.",
            "The test for a decision is whether an alternative was closed off."
          ]
        }
      }
    },

    /* S2 — a decision made in passing, which is where most of them are
       made. Single answer, and it is the one learners most often read as a
       fact because of the tense. */
    {
      id: "req-hosted",
      statement:
        "We are taking the vendor's hosted option rather than running it " +
        "ourselves.",
      source: "In a paragraph about the vendor",
      choices: ["pat-fact", "pat-question", "pat-decision", "pat-assumption"],
      fits: ["pat-decision"],
      onFit: {
        cue: "Decision",
        body: [
          "Something was chosen and something else was closed off. Nobody " +
          "wrote it down as a decision, which is exactly why it reads as a " +
          "fact.",
          "A decision made in a sentence is still a decision. It has a " +
          "reason somewhere, and it can be reopened."
        ]
      },
      onMiss: {
        "pat-fact": {
          cue: "It would close quietly",
          body: [
            "Read as a fact, this stops being questionable. Nobody asks why, " +
            "nobody records what it costs, and nobody can tell later whether " +
            "the reasons still hold.",
            "The tense is doing the work here: \"we are taking\" sounds " +
            "settled in a way \"we chose\" does not."
          ]
        },
        "pat-assumption": {
          cue: "Closer than it looks",
          body: [
            "There is an assumption underneath this — that hosted is " +
            "workable here — but the sentence itself reports a choice.",
            "The assumption belongs on the decision's rationale rather than " +
            "instead of the decision."
          ]
        },
        "pat-question": {
          cue: "It would be reopened by accident",
          body: [
            "Filed as an open question, this comes back to a room that " +
            "thinks it settled it. That costs the credibility you need for " +
            "the questions that really are open.",
            "Reopening a decision is a legitimate act. Doing it because " +
            "nobody recorded it was a decision is not."
          ]
        }
      }
    },

    /* S3 — a plain assumption, with the giveaway word in it. */
    {
      id: "req-outofhours",
      statement:
        "Moving to hosting removes the need for out-of-hours support.",
      source: "In a list of benefits",
      choices: ["pat-decision", "pat-assumption", "pat-fact", "pat-question"],
      fits: ["pat-assumption"],
      onFit: {
        cue: "Assumption",
        body: [
          "Nobody has read the vendor's support hours, and nobody has asked " +
          "who answers when the portal is down at three in the morning and " +
          "the vendor's cover starts at eight.",
          "It may well be true. It is being relied on, and it has not been " +
          "established, which is the whole definition."
        ]
      },
      onMiss: {
        "pat-fact": {
          cue: "It would never be checked",
          body: [
            "This is the expensive direction. An assumption filed as a fact " +
            "is one nobody goes back to, and it is load-bearing: a staffing " +
            "plan and a cost case are both about to rest on it.",
            "The way to catch this one is to ask where you would look to " +
            "confirm it. There is nowhere."
          ]
        },
        "pat-decision": {
          cue: "Nothing was chosen here",
          body: [
            "The decision was to take the hosted option. This sentence is a " +
            "consequence somebody expects from it.",
            "Expected consequences belong with the decision, and are the " +
            "part most worth checking."
          ]
        },
        "pat-question": {
          cue: "Defensible, and it changes what happens next",
          body: [
            "Turning this into \"what are the vendor's support hours?\" is a " +
            "good move, and it is the move you make AFTER naming it as an " +
            "assumption.",
            "An assumption is something being relied on now. A question is " +
            "something nobody is relying on yet."
          ]
        }
      }
    },

    /* S4 — a genuine open question, and the one that changes a decision. */
    {
      id: "req-renewal",
      statement:
        "The current contract's renewal date has not been confirmed.",
      source: "In brackets, at the end of a paragraph",
      choices: ["pat-question", "pat-fact", "pat-decision", "pat-assumption"],
      fits: ["pat-question"],
      onFit: {
        cue: "Open question",
        body: [
          "Nobody knows, and the answer changes the plan: a renewal in three " +
          "months and a renewal in three years lead to different " +
          "architectures.",
          "That last part is the test. An unknown that changes nothing is " +
          "trivia, and there is no shortage of it."
        ]
      },
      onMiss: {
        "pat-fact": {
          cue: "It is a fact about what nobody knows",
          body: [
            "It is true that the date is unconfirmed, so filing it as a fact " +
            "is not false. It is just not useful.",
            "Filed as a fact it sits in the background. Filed as a question " +
            "it has an owner and a date by which somebody will answer it."
          ]
        },
        "pat-assumption": {
          cue: "Nothing is being relied on",
          body: [
            "An assumption is something the design leans on. Nothing leans " +
            "on this yet — that is the problem with it.",
            "It becomes an assumption the moment somebody plans around a " +
            "date they have not confirmed."
          ]
        },
        "pat-decision": {
          cue: "Nothing was chosen here",
          body: [
            "Deciding to proceed without knowing the renewal date WOULD be a " +
            "decision, and a reasonable one.",
            "Nobody has made it. The sentence records an absence, not a " +
            "choice."
          ]
        }
      }
    },

    /* S5 — TWO defensible readings. The teaching moment of the activity. */
    {
      id: "req-january",
      statement:
        "The portal must stay available through the January renewals peak.",
      source: "In bold, halfway down the page",
      choices: ["pat-fact", "pat-decision", "pat-question", "pat-assumption"],
      fits: ["pat-decision", "pat-question"],
      onFit: {
        cue: "Both readings hold",
        body: [
          "As a decision: somebody chose that January outranks other things, " +
          "and that choice has a cost that belongs beside it.",
          "As an open question: \"available\" has not been defined. Available " +
          "at all, available at speed, and available for claims but not for " +
          "quotes are three different pieces of work.",
          "Statements in real notes are regularly two things at once. Filing " +
          "this as both is not indecision; it is the accurate reading."
        ]
      },
      onMiss: {
        "pat-fact": {
          cue: "Nothing here is established",
          body: [
            "The word \"must\" is not evidence. Nobody has recorded who " +
            "requires this, what they mean by available, or what happens if " +
            "it is not.",
            "A requirement in bold is a requirement in bold."
          ]
        },
        "pat-assumption": {
          cue: "Close, and it hides the choice",
          body: [
            "There is an assumption in here — that January is the peak, " +
            "which nobody has shown.",
            "Filing the whole sentence as an assumption loses the two things " +
            "that matter: somebody made a priority call, and nobody has " +
            "defined the word it turns on."
          ]
        }
      }
    },

    /* S6 — TWO defensible readings, the other pairing, and the one where a
       measurement would settle it. */
    {
      id: "req-slow",
      statement:
        "Everybody agrees the portal is too slow.",
      source: "The first line of the notes",
      choices: ["pat-decision", "pat-question", "pat-assumption", "pat-fact"],
      fits: ["pat-assumption", "pat-question"],
      onFit: {
        cue: "Both readings hold",
        body: [
          "As an assumption: nothing has been measured, and \"everybody " +
          "agrees\" is a report about a room rather than about the portal.",
          "As an open question: too slow doing what, for whom, and compared " +
          "with what? Until that has an answer, no design can be judged " +
          "against it.",
          "Notice what the sentence achieves. It sounds like the strongest " +
          "statement on the page and it is the weakest."
        ]
      },
      onMiss: {
        "pat-fact": {
          cue: "Agreement is not measurement",
          body: [
            "It is a fact that people agree. It is not a fact that the " +
            "portal is slow, and it is the second one the architecture would " +
            "be built on.",
            "This is the most expensive mis-filing on the page, because " +
            "everything downstream inherits it without ever seeing it."
          ]
        },
        "pat-decision": {
          cue: "Nothing was chosen here",
          body: [
            "Deciding that speed is the thing worth spending on would be a " +
            "decision. This sentence does not make it; it assumes it has " +
            "already been made.",
            "That is how a priority gets set without anybody choosing it."
          ]
        }
      }
    }
  ],

  /* --- what the six add up to ------------------------------------------- */

  debrief: {
    title: "What just happened",
    sections: [
      {
        heading: "One page, six statements, one established fact",
        body: [
          "Of six sentences written with identical confidence, one was " +
          "checkable. Two were decisions somebody had already made without " +
          "recording that they had. Two rested on things nobody had " +
          "measured. Two left a word undefined that the whole design turns " +
          "on.",
          "None of that is unusual, and none of it is anybody's fault. It is " +
          "what handover notes look like."
        ]
      },
      {
        heading: "The categories are not a ranking",
        body: [
          "An assumption is not a failure. An assumption you have named, " +
          "written down and given to somebody to check is one of the most " +
          "useful things in a design.",
          "The damage is done by mis-filing, and it runs in two directions: " +
          "an assumption read as a fact is never checked, and a decision " +
          "read as a fact is never justified."
        ]
      },
      {
        heading: "Two of them were two things at once",
        body: [
          "That is not a trick. Sentences written by people in a hurry carry " +
          "more than one kind of statement, and the useful reading is " +
          "usually the one that keeps both.",
          "The next activity in this domain takes what you sorted here and " +
          "asks what it is worth once the options disagree."
        ]
      }
    ],
    limits: {
      title: "What this does not establish",
      items: [
        "Nothing here says which statement matters most. Sorting is not " +
        "prioritising, and a correctly filed assumption can still be " +
        "irrelevant.",
        "Real notes are not six sentences long, and nobody hands you them " +
        "one at a time.",
        "Northmoor Mutual is invented, and so is every statement in the " +
        "notes. The categories are general; these six sentences are not " +
        "evidence about anything.",
        "This teaches no method for checking an assumption or recording a " +
        "decision. Both belong to the later activities in this domain."
      ]
    }
  },

  /* --- announcements ----------------------------------------------------- */

  announce: {
    opened: "The notes are open. Six statements, one at a time.",
    filed: function (cue) { return cue + "."; },
    finished:
      "All six sorted. What the page adds up to is below, and your note is " +
      "ready."
  },

  /* --- the artefact ------------------------------------------------------ */

  artefactTitle: "Take this away",

  artefactLeadPending:
    "Ready once you have sorted all six statements.",

  artefactLead:
    "A sorted reading of the notes, with the two statements that were more " +
    "than one thing marked as both. Yours to paste into the handover.",

  artefactNotReady:
    "Sort all six statements first. The note records how you filed them.",

  artefactHeading: "Handover notes, sorted",

  sortedEmpty: "Nothing filed yet. Each statement appears here as you sort it.",

  artefactPrediction: function (label) {
    return "Before reading them, I expected: " + label.toLowerCase() + ".";
  },

  artefactTableHead: "| Statement | Filed as | Also defensible |",

  artefactNextTitle: "What to do with it",

  artefactNext: [
    "Every assumption needs somebody to check it, and a date by which.",
    "Every decision needs a reason and something that would reopen it.",
    "Every open question needs an owner, or it is not open, it is ignored."
  ],

  artefactNote:
    "One page of fictional notes, sorted in one twenty-minute exercise. It " +
    "is a reading of a document, not a discovery pack, and two of the six " +
    "statements have more than one defensible filing."
};
