# Teaching notes — What are we actually solving?

`domains/discovery/activities/what-are-we-actually-solving/`

Ask the room to vote on the opening question before anybody touches the
workspace, and write the split on a board. Come back to it at the end. The
useful moment is not that people change their minds; it is that the people
who said "there is enough to begin" can usually now say what they would have
missed.

The page does the same thing on its own: whatever the learner chose at the
gate is quoted back at the top of the debrief, once the frame has changed
enough, with a question attached. It is not marked. If you are running this
from the front, take the vote anyway — a room comparing its own split is
better than a screen doing it for one person.

---

## Purpose

To make somebody experience a request changing shape under questioning,
rather than be told that requests change shape under questioning.

## The central lesson

> **Good discovery can change the architecture problem before architecture
> design begins.**

Everything else supports it:

- a client request usually contains problems, constraints, assumptions and
  proposed solutions in one sentence and one tone of voice;
- a solution-shaped requirement is normally a real concern imperfectly
  encoded, not a foolish one;
- not every unanswered question matters equally — the ones that matter are
  the ones that change what the options are worth;
- two problems arriving together are not one problem.

## Intended level

Anybody who is given requirements by somebody else. It assumes no particular
technology and nothing about Kubernetes beyond the fact that it exists.

## Duration

- **From the front:** 12 minutes.
- **In pairs:** 20 minutes.
- **With the own-work section and a debrief:** 40 minutes.

## Preparation

Work through it once beforehand so you know what the thirteen questions turn
up. There is no way past the opening question, for you or for them: answer it
honestly, because the page quotes it back at the end and a facilitator with a
recorded position is more use in front of a room than one without.

## Running it from the front

1. Read the brief aloud. Take the vote. Do not comment on the split.
2. Ask the room which single question they would spend their one meeting on.
   Take the most popular and ask it. Read the answer, then say nothing and
   let people look at the frame.
3. Ask what just changed. Somebody will say "the problem got smaller". It did
   — the complaint was about the portal and the problem is in checkout.
4. Work down the complaint group. When the promotions dependency appears,
   stop. This is the moment the activity exists for: the frame now contains
   evidence, and the proposal has not been touched.
5. **Now** ask where the microservices proposal came from, and then what
   Kubernetes is expected to fix. Watch the solution row change label twice.
   Open its *Why did this change?* — it quotes the question that was just
   asked and what the row said before it, so the room can see the transition
   rather than take it on trust.
6. Ask what availability is required. The answer is that nobody knows. Ask
   the room what that absence costs.
7. Finish on the two lower-value questions — customers, hosting. They are
   perfectly sensible, and all they add is context; the frame says so in the
   row's *Why did this change?*. That contrast is the point of including them.

## Scenario logic

Marlow & Finch, a homeware retailer. Eight-year-old customer portal. The
November campaign, Founders' Week, is about 40% of annual trade.

The brief conflates four things:

| In the brief | What it actually is |
| --- | --- |
| "the portal is struggling" | a symptom, unmeasured, and wrong about scope |
| "move to microservices" | a proposal, written for a different problem |
| "and Kubernetes" | a technology choice, standing in for two outcomes |
| "before November" | a genuine, immovable constraint |

The evidence resolves into **two independent problems**: peak checkout
latency caused by a synchronous promotions call, and a four-hour release
outage that freezes changes for six weeks. Only one of them is on the
critical path to November, and the proposal was written for the other one.

## Evidence map and dependencies

Thirteen questions. Six are gated, and only where the dependency is real.

```
q-symptom      →  f-symptom       (always available)
  q-numbers    →  f-numbers       requires f-symptom
  q-stage      →  f-stage         requires f-symptom
    q-deps     →  f-pricing       requires f-stage
      q-cache  →  f-cache         requires f-pricing

q-november     →  f-november      (always)
q-deploy       →  f-deploy        (always)

q-origin       →  f-origin        (always)
  q-k8s        →  f-k8s           requires f-origin
  q-capability →  f-capability    requires f-origin

q-availability →  f-availability  (always)
q-users        →  f-users         (always, low value)
q-hosting      →  f-hosting       (always, low value)
```

Every question is reachable from the seven that start available, so there is
no dead end and no unreachable evidence.

Frame rows and what triggers them:

| Row | Appears with | Rewritten by |
| --- | --- | --- |
| Problem | `f-symptom` | `f-numbers` |
| Evidence | `f-pricing` | `f-cache` |
| Second problem | `f-deploy` | — |
| Hard constraint | `f-november` | — |
| Organisational constraint | `f-capability` | — |
| Important unknown | `f-availability` | — |
| Context | `f-users` | `f-hosting` |
| Proposed solution | present from the start | `f-origin`, then `f-k8s` |

The four qualitative checks are simply `f-numbers`, `f-pricing`, `f-k8s` and
`f-availability`. There is no score, no weighting and no hidden model of
discovery quality — deliberately, because a score tells people they have
finished instead of making them read the frame.

Meeting all four is also what opens the debrief and the own-work section. The
debrief interprets the case, so **resetting the case takes it away again**
along with the quoted opening judgement; own-work notes are not part of the
case and stay exactly where they were.

The debrief is not merely hidden until then — its text is not in the page.
It is written into the document from `copy.js` at the moment the four checks
are met and removed again on reset, so somebody who reads the source, or runs
a find on the page, cannot get the conclusion out of it before working for it.
Worth knowing if you are preparing: read `copy.js`, not the rendered page.

Every row that changed offers *Why did this change?*, and two of the three
lines in it are derived rather than written: the question that produced the
current wording, and what the row said before that question was asked. A row
that has only just appeared shows the question and the explanation; a row that
was rewritten also shows what it replaced. Rows that never changed — the
client's own words at the top — have no disclosure at all.

