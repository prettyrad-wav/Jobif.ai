// `jobif nudge`: what the daily Nudge task runs in the job-hunt repo. It evaluates the repo's data
// plus fresh Push-days with core, prints the Nudges, and shows them as a macOS notification, at most
// once a day (ADR 0003).

import { evaluate } from "../core/evaluate.ts";
import type { Nudge } from "../core/nudges.ts";
import { pushDaysQuery } from "../core/pushDays.ts";
import { createGitHubPushDaysReader, pushDaysFor } from "../github/pushDays.ts";
import { readJobHuntState, readSettings } from "../template/jobHuntRepo.ts";
import { isMac, notifiedOn, showNotification } from "./nudgeTask.ts";

export async function nudge(repoDir: string): Promise<void> {
  const now = new Date();
  const files = await readJobHuntState(repoDir, now);
  if (files.settings.onboardedAt === null) {
    console.log("Onboarding isn't done yet, so there's nothing to nudge about.");
    return;
  }

  const { projectRepo, githubToken } = await readSettings(repoDir, now);
  const query = pushDaysQuery(files.commitments, projectRepo);
  const pushDays = await pushDaysFor(query, createGitHubPushDaysReader(), githubToken, files.settings.timeZone);
  if (!pushDays.ok) console.warn(`Project Track left out: ${pushDays.problem}`);

  const { nudges, today } = evaluate({ ...files, pushDays }, now);
  console.log(`${now.toISOString()}: ${nudges.length === 0 ? "No Nudges today." : nudges.map(plainText).join("\n\n")}`);
  if (nudges.length === 0 || !isMac) return;
  if (await notifiedOn(today)) {
    console.log("Already notified today.");
    return;
  }

  // A notification only has room for a line or two, so it leads with the first Nudge and the dashboard has the rest.
  const [first, ...rest] = nudges;
  const subtitle = rest.length === 0 ? "This week" : `This week: ${nudges.length} things to look at`;
  await showNotification(today, subtitle, plainText(first));
}

/** A Nudge's Markdown as plain text, for a notification or the log. */
function plainText(nudge: Nudge): string {
  return nudge.message
    .replaceAll("**", "")
    .replaceAll(/^- /gm, "")
    .replaceAll(/\n{2,}/g, "\n");
}
