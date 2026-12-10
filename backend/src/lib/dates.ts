/**
 * Dates as Iloilo sees them. The server's clock and toISOString() are in UTC, eight hours behind Manila,
 * so before 8 a.m. they still say yesterday.
 */
const MANILA = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" });

/** today's date in Manila, as YYYY-MM-DD */
export function todayInManila(now = new Date()): string {
  return MANILA.format(now);
}

/** a YYYY-MM-DD string naming a real calendar day that is not after today in Manila */
export function isPastOrToday(v: unknown, now = new Date()): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  // 2026-02-30 would roll over to March 2: only a date that comes back unchanged is real
  if (day.getUTCFullYear() !== y || day.getUTCMonth() !== m - 1 || day.getUTCDate() !== d) return false;
  return v <= todayInManila(now);
}
