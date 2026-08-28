"use client";

// Creates the checkout session in the buyer's browser with the publishable key and hands the
// buyer to orriven's hosted checkout. Browser-side on purpose: session creation is rate-limited
// per key + IP (60/min), so each buyer spends their own budget instead of the server's one IP.
import { useState } from "react";

import type { CheckoutItemType, CheckoutSession, OrrivenError } from "@/lib/orriven/types";

const BASE = process.env.NEXT_PUBLIC_ORRIVEN_API_BASE ?? "https://openapi.orriven.com";
const KEY = process.env.NEXT_PUBLIC_ORRIVEN_PUBLISHABLE_KEY ?? "";
const EVENT = process.env.NEXT_PUBLIC_ORRIVEN_EVENT_PUBLIC_ID ?? "";

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`))
    ?.split("=")[1];
}

export interface CheckoutButtonProps {
  items: { itemType: CheckoutItemType; itemId: string; quantity?: number }[];
  /** A redemption code the buyer entered (also read from the `orriven_code` cookie). */
  redemptionCode?: string;
  locale?: string;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function CheckoutButton({ items, redemptionCode, locale, disabled, children, className }: CheckoutButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const body = {
        items: items.map((item) => ({ ...item, quantity: item.quantity ?? 1 })),
        redemptionCode: redemptionCode ?? (readCookie("orriven_code") ? decodeURIComponent(readCookie("orriven_code")!) : undefined),
        promotionCode: readCookie("orriven_pl") ? decodeURIComponent(readCookie("orriven_pl")!) : undefined, // attribution, never a gate
        returnUrl: `${window.location.origin}/thanks`,
        locale,
      };
      const res = await fetch(`${BASE}/storefront/v1/events/${EVENT}/checkout-sessions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as OrrivenError | null;
        if (res.status === 429) throw new Error("Too many attempts right now — please try again in a minute.");
        throw new Error(payload?.error?.message ?? "Could not start checkout.");
      }
      const session = (await res.json()) as CheckoutSession;
      window.location.assign(session.url); // orriven's hosted checkout takes over from here
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start checkout.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={go} disabled={disabled || busy} className={className} aria-busy={busy}>
        {busy ? "Opening checkout…" : children}
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
