// Commitments, and changing them. A change never touches the current Period: it's saved with
// the Period it takes effect from, which is always the next one. Otherwise lowering a target on
// Sunday night would turn a missed week into a met one.

import { nextPeriod, periodContaining, type LocalDate } from "./period.ts";
import { TRACK_ACTIONS, TRACK_NAMES, TRACK_PERIODS, type Track } from "./tracks.ts";

/**
 * A user-set target number of actions per Period on a Track. The Period comes from the Track
 * (`TRACK_PERIODS`). A Track keeps every Commitment it has had: each one applies from `startsOn`
 * until the next one takes over.
 */
export interface Commitment {
  track: Track;
  target: number;
  /** The first day of the first Period this Commitment applies to. */
  startsOn: LocalDate;
}

/** A Commitment the job seeker asks for. Core works out its `startsOn` when it's saved. */
export interface CommitmentChange {
  track: Track;
  target: number;
}

/** The biggest target a Track's Commitment can have, on Tracks that have one: a week has 7 days to push on. */
export const MAX_TARGETS: Partial<Record<Track, number>> = { project: 7 };

/**
 * Checks a Commitment's target, which comes from the dashboard as untrusted JSON.
 * Returns the problem to show the job seeker, or null if the Commitment is fine.
 * It comes in loose, as `unknown`, because checking it is this function's job.
 */
export function commitmentError(track: Track, target: unknown): string | null {
  // `target` is `unknown`, so TypeScript won't compare it with 1. Once Number.isInteger
  // passes it's certainly a number, which `as number` tells TypeScript.
  if (!Number.isInteger(target) || (target as number) < 1) {
    return `The ${TRACK_NAMES[track]} Track's Commitment must be a whole number of at least 1.`;
  }
  const maxTarget = MAX_TARGETS[track];
  if (maxTarget !== undefined && (target as number) > maxTarget) {
    return `The ${TRACK_NAMES[track]} Track's Commitment can be at most ${maxTarget} ${TRACK_ACTIONS[track]} per ${TRACK_PERIODS[track]}.`;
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
  const kind = TRACK_PERIODS[change.track];
  const currentPeriod = periodContaining(today, kind);

  if (!current) {
    return [...others, { ...change, startsOn: currentPeriod.start }];
  }
  if (current.target === change.target) {
    return [...others, ...started];
  }
  return [...others, ...started, { ...change, startsOn: nextPeriod(currentPeriod, kind).start }];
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
