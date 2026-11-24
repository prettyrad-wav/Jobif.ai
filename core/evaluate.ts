// Pure game logic: plain data in, plain data out, no file or network access.
// The server, the dashboard and (later) the Nudge Action all call `evaluate`,
// so they always agree on Streaks, progress and Achievements.

import { BLIND_75, neetCodeUrl } from "./blind75.ts";
import { commitmentHistory, currentCommitment } from "./commitments.ts";
import {
  isInPeriod,
  localDate,
  nextPeriod,
  PERIOD_KINDS,
  periodContaining,
  type LocalDate,
  type Period,
  type PeriodKind,
} from "./period.ts";

export type Track = "project" | "networking" | "application" | "interviewPrep";

export const TRACKS: readonly Track[] = [
  "project",
  "networking",
  "application",
  "interviewPrep",
];

/** Each Track's name as the job seeker sees it, without the word "Track". */
export const TRACK_NAMES: Record<Track, string> = {
  project: "Project",
  networking: "Networking",
  application: "Application",
  interviewPrep: "Interview Prep",
};

/** What each Track's Commitment counts, as in "4 Push-days per week". */
export const TRACK_ACTIONS: Record<Track, string> = {
  project: "Push-days",
  networking: "Events or Conversations",
  application: "applications",
  interviewPrep: "problems",
};

/** The Tracks whose actions are counted so far. The others join in their own slices. */
export const COUNTED_TRACKS: readonly Track[] = ["interviewPrep"];

/**
 * Checks a Commitment's target and Period, which come from the dashboard as untrusted JSON.
 * Returns the problem to show the job seeker, or null if the Commitment is fine.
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
  return null;
}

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

/** A Blind 75 problem the job seeker checked off. */
export interface SolvedProblem {
  /** The problem's NeetCode slug, such as "two-integer-sum". */
  slug: string;
  /** When it was checked off, as an ISO timestamp. */
  solvedAt: string;
}

export interface Settings {
  /** An IANA time zone such as "America/New_York". Periods start and end in this zone. */
  timeZone: string;
  /** When the job seeker finished onboarding, as an ISO timestamp, or null until they have. */
  onboardedAt: string | null;
}

/** Everything read from the job-hunt repo's data files. */
export interface JobHuntState {
  settings: Settings;
  commitments: Commitment[];
  solvedProblems: SolvedProblem[];
}

/** How far the job seeker is through their Commitment in the current Period. */
export interface Progress {
  period: PeriodKind;
  periodStart: LocalDate;
  periodEnd: LocalDate;
  done: number;
  target: number;
  /** The current Period is never judged until it ends, so it's always in progress. */
  status: "inProgress";
}

/** Meeting a Commitment this many Periods in a row earns a Streak Freeze. */
const PERIODS_PER_FREEZE = 4;

/** Streak Freezes bank up to this many; any earned beyond it are lost. */
export const MAX_FREEZES = 2;

/** The number of consecutive ended Periods that met their Commitment, and the Streak Freezes banked. */
export interface Streak {
  count: number;
  freezes: number;
}

export interface TrackSummary {
  track: Track;
  /** The Commitment in effect now. Null until the job seeker sets one on this Track. */
  commitment: Commitment | null;
  /** Null without a Commitment, or on a Track that doesn't count its actions yet. */
  progress: Progress | null;
  /** Null without a Commitment, or on a Track that doesn't count its actions yet. */
  streak: Streak | null;
  /**
   * A saved Commitment change waiting for the next Period, or null if there isn't one.
   * `Omit<Commitment, "track">` is a Commitment without its `track` field, which the summary already has.
   */
  upcomingCommitment: Omit<Commitment, "track"> | null;
}

export interface ChecklistProblem {
  slug: string;
  title: string;
  url: string;
  /** When it was checked off, or null if it hasn't been. */
  solvedAt: string | null;
}

export interface ChecklistCategory {
  name: string;
  problems: ChecklistProblem[];
}

