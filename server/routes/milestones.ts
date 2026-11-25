import { Router } from "express";
import { postMilestoneReschedule, putMilestoneHit } from "../controllers/milestones.ts";

// Mounted at /api/milestones in app.ts.
export const milestonesRouter = Router();

milestonesRouter.put("/:kind/hit", putMilestoneHit);
milestonesRouter.post("/:kind/reschedules", postMilestoneReschedule);
