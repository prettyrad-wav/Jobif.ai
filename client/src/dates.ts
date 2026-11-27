// Showing calendar dates ("YYYY-MM-DD") on the dashboard.

/** "2026-11-30" as "Mon 30 Nov". */
export function formatDate(date: string): string {
  // Reading and formatting in UTC keeps the calendar date from shifting in the browser's time zone.
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
