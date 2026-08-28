---
name: orriven-event-site-nextjs
license: MIT
description: Build an organizer's event website with Next.js (App Router) on top of orriven — server-rendered catalog from the Storefront API, browser-side checkout sessions that hand buyers to orriven's hosted checkout, the return page, redemption-code and promotion-link handling, i18n, and an optional server-side "my tickets" area — with copy-ready templates. Use when asked to build, scaffold, or extend an event site / ticket page / registration page on orriven, or to "vibe code" an event page.
---

# Build the event site with Next.js

Read `orriven-platform-knowledge` once if the platform is new to you. The page inventory a finished site must have is in `orriven-complete-event-site`; the hosted-page contracts are in `orriven-hosted-pages`. This skill is the **how**.

## Architecture

Next.js is the whole stack: pages are server components, small route handlers are the only backend, the platform is the database. No separate API server, no attendee accounts, no checkout UI, no payment code.

```text
Browser ──(publishable key, exact origin)──▶ Storefront API   create checkout session → redirect to hosted checkout
Next.js server ──(publishable key, cached)──▶ Storefront API   catalog: tickets, agenda, speakers, sponsors, i18n
Next.js route handler ──(secret key)──▶ Developer API          optional: my tickets, live availability, writes
orriven hosted pages ◀──────────────────────────────────────── checkout · order page · entry pass (email-gated)
```

**Why the split is exactly this way:**

