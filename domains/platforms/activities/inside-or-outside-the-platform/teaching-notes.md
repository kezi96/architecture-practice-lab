# Inside or outside the platform? — teaching notes

## Intended level

Advanced. It assumes a learner can already read an estate and knows what an
interface is. All five terms are defined in place.

The target audience is anyone who has been in the meeting where a bought
platform is asked to do one more thing and somebody says "we can build that
in there".

## Objectives

By the end a learner should be able to:

- tell configuration, a supported extension and an external service apart;
- read four facts about a requirement and say which of the three they argue
  for;
- recognise a change made past a published extension point;
- say what the next vendor release does to each of the three choices;
- explain why building outside the platform is not automatically safer;
- explain why can be built inside is not the same as should be.

## Duration

About fifteen minutes alone. Thirty with a debrief.

## Preparation

None, and deliberately no product knowledge. **Nothing here is simulated** and
nothing is measured. Each requirement carries the four facts a decision turns
on, and every verdict on the page is derived from them.

The rename test is the guardrail: rename the platform to anything you like
and every answer stays the same, because nothing on the page depends on a
vendor's menus.

## How to run it from the front

Ask the prediction question below **before** revealing anything.

Work states one and two together. Let people work three to five themselves.
Bring the room back together for **state five**, where one fact about one
requirement changes and the answer moves from inside to outside. That is the
argument worth having, and it is the one that separates this from a rule of
thumb.

State six is the independent challenge and should be done alone.

Say out loud, once, before state four: everything you can build inside a
platform works on the day you build it. The question is what the vendor's
next release does to it.

## The prediction question

Show the board at state one, with the three zones empty, and ask:

> A regulator wants a record of every change to every field on a case. The
> platform's own history cannot be added to. Where does that go, and what
> happens to it at the next release?

Take answers before anybody places anything. Most rooms reach "build it in
the platform" quickly. The interesting disagreement is what happens next,
and it usually turns on whether anybody has asked what the vendor published a
way into.

## Activity sequence

| State | What happens | What it establishes |
| --- | --- | --- |
| 1 | Three zones, one boundary, nothing placed | Two zones belong to the vendor and one belongs to you |
| 2 | Priority levels placed in Configure | Configure what the platform already owns |
| 3 | Contract routing tried as configuration, then extended | Extend through the seams the vendor publishes |
| 4 | The change record forced inside, then the release run | Support stops at the published seam |
| 5 | Pricing placed inside, then one fact about it changes | The lifecycle is part of the requirement |
| 6 | Three requirements, unaided | Ship, seam, subject, clock |
| 7 | Recap, four checks, own platform, the note | Four questions to ask |

## The platform, and why each requirement is there

Seven requirements over four facts: whether the platform already ships it,
whether the vendor publishes an extension point that reaches it, whose subject
it is, and how fast it changes. Every verdict falls out of those.

**Three priority levels** exists so that configuration can be a positive
answer rather than the timid one. **Pause the response clock** repeats it in
the challenge, because a room that has just learnt about extension points
will reach for one.

**The regulator's change record** is the platform's own subject with no seam
that reaches it. That combination is the only one that produces unsupported
customisation, and it is why the release run exists.

**The board's quarterly pack** is the only requirement whose subject is wider
than the platform. It is what stops externalising being a punishment.

**Renewal price rules** is the borderline. It is the platform's subject, a
seam reaches it, and it changes about as often as the platform does — so
inside is the cheaper answer. Change one fact, its clock, and outside becomes
the answer. Nothing else about it moves.

## Debrief questions

- What has your organisation built inside a bought platform, and was there a
  published way in?
- What did your last platform upgrade break, and had anybody written it down
  beforehand?
- Which of your platform extensions changes more often than the platform is
  released?
- What have you built outside a platform that the platform already did?
- Who in your organisation knows where the supported seams are, and what
  happens when they leave?

## Likely misconceptions

**"Outside is safer."** The retrieval check is built against this. Rebuilding
a feature you already bought costs an integration, a second copy of the truth,
and the effort of keeping the two in step.

**"An extension point means my code will keep working."** It means the vendor
knows it exists, tests it, and tells you what changed. The re-test is still
yours. What it removes is the discovery.

**"Customisation is just a bigger extension."** They are different in kind.
One is code in a place somebody published; the other is a change to what the
vendor owns, and only one of them survives a release by design.

**"Configuration is the small answer."** It is the answer with the fewest
things that can break when somebody else ships a new version.

**"If the platform can do it, it should."** State five is built against this.
The same requirement, the same seam, and a different answer once it starts
changing every week.

## Limitations

Cost is absent. Licences, seats, integration effort and the people to run an
external service all move a borderline case, and none of them is on the board.

Exit is absent. What leaving the platform would cost, and how much of it you
could walk away from, is a different subject.

The four facts are given. In practice you get them from the vendor's
documentation, from a support call and from trying it, and the second and
third answers often disagree.

Whether the vendor keeps its word about a seam is not modelled. A published
extension point that changes without notice is a supplier problem rather than
an architecture one.

Nothing is scored. The four checks produce no total and a rejected option is
answered with the reason and left pressable.

## Accessibility notes

The cutaway is ordinary HTML. Nothing on the board is aria-hidden, so there is
no drawing and no text equivalent to keep in step with it — the representation
is already the text.

That also means there is no second layout for a narrow screen and nothing is
withdrawn at any width. The bands stack, the cards wrap, and the type stays at
its own size at 320 pixels because it was never scaled into a viewBox.

Depth is carried four ways at once: the boundary rule, the words Your estate
above it and The vendor's product below it, an indent on the two bands the
vendor writes, and an Inside or Outside line in the readout.

Every control is a real button, including the zone headings, the cards, the
three move controls on each card, the release control and the one that changes
a fact. There is no drag and no hover-only affordance anywhere.

Nothing is carried by colour. A placement states what it is in words, and a
change made past the published seam carries both a torn lower edge and the
words "Past the seam, in what the vendor owns".

## Optional extension

Give each pair one requirement their own platform team is currently arguing
about, and ask them to answer the four questions out loud. Most rooms cannot
answer the second one, and that is the finding.

## Reference values a facilitator can verify

The four facts, and the one defensible answer each produces:

- **Three priority levels** — shipped, seam, platform's subject, slow clock.
  → Configure. Extending or externalising it is rebuilding what you bought.
- **Route by support contract** — not shipped, seam, platform's subject, slow
  clock. → Extend. Outside works at the price of an integration.
- **Regulator's change record** — not shipped, no seam, platform's subject.
  → Externalise. Inside is unsupported, and the release overwrites it.
- **Renewal price rules** — not shipped, seam, platform's subject, slow clock.
  → Extend. Change the clock to fast and the answer becomes Externalise.
- **Pause the response clock** — shipped. → Configure.
- **Spot a repeat case** — not shipped, seam, platform's subject, slow clock.
  → Extend.
- **The board's quarterly pack** — not shipped, no seam, subject wider than
  the platform. → Externalise.

What the release does, by placement:

- Configure, sound — survives; the vendor upgrades around its own settings.
- Extend, sound — survives and has to be re-tested; the vendor publishes what
  changed.
- Extend, unsupported — overwritten, and the vendor will not put it back.
- Extend, misplaced — survives, and the requirement is now gated by somebody
  else's release calendar.
- Externalise, any — untouched; what you watch is the published interface.

Every requirement has exactly one defensible zone, all three zones are the
answer to something, and the scenario checker enforces both.
