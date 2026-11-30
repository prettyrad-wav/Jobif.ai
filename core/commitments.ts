// Commitments, and changing them. A change never touches the current Period: it's saved with
// the Period it takes effect from, which is always the next one. Otherwise lowering a target on
// Sunday night would turn a missed week into a met one.

import { addDays, nextPeriod, PERIOD_KINDS, periodContaining, type LocalDate, type PeriodKind } from "./period.ts";
import { TRACK_ACTIONS, TRACK_NAMES, type Track } from "./tracks.ts";

/**
 * A user-set target number of actions per Period on a Track. A Track keeps every Commitment
 * it has had: each one applies from `startsOn` until the next one takes over.
 */
export interface Commitment {
  track: Track;
  target: number;
  period: PeriodKind;
  /** The first day of the first Period this Commitment applies to. */
  startsOn: LocalDate;
}

/** A Commitment the job seeker asks for. Core works out its `startsOn` when it's saved. */
export interface CommitmentChange {
  track: Track;
  target: number;
  period: PeriodKind;
}

/**
 * The Tracks whose Commitment always uses one kind of Period. The Project Track counts Push-days
 * per week, to reward steady work through the week. `Partial<Record<…>>` is an object that may
 * have an entry for any Track, but needn't have one for every Track.
 */
export const FIXED_PERIODS: Partial<Record<Track, PeriodKind>> = { project: "week" };

/** The biggest target a Track's Commitment can have, on Tracks that have one: a week has 7 days to push on. */
export const MAX_TARGETS: Partial<Record<Track, number>> = { project: 7 };

/**
 * Checks a Commitment's target and Period, which come from the dashboard as untrusted JSON.
 * Returns the problem to show the job seeker, or null if the Commitment is fine.
 * The values come in loose, as `unknown`, because checking them is this function's job.
 */
export function commitmentError(track: Track, target: unknown, period: unknown): string | null {
  // `target` is `unknown`, so TypeScript won't compare it with 1. Once Number.isInteger
  // passes it's certainly a number, which `as number` tells TypeScript.
  if (!Number.isInteger(target) || (target as number) < 1) {
    return `The ${TRACK_NAMES[track]} Track's Commitment must be a whole number of at least 1.`;
  }
  if (!PERIOD_KINDS.includes(period as PeriodKind)) {
    return `The ${TRACK_NAMES[track]} Track's Period must be a week or a month.`;
  }
  const fixedPeriod = FIXED_PERIODS[track];
  if (fixedPeriod && period !== fixedPeriod) {
    return `The ${TRACK_NAMES[track]} Track's Commitment is counted per ${fixedPeriod}.`;
  }
  const maxTarget = MAX_TARGETS[track];
  if (maxTarget !== undefined && (target as number) > maxTarget) {
    return `The ${TRACK_NAMES[track]} Track's Commitment can be at most ${maxTarget} ${TRACK_ACTIONS[track]} per ${period}.`;
  }
  return null;
}

/**
 * The Commitments after `change` is made on `today`. The first Commitment on a Track starts
 * in the current Period; later ones start in the next. A change that hasn't taken effect yet
 * is replaced by a newer one, and dropped if the new one matches the current Commitment.
 */
export function withCommitmentChange(
  commitments: Commitment[],
  change: CommitmentChange,
  today: LocalDate,
): Commitment[] {
  const others = commitments.filter((c) => c.track !== change.track);
  const started = commitmentHistory(commitments, change.track).filter((c) => c.startsOn <= today);
  const current = currentCommitment(started, today);

  if (!current) {
    const startsOn = periodContaining(today, change.period).start;
    return [...others, { ...change, startsOn }];
  }
  if (current.target === change.target && current.period === change.period) {
    return [...others, ...started];
  }
  return [...others, ...started, { ...change, startsOn: firstStartAfter(current, today, change.period) }];
}

/** `track`'s Commitments, oldest first. */
export function commitmentHistory(commitments: Commitment[], track: Track): Commitment[] {
  return commitments
    .filter((c) => c.track === track)
    // `toSorted` returns a sorted copy and leaves the original array alone.
    .toSorted((a, b) => a.startsOn.localeCompare(b.startsOn));
}

/**
 * The Commitment in effect on `today`: the latest one in `history` that has started.
 * A change saved this Period starts later, so it isn't in effect until the next Period.
 */
export function currentCommitment(history: Commitment[], today: LocalDate): Commitment | undefined {
  // `findLast` is like `find`, but searches from the end of the array.
  return history.findLast((c) => c.startsOn <= today);
}

/** The start of the first `kind` Period that begins after the current Period of `current` ends. */
function firstStartAfter(current: Commitment, today: LocalDate, kind: PeriodKind): LocalDate {
  const dayAfter = addDays(periodContaining(today, current.period).end, 1);
  const candidate = periodContaining(dayAfter, kind);
  // Switching from weeks to months, the day after this week usually falls mid-month, so the
  // new Commitment waits for the month after. The old one keeps running until then, and only
  // the week that straddles the switch goes unjudged.
  return candidate.start === dayAfter ? candidate.start : nextPeriod(candidate, kind).start;
}
