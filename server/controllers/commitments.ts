import type { Request, Response } from "express";
import { commitmentError, TRACKS, type PeriodKind, type Track } from "../../core/evaluate.ts";
import { setCommitment } from "../../template/jobHuntRepo.ts";
import { repoDirOf, sendEvaluation } from "./shared.ts";

/** PUT /api/commitments/:track with `{ target, period }`: sets that Track's Commitment. `period` defaults to "week". */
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
  await setCommitment(repoDirOf(req), { track, target, period: period as PeriodKind });
  await sendEvaluation(req, res);
}
