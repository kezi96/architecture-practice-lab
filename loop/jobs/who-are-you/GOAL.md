# Goal — Who are you, and who says so?

`domains/identity/activities/who-are-you/` — **to be created by this job.**

Domain: Identity and Security (`identity`). Level: Foundational.
Status on completion: `draft`.

## This is a build job

The activity does not exist. Build it.

The four completed activities — `follow-one-order`, `who-owns-this-record`,
`read-the-address`, `pick-the-pipe` — are the calibration for conventions,
copy and quality. Read them. **Do not copy their interaction mechanics.**

## What this activity teaches

That *"who are you?"* and *"what are you allowed to do?"* are two different
questions, answered at two different places, and that an application does not
have to hold every user's password to answer the first.

The learner should stop thinking *"logging in gets you in"* and start asking:

- which system is checking who this is?
- which system is deciding what they may do?
- what did the application actually receive, and what does it prove?
- if this was refused, was it refused before or after we knew who they were?

## Learning outcomes

1. distinguish **identity**, **authentication** and **authorisation**;
2. explain the architectural role of an **identity provider**;
3. recognise a basic sign-in flow involving a user, an application and an
   identity provider;
4. distinguish proving an identity from deciding permissions;
5. understand that a successful sign-in does not grant access to everything;
6. read a simple access-denied scenario and say whether the failure concerns
   authentication or authorisation.

## Terms to teach, accurately and concisely

`identity`, `authentication`, `authorisation`, `identity provider`,
`account`, `session`, `token`, `credential`.

Nutshell definitions, in the sentence that first needs each one. Keep the real
terms — do not replace them with vague language. Assume none of them is known.

Working definitions this activity must not depart from:

| Term | What it is here |
| --- | --- |
| Identity | the person or system an account represents |
| Authentication | checking evidence that a party is who it claims to be |
| Authorisation | deciding what an authenticated identity may do |
| Identity provider | a trusted service that authenticates identities and can give applications evidence of that authentication |
| Token | data issued during an identity flow, carrying claims an application can validate and use |
| Session | an application's continuing authenticated interaction with a user after sign-in |

## The scenario

Maya Patel opens the staff expenses application. The application has to answer
two different questions about her, in order, and it answers only one of them
itself.

The estate is the shared one, `data/estates/retail-reference.json`. It already
contains `sys-idp` — an identity provider, vendor SaaS, category *Identity
provider*, `vendorExample: "Microsoft Entra ID; Okta is the same category"`,
owning staff accounts and group membership. Use the category as the subject
and the product only as an instance: the activity must still be correct and
complete if that product were renamed tomorrow. No product administration
detail.

## Interaction

**Make the identity flow visible.** Three parties — the user, the application,
the identity provider — with a protected action after sign-in. Evidence and
messages move between them and the application's state changes as a result.

This must not be text appearing under static boxes. The learner should be able
to see *where in the flow* a decision happened, because that is the whole
lesson: authentication happens in one place and authorisation in another.

**Do not reuse** the growing estate diagram, the data comparison and lineage
view, the staged request trace, or Pick the pipe's integration workbench.
Choose the representation that makes an identity flow visible, and justify it
by what it makes easier to see.

## Shape

Orient on the two questions → pre-teach the three terms on one concrete
distinction → a **worked sign-in that succeeds** → signed in but refused a
protected action → a sign-in that fails at the identity provider → guided
diagnosis of which kind of failure each incident is → an architecture
comparison of where sign-in should live → a compact recap, and a short
retrieval check only if it adds something.

Support reduces across the diagnostic states. No unaided diagnosis before a
worked example of both kinds of failure.

## Deliberately deferred

OAuth 2.0, OpenID Connect, SAML, JWT internals, claims mapping, RBAC and ABAC,
MFA implementation, conditional access, token refresh, certificate
authentication, service principals, managed identities, federation protocols,
Kerberos. Naming a protocol once where accuracy demands it is acceptable; the
learner must never need protocol knowledge to succeed.

## Artefact

Every activity ends with something the learner can take away. Decide what is
genuinely useful here — the domain's own artefact is *a trust boundary and
access map* — and make it record the learner's own work, not the activity's.
