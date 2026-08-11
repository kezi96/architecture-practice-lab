# Who can reach what? — teaching notes

For whoever runs the session. None of this is on the learner page.

## Intended level

Intermediate. Assumes the learner knows that systems call each other over a
network and that something decides who is calling. No address arithmetic is
assumed and none is taught — deliberately, and the brief rules it out.

It sits after *The token that opened the wrong door*, which separates
validating a caller's evidence from deciding what the caller may do. This
activity adds the third control, and the one people forget: whether a packet
can get there at all.

## Objectives

By the end, a learner can:

1. read a rule as a source, a destination and a port, all three of which
   have to match;
2. say what makes an endpoint public and what makes one private;
3. explain why a permitted identity can still be unable to connect;
4. spot a source wider than the destination deserves and count what it
   opened;
5. configure reachability for a small estate against stated requirements.

## Duration

13 minutes on their own. 30–40 minutes run from the front with discussion at
each debrief point.

## Preparation

None. It runs offline in a browser and needs no account, tool or network.

Read the reference values at the bottom of this page first.

## How to run it from the front

Project the map. On step 1, point at the three columns before anything is
pressed. Network is decided by the rules; Identity is decided by the
destination's own permission list; Result is the only column that says what
happened. Everything afterwards is a consequence of those three being three.

On step 2, stop after the second move and point at the Orders database's row.
It says `No path` and `Not permitted`. Ask which of those two stopped it. The
answer is the first one, and the second had no part in it.

On step 3, ask the room to read the rule that is switched on out loud, in
three parts. Somebody says the port and stops.

On step 4, the sentence worth saying is: giving Sam a database login did not
create a network path, and creating a path would not have given Sam a login.

On step 5, read the count under the map aloud before and after. Then point at
the browser's row: it reaches the database and is refused. Ask what is
actually standing between the internet and every order the shop has taken.

On step 6, stop talking. The requirements are on screen.

## The prediction question

Before the map appears, ask:

> A database is in a private subnet. Is it safe?

Most rooms say yes, or say yes with a qualification. Come back to it at the
recap: private is a fact about the rule list, and one line changes it.

## Activity sequence

| Step | What the learner does | What it teaches |
| --- | --- | --- |
| 1 | Reads a machine, the rule and an attempt | Three columns, three questions |
| 2 | Watches one attempt arrive and one not | Reachability is settled first |
| 3 | Fixes a rule that names the wrong port | A rule is three things |
| 4 | Tries Sam's two attempts, opens one path | Identity is not reachability |
| 5 | Widens a source and narrows it again | What Anywhere costs, counted |
| 6 | Configures the estate against four requirements | The habit, unaided |
| 7 | Recap, five checks, three lines of their own | |

## Debrief questions

- Step 2: the destination's logs are empty. What does that tell a person
  diagnosing this, and what would they check first?
- Step 3: what would you have to look at, in your own estate, to know which
  port a service actually answers on?
- Step 4: who in your organisation owns the permission list, and who owns the
  rules? Are they the same team?
- Step 5: the rule from Anywhere was written during an incident. What would
  have to be true for it to be taken out again the next day?
- Step 6: your solution and somebody else's may differ. Which parts of both
  are load-bearing?
- Recap: go back to the prediction. What is the answer now?

## Likely misconceptions

**Network access is permission.** The commonest one, and the reason the
browser's attempt on the database is on the board. It reaches the database
when the wide rule is on, and the database refuses it. Reaching something is
the beginning of the question.

**Private means safe.** Private means no rule lets the public internet reach
it today. It is a property of the rule list and not of the machine, and step
5 changes it with one press.

**A permission fixes a connection problem.** Step 4 exists for this. If there
is no path, granting more permission changes nothing at all, and the
destination will not even log the attempt.

**A rule is a source and a destination.** It is three things. A rule to a
port nothing answers on allows nothing, survives review because it looks like
the rule somebody wanted, and produces a symptom identical to having no rule.

**Anywhere is always wrong.** It is exactly right for a public shop front. It
is a judgement about the destination, and the same word is correct on one row
and dangerous on another.

**Reachability failures look different from permission failures.** From the
caller they can look very similar. What separates them is whether the
destination has any record of the attempt.

## Limitations

State these; they are also in `modelNotes` and in the recap.

- Nothing here is measured or simulated. The estate, its zones, machines,
  identities, rules and attempts are all invented for the activity.
- Sources are named zones, never address ranges. The brief rules the
  arithmetic out and the reading skill is the same.
- Rules here are allow-only and unordered. A real rule list has denies and
  precedence, and reading one is a longer job.
- Routing, address translation and load balancers all sit between a source
  and a destination in a real estate, and none of them appears.
- A machine has one identity here. A real one may present several depending
  on what it is calling.
- A destination's permission list stands in for whatever that destination
  actually does with a caller. The point is only that it is a separate
  decision from the network.

## Accessibility notes

- Nothing on the map is a drawing and nothing is aria-hidden. Every value is
  text, so the representation and the text equivalent are the same thing.
- Nothing is withdrawn on a narrow screen. Below 52rem the zones stack into
  one column in the same order; below 40rem each attempt's three answers
  stack into three labelled lines.
- Everything actionable is a real button, so the whole activity works from
  the keyboard. Selecting a destination marks its reachability line in the
  same breath, so the pairing needs no pointer.
- Nothing is carried by colour. Path exists, No path, Permitted, Not
  permitted, From, To, On and Off are all words.
- Nothing is ever a disabled control. A rule carries a switch only on the
  steps that offer it; elsewhere its state is simply printed.
- There is no motion. The map is redrawn, never animated.

## Optional extension

Ask each person to name one path in their own estate — source, destination
and port — and then to say who would have to agree to remove it. The second
question is usually harder, and it is why old rules survive.

## Reference values a facilitator can verify

**The rules.**

| Rule | Source | Destination | Port |
| --- | --- | --- | --- |
| Public shop front | Anywhere | Shop web app | 443 |
| Web to API, wrong | Public subnet | Order API | 8080 |
| Web to API | Public subnet | Order API | 443 |
| API to database | Private subnet | Orders database | 5432 |
| Office to API | Office network | Order API | 443 |
| Anywhere to database | Anywhere | Orders database | 5432 |

The Shop web app answers on 443, the Order API on 443 and the Orders database
on 5432. The rule on 8080 therefore allows nothing at all.

**The permission lists.** Shop web app permits the anonymous visitor. Order
API permits the shop-web service account and sam.okafor. Orders database
permits the order-api service account and sam.okafor.

**Step 4.** Sam's laptop is in the office network. With only the public and
web-to-API rules on, Sam's attempt on the Orders database reads `No path` and
`Permitted` at the same time. Switching on the office-to-API rule makes Sam's
attempt on the Order API succeed and moves nothing on the database row.

**Step 5, counted.** With no database rule, 0 of 4 machines reach the Orders
database. With the Anywhere rule, 4 of 4 — and the browser's row then reads
`Path exists`, `Not permitted`, `Reached, then refused`. With the private
rule instead, 1 of 4.

**Step 6.** More than one rule set meets the four requirements. The office
rule and the wrong-port rule may each be on or off without changing any of
them; what is load-bearing is the public rule on, a working web-to-API rule
on, the private database rule on, and the Anywhere-to-database rule off.
