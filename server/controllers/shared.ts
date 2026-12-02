// Helpers every controller uses.

import type { Request, Response } from "express";
import { readJobHuntState, recordAchievements, readSettings } from "../../template/jobHuntRepo.ts";
import type { DiscoveryRunner } from "../discovery.ts";
import type { Commitment } from "../../core/commitments.ts";
import { evaluate, type PushDays } from "../../core/evaluate.ts";
import { localDate, type LocalDate } from "../../core/period.ts";
import { pushDaysQuery } from "../../core/pushDays.ts";
import { PushDaysError, type PushDaysReader } from "../../github/pushDays.ts";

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

/** Today's date in the job seeker's time zone, from settings.json. */
export async function todayOf(req: Request): Promise<LocalDate> {
  const now = nowOf(req);
  const { settings } = await readJobHuntState(repoDirOf(req), now);
  return localDate(now, settings.timeZone);
}

/**
 * Answers with a fresh Evaluation. Every change does this, so the dashboard can redraw straight away.
 * Any newly earned Achievements are recorded first, so they're reported new to the dashboard once
 * and stay earned even if what earned them is undone.
 */
export async function sendEvaluation(req: Request, res: Response): Promise<void> {
  const now = nowOf(req);
  const files = await readJobHuntState(repoDirOf(req), now);
  const pushDays = await readPushDaysFor(req, files.commitments, files.settings.timeZone);
  const evaluation = evaluate({ ...files, pushDays }, now);
  const newlyEarned = evaluation.achievements.filter((a) => a.isNew);
  if (newlyEarned.length > 0) {
    // `a.earnedAt!` tells TypeScript it isn't null here, which every newly earned Achievement's isn't.
    await recordAchievements(repoDirOf(req), newlyEarned.map((a) => ({ id: a.id, earnedAt: a.earnedAt! })));
  }
  res.json(evaluation);
}

/** The Project Track's Push-days: core says what to read, and this reads it from GitHub. */
async function readPushDaysFor(req: Request, commitments: Commitment[], timeZone: string): Promise<PushDays> {
  const { projectRepo, githubToken } = await readSettings(repoDirOf(req), nowOf(req));
  const query = pushDaysQuery(commitments, projectRepo);
  if (!query.ask) return query.pushDays;

  const readPushDays: PushDaysReader = req.app.locals.readPushDays;
  try {
    const dates = await readPushDays({ repo: query.repo, token: githubToken, timeZone, since: query.since });
    return { ok: true, dates };
  } catch (error) {
    // Only the adapter's own errors are worded for the job seeker; anything else is a bug.
    if (error instanceof PushDaysError) return { ok: false, problem: error.message };
    throw error;
  }
}
