# Review criteria — Who are you, and who says so?

The fixed standard for the independent review of
`domains/identity/activities/who-are-you/`.

**This file is immutable during a run.** Its sha256 is recorded when the loop
starts and checked again after every builder stage and every review. If it
changes, the run stops as `CRITERIA_CHANGED` and nothing is committed.

Each criterion states what it requires and what observable result makes it
fail. The reviewer applies the stated falsification test, not its own taste,
and judges the implementation and the generated output — never a task marked
complete, and never the builder's account of its own work.

**This is a build job.** The activity did not exist when the run started, so a
failure means it is not built, or is built wrongly.

---

## Layer A — deterministic, and therefore not reviewed here

Established by `python3 scripts/check-all.py`, which must exit 0 before any
review runs: generated-file freshness; colour contrast in both themes; the
`COPY` convention lint; id-namespacing; internal link resolution; metadata
completeness including `artefact`; and the `identity-flow` scenario check,
which proves actor and step ids are unique, that every actor, `to` and `start`
reference resolves, that no actor is defined and unused, that a flow spans
more than one party, that every outcome names a real step or none, that an
outcome which stops part-way cannot report access allowed, and that every
state expectation resolves.

The reviewer must not report a failure these already cover.

---

## Layer B — independent review criteria

### Pedagogy

**APL-PED-01 — The learning target is visible before the interaction**
*Fails if:* no objectives appear before the first meaningful manipulation, or
they list contents rather than what the learner will be able to do.

**APL-PED-02 — The three terms are distinguished before any flow is judged**
Identity, authentication and authorisation are established on a concrete case
before the learner is asked to diagnose anything.

*Fails if:* the learner is asked to classify a failure before the activity has
distinguished the two kinds, or the distinction is made only in the recap.

**APL-PED-03 — A successful sign-in is watched before anything is asked**
*Fails if:* the first sign-in shown is a failure, or the learner is asked to
predict or assemble the flow before seeing one run.

**APL-PED-04 — Both kinds of failure are demonstrated before unaided diagnosis**
A refused sign-in and a refused action are each shown, with the explanation,
before the learner is asked which kind an incident is.

*Fails if:* the first diagnostic question covers a case the activity has not
demonstrated.

**APL-PED-05 — Support reduces**
*Fails if:* the last diagnostic state offers the same scaffolding as the
first, or the hint never withdraws.

**APL-PED-06 — Feedback explains, and never merely labels**
*Fails if:* a wrong classification is answered with a verdict, a restatement
of the correct label, or anything that does not say what in the flow decided
it.

**APL-PED-07 — The principle is named after it has been seen**
*Fails if:* a general statement about identity or access arrives before the
flow that demonstrates it.

### Technical accuracy

**APL-TEC-01 — Identity, authentication and authorisation are correct and distinct**
Identity is who an account represents; authentication is checking evidence of
a claim; authorisation is deciding what an authenticated identity may do.

*Fails if:* any two are conflated, used interchangeably, or defined in terms
of each other in a way that erases the difference.

**APL-TEC-02 — The identity provider's role is accurate and bounded**
It authenticates identities and gives applications evidence of that
authentication.

*Fails if:* the activity states or implies that the identity provider decides
what an application allows, or that it holds each application's permissions,
or that applications cannot make their own access decisions.

**APL-TEC-03 — Successful authentication does not imply access**
*Fails if:* any sentence, state change or visual implies that signing in
grants access, or that a refusal after sign-in means the sign-in was somehow
incomplete.

**APL-TEC-04 — Tokens are described accurately**
A token is data issued during the flow, carrying claims an application can
validate and use.

*Fails if:* a token is called an encrypted password or a password replacement,
or is said to contain permissions as a general property, or the activity
implies an application need not validate what it receives.

**APL-TEC-05 — Sessions are described accurately**
A session is the application's continuing authenticated interaction after
sign-in.

*Fails if:* a session is equated with a token, or is described as granting
permissions, or the activity implies a session is what authorises an action.

**APL-TEC-06 — Authentication failure and authorisation denial stay distinct**
*Fails if:* the two are shown stopping at the same point in the flow, or are
answered with the same explanation, or the activity treats "denied" as one
undifferentiated outcome.

**APL-TEC-07 — Authentication is not overclaimed**
*Fails if:* the activity says authentication proves a party absolutely is who
they claim to be, rather than that evidence was checked.

**APL-TEC-08 — The architecture comparison is honest**
Applications holding their own staff passwords against applications relying on
the organisation's identity provider.

*Fails if:* central identity is presented as universally mandatory, or the
comparison names no advantage of the alternative's simplicity, or an advantage
is asserted that this fictional estate does not support.

**APL-TEC-09 — Category first, product as instance**
*Fails if:* a named product is treated as the general case, or any part of the
activity would become wrong or incomplete if that product were renamed, or
product administration detail appears.

**APL-TEC-10 — The deferred subjects stay deferred**
OAuth 2.0, OpenID Connect, SAML, JWT internals, claims mapping, RBAC and ABAC,
MFA implementation, conditional access, token refresh, certificate
authentication, service principals, managed identities, federation protocols,
Kerberos.

