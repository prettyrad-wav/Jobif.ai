import type { Request, Response } from "express";
import { parseNewJobLead } from "../../core/applications.ts";
import { addJobLead, applyToJobLead } from "../../template/jobHuntRepo.ts";
import { repoDirOf, sendEvaluation, todayOf } from "./shared.ts";

/** POST /api/job-leads with `{ company, role, url }`: adds a Job Lead by hand. */
export async function postJobLead(req: Request, res: Response): Promise<void> {
  const result = parseNewJobLead(req.body);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  await addJobLead(repoDirOf(req), result.jobLead);
  await sendEvaluation(req, res);
}

/** POST /api/job-leads/:id/apply: the job seeker applied, so the Job Lead becomes an Application dated today. */
export async function postApply(req: Request, res: Response): Promise<void> {
  const applied = await applyToJobLead(repoDirOf(req), String(req.params.id), await todayOf(req));
  if (!applied) {
    res.status(404).json({ error: "There's no such Job Lead. It may already be an Application." });
    return;
  }
  await sendEvaluation(req, res);
}
