/** Render instants in the event's timezone; the page should state that timezone once. */
export function formatInZone(
  iso: string,
  timeZone: string,
  locale = "en",
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" },
): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(new Date(iso));
}

/** Group agenda sessions by calendar day in the event's timezone, in time order. */
export function groupByDay<T extends { startsAt: string }>(items: T[], timeZone: string, locale = "en") {
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const dayLabel = new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", month: "long", day: "numeric" });
  const groups = new Map<string, { label: string; items: T[] }>();
  for (const item of [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
    const key = dayKey.format(new Date(item.startsAt));
    const group = groups.get(key) ?? { label: dayLabel.format(new Date(item.startsAt)), items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  return [...groups.entries()].map(([key, group]) => ({ key, ...group }));
}
