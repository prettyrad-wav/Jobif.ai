import { Router } from "express";
import { postOnboarding } from "../controllers/onboarding.ts";

// Mounted at /api/onboarding in app.ts.
export const onboardingRouter = Router();

onboardingRouter.post("/", postOnboarding);