- **Catalog on the server, cached.** `GET /storefront/v1/events/{publicId}` returns everything display needs in one call. Fetch it in server components with `next: { revalidate: 60 }`. Storefront limits are 600/min per key and 120/min per key+IP; a cached server fetch spends a handful.
- **Checkout sessions from the browser.** Session creation is limited to **60/min per key+IP**. Created from the buyer's browser, each buyer spends their own budget; proxied through the server, every buyer shares the server's one IP and a launch-day rush hits the wall. The publishable key is built for the browser (it is bound to the site's origins). A route handler for session creation is only for cases that must attach server-known data; keep it thin if used.
- **Secret key on the server only**, for things the public surface never answers: a person's registrations (`/v1/…/registrations?email=`), numeric availability, writes.

## Environment

`.env.local` from `orriven-project-setup`:

```bash
NEXT_PUBLIC_ORRIVEN_API_BASE=https://openapi.orriven.com
NEXT_PUBLIC_ORRIVEN_PUBLISHABLE_KEY=opk_…
NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID=…
NEXT_PUBLIC_SITE_URL=https://summit.example.com
ORRIVEN_SECRET_KEY=osk_…        # optional, server only
ORRIVEN_EVENT_ID=…              # optional, with the secret key
```

## Scaffold

```bash
npx create-next-app@latest summit --ts --app --tailwind --eslint --src-dir=false --import-alias "@/*"
```

Then copy the templates from `${CLAUDE_SKILL_DIR}/assets/` into the project and adapt:

| Template | Purpose |
|---|---|
| `lib/orriven/types.ts` | The catalog and order shapes (from the Storefront OpenAPI). |
| `lib/orriven/server.ts` | `getCatalog(lang)`, `getOrder(orderNumber)`, `lookupCode(code)` — server-side, cached. |
| `lib/orriven/money.ts`, `lib/orriven/dates.ts` | Minor-unit money via `Intl`; dates in the **event's timezone**. |
| `components/CheckoutButton.tsx` | Client component: builds the session in the browser, redirects to `url`. |
| `components/CodeForm.tsx` | Redemption-code entry → `?code=` → unlocks the hidden ticket via lookup. |
| `app/tickets/page.tsx` | The sales page: on-sale, sold out, waitlist, upcoming with countdown, add-ons, bundles, closed state. |
| `app/thanks/page.tsx` | The return page: reads `?order=&status=`, shows the receipt from the storefront order read. |
| `middleware.ts` | Persists `?pl=` (promotion) and `?code=` into cookies so they survive navigation. |
| `app/api/my-tickets/route.ts` | Optional, secret key: the signed-in person's registrations and pass links. |

Every template is plain TypeScript + fetch; no orriven SDK exists or is needed.

## Data layer rules

- **Address the event by `publicId`** everywhere public. Internal `id`s never appear in URLs.
- **The catalog is the display source of truth**: `ticketTypes` (`soldOut`, `waitlistOpen`, `opensAt`/`closesAt`, `priceAmount`, `perks`, `formId`), `upcomingTicketTypes` (announced, not yet on sale — show a countdown to `opensAt`, no buy button), `addons`, `bundles`, `agenda` (open sessions only, with venue name), `speakers`, `sponsors` (`name`, `logoUrl`, `tier`), `registrationClosed`, `paymentsEnabled`, `forms`, `i18n`. Shapes in `references/data-shapes.md`.
- **Never invent numbers.** The storefront answers `soldOut` as a boolean, never a count; do not display "N left" unless you fetched `/v1/…/availability` with the secret key on the server, and even then label it approximate.
- **Money**: `priceAmount` is **minor units** (cents, 分) in `event.currency`, tax-inclusive. Format with `Intl.NumberFormat(locale, { style: "currency", currency })` and `amount / 10 ** fractionDigits` — never `/100` hard-coded (JPY, KWD…). `0` is free: show "Free", not `$0.00`.
- **Dates**: `startsAt`/`endsAt` are instants; render in `event.timezone` (`Intl.DateTimeFormat` with `timeZone`), and say the timezone once on the page.
- **Content that is not in the catalog** — the event description, hero image, venue address and map, travel notes, FAQ, code of conduct, legal pages — is the site's own content. Keep it in the repo (MDX or a `content/` module), not in orriven.
- **Caching**: `revalidate: 60` for the catalog; `cache: "no-store"` for order reads and code lookups.
- **Errors**: every orriven error is `{ error: { code, status, message, details? } }`. A `404` on the catalog means draft, wrong Business Unit, or wrong id — render a calm "not on sale yet" page, not a crash.

## Checkout, the whole of it

1. The buyer picks a ticket (+ add-ons/bundles) on `/tickets`.
2. `CheckoutButton` POSTs `https://…/storefront/v1/events/{publicId}/checkout-sessions` from the browser with `Authorization: Bearer opk_…`:
   ```json
   { "items": [{ "itemType": "registration_type", "itemId": "…", "quantity": 1 }],
     "redemptionCode": "…", "promotionCode": "…", "returnUrl": "https://summit.example.com/thanks", "locale": "en" }
   ```
   Do **not** collect email/name/form answers on the site unless there is a reason — the hosted checkout asks for whatever is missing, speaks the event's languages, and shows the Business Unit's name and logo.
3. `location.assign(url)`. The session lives 24 h and holds nothing; the 15-minute seat hold starts when the buyer places the order on the hosted page.
4. Free orders settle at once; paid ones go to Stripe. The buyer lands on the hosted order page, whose *Return to organizer* button goes to `returnUrl?order=<orderNumber>&status=<status>`.
5. `/thanks` reads `order` and `status`: `paid` → fetch `GET /storefront/v1/events/{publicId}/orders/{orderNumber}` server-side (no-store) and show the receipt + "check your email for the entry pass"; `expired` / `cancelled` → "nothing was charged, seats released" with a link back to `/tickets`; anything else or a missing order → a neutral page. Never treat `status` alone as proof of payment for anything that matters — the order read is the truth.

**Repeat buyers** are acknowledged by the hosted page, never sold a second seat. **Approval-mode** tickets produce `pending` registrations; the thanks page should say "your application was received" when the ticket requires approval (the catalog does not flag it — ask the organizer which types do, or phrase neutrally).

## Codes and promotion links

- **Redemption code** (`?code=` on the site, from offer share links = `siteUrl?code=…`): call `GET …/redemption-codes/lookup?code=` server-side. `200` → the unlocked ticket (possibly hidden from the catalog), its form, and `discount.effectiveAmount`; show it as a ticket card and pass `redemptionCode` at session creation. Any invalid code is the same `404` — show "code not valid", never which reason.
- **Promotion link** (`?pl=` — the hosted short link `/p/<publicId>/<code>` redirects to `siteUrl` with `?pl=`, `utm_*` and sometimes `?code=`): store `pl` in a cookie (`middleware.ts`), pass it as `promotionCode` at session creation. It is attribution, never a gate — a bad value must not block a sale.

## i18n

`catalog.i18n` gives `locale`, `locales`, `defaultLocale`. If `locales.length > 1`, offer a language switch: fetch the catalog with `?lang=`, and pass `locale` when creating the session so the hosted pages match. Site chrome strings are the site's own dictionary. Fallback is per string — a partly translated event still reads whole.

## Optional: "my tickets"

Only with a secret key and the site's **own** sign-in (magic link, your IdP…). A route handler authenticates the person, then `GET /v1/events/{eventId}/registrations?email=<their email>` and renders each registration's `status`, ticket, `passUrl` (link — the hosted pass asks the same email again on a new device) and, if you want a QR on your own page, `checkinCode`. Never accept an email from the query string as identity. `POST …/registrations/{id}/rotate-access-token` replaces a leaked link.

## SEO, performance, accessibility

`generateMetadata` from the catalog (title, description, OG image from the site's own assets), `sitemap.ts` and `robots.ts`, semantic headings, focus-visible buttons, contrast, `next/image` for logos (allow the orriven asset host in `images.remotePatterns` — sponsor `logoUrl`s point at `assets.orriven.com` in production), Lighthouse ≥ 90 on mobile for `/` and `/tickets`.

## Deploy

Vercel or Cloudflare (`@opennextjs/cloudflare`) both work. Before go-live: production origin on the publishable key (`set_publishable_key_origins`), `NEXT_PUBLIC_SITE_URL` and `siteUrl` set to the real address, secret key in the host's secret store, then run `orriven-verify` against the deployed URL.

## Do not

- Do not build a login, a cart persisted server-side, a payment form, an order database, or an email sender — the platform owns those.
- Do not put `ORRIVEN_SECRET_KEY` behind `NEXT_PUBLIC_`, in client components, or in the repo.
- Do not call the Developer API from the browser, ever.
- Do not display capacity numbers from the public surface (there are none) or invent urgency copy from `soldOut: false`.
