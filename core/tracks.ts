// The Tracks: the parallel areas of the job hunt, and how each one is named on screen.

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
export const COUNTED_TRACKS: readonly Track[] = ["networking", "application", "interviewPrep"];
