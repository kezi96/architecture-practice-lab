# Read the API contract — teaching notes

For whoever runs the session. None of this is on the learner page.

## Intended level

Intermediate. Assumes the learner knows that systems call each other over
HTTP and has seen a JSON body before. No contract format is assumed, and none
is taught — deliberately, and the brief rules it out.

## Objectives

By the end, a learner can:

1. read an operation off a contract: method, address, request, response;
2. tell a required field from an optional one, and say what an API does when
   a required one is missing;
3. interpret 2xx, 4xx and 5xx by who can fix the situation, and tell two 4xx
   codes apart;
4. match a response field to the system that reads it;
5. work out whether a change breaks a consumer from what that consumer sends
   and reads;
6. name the change that ships without asking anybody for a release.

## Duration

13 minutes on their own. 25–35 minutes run from the front with discussion at
each debrief point.

## Preparation

None. It runs offline in a browser and needs no account, tool or network.

Read the reference values at the bottom of this page first.

## How to run it from the front

Project the inspector. On step 1, select a response field and point at the
line that lights up in the exchange beside it. That pairing is why the two
panes are side by side, and it is the thing people miss when they read a
contract on its own.

On step 3, ask the room to predict the answer before each press. The optional
one is usually right; the required one is where somebody says "it will create
it without that field" and is wrong in a useful way.

On step 4, take answers out loud before anybody presses. 404 versus 400 is
where the argument is.

On step 5, apply the rename and then ask, before revealing anything: which of
these three breaks? The room has the information; the answer is on the
consumer rows they have been looking at for ten minutes.

On step 6, stop talking. Four changes, no hint.

## The prediction question

Before the inspector appears, ask:

> Somebody proposes renaming a field in an API you own. Is that a breaking
> change?

Most rooms say yes. Come back to it at the recap; the honest answer is that
the question is not answerable yet.

## Activity sequence

| Step | What the learner does | What it teaches |
| --- | --- | --- |
| 1 | Reads the operation, a request field and a response field | What a contract answers |
| 2 | Watches a complete request and a rejected one | Required is a refusal |
| 3 | Builds the request themselves | Optional and required, felt |
| 4 | Chooses a class for four situations | Who can fix it decides the class |
| 5 | Applies two changes against three consumers | Breaking is about the callers |
| 6 | Four changes, unaided, one of which ships | The habit without the scaffolding |
| 7 | Recap, four checks, three lines of their own | |

## Debrief questions

- Step 3: the order service rejected the whole request. What would have gone
  wrong if it had created the order without `lines`?
- Step 4: 400 and 404 are both the caller's problem. What does a caller do
  differently on each?
- Step 5: the rename broke one consumer of three. What would you need to know
  about a real API before answering the same question there?
- Step 6: the change that ships adds a field nobody has to send. What would
  the order team have to do instead if they genuinely needed `requestedDate`?
- Recap: go back to the prediction. What is the answer now?

## Likely misconceptions

**Renaming is always breaking, adding is always safe.** Both are rules
standing in for a question. Renaming a field nothing reads is free; adding one
breaks a consumer that rejects unexpected fields. The retrieval check names
that second case explicitly rather than letting the rule pass as universal.

**A required field missing means a partial result.** Step 2 and step 3 both
show a refusal. Nothing partial happens, and that is the promise.

**4xx and 5xx are interchangeable ways of saying it failed.** They ask the
caller for opposite things. 4xx says change what you sent; 5xx says send the
same thing again later.

**A missing thing is a 400.** It is a 404. The request was well formed and
asked for something that is not there, and telling those apart is the whole
reason there are two codes.

**Optional means unimportant.** Optional means the API has a sensible answer
when it is absent. `requestedDate` is optional because "as soon as possible"
is a real answer, not because nobody cares about it.

**The API owner decides whether a change is breaking.** The consumers decide.
The owner can only find out.

## Limitations

State these; they are also in `modelNotes` and in the recap.

- Nothing here is measured or simulated. The API, its fields, its situations
  and its three consumers are all invented for the activity.
- A real API has consumers nobody knows about. All three are visible here,
  which is what makes every answer decidable.
- No contract format is shown. The brief rules the format out and reading is
  the objective; if your organisation has a format, the reading skill
  transfers unchanged.
- Response bodies here are four flat fields. Real ones nest.
- Versioning is absent. A second version of the endpoint is the usual answer
  when a breaking change is genuinely needed, and it is not covered here.
- A consumer is treated as reading fields by name. That is what makes adding
  safe, and the retrieval check says so rather than assuming it.

## Accessibility notes

- Nothing on the inspector is a drawing and nothing is aria-hidden. Every
  value is text.
- Nothing is withdrawn on a narrow screen. Below 44rem the contract's two
  sides stack and each exchange line stacks its key above its value.
- Everything actionable is a real button, so the whole activity works from
  the keyboard. Selecting a contract field marks the matching exchange line
  in the same breath, so the pairing needs no pointer.
- Nothing is carried by colour. Required, In the request, the status code,
  Still works and Breaks are all words.
- Nothing is ever a disabled control. A path parameter simply has no include
  control, because it cannot be left out.
- There is no motion. The exchange is redrawn, never animated.

## Optional extension

Ask each person to name one API their own system calls, and to list the
fields they send and read. Then ask the room which single change to that API
would hurt them most. The list is usually much shorter than people expect,
which is the point.

## Reference values a facilitator can verify

**The request.** `customerId` and `lines` are required; `deliveryNote` and
`requestedDate` are optional. Leaving out either optional field gives 201;
leaving out either required field gives 400 naming that field, and no
response body at all.

**The situations.** Complete order → 201 (nobody has to do anything). No
`customerId` → 400 (the caller can fix it). Unknown order id → 404 (the
caller can fix it). Database unreachable → 500 (only the order team can).

**The consumers.**

| Consumer | Calls | Sends | Reads |
| --- | --- | --- | --- |
| Customer portal | POST /orders | customerId, lines, deliveryNote | orderId, status |
| Despatch service | GET /orders/{orderId} | orderId | orderId, status |
| Finance export | GET /orders/{orderId} | orderId | orderId, total, createdAt |

**The six changes.**

| Change | Breaks |
| --- | --- |
| Add optional `channel` to the response | nobody |
| Add optional `promotionCode` to the request | nobody |
| Rename `total` to `totalAmount` | Finance export |
| Remove `createdAt` | Finance export |
| Make `status` optional | Customer portal, Despatch service |
| Make `requestedDate` required | Customer portal |

The last one is worth pausing on. It breaks only the Customer portal, because
the Despatch service and the Finance export never call `POST /orders` at all —
a change to a field a consumer's own operation does not carry cannot reach it.
