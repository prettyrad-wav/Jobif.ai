// A thin local HTTP API over the job-hunt repo. No game rules live here: it reads
// the data files and hands them to core's `evaluate`.

import express from "express";
import { evaluate } from "../core/evaluate.ts";
import { readJobHuntState } from "../template/jobHuntRepo.ts";

/**
 * @param repoDir the job-hunt repo to read and write
 * @param clientDir the built dashboard to serve, if any (tests run without one)
 */
export function createApp(repoDir: string, clientDir?: string): express.Express {
  const app = express();

  app.get("/api/evaluation", async (_req, res) => {
    const state = await readJobHuntState(repoDir);
    res.json(evaluate(state, new Date()));
  });

  if (clientDir) {
    app.use(express.static(clientDir));
  }

  return app;
}
