import { Router } from "express";
import { checkOffProblem, uncheckProblem } from "../controllers/interviewPrep.ts";

// Mounted at /api/interview-prep in app.ts.
export const interviewPrepRouter = Router();

interviewPrepRouter.put("/solved/:slug", checkOffProblem);
interviewPrepRouter.delete("/solved/:slug", uncheckProblem);
