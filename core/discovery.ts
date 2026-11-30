// Discovery: the job seeker's agent searching for Events (and later Job Leads) near them. It only
// runs when they ask, so the dashboard reminds them when results go stale. Pure, like the rest of
// core: no files, no network.

/** After this many days without a run, the dashboard reminds the job seeker to run discovery again. */
export const STALE_AFTER_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/** When discovery last ran, and whether that's long enough ago to remind the job seeker. */
export interface DiscoveryStatus {
  /** An ISO timestamp, or null if discovery has never run. */
  lastRunAt: string | null;
  /** True once STALE_AFTER_DAYS have passed since the last run, or if it has never run. */
  isStale: boolean;
}

export function discoveryStatus(lastRunAt: string | null, now: Date): DiscoveryStatus {
  if (lastRunAt === null) return { lastRunAt, isStale: true };
  const age = now.getTime() - new Date(lastRunAt).getTime();
  return { lastRunAt, isStale: age >= STALE_AFTER_DAYS * DAY_MS };
}

/** The kinds of discovery a dashboard button can run. A later "Find jobs" button adds its own. */
export type DiscoveryKind = "events";

/** Where a kind of discovery's latest headless run is up to. "idle" means none has run since `jobif` started. */
export type RunStatus =
  | { state: "idle" }
  | { state: "running"; startedAt: string }
  | { state: "succeeded"; finishedAt: string }
  | { state: "failed"; finishedAt: string; error: string };
