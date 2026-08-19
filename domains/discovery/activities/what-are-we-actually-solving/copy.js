/* =========================================================================
   What are we actually solving? — all learner-facing content
   -------------------------------------------------------------------------
   Read this file top to bottom and you have read everything the learner is
   ever shown, plus the scenario that drives it. That is the point of the
   convention: prose assembled inside rendering functions gets reviewed as
   code and stops being edited like writing.

   The scenario lives here rather than in activity.js because it is almost
   entirely prose. activity.js holds the state machine and the rendering and
   contains no sentences of its own.

   Marlow & Finch is fictional. So is every number.
   ========================================================================= */

window.APL_COPY = window.APL_COPY || {};

window.APL_COPY["what-are-we-actually-solving"] = {

  /* -----------------------------------------------------------------------
     The gate. Not scored, and not skippable: the job is to make the learner
     commit to a judgement before discovery moves it, and evidence read
     without a position to hold it against is just a document in order.

     `recall` is what that commitment is worth later. The judgement is quoted
     back once the frame has genuinely changed, so the reveal lands as a
     correction of a position the learner took rather than a story they
     watched. Every one of the three asks them to look at something; none of
     them says whether the answer was a good one, because all three are
     defensible and scoring them would teach that there is a correct amount
     of caution to display in front of a client.
     --------------------------------------------------------------------- */

  gate: {
    missing: "Choose one before opening the workspace.",
    answers: {
      begin: {
        verdict: "Noted.",
        body: "Hold on to that. You will check it against the problem statement at the end. The workspace is open below: start by asking the client a question.",
        recall: "You could have begun. Read the frame now and name the row you would not have had."
      },
      clarify: {
        verdict: "Noted.",
        body: "Which few? Keep your list. You will compare it with what discovery turns up. The workspace is open below: start by asking the client a question.",
        recall: "Which few? Compare your list with the rows the frame actually gained."
      },
      undefined: {
        verdict: "Noted.",
        body: "Then the useful question is which missing piece matters most. The workspace is open below: start by asking the client a question.",
        recall: "It is better defined now. Name the single answer that did most of that work, and what it cost you to get it."
      }
    },
    recall: {
      heading: "Before you started, you said"
    }
  },

  /* -----------------------------------------------------------------------
     Discovery questions.

       requires   fact ids that must already be known. Kept to the cases
                  where the dependency is real: you cannot ask what the slow
                  step calls before you know which step is slow.
       locked     what the learner sees instead, while it is unavailable.
                  Names the missing knowledge, never the answer.
       reveals    the fact id this question establishes.
       answer     what discovery turns up. Evidence, not interpretation —
                  the frame does the interpreting.
     --------------------------------------------------------------------- */

  questions: [
    {
      id: "q-symptom",
      group: "The complaint",
      ask: "What specifically is failing?",
      reveals: "f-symptom",
      answer: "Not the whole portal. Browsing and search hold up fine. It is checkout that degrades, and only under campaign load."
    },
    {
      id: "q-numbers",
      group: "The complaint",
      ask: "What does “struggling” look like in numbers?",
      requires: ["f-symptom"],
      locked: "Available once you know what is failing.",
      reveals: "f-numbers",
      answer: "Checkout completes in about 1.2 seconds at p95 on an ordinary day. During last November's peak it reached 9 seconds. Abandonment at the payment step went from 4% to 13%."
    },
    {
      id: "q-stage",
      group: "The complaint",
      ask: "Where in checkout does the time go?",
      requires: ["f-symptom"],
      locked: "Available once you know what is failing.",
      reveals: "f-stage",
      answer: "Between the basket and the payment page. That step recalculates the basket total."
    },
    {
      id: "q-deps",
      group: "The complaint",
      ask: "What does that recalculation call?",
      requires: ["f-stage"],
      locked: "Available once you know which step is slow.",
      reveals: "f-pricing",
      answer: "A promotions service, synchronously, once per basket line. Under peak the calls queue behind each other. It accounts for roughly 70% of p95 checkout time."
    },
    {
      id: "q-cache",
      group: "The complaint",
      ask: "How often do the promotion rules actually change?",
      requires: ["f-pricing"],
      locked: "Available once you know what sits on the slow path.",
      reveals: "f-cache",
      answer: "Two or three times a day during a campaign. The result is recalculated on every request."
    },

    {
      id: "q-november",
      group: "The deadline",
      ask: "Why November?",
      reveals: "f-november",
      answer: "Founders' Week runs 7–14 November. It is about 40% of the year's trade and the media buying is already contracted."
    },
    {
      id: "q-deploy",
      group: "The deadline",
      ask: "What does releasing a change involve today?",
      reveals: "f-deploy",
      answer: "A four-hour window with the site down, scheduled overnight. So they stop releasing six weeks before a campaign and go into it on whatever was working in September."
    },

    {
      id: "q-origin",
      group: "The proposal",
      ask: "Where did the microservices proposal come from?",
      reveals: "f-origin",
      answer: "A senior engineer wrote it up after last November. The paper opens with the release freeze. Latency appears on page four."
    },
    {
      id: "q-k8s",
      group: "The proposal",
      ask: "What is Kubernetes expected to fix?",
      requires: ["f-origin"],
      locked: "Available once you know where the proposal came from.",
      reveals: "f-k8s",
      answer: "Two things, once you ask: “deploy without taking the site down”, and “handle the peak without paying for it all year”."
    },
    {
      id: "q-capability",
      group: "The proposal",
      ask: "Who would run the platform?",
      requires: ["f-origin"],
      locked: "Available once you know where the proposal came from.",
      reveals: "f-capability",
      answer: "Two operations engineers. No container platform today, and no one on call at weekends. Founders' Week contains two."
    },

    {
      id: "q-availability",
      group: "The expectations",
      ask: "What availability is required?",
      reveals: "f-availability",
      answer: "Nobody has written one down. The answer offered is “it needs to be up”. There is no recovery target either."
    },
    {
      id: "q-users",
      group: "The expectations",
      ask: "How many customers use the portal?",
      reveals: "f-users",
      answer: "About 90,000 sessions a day. Roughly 400,000 on the first day of Founders' Week."
    },
    {
      id: "q-hosting",
      group: "The expectations",
      ask: "Where does it run today?",
      reveals: "f-hosting",
      answer: "Three virtual machines in a rented data centre, scaled up rather than out."
    }
  ],

  /* -----------------------------------------------------------------------
     The problem frame.

     `rows` are ordered as they should read. A row appears when `when` is
     satisfied, and can be rewritten by a later fact through `upgrades`.

     `why` is the explanation half of the "Why did this change?" disclosure.
     The other half is derived at render time: the question that produced the
     current wording, and what the row said before it. A row with no
     transition behind it has no `why` and shows no disclosure.
     --------------------------------------------------------------------- */

  frame: {
    heading: "The problem, as it currently stands",
    naiveNote: "Nothing has been established yet. This is the brief restated.",

    request: {
      label: "As stated",
      text: "The customer portal is struggling."
    },

    solution: {
      label: "Requirement",
      qualifier: "as the brief presents it",
      text: "Move to microservices and Kubernetes before November.",
      stages: [
        {
          when: "f-origin",
          label: "Proposed solution",
          qualifier: "not a requirement",
          text: "Move to microservices and Kubernetes before November.",
          why: "Because discovery found where it came from. It was written up as an answer to the release freeze, months before anybody measured the latency it is now expected to fix."
        },
        {
          when: "f-k8s",
          label: "One possible response",
          qualifier: "to a better-defined problem",
          text: "Move to microservices and Kubernetes. Chosen to deliver deployment without downtime, and peak capacity without paying for it all year.",
          why: "Because the outcomes it was chosen for are now stated, and neither of them names Kubernetes. It may still be the right answer. It is no longer the only one on the table."
        }
      ]
    },

    rows: [
      {
        id: "problem",
        label: "Problem",
        when: "f-symptom",
        text: "Checkout degrades under campaign load. Browsing and search do not.",
        why: "Because “struggling” was traced to one part of the journey, under one condition. The rest of the portal was never the problem.",
        upgrades: [
          {
            when: "f-numbers",
            text: "Under campaign load, checkout p95 rises from 1.2s to 9s and abandonment at the payment step triples.",
            why: "Because a complaint became a measurement. You can design against a measurement."
          }
        ]
      },
      {
        id: "evidence",
        label: "Evidence",
        when: "f-pricing",
        text: "One synchronous promotions call, made once per basket line, accounts for about 70% of peak checkout time.",
        why: "Because the slow step was located, and then what it calls was named. Until both were known, the cause was a guess.",
        upgrades: [
          {
            when: "f-cache",
            text: "One synchronous promotions call, once per basket line, accounts for about 70% of peak checkout time. The rules behind it change two or three times a day.",
            why: "Because the cost is now known to be paid on every request, for an answer that changes a few times a day."
          }
        ]
      },
      {
        id: "problem-two",
        label: "Second problem",
        when: "f-deploy",
        text: "Releasing takes a four-hour outage, so changes are frozen for six weeks before every campaign.",
        why: "Because it turned up on its own. It is not the latency problem, it is not caused by it, and it will not be fixed by fixing it."
      },
      {
        id: "constraint",
        label: "Hard constraint",
        when: "f-november",
        text: "Founders' Week, 7–14 November. Fixed by contracted media buying.",
        why: "Because it was checked rather than assumed. It is genuinely immovable, which not every date is."
      },
      {
        id: "org",
        label: "Organisational constraint",
        when: "f-capability",
        text: "Two operations engineers, no container platform, and no weekend on-call, during a campaign that spans two weekends.",
        why: "Because the proposal needs somebody to run it, and this is who that would be."
      },
      {
        id: "unknown",
        label: "Important unknown",
        when: "f-availability",
        text: "No stated availability or recovery target.",
        why: "Because every option on the table costs a different amount depending on the answer, and nobody has one."
      },
      {
        id: "context",
        label: "Context",
        when: "f-users",
        text: "90,000 sessions a day, about 400,000 on the first day of the campaign.",
        why: "Because the scale is now on the record. Worth knowing, and notice that it did not change what the problem is.",
        also: "f-hosting",
        alsoText: "90,000 sessions a day, about 400,000 on the first day. Three virtual machines in a rented data centre, scaled up rather than out.",
        alsoWhy: "Because where it runs today is now on the record too. Also worth knowing, and also not a change to the problem."
      }
    ],

    whyLabel: "Why did this change?",
    whyAsked: "What you asked:",
    whyBefore: "It previously read:",
    whyBeforeLabel: "It was previously listed as:"
  },

  /* -----------------------------------------------------------------------
     What the frame still lacks. Deliberately qualitative — there is no
     discovery score, because a score would tell the learner they were
     finished rather than making them look at the frame.
     --------------------------------------------------------------------- */

  checks: {
    legend: "Where the frame stands",
    items: [
      { id: "measured", when: "f-numbers", text: "The problem is stated in measurable terms" },
      { id: "caused", when: "f-pricing", text: "The cause is supported by evidence" },
      { id: "separated", when: "f-k8s", text: "The proposed solution is separated from the outcome it serves" },
      { id: "unknown", when: "f-availability", text: "A decision-changing unknown is named" }
    ],
    met: "(met)",
    notYet: "(not yet)",
    complete: "All four met. The case is done. Read the debrief at the foot of the page, then take the method to a request of your own in the section below and export your note."
  },

  /* -----------------------------------------------------------------------
     Classification. Statements appear as the facts behind them land, so the
     learner is always sorting something they have just seen.

     There is no answer key here, on purpose. Statements like these are
     regularly two things at once — a date can be a constraint to one party
     and a preference to another — and a page that marked a choice would be
     teaching that the categories are cleaner than they are.

     So a choice produces two things instead. `consequences` says what that
     classification commits you to and hands back the question it obliges
     you to ask. The `note` on the item is an observation about the
     statement, the same whichever category was chosen. Putting the two
     together is the exercise.
     --------------------------------------------------------------------- */

  classify: {
    legend: "What kind of statement is this?",
    prompt: "Choose a category",
    options: [
      { value: "requirement", label: "Requirement" },
      { value: "constraint", label: "Constraint" },
      { value: "assumption", label: "Assumption" },
      { value: "solution", label: "Proposed solution" },
      { value: "unusable", label: "Not yet usable" }
    ],

    /* Each names the category, so the response stands on its own in the live
       region rather than depending on the control above it. */
    consequences: {
      requirement: "Call it a requirement and somebody has to be able to tell whether it has been met. By how much, and under what conditions?",
      constraint: "Call it a constraint and nothing you design changes it. Who fixed it, and what would it take for them to unfix it?",
      assumption: "Call it an assumption and it might not be true. What would you check, and what changes if the answer surprises you?",
      solution: "Call it a proposed solution and it is an answer to something. What outcome was it chosen to deliver, and who else could deliver that?",
      unusable: "Call it not yet usable and it has to become something you can design against. What is missing: a measure, a condition, an owner?"
    },

    items: [
      {
        id: "c-scalable",
        when: "f-symptom",
        statement: "“The portal must be scalable.”",
        note: "Nobody has said scalable to what, under what load, or at what cost."
      },
      {
        id: "c-november",
        when: "f-november",
        statement: "“Founders' Week begins on 7 November and cannot move.”",
        note: "The date was set outside the project, by media buying that is already contracted."
      },
      {
        id: "c-p95",
        when: "f-numbers",
        statement: "“Checkout p95 must stay under 2 seconds during campaign traffic.”",
        note: "It carries a measure and a condition, so you could tell whether it had been met."
      },
      {
        id: "c-k8s",
        when: "f-origin",
        statement: "“The portal must run on Kubernetes.”",
        note: "It names a technology rather than an outcome, and it arrived written as a need."
      },
      {
        id: "c-recalc",
        when: "f-cache",
        statement: "“The promotions result has to be recalculated on every request.”",
        note: "Nobody decided this. It is how the system happens to behave, and everybody is treating it as settled."
      }
    ]
  },

  /* -----------------------------------------------------------------------
     Need a hand? — context-sensitive and deterministic. The same state
     always produces the same step.

     A step directs attention. It never names the question to ask, never says
     which statement is a constraint or an assumption, and never states what
     discovery will turn up. Each one describes where the learner has got to
     and what is still missing from it; choosing the question is the work,
     and handing that over would leave nothing to practise.
     --------------------------------------------------------------------- */

  guide: {
    start: [
      {
        text: "Nothing here has been established yet. The brief says how the portal feels, not what it does.",
        target: "[data-hook=\"questions\"]"
      },
      {
        text: "After each answer, look at the problem frame rather than the answer itself. That is where the work shows.",
        target: "[data-hook=\"frame\"]"
      }
    ],
    measured: [
      {
        text: "You know what fails. You do not yet know how badly, or how anybody would tell.",
        target: "[data-hook=\"questions\"]"
      }
    ],
    caused: [
      {
        text: "You know how bad it is. You do not know why. Getting from one to the other usually takes more than one question.",
        target: "[data-hook=\"questions\"]"
      }
    ],
    separated: [
      {
        text: "The complaint is getting clearer. Meanwhile the technology named in the brief has not been examined at all.",
        target: "[data-hook=\"questions\"]"
      }
    ],
    unknown: [
      {
        text: "Some questions are worth asking for the answer. Some are worth asking because there is not one.",
        target: "[data-hook=\"questions\"]"
      }
    ],
    done: [
      {
        text: "Read the frame from top to bottom, then read the brief again. Notice which one you could design from.",
        target: "[data-hook=\"frame\"]"
      },
      {
        text: "Now do the same to something of your own, further down the page.",
        target: "[data-hook=\"own\"]"
      }
    ]
  },

  /* -----------------------------------------------------------------------
     Own work.
     --------------------------------------------------------------------- */

  own: {
    heading: "Now one of yours",
    lead: "Take a request you were actually given. Two sentences is plenty. Fill in what you can. The boxes you leave empty become your next discovery questions.",
    unlockedNote: "This section keeps what you type. Resetting the case above will not touch it.",
    lockedNote: "This section opens by itself when all four checks above are met. You can open it earlier if you want to.",
    open: "Open this section now",
    fields: [
      {
        id: "request",
        label: "The request, as you were given it",
        hint: "Quote it. Do not tidy it up.",
        placeholder: "“We need to move this application to the cloud before the end of the financial year.”",
        artefact: "Original request"
      },
      {
        id: "problem",
        label: "The problem, as far as you can currently state it",
        hint: "What is failing, for whom, under what conditions.",
        placeholder: "",
        artefact: "Current problem statement"
      },
      {
        id: "requirements",
        label: "Confirmed requirements",
        hint: "One per line. Only the ones with a measure and a condition.",
        placeholder: "",
        artefact: "Confirmed requirements",
        list: true
      },
      {
        id: "constraints",
        label: "Constraints",
        hint: "One per line. Things that are fixed outside your control.",
        placeholder: "",
        artefact: "Constraints",
        list: true
      },
      {
        id: "assumptions",
        label: "Assumptions to validate",
        hint: "One per line. Things everybody is treating as settled.",
        placeholder: "",
        artefact: "Assumptions to validate",
        list: true
      },
      {
        id: "solutions",
        label: "Proposed solutions under consideration",
        hint: "One per line. Including any that arrived inside the request.",
        placeholder: "",
        artefact: "Proposed solutions under consideration",
        list: true
      },
      {
        id: "unknowns",
        label: "Important unknowns",
        hint: "One per line. The ones that could change the decision.",
        placeholder: "",
        artefact: "Important unknowns",
        list: true
      }
    ],

    /* Generated from the empty slots. This is the reuse of the method rather
       than a form: the gaps in the frame are the next questions. */
    suggestLegend: "Next discovery questions",
    suggestNote: "Generated from what your frame is still missing.",
    suggestions: {
      problem: "What specifically is failing, for whom, and under what conditions?",
      requirements: "Which of the stated needs has a measure and a condition attached?",
      constraints: "What is already fixed: dates, contracts, platforms, people?",
      assumptions: "What is everybody treating as settled that nobody has checked?",
      solutions: "What solution is already inside the request, and who put it there?",
      unknowns: "Which unanswered question could change the decision?"
    },
    always: "Of your unknowns, which would you spend a week on, and which would you accept and move on?",

    clear: "Clear my notes",
    clearConfirm: "Press again to clear",
    cleared: "Your notes have been cleared.",
    clearAborted: "Left alone."
  },

  /* -----------------------------------------------------------------------
     The debrief.

     This is the only place in the activity that says what the case turned
     out to mean, and it lives here rather than in activity.html so that it
     is not sitting in the page for somebody to read before they have asked a
     question. It is written into the document when the four checks are met
     and taken out again when the case is reset. Longer than anything else
     here, legitimately: the learner now has something to think with.
     --------------------------------------------------------------------- */

  debrief: {
    sections: [
      {
        heading: "The brief contained four different kinds of statement",
        body: "A symptom, a deadline, an organisational fact and a technology choice arrived in one sentence, in the same tone of voice. Design that treats them as one kind of information starts from the wrong place. Separating them is most of the work, and it costs one meeting."
      },
      {
        heading: "The proposal was not foolish",
        body: "Kubernetes came from somebody who had watched a release freeze eat six weeks before a campaign and wanted it to stop. That is a real concern, written down as a technology. Discovery does not discredit it. It recovers the outcome underneath it, so the outcome can be met by whatever meets it best. The answer may still turn out to be Kubernetes."
      },
      {
        heading: "Two problems, not one",
        body: "Peak checkout latency and a four-hour release outage are separate. They have different causes, different remedies and different urgencies, and only one of them is on the critical path to November. One architecture programme aimed at both is how the November deadline gets missed."
      },
      {
        heading: "The most valuable question had no answer",
        body: "Nobody could state a required availability. That absence changes what every option is worth: the cost of a multi-node platform, the acceptability of a cache, the case for doing anything at all before November. An unknown that changes what the options are worth is worth more than a fact that confirms what you already suspected."
      }
    ],

    /* Rendered last. Says the case is finished and where the export is. */
    close: "That is the case finished. Your export is above, under Take this away: it is built from your own section, not from Marlow & Finch, so fill in at least the request and the problem before you press Copy or Download.",

    /* `lead` is set in bold and read as the claim; `body` qualifies it. */
    limits: [
      {
        lead: "Discovery is not this tidy.",
        body: "Here every question has an answer and the answers agree with each other. Real stakeholders contradict one another, and the most important person is often not in the room."
      },
      {
        lead: "The client is not wrong.",
        body: "Nothing here establishes that Marlow & Finch should not adopt Kubernetes. It establishes that the decision has not been made yet."
      },
      {
        lead: "No architecture has been done.",
        body: "This is the work before the work. A well-framed problem is not a design, and a framing note is not a discovery pack."
      },
      {
        lead: "The numbers are invented.",
        body: "They are internally consistent and they are not measurements of anything."
      }
    ]
  },

  /* -----------------------------------------------------------------------
     The artefact.
     --------------------------------------------------------------------- */

  artefact: {
    title: "Take this away",
    lead: "A discovery and problem-framing note, as Markdown, built from what you typed in your own section. It goes in a repository, a ticket or a wiki.",
    note: "Markdown, so it pastes wherever your team already writes things down.",
    notReady: "Fill in at least the request and the problem statement in your own section first.",
    heading: "Discovery / Problem Framing Note",
    nextSection: "Next discovery questions",
    footer: "Produced with Architecture Practice Lab — “What are we actually solving?”. This is the output of one framing exercise, not a complete discovery pack.",
    empty: "_Not yet established._"
  },

  /* -----------------------------------------------------------------------
     Short interface strings and announcements.
     --------------------------------------------------------------------- */

  ui: {
    questionsLegend: "Ask the client",
    asked: "Asked",
    answerLabel: "What you were told",
    ready: "Ready. Answer the question above to open the workspace.",
    opened: "Workspace open. Press a question under Ask the client; the problem frame changes as you ask them.",
    /* Named rather than generic. "The frame has changed" eleven times is
       the noise that makes people switch a screen reader's live regions off;
       the row that moved is both shorter to hear and more useful. */
    frameChanged: function (labels) {
      return "Frame updated: " + labels.join("; ") + ".";
    },
    ownUnlocked: "Your own-work section is now open, below the case.",
    unlocked: "The debrief and your own-work section are open below the case.",
    debriefOpen: "The debrief is open below the case.",
    resetCase: "The case is back to the brief. Your own notes are untouched."
  }
};