export interface Evaluation {
  /** False until the job seeker finishes onboarding, which the dashboard shows first. */
  onboarded: boolean;
  tracks: TrackSummary[];
  blind75: {
    categories: ChecklistCategory[];
  };
}

export function evaluate(state: JobHuntState, now: Date): Evaluation {
  const { timeZone } = state.settings;
  const today = localDate(now, timeZone);

  function summaryFor(track: Track): TrackSummary {
    const history = commitmentHistory(state.commitments, track);
    if (history.length === 0) {
      return { track, commitment: null, progress: null, streak: null, upcomingCommitment: null };
    }

    // Falls back to the first Commitment only if the clock has gone back before it started.
    const current = currentCommitment(history, today) ?? history[0];
    const upcoming = history.find((c) => c.startsOn > today);
    const upcomingCommitment = upcoming
      ? { target: upcoming.target, period: upcoming.period, startsOn: upcoming.startsOn }
      : null;

    // A Track that doesn't count its actions yet shows its Commitment, but no progress or Streak:
    // with nothing counted, every Period would look missed.
    if (!COUNTED_TRACKS.includes(track)) {
      return { track, commitment: current, progress: null, streak: null, upcomingCommitment };
    }

    const dates = actionDates(state, track, timeZone);
    const doneIn = (period: Period) => dates.filter((date) => isInPeriod(date, period)).length;
    const currentPeriod = periodContaining(today, current.period);
    const progress: Progress = {
      period: current.period,
      periodStart: currentPeriod.start,
      periodEnd: currentPeriod.end,
      done: doneIn(currentPeriod),
      target: current.target,
      status: "inProgress",
    };

    let count = 0;
    let freezes = 0;
    let metInARow = 0;
    for (const { period, target } of endedPeriods(history, today)) {
      if (doneIn(period) >= target) {
        count++;
        metInARow++;
        if (metInARow % PERIODS_PER_FREEZE === 0) freezes = Math.min(MAX_FREEZES, freezes + 1);
      } else {
        // A missed Period breaks the run toward the next Freeze, even when a Freeze saves the Streak.
        metInARow = 0;
        if (freezes > 0) freezes--;
        else count = 0;
      }
    }

    return { track, commitment: current, progress, streak: { count, freezes }, upcomingCommitment };
  }

  const solvedAt = new Map(state.solvedProblems.map((p) => [p.slug, p.solvedAt]));
  const blind75 = {
    categories: BLIND_75.map((category) => ({
      name: category.name,
      problems: category.problems.map((p) => ({
        ...p,
        url: neetCodeUrl(p.slug),
        // `??` gives null when the Map has no entry for this slug.
        solvedAt: solvedAt.get(p.slug) ?? null,
      })),
    })),
  };

  return { onboarded: state.settings.onboardedAt !== null, tracks: TRACKS.map(summaryFor), blind75 };
}

/** A Period and the Commitment target it's judged against. */
interface JudgedPeriod {
  period: Period;
  target: number;
}

/**
 * Every Period that has ended, oldest first, with the target it's judged against.
 * Each Commitment covers its Periods from `startsOn` up to where the next Commitment starts.
 * A Period is judged only once it has ended, so the one containing `today` is never included.
 */
function endedPeriods(history: Commitment[], today: LocalDate): JudgedPeriod[] {
  const result: JudgedPeriod[] = [];
  history.forEach((commitment, i) => {
    const nextStartsOn = history[i + 1]?.startsOn;
    let period = periodContaining(commitment.startsOn, commitment.period);
    while (period.end < today && (nextStartsOn === undefined || period.end < nextStartsOn)) {
      result.push({ period, target: commitment.target });
      period = nextPeriod(period, commitment.period);
    }
  });
  return result;
}

/** The local date of every action that counts toward `track`'s Commitment. */
function actionDates(state: JobHuntState, track: Track, timeZone: string): LocalDate[] {
  switch (track) {
    case "interviewPrep":
      return state.solvedProblems.map((p) => localDate(new Date(p.solvedAt), timeZone));
    default:
      // The other Tracks start counting in their own slices.
      return [];
  }
}
