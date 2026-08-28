# Console map → help pages

Paths are relative to `https://docs.orriven.com/en/` (Chinese: `/zh/`); append `.md` for Markdown. Roles: **O/A** = Owner or Admin only; **P+** = Planner and above; **S** = onsite staff can operate. Feature switches live in *Event → Settings → Features*.

## Organization (top-right switcher → organization)

| Console | Page | Role |
|---|---|---|
| General — name, logo, organization ID, seats, licence window | `organization/general` | O/A |
| Business units — list, create, archive, restrict | `organization/business-units` | O/A |
| Members → Members — invite, org-level role | `organization/members-roles` | O/A |
| Members → Roles — what each role may do | `organization/roles` | read: all |
| Members → Single sign-on — OIDC/SAML providers, domain verification | `organization/sso` | O/A |
| Payments — Stripe Connect per Business Unit, status | `organization/payments` | O/A |
| Data & privacy — lookup / export / erase a person | `organization/privacy` | O/A |
| Audit log — the whole organization's trail | `organization/audit-logs` | O/A |
| Plans, Billing | not yet available in the console (placeholders) | — |

## Business Unit (sidebar root)

| Console | Page | Role |
|---|---|---|
| Home, Events — list, create, archive; templates | `events/create-event`, `events/templates-series` | P+ |
| Series — recurring programmes, cross-event board | `events/templates-series` | P+ |
| Members — per-unit role overrides, restricted units | `organization/members-roles`, `organization/business-units` | O/A |
| Settings — name, description, timezone, currency, contact email, restricted access | `organization/business-units` | O/A |
| Policies | placeholder, not yet available | — |
| Developer tools drawer (header) — metrics, API keys, webhooks, CRM (Salesforce), request logs | `developers/dev-tools`, `developers/api-keys`, `developers/webhooks`, `developers/salesforce` | O/A |

## Event (sidebar, one event)

| Console | Page | Role / switch |
|---|---|---|
| Overview | `events/settings` | all |
| Public page — publish, page address, hosted pages, languages | `events/event-page`, `events/languages`, `events/hosted-pages` | P+ |
| Attendees — list, add, approve/reject, pass link, resend ticket, per-person perks | `events/attendees` | P+ |
| Perks — define once, bind from tickets/add-ons/codes/sessions/venues | `ticketing/perks` | P+ |
| **Registration & ticketing** → Orders, refunds on order detail | `ticketing/orders` (refund: O/A, needs Stripe → `organization/payments`) | P+ / O/A |
| → Ticket types | `ticketing/ticket-types` | P+ |
| → Add-ons | `ticketing/addons` | P+ |
| → Bundles | `ticketing/bundles` | P+ |
| → Offers & redemptions (codes, share links) | `ticketing/offers` | P+ |
| → Registration form | `ticketing/registration-form` | P+ |
| → Refund policy | `ticketing/refund-policies` | P+ |
| **Program & venue** → Agenda (sessions, credits), Speakers, Venue; Seating | `program/agenda`, `program/speakers`, `program/venues`; seating = placeholder | P+ |
| **Onsite** (switch: Onsite) → Check-in desk, Badges; certificates via entry pass | `onsite/check-in`, `onsite/badges`, `onsite/certificates` | S / P+ |
| **Exhibition** (switch: Exhibition) → Exhibitors, Booths, Booth types, Services & materials, Sponsorships; lead desk on staff passes | `exhibition/overview`, `exhibition/exhibitors`, `exhibition/booths`, `exhibition/booth-types`, `exhibition/services`, `exhibition/sponsorships`, `exhibition/lead-capture` | P+ |
| **Housing** (switch: Housing) → Stays, Room blocks, Hotels | `housing/overview`, `housing/stays`, `housing/room-blocks`, `housing/hotels` | P+ |
| **Marketing** → Email templates, Emails, Cohorts, Automations, Surveys, Promotion | `marketing/email-templates`, `marketing/emails`, `marketing/cohorts`, `marketing/automations`, `marketing/surveys`, `marketing/promotion` | P+ |
| Reports | `events/reports` | all |
| Audit log (event slice) | `organization/audit-logs` | all |
| Settings — details, schedule, status, features, template | `events/settings` | P+ |

## Outside the console

| Topic | Page |
|---|---|
| The buyer's journey, ticket email, entry pass, email gate | `events/hosted-pages` |
| Building the event site (APIs, checkout sessions) | `developers/storefront`, `developers/checkout`, `developers/overview` |
| Terms: organization, Business Unit, registration, attendee vs contact, order, perk | `concepts` |
| Seven-step first event | `quickstart` |
| CLI, MCP / agents | `developers/cli`, `agent/overview`, `agent/tools` |
