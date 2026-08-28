---
name: orriven-connect
license: MIT
description: Connect the agent to orriven (the event platform) through its MCP server — OAuth login as the organizer, approved once in the console — then discover the organizations and Business Units the account can work in, with the orriven CLI as the fallback. Use before any orriven task that needs an API key, a Business Unit id, or the organizer's identity; use again whenever an orriven tool answers 401 or "Business unit not found".
---

# Connect to orriven

orriven is an event operations platform. An agent works with it through two doors (see `orriven-platform-knowledge`):

- **The MCP server** — `https://api.orriven.com/mcp`. Acts **as the signed-in organizer**. Manages the developer surface: organizations, Business Units, API keys, webhooks, request logs, metrics. This is what this skill connects.
- **The Developer / Storefront APIs** — act as an **API key**. Event data. Keys are created through the MCP server (skill `orriven-project-setup`).

## 1. Check whether the MCP server is already connected

Try calling the tool `whoami`. If it answers with a user, you are connected — skip to step 3.

If the tool does not exist, the server is not configured for this agent. If it answers 401, the login expired or was never completed.

## 2. Connect

**Claude Code** (terminal or cloud session):

```bash
claude mcp add --transport http orriven https://api.orriven.com/mcp
# local development against a checkout of the platform:
# claude mcp add --transport http orriven-local http://localhost:3001/mcp
```

Then call any tool (`whoami`). The first call opens the orriven **authorization page** in a browser; in a session with no browser, the CLI prints a link to open on any device. `claude mcp list` shows `orriven` as connected once approved.

**Claude.ai**: Settings → Connectors → Add custom connector → `https://api.orriven.com/mcp`.

**Other MCP clients**: any client that speaks Streamable HTTP with OAuth 2.1 (PKCE + dynamic client registration). stdio-only clients cannot use it — use the CLI fallback below.

Tell the user what to expect on the authorization page, in their language:

> orriven will show a page in the console naming the application and the address it returns to. Sign in if asked (password or your company's SSO), check the return address, choose **Allow**. Only approve a request you started yourself, moments ago. Approving gives the agent everything your account can do in the console — connect from an account whose roles match the job (creating API keys needs Owner or Admin of the Business Unit).

Approval happens **once per client per account**; later sessions do not ask again. The token lasts one hour and renews while in use; after seven idle days the next call opens the page again.

## 3. Discover scope

Every scoped orriven tool takes a `workspaceId` (a **Business Unit**). Find it:

1. `whoami` → the account (`user.email`). Confirm with the user that this is the intended account.
2. `list_organizations` → organizations and the account's role in each.
3. `list_workspaces` with `organizationId` → Business Units the account can open, each with `role`, `restricted`, `archivedAt`.

If there is exactly one organization and one non-archived Business Unit, use them and say so. Otherwise ask the user which one — never guess, and never pick an archived one.

Note the role: `owner` / `admin` can create keys and webhooks; `planner`, `viewer` and other roles cannot (the tools answer "cannot perform this action"). Say this before attempting a write.

Record the choice for the rest of the work (the `orriven-project-setup` skill writes it to `orriven.site.json`):

```json
{ "organization": { "id": "…", "name": "…" }, "workspace": { "id": "…", "name": "…", "role": "owner" } }
```

## 4. Fallback: the orriven CLI

When MCP is unavailable (a stdio-only client, a locked-down environment) the same surface exists as a binary:

```bash
brew install orriven/tap/orriven        # macOS / Linux; apt, scoop, install.sh also exist
orriven login                           # device flow: compare the code, approve in the console
orriven init --org <id|slug> --workspace <id|name>   # writes orriven.toml (scope only, no credentials)
orriven keys create <label>             # prints the osk_ secret once
orriven keys create-publishable <label> --origin https://…
orriven --json …                        # raw API bodies
```

`orriven.toml` is committed with the project; credentials stay in the user directory.

## Troubleshooting

| Symptom | Meaning | Do |
|---|---|---|
| Tool answers 401 / "Unauthorized" | Token expired or revoked | Call again; the client re-opens the authorization page. If it loops, `claude mcp remove orriven` and add it again. |
| `Business unit not found.` | Wrong id, another organization's id, or the account cannot open it | Re-run `list_workspaces`; a unit the account is shut out of is reported as not found on purpose. |
| `Your role (viewer) … cannot perform this action.` | Connected account lacks Owner/Admin | Ask an Owner/Admin to connect, or to grant the role in the console. |
| `This organization has been suspended.` | Platform-level suspension | Nothing the agent can do; tell the user to contact orriven. |
| Authorization page shows a return address you do not recognise | Somebody else's client | Deny. |

## Do not

- Do not ask the user for their password, a console session cookie, or to paste an `osk_` key "for the agent to log in" — the MCP server rejects all of those; only its own OAuth token works.
- Do not store the MCP token anywhere; the client manages it.
- Do not continue past step 3 without a confirmed Business Unit.
