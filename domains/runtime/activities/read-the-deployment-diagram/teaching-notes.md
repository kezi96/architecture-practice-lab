# Read the deployment diagram — teaching notes

## Intended level

Foundational. No infrastructure vocabulary is assumed: all eleven terms are
defined in place, in a visible block, on the state that first needs them.

It pairs well after **Follow one order**, which establishes system,
responsibility, interface and dependency, and after **Read the address**, which
establishes that a request crosses several things before it arrives. It does
not depend on either.

The target audience is anyone who has been shown a deployment diagram in a
review and could not say, out loud, which of the boxes was a machine.

## Objectives

By the end a learner should be able to:

- tell a deployed piece of software apart from the runtime that holds it;
- read a nested boundary in one direction only — a box inside a box runs
  inside it;
- read where a named component runs as the whole chain out to the environment;
- follow a connection to both of its ends and say where each end is deployed;
- recognise one system as several deployed parts in several runtimes;
- keep a logical component and a running instance apart;
- say what a deployment view does not settle.

## Duration

About eighteen minutes alone. Thirty-five to forty with a debrief, which is
where the value is for a group.

## Preparation

None. It runs in a browser with no network access and no account. If you are
running it from the front, work to state seven beforehand so you have seen the
instance question and the two answers it refuses.

Worth knowing before you start: **nothing here is simulated**. The three views
are fixed data, and every sentence the activity produces about them is read
off that data. The only numbers on the page are counts of boxes that are on
the screen. Do not let anybody leave thinking they have watched a system run.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one to three together. State two is three boxes and takes a
minute; do not skip it, because it is where the direction of nesting is
established and everything after it depends on that.

Then let people work states four to eight themselves or in pairs. Bring the
room back together for **state seven**, which is the state this activity is
really for.

State nine is a second view and is meant to be done alone, in silence, with
no help offered. If somebody asks for a hint, the honest answer is that
everything needed is on the screen.

One thing to say out loud the first time it happens: on states three, four and
seven the view is drawn quietly except for the boxes that step is about, and a
line above it says so. Nothing has been removed — every box still says what it
is and still answers a click — and the connection list comes and goes for the
same reason. Somebody will ask; answering it once saves it being asked three
times.

## The prediction question

Show the production view, before state one is started, and ask:

> How many separate places is this booking system running in?

Take answers before anybody selects anything. "One" and "a server" are the
common ones and are what the activity exists to move. The answer the view
supports is five runtimes holding software — a web server, two containers, a
managed database service and a third container — all inside one environment,
and twelve boxes in total.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | The production view, nothing asked | Twelve boxes, three kinds |
| 2 | Three boxes in a test environment, one path read out | Nesting means runs inside |
| 3 | The Booking website read out, then a job four boxes deep | The path is the whole chain |
| 4 | The two boxes with "database" in the name | Software or the runtime holding it |
| 5 | One connection traced, then another | A connection joins software to software |
| 6 | Four selections, collected | One system, several deployed parts |
| 7 | Two instances, then a question with two refusals | A count is a count |
| 8 | Six statements sorted | What a view does not settle |
| 9 | A second view, unaided | The reading, without help |
| 10 | Recap, own system, the exported note | What to do next time |

## What the three views hold

**Test** — one environment, one virtual machine, one service placed directly.
Deliberately the same booking service as production, placed without instances,
so that state seven has a genuine contrast to point at.

**Production (bookings)** — one environment; a web server and an application
server, both virtual machines; three containers inside the application server;
a managed database service. Four pieces of software, one of which is drawn
twice because it has two instances. Three connections.

**Production (claims)** — the view for state nine. Five runtimes at the top
level, five pieces of software, four connections, and one component with two
instances. Richer to read, and nothing in it is a kind of thing the learner
has not already met.

## Debrief questions

- Which box on the production view is the runtime, and which is the software,
  where both have "database" in the name? How did you tell?
- The Booking service is drawn twice. What does that tell you, and what did
  you catch yourself adding to it?
- What would you have to be shown, other than this view, to answer "what
  happens if the Application server stops"?
- Somebody says "the whole system is on the application server". What on this
  view contradicts that?
- What does the name *Overnight report builder* tell you, and what does it
  prove?

## Likely misconceptions

**"A container is a small virtual machine."** It is not. A container is a
packaged runtime unit that shares more of the host underneath it than a
virtual machine does. The activity says that much and stops: what a container
shares, and how, is not this activity and does not need to be to read a view.

**"Two instances means it stays up."** This is the one to watch for, and it is
why state seven offers the claim as an answer and refuses it in as many words.
Two instances means two drawn copies, in two named places. Everything else —
what happens when one stops, how work reaches either — is behaviour, and a
deployment view has no field for behaviour.

