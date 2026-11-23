import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createJobHuntRepo } from "../template/jobHuntRepo.ts";
import { createApp } from "./app.ts";

describe("server", () => {
  let tempDir: string;
  let repoDir: string;
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "jobif-"));
    repoDir = join(tempDir, "my-job-hunt");
    await createJobHuntRepo(repoDir);
    server = createApp(repoDir).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(tempDir, { recursive: true, force: true });
  });

  it("returns the four Tracks for a freshly initialised job-hunt repo", async () => {
    const response = await fetch(`${baseUrl}/api/evaluation`);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.tracks.map((t: { track: string }) => t.track)).toEqual([
      "project",
      "networking",
      "application",
      "interviewPrep",
    ]);
  });
});
