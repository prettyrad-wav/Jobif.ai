// Which Push-days to read from GitHub, if any. Core can't call GitHub itself, so it says what to
// ask for, and the server does the asking. Pure, like the rest of core.

import { commitmentHistory, type Commitment } from "./commitments.ts";
import type { PushDays } from "./evaluate.ts";
import type { RepoRef } from "./onboarding.ts";
import type { LocalDate } from "./period.ts";

/** Either the Push-days are already known without asking GitHub, or which repo and dates to read. */
export type PushDaysQuery = { ask: false; pushDays: PushDays } | { ask: true; repo: RepoRef; since: LocalDate };

/**
 * Push-days count from the start of the first Project Commitment, so earlier commits aren't read.
 * Without a Project Commitment there's nothing to count them toward, so GitHub isn't asked.
 */
export function pushDaysQuery(commitments: Commitment[], projectRepo: RepoRef | null): PushDaysQuery {
  const [first] = commitmentHistory(commitments, "project");
  if (!first) return { ask: false, pushDays: { ok: true, dates: [] } };
  if (!projectRepo) {
    return { ask: false, pushDays: { ok: false, problem: "Link your project repo in Settings to count your Push-days." } };
  }
  return { ask: true, repo: projectRepo, since: first.startsOn };
}
