import { mkdtemp, readFile, rm } from "node:fs/promises";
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

  async function readDataFile(name: string) {
    return JSON.parse(await readFile(join(repoDir, "data", name), "utf8"));
  }

  function send(method: string, path: string, body?: unknown) {
    return fetch(`${baseUrl}${path}`, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  it("checks a Blind 75 problem off, saving when it was solved", async () => {
    const before = Date.now();
    const response = await send("PUT", "/api/interview-prep/solved/two-integer-sum");
    const after = Date.now();

    expect(response.status).toBe(200);
    const file = await readDataFile("interview-prep.json");
    expect(file.schemaVersion).toBe(1);
    expect(file.solvedProblems).toHaveLength(1);
    expect(file.solvedProblems[0].slug).toBe("two-integer-sum");
    const solvedAt = Date.parse(file.solvedProblems[0].solvedAt);
    expect(solvedAt).toBeGreaterThanOrEqual(before);
    expect(solvedAt).toBeLessThanOrEqual(after);

    // The response is the fresh evaluation, so the dashboard can redraw straight away.
    const body = await response.json();
    const problem = body.blind75.categories[0].problems.find((p: { slug: string }) => p.slug === "two-integer-sum");
    expect(problem.solvedAt).toBe(file.solvedProblems[0].solvedAt);
  });

  it("keeps the original date when a problem is checked off twice", async () => {
    await send("PUT", "/api/interview-prep/solved/two-integer-sum");
    const first = await readDataFile("interview-prep.json");
    await send("PUT", "/api/interview-prep/solved/two-integer-sum");

    expect(await readDataFile("interview-prep.json")).toEqual(first);
  });

  it("unchecks a problem, removing it from the data file", async () => {
    await send("PUT", "/api/interview-prep/solved/two-integer-sum");
    await send("PUT", "/api/interview-prep/solved/is-anagram");

    const response = await send("DELETE", "/api/interview-prep/solved/two-integer-sum");

    expect(response.status).toBe(200);
    const file = await readDataFile("interview-prep.json");
    expect(file.solvedProblems.map((p: { slug: string }) => p.slug)).toEqual(["is-anagram"]);
  });

  it("rejects a problem that isn't on the Blind 75 list", async () => {
    const response = await send("PUT", "/api/interview-prep/solved/not-a-problem");

    expect(response.status).toBe(404);
    expect((await readDataFile("interview-prep.json")).solvedProblems).toEqual([]);
  });

  it("doesn't lose a check-off when several arrive at once", async () => {
    const slugs = ["two-integer-sum", "is-anagram", "duplicate-integer", "anagram-groups"];
    await Promise.all(slugs.map((slug) => send("PUT", `/api/interview-prep/solved/${slug}`)));

    const file = await readDataFile("interview-prep.json");
    expect(file.solvedProblems.map((p: { slug: string }) => p.slug).sort()).toEqual([...slugs].sort());
  });

  it("sets the weekly Interview Prep Commitment, and progress counts toward it", async () => {
    const response = await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    expect(response.status).toBe(200);
    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 5, period: "week" },
    ]);

    await send("PUT", "/api/interview-prep/solved/two-integer-sum");
    const evaluation = await (await fetch(`${baseUrl}/api/evaluation`)).json();
    const interviewPrep = evaluation.tracks.find((t: { track: string }) => t.track === "interviewPrep");
    expect(interviewPrep.progress).toMatchObject({ done: 1, target: 5, status: "inProgress" });
  });

  it("replaces the Commitment when it's set again", async () => {
    await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    await send("PUT", "/api/commitments/interviewPrep", { target: 3 });

    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 3, period: "week" },
    ]);
  });

  it("rejects a Commitment target that isn't a whole number of at least 1", async () => {
    for (const target of [0, -2, 2.5, "5", undefined]) {
      const response = await send("PUT", "/api/commitments/interviewPrep", { target });
      expect(response.status).toBe(400);
    }
    expect((await readDataFile("commitments.json")).commitments).toEqual([]);
  });

  it("rejects a Commitment for an unknown Track, or one that doesn't count anything yet", async () => {
    expect((await send("PUT", "/api/commitments/cooking", { target: 5 })).status).toBe(404);
    expect((await send("PUT", "/api/commitments/networking", { target: 5 })).status).toBe(404);
    expect((await readDataFile("commitments.json")).commitments).toEqual([]);
  });

  it("saves the job seeker's time zone when the job-hunt repo is created", async () => {
    const settings = await readDataFile("settings.json");

    expect(settings.timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });
});
