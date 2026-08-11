# When it breaks at 2am — teaching notes

For whoever runs the session. None of this is on the learner page.

## Intended level

Advanced. Assumes the learner can already read a request path across
services and knows what a percentile is — *It got slow, not broken* covers
both. No prior observability tooling is assumed, and none is named.

## Objectives

By the end, a learner can:

1. say what a metric, a trace and a log each answer, and what each cannot;
2. find the minute a problem began from a metric series, and tell a step from
   a slope;
3. use a second metric that did not move to bound how far a failure reaches;
4. name the hop holding a failure or the extra time, including a hop that was
   never reached;
5. get from a trace to the few log lines for one request using a correlation
   ID, and narrow by service and minute where there is no correlation ID;
6. choose the next evidence source from the question being asked, and hand
   an investigation over in three lines.

## Duration

15 minutes on their own. 30–40 minutes run from the front with discussion at
each debrief point.

## Preparation

None. It runs offline in a browser and needs no account, tool or network.

Read the reference values at the bottom of this page before you run it, so
you can confirm a learner's finding without working it out live.

## How to run it from the front

Project the console. Work step 2 yourself with the three presses, saying out
loud which question you are holding before each one — *when did it start*,
*which hop*, *what happened there*. That naming is the whole method, and it
is the thing learners drop first.

At step 3, do not tell them which metric. Let somebody select the errors
metric and find it flat. That is the intended surprise, not a wrong turn.

At step 5, press **Show every line for this minute** before anything else and
leave it up for a moment. Forty-one thousand lines is more convincing on
screen than in a sentence.

At step 6, ask for the choice before you allow the press. The activity opens
a pane only for the source that answers the question, so a wrong choice
explains itself; the group discussion is better if it happens first.

## The prediction question

Before the console appears, ask:

> An alert says checkout errors are above 5%. What is the first thing you
> open, and why that one?

Take three answers. Most rooms say "the logs". Come back to it at the recap.

## Activity sequence

| Step | What the learner does | What it teaches |
| --- | --- | --- |
| 1 | Reads all three evidence sources | Three records, not three views |
| 2 | Watches one alert narrowed in three moves | The order, demonstrated |
| 3 | Finds the minute, then reads the flat errors metric | A metric says when, and how far |
| 4 | Opens a request after the change, selects the slow hop | A trace says which hop, not why |
| 5 | Opens the log unfiltered, then filters by correlation ID | A log says what happened locally |
| 6 | Chooses the source for each of three questions, then names the service and minute | The question chooses the source |
| 7 | Recap, four checks, three-line handoff | |

## Debrief questions

- Step 3: the errors metric is flat throughout. What has that ruled out, and
  what has it not ruled out?
- Step 4: the Rules service held 4,180 ms of a 4,365 ms request. Does that
  make the Rules service the cause?
- Step 5: what would you have done here if this estate passed no correlation
  ID between services?
- Step 6: the alert said search was stale. The fault was in the indexer, one
  hop before search. How often is the alert raised where the fault is?
- Recap: go back to the prediction. Was "open the logs" wrong, or just out of
  order?

## Likely misconceptions

**Logs are the real evidence and the other two are summaries.** The commonest
one, and step 5 is built to break it: the log is the most detailed and the
least usable, and it becomes usable only after the other two have narrowed
it. Say it as a matter of volume, not of quality.

**Slow means something is failing.** Step 3 has zero errors before and after.
A learner who searches for failures finds nothing and concludes nothing is
wrong. Point at the errors metric and the outcome column — every hop says
*Answered*.

**The slowest hop is the cause.** It is where the time is, which is not the
same claim. The Rules service is queueing for connections; something else may
be holding them. This is stated in the recap's limits and is worth saying out
loud.

**An empty log means the service was fine.** In incident A the Ledger service
wrote nothing, because it was never called. Select that hop: the console says
*Not reached* and shows no lines. A silent service and an uncalled service
look identical in a log and completely different in a trace.

**The alert names the broken thing.** Incident C's alert names search; the
fault is in the indexer. Alerts name symptoms, which is what makes them
alerts.

## Limitations

State these; they are also in `modelNotes` and in the recap.

- Nothing here is measured. Every count, duration and log line is declared
  for the activity.
- A real fault does not begin cleanly on a minute boundary and a real metric
  is noisy either side of it. Each metric here is two flat values, so that a
  step can be told from a slope without teaching statistics first.
- Sampling is absent. Every request drawn is present; a real trace store
  keeps a fraction of them, and the one you want is often not kept.
- Retention, cost and cardinality are absent, and they are usually what
  decides which of the three an organisation actually has.
- Every incident has exactly one cause. That is what makes it teachable and
  not what a night on call is like.
- No observability product, agent, query language or vendor is named. The
  activity is deliberately about the three kinds of record, not a tool.

## Accessibility notes

- Nothing on the console is aria-hidden and there is no drawing: every bar
  carries its own figure beside it in words.
- The console is not withdrawn on a narrow screen. Below 44rem the chart
  becomes ten rows with bars running right, and the hop rows stack.
- Everything actionable is a real button, so the whole activity works from
  the keyboard. Nothing is ever a disabled control; a pane with nothing to
  show is absent instead.
- Nothing is carried by colour. A hop says *Answered*, *Answered, late*,
  *Failed* or *Not reached* in words; the selected minute is named in a
  sentence under the chart; the log line that answers the question is marked
  with words as well as an edge.
- There is no motion at all, so there is nothing for reduced motion to
  remove.

## Optional extension

Ask the group to write the alert they would want instead of the one that
fired in incident C. Most attempts land on "documents indexed is zero for
three minutes" — an alert on the pipeline rather than on the symptom — which
is a useful argument to have about who the alert is for.

## Reference values a facilitator can verify

Everything below falls out of one declared fault per incident.

| Incident | Fault | From | Kind |
| --- | --- | --- | --- |
| Checkout failures | Payment gateway | 01:57 | fails |
| Case updates are slow | Rules service | 01:56 | slow |
| Search results are stale | Search indexer | 01:55 | fails |

**Incident A, a request at or after 01:57.** Checkout web 40 ms answered,
Order API 65 ms answered, Payment gateway 30 ms failed, Ledger service not
reached. The request failed. Filtered log at the Payment gateway: two lines,
the second is the refusal.

**Incident B, a request before 01:56.** 35 + 70 + 120 + 80 = 305 ms, every
hop answered. **At or after 01:56:** 35 + 70 + 4,180 + 80 = 4,365 ms, every
hop still answered. The Rules service holds 96% of it. Filtered log at the
Rules service: three lines, the middle one is the pool wait.

**Incident C, a request at or after 01:55.** Case API 70 ms answered, Search
indexer 45 ms failed, Search cluster not reached. Documents indexed drops
2,410 → 0 at 01:55; case updates and search queries never move.

**Log volumes in one minute:** Rules service 41,312; Case API 18,400; Search
indexer 12,900; Order API 9,400; Search cluster 8,300; Case store 7,700;
Checkout web 6,200; Case portal 5,100; Payment gateway 3,100; Ledger service
2,400.
