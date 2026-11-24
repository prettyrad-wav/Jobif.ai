import type { Request, Response } from "express";
import { parseOnboarding } from "../../core/onboarding.ts";
import { localDate } from "../../core/period.ts";
import { completeOnboarding, readJobHuntState } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/** POST /api/onboarding with the whole first-run form: saves it and ends onboarding. */
export async function postOnboarding(req: Request, res: Response): Promise<void> {
  const repoDir = repoDirOf(req);
  const now = nowOf(req);
  const { settings } = await readJobHuntState(repoDir, now);
  if (settings.onboardedAt !== null) {
    // Onboarding runs once. Later changes go through the dashboard, so a second submit
    // can't quietly overwrite Milestones and Commitments.
    res.status(409).json({ errors: ["Onboarding is already done."] });
    return;
  }

  const result = parseOnboarding(req.body, localDate(now, settings.timeZone));
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }

  await completeOnboarding(repoDir, result.onboarding, now);
  await sendEvaluation(req, res);
}
