// Changing a Commitment. A change never touches the current Period: it's saved with the
// Period it takes effect from, which is always the next one. Otherwise lowering a target on
// Sunday night would turn a missed week into a met one.

import type { Commitment, Track } from "./evaluate.ts";
import { addDays, nextPeriod, periodContaining, type LocalDate, type PeriodKind } from "./period.ts";

export interface CommitmentChange {
  track: Track;
  target: number;
  period: PeriodKind;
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
