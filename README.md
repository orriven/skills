# orriven skills

Agent Skills that teach an AI coding agent — Claude Code, Claude.ai, Cursor, or anything that reads `SKILL.md` — how to build an event website on top of [orriven](https://orriven.com): log in through orriven's MCP server, bind a project to a Business Unit, scaffold a complete Next.js event site against the Storefront and Developer APIs (or put the event on a WordPress site with the official plugin), hand buyers to orriven's hosted checkout / order / entry-pass pages, and verify the result end to end.

> **为主办方准备的技能包。** 装上之后，你的 Agent 就知道如何登录 orriven、把项目绑到你的业务单元、用 Next.js 搭一个「完备的活动页面」、与 orriven 托管页面（结账、订单、入场凭证）配合，并自动跑一遍校验。直接对 Agent 说「用 orriven 给 Spring Summit 搭一个活动站」即可。

## Install

**Claude Code — as a plugin (skills + the orriven MCP server + the help-center docs MCP in one step):**

```text
/plugin marketplace add orriven/skills
/plugin install orriven@orriven
```

**Any agent that reads `SKILL.md` — with the `skills` CLI:**

```bash
npx skills add orriven/skills
```

**By hand:** copy the folders under `skills/` into your project's `.claude/skills/` (or your agent's skills directory).

Then connect the MCP server if the plugin did not do it for you:

```bash
claude mcp add --transport http orriven https://api.orriven.com/mcp
```

## Skills

| Skill | What it teaches the agent |
|---|---|
| `orriven-connect` | Log in as the organizer through the MCP server (OAuth, approved once in the console), discover organizations and Business Units, fall back to the CLI. |
| `orriven-project-setup` | Bind a project to one Business Unit and one event: create the keys, write `.env.local` and `orriven.site.json`, register the site address. |
| `orriven-event-site-nextjs` | Build the site with Next.js (App Router): server-rendered catalog, browser-side checkout sessions, the return page, `?code=` / `?pl=` handling, i18n, an optional "my tickets" area. Ships copy-ready templates. |
| `orriven-event-site-wordpress` | Put the event on a WordPress site with the official plugin (github.com/orriven/wordpress): key + origin, settings, the shortcodes/blocks for tickets, agenda, speakers, sponsors, countdown and the return page, theme overrides, webhooks, verification. Elementor / block themes / WPML / WooCommerce-present sites included. |
| `orriven-complete-event-site` | The definition of a **complete** event site — every page it must, should and may have, with the data source and acceptance check for each. |
| `orriven-hosted-pages` | How the site and orriven's hosted pages (checkout, order, entry pass, certificate, surveys, lead desk, promotion links) divide the work, and the exact contracts between them. |
| `orriven-platform-knowledge` | The platform in one page: concepts, the two keys and two APIs, the rules that bite, errors, money, versions, rate limits, where the full docs live. |
| `orriven-verify` | Run `scripts/verify.mjs` against the project and the live APIs, then walk the manual acceptance list, before calling the site done. |
| `orriven-console-guide` | Answer "how do I do X in the console" from the help center — route the question, read the page (docs MCP, `llms.txt`, or the page's `.md`), give console steps with prerequisites and the rules that bite. Stripe, Salesforce, SSO, tickets, agenda, housing, check-in, everything. |

## A typical session

```text
You:   Build the event site for "Spring Summit 2026" with orriven. The site will live at https://summit.example.com.
Agent: (orriven-connect) connects, you approve it once in the console.
       (orriven-project-setup) picks the Business Unit, creates a publishable key for the site's origins, writes .env.local.
       (orriven-event-site-nextjs + orriven-complete-event-site) scaffolds every page from the catalog.
       (orriven-verify) runs the checks, creates a throw-away checkout session, reports what is missing.
```

## Layout

```text
.claude-plugin/   plugin + marketplace manifests (Claude Code)
.mcp.json         the orriven MCP server, declared for the plugin
skills/<name>/    SKILL.md + references/ + assets/ + scripts/
```

## Where things are

- Help center: https://docs.orriven.com — the **Agent** tab (`/en/agent/overview`) and the **Developers** tab.
- Developer API: `https://openapi.orriven.com/v1` — spec at `/openapi.json`, docs at `/docs`.
- Storefront API: `https://openapi.orriven.com/storefront/v1` — spec at `/storefront/openapi.json`.
- MCP server: `https://api.orriven.com/mcp`.
- Help-center docs MCP (search + read, no login): `https://docs.orriven.com/mcp`; `https://docs.orriven.com/llms.txt`; any page as `.md`.
- Hosted pages: `https://pages.orriven.com`.

Issues and suggestions: open an issue in this repository.

## License

[MIT](./LICENSE) — copy the skills into any project, commercial or not.
