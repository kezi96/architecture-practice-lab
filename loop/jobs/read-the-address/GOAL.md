# Goal — Read the address

`domains/runtime/activities/read-the-address/`  — **to be created by this job.**

Domain: Runtime and Infrastructure (`runtime`). Level: Foundational. Status on
completion: `draft`.

## This is a build job

Unlike `follow-one-order` and `who-owns-this-record`, this activity **does not
exist yet**. Those two were built by hand and reviewed here as regressions.
This one is the first built through the loop, and it is a test of whether the
calibrated standards produce a good activity without a human writing it first.

So a criterion failure here means "this is not built yet" or "this is built
wrongly", not "something approved has been broken". Build it properly rather
than minimally.

`domains/runtime/` exists as a domain page but has no `activities/` directory.
This is the first activity in it.

## What this activity teaches

How to reason about a request to a networked application at a useful
architectural level: that a URL does not go straight from a browser to an
application, and that several technical stages must each succeed first.

The simplified path:

```
URL → DNS → CONNECT (address and port) → TLS → HTTP → APPLICATION
```

**The skill is not memorising definitions.** It is:

> When a request fails, which layer should I investigate first?

## Learning outcomes

By the end a learner should be able to:

1. read the important parts of a normal HTTPS URL;
2. explain, at a simple architectural level, what DNS does;
3. say why a service listens on a port;
4. explain what TLS and a certificate are for, architecturally;
5. distinguish a transport or connectivity failure from an HTTP or application
   failure;
6. use a symptom to place a failure at the likely layer, before diagnosing the
   detailed cause.

## Technical content to introduce

URL; hostname; DNS; IP address; port; HTTPS; TLS; certificate; HTTP request;
HTTP response; status code.

**This activity is deliberately more technically substantial than the first
two.** Activities 1 and 2 teach four words and three words respectively. This
one carries eleven terms and five failure layers, and it should feel like a
step up in content while reading exactly as plainly. See *Clear language is not
the same thing as basic content* in `docs/interactive-learning-standard.md`.
That section is the point of this activity as much as the subject is.

## The five failure layers

Each must be distinguishable from the others by symptom:

| Layer | What failed |
| --- | --- |
| DNS | the hostname cannot be resolved to an address |
| CONNECT | the address is known, but no connection can be made to the expected service on its port |
| TLS | a connection starts, but the secure session cannot be established |
| HTTP | the server returns an HTTP response such as 404, 401 or 500 |
| APPLICATION | HTTP works as a protocol, but the application cannot complete the work |

**The diagnostic shortcut worth teaching:** receiving an HTTP status is
evidence that DNS resolved, a connection was made, TLS completed, and the
server understood enough HTTP to answer. A 500 is not a network problem.

**And the caveat that must survive:** this is a diagnostic mental model, not a
claim that real failures always fall cleanly into one layer.

## Interaction

Choose a representation that makes *this* concept visible. A request journey or
diagnostic trace is the strong direction: five stages the learner watches
progress, each inspectable, with the learner able to alter something — the
hostname, the port, the certificate condition, the application's response — and
send the request again to see how far it gets.

**Do not reuse** the progressive estate diagram from `follow-one-order` or the
comparison-table-plus-lineage mechanic from `who-owns-this-record`. See the
*Interaction variety* section of the standard. A stage that fails must leave the
later stages showing **not reached**, which is a different thing from failing,
and that distinction is part of the teaching rather than a styling detail.

Manipulation is worth more than questions here. A long multiple-choice run at
the end would be the failure mode to avoid.

## Deferred

Subnetting, routing tables, NAT, load-balancer algorithms, proxies, private
endpoints, firewall-rule design, OAuth and OIDC, certificate authorities in
depth, mTLS, TCP internals, IPv4 versus IPv6, and Kubernetes networking all
belong to later activities. Naming something in passing is not teaching it;
explaining how it works is.

## Structure

Follow the Guided Technical Apprenticeship without copying either previous
activity's state count. Orient; read the URL; a worked successful request;
guided diagnosis of the failure layers; an independent diagnostic challenge;
recap. Use however many states that genuinely needs.

## Note on the criteria count

`CRITERIA.md` here carries more than the 12–18 that `loop/criteria-template.md`
suggests for a build job. That is deliberate and the reason is in the subject:
five layers, each with a specific wrong statement that is easy to write and
hard to spot afterwards — "DNS connects you to the server", "TLS encrypts the
traffic", "a 500 means the server is down". Each of those needs its own
falsifiable criterion, because a reviewer cannot catch them from a general
instruction to be accurate.

## Where the standards live

`docs/interactive-learning-standard.md`; `LEARNER_COPY_STYLE.md`; `CLAUDE.md`.
