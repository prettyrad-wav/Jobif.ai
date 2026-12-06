// The GitHub adapter: turns the linked project repo's commit history into Push-days. It's a thin
// translation from commits to dates, so it isn't covered by automated tests; it's checked by hand
// against a real repo. Every game rule about Push-days lives in core, which gets the dates from here.

import type { PushDays } from "../core/evaluate.ts";
import { localDate, type LocalDate } from "../core/period.ts";
import type { RepoRef } from "../core/onboarding.ts";
import type { PushDaysQuery } from "../core/pushDays.ts";

/** What the adapter needs to read Push-days. */
export interface PushDaysRequest {
  repo: RepoRef;
  /** The fine-grained token from .env, or null to read a public repo without one. */
  token: string | null;
  /** The job seeker's time zone. A Push-day is a date in this zone. */
  timeZone: string;
  /** The first date to read from. Earlier commits are left out, which keeps the number of requests down. */
  since: LocalDate;
}

/** A function that reads Push-days. The server is given one, so tests can pass a fake instead of calling GitHub. */
export type PushDaysReader = (request: PushDaysRequest) => Promise<LocalDate[]>;

/** Why Push-days couldn't be read, written for the job seeker to read on the dashboard. */
export class PushDaysError extends Error {}

/**
 * The Push-days core asked for in `query`, read with `read`. A failure the job seeker can fix
 * comes back as a problem to show them; anything else is a bug, so it's thrown.
 */
export async function pushDaysFor(
  query: PushDaysQuery,
  read: PushDaysReader,
  token: string | null,
  timeZone: string,
): Promise<PushDays> {
  if (!query.ask) return query.pushDays;
  try {
    const dates = await read({ repo: query.repo, token, timeZone, since: query.since });
    return { ok: true, dates };
  } catch (error) {
    if (error instanceof PushDaysError) return { ok: false, problem: error.message };
    throw error;
  }
}

const API = "https://api.github.com";

/** How long a reading of Push-days is reused, so every click on the dashboard doesn't wait on GitHub. */
const CACHE_MS = 60_000;

/**
 * Reads Push-days from GitHub, reusing a reading of the same request for a minute. Failed
 * readings aren't reused, so fixing the token in Settings takes effect straight away.
 */
export function createGitHubPushDaysReader(): PushDaysReader {
  // A Map from each request (as JSON) to its reading and when it was made.
  const cache = new Map<string, { dates: LocalDate[]; readAt: number }>();
  return async (request) => {
    const key = JSON.stringify(request);
    const cached = cache.get(key);
    if (cached && Date.now() - cached.readAt < CACHE_MS) return cached.dates;
    const dates = await readPushDays(request);
    cache.set(key, { dates, readAt: Date.now() });
    return dates;
  };
}

/**
 * The dates, in `timeZone` and oldest first, from `since` on, with at least one commit authored by
 * the job seeker on any branch of `repo`. The job seeker is whoever owns the token, or the repo's
 * owner without one.
 */
export async function readPushDays({ repo, token, timeZone, since }: PushDaysRequest): Promise<LocalDate[]> {
  const github = (path: string) => getAllPages(`${API}${path}`, token, repo);
  const author = token ? (await getJson(`${API}/user`, token, repo)).login : repo.owner;
  const repoPath = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;

  // GitHub can only filter commits by time in UTC. Starting a day early covers every time zone,
  // and dates before `since` are dropped below.
  const sinceUtc = new Date(`${since}T00:00:00Z`);
  sinceUtc.setUTCDate(sinceUtc.getUTCDate() - 1);

  // GitHub lists one branch's commits at a time, so each branch is read in turn. A commit on
  // several branches is the same commit, which is fine: the dates go into a Set.
  const dates = new Set<LocalDate>();
  for (const branch of await github(`${repoPath}/branches`)) {
    const query = new URLSearchParams({ sha: branch.name, author, since: sinceUtc.toISOString() });
    for (const commit of await github(`${repoPath}/commits?${query}`)) {
      const date = localDate(new Date(commit.commit.author.date), timeZone);
      if (date >= since) dates.add(date);
    }
  }
  return [...dates].sort();
}

/**
 * Every item of a list GitHub splits into pages. GitHub's `Link` header names the next page's URL,
 * until the last page, which has none.
 */
async function getAllPages(url: string, token: string | null, repo: RepoRef): Promise<any[]> {
  const items: any[] = [];
  let next: string | null = `${url}${url.includes("?") ? "&" : "?"}per_page=100`;
  while (next) {
    const response = await request(next, token, repo);
    items.push(...(await response.json()));
    // A Link header looks like `<https://api.github.com/...&page=2>; rel="next", <...>; rel="last"`.
    next = /<([^>]+)>;\s*rel="next"/.exec(response.headers.get("link") ?? "")?.[1] ?? null;
  }
  return items;
}

async function getJson(url: string, token: string | null, repo: RepoRef): Promise<any> {
  return (await request(url, token, repo)).json();
}

/** Calls GitHub, turning each way it can fail into a PushDaysError the job seeker can act on. */
async function request(url: string, token: string | null, repo: RepoRef): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(url, { headers });
  } catch {
    throw new PushDaysError("Couldn't reach GitHub to count your Push-days. Check your internet connection.");
  }
  if (response.ok) return response;

  const repoName = `${repo.owner}/${repo.name}`;
  if (response.status === 401) {
    throw new PushDaysError("GitHub didn't accept your token. It may have expired: replace it in Settings.");
  }
  // GitHub answers 403 or 429 when the rate limit runs out, and says so in this header.
  if (response.headers.get("x-ratelimit-remaining") === "0") {
    throw new PushDaysError(
      token
        ? "GitHub's rate limit ran out. Your Push-days will be back within the hour."
        : "GitHub's rate limit ran out. Add a GitHub token in Settings to raise it.",
    );
  }
  if (response.status === 404 || response.status === 403) {
    throw new PushDaysError(
      token
        ? `GitHub couldn't find ${repoName}, or your token can't read it. Check the repo and token in Settings.`
        : `GitHub couldn't find ${repoName}. If it's private, add a GitHub token in Settings.`,
    );
  }
  throw new PushDaysError(`GitHub answered ${response.status} when counting your Push-days. Try again later.`);
}