*Fails if:* the learner must understand one of these to complete a state.
Naming one once where accuracy demands it is not a failure.

**APL-TEC-11 — Nothing simulated is presented as measured**
*Fails if:* a time, a count or a rate appears as though it came from a real
system, or `modelNotes` does not record what is simplified.

### Interaction

**APL-INT-01 — The flow is visible, not narrated**
Evidence and messages move between the parties, and the application's state
changes as a result.

*Fails if:* the flow is conveyed only by text appearing under static boxes, or
the representation could be replaced by a paragraph without losing anything.

**APL-INT-02 — Where the decision happens is visible**
*Fails if:* a learner cannot tell from the representation which party checked
the identity and which party decided the access.

**APL-INT-03 — The mechanic was chosen, not inherited**
*Fails if:* it reproduces the growing estate diagram, the value-by-system
comparison, the staged request trace or the integration workbench, or the
header records no reasoning for the representation.

**APL-INT-04 — No answer leakage**
*Fails if:* any outcome, diagnosis or correct classification is present in the
document before the learner acts — including in markup a curious learner can
read.

**APL-INT-05 — Affordance honesty**
*Fails if:* any control is disabled rather than absent, or a control is on
screen during a state where it does not affect anything, or a setting the
learner cannot see still changes what a run does.

**APL-INT-06 — Worked examples look like worked examples**
*Fails if:* a control that demonstrates something is labelled as though the
learner were being asked to decide it.

**APL-INT-07 — No state is a dead end, and progress is truthful**
*Fails if:* completing a state exposes no route onward, or the progress
indicator counts something other than the states a learner passes through, or
the final state is reachable without passing the others.

**APL-INT-08 — Deterministic reset**
*Fails if:* reset leaves any run, mark, classification, flow position or
setting behind, or two resets do not produce the same page.

**APL-INT-09 — Each layer says its own thing**
*Fails if:* the visual, the status or transcript, and the explanation narrate
the same events, or the explanation after a run retells what the learner just
watched instead of adding the principle or the consequence.

### Language

**APL-LAN-01 — Named actor, concrete action, clear consequence**
*Fails if:* a role noun stands in for a system that could be named — *the
requesting party*, *the identity side*, *the far side*, *the starter* — or a
nominalisation hides the actor, as in *the application consumes identity* or
*the authentication boundary becomes*.

**APL-LAN-02 — Unfamiliar terms are defined where they are first needed**
identity, authentication, authorisation, identity provider, account, session,
token, credential.

*Fails if:* any is used before it is defined, or a definition is longer than
two plain sentences, or the real term is replaced with something friendlier.

**APL-LAN-03 — A definition is never the only place something is said**
*Fails if:* anything a learner must do to complete a state exists only in a
tooltip, or a term's definition is on screen twice at once.

**APL-LAN-04 — No rhetorical padding**
*Fails if:* the copy asks a question the learner is not expected to answer, or
uses *The key is…*, *What matters is…*, *And notice…*, an unasked-for
contrast, or a compressed rhetorical fragment where a statement would be
clearer.

**APL-LAN-05 — Explained once**
*Fails if:* a point is made and then restated one abstraction higher in the
next sentence, or the same idea is explained on two consecutive states without
new content.

**APL-LAN-06 — Clear language, undiminished technical content**
*Fails if:* a term is reduced to a slogan, or an analogy replaces the
technical statement, or the activity lowers its depth to stay readable.

### Accessibility

**APL-ACC-01 — Operable and legible without a pointer or colour**
*Fails if:* any step needs a drag, a hover or a pointer; or a state, a result
or a party is distinguished by colour alone; or focus is invisible; or a
dynamic change is not announced through a live region.

**APL-ACC-02 — The moving representation has a text equivalent in reading order**
*Fails if:* anything the movement shows exists nowhere in text, or the
equivalent is behind a control a reader must find first.

**APL-ACC-03 — Reduced motion, and narrow screens**
*Fails if:* the activity depends on motion to be understood, or reads
differently with motion reduced, or the document scrolls horizontally at 320px
before or after the learner acts.

### Copy and output

**APL-OUT-01 — Compact, useful recap**
*Fails if:* the recap re-teaches the activity, repeats the same content in two
places on one screen, or omits either the terms or the flow.

**APL-OUT-02 — No fake score**
*Fails if:* anything counts, grades, tallies or tracks correctness — including
a retrieval check reporting a total.

**APL-OUT-03 — A retrieval check, if present, is varied and deterministic**
*Fails if:* the fitting answer is always the first option, or fewer than two
positions are used across the questions, or the option order is shuffled at
runtime, or it does not survive a reload unchanged.

**APL-OUT-04 — The export is secondary until completion**
*Fails if:* the export block carries the same weight during teaching as at the
end, or is removed rather than de-emphasised, or pressing it early fails to
explain why it is not ready.

**APL-OUT-05 — Truthful artefact, no invented state**
*Fails if:* the artefact reports a decision the learner did not make, reads an
input that does not exist, presents itself as a security standard, or omits
that what it records comes from one fictional estate.
