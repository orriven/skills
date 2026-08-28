// Storefront API shapes — https://openapi.orriven.com/storefront/openapi.json
// Amounts are integers in minor units of `event.currency`. Dates are ISO 8601 instants.

export interface PublicEvent {
  publicId: string;
  name: string;
  startsAt: string | null;
  endsAt: string | null;
  timezone: string;
  currency: string;
  siteUrl: string | null;
}

export interface PublicPerk {
  name: string;
  description: string | null;
}

export interface PublicTicketType {
  id: string;
  name: string;
  description: string | null;
  soldOut: boolean;
  waitlistOpen: boolean;
  opensAt: string | null;
  closesAt: string | null;
  priceAmount: number;
  perks: PublicPerk[];
  formId: string | null;
}

export interface UpcomingTicketType {
  id: string;
  name: string;
  description: string | null;
  priceAmount: number;
  opensAt: string;
  closesAt: string | null;
  perks: PublicPerk[];
}

export interface PublicAddon {
  id: string;
  name: string;
  description: string | null;
  priceAmount: number;
  perks: PublicPerk[];
}

export interface PublicBundle {
  id: string;
  name: string;
  description: string | null;
  priceAmount: number;
  items: { name: string; quantity: number }[];
}

export interface PublicSession {
  id: string;
  title: string;
  description: string | null;
  venue: string | null;
  startsAt: string;
  endsAt: string | null;
}

export interface PublicSpeaker {
  id: string;
  name: string;
  title: string | null;
  bio: string | null;
}

export interface PublicSponsor {
  name: string;
  logoUrl: string | null;
  tier: string;
}

export interface Catalog {
  event: PublicEvent;
  speakers: PublicSpeaker[];
  agenda: PublicSession[];
  sponsors: PublicSponsor[];
  ticketTypes: PublicTicketType[];
  upcomingTicketTypes: UpcomingTicketType[];
  addons: PublicAddon[];
  bundles: PublicBundle[];
  registrationClosed: boolean;
  paymentsEnabled: boolean;
  forms: { id: string; questions?: unknown }[];
  i18n: { locale: string; locales: string[]; defaultLocale: string };
}

export interface CodeLookup {
  code: string;
  ticketType: PublicTicketType;
  form: { id: string; questions?: unknown } | null;
  discount: { effectiveAmount: number };
}

export type CheckoutItemType = "registration_type" | "addon" | "bundle";

export interface CheckoutSessionInput {
  items: { itemType: CheckoutItemType; itemId: string; quantity: number }[];
  email?: string;
  name?: string;
  redemptionCode?: string;
  promotionCode?: string;
  returnUrl?: string;
  locale?: string;
}

export interface CheckoutSession {
  id: string;
  url: string;
  expiresAt: string;
}

export type OrderStatus = "pending" | "awaiting_payment" | "paid" | "expired" | "cancelled";

export interface PublicOrder {
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  taxAmount: number;
  discountAmount: number;
  expiresAt: string;
  items: { itemType: CheckoutItemType; name: string; quantity: number; unitAmount: number }[];
  orderUrl: string;
  checkoutUrl: string | null;
  returnUrl: string | null;
}

export interface OrderLookup {
  order: PublicOrder;
  event: Pick<PublicEvent, "publicId" | "name" | "startsAt" | "timezone">;
}

export interface OrrivenError {
  error: { code: number; status: string; message: string; details?: unknown };
}
