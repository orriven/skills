// The sales page. Server component: the catalog is fetched here (cached 60 s); the buy buttons
// are client components that create the checkout session in the browser.
import type { Metadata } from "next";

import { CheckoutButton } from "@/components/CheckoutButton";
import { CodeForm } from "@/components/CodeForm";
import { formatInZone } from "@/lib/orriven/dates";
import { formatPrice } from "@/lib/orriven/money";
import { getCatalog, lookupCode } from "@/lib/orriven/server";
import type { PublicTicketType } from "@/lib/orriven/types";

export const metadata: Metadata = { title: "Tickets" };

type Search = Promise<{ code?: string; lang?: string }>;

export default async function TicketsPage({ searchParams }: { searchParams: Search }) {
  const { code, lang } = await searchParams;
  const catalog = await getCatalog(lang);

  if (!catalog) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-semibold">Tickets are not on sale yet</h1>
        <p className="mt-2 text-neutral-600">Check back soon.</p>
      </main>
    );
  }

  const { event, ticketTypes, upcomingTicketTypes, addons, bundles, registrationClosed, paymentsEnabled, i18n } = catalog;
  const locale = i18n.locale;
  const unlocked = code ? await lookupCode(code) : null;
  const codeInvalid = Boolean(code) && !unlocked;
  // A code may unlock a ticket that is hidden from the catalog; show it first, once.
  const visible: PublicTicketType[] = unlocked
    ? [unlocked.ticketType, ...ticketTypes.filter((type) => type.id !== unlocked.ticketType.id)]
    : ticketTypes;

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">{event.name}</h1>
      {event.startsAt ? (
        <p className="text-neutral-600">
          {formatInZone(event.startsAt, event.timezone, locale, { dateStyle: "full" })} · {event.timezone}
        </p>
      ) : null}

      <section className="mt-6">
        <CodeForm invalid={codeInvalid} />
      </section>

      {registrationClosed && !unlocked ? (
        <p className="mt-6 rounded border p-4">Registration is closed.</p>
      ) : null}

      {!paymentsEnabled && visible.some((type) => type.priceAmount > 0) ? (
        <p className="mt-6 rounded border p-4 text-sm">Paid tickets are not available yet; free tickets can be claimed now.</p>
      ) : null}

      <section className="mt-6 space-y-4">
        {visible.map((type) => {
          const price =
            unlocked && type.id === unlocked.ticketType.id ? unlocked.discount.effectiveAmount : type.priceAmount;
          const purchasable = !type.soldOut && (paymentsEnabled || price === 0);
          return (
            <article key={type.id} className="rounded border p-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-medium">{type.name}</h2>
                <p className="font-medium">
                  {formatPrice(price, event.currency, locale)}
                  {unlocked && type.id === unlocked.ticketType.id && price !== type.priceAmount ? (
                    <span className="ml-2 text-sm text-neutral-500 line-through">
                      {formatPrice(type.priceAmount, event.currency, locale)}
                    </span>
                  ) : null}
                </p>
              </div>
              {type.description ? <p className="mt-1 text-neutral-600">{type.description}</p> : null}
              {type.perks.length ? (
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {type.perks.map((perk) => (
                    <li key={perk.name}>{perk.name}</li>
                  ))}
                </ul>
              ) : null}
              {type.closesAt ? (
                <p className="mt-2 text-xs text-neutral-500">
                  Sales close {formatInZone(type.closesAt, event.timezone, locale)}
                </p>
              ) : null}
              <div className="mt-3">
                {type.soldOut ? (
                  <span className="text-sm">{type.waitlistOpen ? "Sold out — join the waitlist" : "Sold out"}</span>
                ) : null}
                <CheckoutButton
                  items={[{ itemType: "registration_type", itemId: type.id }]}
                  redemptionCode={unlocked && type.id === unlocked.ticketType.id ? unlocked.code : undefined}
                  locale={locale}
                  disabled={!purchasable && !type.waitlistOpen}
                  className="rounded bg-black px-4 py-2 text-white disabled:opacity-40"
                >
                  {type.soldOut && type.waitlistOpen ? "Join the waitlist" : price === 0 ? "Register" : "Buy"}
                </CheckoutButton>
              </div>
            </article>
          );
        })}
      </section>

      {upcomingTicketTypes.length ? (
        <section className="mt-8">
          <h2 className="text-lg font-medium">Coming soon</h2>
          <ul className="mt-2 space-y-2">
            {upcomingTicketTypes.map((type) => (
              <li key={type.id} className="rounded border p-4">
                <div className="flex justify-between">
                  <span>{type.name}</span>
                  <span>{formatPrice(type.priceAmount, event.currency, locale)}</span>
                </div>
                <p className="text-sm text-neutral-600">On sale {formatInZone(type.opensAt, event.timezone, locale)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {addons.length || bundles.length ? (
        <section className="mt-8">
          <h2 className="text-lg font-medium">Add-ons and bundles</h2>
          <p className="text-sm text-neutral-600">Add-ons can be added on the checkout page. Bundles are bought on their own:</p>
          <ul className="mt-2 space-y-2">
            {bundles.map((bundle) => (
              <li key={bundle.id} className="rounded border p-4">
                <div className="flex justify-between">
                  <span>{bundle.name}</span>
                  <span>{formatPrice(bundle.priceAmount, event.currency, locale)}</span>
                </div>
                <p className="text-sm text-neutral-600">
                  {bundle.items.map((item) => `${item.quantity} × ${item.name}`).join(", ")}
                </p>
                <CheckoutButton
                  items={[{ itemType: "bundle", itemId: bundle.id }]}
                  locale={locale}
                  disabled={registrationClosed || (!paymentsEnabled && bundle.priceAmount > 0)}
                  className="mt-2 rounded bg-black px-4 py-2 text-white disabled:opacity-40"
                >
                  Buy bundle
                </CheckoutButton>
              </li>
            ))}
            {addons.map((addon) => (
              <li key={addon.id} className="rounded border p-4 text-sm">
                {addon.name} · {formatPrice(addon.priceAmount, event.currency, locale)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
