// Pure game logic: plain data in, plain data out, no file or network access.
// The server, the dashboard and (later) the Nudge Action all call `evaluate`,
// so they always agree on Streaks, progress and Achievements.

import { BLIND_75, neetCodeUrl } from "./blind75.ts";
import { isInPeriod, localDate, monthContaining, weekContaining, type LocalDate } from "./period.ts";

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

export type PeriodKind = "week" | "month";

/** A user-set target number of actions per Period on a Track. */
export interface Commitment {
  track: Track;
  target: number;
  period: PeriodKind;
}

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
  if (period !== "week" && period !== "month") {
    return `The ${TRACK_NAMES[track]} Track's Period must be a week or a month.`;
  }
  return null;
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
  periodStart: LocalDate;
  periodEnd: LocalDate;
  done: number;
  target: number;
  /** The current Period is never judged until it ends, so it's always in progress. */
  status: "inProgress";
}

export interface TrackSummary {
  track: Track;
  /** Null until the job seeker sets a Commitment on this Track. */
  commitment: Commitment | null;
  /** Null without a Commitment, or on a Track that doesn't count its actions yet. */
  progress: Progress | null;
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

  function progressFor(commitment: Commitment | null): Progress | null {
    if (!commitment || !COUNTED_TRACKS.includes(commitment.track)) return null;
    const currentPeriod = commitment.period === "month" ? monthContaining(today) : weekContaining(today);
    const done = actionDates(state, commitment.track, timeZone).filter((date) =>
      isInPeriod(date, currentPeriod),
    ).length;
    return {
      periodStart: currentPeriod.start,
      periodEnd: currentPeriod.end,
      done,
      target: commitment.target,
      status: "inProgress",
    };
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

  return {
    onboarded: state.settings.onboardedAt !== null,
    tracks: TRACKS.map((track) => {
      const commitment = state.commitments.find((c) => c.track === track) ?? null;
      return { track, commitment, progress: progressFor(commitment) };
    }),
    blind75,
  };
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
