# Review criteria — Who owns this record?

The fixed standard for the independent review of
`domains/data/activities/who-owns-this-record/`.

**This file is immutable during a run.** Its sha256 is recorded when the loop
starts and checked again after every builder stage and every review. If it
changes, the run stops as `CRITERIA_CHANGED` and nothing is committed. Neither
the builder nor the reviewer may edit it. Change it between runs, deliberately,
as a human.

Each criterion states what it requires and what observable result makes it
fail. The reviewer applies the stated falsification test, not its own taste. A
criterion is judged against the implementation and the generated output —
never against a task marked complete, and never against the builder's account
of its own work.

**This activity has passed manual learner review.** A criterion failure is a
claim that something observable is wrong, supported by a file and a line. It is
not an invitation to redesign.

---

## Layer A — deterministic, and therefore not reviewed here

Established exactly by `python3 scripts/check-all.py`, which must exit 0 before
any review runs:

generated-file freshness (pages, catalogue, domain stylesheet, standalone
exports, embedded estates); colour contrast in both themes; the `COPY`
convention lint; the id-namespacing rules; the `attribute-authority` scenario
check, which proves no system is declared authoritative for a fact it does not
hold, that every id resolves, that every attribute is examined by a state, and
that authority moves between systems; internal link resolution; metadata
completeness; and `scripts/test-who-owns-this-record.py`.

The reviewer must not report a failure these already cover.

---

## Layer B — independent review criteria

### Pedagogy

**APL-PED-01 — The learning target is clear before the interaction**
The learner can see what they will be able to do before any meaningful
manipulation.

*Fails if:* no objectives are visible before the first interactive state, or
they describe the activity's contents rather than what the learner will be able
to do.

**APL-PED-02 — Authority is taught before it is judged**
"Authoritative source" is defined before the learner is asked to identify one
without support.

*Fails if:* the first unsupported judgement comes before the definition, or the
definition arrives only in the recap.

**APL-PED-03 — A worked example demonstrates the reasoning**
At least one attribute is worked through for the learner, showing how the
authoritative source is decided, before any is requested.

*Fails if:* the first attribute is a question, or the worked example states the
answer without the responsibility that justifies it.

**APL-PED-04 — Later choices need more independent reasoning**
A later choice offers less scaffolding than an earlier one.

*Fails if:* every choice carries the same support, or the later one carries
more, or a hint names the answer rather than the concept needed to find it.

**APL-PED-05 — Feedback gives a technical reason**
Feedback says what happened and why, in terms of what each system is
responsible for in this estate.

*Fails if:* feedback reduces to correct/incorrect, awards a mark, says "wrong"
or "well done", or rejects a choice without naming the responsibility that
makes another system the source.

**APL-PED-06 — The recap consolidates the three terms**
The final state restates duplicated data, authoritative source and
attribute-level authority.

*Fails if:* any of the three is missing, or the recap introduces a new concept,
or it summarises events rather than meanings.

**APL-PED-07 — System of record is qualified, never asserted**
Where the phrase appears, it is immediately qualified: it does not mean one
system is authoritative for a whole entity.

*Fails if:* the phrase appears without that qualification, or is used as a
synonym for "the system that owns the customer", or is presented as the
industry-correct term the activity has been avoiding.

### Technical accuracy

**APL-TEC-01 — Authority follows declared responsibility, not product
stereotype**
Every claim about which system is authoritative traces to what that system is
declared to own in this estate.

*Fails if:* any learner-facing sentence justifies authority by what a CRM, an
ERP or a reporting platform is generally for, or asserts a universal rule such
as "the CRM owns the customer".

**APL-TEC-02 — No system is authoritative for a fact it does not hold**
An attribute's authoritative source holds a value for it.

*Fails if:* any attribute names an authoritative system whose value is absent
or null.

**APL-TEC-03 — Agreement is not evidence of authority**
The activity does not let a learner conclude that the value most systems share
is the right one.

*Fails if:* in every attribute the authoritative value is also the majority
value, or the copy anywhere reasons from agreement, or the worked example is
changed so the authoritative source agrees with the other two.

**APL-TEC-04 — Authority moves between attributes**
Different attributes resolve to different authoritative systems.

*Fails if:* one system is authoritative for every attribute examined, which
would demonstrate the opposite of what the activity teaches.

**APL-TEC-05 — Claims match the canonical estate**
Learner-facing statements about what a system does are consistent with
`data/estates/retail-reference.json`.

*Fails if:* the activity attributes a responsibility to a system that the
estate does not give it, names a system that does not exist there, or
contradicts a system's `owns` entry.

**APL-TEC-06 — Every claim is scoped to this estate**
Responsibility and authority claims say they describe this estate.

*Fails if:* a claim is stated as generally true, or the activity ends without
saying another organisation may distribute authority differently.

### Cause and effect

**APL-CAU-01 — The learner triggers the change**
The divergence is caused by a learner action, not present on arrival.

*Fails if:* the values already differ when the state opens, or the change
happens on a timer or on entry rather than on a control the learner operates.

