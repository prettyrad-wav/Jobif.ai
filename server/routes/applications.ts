import { Router } from "express";
import { putOfferAccepted, putStatus } from "../controllers/applications.ts";

// Mounted at /api/applications in app.ts.
export const applicationsRouter = Router();

applicationsRouter.put("/:id/status", putStatus);
applicationsRouter.put("/:id/offer-accepted", putOfferAccepted);
