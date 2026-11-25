// Onboarding: the first-run form a new job seeker fills in before seeing the dashboard.
// `parseOnboarding` checks the form the dashboard sends and turns it into plain data
// the server can save. It's pure, like the rest of core: no files, no network.

import { commitmentError, type CommitmentChange } from "./commitments.ts";
import { isLocalDate, type LocalDate } from "./period.ts";
import { TRACK_NAMES, TRACKS, type Track } from "./tracks.ts";

/** A GitHub repo, such as { owner: "prettyrad-wav", name: "fair-schedule" }. */
export interface RepoRef {
  owner: string;
  name: string;
}

export type RemotePreference = "onsite" | "hybrid" | "remote" | "any";

/** Where Discovery searches for Events and Job Leads. */
export interface Location {
  /** A city or area, written the way you'd type it into a search box, such as "Tampa, FL". */
  place: string;
  searchRadiusMiles: number;
  remotePreference: RemotePreference;
}

/** Target dates for the Milestones set during onboarding. */
export interface OnboardingMilestones {
  mvp: LocalDate;
  firstUser: LocalDate;
  /** Optional: the job seeker may not want a Pivot Checkpoint yet. */
  pivotCheckpoint: LocalDate | null;
}

/** One entry in milestones.json. Milestone check-ins (Slice 6) will add hit dates and reschedules. */
export interface Milestone {
  kind: "mvp" | "firstUser" | "pivotCheckpoint";
  targetDate: LocalDate;
}

/** Everything a valid onboarding form holds, ready to save. */
export interface Onboarding {
  /** Null when the job seeker doesn't have a project yet. */
  projectRepo: RepoRef | null;
  /** Saved to the git-ignored .env file, never to data/. Null if they skipped it. */
  githubToken: string | null;
  milestones: OnboardingMilestones;
  /** One per Track. */
  commitments: CommitmentChange[];
  location: Location;
}

// A "discriminated union": check `result.ok` and TypeScript knows which of the two shapes you have,
// like a JS function that returns either { ok: true, value } or { ok: false, errors }.
export type OnboardingResult = { ok: true; onboarding: Onboarding } | { ok: false; errors: string[] };

/**
 * Checks the onboarding form the dashboard sends.
 * @param body the request body: untrusted JSON, so every field is checked
 * @param today the job seeker's local date, so target dates can't be in the past
 */
// `body: any` (like `value: any` below) lets us read fields such as `body?.milestones?.mvp` without
// TypeScript complaining. `unknown` would be stricter, but every field is checked by hand anyway.
export function parseOnboarding(body: any, today: LocalDate): OnboardingResult {
  // Every check adds its message here instead of stopping at the first problem,
  // so the job seeker can fix the whole form in one go.
  const errors: string[] = [];

  const onboarding: Onboarding = {
    projectRepo: parseProjectRepo(body?.projectRepo, errors),
    githubToken: parseGitHubToken(body?.githubToken, errors),
    milestones: parseMilestones(body?.milestones, today, errors),
    commitments: parseCommitments(body?.commitments, errors),
    location: parseLocation(body?.location, errors),
  };

  return errors.length === 0 ? { ok: true, onboarding } : { ok: false, errors };
}

// GitHub's rules: owners are letters, digits and single hyphens; repo names also allow "." and "_".
const GITHUB_REPO = /^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/;

export function parseProjectRepo(value: unknown, errors: string[]): RepoRef | null {
  if (value === null || value === undefined || (typeof value === "string" && value.trim() === "")) {
    return null;
  }
  const match = typeof value === "string" ? GITHUB_REPO.exec(value.trim()) : null;
  if (!match) {
    errors.push("Project repo must be a GitHub repo written as owner/name, such as octocat/hello-world.");
    return null;
  }
  return { owner: match[1], name: match[2] };
}

export function parseGitHubToken(value: unknown, errors: string[]): string | null {
  const token = typeof value === "string" ? value.trim() : "";
  if (token === "") return null;
  // The token is saved as one line of .env, so anything with spaces or line breaks
  // inside is a bad paste (and could sneak extra lines into the file).
  if (/\s/.test(token)) {
    errors.push("That doesn't look like a GitHub token. Paste just the token.");
    return null;
  }
  return token;
}

