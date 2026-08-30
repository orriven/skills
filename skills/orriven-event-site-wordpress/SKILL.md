---
name: orriven-event-site-wordpress
license: MIT
description: Put an orriven event on a WordPress site with the official orriven plugin — install and configure it (publishable key, default event, return page), place the tickets / agenda / speakers / sponsors / countdown shortcodes or blocks, keep promotion and redemption codes flowing, override templates from the theme, receive webhooks, and verify a purchase end to end. Use when the organizer's site is WordPress (Elementor, block themes, WPML/Polylang, WooCommerce present or not) instead of a Next.js build.
---

# Build the event site on WordPress

Read `orriven-platform-knowledge` once if the platform is new to you. The page inventory a finished site needs is in `orriven-complete-event-site` — it applies to WordPress unchanged; only the *how* differs. The hosted-page contracts are in `orriven-hosted-pages`. Everything below is the plugin's job, and **the plugin needs no build step**: it is PHP plus plain JavaScript, installed like any other plugin.

Plugin: **https://github.com/orriven/wordpress** (release zip `orriven.zip`; plugin directory `orriven/`).

## Architecture

```text
Visitor's browser ──(publishable key, this site's origin)──▶ Storefront API   checkout session → hosted checkout
WordPress (PHP)   ──(publishable key, cached 60 s)────────▶ Storefront API   catalog: tickets, agenda, speakers, sponsors
WordPress (PHP)   ──(secret key, optional, server-only)───▶ Developer API    "my tickets" for signed-in WP users
orriven hosted pages ◀──────────────────────────────────── checkout · order page · entry pass (email-gated)
```

Same split as the Next.js skill, for the same reasons: the catalog is read server-side and cached (a stale copy survives a platform hiccup); the checkout session is created **in the buyer's browser** because session creation is rate-limited per key + IP; the secret key never leaves the server and only reads the signed-in user's own registrations.

## Set up (do this in order)

1. **Key** — `orriven-project-setup` creates the publishable key. Its allowed origins must contain the WordPress site's exact origin (`https://www.example.com`, no path). Add the staging origin too if there is one; `http://localhost:8080`-style origins are accepted for local work.
2. **Install** — upload `orriven.zip` under Plugins → Add New → Upload, or copy `orriven/` into `wp-content/plugins/`, then activate. Requires WordPress 6.4+, PHP 8.0+.
3. **Configure** — Settings → orriven: API address (`https://openapi.orriven.com`), publishable key, the event's publicId. Click **Test connection**: it checks the key from the server *and* from the browser, and prints the exact origin to add if the browser half fails. Click **Create a return page** (or pick an existing page holding `[orriven_return]`). The return page must be https.
4. **Secrets in `wp-config.php`** (optional): `ORRIVEN_SECRET_KEY` for `[orriven_my_tickets]`, `ORRIVEN_WEBHOOK_SECRET` when receiving webhooks. Defined constants make the settings fields read-only.
5. **Set `siteUrl` on the event** (console, or `PATCH /v1/events/{id}`) to the WordPress tickets page — promotion short links land there and it is the fallback return address.

## Place the content

Every shortcode has a block of the same name in the **orriven** block category; both render through the same PHP. Every one accepts `event="<publicId>"` to address another event of the business unit.

| Need | Put |
|---|---|
| Tickets page | `[orriven_tickets]` — ticket types, prices, perks, sold-out / waitlist / coming-soon countdown / closed / payments-off states, redemption-code form, bundles, add-ons |
| A buy button inside copy | `[orriven_button ticket="<id>" label="Get your seat"]` (or `bundle="<id>"`, `addons="id,id"`) |
| Agenda / speakers / sponsors | `[orriven_agenda]`, `[orriven_speakers]`, `[orriven_sponsors]` |
| Hero facts | `[orriven_event field="dates"]`, `field="name"`, `timezone`; `[orriven_countdown]` (or `ticket="<id>"` for a sale-start countdown) |
| Multi-event listing | `[orriven_events link="/events/%s"]` |
| Return page | `[orriven_return tickets_url="/tickets/"]` |
| My tickets (secret key) | `[orriven_my_tickets]` — signed-in WordPress users only |