## Reference state a facilitator can verify

Asking only these six, in any order, satisfies all four checks and opens the
own-work section:

> what specifically is failing · what it looks like in numbers · where in
> checkout · what that calls · where the proposal came from · what Kubernetes
> is expected to fix · what availability is required

(That is seven questions; `q-stage` is needed to reach `q-deps`.)

At the end of a full run the frame has **eight rows** and the solution row
reads *One possible response — to a better-defined problem*.

## Prediction question

*Would you start designing from this brief?* — yes, there is enough to begin;
I would clarify a few things first; no, the problem is not defined well
enough.

Deliberately not scored. All three are defensible, and scoring it would teach
that there is a correct amount of caution to display in front of a client.

Equally deliberately, there is no way round it. The workspace opens on one of
these three being chosen and on nothing else, because the activity is the
distance between the answer given here and what the frame says an hour later;
somebody who reaches the evidence without a position to hold it against gets a
document read in order instead. It costs one click, including yours.

## Debrief questions

1. The frame ended with eight rows. Which one would you have missed?
2. Which of your questions changed nothing? Was it a bad question?
3. The proposal was written by somebody who had watched a release freeze eat
   six weeks. What should happen to that concern now?
4. Two problems turned up. Which one has to be solved before November, and
   which one only feels urgent?
5. Nobody could state a required availability. Name two decisions that answer
   changes.
6. What would you have designed if you had started from the brief?

## Likely misconceptions

| What people say | What to do with it |
| --- | --- |
| "So Kubernetes is wrong." | Nothing here establishes that. Read the solution row again — it says *one possible response*, not *rejected*. |
| "The client was being stupid." | The proposal came from somebody who had correctly identified a real cost. Ask what they should have written instead. |
| "You should always ask all the questions." | Two of these changed nothing. In a real meeting you have time for four. |
| "The real answer is caching the promotions call." | Perhaps. That is design, and this activity stops before it. Also: nobody has said what availability is required. |
| "Discovery means asking a lot of questions." | It means asking the ones that change the decision. Compare the hosting question with the availability question. |
| "The deadline is the constraint." | It is *a* constraint. The two operations engineers are also one, and it is the one nobody wrote down. |

## Implementation simplifications

State these if anybody asks, and they should:

- **Every question has a straight answer, and the answers agree.** Real
  stakeholders contradict each other and the most important one is usually
  not in the room.
- **Discovery is one meeting with a menu.** It is normally several
  conversations, some of them accidental.
- **The gating is generous.** Only genuine dependencies are enforced; the
  ordering is not used to push people down one intended path.
- **The numbers are invented.** They are internally consistent and they are
  not measurements of anything.
- **The classification is not marked, and that is not an oversight.** Real
  statements are frequently two things at once — the November date is a
  constraint to this project and a decision somebody else could revisit — so
  sorting one produces what that classification would commit you to, plus an
  observation about the statement, and leaves the judgement where it belongs.
  If somebody asks what the right answer was, that question is the discussion.

## What this demonstrates

- That a problem statement can change materially without any new system being
  built or any design being done.
- That the order of discovery affects what is knowable — you cannot ask what
  the slow step calls until you know which step is slow.
- That an unanswered question can be worth more than an answered one.
- That separating a proposal from its intended outcome makes the proposal
  easier to evaluate, not easier to dismiss.

## What this does *not* demonstrate

- Any architecture. This is the work before the work.
- That microservices or Kubernetes are wrong for Marlow & Finch.
- How to run a real discovery, which involves people who disagree.
- How to choose between the options the better-framed problem now allows.
- That a framing note is a discovery pack. The artefact says so on its face.

## The own-work section

It stays closed until all four checks are met, with an escape for whoever is
demonstrating. That is deliberate: practising the method before watching it
work produces a filled-in form rather than a reframed problem.

The next-questions panel is generated from whichever slots are still empty —
the same move the learner has just watched, applied to their own material.

**The clearing control takes two presses** and is separate from the case
reset. Resetting the case never touches own-work notes, and the reset message
says so. If you are running this in a room, say it out loud too: people are
reluctant to type anything real into a page that has a Reset button on it.

## Optional support

**Need a hand?** is context-sensitive: the step depends on how far the frame
has got, and the same state always produces the same step. No step names the
question to ask, says which statement is a constraint or an assumption, or
reports what discovery will turn up — it says where the learner has got to and
what is still missing from it. If somebody is genuinely stuck, that is what
you are for.

**Key terms** carries three entries: *constraint*, *assumption* and *p95*.
Each is used by the activity and defined nowhere else in it. The concept the
activity exists to reveal — a proposal arriving dressed as a requirement — is
deliberately **not** in the glossary; it is taught by the solution row
changing its own label, and a definition would hand it over before anybody
had asked a question.

## Accessibility notes for facilitators

- Asking a question moves focus to the answer, so screen-reader users hear it
  where it appeared. The live region announces only which frame row changed —
  or, on the press that opens them, the debrief and own-work section.
- Sorting a statement announces the response, which is rendered underneath
  the select and would otherwise be seen but not heard.
- Unavailable questions are plain text with a written reason, not disabled
  buttons.
- The frame's row colours are reinforcement only; every row is labelled in
  words.
- If you are projecting, the frame is pinned on wide screens and unpins on
  short ones — a projector at 1024×768 will show it in normal flow.

## Citation and evidence notes

The distinctions here are ordinary professional practice rather than findings
from a particular source: separating problem from solution, requirements from
constraints, and stated needs from measurable ones. The activity deliberately
cites nothing, so that no invented figure appears to derive from a real study.

The one idea worth naming in discussion is that a stakeholder's proposed
solution usually encodes a genuine constraint they have not articulated —
which is why the correct response is to recover the concern, not to overrule
the proposal.
