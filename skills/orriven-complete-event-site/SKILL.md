---
name: orriven-complete-event-site
license: MIT
description: The definition of a complete event website on orriven — every page a launch-ready site must, should and may have, each with its data source (catalog, site content, hosted page) and an acceptance check. Use when planning or reviewing an event site, when the user asks "what pages do I need", "is the site complete", or before running orriven-verify.
---

# What makes an event site complete

orriven hosts checkout, the order page and every attendee's entry pass. **Everything a visitor sees before choosing a ticket is the site's job.** A site is complete when every *Must* item below exists and passes its check, the *Should* items exist unless the organizer said no, and the checks in `orriven-verify` pass against the deployed URL.

Legend — **Source**: `catalog` = `GET /storefront/v1/events/{publicId}` · `content` = the site's own content (repo) · `hosted` = an orriven hosted page · `/v1` = Developer API with the secret key (server only).

## Must — the site cannot launch without these

| Page / element | Source | Acceptance check |
|---|---|---|
| **Home** `/` — event name, dates in the event's timezone, city/venue line, one-paragraph pitch, primary CTA to `/tickets`, secondary CTAs to agenda/speakers | catalog + content | Renders with the catalog's `event.name`; CTA links resolve; dates show the timezone once |
| **Tickets** `/tickets` — every on-sale type with price (minor units → `Intl`), description, perks, sale-window close time; **sold out** state (and *waitlist* when `waitlistOpen`); **upcoming** types with the `opensAt` moment and no buy button; add-ons noted, bundles purchasable; **redemption-code** entry (`?code=` → lookup → unlocked ticket shown, invalid → "not valid"); **closed** state when `registrationClosed`; **payments-off** notice when `paymentsEnabled` is false and a priced item exists | catalog | Every `ticketTypes[].name` appears in the HTML; buy buttons create a session and redirect to the hosted origin; `?code=NOPE` renders without error |
| **Return page** `/thanks` — handles `?order=&status=`: `paid` → receipt from the order read + "pass is in your email"; `pending`/`awaiting_payment` → continue link (`checkoutUrl`/`orderUrl`); `expired`/`cancelled` → "nothing charged, seat released"; missing/unknown → neutral page | hosted → site, storefront order read | `/thanks` and `/thanks?order=NOPE&status=paid` both 200 and never claim success without an order read |
| **Agenda** `/agenda` — sessions grouped by day in the event's timezone, with time range, venue name, description | catalog `agenda` | Every `agenda[].title` appears; days are in order; empty agenda shows "coming soon", not a blank page |
| **Speakers** `/speakers` — name, title, bio; portrait from site content if any | catalog `speakers` | Every `speakers[].name` appears |
| **Venue & travel** `/venue` — address, map link, how to get there, accessibility notes; hotels/room-block info the organizer provides | content | Address present; map link opens |
| **Sponsors** `/sponsors` or a wall on the home page — logos by tier, gold first, linking where the organizer says | catalog `sponsors` | Every `sponsors[].name` appears (skip the page only if the organizer has no sponsorship programme) |
| **FAQ / contact** `/faq` — refund terms in plain words (the ladder is the organizer's policy), transfer policy, on-site check-in ("bring the QR from your entry-pass email"), contact email | content | Page exists; contact email present |
| **Legal** `/privacy`, `/terms` — privacy notice naming orriven as the processor for registration and payment data, purchase terms | content | Both 200; footer links to both |
| **Global chrome** — header with nav to all of the above, footer with contact + legal, favicon, 404 page | content | `/does-not-exist` returns the site's 404, not a stack trace |
| **Metadata** — `<title>`, description, Open Graph image, canonical URL, `sitemap.xml`, `robots.txt` | content + catalog | Present on `/` and `/tickets` |
| **Mobile** — every Must page usable at 375 px wide | — | No horizontal scroll; buy buttons reachable |
| **Wiring** — production origin on the publishable key; `siteUrl` set on the event to the tickets/landing page; `NEXT_PUBLIC_SITE_URL` correct | orriven | `orriven-verify` passes its wiring section |

## Should — expected unless the organizer declines

| Page / element | Source | Acceptance check |
|---|---|---|
| **Promotion attribution** — `?pl=` kept in a cookie and sent as `promotionCode`; `utm_*` passed to analytics | catalog/session | A session created after visiting `/?pl=X` carries `promotionCode: "X"` |
| **Language switch** when `i18n.locales.length > 1` — catalog re-fetched with `?lang=`, `locale` passed to the session, site chrome translated | catalog | Each locale renders `/tickets` with translated ticket names |
| **Session detail** `/agenda/[id]` — one session, its speakers (matched by name or content), venue | catalog + content | Links from `/agenda` resolve |
| **Exhibitors** `/exhibitors` — when the event has an exhibition; names/descriptions from content or `/v1/…/exhibitors` server-side | content or `/v1` | Present when the organizer runs an exhibition |
| **My tickets** `/my-tickets` — only with the site's own sign-in + secret key: registrations, status, `passUrl` | `/v1` | Unauthenticated request never returns anyone's data |
| **Analytics** — page views and a `checkout_started` event on the buy click | content | Event fires before redirect |
| **Accessibility** — landmarks, labels on the code input, focus states, contrast ≥ 4.5:1 | — | Lighthouse a11y ≥ 90 |
| **Performance** — cached catalog, `next/image`, no client-side catalog fetch on first paint | — | Lighthouse perf ≥ 90 mobile on `/` and `/tickets` |
| **Newsletter / updates capture** — if wanted, the organizer's own tool; not an orriven feature | content | — |

## May — nice to have

Speaker detail pages · a countdown on the home page · a schedule "add to calendar" (.ics built from `agenda`) · a code-of-conduct page · press kit · past editions · live-streaming embed on event day · a "for exhibitors" page pointing staff to their entry pass → lead desk.

## What must not be on the site

- A login, account or "my orders" area built from the browser — there is no attendee identity on the public surface.
- A checkout form, seat counter, payment form, or order storage — the hosted checkout, the platform's capacity gate and Stripe own these.
- Capacity numbers or urgency invented from `soldOut: false`.
- The secret key in any client bundle.

## Review procedure

1. Read `orriven.site.json` `requiredRoutes`; reconcile with the Must table (add or justify removals).
2. Walk each row's acceptance check by hand or with `orriven-verify`.
3. Open the deployed site on a phone; buy a free ticket end to end; open the entry-pass email; return to `/thanks`.
4. List what is missing with the row name, and fix in order: Must → wiring → Should.
