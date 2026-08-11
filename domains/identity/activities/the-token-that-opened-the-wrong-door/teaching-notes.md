# The token that opened the wrong door — teaching notes

For whoever runs the session. None of this is on the learner page.

## Intended level

Intermediate. Assumes the learner knows that one system calls another over
HTTP and that something has to prove who is calling. No token format, no
signature algorithm and no sign-in protocol is assumed, and none is taught —
deliberately, and the brief rules them out.

It sits after *Who are you, and who says so?*, which establishes that
authentication and authorisation are different questions answered in
different places. This activity takes the token itself apart and shows the
two decisions being taken against different claims on it.

## Objectives

By the end, a learner can:

1. read the claims on a token that an architecture argument turns on:
   issuer, subject, audience, expiry, scope and role;
2. say where token validation ends and the application's own decision begins;
3. explain why a genuine, unexpired token for another API is refused;
4. tell a refusal at a gate from a refusal by the application, and say who
   fixes each;
5. spot a grant that is wider than the job needs, and name what it opened.

## Duration

14 minutes on their own. 30–40 minutes run from the front with discussion at
each debrief point.

## Preparation

None. It runs offline in a browser and needs no account, tool or network.

Read the reference values at the bottom of this page first.

## How to run it from the front

Project the scanner. On step 1, select a claim and point at the station that
reads it. The gates read `iss`, `exp` and `aud`; the finance service reads
`scope` and `roles`; nothing reads both. That split is the whole architecture
and everything afterwards is a consequence of it.

On step 2, stop after the second move and point at the action list. Every row
says *not reached*. Ask the room who refused the request. The answer is that
the finance service was never asked.

On step 3, ask for a prediction before the second task: if the issuer is
wrong as well as nothing else, where does the token stop? People reliably
say the audience gate, because that is the one they just used.

On step 4, take answers before each press. "The scope is there now, so it
will work" is the useful wrong answer, and the room says it out loud.

On step 5, read the count aloud before and after. One grant, three doors.

On steps 6 and 7, stop talking.

## The prediction question

Before the scanner appears, ask:

> A service validates every token it receives — signature, issuer, audience,
> expiry. Is that service secure?

Most rooms say yes, or say yes with a qualification they cannot name. Come
back to it at the recap: it has established who is calling and nothing about
what they may do.

## Activity sequence

| Step | What the learner does | What it teaches |
| --- | --- | --- |
| 1 | Reads a claim, a gate and an action | Two decisions, reading different claims |
| 2 | Watches one run through and one stopped | Validation runs first, and alone |
| 3 | Changes the audience, then the issuer | A valid token is valid for something in particular |
| 4 | Grants a scope, then a role | Valid, and refused anyway |
| 5 | Widens a scope and tightens it again | Least privilege, counted |
| 6 | Presents four tokens, keeps one | Choosing by what else it opens |
| 7 | Says where three calls ended | Routing a refusal to the right team |
| 8 | Recap, five checks, three lines of their own | |

## Debrief questions

- Step 2: the expired token still says `invoices.read`. Why did that not help?
- Step 3: which gate would you check first in a real incident, and why does
  the order of the gates matter to the answer?
- Step 4: the finance service asked for a scope and a role. When would you
  design an application to want both?
- Step 5: who in your organisation would notice that a service's scope had
  been widened from one action to a family?
- Step 6: Priya Shah's token works perfectly for the nightly job. What is the
  argument against using it, in one sentence, to somebody in a hurry?
- Step 7: the two refusals go to two different teams. What does your API's
  error message say today?
- Recap: go back to the prediction. What is the answer now?

## Likely misconceptions

**A valid token means an authorised caller.** The single most common one, and
the activity's whole subject. Step 4 shows a token passing every gate and
being refused three times in a row with nothing wrong with it.

**A token is a password.** It is evidence, issued by somebody else, that
anybody holding it can present. That is why it expires, why it names an
audience, and why its scope is worth arguing about. Step 1 says so before the
first run.

**Scope and role are two words for the same thing.** A scope is what one
caller asked to be allowed to do. A role is what the subject is in the
organisation. Step 4 grants them one at a time so the two answers separate.

