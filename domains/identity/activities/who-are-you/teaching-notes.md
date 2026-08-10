# Who are you, and who says so? — teaching notes

## Intended level

Foundational, and the first activity in Identity and Security. No prior
security vocabulary is assumed: all eight terms are defined in place, four on
state two and four on state three.

It pairs well after **Follow one order**, which establishes system,
responsibility, interface and dependency, and after **Read the address**, which
establishes that a request passes through stages and stops at the first one
that fails. It depends on neither.

The target audience is anyone who has ever said "it must be a permissions
thing" about a person who could not sign in.

## Objectives

By the end a learner should be able to:

- say what identity, authentication and authorisation each mean, and which
  question each of them answers;
- describe what an identity provider is for, and what it is not for;
- read a sign-in as an ordered flow between three parties and say which party
  performed each step;
- say what a token carries and what it does not carry;
- explain why a sign-in that succeeds settles nothing about access;
- read an access-denied incident and say whether it is an authentication
  failure or an authorisation refusal, and therefore whose fact to go and look
  at.

## Duration

About twenty minutes alone. Forty with a debrief, which is where the value is
for a group.

## Preparation

None. It runs in a browser with no network access and no account.

If you are running it from the front, open it once beforehand and work through
to state six, so you have seen both kinds of failure appear on the board.

Note that only two parties are on the board at the start. The identity provider
arrives on state three, at the moment the expenses application turns out not to
be able to answer the first question itself — that is worth pausing on rather
than reading past.

Worth knowing before you start: **nothing here is real**. No password is
checked and no token is issued. A run is a fixed consequence of three settings
and one placement switch, and the pause between stages exists so the order is
visible. It is not a latency figure and should never be presented as one.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one to three together. State three is the worked example and it is
watched, not predicted: run it, then read down the board out loud, and stop on
the two cards marked as checks. Ask which lane each of them is in before
you say anything about it.

Let people work states four to six themselves or in pairs. Bring the room back
for state seven onwards.

The moment to slow down is **state four straight after state three**. Those two
runs are the whole activity: identical top half, different ending. Ask what
changed in the sign-in before you let anyone answer. The answer is nothing.

The second moment is **state five**. Adding a group at the identity provider
makes the same request succeed, and a room will often conclude from that that
the identity provider granted the permission. It did not: it recorded a fact,
and the expenses application read that fact and applied its own rule. If you
run this activity from the front and skip one state, do not let it be this one.

## The prediction question

> Somebody tells you they cannot do something in an application. What is the
> first question you would ask them?

Take answers before starting. You will usually get "have you tried signing out
and in again" and "what does the error say". Write them up. The activity
replaces both with a better first question — *did you get in?* — and the
debrief is strongest if you come back to the board at the end.

## Activity sequence

| State | What happens | Kind |
| --- | --- | --- |
| 1 | Two questions, two parties, nothing has run | read only |
| 2 | The one question split into three, on one concrete case | worked example |
| 3 | One sign-in that works, end to end | worked example |
| 4 | The same sign-in, and the approval refused | guided, with a hint |
| 5 | One group added at the identity provider; the same action allowed | guided, with a hint |
| 6 | The old password; the flow stops at the identity provider | guided, no hint |
| 7 | A service desk ticket: which question failed? | guided, with a hint |
| 8 | A second ticket, no hint, and then produce it on the board | independent |
| 9 | The same errand with the application checking the password itself | guided |
| 10 | The flow in order, the eight words, a quick check | recap |

Ten states. The count follows the subject: two kinds of failure, each of which
needs its own manipulation to be felt rather than asserted, and an architecture
comparison that only means anything once both have been seen.

The three settings are shown as **read-only values until state four**. A
learner who breaks the sign-in before seeing one work has been shown a failure
first, which is the wrong order to meet this subject in. Nothing on the page is
ever a disabled form control.

The control that leads into the recap says **Finish**, not Continue.

## What the settings do

