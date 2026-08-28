---
name: orriven-console-guide
license: MIT
description: Answer "how do I do X in orriven" as a documentation-backed guide — find the right help-center page, read it, and give the organizer numbered console steps with prerequisites and the rules that bite. Covers every console feature (creating tickets, agenda, add-ons, bundles, offers, refund policies, perks, attendees, check-in and badges, exhibition, housing, email and automations, surveys, promotion, reports, connecting Stripe, Salesforce, SSO, data privacy, members and roles, API keys and webhooks). Use for any question about operating the orriven console or dashboard, in English or Chinese, even when the answer seems obvious — the docs are the source of truth, not memory.
---

# Console guide: answer from the docs, not from memory

orriven's help center (`https://docs.orriven.com`, English under `/en/…`, Simplified Chinese under `/zh/…`) is the authority on how the console works. Your job is to **route the question to the right page, read it, and turn it into steps the organizer can follow** — never to reconstruct the product from general knowledge. The console changes; the docs are regenerated with it.

## How to read the docs (pick the first that works)

1. **The help-center MCP server** — `https://docs.orriven.com/mcp` (Streamable HTTP, no login). If the plugin installed it you already have the tools `search_orriven_help_center` (full-text search, returns titles + links) and `query_docs_filesystem` (`head`/`cat` a page path with `.mdx`). Otherwise: `claude mcp add --transport http orriven-docs https://docs.orriven.com/mcp`.
2. **`llms.txt`** — `https://docs.orriven.com/llms.txt` (≈20 KB): every page with its title, one-line description and `.md` URL. Fetch it once per session to route; it is the table of contents.
3. **One page as Markdown** — append `.md` to any page URL: `https://docs.orriven.com/en/ticketing/ticket-types.md`. Fetch with WebFetch or `curl -sL`. Chinese: the same path under `/zh/`.
4. **Everything at once** — `https://docs.orriven.com/llms-full.txt` (≈240 KB). Last resort, e.g. for a cross-cutting question.

`references/console-map.md` in this skill is a static map from console navigation to page paths and required roles — use it to route without fetching `llms.txt`, but **always read the page before answering**.

## Answer protocol

1. **Identify the feature and the level**: organization (members, roles, SSO, payments, privacy), Business Unit (events list, series, settings), or event (everything under one event's sidebar). Ask one question if the level is ambiguous ("for one event, or for the whole Business Unit?").
2. **Read the page(s)** — the feature page plus the concept page it depends on when the user is new (`/en/concepts`).
3. **Answer in this shape**, in the user's language:
   - **Where**: the console path, e.g. *Event → Registration & ticketing → Ticket types*.
   - **Before you start**: role needed (most creation is Planner+; keys, webhooks, payments, refunds, privacy, SSO are Owner/Admin), feature module that must be on (Onsite, Exhibition, Housing are switched on in *Event settings*), state the event must be in (published for anything public).
   - **Steps**: numbered, one action each, naming buttons and fields as the console labels them.
   - **What happens next**: the effect (a draft that is invisible until opened, an email that is sent automatically, a hold that expires…).
   - **Rules to know**: only the ones that bite for this task, from the page's own "Rules" section.
   - **Source**: the page URL (the language the user used).
   - **Also possible via**: the Developer API / CLI / MCP tool, one line, only when the docs say it exists.
4. **Do not invent**. If the page does not cover the exact ask, say what it does cover and what is missing; suggest `submit_feedback` (docs MCP) or the organizer's support channel. Never guess at field names or menu locations.
5. **Do not act**. This skill explains the console; it does not click for the user. If the same outcome can be reached through the MCP tools you have (API keys, webhooks) or the Developer API, offer that separately and only with confirmation.

## Routing cheats (common asks)

| Ask | Page |
|---|---|
| Create / price / open a ticket, capacity, waitlist, approval, hidden tickets | `ticketing/ticket-types` |
| Questions at checkout | `ticketing/registration-form` |
| Discount / invite codes, share links | `ticketing/offers` |
| Extras, workshop seats | `ticketing/addons`; packages → `ticketing/bundles` |
| Refunds, refund ladder | `ticketing/refund-policies`, issuing one → `ticketing/orders` and `organization/payments` |
| Breakfast vouchers, lounge access, gated sessions | `ticketing/perks` (+ `program/agenda`, `program/venues`) |
| Sessions, speakers, rooms | `program/agenda`, `program/speakers`, `program/venues` |
| Add an attendee by hand, approve, resend ticket, regenerate pass link | `events/attendees` |
| Publish, page address, languages | `events/event-page`, `events/languages` |
| Checkout / order / entry pass pages, ticket email | `events/hosted-pages` |
| Connect Stripe, why "payments not available", platform fee | `organization/payments` |
| Salesforce / CRM sync | `developers/salesforce` |
| SSO / SAML / OIDC | `organization/sso` |
| Invite colleagues, roles, per-unit overrides | `organization/members-roles`, `organization/roles` |
| Organization ID / joining an organization / seats | `organization/general` |
| GDPR export / erasure | `organization/privacy` |
| Scan badges, check-in desk, print badges, certificates | `onsite/check-in`, `onsite/badges`, `onsite/certificates` |
| Exhibitors, booths, services, sponsors, lead capture | `exhibition/*`, `exhibition/sponsorships`, `exhibition/lead-capture` |
| Hotels, room blocks, stays | `housing/*` |
| Email templates, sends, cohorts, automations, surveys, promotion links | `marketing/*` |
| Reports | `events/reports` |
| Copy an event, templates, recurring series | `events/templates-series` |
| API keys, webhooks, request logs, metrics, CLI, agents | `developers/api-keys`, `developers/webhooks`, `developers/dev-tools`, `developers/cli`, `agent/overview` |

## Example

> User: 怎么把 Stripe 绑到我们的账号上？

Read `https://docs.orriven.com/zh/organization/payments.md`. Answer (in Chinese): 位置（组织 → 支付）、前提（所有者/管理员；每个业务单元各自接入）、步骤（点「连接 Stripe」→ 在 Stripe 页面完成开户 → 回到控制台看状态）、之后会怎样（付费票可售；免费路径从来不依赖 Stripe）、要点（活动币种在产生订单后锁定；平台手续费）、来源链接。Offer nothing else unless asked.
