#!/usr/bin/env node
// orriven site verifier — zero dependencies, Node >= 18.
// Usage: node verify.mjs [--site <url>] [--no-site] [--no-checkout] [--json] [--cwd <dir>]
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const cwd = resolve(opt("--cwd", process.cwd()));
const asJson = flag("--json");

// ---- config ------------------------------------------------------------------------------------
function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const raw of readFileSync(path, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    out[key] = value;
  }
  return out;
}
const fileEnv = { ...loadEnvFile(join(cwd, ".env")), ...loadEnvFile(join(cwd, ".env.local")) };
const env = (key) => process.env[key] ?? fileEnv[key] ?? "";

let manifest = null;
if (existsSync(join(cwd, "orriven.site.json"))) {
  try { manifest = JSON.parse(readFileSync(join(cwd, "orriven.site.json"), "utf8")); } catch { manifest = null; }
}

const API = (env("NEXT_PUBLIC_ORRIVEN_API_BASE") || "https://openapi.orriven.com").replace(/\/$/, "");
const PUBLISHABLE = env("NEXT_PUBLIC_ORRIVEN_PUBLISHABLE_KEY");
const SECRET = env("ORRIVEN_SECRET_KEY");
const PUBLIC_ID = env("NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID") || manifest?.event?.publicId || "";
const SITE = (opt("--site", env("NEXT_PUBLIC_SITE_URL") || "http://localhost:3000")).replace(/\/$/, "");
const CHECK_SITE = !flag("--no-site");
const CHECK_CHECKOUT = !flag("--no-checkout");
const ROUTES = Array.isArray(manifest?.requiredRoutes) && manifest.requiredRoutes.length
  ? manifest.requiredRoutes
  : ["/", "/tickets", "/agenda", "/speakers", "/venue", "/sponsors", "/faq", "/thanks", "/privacy", "/terms"];

// ---- reporting ---------------------------------------------------------------------------------
const results = [];
function record(section, status, name, detail = "") {
  results.push({ section, status, name, detail });
  if (!asJson) {
    const tag = { PASS: "PASS", WARN: "WARN", FAIL: "FAIL", INFO: "INFO" }[status];
    console.log(`${tag}  [${section}] ${name}${detail ? ` — ${detail}` : ""}`);
  }
}
const pass = (s, n, d) => record(s, "PASS", n, d);
const warn = (s, n, d) => record(s, "WARN", n, d);
const fail = (s, n, d) => record(s, "FAIL", n, d);
const info = (s, n, d) => record(s, "INFO", n, d);

async function http(url, init = {}) {
  try {
    const res = await fetch(url, { redirect: "manual", ...init });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, text, json, headers: res.headers };
  } catch (error) {
    return { status: 0, text: String(error), json: null, headers: new Headers() };
  }
}
const sf = (path, init = {}) =>
  http(`${API}/storefront/v1${path}`, { ...init, headers: { Authorization: `Bearer ${PUBLISHABLE}`, Accept: "application/json", ...(init.headers ?? {}) } });
const dev = (path, init = {}) =>
  http(`${API}/v1${path}`, { ...init, headers: { Authorization: `Bearer ${SECRET}`, Accept: "application/json", ...(init.headers ?? {}) } });

const decodeHtml = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
const containsText = (html, needle) => decodeHtml(html).includes(needle);

