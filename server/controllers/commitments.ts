import type { Request, Response } from "express";
import { commitmentError } from "../../core/commitments.ts";
import type { PeriodKind } from "../../core/period.ts";
import { TRACKS, type Track } from "../../core/tracks.ts";
import { changeCommitment } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/**
 * PUT /api/commitments/:track with `{ target, period? }`: changes that Track's Commitment.
 * `period` is "week" (the default) or "month". A change takes effect from the next Period.
 */
export async function putCommitment(req: Request, res: Response): Promise<void> {
  // `as Track` tells TypeScript to trust us; the `includes` check makes that true.
  const track = req.params.track as Track;
  if (!TRACKS.includes(track)) {
    res.status(404).json({ error: `There's no "${req.params.track}" Track.` });
    return;
  }
  const target = req.body?.target;
  const period = req.body?.period ?? "week";
  const error = commitmentError(track, target, period);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  // After commitmentError passes, `period` is "week" or "month"; `as PeriodKind` tells TypeScript so.
  await changeCommitment(repoDirOf(req), { track, target, period: period as PeriodKind }, nowOf(req));
  await sendEvaluation(req, res);
}