**Every token has the same claims.** The invoice reader token has no `roles`
claim at all, because a service account has no roles in an organisation. An
application that reads `roles[0]` breaks on the first service account, and
the retrieval check says so rather than letting it pass.

**Checking the issuer is enough.** Anybody can write `finance-api` into a
token; what makes the claim worth reading is which issuer signed it. And a
trusted issuer routinely issues tokens for other APIs, which is exactly what
the audience gate is for.

**Widening a scope grants one more thing.** `invoices.*` is a family, not a
list. It covers what the API has today and whatever is filed under invoices
next year.

**A refused call is a refused call.** One refusal is a token the service
would not accept and belongs to whoever issues tokens. The other is an action
the service would not permit and belongs to whoever owns the API. Step 7
exists for that split.

## Limitations

State these; they are also in `modelNotes` and in the recap.

- Nothing here is measured or simulated. The API, its actions, its scopes,
  its roles, its gates and its five tokens are all invented for the activity.
- No encoding is shown and no signature is checked. The issuer gate stands in
  for the whole question of whether a token is genuine.
- Expiry is modelled as inside or outside a lifetime, not as a clock. Nothing
  on the page depends on the time of day.
- Real tokens carry many more claims than six. These are the ones an
  architecture argument turns on.
- Scopes ending in `.*` are one convention. Some systems have no wildcard at
  all; the over-granting it makes visible happens either way.
- How the caller obtained the token is absent. Sign-in, consent and
  machine-to-machine issuing are separate subjects.

## Accessibility notes

- Nothing on the scanner is a drawing and nothing is aria-hidden. Every value
  is text, so the representation and the text equivalent are the same thing.
- Nothing is withdrawn on a narrow screen. Below 52rem the path's four
  stations stack into a vertical trace in the same order; below 34rem each
  claim stacks its name above its value.
- Everything actionable is a real button, so the whole activity works from
  the keyboard. Selecting a claim marks the matching trusted-claims line in
  the same breath, so the pairing needs no pointer.
- Nothing is carried by colour. Passed, Stopped here, Not reached, Allowed,
  Denied, Granted, Not granted and *not on this token* are all words.
- Nothing is ever a disabled control. A claim carries value controls only on
  the steps that open it; elsewhere its value is simply printed.
- There is no motion. The path is redrawn, never animated.

## Optional extension

Ask each person to name one service account in their own estate and to say,
without looking it up, what its credential can do. Then ask them to check.
The gap between the two answers is the lesson, and it is usually large.

## Reference values a facilitator can verify

**The gates, in order.** Issuer, then expiry, then audience. The first one
that fails stops the token; the ones after it are not reached, and the
finance service is not asked at all.

**The six actions.**

| Action | Scope | Role |
| --- | --- | --- |
| Read the invoice list | `invoices.read` | — |
| Export the invoice list | `invoices.export` | — |
| Change an invoice | `invoices.write` | — |
| Read the payment list | `payments.read` | — |
| Approve a payment | `payments.approve` | `payment-approver` |
| Close the accounting period | `ledger.close` | `finance-manager` |

**Coverage.** A granted scope covers a required one when the names are equal,
or when the granted one ends in `.*` and the required one begins with the
same prefix. So `invoices.*` covers `invoices.read`, `invoices.export` and
`invoices.write`, and covers nothing under `payments` or `ledger`.

**The five tokens.**

| Token | Where it stops | Actions allowed |
| --- | --- | --- |
| Reporting service token | Reaches the finance service | 1 |
| Invoice reader token | Reaches the finance service | 1 |
| Yesterday's reader token | Expiry gate | 0 |
| Partner portal token | Audience gate | 0 |
| Priya Shah's staff token | Reaches the finance service | 4 |

**Step 5, counted.** `invoices.read` alone opens 1. `invoices.*` alone opens
3. `invoices.read` and `invoices.export` together open 2.

**The three calls in step 7.** Partner portal reading invoices → refused at
the audience gate. Invoice reader approving a payment → accepted, then
refused by the finance service. Priya Shah's token reading invoices →
allowed, which is why an over-broad token is the hardest kind to find.
