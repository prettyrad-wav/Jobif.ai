import { Router } from "express";
import { getDiscovery, postDiscovery } from "../controllers/discovery.ts";

// Mounted at /api/discovery in app.ts.
export const discoveryRouter = Router();

discoveryRouter.get("/:kind", getDiscovery);
discoveryRouter.post("/:kind", postDiscovery);
