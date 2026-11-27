/**
 * An Event's start, "2026-12-03T18:30", as "Thu 3 Dec, 6:30 PM". The time is already in the job
 * seeker's time zone, and a string without a "Z" is read as local time, so it shows unchanged.
 */
export function formatEventTime(startsAt: string): string {
  return new Date(startsAt).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
