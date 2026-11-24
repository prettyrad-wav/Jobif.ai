// Pure game logic: plain data in, plain data out, no file or network access.
// The server, the dashboard and (later) the Nudge Action all call `evaluate`,
// so they always agree on Streaks, progress and Achievements.

import { BLIND_75, neetCodeUrl } from "./blind75.ts";
import { isInPeriod, localDate, weekContaining, type LocalDate } from "./period.ts";

export type Track = "project" | "networking" | "application" | "interviewPrep";

export const TRACKS: readonly Track[] = [
  "project",
  "networking",
  "application",
  "interviewPrep",
];

/** The Tracks whose actions are counted so far. The others join in their own slices. */
export const COUNTED_TRACKS: readonly Track[] = ["interviewPrep"];

/** A user-set target number of actions per Period on a Track. Only weekly Periods exist so far. */
export interface Commitment {
  track: Track;
  target: number;
  period: "week";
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
  tracks: TrackSummary[];
  blind75: {
    categories: ChecklistCategory[];
  };
}

export function evaluate(state: JobHuntState, now: Date): Evaluation {
  const { timeZone } = state.settings;
  const currentWeek = weekContaining(localDate(now, timeZone));

  function progressFor(track: Track): Progress | null {
    const commitment = state.commitments.find((c) => c.track === track);
    if (!commitment) return null;
    const done = actionDates(state, track, timeZone).filter((date) =>
      isInPeriod(date, currentWeek),
    ).length;
    return {
      periodStart: currentWeek.start,
      periodEnd: currentWeek.end,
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
    tracks: TRACKS.map((track) => ({ track, progress: progressFor(track) })),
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
