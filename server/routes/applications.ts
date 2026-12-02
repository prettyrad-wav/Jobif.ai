import { Router } from "express";
import { putOfferAccepted, putReferral, putStatus } from "../controllers/applications.ts";

// Mounted at /api/applications in app.ts.
export const applicationsRouter = Router();

applicationsRouter.put("/:id/status", putStatus);
applicationsRouter.put("/:id/offer-accepted", putOfferAccepted);
applicationsRouter.put("/:id/referral", putReferral);
