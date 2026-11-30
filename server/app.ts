// A thin local HTTP API over the job-hunt repo. No game rules live here: controllers read
// and write the data files, and every answer about the game comes from core's `evaluate`.
//
// Layout: routes/ maps each URL to a controller function, and controllers/ holds what
// each request does. This file just wires them together.

import { join } from "node:path";
import express from "express";
import { runAgent as runInstalledAgent } from "./agentRunner.ts";
import { createDiscoveryRunner, type RunAgent } from "./discovery.ts";
import { createGitHubPushDaysReader, type PushDaysReader } from "../github/pushDays.ts";
import { applicationsRouter } from "./routes/applications.ts";
import { commitmentsRouter } from "./routes/commitments.ts";
import { contactsRouter } from "./routes/contacts.ts";
import { conversationsRouter } from "./routes/conversations.ts";
import { evaluationRouter } from "./routes/evaluation.ts";
import { discoveryRouter } from "./routes/discovery.ts";
import { eventsRouter } from "./routes/events.ts";
import { interviewPrepRouter } from "./routes/interviewPrep.ts";
import { jobLeadsRouter } from "./routes/jobLeads.ts";
import { milestonesRouter } from "./routes/milestones.ts";
import { onboardingRouter } from "./routes/onboarding.ts";
import { settingsRouter } from "./routes/settings.ts";

export interface AppOptions {
  /** The built dashboard to serve, if any (tests run without one). */
  clientDir?: string;
  /** The clock. Tests pass a fixed one; the real server uses the current time. */
  now?: () => Date;
  /** Runs the job seeker's agent for discovery. Tests pass a stand-in; the real server runs their installed CLI. */
  runAgent?: RunAgent;
  /** Reads the Project Track's Push-days. Tests pass a fake; the real server reads them from GitHub. */
  readPushDays?: PushDaysReader;
}

/**
 * @param repoDir the job-hunt repo to read and write
 * The second parameter is unpacked into its options right in the signature. `now = …`
 * gives a default when it's left out, and `= {}` lets callers skip the options entirely.
 */
export function createApp(
  repoDir: string,
  { clientDir, now = () => new Date(), runAgent = runInstalledAgent, readPushDays = createGitHubPushDaysReader() }: AppOptions = {},
): express.Express {
  const app = express();
  app.use(express.json());

  // `app.locals` is Express's place for app-wide values. Controllers read the repo folder from here.
  app.locals.repoDir = repoDir;
  app.locals.now = now;
  app.locals.discovery = createDiscoveryRunner(repoDir, now, runAgent);
  app.locals.readPushDays = readPushDays;

  app.use("/api/evaluation", evaluationRouter);
  app.use("/api/commitments", commitmentsRouter);
  app.use("/api/events", eventsRouter);
  app.use("/api/discovery", discoveryRouter);
  app.use("/api/applications", applicationsRouter);
  app.use("/api/job-leads", jobLeadsRouter);
  app.use("/api/contacts", contactsRouter);
  app.use("/api/conversations", conversationsRouter);
  app.use("/api/interview-prep", interviewPrepRouter);
  app.use("/api/onboarding", onboardingRouter);
  app.use("/api/settings", settingsRouter);
  app.use("/api/milestones", milestonesRouter);

  if (clientDir) {
    app.use(express.static(clientDir));
    // Pages such as /settings exist only in the dashboard's router, not as files. Answer any
    // other GET with the dashboard, so a refresh or bookmark on a page still opens it there.
    // API paths are left alone, so a wrong one still gets a 404 instead of a web page.
    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api/")) {
        next();
        return;
      }
      res.sendFile(join(clientDir, "index.html"));
    });
  }

  return app;
}
