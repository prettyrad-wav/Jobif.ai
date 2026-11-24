// A thin local HTTP API over the job-hunt repo. No game rules live here: controllers read
// and write the data files, and every answer comes from core's `evaluate`.
//
// Layout: routes/ maps each URL to a controller function, and controllers/ holds what
// each request does. This file just wires them together.

import express from "express";
import { commitmentsRouter } from "./routes/commitments.ts";
import { evaluationRouter } from "./routes/evaluation.ts";
import { interviewPrepRouter } from "./routes/interviewPrep.ts";
import { onboardingRouter } from "./routes/onboarding.ts";

/**
 * @param repoDir the job-hunt repo to read and write
 * @param clientDir the built dashboard to serve, if any (tests run without one)
 */
export function createApp(repoDir: string, clientDir?: string): express.Express {
  const app = express();
  app.use(express.json());

  // `app.locals` is Express's place for app-wide values. Controllers read the repo folder from here.
  app.locals.repoDir = repoDir;

  app.use("/api/evaluation", evaluationRouter);
  app.use("/api/commitments", commitmentsRouter);
  app.use("/api/interview-prep", interviewPrepRouter);
  app.use("/api/onboarding", onboardingRouter);

  if (clientDir) {
    app.use(express.static(clientDir));
  }

  return app;
}
