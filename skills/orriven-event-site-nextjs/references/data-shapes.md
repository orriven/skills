# Storefront data shapes (OpenAPI 3.1 at `https://openapi.orriven.com/storefront/openapi.json`)

All requests: `Authorization: Bearer opk_…`. Base `https://openapi.orriven.com/storefront/v1`. Date-times are ISO 8601 instants. `priceAmount` / `*Amount` are integers in minor units of the event `currency`.

## `GET /events` → published events of the Business Unit

```json
{ "events": [ { "publicId": "…", "name": "…", "startsAt": "…|null", "endsAt": "…|null", "timezone": "Asia/Shanghai", "currency": "CNY", "siteUrl": "https://…|null" } ] }
```

## `GET /events/{publicId}?lang=` → the catalog

```jsonc
{
  "event": { "publicId", "name", "startsAt", "endsAt", "timezone", "currency", "siteUrl" },
  "speakers": [ { "id", "name", "title": "…|null", "bio": "…|null" } ],
  "agenda":   [ { "id", "title", "description": "…|null", "venue": "Main Hall|null", "startsAt", "endsAt": "…|null" } ],  // open sessions only; gated ones are absent
  "sponsors": [ { "name", "logoUrl": "https://…|null", "tier": "Gold" } ],                                              // gold-first
  "ticketTypes": [ {
    "id", "name", "description": "…|null",
    "soldOut": false, "waitlistOpen": false,          // waitlistOpen is true only when soldOut and the type allows a waitlist
    "opensAt": "…|null", "closesAt": "…|null",         // the public sale window
    "priceAmount": 12000,                              // 0 = free
    "perks": [ { "name", "description": "…|null" } ],
    "formId": "…|null"                                 // a published registration form the hosted checkout will ask
  } ],
  "upcomingTicketTypes": [ { "id", "name", "description", "priceAmount", "opensAt", "closesAt", "perks" } ], // announced, not yet purchasable
  "addons":  [ { "id", "name", "description", "priceAmount", "perks" } ],
  "bundles": [ { "id", "name", "description", "priceAmount", "items": [ { "name", "quantity" } ] } ],
  "registrationClosed": false,   // true: nothing can be bought right now (no open types)
  "paymentsEnabled": true,       // false: only free items can be checked out
  "forms": [ { "id", "questions": [] } ],
  "i18n": { "locale": "en", "locales": ["en", "zh-CN"], "defaultLocale": "en" }
}
```

Hidden ticket types never appear; the only way to one is a redemption code.

## `GET /events/{publicId}/redemption-codes/lookup?code=` → 200 or 404

```json
{ "code": "VIP2026", "ticketType": { …same shape as ticketTypes[] }, "form": { "id", "questions" }, "discount": { "effectiveAmount": 9000 } }
```

`effectiveAmount` is the ticket price after the code's discount (0 → free order). Every invalid / expired / spent / disabled code is the same 404.

## `POST /events/{publicId}/checkout-sessions` → 201

Request: `{ "items": [{ "itemType": "registration_type"|"addon"|"bundle", "itemId", "quantity" }], "email"?, "name"?, "responses"?, "redemptionCode"?, "promotionCode"?, "returnUrl"?, "locale"?: "en"|"zh-CN" }`

Response: `{ "id": "cs_…", "url": "https://pages.orriven.com/checkout/cs_…", "expiresAt": "…" }`

At most one ticket seat per order (one person, one registration). Add-ons may repeat. `returnUrl` must be absolute `https` (`http` on localhost allowed).

## `GET /events/{publicId}/orders/{orderNumber}` → 200 or 404

```json
{ "order": { "orderNumber", "status": "pending|awaiting_payment|paid|expired|cancelled", "totalAmount", "currency", "taxAmount", "discountAmount", "expiresAt",
             "items": [ { "itemType", "name", "quantity", "unitAmount" } ], "orderUrl", "checkoutUrl": "…|null", "returnUrl": "…|null" },
  "event": { "publicId", "name", "startsAt", "timezone" } }
```

Rate limit 60/min per key+IP on this read and on session creation; 120/min per key+IP overall; 600/min per key.

## Direct checkout (only when rendering checkout yourself)

`POST /events/{publicId}/orders` (email required) → pending order (15-minute hold); `POST …/orders/{orderNumber}/confirm` → free: `{ status: "paid", registration }`, paid: `{ status: "awaiting_payment", paymentUrl }`; `POST …/orders/{orderNumber}/cancel`. Prefer checkout sessions.

## Error envelope (every surface)

```json
{ "error": { "code": 404, "status": "NOT_FOUND", "message": "…", "details": [] } }
```
