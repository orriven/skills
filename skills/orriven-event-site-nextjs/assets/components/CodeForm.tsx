"use client";

// Redemption-code entry. Submitting navigates to `?code=…`; the server page looks the code up and
// renders the unlocked ticket. The middleware also stores the code in a cookie so CheckoutButton
// sends it with the session. Any invalid code is one and the same "not valid".
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function CodeForm({ invalid }: { invalid?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const next = new URLSearchParams(params.toString());
        if (code.trim()) next.set("code", code.trim().toUpperCase());
        else next.delete("code");
        router.push(`?${next.toString()}`);
      }}
      className="flex gap-2"
    >
      <label className="sr-only" htmlFor="code">
        Redemption code
      </label>
      <input
        id="code"
        name="code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        placeholder="Have a code?"
        autoComplete="off"
        className="rounded border px-3 py-2"
        aria-invalid={invalid || undefined}
      />
      <button type="submit" className="rounded border px-3 py-2">
        Apply
      </button>
      {invalid ? (
        <p role="alert" className="text-sm text-red-700">
          This code is not valid.
        </p>
      ) : null}
    </form>
  );
}
