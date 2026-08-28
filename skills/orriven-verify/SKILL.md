---
name: orriven-verify
license: MIT
description: Verify an orriven event site end to end before calling it done — run scripts/verify.mjs (env and key sanity, storefront and Developer API checks, origin allowlist, event published, siteUrl wiring, every required route responding with the catalog's data, a throw-away checkout session that proves the hosted handoff) and then walk the manual acceptance list (a real free-ticket purchase, the ticket email, the entry pass, the return page). Use after building or changing the site, before deploying, and whenever the user asks "is it complete / does it work".
---

# Verify the event site

Two halves: the script proves wiring and data; the manual walk proves the buyer's experience. Both are required for "done".

## 1. Run the script

From the project root (Node ≥ 18, no dependencies):

```bash
node ${CLAUDE_SKILL_DIR}/scripts/verify.mjs                 # against http://localhost:3000 (or NEXT_PUBLIC_SITE_URL)
node ${CLAUDE_SKILL_DIR}/scripts/verify.mjs --site https://summit.example.com
node ${CLAUDE_SKILL_DIR}/scripts/verify.mjs --no-site       # APIs and wiring only (site not running)
node ${CLAUDE_SKILL_DIR}/scripts/verify.mjs --no-checkout   # skip the throw-away session
node ${CLAUDE_SKILL_DIR}/scripts/verify.mjs --json          # machine-readable report
```

It reads `.env.local` (and the environment) and `orriven.site.json` (`requiredRoutes`, `event.publicId`). Start the site first (`next dev` or the deployed URL). Exit code `1` means at least one FAIL.

What it checks, in order:

| Section | PASS means |
|---|---|
| **env** | Publishable key `opk_…` and event public id present; a secret key, if any, is `osk_…` and not exposed under `NEXT_PUBLIC_`; no `osk_` literal in source or `.next/static`. |
| **storefront** | The key is live (`GET /storefront/v1/events` → 200); the event is **published and in this Business Unit** (appears in the list); the catalog loads; an invalid code answers 404. |
| **origins** | The site's origin is on the key's allowlist (`Origin:` header accepted) and a foreign origin is refused. |
| **event** | Something is on sale (or announced); `registrationClosed`, `paymentsEnabled` vs priced items, locales reported; `siteUrl` set and matching the site's origin. |
| **developer** (if `ORRIVEN_SECRET_KEY`) | The secret key is live; the event's status and `siteUrl` from the organizer side; availability per open ticket type (informational). |
| **site** (unless `--no-site`) | Every required route → 200 with a `<title>`; `/tickets` contains every on-sale ticket name and every upcoming name; `/agenda` / `/speakers` / `/sponsors` contain the catalog's titles and names when present; `/thanks?order=NOPE&status=paid` → 200; an unknown path → 404; `sitemap.xml` and `robots.txt` exist. |
| **checkout** (unless `--no-checkout`) | A checkout session for the first purchasable item is created and its `url` is on the hosted-pages origin. A session holds nothing and expires in 24 h, so this is safe to run any number of times. |

Fix every FAIL, read every WARN, re-run until clean.

## 2. Manual acceptance walk

Do this once on the deployed site (and after any change to checkout or the return page):

1. **Buy a free ticket** (create a free type if none exists, or a 100 % redemption code) with a real inbox you control. On the hosted checkout: the event name and the Business Unit's name/logo are right; prices match the site; the registration form appears if the type has one.
2. **Return**: the hosted order page's *Return to <organizer>* lands on `/thanks?order=…&status=paid`; the page shows the receipt from the order read, not just the query string.
3. **Email**: the ticket email arrives; the entry-pass link opens after entering the same email; a wrong email reads as "not found".
4. **Repeat**: buy again with the same email — acknowledged, no second seat, no error on `/thanks`.
5. **Codes**: open `/tickets?code=<a real code>` → the unlocked ticket and price; `/tickets?code=NOPE` → "not valid".
6. **Promotion**: open `https://pages.orriven.com/p/<publicId>/<code>` → lands on the site with `?pl=`; a purchase afterwards is attributed (organizer sees it on the promotion page).
7. **Paid path** (if the unit has Stripe): a test-mode card purchase settles; `/thanks` shows `paid` only after the webhook — refresh once if it shows pending.
8. **Phone**: every Must page from `orriven-complete-event-site` at 375 px.
9. **Languages**: if `i18n.locales` has more than one entry, `/tickets?lang=<other>` shows translated ticket names and the hosted checkout follows.
10. **Secrets**: view page source and the JS bundles — no `osk_`.

Report the outcome as a table: check · result · what was fixed / what is left, then hand the remaining organizer-side items to the user (publish the event, Stripe onboarding, sponsor logos, `siteUrl`).
