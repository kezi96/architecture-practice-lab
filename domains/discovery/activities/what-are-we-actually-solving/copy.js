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
     The gate. Not scored: the job is to make the learner commit to a
     judgement before discovery moves it.
     --------------------------------------------------------------------- */

  gate: {
    missing: "Choose one before opening the workspace.",
    answers: {
      begin: {
        verdict: "Noted.",
        body: "Hold on to that. You will be able to check it against the frame at the end."
      },
      clarify: {
        verdict: "Noted.",
        body: "Which few? Keep your list. It is worth comparing with what discovery actually turns up."
      },
      undefined: {
        verdict: "Noted.",
        body: "Then the useful question is which missing piece matters most. That one is harder."
      }
    },
    skipped: {
      verdict: "Skipped.",
      body: "The workspace is open."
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
     `why` is what the "Why did this change?" disclosure says.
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
        text: "Two operations engineers, no container platform, and no weekend on-call — during a campaign that spans two weekends.",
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
        also: "f-hosting",
        alsoText: "90,000 sessions a day, about 400,000 on the first day. Three virtual machines in a rented data centre, scaled up rather than out."
      }
    ],

    whyLabel: "Why did this change?"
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
    complete: "The frame has changed enough to be worth taking somewhere."
  },

  /* -----------------------------------------------------------------------
     Classification. Statements appear as the facts behind them land, so the
     learner is always sorting something they have just seen.
     --------------------------------------------------------------------- */

  classify: {
    legend: "What kind of statement is this?",
    prompt: "Sort it.",
    options: [
      { value: "requirement", label: "Requirement" },
      { value: "constraint", label: "Constraint" },
      { value: "assumption", label: "Assumption" },
      { value: "solution", label: "Proposed solution" },
      { value: "unusable", label: "Not yet usable" }
    ],
    items: [
      {
        id: "c-scalable",
        when: "f-symptom",
        statement: "“The portal must be scalable.”",
        answer: "unusable",
        right: "Scalable to what, under what load, at what cost?",
        wrong: "There is nothing to design against yet. Scalable is a direction, not a target."
      },
      {
        id: "c-november",
        when: "f-november",
        statement: "“Founders' Week begins on 7 November and cannot move.”",
        answer: "constraint",
        right: "Nothing you design changes that date.",
        wrong: "It is not something you can trade away. The date is fixed outside the project."
      },
      {
        id: "c-p95",
        when: "f-numbers",
        statement: "“Checkout p95 must stay under 2 seconds during campaign traffic.”",
        answer: "requirement",
        right: "A measure, a condition, and something you can test.",
        wrong: "It has a number and a condition attached. That is exactly what makes it usable."
      },
      {
        id: "c-k8s",
        when: "f-origin",
        statement: "“The portal must run on Kubernetes.”",
        answer: "solution",
        right: "It names a technology, not an outcome.",
        wrong: "It arrived dressed as a requirement. Ask what it is for and it becomes an answer to something else."
      },
      {
        id: "c-recalc",
        when: "f-cache",
        statement: "“The promotions result has to be recalculated on every request.”",
        answer: "assumption",
        right: "And an expensive one, given how rarely the rules change.",
        wrong: "Nobody established this. It is how the system happens to behave, not something anybody decided."
      }
    ]
  },

  /* -----------------------------------------------------------------------
     Need a hand? — context-sensitive and deterministic. The same state
     always produces the same step. No step clicks anything, classifies
     anything, or says what will be found.
     --------------------------------------------------------------------- */

  guide: {
    start: [
      {
        text: "Start with the symptom. “Struggling” is a feeling. Find out what it looks like.",
        target: "[data-hook=\"questions\"]"
      },
      {
        text: "Watch the frame on the right rather than the answer you just read. That is where the work shows.",
        target: "[data-hook=\"frame\"]"
      }
    ],
    measured: [
      {
        text: "You know what fails. Now make it a number — nothing here is designable until it is.",
        target: "[data-hook=\"questions\"]"
      }
    ],
    caused: [
      {
        text: "You have a measurement. Next, follow it: which step, and then what that step calls.",
        target: "[data-hook=\"questions\"]"
      }
    ],
    separated: [
      {
        text: "The problem is getting clearer. The proposal has not been touched yet — ask where it came from.",
        target: "[data-hook=\"questions\"]"
      }
    ],
    unknown: [
      {
        text: "One of these questions has no answer at all. That is usually the one worth finding.",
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
    lead: "Take a request you were actually given. Two sentences is plenty. Then do to it what you just did to Marlow & Finch.",
    unlockedNote: "This section keeps what you type. Resetting the case above will not touch it.",
    lockedNote: "Available once the frame above has genuinely changed — there is no point practising a method you have not seen work yet.",
    open: "Take this to my own work",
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
      constraints: "What is already fixed — dates, contracts, platforms, people?",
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
     The artefact.
     --------------------------------------------------------------------- */

  artefact: {
    title: "Take this away",
    lead: "A discovery and problem-framing note, as Markdown. It goes in a repository, a ticket or a wiki.",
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
    opened: "Workspace open. Thirteen questions on the left; the frame on the right changes as you ask them.",
    /* Named rather than generic. "The frame has changed" eleven times is
       the noise that makes people switch a screen reader's live regions off;
       the row that moved is both shorter to hear and more useful. */
    frameChanged: function (labels) {
      return "Frame updated: " + labels.join("; ") + ".";
    },
    ownUnlocked: "Your own-work section is now open, below the case.",
    resetCase: "The case is back to the brief. Your own notes are untouched."
  }
};
