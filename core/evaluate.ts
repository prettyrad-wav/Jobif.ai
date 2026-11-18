// Pure game logic: plain data in, plain data out, no file or network access.
// The server, the dashboard and (later) the Nudge Action all call `evaluate`,
// so they always agree on Streaks, progress and Achievements.

export type Track = "project" | "networking" | "application" | "interviewPrep";

export const TRACKS: readonly Track[] = [
  "project",
  "networking",
  "application",
  "interviewPrep",
];

/**
 * Everything read from the job-hunt repo's data files.
 * Empty for now: fields are added as each slice gives a data file real contents.
 */
export type JobHuntState = Record<string, never>;

export interface TrackSummary {
  track: Track;
}

export interface Evaluation {
  tracks: TrackSummary[];
}

export function evaluate(_state: JobHuntState, _now: Date): Evaluation {
  return { tracks: TRACKS.map((track) => ({ track })) };
}
