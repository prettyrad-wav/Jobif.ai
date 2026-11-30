#!/usr/bin/env node
// `jobif init <dir>` creates a job-hunt repo; `jobif` (run inside one) opens the dashboard.

import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import open from "open";
import { createApp } from "../server/app.ts";
import { updateAgentFiles } from "../template/agentFiles.ts";
import { createJobHuntRepo, isJobHuntRepo, JobHuntRepoExistsError } from "../template/jobHuntRepo.ts";

const PORT = 4321;

async function init(dir: string | undefined): Promise<void> {
  if (!dir) {
    fail("Usage: jobif init <dir>");
  }
  const repoDir = resolve(dir);
  try {
    await createJobHuntRepo(repoDir);
  } catch (error) {
    if (error instanceof JobHuntRepoExistsError) {
      fail(`${repoDir} already has job-hunt files in it (${error.existing.join(", ")}). Nothing was changed.`);
    }
    throw error;
  }

  const git = spawnSync("git", ["init", "--quiet"], { cwd: repoDir });
  if (git.status !== 0) {
    console.warn("Couldn't run `git init`. Run it yourself before pushing to GitHub.");
  }

  console.log(`Created your job-hunt repo in ${repoDir}`);
  console.log(`Next: cd ${dir} && npx jobif`);
}

async function start(): Promise<void> {
  const repoDir = process.cwd();
  if (!isJobHuntRepo(repoDir)) {
    fail("This folder isn't a job-hunt repo. Create one with `npx jobif init <dir>`, then run `npx jobif` inside it.");
  }
  // A newer jobif may ship newer skills, such as /find-events, for the agent and the dashboard's buttons.
  await updateAgentFiles(repoDir);

  // The built dashboard is next to this file's folder: dist/cli/ and dist/client/
  const clientDir = join(import.meta.dirname, "../client");
  const server = createApp(repoDir, { clientDir }).listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`Jobif.ai dashboard running at ${url} (Ctrl+C to stop)`);
    void open(url);
  });
  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      fail(`Port ${PORT} is already in use. Is jobif already running?`);
    }
    throw error;
  });
}

// `never` tells TypeScript this function doesn't return, so code after `fail(...)` knows it was skipped.
function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const [command, ...args] = process.argv.slice(2);
if (command === "init") {
  await init(args[0]);
} else if (command === undefined) {
  await start();
} else {
  fail(`Unknown command "${command}". Use \`jobif init <dir>\` or just \`jobif\`.`);
}
