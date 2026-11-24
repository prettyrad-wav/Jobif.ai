import type { Request, Response } from "express";
import { sendEvaluation } from "./shared.ts";

/** GET /api/evaluation: the job seeker's progress across every Track. */
export async function getEvaluation(req: Request, res: Response): Promise<void> {
  await sendEvaluation(req, res);
}