// ---- 1. env ------------------------------------------------------------------------------------
{
  const s = "env";
  if (!PUBLISHABLE) fail(s, "publishable key", "NEXT_PUBLIC_ORRIVEN_PUBLISHABLE_KEY is not set");
  else if (!PUBLISHABLE.startsWith("opk_")) fail(s, "publishable key", "does not start with opk_ (is it a secret key?)");
  else pass(s, "publishable key", `${PUBLISHABLE.slice(0, 12)}…`);

  if (!PUBLIC_ID) fail(s, "event public id", "NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID is not set (nor orriven.site.json event.publicId)");
  else pass(s, "event public id", PUBLIC_ID);

  if (SECRET) {
    if (!SECRET.startsWith("osk_")) fail(s, "secret key", "ORRIVEN_SECRET_KEY does not start with osk_");
    else pass(s, "secret key", "present (server only)");
  } else info(s, "secret key", "not set — developer-API checks skipped (fine for a plain sales site)");

  const exposed = Object.keys({ ...fileEnv, ...process.env }).filter((k) => k.startsWith("NEXT_PUBLIC_") && /^osk_/.test(env(k)));
  if (exposed.length) fail(s, "secret exposure", `secret key under NEXT_PUBLIC_: ${exposed.join(", ")}`);
  else pass(s, "secret exposure", "no osk_ under NEXT_PUBLIC_");

  // Source and build scan for a literal secret.
  const hits = [];
  const skip = new Set(["node_modules", ".git", ".next/cache"]);
  function scan(dir, depth = 0) {
    if (depth > 6) return;
    let entries = [];
    try { entries = readdirSync(dir); } catch { return; }
    for (const entry of entries) {
      const full = join(dir, entry);
      const rel = full.slice(cwd.length + 1);
      if ([...skip].some((x) => rel === x || rel.startsWith(x + "/"))) continue;
      let st;
      try { st = statSync(full); } catch { continue; }
      if (st.isDirectory()) scan(full, depth + 1);
      else if (st.size < 5_000_000 && /\.(ts|tsx|js|jsx|mjs|cjs|json|html|md|mdx|env\.example)$/.test(entry) && !/^\.env/.test(entry)) {
        try { if (/osk_[a-f0-9]{16,}/.test(readFileSync(full, "utf8"))) hits.push(rel); } catch { /* ignore */ }
      }
    }
  }
  scan(cwd);
  if (hits.length) fail(s, "secret literal in files", hits.slice(0, 5).join(", "));
  else pass(s, "secret literal in files", "none found in source or .next/static");

  info(s, "api base", API);
  info(s, "site", SITE);
  if (manifest) info(s, "orriven.site.json", `${ROUTES.length} required routes`);
  else warn(s, "orriven.site.json", "missing — using the default route list; run orriven-project-setup");
}

if (!PUBLISHABLE || !PUBLIC_ID) finish();

// ---- 2. storefront -----------------------------------------------------------------------------
let catalog = null;
{
  const s = "storefront";
  const list = await sf("/events");
  if (list.status === 401) fail(s, "key is live", "401 — the publishable key is unknown, revoked or expired");
  else if (list.status !== 200) fail(s, "key is live", `${list.status} ${list.text.slice(0, 120)}`);
  else {
    pass(s, "key is live", `${list.json?.events?.length ?? 0} published event(s) in this Business Unit`);
    const found = (list.json?.events ?? []).find((e) => e.publicId === PUBLIC_ID);
    if (!found) fail(s, "event is published here", `public id ${PUBLIC_ID} is not among the unit's published events (draft? wrong unit? wrong id?)`);
    else pass(s, "event is published here", `${found.name}`);
  }

  const cat = await sf(`/events/${PUBLIC_ID}`);
  if (cat.status === 200 && cat.json?.event) {
    catalog = cat.json;
    pass(s, "catalog loads", `${catalog.ticketTypes.length} on sale, ${catalog.upcomingTicketTypes.length} upcoming, ${catalog.agenda.length} sessions, ${catalog.speakers.length} speakers, ${catalog.sponsors.length} sponsors`);
  } else fail(s, "catalog loads", `${cat.status} — a 404 means draft / wrong id / wrong Business Unit`);

  const bad = await sf(`/events/${PUBLIC_ID}/redemption-codes/lookup?code=__VERIFY_NOPE__`);
  if (bad.status === 404) pass(s, "invalid code answers 404", "");
  else warn(s, "invalid code answers 404", `got ${bad.status}`);
}

// ---- 3. origins --------------------------------------------------------------------------------
{
  const s = "origins";
  let origin = "";
  try { origin = new URL(SITE).origin; } catch { fail(s, "site url", `${SITE} is not a URL`); }
  if (origin) {
    const ok = await sf("/events", { headers: { Origin: origin } });
    if (ok.status === 200) pass(s, "site origin allowed", origin);
    else fail(s, "site origin allowed", `${origin} refused (${ok.status}) — add it with set_publishable_key_origins`);
    const foreign = await sf("/events", { headers: { Origin: "https://not-this-site.invalid" } });
    if (foreign.status === 401) pass(s, "foreign origin refused", "");
    else warn(s, "foreign origin refused", `got ${foreign.status}`);
  }
}

