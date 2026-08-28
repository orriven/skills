// The return page. The hosted order page sends the buyer here with ?order=<number>&status=<status>.
// `status` is a hint; the order read is the truth.
import Link from "next/link";

import { formatMoney } from "@/lib/orriven/money";
import { getOrder } from "@/lib/orriven/server";

export const dynamic = "force-dynamic";

type Search = Promise<{ order?: string; status?: string }>;

export default async function ThanksPage({ searchParams }: { searchParams: Search }) {
  const { order: orderNumber } = await searchParams;
  const lookup = orderNumber ? await getOrder(orderNumber) : null;

  if (!lookup) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-semibold">Thanks for visiting</h1>
        <p className="mt-2">
          We could not find that order. <Link href="/tickets">Back to tickets</Link>
        </p>
      </main>
    );
  }

  const { order, event } = lookup;

  if (order.status === "paid") {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-semibold">You're in — see you at {event.name}</h1>
        <p className="mt-2">
          Order <code>{order.orderNumber}</code>. Your entry pass is on its way by email; the link asks for the email it
          was sent to before opening.
        </p>
        <ul className="mt-4 space-y-1">
          {order.items.map((item, index) => (
            <li key={index}>
              {item.quantity} × {item.name} — {formatMoney(item.unitAmount * item.quantity, order.currency)}
            </li>
          ))}
        </ul>
        <p className="mt-2 font-medium">Total {formatMoney(order.totalAmount, order.currency)}</p>
        <p className="mt-4">
          <a href={order.orderUrl}>View your order</a>
        </p>
      </main>
    );
  }

  if (order.status === "pending" || order.status === "awaiting_payment") {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-semibold">Your order is not finished</h1>
        <p className="mt-2">
          The seat is held for a few more minutes.{" "}
          {order.checkoutUrl ? <a href={order.checkoutUrl}>Continue to checkout</a> : <a href={order.orderUrl}>Open your order</a>}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">Nothing was charged</h1>
      <p className="mt-2">
        Order <code>{order.orderNumber}</code> was {order.status === "expired" ? "not completed in time" : "cancelled"} and its
        seat has been released. <Link href="/tickets">Back to tickets</Link>
      </p>
    </main>
  );
}
