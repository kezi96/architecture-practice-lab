# Draw the boundary — teaching notes

## Intended level

Intermediate. It assumes a learner has seen a system split into parts and can
read a small estate. No security vocabulary is assumed: all five terms are
defined in place, in a visible block, on the state that first needs them.

It pairs well after **Read the deployment diagram**, which establishes that
one system is several deployed parts. It does not depend on it.

The target audience is anyone who has drawn a dotted box on an architecture
diagram, labelled it "trust boundary", and could not say what changed on
either side of it.

## Objectives

By the end a learner should be able to:

- place a trust boundary using a criterion they can defend out loud;
- read where a named flow crosses it and where it does not;
- name what a crossing has to establish, and what happens if that evidence is
  stolen;
- keep network reachability, identity and the boundary apart;
- say why inside is not a free pass and outside is not a suspicion;
- predict what changes when one part moves to somebody else's platform.

## Duration

About thirteen minutes alone. Twenty-five to thirty with a debrief, which is
where the value is for a group.

## Preparation

None. It runs in a browser with no network access and no account.

Worth knowing before you start: **nothing here is simulated**. The estate is
fixed data. Exactly one thing is computed, and it is the thing being taught —
a leg crosses when one end is inside the line and the other is outside. Move a
part and that answer is recalculated. Nobody should leave thinking they have
watched traffic.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one to three together. State three is the one that matters most
and takes a minute: it is where the learner sees a leg with both ends inside
the line that still carries a control.

Then let people work states four to six themselves or in pairs. Bring the room
back together after **state six**, where the database moves to a managed
platform and a leg that crossed nothing becomes a crossing.

State seven is the independent challenge and is meant to be done alone, in
silence. If somebody asks for a hint, the honest answer is that everything
needed is on the cards.

One thing to say out loud the first time it happens: the move controls appear
only on the states that ask for a boundary. On the states where the boundary
is given, there is nothing to move and the controls are not drawn.

## The prediction question

Show the estate, before state one is started, and ask:

> Where would you draw a trust boundary on this, and what would it mean?

Take answers before anybody moves anything. "Around the internal systems" and
"round everything except the internet" are the common ones. Both are close
enough to be worth working with, and neither yet says what the line *means*,
which is the whole activity.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | Seven parts, no boundary drawn | Operator, reachability and identity are three separate facts |
| 2 | Boundary given; the guest flow run for the learner | A crossing is a change of question, not a stop |
| 3 | Select the API-to-database leg | Inside the line, and still controlled |
| 4 | Boundary starts around the website alone | Where you draw it decides what you must establish |
| 5 | The agent flow | A colleague is outside, and least privilege bounds them |
| 6 | The database moves to a managed platform | Moving a part moves the questions |
| 7 | The refund flow, unaided, partner drawn inside | Two crossings, two different questions |
| 8 | Recap, four checks, own estate, the note | What to ask at any crossing |

## The estate, and why each row is there

Seven parts. Four rows exist specifically to refuse a misreading:

- **Support agent** — a colleague, relied on daily, and outside the boundary
  on every state. A person is a party to the system, not a part of it. This is
  the row that refuses "outside means untrusted".
- **Admin console** — a public endpoint that Riverside operates, so it sits
  inside the line. This refuses "inside means off the internet".
- **Booking API** — on a private network and still demanding a signed token on
  every call. This refuses "private network means no need to check".
- **Booking API → Bookings database** — both ends inside, and still carrying
  credentials scoped to the bookings tables. This refuses "inside is a free
  pass", and state three exists to make the learner select it.

Three flows: a guest booking, an agent lookup, and an agent refund that reaches
the partner. The refund flow is the only one that crosses the line twice.

## Debrief questions

- What criterion did you use to place the line? Would a colleague place it in
  the same spot from the same criterion?
- The Support agent is outside the boundary. Are they trusted? What is the
  boundary actually saying about them?
- The Admin console is on the public internet and inside the line. Is that a
  mistake?
