---
name: orriven-project-setup
license: MIT
description: Bind a website project to one orriven Business Unit and one event — create the publishable key (and, if needed, the secret key) through the MCP server, choose the event, write .env.local and orriven.site.json, register the site address on the event. Use right after orriven-connect when starting an event site, when adding orriven to an existing Next.js project, or when the user asks to "set up orriven for this project" / "绑定业务单元".
---

# Bind the project to a Business Unit and an event

Prerequisite: `orriven-connect` has produced a confirmed `organization` and `workspace` (Business Unit). The connected account must be Owner or Admin of that Business Unit to create keys.

## What "bound" means

| Artifact | Holds | Committed? |
|---|---|---|
| `orriven.site.json` | Scope (organization, Business Unit), the event (`id`, `publicId`), the site URL, the required routes list used by `orriven-verify` | **Yes** — scope only, no credentials |
| `.env.local` | The publishable key, the event public id, the API base, optionally the secret key | **No** — git-ignored |
| `orriven.toml` (optional) | The same scope for the orriven CLI | Yes |
| The event's **page address** (`siteUrl`) in orriven | Where promotion links land and where hosted pages return buyers by default | Lives in orriven |

## Steps

### 1. Confirm the site's origins

Ask for (or infer from the repo) the production URL, e.g. `https://summit.example.com`. Development is `http://localhost:3000` for Next.js. Preview deployments (Vercel `*.vercel.app`) each have their own origin — a publishable key needs **exact** origins, so list the ones that will actually run the site. Wildcards are not accepted.

### 2. Create the publishable key

```text
create_publishable_key
  workspaceId: <workspace.id>
  label: "<project name> site"
  allowedOrigins: ["https://summit.example.com", "http://localhost:3000"]
```

The result's `apiKey.keyId` is the `opk_…` token — public by design, re-displayable any time with `list_api_keys`. It lets the browser read the published catalog and open checkout sessions, nothing else. Origins can be changed later with `set_publishable_key_origins`.

### 3. Decide whether the site needs a secret key

A secret key (`osk_…`) is needed only for the server-side extras: a "my tickets" page, reading live availability numbers, setting the event's `siteUrl` from the project, or creating events/ticket types from code. A plain sales site does **not** need one.

If needed:

```text
create_api_key
  workspaceId: <workspace.id>
  label: "<project name> server"
  expiresAt: (optional ISO 8601)
```

The `secret` appears **once**, in that tool result. Write it straight into `.env.local` as `ORRIVEN_SECRET_KEY`; never print it again, never commit it, never send it to the browser (`NEXT_PUBLIC_` prefix is forbidden for it).

### 4. Choose the event

Events are addressed publicly by their **public id** (a short stable id, shown on the event's *Public page* in the console), and on the Developer API by `id`.

- With a secret key: `GET https://openapi.orriven.com/v1/events` (`Authorization: Bearer osk_…`) → list `name`, `status`, `publicId`, `startsAt`, `siteUrl`. Pick with the user.
- Without one: ask the user for the event's public id from the console (Event → Public page → *Public URL id*), or read `GET https://openapi.orriven.com/storefront/v1/events` with the publishable key — but that lists **published** events only; a draft event is invisible there.

An event must be **published** (and have a start time) before the storefront returns it. Building against a draft is fine; say clearly that the site will show nothing until the organizer publishes.

### 5. Write the files

`.env.local` (use `assets/env.local.example`):

```bash
NEXT_PUBLIC_ORRIVEN_API_BASE=https://openapi.orriven.com
NEXT_PUBLIC_ORRIVEN_PUBLISHABLE_KEY=opk_…
NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID=…
NEXT_PUBLIC_SITE_URL=https://summit.example.com
# server only — never NEXT_PUBLIC_
ORRIVEN_SECRET_KEY=osk_…
ORRIVEN_EVENT_ID=…
```

Local development against a platform checkout uses `http://localhost:3002` as the API base and `http://localhost:5174` as the hosted-pages origin.

`orriven.site.json` (use `assets/orriven.site.example.json`) — also the manifest `orriven-verify` reads. Keep `requiredRoutes` in step with the pages the site actually has (defaults follow `orriven-complete-event-site`).

`orriven.toml`, when the user also uses the CLI:

```toml
organization = "<organization.id>"
workspace = "<workspace.id>"
```

Add `.env.local` to `.gitignore` if it is not there (Next.js templates include it).

### 6. Register the site address on the event

The event's `siteUrl` must be the page on the site where the event is presented (the tickets/landing page), as a full `https://` URL. Three things depend on it: promotion short links redirect there, the hosted order page returns buyers there when the site named no `returnUrl`, and offer share links are that address plus `?code=…`.

- With a secret key: `PATCH https://openapi.orriven.com/v1/events/{eventId}` with `{ "siteUrl": "https://summit.example.com/" }`.
- Without: tell the user exactly where to set it (console → the event → *Public page* → *Your event page*).

### 7. Say what was done

Report: the Business Unit, the key labels and key ids (never the secret), the event name / public id / status, the file paths written, and what remains for the organizer (publish the event, add the production origin when it is known, set `siteUrl`).

## Re-binding and rotation

- New origin (custom domain, preview URL): `set_publishable_key_origins` with the full new list — it **replaces** the list.
- Leaked secret: `revoke_api_key` immediately, create a new one, update `.env.local` and the deployment's secrets.
- Switching event: change `NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID` and `orriven.site.json`; keys are per Business Unit, not per event, so they stay.
