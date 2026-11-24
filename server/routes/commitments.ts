import { Router } from "express";
import { putCommitment } from "../controllers/commitments.ts";

// Mounted at /api/commitments in app.ts.
export const commitmentsRouter = Router();

commitmentsRouter.put("/:track", putCommitment);
