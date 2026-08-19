# Teaching notes — Read the platform seam

Instructor material. None of this is on the learner page.

## Intended level

Foundational, and the entry point to Platforms and Vendors. It assumes
nothing except that the learner has worked with a product somebody bought.
Run it before *Fit the requirement* and well before *Inside or outside the
platform?*.

## Objectives

By the end a learner should be able to:

1. tell configuration from code somebody wrote and has to own;
2. recognise a supported extension by what the vendor publishes about it;
3. spot a change that reaches past the seam, including one that runs
   outside the platform;
4. say what each kind costs at upgrade time.

## Duration

About 18 minutes alone. Allow 30 in a session — change five, the direct
database read, is worth ten on its own.

## Preparation

None. If your organisation runs a platform the room knows, have one real
example of each of the four kinds ready for the debrief. It lands harder than
anything in the fiction.

## How to run it from the front

1. Read the brief, and be explicit that all eight changes work today.
2. Take the prediction as a show of hands.
3. Work changes one to three together.
4. Release the room for four to seven.
5. Do change five — the nightly database job — as a room, with a vote first.
   It is the one that separates *where the code runs* from *what the change
   reaches for*.

## The prediction question

> Eight changes, all working. How many would you expect to survive an upgrade
> untouched?

Rooms usually say most. Two configuration settings and two extensions carry
forward cleanly; three do not, and one depends on something outside the
platform whatever the release does.

## The activity sequence

| # | Change | Declared readings | What it teaches |
| --- | --- | --- | --- |
| 1 | Approval levels in the admin screen | Configuration | The cheapest change there is |
| 2 | Priority script in the rules engine | Supported extension | Code, in a published seam |
| 3 | Field added by editing a shipped file | Beyond the seam | Same outcome, wrong route |
| 4 | Dashboard in the org's reporting tool | Outside the platform | Survives, and costs to run |
| 5 | Nightly job reading the database | Beyond the seam | Where it runs is not the test |
| 6 | Branding in the theme screen | Configuration | The expensive route was available |
| 7 | Component panel in the registry | Supported extension | Discoverable at upgrade |
| 8 | Sign-in via the existing identity provider | Configuration **and** Outside | Two readings, two questions |

Changes three and six are a deliberate pair: both could have been done the
other way, and the outcome on screen would be identical.

## Debrief questions

- Change five runs entirely outside the platform and is still beyond the
  seam. What is the actual test?
- Change eight is configuration and a dependency at the same time. Which
  question does each reading answer?
- Change three: what would the upgrade actually do — overwrite it silently,
  or refuse to run? Which is worse?
- Name one change in your own estate that you believe is a supported
  extension. Where is that published?

## Likely misconceptions

**"Beyond the seam means wrong."** It does not. It is sometimes the only way
to meet a real requirement. Naming it is what lets somebody choose it
deliberately and record what it will cost.

**"If it runs outside the platform it is safe."** Change five is the
counter-example. What the change reaches for decides, not where it executes.

**"More code means further from the seam."** Change seven is a substantial
package and is fully supported. Change three is one edited file and is not.

**"The vendor's documentation is the boundary."** It is, and it moves. A
seam read once is a seam read at one release.

## Limitations, and what to say about them

- Larkfield is invented. Nothing here is a claim about a real product.
- The seam is treated as fixed. Real vendors publish and withdraw things at
  every release; the activity names this rather than modelling it.
- Nothing here estimates build cost, only cost to keep.
- Where a requirement *should* go is a different activity, twice over.

## Accessibility notes

Fully keyboard operable. Focus moves to the workspace heading when the gate
opens and to each new change as it appears. The chosen category is marked
with `aria-pressed` and by a filled control, and the running list of readings
says the same in words. Consequence cues are announced through the polite
live region. Usable at 320px and at 400% zoom.

## Extension

Ask the room to bring one change from a real platform they run, and to say
which of the four it is and where the evidence for that is. The usual finding
is that nobody knows, which is the most useful ten minutes in the session.

## Reference values a facilitator can verify

- Eight changes, four categories, all four offered on every change.
- Two changes read as Configuration, two as Supported extension, two as
  Beyond the seam, one as Outside the platform.
- One change — sign-in — declares two readings: Configuration and Outside the
  platform.
- `scripts/check-scenario.py` enforces `exerciseAllPatterns` and
  `minDistinctFits: 4`.
- Reset clears the prediction, every reading and the debrief. Run it twice.
