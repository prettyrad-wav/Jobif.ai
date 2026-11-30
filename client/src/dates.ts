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

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long ago an ISO timestamp was, in whole days: "today", "yesterday" or "3 days ago". */
export function daysAgo(timestamp: string, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - new Date(timestamp).getTime()) / DAY_MS);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

/** A number of seconds as "m:ss", such as "1:05". */
export function formatElapsed(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
