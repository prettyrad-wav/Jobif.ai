import { Router } from "express";
import { getEvaluation } from "../controllers/evaluation.ts";

// Mounted at /api/evaluation in app.ts, so "/" here means /api/evaluation.
export const evaluationRouter = Router();

evaluationRouter.get("/", getEvaluation);
