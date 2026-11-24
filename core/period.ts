// Periods: the repeating windows a Commitment is measured over.
// Everything here works on calendar dates ("2026-11-23") in the user's time zone,
// so a week always runs Monday to Sunday wherever the user lives, and DST changes don't matter.

/** A calendar date written as "YYYY-MM-DD". Plain strings like this sort in date order. */
export type LocalDate = string;

export interface Period {
  start: LocalDate;
  end: LocalDate;
}

/** The calendar date `instant` falls on in `timeZone`, such as "America/New_York". */
export function localDate(instant: Date, timeZone: string): LocalDate {
  // The "en-CA" locale happens to format dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** The Monday-to-Sunday week containing `date`. */
export function weekContaining(date: LocalDate): Period {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday … 6 = Saturday
  const daysSinceMonday = (day + 6) % 7;
  const start = addDays(date, -daysSinceMonday);
  return { start, end: addDays(start, 6) };
}

export function isInPeriod(date: LocalDate, period: Period): boolean {
  return period.start <= date && date <= period.end;
}

function addDays(date: LocalDate, days: number): LocalDate {
  // Doing the arithmetic in UTC means every day is exactly 24 hours long.
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}
