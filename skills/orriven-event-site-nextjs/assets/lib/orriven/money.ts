/** Minor units → a localized currency string. Digits come from Intl, never a hard-coded /100. */
export function formatMoney(amountMinor: number, currency: string, locale = "en"): string {
  const formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(amountMinor / 10 ** digits);
}

/** `priceAmount === 0` is a free item — say so instead of printing a zero amount. */
export function formatPrice(amountMinor: number, currency: string, locale = "en", freeLabel = "Free"): string {
  return amountMinor === 0 ? freeLabel : formatMoney(amountMinor, currency, locale);
}
