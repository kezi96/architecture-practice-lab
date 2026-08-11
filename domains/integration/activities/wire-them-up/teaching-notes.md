# Wire them up — teaching notes

## Intended level

Intermediate. It assumes **Pick the pipe** — the learner has already chosen
between a request, an event, a queue and a file for one case. This activity
never re-teaches those mechanisms; it puts five of them on one estate and asks
what they do to each other. All five terms are defined in place.

The target audience is anyone who has drawn an integration diagram in which
every line looked the same.

## Objectives

By the end a learner should be able to:

- read direction and responsibility off a connection;
- keep request-response, event and scheduled flows apart on one view;
- explain how a blocking wire passes its wait backwards;
- say who pays when a second reader arrives;
- spot a direct dependency that reaches past a published interface, without
  calling every direct connection a fault.

## Duration

About fifteen minutes alone. Twenty-five to thirty with a debrief.

## Preparation

None. Worth knowing before you start: **nothing here is simulated**. The
estates are fixed data. Four things are computed — unmet demands, chains of
waiting, wires into a store somebody else owns, and one webhook interface
carrying two wires — and every finding on screen is one of those four.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one and two together. Let people work three to six themselves.
Bring the room back together for **state three**, where the second wire
lengthens the first one's wait: that is the moment most people have lived
through and never seen drawn.

State seven is the independent challenge and should be done alone.

Say out loud, once: the arrow is not drawn by hand. It comes from the
interface — an interface that receives puts the other system at the sending
end, and one that publishes puts its owner there. Choosing the interface is
choosing the direction.

## The prediction question

Show the estate at state one and ask:

> The finance ledger needs yesterday's orders. The order database is right
> there and finance already has a login. What is wrong with that?

Take answers before anybody wires anything. "Nothing" is a fair answer at this
point, and state six is where it stops being one. The interesting answers are
the ones that reach for the word "contract" without being given it.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | Six systems, one wire, nothing to do | An interface is published by one system, and it fixes the arrow |
| 2 | The checkout wired to Place order, and run | A wire has a direction and an owner |
| 3 | Fulfilment over a blocking call, then not | Coupling accumulates along a chain |
| 4 | Two despatch readers, webhook then event | Fan-out is paid by somebody |
| 5 | The nightly finance feed | A scheduled wire is a wire like any other |
| 6 | The shortcut into the order tables, and back | Every wire has a reason, a direction and a consequence |
| 7 | A parts distributor, four wires, unaided | A topology is read wire by wire |
| 8 | Recap, four checks, own wire, the note | Four questions to ask |

## The estate, and why each row is there

The Order Service reads its own store with a direct query, from the first
state, and nothing complains about it. That wire exists so that state six is
about **whose interface** rather than about the word "direct". Without it, the
activity would teach that a direct connection is a fault, which is false and
expensive to unlearn.

Two interfaces on the warehouse system carry the same events — a webhook and a
published event — and both meet both despatch requirements. Neither is
correct. The difference is where the knowledge of the readers sits, and the
estate reports it only when a second reader arrives.

`if-wms-create` and `if-depot-create` exist to be chosen. They are ordinary,
reasonable, blocking interfaces, and they are what most estates reach for
first. State three depends on the learner drawing one.

## Debrief questions

- Which of your own interfaces would tell you if the far end changed it?
- Where in your estate does a customer-facing request wait on something three
  systems away? Did anybody decide that, or did it accumulate?
- Somebody proposes reading another team's database "just for reporting". What
  do you ask them?
- Your event has two subscribers today. Who is changed when the third arrives?
- Name a wire in your estate that nobody would draw again if they were
  starting now.

## Likely misconceptions

**"A direct connection is bad practice."** The Order Service reads its own
store directly and nothing complains. What costs is reaching past somebody
else's published interface, because the far end never agreed to stay still.

**"Asynchronous means faster."** It does not. It means the sender does not
wait. State three shows the customer's browser holding a request open across
two systems; nothing there got faster when the queue arrived, it stopped
waiting.

**"Webhooks are the primitive version of events."** They are a different
division of labour. A webhook needs nothing running in the middle, which is
why small estates start there, and the principle in state four says so. The
cost arrives with the second and third reader.

**"The arrow points at whoever needs the data."** It points where the message
goes, and that comes from the interface. A nightly extract is pushed to the
system that needs it; a query is pulled by it. Both are legitimate, and they
point opposite ways.

**"A scheduled file is legacy."** It is the only wire on this estate that
delivers a whole period in one delivery, which is exactly what the finance
ledger asked for.

## Limitations

Five requirements and six systems. A real estate has fifty of each, and the
brief's own warning — that topology starts to hurt at the tenth system — is in
the recap rather than on the canvas, because an estate large enough to show it
is an estate nobody can read.

Nothing fails. There are no retries, no duplicates, no timeouts and no
outages; delivery semantics belong to **The message that arrived twice** and
failure behaviour to the reliability activities.

Nothing is inside a message. What a contract says, and how it changes without
breaking a reader, is **Read the API contract**.

Two simplifications are deliberate. A webhook call is modelled as
non-blocking, although its sender does wait for the receiver to accept the
call; what it does not do is hold the original request open. And a system and
the store it owns are treated as one unit for the chain of waiting, so the
Order Service's own query does not make every caller wait on the database.

Nothing is scored. The four checks produce no total and a rejected option is
answered with the reason and left pressable.

## Accessibility notes

The drawing is aria-hidden and holds no controls. Two lists beside it — the
systems, and the wires between them — say everything it says in reading order,
and they carry every control, so nothing is reachable only by pointing at a
shape.

Below 48rem the drawing is not rendered at all. A 780-unit estate scaled into
320 pixels is a picture nobody can read; the two lists are the whole
representation there, and nothing is lost.

Drawing a wire is a labelled button naming the interface and the system that
publishes it, not a drag between ports. The bench is rebuilt when a wire
changes, and the focus is put back on the control that was pressed.

Nothing is carried by colour. A wire row names its style in words and says Not
met or Coupling after a run; a data store is drawn with a dashed outline as
well as labelled; a chosen interface carries `aria-pressed` as well as a
heavier border.

Nothing is ever a disabled form control. The bench is absent on steps that
hand over nothing, the run control appears only once there is a wire to run,
and the remove control exists only where there is a wire to remove.

## Optional extension

Give each pair one system from their own estate and ask them to list every
interface it publishes — every one, including the database logins other teams
hold. The argument that follows is usually about whether those count.

## Reference values a facilitator can verify

State three, fulfilment over **Create pick job**:

- **Two findings.** One unmet demand — the Order Service holds the customer's
  request open — and one chain: the checkout website waits for the Order
  Service, then the warehouse system.

State three, fulfilment over **Fulfilment queue** or **Order events**:

- **No findings.** Either is defensible.

State four, both despatch readers over **Despatch webhook**:

- **One finding, Coupling.** The warehouse system holds two registered
  addresses. Both requirements are met.

State four, both over **Despatch events**:

- **No findings.**

State six, finance over **Direct table access**:

- **One finding, Coupling.** The requirement is met. The finance ledger reads
  the Order Service's tables, and the standing wire from the Order Service to
  the same store is not marked, because it owns them.

The challenge, wired as portal → sales over Place parts order, sales → depot
over Pick queue, depot → messaging over Van loaded events or Van loaded
webhook, and sales → reporting over Nightly sales extract:

- **No findings.** Sales events in place of the pick queue is equally clean.
