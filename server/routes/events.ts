import { Router } from "express";
import { postEvent, putDebrief, putGoing } from "../controllers/events.ts";

// Mounted at /api/events in app.ts.
export const eventsRouter = Router();

eventsRouter.post("/", postEvent);
eventsRouter.put("/:id/going", putGoing);
eventsRouter.put("/:id/debrief", putDebrief);