// ---- 4. event ----------------------------------------------------------------------------------
if (catalog) {
  const s = "event";
  const ev = catalog.event;
  if (catalog.ticketTypes.length === 0 && catalog.upcomingTicketTypes.length === 0) warn(s, "something on sale", "no open or announced ticket types — the tickets page will be empty");
  else pass(s, "something on sale", "");
  if (catalog.registrationClosed) warn(s, "registration open", "registrationClosed is true — nothing can be bought right now");
  const priced = [...catalog.ticketTypes, ...catalog.addons, ...catalog.bundles].some((x) => x.priceAmount > 0);
  if (priced && !catalog.paymentsEnabled) warn(s, "payments", "priced items exist but paymentsEnabled is false — Stripe onboarding pending; only free items can be bought");
  else pass(s, "payments", catalog.paymentsEnabled ? "enabled" : "not needed (everything is free)");
  if (!ev.startsAt) warn(s, "start time", "event has no startsAt");
  info(s, "timezone / currency", `${ev.timezone} / ${ev.currency}`);
  info(s, "locales", catalog.i18n.locales.length ? catalog.i18n.locales.join(", ") : `${catalog.i18n.defaultLocale} (no translations)`);
  if (!ev.siteUrl) fail(s, "siteUrl set", "the event has no page address — promotion links 404 and default returns have nowhere to go");
  else {
    let siteOrigin = "", eventOrigin = "";
    try { siteOrigin = new URL(SITE).origin; eventOrigin = new URL(ev.siteUrl).origin; } catch { /* ignore */ }
    if (siteOrigin && eventOrigin && siteOrigin !== eventOrigin) warn(s, "siteUrl matches this site", `event.siteUrl is ${ev.siteUrl}, verifying ${SITE}`);
    else pass(s, "siteUrl set", ev.siteUrl);
  }
}

// ---- 5. developer (optional) -------------------------------------------------------------------
if (SECRET && SECRET.startsWith("osk_")) {
  const s = "developer";
  const list = await dev("/events");
  if (list.status !== 200) fail(s, "secret key is live", `${list.status}`);
  else {
    pass(s, "secret key is live", `${list.json?.events?.length ?? list.json?.length ?? "?"} event(s)`);
    const events = list.json?.events ?? list.json ?? [];
    const found = events.find((e) => e.publicId === PUBLIC_ID);
    if (!found) warn(s, "event in this unit", "the secret key's Business Unit does not contain this event — keys and event must belong to the same unit");
    else {
      (found.status === "published" ? pass : warn)(s, "event status", found.status);
      const types = await dev(`/events/${found.id}/ticket-types`);
      for (const t of (types.json?.ticketTypes ?? types.json ?? []).filter((t) => t.status === "open")) {
        const av = await dev(`/events/${found.id}/ticket-types/${t.id}/availability`);
        if (av.status === 200) info(s, `availability: ${t.name}`, `remaining ${av.json.remaining} / ${av.json.capacity ?? "∞"} (held ${av.json.held})`);
      }
    }
  }
}

