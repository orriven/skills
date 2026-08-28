# Endpoint cheat sheet

Generated from the OpenAPI documents. Bodies and schemas: `https://openapi.orriven.com/openapi.json` and `…/storefront/openapi.json`; interactive docs at `/docs` and `/storefront/docs`.

## Storefront API

Base `https://openapi.orriven.com/storefront` · `Authorization: Bearer opk_…` (publishable; browser or server)

| Method | Path | Summary |
|---|---|---|
| `GET` | `/v1/events` | List published events |
| `GET` | `/v1/events/{publicId}` | Get the event catalog (query: lang) |
| `GET` | `/v1/events/{publicId}/redemption-codes/lookup` | Validate a redemption code (query: code) |
| `POST` | `/v1/events/{publicId}/checkout-sessions` | Create a checkout session |
| `POST` | `/v1/events/{publicId}/orders` | Place an order |
| `GET` | `/v1/events/{publicId}/orders/{orderNumber}` | Get an order by number |
| `POST` | `/v1/events/{publicId}/orders/{orderNumber}/confirm` | Confirm an order |
| `POST` | `/v1/events/{publicId}/orders/{orderNumber}/cancel` | Cancel an order |

## Developer API

Base `https://openapi.orriven.com` · `Authorization: Bearer osk_…` (secret; server only)

| Method | Path | Summary |
|---|---|---|
| `GET` | `/v1/events` | List events |
| `POST` | `/v1/events` | Create an event |
| `GET` | `/v1/events/{eventId}` | Get one event |
| `PATCH` | `/v1/events/{eventId}` | Update an event |
| `POST` | `/v1/events/{eventId}/archive` | Archive an event |
| `GET` | `/v1/events/{eventId}/ticket-types` | List ticket types |
| `POST` | `/v1/events/{eventId}/ticket-types` | Create a ticket type |
| `GET` | `/v1/events/{eventId}/ticket-types/{typeId}` | Get one ticket type |
| `PATCH` | `/v1/events/{eventId}/ticket-types/{typeId}` | Update a ticket type |
| `GET` | `/v1/events/{eventId}/ticket-types/{typeId}/availability` | Remaining seats |
| `GET` | `/v1/events/{eventId}/registrations` | List registrations (query: status, email) |
| `POST` | `/v1/events/{eventId}/registrations` | Create a registration |
| `GET` | `/v1/events/{eventId}/registrations/{registrationId}` | Get one registration |
| `POST` | `/v1/events/{eventId}/registrations/{registrationId}/approve` | Approve a pending registration |
| `POST` | `/v1/events/{eventId}/registrations/{registrationId}/reject` | Reject a pending registration |
| `POST` | `/v1/events/{eventId}/registrations/{registrationId}/cancel` | Cancel a registration |
| `POST` | `/v1/events/{eventId}/registrations/{registrationId}/rotate-access-token` | Replace a registration's pass link |
| `GET` | `/v1/events/{eventId}/registrations/{registrationId}/perks` | A registration's effective perks |
| `GET` | `/v1/events/{eventId}/redemption-codes` | List redemption codes |
| `POST` | `/v1/events/{eventId}/redemption-codes` | Mint redemption codes |
| `GET` | `/v1/events/{eventId}/redemption-codes/lookup` | Validate a code (query: code) |
| `POST` | `/v1/events/{eventId}/redemption-codes/{codeId}/disable` | Disable a code |
| `GET` | `/v1/events/{eventId}/addons` | List add-ons |
| `POST` | `/v1/events/{eventId}/addons` | Create an add-on |
| `GET` | `/v1/events/{eventId}/addons/{addonId}` | Get one add-on |
| `PATCH` | `/v1/events/{eventId}/addons/{addonId}` | Update an add-on |
| `GET` | `/v1/events/{eventId}/bundles` | List bundles |
| `POST` | `/v1/events/{eventId}/bundles` | Create a bundle |
| `GET` | `/v1/events/{eventId}/bundles/{bundleId}` | Get one bundle |
| `PATCH` | `/v1/events/{eventId}/bundles/{bundleId}` | Update a bundle |
| `PUT` | `/v1/events/{eventId}/bundles/{bundleId}/items` | Replace the bundle's contents |
| `POST` | `/v1/events/{eventId}/checkout-sessions` | Create a checkout session |
| `GET` | `/v1/events/{eventId}/checkout-sessions/{checkoutSessionId}` | Get a checkout session |
| `GET` | `/v1/events/{eventId}/orders` | List orders |
| `POST` | `/v1/events/{eventId}/orders` | Place an order |
| `GET` | `/v1/events/{eventId}/orders/{orderId}` | Get one order |
| `POST` | `/v1/events/{eventId}/orders/{orderNumber}/confirm` | Confirm an order |
| `POST` | `/v1/events/{eventId}/orders/{orderNumber}/cancel` | Cancel an order |
| `GET` | `/v1/events/{eventId}/checkins` | List check-ins (query: subjectType, subjectId, registrationId) |
| `POST` | `/v1/events/{eventId}/checkins` | Record a check-in |
| `GET` | `/v1/events/{eventId}/attendees` | List the event's people |
| `GET` | `/v1/events/{eventId}/venues` | List venues |
| `GET` | `/v1/events/{eventId}/sessions` | List agenda sessions |
| `GET` | `/v1/events/{eventId}/speakers` | List speakers |
| `GET` | `/v1/events/{eventId}/exhibitors` | List exhibitors (query: registrationId) |
| `GET` | `/v1/events/{eventId}/exhibitors/{exhibitorId}` | Get an exhibitor |

## MCP server

`https://api.orriven.com/mcp` — tools: `whoami`, `list_organizations`, `list_workspaces`, `list_api_keys`, `create_api_key`, `create_publishable_key`, `set_publishable_key_origins`, `revoke_api_key`, `list_webhook_event_types`, `list_webhook_endpoints`, `create_webhook_endpoint`, `update_webhook_endpoint`, `ping_webhook_endpoint`, `list_webhook_deliveries`, `resend_webhook_delivery`, `list_api_request_logs`, `get_api_request_log`, `get_api_metrics`. Reference: https://docs.orriven.com/en/agent/tools

## Hosted pages

`https://pages.orriven.com` — `/checkout/<cs_…>`, `/orders/<ord_…>`, `/pass/<reg_…>`, `/leads/<reg_…>`, `/p/<publicId>/<code>` (promotion redirect).
