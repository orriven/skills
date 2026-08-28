---
name: orriven-platform-knowledge
license: MIT
description: The orriven event platform in one page for an agent — concepts (organization, Business Unit, event, registration, attendee vs contact, order, perk), the two credentials and two APIs (secret osk_ on /v1, publishable opk_ on /storefront/v1) plus the MCP server, the rules that bite (404-not-403, no public counts, minor-unit money, draft-first lifecycles, idempotent repeats), the error envelope, versioning, rate limits, and where the full documentation lives. Load whenever orriven is involved and the platform is unfamiliar, or to answer "how does orriven work" questions.
---

# orriven, for agents

**orriven** is an enterprise event operations platform (registration, ticketing, agenda, exhibition, housing, email, check-in). Organizers use a console at `https://app.orriven.com`; the public face of an event is **the organizer's own website**, built on orriven's APIs; orriven hosts only checkout, order and entry-pass pages (`https://pages.orriven.com`).

Full documentation: **https://docs.orriven.com** — *Guides* (console), *Agent* (`/en/agent/overview`: MCP connection, tools, security), *Developers* (`/en/developers/overview`, `/en/developers/storefront`, `/en/developers/checkout`, `/en/developers/api-keys`, `/en/developers/cli`, `/en/developers/versioning`). Chinese mirror under `/zh/…`. Machine-readable specs: `https://openapi.orriven.com/openapi.json` (Developer API) and `https://openapi.orriven.com/storefront/openapi.json` (Storefront API). Endpoint cheat sheet: `references/endpoints.md`.

## Concepts

| Term | Meaning |
|---|---|
| **Organization** | The contracting company. Member pool; roles `owner` / `admin` / others. |
| **Business Unit** (`workspace` in ids and APIs) | The team that runs events. Owns events, attendees, API keys, webhooks, the name/logo on hosted pages. Roles narrow per unit. Every scoped API call and MCP tool is bound to one. |
| **Event** | One event of one Business Unit. `draft → published → archived`. Publicly addressed by a stable **`publicId`**; internally by `id`. `siteUrl` = the page on the organizer's site. `currency` is per event; `timezone` too. |
| **Ticket type** (`registration_type`) | A purchasable definition: price, capacity, waitlist, sale window, visibility, approval mode, optional registration form, perks. `draft → open ⇄ closed → archived`, never deleted. Hidden types are reachable only by redemption code. |
| **Registration** | **One person in one event** — the atom. Statuses `pending`, `confirmed`, `waitlisted`, `cancelled`, `rejected`. Carries `checkinCode` (badge credential) and `passUrl` (hosted entry pass). Does not require an order. |
| **Attendee** vs **Contact** | The same person twice: *attendee* = their seats in one Business Unit (what emails and passes refer to); *contact* = the organization's CRM record. |
| **Order** (`purchase_order`) | Every hosted-checkout purchase, free or paid: `pending` (15-min hold) → `awaiting_payment` → `paid`; or `expired` / `cancelled`. A 0-amount order settles at confirm with no payment provider. One ticket seat per order. |
| **Checkout session** | The organizer's selection + prefill + `returnUrl`, 24 h, **holds nothing**. Produces the hosted checkout URL. |
| **Redemption code** | Grants *access* to its ticket type (and optionally a discount), never a place. Per-event unique, uppercased. Every invalid state is one 404. |
| **Promotion link** | A short link `/p/<publicId>/<code>` → `siteUrl?pl=…`; last-touch attribution via `promotionCode`. Never a gate. |
| **Add-on / bundle** | More sellables with the ticket type's lifecycle. A bundle's items are what the buyer receives. |
| **Perk** | A named entitlement. On a ticket type / add-on / code / sponsorship tier it is **granted**; on a session or venue it **restricts** entry to holders. Gated sessions are absent from the public agenda. |
| **Check-in** | The recorded fact of entry (event door, session, venue) by scanning `checkinCode`. Certificates derive from it. |
| **Webhook endpoint** | Per Business Unit; subscribes to the domain-event vocabulary (`registration.confirmed`, `order.paid`, …); Stripe-style signature. |

## Credentials and surfaces

| | Secret key `osk_…` | Publishable key `opk_…` | MCP OAuth token |
|---|---|---|---|
| Identity | The Business Unit (an integration) | The Business Unit's public storefront | A person (the organizer) |
| Where | Server only | Browser (bound to exact origins) or server | The MCP client |
| Surface | `https://openapi.orriven.com/v1` — full read/write of the unit's events | `https://openapi.orriven.com/storefront/v1` — published catalog, codes, checkout | `https://api.orriven.com/mcp` — keys, webhooks, logs, metrics, orgs, units |
| Created by | MCP `create_api_key`, console, CLI | MCP `create_publishable_key`, console, CLI | Browser approval, once per client |
| Shown | Secret once; `ok_` key id public | Full token, re-displayable | Never |

Header: `Authorization: Bearer <token>`. Kinds are isolated: an `opk_` on `/v1` and an `osk_` on `/storefront` are both 401, indistinguishable from a bad key.

## Rules that bite

- **404, not 403.** Anything outside the caller's scope — another unit's event, a draft on the public side, an invalid code, an unknown order — is "not found". Never infer existence from responses.
- **The public surface never emits counts.** `soldOut` is a boolean. Numbers (`capacity`, `confirmed`, `waitlisted`, `held`, `remaining`) exist only on `/v1/…/ticket-types/{id}/availability`, and are advisory — the binding check happens at registration time.
- **Money is integer minor units**, tax-inclusive, in `event.currency`; format with `Intl`, derive fraction digits from it. `0` = free. Prices lock once an event has an order.
- **Draft-first.** Events and sellables are invisible until published/opened. Publishing needs a start time.
- **Repeats acknowledge, never duplicate**: registering the same email → `200 created:false`; scanning twice → `alreadyCheckedIn`; cancelling twice → ok; buying again → `alreadyRegistered`. Retries are safe.
- **Approval mode** lands registrations `pending`; the organizer decides. Capacity becomes soft.
- **One seat per order.** Buying for friends = one order per person.
- **A session holds nothing; an order holds 15 min** (35 after a paid confirm). Expiry is lazy.
- **Hosted pages ask for the email** the link was sent to (order, pass, lead desk); checkout does not.
- **`siteUrl` is `https` only** and gates nothing; but promotion links and default returns depend on it.
- **Everything mutating is audited**: console and MCP under the person, API keys under the key.

## Errors

Every surface: `{ "error": { "code": <http>, "status": "<google.rpc code>", "message": "…", "details"?: [...] } }` — statuses like `NOT_FOUND`, `INVALID_ARGUMENT` (zod issues in `details`), `UNAUTHENTICATED`, `PERMISSION_DENIED`, `FAILED_PRECONDITION` (412: sold out, payments not configured, wrong state), `RESOURCE_EXHAUSTED` (429). Read `message`; it is written for humans.

## Versioning and limits

- Date versions (`YYYY-MM-DD`). A key pins the version current at its creation; `Orriven-Version: <date>` overrides one request; every response echoes `orriven-version`.
- Developer API: 120 req/min per key. Storefront: 600/min per key, 120/min per key+IP, and **60/min per key+IP** on checkout-session creation and order-number reads. Back off on 429.
- Bodies over 16 KB are truncated in request logs; `/auth/` paths are redacted.

## Local platform development (for platform contributors)

Console `:5173`, API `:3001` (MCP at `/mcp`), OpenAPI `:3002`, hosted pages `:5174`, Postgres `:5433`, Mongo `:27017`. `pnpm dev` starts everything.
