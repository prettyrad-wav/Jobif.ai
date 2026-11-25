import type { Request, Response } from "express";
import {
  checkInError,
  MILESTONE_KINDS,
  milestoneStatuses,
  parseReschedule,
  type CheckIn,
  type MilestoneKind,
  type MilestoneStatus,
} from "../../core/milestones.ts";
import { localDate, type LocalDate } from "../../core/period.ts";
import { hitMilestone, readJobHuntState, rescheduleMilestone } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/** PUT /api/milestones/:kind/hit: marks a Milestone hit today. */
export async function putMilestoneHit(req: Request, res: Response): Promise<void> {
  const found = await findMilestoneFor(req, res, "hit");
  if (!found) return;
  await hitMilestone(repoDirOf(req), found.milestone.kind, found.today);
  await sendEvaluation(req, res);
}

/** POST /api/milestones/:kind/reschedules with `{ date, note? }`: moves a due Milestone to a new date. */
export async function postMilestoneReschedule(req: Request, res: Response): Promise<void> {
  const found = await findMilestoneFor(req, res, "reschedule");
  if (!found) return;
  const result = parseReschedule(req.body, found.milestone, found.today);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  await rescheduleMilestone(repoDirOf(req), found.milestone.kind, result.reschedule);
  await sendEvaluation(req, res);
}

/**
 * The Milestone named in the URL, and the job seeker's local date, if `checkIn` is allowed on it now.
 * Otherwise answers with the reason (no such Milestone, or core's reason it can't) and returns null.
 */
async function findMilestoneFor(
  req: Request,
  res: Response,
  checkIn: CheckIn,
): Promise<{ milestone: MilestoneStatus; today: LocalDate } | null> {
  const now = nowOf(req);
  const state = await readJobHuntState(repoDirOf(req), now);
  const today = localDate(now, state.settings.timeZone);
  // `as MilestoneKind` tells TypeScript to trust us; a kind that isn't real finds no Milestone below.
  const kind = req.params.kind as MilestoneKind;
  const milestone = MILESTONE_KINDS.includes(kind)
    ? milestoneStatuses(state.milestones, today).find((m) => m.kind === kind)
    : undefined;
  if (!milestone) {
    res.status(404).json({ error: `There's no "${req.params.kind}" Milestone set.` });
    return null;
  }
  const error = checkInError(milestone, checkIn);
  if (error) {
    res.status(409).json({ error });
    return null;
  }
  return { milestone, today };
}