const REMOTE_PREFERENCES: readonly RemotePreference[] = ["onsite", "hybrid", "remote", "any"];
const MAX_SEARCH_RADIUS_MILES = 500;

export function parseLocation(value: any, errors: string[]): Location {
  const place = typeof value?.place === "string" ? value.place.trim() : "";
  if (place === "") errors.push("Enter your city or area.");

  const searchRadiusMiles = value?.searchRadiusMiles;
  if (!Number.isInteger(searchRadiusMiles) || searchRadiusMiles < 1 || searchRadiusMiles > MAX_SEARCH_RADIUS_MILES) {
    errors.push(`The search radius must be a whole number of miles from 1 to ${MAX_SEARCH_RADIUS_MILES}.`);
  }

  const remotePreference = value?.remotePreference;
  if (!REMOTE_PREFERENCES.includes(remotePreference)) errors.push("Choose a remote preference.");

  return { place, searchRadiusMiles, remotePreference };
}

function parseCommitments(value: unknown, errors: string[]): CommitmentChange[] {
  const list: any[] = Array.isArray(value) ? value : [];
  const byTrack = new Map<Track, CommitmentChange>();

  for (const item of list) {
    const track = item?.track;
    if (!TRACKS.includes(track)) {
      errors.push(`There's no "${track}" Track.`);
      continue;
    }
    if (byTrack.has(track)) {
      errors.push(`The ${TRACK_NAMES[track as Track]} Track has more than one Commitment.`);
      continue;
    }
    const error = commitmentError(track, item.target, item.period);
    if (error) {
      errors.push(error);
      continue;
    }
    byTrack.set(track, { track, target: item.target, period: item.period });
  }

  const commitments: CommitmentChange[] = [];
  for (const track of TRACKS) {
    const commitment = byTrack.get(track);
    if (commitment) {
      commitments.push(commitment);
    } else if (!list.some((item) => item?.track === track)) {
      // A Track with an invalid Commitment already has its own message, so only report missing ones.
      errors.push(`Set a Commitment for the ${TRACK_NAMES[track]} Track.`);
    }
  }
  return commitments;
}

function parseMilestones(value: any, today: LocalDate, errors: string[]): OnboardingMilestones {
  const mvp = parseTargetDate(value?.mvp, "MVP Milestone", { required: true, today }, errors);
  const firstUser = parseTargetDate(value?.firstUser, "First User Milestone", { required: true, today }, errors);
  const pivotCheckpoint = parseTargetDate(value?.pivotCheckpoint, "Pivot Checkpoint", { required: false, today }, errors);

  // A first real user needs a working MVP, so it can't come first or on the same day.
  // `mvp && firstUser` skips this when either date already has its own error.
  if (mvp && firstUser && firstUser <= mvp) {
    errors.push("The First User Milestone has to come after the MVP Milestone.");
  }
  return { mvp, firstUser, pivotCheckpoint };
}

// These "overloads" give the function two signatures: a required date always comes back as a
// LocalDate (the errors list covers the bad case), and an optional one may come back null.
function parseTargetDate(
  value: unknown,
  milestone: string,
  options: { required: true; today: LocalDate },
  errors: string[],
): LocalDate;
function parseTargetDate(
  value: unknown,
  milestone: string,
  options: { required: false; today: LocalDate },
  errors: string[],
): LocalDate | null;
function parseTargetDate(
  value: unknown,
  milestone: string,
  { required, today }: { required: boolean; today: LocalDate },
  errors: string[],
): LocalDate | null {
  if (value === null || value === undefined || value === "") {
    if (required) errors.push(`Set a date for the ${milestone}.`);
    return null;
  }
  if (!isLocalDate(value)) {
    errors.push(`The ${milestone} date isn't a valid date.`);
    return null;
  }
  // LocalDates are "YYYY-MM-DD", so comparing the strings compares the dates.
  if (value < today) {
    errors.push(`The ${milestone} date can't be in the past.`);
    return null;
  }
  return value;
}
