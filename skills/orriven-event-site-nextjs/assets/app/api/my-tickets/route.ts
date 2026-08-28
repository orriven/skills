// OPTIONAL. The signed-in person's registrations, via the Developer API with the secret key.
// Requires the site's own authentication — replace `currentUserEmail` with yours. Never take
// the email from the request: that would let anyone read anyone's tickets.
import { NextResponse } from "next/server";

const BASE = process.env.NEXT_PUBLIC_ORRIVEN_API_BASE ?? "https://openapi.orriven.com";
const SECRET = process.env.ORRIVEN_SECRET_KEY;
const EVENT_ID = process.env.ORRIVEN_EVENT_ID;

async function currentUserEmail(_request: Request): Promise<string | null> {
  // TODO: read your session (NextAuth, Clerk, a signed cookie…) and return the verified email.
  return null;
}

interface Registration {
  id: string;
  email: string;
  name: string | null;
  status: "pending" | "confirmed" | "waitlisted" | "cancelled" | "rejected";
  type: string;
  checkinCode: string;
  passUrl: string;
  registeredAt: string;
}

export async function GET(request: Request) {
  if (!SECRET || !EVENT_ID) return NextResponse.json({ error: "my-tickets is not configured" }, { status: 503 });
  const email = await currentUserEmail(request);
  if (!email) return NextResponse.json({ error: "sign in first" }, { status: 401 });

  const res = await fetch(`${BASE}/v1/events/${EVENT_ID}/registrations?email=${encodeURIComponent(email)}`, {
    headers: { Authorization: `Bearer ${SECRET}` },
    cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "could not load registrations" }, { status: 502 });
  const { registrations } = (await res.json()) as { registrations: Registration[] };

  // Expose only what the page renders. `checkinCode` is the badge credential — include it only
  // if the site renders the QR itself; `passUrl` is the hosted pass (asks the same email again).
  return NextResponse.json({
    registrations: registrations.map((r) => ({
      id: r.id,
      status: r.status,
      type: r.type,
      registeredAt: r.registeredAt,
      passUrl: r.passUrl,
    })),
  });
}