**APL-CAU-02 — The authoritative value visibly updates**
After the action, the authoritative source shows its new value.

*Fails if:* the new value is not shown, or is only described in prose rather
than shown in the representation.

**APL-CAU-03 — The copies visibly do not**
After the action, the non-authoritative systems still show their old values,
and the difference is legible.

*Fails if:* the copies also update, or the difference is left for the learner
to spot without the state being labelled.

**APL-CAU-04 — The learner chooses the downstream source**
The consumer's source is selected by the learner.

*Fails if:* the source is fixed, or the selection is a panel question
disconnected from the representation.

**APL-CAU-05 — A stale source delivers the stale value, before any explanation**
Choosing a non-authoritative source shows the old value arriving at the
consumer, and shows it before the explanatory feedback makes its point.

*Fails if:* a non-authoritative choice is blocked or refused, or produces only
feedback text with no delivered value, or the consequence is asserted in prose
rather than shown.

**APL-CAU-06 — The learner can then choose the authoritative source**
After a stale choice, the question stays open and choosing the authoritative
source delivers the current value.

*Fails if:* a stale choice ends the state, or the learner cannot try again, or
the correct choice does not visibly change what the consumer sends.

**APL-CAU-07 — Freshness is carried by words, not only colour**
Current and stale are stated in text as well as being styled.

*Fails if:* removing colour makes the delivered value's freshness ambiguous, or
the state is carried by an icon with no text equivalent.

**APL-CAU-08 — It teaches consequence, not a disguised quiz**
The state exists so the learner sees what happens, not so they can be marked.

*Fails if:* the state counts attempts, scores the choice, or could be replaced
by a multiple-choice question without loss.

### Scope

**APL-SCO-01 — The replication mechanism is not taught**
The activity says a system holds a copy. It does not say how the copy arrived.

*Fails if:* learner copy explains, names or implies a synchronisation
mechanism as the reason a value differs.

**APL-SCO-02 — No mechanism vocabulary reaches the learner**
*Fails if:* any of ETL, CDC, change data capture, replication, event streaming,
broker, iPaaS, API gateway, webhook, polling, push, pull, queue or eventual
consistency appears in learner-facing copy.

**APL-SCO-03 — It stays about data authority**
*Fails if:* the activity drifts into data quality, matching, deduplication,
governance roles, stewardship or data protection law.

### UX and accessibility

**APL-ACC-01 — The comparison table is semantically valid**
The table is a real table with a caption, column headers and row headers.

*Fails if:* it is built from non-table elements, lacks a caption, or has header
cells without a scope.

**APL-ACC-02 — The lineage interaction is keyboard operable**
Every source can be inspected and selected from the keyboard, with visible
focus.

*Fails if:* selection requires a pointer, any control lacks a focus indicator,
or focus is lost when the view redraws.

**APL-ACC-03 — Correct and incorrect remain clear**
A choice that fits and one that does not are told apart by colour, by border or
state, and by explicit text.

*Fails if:* the distinction rests on any one of those alone, or a tone value is
used that the stylesheet does not define.

**APL-ACC-04 — Narrow widths stay usable**
Usable at 320px and at 400% zoom.

*Fails if:* the page scrolls horizontally as a whole, content is clipped or
overlaps, or the lineage view stops being followable. The comparison table may
scroll sideways inside its own labelled region.

**APL-ACC-05 — Announcements are coherent, not competing**
Each learner action produces one announcement carrying the whole outcome.

*Fails if:* two announcements are written in the same tick so one replaces the
other, or an announcement omits what the consumer received.

**APL-ACC-06 — The last instructional action says Finish**
*Fails if:* the control leading into the recap says Continue, or the recap
offers a further teaching control.

### Copy and output

**APL-OUT-01 — Concise, clear technical language**
Plain, precise, British English.

*Fails if:* copy uses metaphor in place of a technical statement, or introduces
a synonym for a term already defined.

**APL-OUT-02 — Minimum sufficient explanation, without repetition**
*Fails if:* a concept established in one state is re-explained later without
adding anything, or a state's prose could lose a sentence without losing
meaning. The recap is exempt: restating the terms there is retrieval.

**APL-OUT-03 — No fake score**
*Fails if:* anything counts, grades or tracks correctness across states.

**APL-OUT-04 — The export is secondary until completion**
*Fails if:* the export block carries the same visual weight during teaching as
at the end, or is removed rather than de-emphasised, or pressing it early fails
to explain why it is not ready.

**APL-OUT-05 — The artefact records this estate accurately**
It lists the attributes examined and the authoritative source for each, as
established in the activity.

*Fails if:* it disagrees with the activity, omits an attribute the learner
examined, or reports a value the learner never saw.

**APL-OUT-06 — The artefact implies no universal rule**
*Fails if:* it omits the statement that it describes one fictional estate, or
reads as a system-of-record rule for real organisations.

**APL-OUT-07 — No invented learner state**
*Fails if:* the artefact reads an input that does not exist, or reports a
judgement the learner did not make.