Ticket-type and bundle ids come from the catalog (`GET /storefront/v1/events/{publicId}`) or the console.

**Page builders**: Elementor, Divi, Beaver Builder etc. all render shortcodes — use their shortcode/HTML widget. Block themes: use the blocks; buttons carry `.wp-element-button` so the theme's button styles apply.

## Rules that bite

- **Do not proxy checkout-session creation through PHP.** The plugin's script does it from the browser on purpose; a server-side proxy puts every buyer behind one IP and hits the 60/min wall on launch day.
- **WooCommerce is not involved.** Tickets are not products; there is no Woo cart, no Woo checkout, no Woo order. If the site also sells merchandise with Woo, keep the two flows on separate pages and say so in the FAQ.
- **No seat counts, no attendee login, no checkout form** on the WordPress side — the same three rules as every orriven site.
- **`?code=` and `?pl=` are captured into cookies** (`orriven_code`, `orriven_pl`, seven days) by PHP and again by the script for cached pages. A `?code=` accompanied by `?state=` is treated as an OAuth callback and ignored. The cookie names and parameter names are filterable if they collide with another plugin.
- **Caching**: the catalog is cached 60 s inside the plugin (`orriven_catalog_ttl` filter; the settings field; 0 disables). A full-page cache adds its own delay — exclude the return page from it (the plugin sends `no-cache` headers there and the poll endpoint answers `no-store`). Sold-out states may lag by minutes; the hosted checkout is the authority.
- **Content language** follows `determine_locale()` — WPML and Polylang switch it per language, so the catalog is fetched with `?lang=` automatically and the hosted checkout opens in the same language. Translations of event content are edited in the console, never in WordPress.
- **Money** comes as integer minor units; the plugin formats with `NumberFormatter` (or a currency-digits table when `intl` is missing) and shows 0 as "Free". Do not re-format prices in the theme with `/100`.

## Customise

- **Templates**: copy any file from `orriven/templates/` to `<theme>/orriven/<name>.php` (`ticket-card.php` is the one most sites touch). Templates receive plain arrays and escape on output.
- **Filters**: `orriven_catalog`, `orriven_catalog_ttl`, `orriven_locale`, `orriven_template_path`, `orriven_return_url`, `orriven_http_args`, `orriven_script_config`, `orriven_promotion_param`, `orriven_code_param`.
- **Template tags**: `orriven_catalog()`, `orriven_format_money()`, `orriven_format_datetime()`, `orriven_template()`, `orriven_purge_cache()`.
- **JavaScript events** on `document`: `orriven:checkout:before` (cancelable; edit `detail.body`), `orriven:checkout:started`, `orriven:checkout:error` — where a `checkout_started` analytics event goes.
- **Webhooks**: register `https://<site>/wp-json/orriven/v1/webhook` in the console's developer tools, put the signing secret in `ORRIVEN_WEBHOOK_SECRET`; the plugin verifies the signature, ignores redeliveries, clears its cache on order/registration events and fires `orriven_webhook` / `orriven_webhook_<type_with_underscores>` actions. It stores nothing.

## Verify

1. Settings → orriven → **Test connection** passes both halves.
2. The tickets page lists every on-sale type; `?code=NOPE` shows "This code is not valid." without breaking the page; a real code puts its ticket first with the discounted price.
3. Click a buy button: the browser lands on `https://pages.orriven.com/checkout/cs_…`. Complete a free ticket; you return to the return page with `?order=&status=` and see the receipt with "your entry pass is on its way".
4. Open the pass link from the ticket email; it asks for the email and shows the QR (onsite events).
5. `orriven-verify`'s wiring checks (publishable key origins, `siteUrl`) still apply — run them against the WordPress URL.
6. If webhooks are configured: **Ping** from the console answers 200.
