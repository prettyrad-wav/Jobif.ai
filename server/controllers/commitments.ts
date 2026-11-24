import type { Request, Response } from "express";
import { COUNTED_TRACKS, type Track } from "../../core/evaluate.ts";
import { PERIOD_KINDS } from "../../core/period.ts";
import { changeCommitment } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/**
 * PUT /api/commitments/:track with `{ target, period? }`: changes that Track's Commitment.
 * `period` is "week" (the default) or "month". A change takes effect from the next Period.
 */
export async function putCommitment(req: Request, res: Response): Promise<void> {
  // `as Track` tells TypeScript to trust us; the `includes` check makes that true.
  const track = req.params.track as Track;
  if (!COUNTED_TRACKS.includes(track)) {
    res.status(404).json({ error: `Commitments can't be set on the "${req.params.track}" Track yet.` });
    return;
  }
  const target = req.body?.target;
  if (!Number.isInteger(target) || target < 1) {
    res.status(400).json({ error: "target must be a whole number of at least 1." });
    return;
  }
  const period = req.body?.period ?? "week";
  if (!PERIOD_KINDS.includes(period)) {
    res.status(400).json({ error: 'period must be "week" or "month".' });
    return;
  }
  await changeCommitment(repoDirOf(req), { track, target, period }, nowOf(req));
  await sendEvaluation(req, res);
}
