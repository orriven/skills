// Server-side reads against the Storefront API with the publishable key.
// Import only from server components and route handlers.
import "server-only";

import type { Catalog, CodeLookup, OrderLookup } from "./types";

const BASE = process.env.NEXT_PUBLIC_ORRIVEN_API_BASE ?? "https://openapi.orriven.com";
const KEY = process.env.NEXT_PUBLIC_ORRIVEN_PUBLISHABLE_KEY ?? "";
export const EVENT_PUBLIC_ID = process.env.NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID ?? "";

if (!KEY || !EVENT_PUBLIC_ID) {
  // Fail loudly at build time rather than rendering an empty site.
  console.warn("[orriven] NEXT_PUBLIC_ORRIVEN_PUBLISHABLE_KEY / NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID are not set");
}

async function storefront<T>(path: string, init: RequestInit & { next?: { revalidate?: number } } = {}): Promise<T | null> {
  const res = await fetch(`${BASE}/storefront/v1${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json", ...(init.headers ?? {}) },
  });
  if (res.status === 404) return null; // draft event, wrong id, invalid code, unknown order — all one 404
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`orriven ${res.status} on ${path}: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

/** The whole display catalog, cached for a minute. `null` while the event is not published. */
export function getCatalog(lang?: string): Promise<Catalog | null> {
  const query = lang ? `?lang=${encodeURIComponent(lang)}` : "";
  return storefront<Catalog>(`/events/${EVENT_PUBLIC_ID}${query}`, { next: { revalidate: 60 } });
}

/** A redemption code: the unlocked ticket and the effective price. `null` for any invalid code. */
export function lookupCode(code: string): Promise<CodeLookup | null> {
  return storefront<CodeLookup>(
    `/events/${EVENT_PUBLIC_ID}/redemption-codes/lookup?code=${encodeURIComponent(code)}`,
    { cache: "no-store" },
  );
}

/** One order by its number — the return page's source of truth. Rate-limited 60/min per IP. */
export function getOrder(orderNumber: string): Promise<OrderLookup | null> {
  return storefront<OrderLookup>(`/events/${EVENT_PUBLIC_ID}/orders/${encodeURIComponent(orderNumber)}`, {
    cache: "no-store",
  });
}
