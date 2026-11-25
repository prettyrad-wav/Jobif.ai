// Settings: the onboarding answers that change over time, such as the project repo, the
// GitHub token and the location. Each one is checked by the same function onboarding uses,
// so the rules can't drift apart. Pure, like the rest of core: no files, no network.

import { parseGitHubToken, parseLocation, parseProjectRepo, type Location, type RepoRef } from "./onboarding.ts";

/** Settings as they're saved: the token in .env, the rest in settings.json. */
export interface SavedSettings {
  projectRepo: RepoRef | null;
  githubToken: string | null;
  /** Null only on a job hunt that hasn't been through onboarding. */
  location: Location | null;
}

/** Settings as the dashboard sees them. The token is never sent back in full. */
export interface SettingsView {
  projectRepo: RepoRef | null;
  /**
   * Null when there's no token saved. Otherwise its last few characters, just enough to recognise
   * it by, or null `endsWith` for a token too short to show any of it safely.
   */
  githubToken: { endsWith: string | null } | null;
  location: Location | null;
}

// Like onboarding's result: check `result.ok` to know which shape you have. `<T>` is a placeholder
// for the checked value's type, so `SettingResult<Location>` carries a Location in `value`.
export type SettingResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

/** Checks a new location, search radius and remote preference. */
export function parseLocationSetting(value: unknown): SettingResult<Location> {
  const errors: string[] = [];
  const location = parseLocation(value, errors);
  return errors.length === 0 ? { ok: true, value: location } : { ok: false, errors };
}

/**
 * Checks a project repo to link: "owner/name" or a pasted GitHub URL. Unlinking is its own
 * request, so an empty value here is a mistake rather than a way to unlink.
 */
export function parseProjectRepoSetting(value: unknown): SettingResult<RepoRef> {
  const errors: string[] = [];
  const projectRepo = parseProjectRepo(value, errors);
  if (errors.length > 0) return { ok: false, errors };
  if (projectRepo === null) return { ok: false, errors: ["Enter your project repo as owner/name."] };
  return { ok: true, value: projectRepo };
}

/**
 * Checks a replacement GitHub token. Removing the token is its own request, so an empty
 * value here is a mistake rather than a way to remove it.
 */
export function parseGitHubTokenSetting(value: unknown): SettingResult<string> {
  const errors: string[] = [];
  const token = parseGitHubToken(value, errors);
  if (errors.length > 0) return { ok: false, errors };
  if (token === null) return { ok: false, errors: ["Paste your GitHub token."] };
  return { ok: true, value: token };
}

/** Tokens shorter than this show none of their characters. Real GitHub tokens are 40 or more. */
const MIN_TOKEN_LENGTH_TO_HINT = 16;

/** What the dashboard may see of the saved settings. */
export function settingsView({ projectRepo, githubToken, location }: SavedSettings): SettingsView {
  const tokenHint =
    githubToken === null
      ? null
      : { endsWith: githubToken.length >= MIN_TOKEN_LENGTH_TO_HINT ? githubToken.slice(-4) : null };
  return { projectRepo, githubToken: tokenHint, location };
}