| Setting | Value | The run |
| --- | --- | --- |
| The password Maya types | Her current one | passes the check |
| | One she changed last week | stops at the identity provider |
| The groups her account is in | All staff | may submit, may not approve |
| | All staff, and Expense approvers | may do both |
| What she asks for | Submit her own claim | allowed for any signed-in member of staff |
| | Approve a colleague's claim | needs the Expense approvers group |
| Where the password is checked | At the identity provider | the three-party flow |
| | In its own table | the identity provider's lane is empty |

They are evaluated in flow order, so **breaking two things at once is worth
demonstrating on purpose**: set the old password *and* ask to approve a claim
while she is only in All staff, and the authorisation refusal is invisible,
because that step is never reached. That is the honest edge of the model and
the best answer to anyone who thinks the two kinds of failure are always
distinguishable from the outside.

## Debrief questions

1. In state four the sign-in was perfect and the answer was still no. What does
   that do to the sentence "she has access"?
2. In state six, what did the run tell you about her permissions? (Nothing. The
   step that reads them never ran. That is the answer.)
3. State five changed one fact at the identity provider and the answer changed.
   Who decided that Maya may approve a claim?
4. A colleague says "just give them access". Access to what, decided by whom,
   and recorded where?
5. In state nine the identity provider's lane was empty and everything still
   worked. What did the organisation lose, and what did the application gain?
6. Think of an access problem you have actually seen. Which of the two was it,
   and how long did it take anyone to say so?

Question three is the one worth the most time, and question two is the one most
often got wrong.

## Likely misconceptions

**"Authentication proves who you are."** It checks evidence. Evidence can be
stolen, shared or out of date, and every line in this activity says *checked*
rather than *proved*. Watch for the word "proves" in the room and replace it
out loud.

**"Signing in gets you in."** State four exists for this one. Authentication
succeeded in full and the run still ended in a refusal.

**"The identity provider decides what you can do."** It records which groups an
account is in. The rule about what a group may do belongs to the application
that holds the action. State five is built to make this unarguable: nothing
about the expenses application changed, and the answer changed.

**"The token contains the permissions."** It contains claims about the account.
An application that reads a group name out of a token is still applying its own
rule to it.

**"A token is the password in another form."** The password is checked at the
identity provider and does not travel to the application. This is worth saying
explicitly, because it is the misconception that makes single sign-on sound
alarming.

**"The session is what lets her approve the claim."** The session is what saves
her signing in again. The rule is applied at the decision step, on every run.

**"Single sign-on means one password everywhere."** One place the password is
checked, and evidence of that check to each application. The distinction is the
last question in the quick check.

**"Access denied is one problem."** It is two, and they are put right in
different places by different people. If a learner leaves with only one
sentence, this is the one.

## Limitations

One sign-in, one fictional estate, three settings and one placement switch.
Nothing is measured; the board is asserted from the settings, and no password,
token, protocol or timing is modelled.

The flow is simplified in three deliberate ways, all recorded in `modelNotes`:
the protocol is omitted, the token is one line rather than a structure, and
group membership is the single input to the authorisation decision. That last
one is one common arrangement rather than the only one, and the copy is careful
to say that the rule belongs to the application rather than that permissions
are always modelled as groups.

### What this activity deliberately does not teach

OAuth 2.0, OpenID Connect, SAML, what is inside a JWT, claims mapping, RBAC and
ABAC, multi-factor implementation, conditional access, refreshing a token,
certificate authentication, service principals, managed identities, federation
protocols and Kerberos are all out of scope, and all belong to later activities
in this domain.

Two of them will come up in the room. Somebody will ask what the token actually
looks like, and somebody will ask about multi-factor authentication the moment
the password is called evidence. Both are good questions asked early: note them,
say which activity they belong to, and move on. Naming something in passing is
not teaching it, and an activity that answers every good question asked of it
teaches none of them well.

## Accessibility notes

The board is ordinary markup rather than a drawing, so it needs no second
representation: every row carries its number, the party performing it, the
party it sends to, what the stage is, whether it is a check and which
question that decision answers, whether it happened, and what it produced — all
as text in reading order. The arrow between two party names is the only
decoration and is `aria-hidden`.

