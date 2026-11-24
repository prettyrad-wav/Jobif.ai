// Helpers every controller uses.

import type { Request, Response } from "express";
import { evaluate } from "../../core/evaluate.ts";
import { readJobHuntState } from "../../template/jobHuntRepo.ts";

/** The job-hunt repo this server reads and writes, set in `createApp`. */
export function repoDirOf(req: Request): string {
  return req.app.locals.repoDir;
}

/** Answers with a fresh Evaluation. Every change does this, so the dashboard can redraw straight away. */
export async function sendEvaluation(req: Request, res: Response): Promise<void> {
  const state = await readJobHuntState(repoDirOf(req));
  res.json(evaluate(state, new Date()));
}
