// The Tracks: the parallel areas of the job hunt, how each one is named on screen, and the Period
// its Commitment is measured over.

import type { PeriodKind } from "./period.ts";

export type Track = "project" | "networking" | "jobSearch" | "interviewPrep";

export const TRACKS: readonly Track[] = [
  "project",
  "networking",
  "jobSearch",
  "interviewPrep",
];

/** Each Track's name as the job seeker sees it, without the word "Track". */
export const TRACK_NAMES: Record<Track, string> = {
  project: "Project",
  networking: "Networking",
  jobSearch: "Job Search",
  interviewPrep: "Interview Prep",
};

/** What each Track's Commitment counts, as in "4 Push-days per week". */
export const TRACK_ACTIONS: Record<Track, string> = {
  project: "Push-days",
  networking: "Events or Conversations",
  jobSearch: "Applications",
  interviewPrep: "problems",
};

/** The Period each Track's Commitment is measured over. The job seeker doesn't choose it. */
export const TRACK_PERIODS: Record<Track, PeriodKind> = {
  project: "week",
  networking: "month",
  jobSearch: "week",
  interviewPrep: "week",
};