**"The service talks to the virtual machine."** Containment and communication
are different relationships. The schema behind these views refuses a
connection with a runtime at either end, so this misreading cannot arrive
through the data; state five is where it is removed from the reader.

**"The database is inside the VM."** Which database? The stored data, the
service running it, or the deployed component. The views label the last two
separately and never the first, which is exactly why state four asks for both
boxes rather than one.

**"One system, one server."** State six exists for this. Four pieces of
software, in three kinds of runtime, and no single box holds them.

**"The diagram shows what the system does."** It shows where software is
deployed. What it does is a different diagram, and so is what data it holds.

## Limitations

The three-kind vocabulary — environment, host, software — is fewer kinds than
any real deployment notation offers. That is deliberate: three kinds force a
view to be explicit where English is ambiguous, and a larger vocabulary would
have let a box called "database" stay unnamed as either the service or the
component. It does mean these views cannot express several things a real one
would: nodes and devices as distinct from execution environments, artefacts
deployed onto nodes, protocols on a communication path, and multiplicity
written as a range rather than as drawn copies.

The views are simplified in the ordinary ways too. No versions, no sizes, no
networks, no configuration, no storage, no operating systems, and no
distinction between what somebody owns and what they rent. The page says so
beside the view and the exported note says so again.

This activity teaches reading and only reading. Whether a deployment is a good
one, where a component ought to run, and what it would cost to move it belong
to *Where does it run?*, and nothing here asks the learner to judge an
arrangement. If somebody in the room starts designing, that is a good sign and
the wrong hour.

Nothing is scored anywhere. A statement settled the wrong way is answered with
the reason and left open, and the six statements produce no total.

## Accessibility notes

The view is nested markup rather than a drawing, so it has no separate text
equivalent and needs none: containment is nested ordered lists, and every box
carries its name, its kind, its runtime type and — for anything that is not
the environment — a visually hidden sentence saying which box it runs inside.
A screen-reader user can answer "where does this run" from the list structure
and that sentence alone.

Everything selectable is a real button, so the view works from the keyboard
and from a tap with no drag and no hover. Nothing is carried by colour: the
kinds are words plus border styles, the selection marks are words before they
are outlines, and a forced-colours block redraws all of it with system colour
keywords.

Nothing on the page is ever a disabled form control. A control that has done
its job stays pressable, so a learner can re-read a reason; a control with no
job on the current state is absent rather than inert.

Where a step narrows the view, the quiet is made of the muted text colour on a
flat surface — a token pairing checked at 4.5:1 in both themes — and not of
opacity, which would take the text below its measured contrast. A quietened
box keeps its words, its border style and its behaviour, and forced colours
turns it back into an ordinary box.

What is selected is read out in the panel beside the view rather than under
it, so nobody has to scroll away from a box to find out what it is. The three
closing fields answer as they are typed: a word beside each field, a count
beneath them, and the note's own lines below that. Nothing there has to be
saved, and the live region says the count once per change rather than once per
keystroke.

The view scrolls inside its own frame, so four levels of nesting cannot push
the page sideways at 320px. There is no motion to reduce.

## Optional extension

Ask the room to draw their own team's system in the same three kinds, on
paper, in five minutes. Then ask each pair to name one box the other pair drew
that could be either software or a runtime. The argument that follows is the
activity.

## Reference values a facilitator can verify

On the production booking view:

- **Booking website** — Web server, inside Production. Two boxes above it.
- **Overnight report builder** — Report builder container, inside Application
  server, inside Production. Three boxes above it, and the deepest chain in
  the view.
- **Bookings database** — Managed database service, inside Production. The
  service is a runtime; the database is software.
- **Booking service** — two instances, one in Booking service container 1 and
  one in Booking service container 2, both inside the Application server.
- **Connections** — three, and every end of every one of them is software.

On the claims view used in state nine:

- **Nightly export job** — Batch server, inside Production.
- **Claims service ↔ Document store** — the Claims service end is marked in
  both containers; the Document store end is inside the Managed file storage
  service, which is not an end of the connection.
- **Claims service** — two instances, one in each container.

Six statements, three of which the view shows:

- shown: the Booking website runs on the Web server;
- shown: the Bookings database and the Overnight report builder run in
  different runtimes;
- shown: the Overnight report builder and the Bookings database communicate;
- not shown: the Overnight report builder runs once a night;
- not shown: the Booking service keeps working if one of its two containers
  stops;
- not shown: the Bookings database holds a record of every booking.