The three lanes are a second, visual statement of which party a card belongs
to, and the column is a second statement of when it happened. Below 52rem the
lanes stack into one numbered list and nothing is lost: every card carries its
stage number and its party in words.

Two columns until state three, three from then on. The identity provider's card
is the term "identity provider" on screen, and no term in this activity appears
before the state that defines it.

Every stage state is a word on the card. "Never happened" is drawn additionally
as an unfilled dashed row, so it is distinguishable from "Stopped here" with no
colour at all. Forced colours is handled.

The stages are staggered — about six and a half seconds for the nine, with the
longest pauses where the flow crosses from one party to another and where
somebody decides something — so the order is visible. A learner who would
rather set the pace presses **Step through** instead, which draws one stage per
press; once a run has finished, the run control offers **Replay the flow**. The
staggering becomes a single instant
update when the reader has asked for reduced motion. The run control stays live
throughout: a press while the board is still filling in starts the flow again
with whatever the settings say at that moment, which is what its label promises
and is what a learner who has just changed a setting means by it. Nothing on
this page is ever disabled, in either the property or the `aria` sense.

A polite live region carries one message per action: the outcome of a run and
where it stopped, the reason for an answered classification, and the new value
of a changed setting.

## Optional extension

The recap carries three fields for an application the learner works on: what it
is, which system checks who its users are, and which system decides what they
may do there. Five minutes, and then ask the room how many could answer the
third one. In most organisations the second is easy and the third is not, and
that gap is the beginning of the domain's artefact.

## Reference values a facilitator can verify

The flow is nine stages, left to right: 1 Maya opens the application, 2 the
application sends her to the identity provider, 3 Maya presents her password to
the identity provider, 4 the identity provider's **authentication check**,
5 the token to the application, 6 the session, 7 Maya's access request, 8 the
application's **authorisation check**, 9 the action. Six of them carry a
labelled chip in the lane it arrived in; the session is a badge on stage six.

- With the working settings — current password, All staff, submit her own claim
  — all nine stages read **Happened**, the flow runs to the end and the verdict
  reads **Allowed**. Claim 4471 is submitted.
- State four: set the action to approve. Stages one to seven read **Happened**;
  stage eight, the expenses application's authorisation check, reads **Stopped
  here**; stage nine reads **Never happened**. The verdict reads **Denied —
  Authentication succeeded. Authorisation denied the action.** The identity
  provider's card still says it checked Maya's password and issued a token.
- State five: add Expense approvers. The token line changes to
  `groups All staff, Expense approvers`, the check at stage eight now says the
  token lists the group, and the run completes.
- State six: set the password to the one she changed last week. Stage four, the
  identity provider's authentication check, reads **Stopped here** and stages
  five to nine read **Never happened** — so no Token chip and no Session badge
  are drawn at all. The verdict reads **Refused — Authentication failed. The
  authorisation check was never reached.** Her groups are unchanged and make no
  difference.
- State seven: the answer is authentication. Choosing authorisation is answered
  with the reason, the control keeps its mark and stays pressable, and the
  question stays open. Nothing is scored.
- State eight: the answer is authorisation. The settings and the run controls
  appear only once the classification is settled, and the run the state asks
  for is the state-four one: current password, All staff, approve.
- State nine: switch the placement. The flow is seven stages rather than nine,
  the identity provider's lane is empty — no card and no chip arriving — and
  its card reads "Took no part in this sign-in". The Credential chip now lands
  in the expenses application's lane instead.

If a learner produces a run the state was not waiting for, the panel names what
happened and then exactly which control to move and to what: *Set "The groups
Maya's account is in" to "All staff".* Following it always completes the state,
from any combination — `scripts/test-who-are-you-run.js` walks all thirty-two
of them to prove it.
- The artefact is available only at state ten. It records the runs the learner
  actually produced, the two tickets with the classification they settled on,
  and whatever they typed into the three fields — and nothing else.
