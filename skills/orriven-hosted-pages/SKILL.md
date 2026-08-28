---
name: orriven-hosted-pages
license: MIT
description: How an organizer's site and orriven's hosted pages (checkout, order page, entry pass with wallet passes, certificate, surveys, lead desk, promotion short links) divide the work — the "hybrid" portal — with the exact URL, parameter and email-gate contracts between them. Use when wiring checkout returns, deciding what the site should not build, explaining the buyer's journey, or handling ?code= / ?pl= links.
---

# The hybrid portal: your site + orriven's hosted pages

orriven hosts **no** organizer-facing site. It hosts only what must be the platform's, on one origin — `https://pages.orriven.com` (local platform dev: `http://localhost:5174`) — every page addressed by a token in the path, the way Stripe serves Checkout and hosted invoices. Your Next.js site is the portal; the hosted pages are the trusted steps inside it.

| orriven hosts | The site hosts |
|---|---|
| Checkout `/checkout/<cs_…>` | The event page(s): home, tickets, agenda, speakers, venue, sponsors, FAQ, legal |
| Order page `/orders/<ord_…>` | The return page (`/thanks`) |
| Entry pass `/pass/<reg_…>` — QR, Apple/Google Wallet, certificate of attendance, open surveys | Optional "my tickets", server-side |
| Lead desk `/leads/<reg_…>` for exhibitor staff | A "for exhibitors" info page, if wanted |
| Promotion short link `/p/<publicId>/<code>` → 302 to `siteUrl` | Handling of `?pl=`, `?code=`, `utm_*` on arrival |

Hosted pages wear orriven's neutral look plus the event name and the Business Unit's name and logo. There are no themes, no custom domains, no attendee login. That is the design, not a gap: branding is the site's; trust is the platform's.

## Contract 1 — checkout session → hosted checkout → return

1. Site creates a session (`POST /storefront/v1/events/{publicId}/checkout-sessions`) with `items`, optionally `email`, `name`, `responses`, `redemptionCode`, `promotionCode`, `locale`, and **`returnUrl`** (absolute `https`; `http://localhost` allowed).
2. Site sends the browser to the returned `url`. The session lives **24 h and holds no seat**.
3. Hosted checkout shows items and prices, asks for what is missing (email, name, the ticket's registration form, add-ons), places the order (**15-minute hold**), confirms. A free order settles at once; a paid one goes to Stripe (the hold stretches to 35 min).
4. The buyer lands on the hosted **order page**. Its *Return to <organizer>* button goes to `returnUrl?order=<orderNumber>&status=<status>`; with no `returnUrl`, to the event's `siteUrl`.
5. `status=paid` means seat, perks and entry pass exist. Anything else means the buyer walked away. The site verifies with `GET /storefront/v1/events/{publicId}/orders/{orderNumber}` before showing a receipt.

A prefilled `email` is shown **masked** and cannot be changed on the hosted page, so a guessed session link reveals nothing. A buyer already registered is acknowledged, never sold a second seat.

## Contract 2 — the ticket email and the entry pass

The moment a registration is **confirmed** — bought, approved, or added in the console — orriven emails the person their **entry pass link** (and the order link when there is one). Nothing to set up; it is not an automation.

The pass page shows name, ticket, status; the **check-in QR** only on a confirmed seat of an event with on-site check-in; wallet buttons when the platform has wallet credentials; the certificate after an event-door check-in; open surveys; the lead desk for exhibitor staff. The link works for as long as the event does.

**The email gate**: opening an order page, a pass, or the lead desk asks for the email the link was sent to. Link and email must match; a mismatch reads exactly like a dead link. The browser remembers the email per device afterwards. The checkout page is the one page without the gate.

Consequences for the site:

- After a purchase, say "your entry pass is in your email" — do not try to display the pass; you do not have the token.
- A "my tickets" page is built **server-side** from `/v1/events/{eventId}/registrations?email=` behind the site's own sign-in; link `passUrl`. Regenerate a leaked link with `POST …/registrations/{id}/rotate-access-token` (old links die instantly; resend the ticket).
- Your own emails can carry the same links through the platform's email-template variables *Entry pass link* / *Order page link*.

## Contract 3 — promotion links and offer links

- A **promotion short link** `https://pages.orriven.com/p/<publicId>/<CODE>` counts a click and 302s to `siteUrl` with `?pl=<CODE>`, `utm_source/medium/campaign` when set, and sometimes `?code=` (when the promotion carries a redemption code). Keep `pl` (cookie) and send it as `promotionCode` when creating the session. **Best-effort, never a gate.** With no `siteUrl` on the event the short link answers 404 — set it.
- An **offer share link** is `siteUrl?code=<REDEMPTION_CODE>`. The site looks the code up (`GET …/redemption-codes/lookup?code=`), shows the unlocked ticket (it may be hidden from the catalog) and the effective price, and passes `redemptionCode` at session creation. Any invalid code → one 404 → "This code is not valid."

## Contract 4 — "not found" is the only refusal

A draft event, an expired session, a rotated token, a foreign Business Unit's id, a wrong email on a gated page and a nonexistent id are all the same 404 from outside. Design the site's empty states accordingly: calm "not on sale yet" / "we could not find that order", never "access denied".

## Local development against a platform checkout

| | Production | Local platform |
|---|---|---|
| APIs | `https://openapi.orriven.com` | `http://localhost:3002` |
| Hosted pages | `https://pages.orriven.com` | `http://localhost:5174` |
| MCP | `https://api.orriven.com/mcp` | `http://localhost:3001/mcp` |
| Console | `https://app.orriven.com` | `http://localhost:5173` |

A `returnUrl` of `http://localhost:3000/thanks` is accepted in both.

## Do not build

Login/accounts · a checkout or payment form · order storage · the pass/QR page · email sending for tickets · a "cancel my order" flow (the hosted order page and the organizer handle it) · anything that needs to know a token (`cs_`, `ord_`, `reg_`) the site was never given.