// ---- 6. site -----------------------------------------------------------------------------------
if (CHECK_SITE) {
  const s = "site";
  const probe = await http(`${SITE}/`);
  if (probe.status === 0) {
    fail(s, "site reachable", `${SITE} — start the site (next dev) or pass --site <deployed url>, or use --no-site`);
  } else {
    const pages = {};
    for (const route of ROUTES) {
      const res = await http(`${SITE}${route}`);
      pages[route] = res;
      if (res.status !== 200) fail(s, `route ${route}`, `${res.status}`);
      else if (!/<title[^>]*>[^<]+<\/title>/i.test(res.text)) warn(s, `route ${route}`, "200 but no <title>");
      else if (/Application error|Internal Server Error|Unhandled Runtime Error/.test(res.text)) fail(s, `route ${route}`, "renders an error page");
      else pass(s, `route ${route}`, "");
    }
    if (catalog && pages["/tickets"]?.status === 200) {
      const html = pages["/tickets"].text;
      const missing = [...catalog.ticketTypes, ...catalog.upcomingTicketTypes].map((t) => t.name).filter((n) => !containsText(html, n));
      if (missing.length) fail(s, "/tickets shows every ticket", `missing: ${missing.join(", ")}`);
      else pass(s, "/tickets shows every ticket", "");
    }
    const contentChecks = [["/agenda", catalog?.agenda?.map((x) => x.title)], ["/speakers", catalog?.speakers?.map((x) => x.name)], ["/sponsors", catalog?.sponsors?.map((x) => x.name)]];
    for (const [route, names] of contentChecks) {
      if (!names || !names.length || pages[route]?.status !== 200) continue;
      const missing = names.filter((n) => !containsText(pages[route].text, n));
      if (missing.length) fail(s, `${route} shows the catalog`, `missing: ${missing.slice(0, 5).join(", ")}`);
      else pass(s, `${route} shows the catalog`, `${names.length} item(s)`);
    }
    const thanks = await http(`${SITE}/thanks?order=NOPE&status=paid`);
    if (thanks.status !== 200) fail(s, "/thanks handles an unknown order", `${thanks.status}`);
    else if (/You'?re in|Total/.test(thanks.text)) warn(s, "/thanks handles an unknown order", "looks like it shows a success state without an order read");
    else pass(s, "/thanks handles an unknown order", "");
    const nf = await http(`${SITE}/__orriven_verify_missing_${Date.now()}`);
    (nf.status === 404 ? pass : warn)(s, "unknown path is 404", `${nf.status}`);
    for (const extra of ["/sitemap.xml", "/robots.txt"]) {
      const res = await http(`${SITE}${extra}`);
      (res.status === 200 ? pass : warn)(s, extra, `${res.status}`);
    }
    if (catalog?.i18n?.locales?.length > 1) {
      const other = catalog.i18n.locales.find((l) => l !== catalog.i18n.locale);
      const res = await http(`${SITE}/tickets?lang=${encodeURIComponent(other)}`);
      (res.status === 200 ? pass : warn)(s, `language ${other}`, `${res.status}`);
    }
  }
}

// ---- 7. checkout dry run -----------------------------------------------------------------------
if (CHECK_CHECKOUT && catalog) {
  const s = "checkout";
  const purchasable = catalog.ticketTypes.find((t) => !t.soldOut && (catalog.paymentsEnabled || t.priceAmount === 0));
  const bundle = catalog.bundles.find((b) => catalog.paymentsEnabled || b.priceAmount === 0);
  const item = purchasable ? { itemType: "registration_type", itemId: purchasable.id, quantity: 1 } : bundle ? { itemType: "bundle", itemId: bundle.id, quantity: 1 } : null;
  if (!item) warn(s, "session", "nothing purchasable right now — skipped");
  else {
    const res = await sf(`/events/${PUBLIC_ID}/checkout-sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [item], returnUrl: `${SITE}/thanks`, promotionCode: undefined }),
    });
    if (res.status === 201 && res.json?.url) {
      let host = "";
      try { host = new URL(res.json.url).host; } catch { /* ignore */ }
      if (/pages\.orriven\.com$|^localhost:5174$/.test(host)) pass(s, "session created → hosted checkout", `${res.json.url.slice(0, 60)}… (holds nothing, expires ${res.json.expiresAt})`);
      else warn(s, "session created", `url host is ${host}`);
    } else if (res.status === 429) warn(s, "session", "rate limited (60/min per key+IP) — re-run in a minute");
    else fail(s, "session", `${res.status} ${res.json?.error?.message ?? res.text.slice(0, 120)}`);
  }
}

finish();

function finish() {
  const counts = { PASS: 0, WARN: 0, FAIL: 0, INFO: 0 };
  for (const r of results) counts[r.status] += 1;
  if (asJson) console.log(JSON.stringify({ site: SITE, api: API, eventPublicId: PUBLIC_ID, counts, results }, null, 2));
  else console.log(`\n${counts.FAIL} failed, ${counts.WARN} warnings, ${counts.PASS} passed.`);
  process.exit(counts.FAIL ? 1 : 0);
}
