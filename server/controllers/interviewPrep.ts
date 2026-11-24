import type { Request, Response } from "express";
import { isBlind75Problem } from "../../core/blind75.ts";
import { addSolvedProblem, removeSolvedProblem } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/** PUT /api/interview-prep/solved/:slug: checks a Blind 75 problem off, recording when. */
export async function checkOffProblem(req: Request, res: Response): Promise<void> {
  // Route params are typed as strings, or string arrays for wildcard routes; ours are plain strings.
  const slug = String(req.params.slug);
  if (!isBlind75Problem(slug)) {
    res.status(404).json({ error: `"${slug}" isn't on the Blind 75 list.` });
    return;
  }
  await addSolvedProblem(repoDirOf(req), { slug, solvedAt: nowOf(req).toISOString() });
  await sendEvaluation(req, res);
}

/** DELETE /api/interview-prep/solved/:slug: unchecks a problem, removing its date. */
export async function uncheckProblem(req: Request, res: Response): Promise<void> {
  await removeSolvedProblem(repoDirOf(req), String(req.params.slug));
  await sendEvaluation(req, res);
}
