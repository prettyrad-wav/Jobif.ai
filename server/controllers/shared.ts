// Helpers every controller uses.

import type { Request, Response } from "express";
import { evaluate } from "../../core/evaluate.ts";
import { readJobHuntState, recordAchievements } from "../../template/jobHuntRepo.ts";
import type { DiscoveryRunner } from "../discovery.ts";

/** The job-hunt repo this server reads and writes, set in `createApp`. */
export function repoDirOf(req: Request): string {
  return req.app.locals.repoDir;
}

/** The current time, from the clock given to `createApp`. */
export function nowOf(req: Request): Date {
  return req.app.locals.now();
}

/** The headless discovery runs, set in `createApp`. */
export function discoveryRunnerOf(req: Request): DiscoveryRunner {
  return req.app.locals.discovery;
}

/**
 * Answers with a fresh Evaluation. Every change does this, so the dashboard can redraw straight away.
 * Any newly earned Achievements are recorded first, so they're reported new to the dashboard once
 * and stay earned even if what earned them is undone.
 */
export async function sendEvaluation(req: Request, res: Response): Promise<void> {
  const now = nowOf(req);
  const state = await readJobHuntState(repoDirOf(req), now);
  const evaluation = evaluate(state, now);
  const newlyEarned = evaluation.achievements.filter((a) => a.isNew);
  if (newlyEarned.length > 0) {
    // `a.earnedAt!` tells TypeScript it isn't null here, which every newly earned Achievement's isn't.
    await recordAchievements(repoDirOf(req), newlyEarned.map((a) => ({ id: a.id, earnedAt: a.earnedAt! })));
  }
  res.json(evaluation);
}
