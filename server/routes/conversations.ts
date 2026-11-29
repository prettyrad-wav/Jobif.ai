import { Router } from "express";
import { postConversation } from "../controllers/conversations.ts";

// Mounted at /api/conversations in app.ts.
export const conversationsRouter = Router();

conversationsRouter.post("/", postConversation);