- When the database moved to a managed platform, no code changed. What changed?
- On your own systems: name a leg with both ends inside your boundary. What
  protects it? If the answer is "nothing", is that a decision or an accident?

## Likely misconceptions

**"Inside the boundary is trusted."** The whole activity is built against
this. Inside means you operate it and can apply controls to it. The
API-to-database leg has both ends inside and still carries credentials, and
state three makes the learner find it rather than being told.

**"Outside the boundary is untrusted."** The Support agent is a colleague and
is outside. Outside means you do not operate it. Trust and operation are
different questions, and conflating them produces both paranoid designs and
naive ones.

**"The boundary is the network edge."** The Admin console is a public endpoint
and is inside; the Booking API is on a private network and still authenticates
every call. Reachability narrows who can knock. It does not answer who is
knocking.

**"A trust boundary is a firewall."** It is a claim in a design about where
assumptions stop holding. It may be enforced by a firewall, by a token
check, by a certificate, or by nothing at all — and "by nothing at all" is a
finding, which is why the activity asks what protects each crossing.

**"Closely integrated means inside."** State seven starts with the payments
company drawn inside the boundary, because Riverside calls it constantly. How
often two parties talk says nothing about who operates what.

## Limitations

The boundary is a set: a part is inside or outside, and there is exactly one
line. Real estates have several boundaries, nested and overlapping, and a
part can be inside one and outside another. One line is enough to teach what a
line *means*, and a second would teach bookkeeping.

The estate has no networks, no regions, no environments, no protocols and no
configuration. There is no attacker, no threat model and no risk rating: the
activity asks what a crossing must establish and what an abuse would yield,
and stops there.

Authorisation is present only as a question — what may this caller do — and
not as a mechanism. Roles, scopes, policies and their evaluation are a later
activity. So is anything about how a control is implemented: no firewall
syntax, no VPN configuration, no product names.

Nothing is scored anywhere. The four checks on the recap produce no total, a
rejected option is answered with the reason and left pressable, and the six
states before it complete on the reading being done rather than on being
right first time.

## Accessibility notes

The canvas is markup rather than a drawing, so it has no separate text
equivalent and needs none: the two regions are lists with headings, and every
card carries its name, its kind, how it is reachable, and a visually hidden
sentence saying which side of the line it is on.

Everything is a real button — cards, move controls, legs and the crossings on
the line — so the canvas works from the keyboard and from a tap with no drag
and no hover. Moving a part is a labelled button naming its destination,
which is deliberate: a drag would have been the one action with no keyboard
equivalent.

Nothing is carried by colour. A crossing says "Crosses here" on the line and
"Crosses the boundary" on the leg; an unrun leg says "Not run yet"; the kinds
of part are drawn with different border styles as well as named.

Nothing on the page is ever a disabled form control. The move controls are
absent on the states where the boundary is given, rather than present and
inert.

The cards wrap rather than scroll, so the canvas cannot push the page sideways
at 320px. There is no motion to reduce: moving a part is a redraw.

## Optional extension

Ask each pair to draw the boundary for their own team's estate on paper, then
hand it to another pair with one flow written underneath. The second pair marks
the crossings and writes the control question for each. The argument about
whether a shared platform team is inside or outside is the extension.

## Reference values a facilitator can verify

With the boundary around the four parts Riverside operates — Booking website,
Admin console, Booking API, Bookings database:

- **A guest books a room** — one crossing, at Public guest → Booking website.
  The other two legs have both ends inside.
- **An agent looks up a booking** — one crossing, at Support agent → Admin
  console.
- **An agent refunds a payment** — two crossings: Support agent → Admin
  console, and Booking API → Partner payment API.

With the boundary around the website alone, as state four starts:

- **A guest books a room** — two crossings: Public guest → Booking website and
  Booking website → Booking API. The API-to-database leg has both ends
  outside.

With the database moved out, as state six ends:

- **A guest books a room** — two crossings: Public guest → Booking website and
  Booking API → Bookings database.

Three parts are never inside the boundary on any state the activity asks for:
the Public guest, the Support agent and the Partner payment API.
