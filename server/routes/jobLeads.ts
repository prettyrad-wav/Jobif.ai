import { Router } from "express";
import { postApply, postJobLead } from "../controllers/jobLeads.ts";

// Mounted at /api/job-leads in app.ts.
export const jobLeadsRouter = Router();

jobLeadsRouter.post("/", postJobLead);
jobLeadsRouter.post("/:id/apply", postApply);
