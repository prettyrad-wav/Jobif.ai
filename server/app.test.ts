import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createJobHuntRepo, saveLocation } from "../template/jobHuntRepo.ts";
import type { AgentRunOptions, AgentRunResult } from "./agentRunner.ts";
import { PushDaysError, type PushDaysReader, type PushDaysRequest } from "../github/pushDays.ts";
import { createApp } from "./app.ts";

describe("server", () => {
  let tempDir: string;
  let repoDir: string;
  let server: Server;
  let baseUrl: string;
  let now: Date;
  // A stand-in for the GitHub adapter, so no test calls GitHub. Tests swap in what GitHub should answer.
  let readPushDays: PushDaysReader;
  let pushDaysRequests: PushDaysRequest[];

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "jobif-"));
    repoDir = join(tempDir, "my-job-hunt");
    await createJobHuntRepo(repoDir);
    // Wednesday 25 November 2026 in UTC. Tests that need a fixed date set the repo's time zone to UTC.
    now = new Date("2026-11-25T12:00:00Z");
    readPushDays = async () => [];
    pushDaysRequests = [];
    server = createApp(repoDir, {
      now: () => now,
      readPushDays: (request) => {
        pushDaysRequests.push(request);
        return readPushDays(request);
      },
    }).listen(0);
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
    const response = await send("PUT", "/api/interview-prep/solved/two-integer-sum");

    expect(response.status).toBe(200);
    const file = await readDataFile("interview-prep.json");
    expect(file.schemaVersion).toBe(3);
    expect(file.solvedProblems).toEqual([{ slug: "two-integer-sum", solvedAt: "2026-11-25T12:00:00.000Z" }]);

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

  describe("Achievements", () => {
    async function firstSolve(response: Response) {
      const body = await response.json();
      return body.achievements.find((a: { id: string }) => a.id === "firstSolve");
    }

    it("records First Solve when the first problem is checked off, and reports it new only once", async () => {
      const checkOff = await send("PUT", "/api/interview-prep/solved/two-integer-sum");

      expect(await firstSolve(checkOff)).toMatchObject({ earnedAt: "2026-11-25T12:00:00.000Z", isNew: true });
      expect(await readDataFile("achievements.json")).toEqual({
        schemaVersion: 3,
        achievements: [{ id: "firstSolve", earnedAt: "2026-11-25T12:00:00.000Z" }],
      });

      now = new Date("2026-11-26T08:00:00Z");
      const reload = await fetch(`${baseUrl}/api/evaluation`);
      expect(await firstSolve(reload)).toMatchObject({ earnedAt: "2026-11-25T12:00:00.000Z", isNew: false });
    });

    it("keeps First Solve after the problem is unchecked", async () => {
      await send("PUT", "/api/interview-prep/solved/two-integer-sum");

      const uncheck = await send("DELETE", "/api/interview-prep/solved/two-integer-sum");

      expect(await firstSolve(uncheck)).toMatchObject({ earnedAt: "2026-11-25T12:00:00.000Z", isNew: false });
    });

    it("records an Achievement once, even when it's earned by requests arriving at the same time", async () => {
      await writeFile(
        join(repoDir, "data", "interview-prep.json"),
        JSON.stringify({ schemaVersion: 2, solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-24T09:00:00.000Z" }] }),
      );

      await Promise.all([1, 2, 3].map(() => fetch(`${baseUrl}/api/evaluation`)));

      expect((await readDataFile("achievements.json")).achievements).toEqual([
        { id: "firstSolve", earnedAt: "2026-11-25T12:00:00.000Z" },
      ]);
    });

    it("creates achievements.json in a job-hunt repo made before it existed", async () => {
      await rm(join(repoDir, "data", "achievements.json"));

      const response = await fetch(`${baseUrl}/api/evaluation`);

      expect(response.status).toBe(200);
      expect(await readDataFile("achievements.json")).toEqual({ schemaVersion: 3, achievements: [] });
    });
  });

  /** Sets the job-hunt repo's time zone, so the fixed `now` falls on a known date. */
  async function setTimeZone(timeZone: string) {
    const path = join(repoDir, "data", "settings.json");
    const settings = JSON.parse(await readFile(path, "utf8"));
    await writeFile(path, JSON.stringify({ ...settings, timeZone }));
  }

  async function interviewPrepSummary() {
    const evaluation = await (await fetch(`${baseUrl}/api/evaluation`)).json();
    return evaluation.tracks.find((t: { track: string }) => t.track === "interviewPrep");
  }

  it("starts the first Commitment in the current Period, and progress counts toward it", async () => {
    await setTimeZone("UTC");
    const response = await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    expect(response.status).toBe(200);
    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
    ]);

    await send("PUT", "/api/interview-prep/solved/two-integer-sum");
    expect((await interviewPrepSummary()).progress).toMatchObject({ done: 1, target: 5, status: "inProgress" });
  });

  it("saves a Commitment change to take effect from the next Period", async () => {
    await setTimeZone("UTC");
    await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    await send("PUT", "/api/commitments/interviewPrep", { target: 3 });

    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
      { track: "interviewPrep", target: 3, period: "week", startsOn: "2026-11-30" },
    ]);
    // This week is still measured against 5.
    expect((await interviewPrepSummary()).progress).toMatchObject({ target: 5 });
  });

  it("replaces a change that hasn't taken effect yet, and drops it when set back", async () => {
    await setTimeZone("UTC");
    await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    await send("PUT", "/api/commitments/interviewPrep", { target: 3 });
    await send("PUT", "/api/commitments/interviewPrep", { target: 4 });
    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
      { track: "interviewPrep", target: 4, period: "week", startsOn: "2026-11-30" },
    ]);

    await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
    ]);
  });

  it("starts a switch from weekly to monthly at the first month after this week ends", async () => {
    await setTimeZone("UTC");
    await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    // This week ends Sunday 29 November, so the first whole month after it is December.
    await send("PUT", "/api/commitments/interviewPrep", { target: 12, period: "month" });

    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
      { track: "interviewPrep", target: 12, period: "month", startsOn: "2026-12-01" },
    ]);
  });

  it("starts the Period in the user's time zone", async () => {
    // 25 Nov 12:00 UTC is already Thursday 26 Nov in Kiribati (UTC+14), still the week of 23 Nov.
    // A minute before Monday 30 Nov there, though, the next Period starts 30 Nov.
    await setTimeZone("Pacific/Kiritimati");
    now = new Date("2026-11-29T09:59:00Z"); // 23:59 Sunday 29 Nov in Kiribati
    await send("PUT", "/api/commitments/interviewPrep", { target: 5 });
    now = new Date("2026-11-29T10:00:00Z"); // 00:00 Monday 30 Nov in Kiribati
    await send("PUT", "/api/commitments/interviewPrep", { target: 3 });

    expect((await readDataFile("commitments.json")).commitments).toEqual([
      { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
      { track: "interviewPrep", target: 3, period: "week", startsOn: "2026-12-07" },
    ]);
  });

  it("rejects a Commitment Period that isn't a week or a month", async () => {
    const response = await send("PUT", "/api/commitments/interviewPrep", { target: 5, period: "day" });

    expect(response.status).toBe(400);
    expect((await readDataFile("commitments.json")).commitments).toEqual([]);
  });

  it("rejects a Commitment target that isn't a whole number of at least 1", async () => {
    for (const target of [0, -2, 2.5, "5", undefined]) {
      const response = await send("PUT", "/api/commitments/interviewPrep", { target });
      expect(response.status).toBe(400);
    }
    expect((await readDataFile("commitments.json")).commitments).toEqual([]);
  });

  it("rejects a monthly Project Commitment, since Push-days are counted per week", async () => {
    const response = await send("PUT", "/api/commitments/project", { target: 12, period: "month" });

    expect(response.status).toBe(400);
    expect((await readDataFile("commitments.json")).commitments).toEqual([]);
  });

  it("rejects a Project Commitment of more Push-days than a week has", async () => {
    expect((await send("PUT", "/api/commitments/project", { target: 8 })).status).toBe(400);
    expect((await send("PUT", "/api/commitments/project", { target: 7 })).status).toBe(200);
  });

  it("rejects a Commitment for an unknown Track", async () => {
    expect((await send("PUT", "/api/commitments/cooking", { target: 5 })).status).toBe(404);
    expect((await readDataFile("commitments.json")).commitments).toEqual([]);
  });

  describe("Events", () => {
    beforeEach(() => setTimeZone("UTC"));

    const tampaJs = {
      name: "Tampa JS Meetup",
      startsAt: "2026-11-26T18:30",
      location: "Embarc Collective, Tampa",
      url: "https://www.meetup.com/tampa-js/events/1",
    };

    it("adds an Event by hand, not going yet", async () => {
      const response = await send("POST", "/api/events", tampaJs);

      expect(response.status).toBe(200);
      const { events } = await readDataFile("events.json");
      expect(events).toEqual([{ id: expect.any(String), ...tampaJs, status: "notGoing", debrief: null }]);
      const evaluation = await response.json();
      expect(evaluation.events).toEqual([
        { ...events[0], calendarUrl: expect.stringContaining("calendar.google.com"), isPast: false, contactsMet: [] },
      ]);
    });

    it("saves a blank location and link as none", async () => {
      await send("POST", "/api/events", { ...tampaJs, location: " ", url: "" });

      expect((await readDataFile("events.json")).events[0]).toMatchObject({ location: null, url: null });
    });

    it("rejects an Event without a name or a real date and time, or with a link that isn't a web address, saving nothing", async () => {
      const response = await send("POST", "/api/events", { name: " ", startsAt: "2026-02-30T18:30", url: "javascript:alert(1)" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual([
        "Give the Event a name.",
        "Enter when the Event starts, with a date and a time.",
        "The Event's link must be a web address starting with http:// or https://.",
      ]);
      expect((await readDataFile("events.json")).events).toEqual([]);
    });

    /** Adds `tampaJs` (or the given Event) and returns its id. */
    async function addEvent(details = tampaJs): Promise<string> {
      const before = (await readDataFile("events.json")).events.length;
      await send("POST", "/api/events", details);
      return (await readDataFile("events.json")).events[before].id;
    }

    it("marks an Event going, and back to not going", async () => {
      const id = await addEvent();

      const going = await send("PUT", `/api/events/${id}/going`, { going: true });
      expect(going.status).toBe(200);
      expect((await readDataFile("events.json")).events[0].status).toBe("going");
      expect((await going.json()).events[0].status).toBe("going");

      await send("PUT", `/api/events/${id}/going`, { going: false });
      expect((await readDataFile("events.json")).events[0].status).toBe("notGoing");
    });

    it("can't stop going to an Event once its date has passed, so its Event Debrief can't be skipped", async () => {
      const id = await addEvent({ ...tampaJs, startsAt: "2026-11-24T18:30" });
      await send("PUT", `/api/events/${id}/going`, { going: true });

      const response = await send("PUT", `/api/events/${id}/going`, { going: false });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual([
        "This Event has passed, so it can't be changed to not going. Say whether you went in its Event Debrief.",
      ]);
      expect((await readDataFile("events.json")).events[0].status).toBe("going");
    });

    it("marks a past Event going, so one added afterwards can still be debriefed", async () => {
      const id = await addEvent({ ...tampaJs, startsAt: "2026-11-24T18:30" });

      const response = await send("PUT", `/api/events/${id}/going`, { going: true });

      expect(response.status).toBe(200);
      expect((await response.json()).pendingDebriefs.map((e: { id: string }) => e.id)).toEqual([id]);
    });

    it("can't mark an Event that doesn't exist as going", async () => {
      const response = await send("PUT", "/api/events/no-such-event/going", { going: true });

      expect(response.status).toBe(404);
    });

    it("rejects a going answer that isn't true or false", async () => {
      const id = await addEvent();

      const response = await send("PUT", `/api/events/${id}/going`, { going: "yes" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual(["Say whether you're going with true or false."]);
      expect((await readDataFile("events.json")).events[0].status).toBe("notGoing");
    });

    describe("Event Debrief", () => {
      // Server time is Wednesday 25 November, so this Event was yesterday.
      const yesterday = { ...tampaJs, startsAt: "2026-11-24T18:30" };
      const answers = { attended: true, peopleTalkedTo: 4, exchangedContactInfo: true, leadsOrOffers: false, notes: "Met a recruiter from Acme." };

      async function wentYesterday(): Promise<string> {
        const id = await addEvent(yesterday);
        await send("PUT", `/api/events/${id}/going`, { going: true });
        return id;
      }

      it("is pending after a going Event's date", async () => {
        const id = await wentYesterday();

        const evaluation = await (await fetch(`${baseUrl}/api/evaluation`)).json();
        expect(evaluation.pendingDebriefs.map((e: { id: string }) => e.id)).toEqual([id]);
      });

      it("saves the answers, ends the block, counts the Event toward the Networking Commitment and earns Showed Up", async () => {
        await send("PUT", "/api/commitments/networking", { target: 2, period: "month" });
        const id = await wentYesterday();

        const response = await send("PUT", `/api/events/${id}/debrief`, answers);

        expect(response.status).toBe(200);
        expect((await readDataFile("events.json")).events[0].debrief).toEqual({ ...answers, completedAt: "2026-11-25T12:00:00.000Z" });
        const evaluation = await response.json();
        expect(evaluation.pendingDebriefs).toEqual([]);
        const networking = evaluation.tracks.find((t: { track: string }) => t.track === "networking");
        expect(networking.progress).toMatchObject({ done: 1, target: 2 });
        expect(evaluation.achievements.find((a: { id: string }) => a.id === "showedUp")).toMatchObject({ isNew: true });
        expect((await readDataFile("achievements.json")).achievements.map((a: { id: string }) => a.id)).toEqual(["showedUp"]);
      });

      it("doesn't count an Event the job seeker didn't go to, and keeps no meeting details for it", async () => {
        await send("PUT", "/api/commitments/networking", { target: 2, period: "month" });
        const id = await wentYesterday();

        const response = await send("PUT", `/api/events/${id}/debrief`, { ...answers, attended: false, notes: "Got sick." });

        expect((await readDataFile("events.json")).events[0].debrief).toEqual({
          attended: false,
          peopleTalkedTo: 0,
          exchangedContactInfo: false,
          leadsOrOffers: false,
          notes: "Got sick.",
          completedAt: "2026-11-25T12:00:00.000Z",
        });
        const evaluation = await response.json();
        expect(evaluation.pendingDebriefs).toEqual([]);
        expect(evaluation.tracks.find((t: { track: string }) => t.track === "networking").progress.done).toBe(0);
      });

      it("needs only whether they went: the other answers default to none", async () => {
        const id = await wentYesterday();

        const response = await send("PUT", `/api/events/${id}/debrief`, { attended: true });

        expect(response.status).toBe(200);
        expect((await readDataFile("events.json")).events[0].debrief).toEqual({
          attended: true,
          peopleTalkedTo: 0,
          exchangedContactInfo: false,
          leadsOrOffers: false,
          notes: "",
          completedAt: "2026-11-25T12:00:00.000Z",
        });
      });

      it("rejects answers that aren't filled in properly, saving nothing", async () => {
        const id = await wentYesterday();

        const response = await send("PUT", `/api/events/${id}/debrief`, {
          attended: "yes",
          peopleTalkedTo: -1,
          exchangedContactInfo: "no",
          leadsOrOffers: 1,
        });

        expect(response.status).toBe(400);
        expect((await response.json()).errors).toEqual([
          "Say whether you went to the Event.",
          "The number of people you talked to must be a whole number, 0 or more.",
          "Say whether you exchanged contact info with anyone with true or false.",
          "Say whether any leads or offers came out of it with true or false.",
        ]);
        expect((await readDataFile("events.json")).events[0].debrief).toBeNull();
      });

      it("can be edited after it's filled in", async () => {
        const id = await wentYesterday();
        await send("PUT", `/api/events/${id}/debrief`, answers);
        now = new Date("2026-11-26T08:00:00Z");

        const response = await send("PUT", `/api/events/${id}/debrief`, { ...answers, peopleTalkedTo: 6, notes: "And an engineer." });

        expect(response.status).toBe(200);
        expect((await readDataFile("events.json")).events[0].debrief).toEqual({
          ...answers,
          peopleTalkedTo: 6,
          notes: "And an engineer.",
          completedAt: "2026-11-26T08:00:00.000Z",
        });
      });

      it("can't change whether they went once it's saved, either way", async () => {
        const went = await wentYesterday();
        const skipped = await wentYesterday();
        await send("PUT", `/api/events/${went}/debrief`, answers);
        await send("PUT", `/api/events/${skipped}/debrief`, { attended: false });

        for (const [id, attended] of [[went, false], [skipped, true]] as const) {
          const response = await send("PUT", `/api/events/${id}/debrief`, { attended });
          expect(response.status).toBe(400);
          expect((await response.json()).errors).toEqual(["You've already said whether you went to this Event, and that can't change."]);
        }
        const saved = (await readDataFile("events.json")).events.map((e: { debrief: { attended: boolean } }) => e.debrief.attended);
        expect(saved).toEqual([true, false]);
      });

      describe("Contacts met there", () => {
        const ada = { name: "Ada Lovelace", email: "ada@example.com" };
        const grace = { name: "Grace Hopper", linkedIn: "https://www.linkedin.com/in/grace", notes: "Hiring in Q1." };

        async function contacts() {
          return (await readDataFile("contacts.json")).contacts;
        }

        it("adds the people met as Contacts, met at the Event, and notes that contact info was exchanged", async () => {
          const id = await wentYesterday();

          const response = await send("PUT", `/api/events/${id}/debrief`, { attended: true, contacts: [ada, grace] });

          expect(response.status).toBe(200);
          expect(await contacts()).toEqual([
            {
              id: expect.any(String),
              name: "Ada Lovelace",
              email: "ada@example.com",
              linkedIn: null,
              phone: null,
              website: null,
              whereMet: "Tampa JS Meetup",
              notes: "",
              eventId: id,
              reachedOut: false,
            },
            {
              id: expect.any(String),
              name: "Grace Hopper",
              email: null,
              linkedIn: "https://www.linkedin.com/in/grace",
              phone: null,
              website: null,
              whereMet: "Tampa JS Meetup",
              notes: "Hiring in Q1.",
              eventId: id,
              reachedOut: false,
            },
          ]);
          expect((await readDataFile("events.json")).events[0].debrief.exchangedContactInfo).toBe(true);
          const evaluation = await response.json();
          expect(evaluation.events[0].contactsMet.map((c: { name: string }) => c.name)).toEqual(["Ada Lovelace", "Grace Hopper"]);
          expect(evaluation.achievements.find((a: { id: string }) => a.id === "helloWorld")).toMatchObject({ isNew: true });
        });

        it("edits, adds and removes the people met when the Debrief is edited", async () => {
          const id = await wentYesterday();
          await send("PUT", `/api/events/${id}/debrief`, { attended: true, contacts: [ada, grace] });
          const [savedAda, savedGrace] = await contacts();
          await send("PUT", `/api/contacts/${savedAda.id}/reached-out`, { reachedOut: true });

          const response = await send("PUT", `/api/events/${id}/debrief`, {
            attended: true,
            contacts: [{ id: savedAda.id, name: "Ada King", phone: "(813) 555-0100" }, { name: "Linus", website: "https://linus.dev" }],
          });

          expect(response.status).toBe(200);
          const after = await contacts();
          expect(after.map((c: { name: string }) => c.name)).toEqual(["Ada King", "Linus"]);
          // Fields left out keep their saved values.
          expect(after[0]).toMatchObject({ id: savedAda.id, email: "ada@example.com", phone: "(813) 555-0100", reachedOut: true });
          expect(after.some((c: { id: string }) => c.id === savedGrace.id)).toBe(false);
        });

        it("keeps the people met as they are when the Debrief is edited without them", async () => {
          const id = await wentYesterday();
          await send("PUT", `/api/events/${id}/debrief`, { attended: true, contacts: [ada] });
          const before = await contacts();

          await send("PUT", `/api/events/${id}/debrief`, { attended: true, notes: "Edited." });

          expect(await contacts()).toEqual(before);
        });

        it("can't edit a Contact met somewhere else", async () => {
          await send("POST", "/api/contacts", ada);
          const [byHand] = await contacts();
          const id = await wentYesterday();

          const response = await send("PUT", `/api/events/${id}/debrief`, { attended: true, contacts: [{ ...ada, id: byHand.id }] });

          expect(response.status).toBe(400);
          expect((await response.json()).errors).toEqual(["Person 1: That Contact isn't one you met at this Event."]);
        });

        it("rejects people met at an Event the job seeker says they didn't go to", async () => {
          const id = await wentYesterday();

          const response = await send("PUT", `/api/events/${id}/debrief`, { attended: false, contacts: [ada] });

          expect(response.status).toBe(400);
          expect((await response.json()).errors).toEqual(["You met people at this Event, so you went to it."]);
          expect(await contacts()).toEqual([]);
          expect((await readDataFile("events.json")).events[0].debrief).toBeNull();
        });

        it("rejects the Debrief if a Contact isn't filled in properly, saving neither", async () => {
          const id = await wentYesterday();

          const response = await send("PUT", `/api/events/${id}/debrief`, { attended: true, contacts: [ada, { name: "" }] });

          expect(response.status).toBe(400);
          expect((await response.json()).errors).toEqual([
            "Person 2: Give the Contact a name.",
            "Person 2: Add an email, LinkedIn, phone number or website, so you can reach them.",
          ]);
          expect(await contacts()).toEqual([]);
          expect((await readDataFile("events.json")).events[0].debrief).toBeNull();
        });

        it("rejects people met that aren't sent as a list", async () => {
          const id = await wentYesterday();

          const response = await send("PUT", `/api/events/${id}/debrief`, { attended: true, contacts: "Ada" });

          expect(response.status).toBe(400);
          expect((await response.json()).errors).toEqual(["Send the people you met as a list."]);
        });
      });

      it("can't be filled in for an Event they weren't going to, or one that hasn't happened yet", async () => {
        const notGoing = await addEvent(yesterday);
        const upcoming = await addEvent(tampaJs);
        await send("PUT", `/api/events/${upcoming}/going`, { going: true });

        for (const id of [notGoing, upcoming]) {
          const response = await send("PUT", `/api/events/${id}/debrief`, answers);
          expect(response.status).toBe(409);
        }
        const debriefs = (await readDataFile("events.json")).events.map((e: { debrief: unknown }) => e.debrief);
        expect(debriefs).toEqual([null, null]);
      });
    });
  });

  describe("Contacts", () => {
    const ada = { name: "Ada Lovelace", email: "ada@example.com", linkedIn: "", whereMet: "Coffee shop on 7th", notes: "Rust meetup organiser." };

    it("adds a Contact by hand, who hasn't reached out yet, and earns Hello, World", async () => {
      const response = await send("POST", "/api/contacts", ada);

      expect(response.status).toBe(200);
      const { contacts } = await readDataFile("contacts.json");
      expect(contacts).toEqual([
        {
          id: expect.any(String),
          name: "Ada Lovelace",
          email: "ada@example.com",
          linkedIn: null,
          phone: null,
          website: null,
          whereMet: "Coffee shop on 7th",
          notes: "Rust meetup organiser.",
          eventId: null,
          reachedOut: false,
        },
      ]);
      const evaluation = await response.json();
      expect(evaluation.contacts).toEqual([{ ...contacts[0], applicationsLedTo: [] }]);
      expect(evaluation.achievements.find((a: { id: string }) => a.id === "helloWorld")).toMatchObject({ isNew: true });
    });

    it("takes any one of an email, LinkedIn, phone number or website as a way to reach them", async () => {
      const ways = [
        { email: "grace@example.com" },
        { linkedIn: "https://www.linkedin.com/in/grace" },
        { phone: "+1 (813) 555-0100" },
        { website: "https://grace.dev" },
      ];
      for (const way of ways) {
        expect((await send("POST", "/api/contacts", { name: "Grace", ...way })).status).toBe(200);
      }

      const saved = (await readDataFile("contacts.json")).contacts;
      expect(saved.map((c: object) => Object.entries(c).filter(([k, v]) => ["email", "linkedIn", "phone", "website"].includes(k) && v))).toEqual(
        ways.map((way) => Object.entries(way)),
      );
    });

    it("rejects a Contact without a name or any way to reach them, saving nothing", async () => {
      const response = await send("POST", "/api/contacts", { name: " ", email: "", linkedIn: "", phone: " ", website: "" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual([
        "Give the Contact a name.",
        "Add an email, LinkedIn, phone number or website, so you can reach them.",
      ]);
      expect((await readDataFile("contacts.json")).contacts).toEqual([]);
    });

    it("rejects ways to reach them that don't look right", async () => {
      const response = await send("POST", "/api/contacts", {
        name: "Ada",
        email: "ada at example",
        linkedIn: "linkedin.com/in/ada",
        phone: "call me",
        website: "ada.dev",
      });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual([
        "The email address doesn't look right.",
        "The LinkedIn link must be a web address starting with http:// or https://.",
        "The phone number doesn't look right.",
        "The website must be a web address starting with http:// or https://.",
      ]);
    });

    /** Adds `ada` (or the given Contact) by hand and returns its id. */
    async function addContact(details: object = ada): Promise<string> {
      const before = (await readDataFile("contacts.json")).contacts.length;
      await send("POST", "/api/contacts", details);
      return (await readDataFile("contacts.json")).contacts[before].id;
    }

    it("edits a Contact's details, keeping whether they've reached out", async () => {
      const id = await addContact();
      await send("PUT", `/api/contacts/${id}/reached-out`, { reachedOut: true });

      const response = await send("PUT", `/api/contacts/${id}`, {
        name: "Ada King",
        phone: "813-555-0100",
        whereMet: "Tampa JS Meetup",
        notes: "",
      });

      expect(response.status).toBe(200);
      expect((await readDataFile("contacts.json")).contacts).toEqual([
        {
          id,
          name: "Ada King",
          email: null,
          linkedIn: null,
          phone: "813-555-0100",
          website: null,
          whereMet: "Tampa JS Meetup",
          notes: "",
          eventId: null,
          reachedOut: true,
        },
      ]);
    });

    it("rejects an edit that leaves no way to reach them, keeping the Contact as it was", async () => {
      const id = await addContact();
      const before = await readDataFile("contacts.json");

      const response = await send("PUT", `/api/contacts/${id}`, { ...ada, email: "" });

      expect(response.status).toBe(400);
      expect(await readDataFile("contacts.json")).toEqual(before);
    });

    it("checks and unchecks reached out, earning They Wrote Back the first time", async () => {
      const id = await addContact();

      const checked = await send("PUT", `/api/contacts/${id}/reached-out`, { reachedOut: true });
      expect(checked.status).toBe(200);
      expect((await readDataFile("contacts.json")).contacts[0].reachedOut).toBe(true);
      expect((await checked.json()).achievements.find((a: { id: string }) => a.id === "theyWroteBack")).toMatchObject({ isNew: true });

      await send("PUT", `/api/contacts/${id}/reached-out`, { reachedOut: false });
      expect((await readDataFile("contacts.json")).contacts[0].reachedOut).toBe(false);
    });

    it("rejects a reached out answer that isn't true or false", async () => {
      const id = await addContact();

      const response = await send("PUT", `/api/contacts/${id}/reached-out`, { reachedOut: "yes" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual(["Say whether they've reached out with true or false."]);
    });

    it("deletes a Contact, keeping Conversations with them but unlinked", async () => {
      await setTimeZone("UTC");
      const id = await addContact();
      const other = await addContact({ name: "Grace", email: "grace@example.com" });
      await send("POST", "/api/conversations", { contactId: id, date: "2026-11-24" });

      const response = await send("DELETE", `/api/contacts/${id}`);

      expect(response.status).toBe(200);
      expect((await readDataFile("contacts.json")).contacts.map((c: { id: string }) => c.id)).toEqual([other]);
      expect((await readDataFile("conversations.json")).conversations[0]).toMatchObject({ who: "Ada Lovelace", contactId: null });
    });

    it("deletes a Contact, clearing the Referral of any Application they led to", async () => {
      const id = await addContact();
      await send("POST", "/api/job-leads", { company: "Acme", role: "Junior Developer" });
      const [lead] = (await readDataFile("job-leads.json")).jobLeads;
      await send("POST", `/api/job-leads/${lead.id}/apply`);
      const [application] = (await readDataFile("applications.json")).applications;
      await send("PUT", `/api/applications/${application.id}/referral`, { contactId: id });

      await send("DELETE", `/api/contacts/${id}`);

      expect((await readDataFile("applications.json")).applications[0].referralContactId).toBeNull();
    });

    it("can't change or delete a Contact that doesn't exist", async () => {
      expect((await send("PUT", "/api/contacts/no-such-contact", ada)).status).toBe(404);
      expect((await send("PUT", "/api/contacts/no-such-contact/reached-out", { reachedOut: true })).status).toBe(404);
      expect((await send("DELETE", "/api/contacts/no-such-contact")).status).toBe(404);
    });
  });

  describe("Conversations", () => {
    beforeEach(() => setTimeZone("UTC"));

    it("logs a Conversation, counts it toward the Networking Commitment and earns In The Wild", async () => {
      await send("PUT", "/api/commitments/networking", { target: 2, period: "week" });

      const response = await send("POST", "/api/conversations", {
        who: " Grace Hopper ",
        date: "2026-11-24",
        notes: "Coffee. She'll intro me to her team lead.",
      });

      expect(response.status).toBe(200);
      const { conversations } = await readDataFile("conversations.json");
      expect(conversations).toEqual([
        {
          id: expect.any(String),
          who: "Grace Hopper",
          date: "2026-11-24",
          notes: "Coffee. She'll intro me to her team lead.",
          contactId: null,
        },
      ]);
      const evaluation = await response.json();
      expect(evaluation.conversations).toEqual(conversations);
      expect(evaluation.tracks.find((t: { track: string }) => t.track === "networking").progress).toMatchObject({ done: 1, target: 2 });
      expect(evaluation.achievements.find((a: { id: string }) => a.id === "inTheWild")).toMatchObject({ isNew: true });
    });

    it("links a Conversation to a Contact, taking their name", async () => {
      await send("POST", "/api/contacts", { name: "Ada Lovelace", email: "ada@example.com" });
      const [ada] = (await readDataFile("contacts.json")).contacts;

      const response = await send("POST", "/api/conversations", { contactId: ada.id, date: "2026-11-25" });

      expect(response.status).toBe(200);
      expect((await readDataFile("conversations.json")).conversations[0]).toMatchObject({ who: "Ada Lovelace", contactId: ada.id, notes: "" });
    });

    it("adds a new Contact with the Conversation and links them", async () => {
      const response = await send("POST", "/api/conversations", {
        newContact: { name: "Linus", phone: "813 555 0100", whereMet: "Coffee shop" },
        date: "2026-11-25",
      });

      expect(response.status).toBe(200);
      const [linus] = (await readDataFile("contacts.json")).contacts;
      expect(linus).toMatchObject({ name: "Linus", phone: "813 555 0100", whereMet: "Coffee shop", eventId: null });
      expect((await readDataFile("conversations.json")).conversations[0]).toMatchObject({ who: "Linus", contactId: linus.id });
    });

    it("rejects a new Contact that isn't filled in properly, saving neither", async () => {
      const response = await send("POST", "/api/conversations", { newContact: { name: "Linus" }, date: "2026-11-25" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual(["Add an email, LinkedIn, phone number or website, so you can reach them."]);
      expect((await readDataFile("contacts.json")).contacts).toEqual([]);
      expect((await readDataFile("conversations.json")).conversations).toEqual([]);
    });

    it("rejects a Conversation without a who or a real date, saving nothing", async () => {
      const response = await send("POST", "/api/conversations", { who: " ", date: "2026-02-30" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual(["Say who the Conversation was with.", "Enter the date of the Conversation."]);
      expect((await readDataFile("conversations.json")).conversations).toEqual([]);
    });

    it("rejects a Contact that doesn't exist", async () => {
      const response = await send("POST", "/api/conversations", { contactId: "no-such-contact", date: "2026-11-25" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual(["That Contact doesn't exist. It may have been removed."]);
    });

    it("rejects a Conversation dated after today in the job seeker's time zone", async () => {
      await setTimeZone("America/New_York");
      // 23:00 on 24 November in New York, though it's already the 25th in UTC.
      now = new Date("2026-11-25T04:00:00Z");

      const tomorrow = await send("POST", "/api/conversations", { who: "Grace", date: "2026-11-25" });
      expect(tomorrow.status).toBe(400);
      expect((await tomorrow.json()).errors).toEqual(["Log a Conversation once it has happened, not before."]);

      const today = await send("POST", "/api/conversations", { who: "Grace", date: "2026-11-24" });
      expect(today.status).toBe(200);
    });
  });

  describe("onboarding", () => {
    beforeEach(() => setTimeZone("UTC"));

    const form = {
      projectRepo: "https://github.com/prettyrad-wav/fair-schedule",
      githubToken: "github_pat_abc123",
      milestones: { mvp: "2099-01-31", firstUser: "2099-03-15", pivotCheckpoint: "2099-11-23" },
      commitments: [
        { track: "project", target: 4, period: "week" },
        { track: "networking", target: 2, period: "month" },
        { track: "application", target: 7, period: "week" },
        { track: "interviewPrep", target: 5, period: "week" },
      ],
      location: { place: "Tampa, FL", searchRadiusMiles: 25, remotePreference: "any" },
    };

    it("is shown on first launch", async () => {
      const evaluation = await (await fetch(`${baseUrl}/api/evaluation`)).json();

      expect(evaluation.onboarded).toBe(false);
    });

    it("completes onboarding, saving each answer to its data file and the token to .env", async () => {
      const response = await send("POST", "/api/onboarding", form);

      expect(response.status).toBe(200);
      expect(await readDataFile("settings.json")).toEqual({
        schemaVersion: 3,
        timeZone: "UTC",
        onboardedAt: "2026-11-25T12:00:00.000Z",
        projectRepo: { owner: "prettyrad-wav", name: "fair-schedule" },
        location: { place: "Tampa, FL", searchRadiusMiles: 25, remotePreference: "any" },
      });
      expect(await readDataFile("milestones.json")).toEqual({
        schemaVersion: 3,
        milestones: [
          { kind: "mvp", targetDate: "2099-01-31" },
          { kind: "firstUser", targetDate: "2099-03-15" },
          { kind: "pivotCheckpoint", targetDate: "2099-11-23" },
        ],
      });
      // Each Commitment starts in the current Period: this week, or this month for Networking.
      const commitments = [
        { track: "project", target: 4, period: "week", startsOn: "2026-11-23" },
        { track: "networking", target: 2, period: "month", startsOn: "2026-11-01" },
        { track: "application", target: 7, period: "week", startsOn: "2026-11-23" },
        { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
      ];
      expect(await readDataFile("commitments.json")).toEqual({ schemaVersion: 3, commitments });

      // The token stays out of data/, which gets pushed to GitHub, and goes in the git-ignored .env.
      expect(await readFile(join(repoDir, ".env"), "utf8")).toBe("GITHUB_TOKEN=github_pat_abc123\n");
      expect(await readFile(join(repoDir, ".gitignore"), "utf8")).toMatch(/^\.env$/m);
      for (const name of ["settings.json", "milestones.json", "commitments.json"]) {
        expect(await readFile(join(repoDir, "data", name), "utf8")).not.toContain("github_pat");
      }

      // The answer is the fresh Evaluation: onboarding no longer blocks the dashboard.
      const evaluation = await response.json();
      expect(evaluation.onboarded).toBe(true);
      expect(evaluation.tracks.map((t: { commitment: unknown }) => t.commitment)).toEqual(commitments);
    });

    describe("the Project Track's Push-days", () => {
      function projectTrack(evaluation: { tracks: { track: string }[] }) {
        return evaluation.tracks.find((t) => t.track === "project");
      }

      it("reads them from the linked repo with the token, from the start of the Project Commitment", async () => {
        readPushDays = async () => ["2026-11-23", "2026-11-25"];

        const response = await send("POST", "/api/onboarding", form);

        expect(pushDaysRequests.at(-1)).toEqual({
          repo: { owner: "prettyrad-wav", name: "fair-schedule" },
          token: "github_pat_abc123",
          timeZone: "UTC",
          since: "2026-11-23",
        });
        const evaluation = await response.json();
        expect(projectTrack(evaluation)).toMatchObject({ progress: { done: 2, target: 4 } });
        expect(evaluation.pushDaysProblem).toBeNull();
        expect((await readDataFile("achievements.json")).achievements).toEqual([
          { id: "firstPush", earnedAt: "2026-11-25T12:00:00.000Z" },
        ]);
      });

      it("asks for a project repo when none is linked, without calling GitHub", async () => {
        const evaluation = await (await send("POST", "/api/onboarding", { ...form, projectRepo: null })).json();

        expect(pushDaysRequests).toEqual([]);
        expect(evaluation.pushDaysProblem).toBe("Link your project repo in Settings to count your Push-days.");
        expect(projectTrack(evaluation)).toMatchObject({ progress: null, streak: null });
      });

      it("shows GitHub's problem instead of failing the dashboard", async () => {
        readPushDays = async () => {
          throw new PushDaysError("GitHub didn't accept your token. It may have expired: replace it in Settings.");
        };

        const response = await send("POST", "/api/onboarding", form);

        expect(response.status).toBe(200);
        const evaluation = await response.json();
        expect(evaluation.pushDaysProblem).toBe("GitHub didn't accept your token. It may have expired: replace it in Settings.");
        expect(projectTrack(evaluation)).toMatchObject({ progress: null, streak: null });
      });
    });

    it("works without a project, a token or a Pivot Checkpoint", async () => {
      const response = await send("POST", "/api/onboarding", {
        ...form,
        projectRepo: "",
        githubToken: "",
        milestones: { ...form.milestones, pivotCheckpoint: null },
      });

      expect(response.status).toBe(200);
      expect((await readDataFile("settings.json")).projectRepo).toBeNull();
      expect((await readDataFile("milestones.json")).milestones.map((m: { kind: string }) => m.kind)).toEqual([
        "mvp",
        "firstUser",
      ]);
      expect(existsSync(join(repoDir, ".env"))).toBe(false);
    });

    it("replaces an earlier token in .env and keeps the file's other lines", async () => {
      await writeFile(join(repoDir, ".env"), "OTHER=1\nGITHUB_TOKEN=old\n");

      await send("POST", "/api/onboarding", form);

      expect(await readFile(join(repoDir, ".env"), "utf8")).toBe("OTHER=1\nGITHUB_TOKEN=github_pat_abc123\n");
    });

    it("rejects an invalid form with every problem, saving nothing", async () => {
      const response = await send("POST", "/api/onboarding", { ...form, projectRepo: "nope", location: {} });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toHaveLength(4);
      expect((await readDataFile("settings.json")).onboardedAt).toBeUndefined();
      expect((await readDataFile("commitments.json")).commitments).toEqual([]);
      expect(existsSync(join(repoDir, ".env"))).toBe(false);
    });

    it("can't be run again once it's done", async () => {
      await send("POST", "/api/onboarding", form);

      const response = await send("POST", "/api/onboarding", { ...form, location: { ...form.location, place: "Miami, FL" } });

      expect(response.status).toBe(409);
      expect((await readDataFile("settings.json")).location.place).toBe("Tampa, FL");
    });

    it("keeps a Commitment set before onboarding existed, and changes to it wait for the next Period", async () => {
      // A job hunt started in Slice 1 already has an Interview Prep Commitment this week.
      await send("PUT", "/api/commitments/interviewPrep", { target: 5 });

      await send("POST", "/api/onboarding", {
        ...form,
        commitments: [...form.commitments.slice(0, 3), { track: "interviewPrep", target: 3, period: "week" }],
      });

      const interviewPrep = (await readDataFile("commitments.json")).commitments.filter(
        (c: { track: string }) => c.track === "interviewPrep",
      );
      expect(interviewPrep).toEqual([
        { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
        { track: "interviewPrep", target: 3, period: "week", startsOn: "2026-11-30" },
      ]);
    });
  });

  describe("settings", () => {
    const form = {
      projectRepo: "prettyrad-wav/fair-schedule",
      githubToken: "github_pat_abc123",
      milestones: { mvp: "2099-01-31", firstUser: "2099-03-15", pivotCheckpoint: null },
      commitments: [
        { track: "project", target: 4, period: "week" },
        { track: "networking", target: 2, period: "month" },
        { track: "application", target: 7, period: "week" },
        { track: "interviewPrep", target: 5, period: "week" },
      ],
      location: { place: "Tampa, FL", searchRadiusMiles: 25, remotePreference: "any" },
    };

    beforeEach(async () => {
      await send("POST", "/api/onboarding", form);
    });

    it("changes the location, search radius and remote preference", async () => {
      const location = { place: "Miami, FL", searchRadiusMiles: 50, remotePreference: "remote" };

      const response = await send("PUT", "/api/settings/location", location);

      expect(response.status).toBe(200);
      expect((await readDataFile("settings.json")).location).toEqual(location);
      expect((await response.json()).location).toEqual(location);
    });

    it("rejects a location with onboarding's checks, saving nothing", async () => {
      const response = await send("PUT", "/api/settings/location", { place: " ", searchRadiusMiles: 0 });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual([
        "Enter your city or area.",
        "The search radius must be a whole number of miles from 1 to 500.",
        "Choose a remote preference.",
      ]);
      expect((await readDataFile("settings.json")).location).toEqual(form.location);
    });

    it("links a different project repo from a pasted GitHub URL", async () => {
      const response = await send("PUT", "/api/settings/project-repo", {
        projectRepo: "https://github.com/prettyrad-wav/tide-tables.git",
      });

      expect(response.status).toBe(200);
      const projectRepo = { owner: "prettyrad-wav", name: "tide-tables" };
      expect((await readDataFile("settings.json")).projectRepo).toEqual(projectRepo);
      expect((await response.json()).projectRepo).toEqual(projectRepo);
    });

    it("rejects a project repo with onboarding's checks, keeping the linked one", async () => {
      for (const projectRepo of ["not a repo", ""]) {
        const response = await send("PUT", "/api/settings/project-repo", { projectRepo });
        expect(response.status).toBe(400);
      }
      expect((await readDataFile("settings.json")).projectRepo).toEqual({ owner: "prettyrad-wav", name: "fair-schedule" });
    });

    it("unlinks the project repo", async () => {
      const response = await send("DELETE", "/api/settings/project-repo");

      expect(response.status).toBe(200);
      expect((await readDataFile("settings.json")).projectRepo).toBeNull();
      expect((await response.json()).projectRepo).toBeNull();
    });

    it("replaces the GitHub token in .env, and never sends it back in full", async () => {
      const response = await send("PUT", "/api/settings/github-token", { githubToken: " github_pat_new789xyz " });

      expect(response.status).toBe(200);
      expect(await readFile(join(repoDir, ".env"), "utf8")).toBe("GITHUB_TOKEN=github_pat_new789xyz\n");
      const body = await response.text();
      expect(body).not.toContain("github_pat");
      expect(JSON.parse(body).githubToken).toEqual({ endsWith: "9xyz" });
    });

    it("rejects a token with onboarding's checks, keeping the saved one", async () => {
      for (const githubToken of ["two words", ""]) {
        const response = await send("PUT", "/api/settings/github-token", { githubToken });
        expect(response.status).toBe(400);
      }
      expect(await readFile(join(repoDir, ".env"), "utf8")).toBe("GITHUB_TOKEN=github_pat_abc123\n");
    });

    it("removes the GitHub token, keeping .env's other lines", async () => {
      await writeFile(join(repoDir, ".env"), "OTHER=1\nGITHUB_TOKEN=github_pat_abc123\n");

      const response = await send("DELETE", "/api/settings/github-token");

      expect(response.status).toBe(200);
      expect(await readFile(join(repoDir, ".env"), "utf8")).toBe("OTHER=1\n");
      expect((await response.json()).githubToken).toBeNull();
    });

    it("deletes .env when the token was all it held", async () => {
      await send("DELETE", "/api/settings/github-token");

      expect(existsSync(join(repoDir, ".env"))).toBe(false);
    });

    it("shows the current settings with the token hidden", async () => {
      const response = await fetch(`${baseUrl}/api/settings`);

      expect(response.status).toBe(200);
      // "github_pat_abc123" is 17 characters: long enough to show its last 4.
      expect(await response.json()).toEqual({
        projectRepo: { owner: "prettyrad-wav", name: "fair-schedule" },
        githubToken: { endsWith: "c123" },
        location: form.location,
      });
    });
  });

  it("can't change settings before onboarding is done", async () => {
    const response = await send("PUT", "/api/settings/location", {
      place: "Miami, FL",
      searchRadiusMiles: 50,
      remotePreference: "remote",
    });

    expect(response.status).toBe(409);
    expect((await readDataFile("settings.json")).location).toBeUndefined();
  });

  describe("Milestone check-ins", () => {
    // Saved as onboarding (before check-ins existed) saved them: just a kind and a date.
    beforeEach(async () => {
      await setTimeZone("UTC");
      await writeFile(
        join(repoDir, "data", "milestones.json"),
        JSON.stringify({
          schemaVersion: 2,
          milestones: [
            { kind: "mvp", targetDate: "2026-11-25" },
            { kind: "firstUser", targetDate: "2027-01-15" },
          ],
        }),
      );
    });

    async function milestonesFile() {
      return (await readDataFile("milestones.json")).milestones;
    }

    it("marks a due Milestone hit, saving the day and earning its Achievements", async () => {
      const response = await send("PUT", "/api/milestones/mvp/hit");

      expect(response.status).toBe(200);
      expect((await milestonesFile())[0]).toEqual({ kind: "mvp", targetDate: "2026-11-25", hitOn: "2026-11-25" });
      const evaluation = await response.json();
      expect(evaluation.milestones[0]).toMatchObject({ hitOn: "2026-11-25", due: false });
      expect(evaluation.achievements.filter((a: { isNew: boolean }) => a.isNew).map((a: { id: string }) => a.id)).toEqual([
        "mvpShipped",
        "rightOnTime",
      ]);
      expect((await readDataFile("achievements.json")).achievements.map((a: { id: string }) => a.id)).toEqual([
        "mvpShipped",
        "rightOnTime",
      ]);
    });

    it("keeps the first hit date when a Milestone is marked hit twice", async () => {
      await send("PUT", "/api/milestones/mvp/hit");
      now = new Date("2026-11-27T12:00:00Z");

      const response = await send("PUT", "/api/milestones/mvp/hit");

      expect(response.status).toBe(409);
      expect((await milestonesFile())[0].hitOn).toBe("2026-11-25");
    });

    it("reschedules a Milestone with a note, appending to its date history", async () => {
      const first = await send("POST", "/api/milestones/mvp/reschedules", { date: "2026-12-20", note: "  Auth took longer  " });
      now = new Date("2026-12-20T12:00:00Z");
      await send("POST", "/api/milestones/mvp/reschedules", { date: "2027-01-05" });

      expect(first.status).toBe(200);
      expect((await milestonesFile())[0]).toEqual({
        kind: "mvp",
        targetDate: "2026-11-25",
        reschedules: [
          { date: "2026-12-20", note: "Auth took longer", rescheduledOn: "2026-11-25" },
          { date: "2027-01-05", note: null, rescheduledOn: "2026-12-20" },
        ],
      });
    });

    it("won't reschedule a Milestone that isn't due yet", async () => {
      const response = await send("POST", "/api/milestones/firstUser/reschedules", { date: "2027-02-01" });

      expect(response.status).toBe(409);
      expect((await milestonesFile())[1]).toEqual({ kind: "firstUser", targetDate: "2027-01-15" });
    });

    it("marks an MVP or First User Milestone hit early, before it's due", async () => {
      const response = await send("PUT", "/api/milestones/firstUser/hit");

      expect(response.status).toBe(200);
      expect((await milestonesFile())[1].hitOn).toBe("2026-11-25");
    });

    it("won't mark the Pivot Checkpoint reached before its date", async () => {
      const milestones = [...(await milestonesFile()), { kind: "pivotCheckpoint", targetDate: "2027-06-01" }];
      await writeFile(join(repoDir, "data", "milestones.json"), JSON.stringify({ schemaVersion: 2, milestones }));

      const early = await send("PUT", "/api/milestones/pivotCheckpoint/hit");
      now = new Date("2027-06-01T12:00:00Z");
      const onTheDay = await send("PUT", "/api/milestones/pivotCheckpoint/hit");

      expect(early.status).toBe(409);
      expect(onTheDay.status).toBe(200);
      expect((await milestonesFile())[2].hitOn).toBe("2027-06-01");
    });

    it("earns Comeback for hitting a rescheduled Milestone", async () => {
      await send("POST", "/api/milestones/mvp/reschedules", { date: "2026-12-01" });
      now = new Date("2026-12-01T12:00:00Z");

      const evaluation = await (await send("PUT", "/api/milestones/mvp/hit")).json();

      const earned = evaluation.achievements.filter((a: { earnedAt: string | null }) => a.earnedAt).map((a: { id: string }) => a.id);
      expect(earned).toEqual(["mvpShipped", "comeback"]);
    });

    it("rejects a reschedule to today or earlier, or to a date that isn't real", async () => {
      for (const date of ["2026-11-25", "2026-11-01", "2027-02-30", "soon", undefined]) {
        const response = await send("POST", "/api/milestones/mvp/reschedules", { date });
        expect(response.status).toBe(400);
        expect((await response.json()).error).toEqual(expect.any(String));
      }
      expect((await milestonesFile())[0]).toEqual({ kind: "mvp", targetDate: "2026-11-25" });
    });

    it("rejects a note that isn't text", async () => {
      const response = await send("POST", "/api/milestones/mvp/reschedules", { date: "2026-12-20", note: 42 });

      expect(response.status).toBe(400);
    });

    it("won't reschedule a Milestone that's already hit", async () => {
      await send("PUT", "/api/milestones/mvp/hit");

      const response = await send("POST", "/api/milestones/mvp/reschedules", { date: "2026-12-20" });

      expect(response.status).toBe(409);
      expect((await milestonesFile())[0].reschedules).toBeUndefined();
    });

    it("rejects a Milestone that isn't set or doesn't exist", async () => {
      expect((await send("PUT", "/api/milestones/pivotCheckpoint/hit")).status).toBe(404);
      expect((await send("PUT", "/api/milestones/promotion/hit")).status).toBe(404);
      expect((await send("POST", "/api/milestones/promotion/reschedules", { date: "2026-12-20" })).status).toBe(404);
    });
  });

  describe("Applications and Job Leads", () => {
    // A fixed time zone, so "today" is Wednesday 25 November 2026.
    beforeEach(() => setTimeZone("UTC"));

    async function onlyApplication() {
      const { applications } = await readDataFile("applications.json");
      expect(applications).toHaveLength(1);
      return applications[0];
    }

    /** Adds a Job Lead and applies to it, the one way an Application is made from the dashboard. Returns its id. */
    async function applyToAcme(): Promise<string> {
      await send("POST", "/api/job-leads", { company: "Acme", role: "Junior Developer" });
      const [lead] = (await readDataFile("job-leads.json")).jobLeads;
      await send("POST", `/api/job-leads/${lead.id}/apply`);
      return (await onlyApplication()).id;
    }

    it("turns a Job Lead into an Application dated today, removing the Job Lead", async () => {
      await send("POST", "/api/job-leads", { company: "Acme", role: "Junior Developer", url: "https://acme.example/jobs/1" });
      const [lead] = (await readDataFile("job-leads.json")).jobLeads;
      expect(lead).toMatchObject({ company: "Acme", role: "Junior Developer", url: "https://acme.example/jobs/1" });

      const response = await send("POST", `/api/job-leads/${lead.id}/apply`);

      expect(response.status).toBe(200);
      expect((await readDataFile("job-leads.json")).jobLeads).toEqual([]);
      const application = await onlyApplication();
      expect(application).toEqual({
        id: expect.any(String),
        company: "Acme",
        role: "Junior Developer",
        url: "https://acme.example/jobs/1",
        appliedOn: "2026-11-25",
        status: "applied",
        statusChangedOn: "2026-11-25",
        offerAccepted: false,
        referralContactId: null,
      });
      const body = await response.json();
      expect(body.jobLeads).toEqual([]);
      expect(body.applications).toMatchObject([{ id: application.id, status: "applied" }]);
      expect(body.achievements.find((a: { id: string }) => a.id === "shotTaken").isNew).toBe(true);
    });

    it("makes only one Application when a Job Lead is applied to twice at once", async () => {
      await send("POST", "/api/job-leads", { company: "Acme", role: "Junior Developer" });
      const [lead] = (await readDataFile("job-leads.json")).jobLeads;

      const responses = await Promise.all([
        send("POST", `/api/job-leads/${lead.id}/apply`),
        send("POST", `/api/job-leads/${lead.id}/apply`),
      ]);

      expect(responses.map((r) => r.status).sort()).toEqual([200, 404]);
      await onlyApplication();
    });

    it("counts an Application toward the Application Commitment", async () => {
      await send("PUT", "/api/commitments/application", { target: 5, period: "week" });
      await send("POST", "/api/job-leads", { company: "Acme", role: "Junior Developer" });
      const [lead] = (await readDataFile("job-leads.json")).jobLeads;

      const body = await (await send("POST", `/api/job-leads/${lead.id}/apply`)).json();

      expect(body.tracks.find((t: { track: string }) => t.track === "application").progress.done).toBe(1);
    });

    it("rejects a Job Lead without a company or role, or with a link that isn't a web address", async () => {
      const response = await send("POST", "/api/job-leads", { company: " ", url: "acme.example" });

      expect(response.status).toBe(400);
      expect((await response.json()).errors).toEqual([
        "Enter the company.",
        "Enter the role.",
        "The job's link must be a web address starting with http:// or https://.",
      ]);
      expect((await readDataFile("job-leads.json")).jobLeads).toEqual([]);
    });

    it("sets an Application's status, restarting its 30 days before No Response", async () => {
      const id = await applyToAcme();
      now = new Date("2026-12-28T12:00:00Z");
      const before = await (await send("GET", "/api/evaluation")).json();
      expect(before.applications[0].status).toBe("noResponse");

      const response = await send("PUT", `/api/applications/${id}/status`, { status: "applied" });

      expect(await onlyApplication()).toMatchObject({ status: "applied", statusChangedOn: "2026-12-28" });
      expect((await response.json()).applications[0].status).toBe("applied");
    });

    it("earns Hired for accepting an Offer, which only an Application at Offer can do", async () => {
      const id = await applyToAcme();

      const tooEarly = await send("PUT", `/api/applications/${id}/offer-accepted`, { accepted: true });
      expect(tooEarly.status).toBe(400);

      await send("PUT", `/api/applications/${id}/status`, { status: "offer" });
      const response = await send("PUT", `/api/applications/${id}/offer-accepted`, { accepted: true });

      expect(await onlyApplication()).toMatchObject({ status: "offer", offerAccepted: true });
      const hired = (await response.json()).achievements.find((a: { id: string }) => a.id === "hired");
      expect(hired.isNew).toBe(true);
    });

    it("names a Contact as an Application's Referral, earning Warm Intro", async () => {
      const id = await applyToAcme();
      await send("POST", "/api/contacts", { name: "Ada Lovelace", email: "ada@example.com" });
      const [ada] = (await readDataFile("contacts.json")).contacts;

      const response = await send("PUT", `/api/applications/${id}/referral`, { contactId: ada.id });

      expect(response.status).toBe(200);
      expect((await onlyApplication()).referralContactId).toBe(ada.id);
      const body = await response.json();
      expect(body.applications[0].referral).toEqual({ id: ada.id, name: "Ada Lovelace" });
      expect(body.contacts[0].applicationsLedTo).toEqual([{ id, company: "Acme", role: "Junior Developer" }]);
      expect(body.achievements.find((a: { id: string }) => a.id === "warmIntro").isNew).toBe(true);
    });

    it("replaces an Application's Referral with another Contact, or clears it", async () => {
      const id = await applyToAcme();
      await send("POST", "/api/contacts", { name: "Ada Lovelace", email: "ada@example.com" });
      await send("POST", "/api/contacts", { name: "Grace Hopper", email: "grace@example.com" });
      const [ada, grace] = (await readDataFile("contacts.json")).contacts;
      await send("PUT", `/api/applications/${id}/referral`, { contactId: ada.id });

      await send("PUT", `/api/applications/${id}/referral`, { contactId: grace.id });
      expect((await onlyApplication()).referralContactId).toBe(grace.id);

      const cleared = await send("PUT", `/api/applications/${id}/referral`, { contactId: null });
      expect(cleared.status).toBe(200);
      expect((await onlyApplication()).referralContactId).toBeNull();
    });

    it("rejects a Referral who isn't one of the Contacts", async () => {
      const id = await applyToAcme();

      const response = await send("PUT", `/api/applications/${id}/referral`, { contactId: "nobody" });

      expect(response.status).toBe(400);
      expect((await onlyApplication()).referralContactId).toBeNull();
    });

    it("rejects a status that isn't one the job seeker can set, including No Response", async () => {
      const id = await applyToAcme();

      const response = await send("PUT", `/api/applications/${id}/status`, { status: "noResponse" });

      expect(response.status).toBe(400);
      expect((await onlyApplication()).status).toBe("applied");
    });

    it("answers 404 for an Application or Job Lead that doesn't exist", async () => {
      expect((await send("PUT", "/api/applications/nope/status", { status: "rejected" })).status).toBe(404);
      expect((await send("POST", "/api/job-leads/nope/apply")).status).toBe(404);
    });
  });

  describe("a job-hunt repo saved by an older version of jobif", () => {
    /** Overwrites a data file with exactly `contents`, as an older jobif would have saved it. */
    async function writeOldDataFile(name: string, contents: object) {
      await writeFile(join(repoDir, "data", name), JSON.stringify(contents, null, 2) + "\n");
    }

    it("upgrades schemaVersion 1, starting each Commitment in the current Period", async () => {
      // Slice 1 saved Commitments without `startsOn`, and had no achievements.json.
      await rm(join(repoDir, "data", "achievements.json"));
      await writeOldDataFile("settings.json", { schemaVersion: 1, timeZone: "UTC" });
      await writeOldDataFile("commitments.json", {
        schemaVersion: 1,
        commitments: [{ track: "interviewPrep", target: 5, period: "week" }],
      });
      await writeOldDataFile("interview-prep.json", {
        schemaVersion: 1,
        solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-24T09:00:00.000Z" }],
      });

      const response = await fetch(`${baseUrl}/api/evaluation`);

      expect(response.status).toBe(200);
      const interviewPrep = (await response.json()).tracks.find((t: { track: string }) => t.track === "interviewPrep");
      expect(interviewPrep.progress).toMatchObject({ done: 1, target: 5 });
      expect(interviewPrep.streak).toEqual({ count: 0, freezes: 0 });

      // The upgrade is saved, so the Commitment keeps the same start date from now on.
      expect(await readDataFile("commitments.json")).toEqual({
        schemaVersion: 3,
        commitments: [{ track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" }],
      });
      // Files whose contents didn't change shape only get the new schemaVersion.
      expect(await readDataFile("interview-prep.json")).toEqual({
        schemaVersion: 3,
        solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-24T09:00:00.000Z" }],
      });
      expect(await readDataFile("milestones.json")).toEqual({ schemaVersion: 3, milestones: [] });
    });

    it("upgrades schemaVersion 2, giving each Application no Referral", async () => {
      const saved = {
        id: "acme",
        company: "Acme",
        role: "Junior Developer",
        url: null,
        appliedOn: "2026-11-20",
        status: "applied",
        statusChangedOn: "2026-11-20",
        offerAccepted: false,
      };
      await writeOldDataFile("applications.json", { schemaVersion: 2, applications: [saved] });

      const response = await fetch(`${baseUrl}/api/evaluation`);

      expect(response.status).toBe(200);
      expect(await readDataFile("applications.json")).toEqual({
        schemaVersion: 3,
        applications: [{ ...saved, referralContactId: null }],
      });
    });

    it("upgrades once, even when requests arrive at the same time", async () => {
      await writeOldDataFile("settings.json", { schemaVersion: 1, timeZone: "UTC" });
      await writeOldDataFile("commitments.json", {
        schemaVersion: 1,
        commitments: [{ track: "interviewPrep", target: 5, period: "week" }],
      });

      const responses = await Promise.all([1, 2, 3].map(() => fetch(`${baseUrl}/api/evaluation`)));

      expect(responses.map((r) => r.status)).toEqual([200, 200, 200]);
      expect((await readDataFile("commitments.json")).commitments).toEqual([
        { track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" },
      ]);
    });

    it("refuses a repo saved by a newer jobif instead of guessing at it", async () => {
      await writeOldDataFile("commitments.json", { schemaVersion: 99, commitments: [] });

      const response = await fetch(`${baseUrl}/api/evaluation`);

      expect(response.status).toBe(500);
      expect((await readDataFile("commitments.json")).schemaVersion).toBe(99);
    });
  });

  it("saves the job seeker's time zone when the job-hunt repo is created", async () => {
    const settings = await readDataFile("settings.json");

    expect(settings.timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });
});

describe("serving the dashboard", () => {
  let tempDir: string;
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "jobif-"));
    const repoDir = join(tempDir, "my-job-hunt");
    await createJobHuntRepo(repoDir);
    // A stand-in for the built dashboard.
    const clientDir = join(tempDir, "client");
    await mkdir(clientDir);
    await writeFile(join(clientDir, "index.html"), "<div id=root></div>");
    server = createApp(repoDir, { clientDir }).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(tempDir, { recursive: true, force: true });
  });

  it("answers any page's URL with the dashboard, so a refresh on /settings still works", async () => {
    const response = await fetch(`${baseUrl}/settings`);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("<div id=root></div>");
  });

  it("still answers an unknown API path with a 404, not the dashboard", async () => {
    const response = await fetch(`${baseUrl}/api/nope`);

    expect(response.status).toBe(404);
  });
});

// Each kind of discovery: its URL, its skill, the data file it records its last run in, and where the Evaluation reports it.
describe.each([
  { name: "Event", kind: "events", skill: "find-events", file: "events.json", evaluationKey: "eventDiscovery" },
  { name: "Job Lead", kind: "jobs", skill: "find-jobs", file: "job-leads.json", evaluationKey: "jobDiscovery" },
])("$name discovery", ({ name, kind, skill, file, evaluationKey }) => {
  let tempDir: string;
  let repoDir: string;
  let server: Server;
  let baseUrl: string;
  let now: Date;
  /** Each run the server starts, with the options it gave the agent and a way to finish it. */
  let runs: { options: AgentRunOptions; finish: (result: AgentRunResult) => void }[];

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "jobif-"));
    repoDir = join(tempDir, "my-job-hunt");
    await createJobHuntRepo(repoDir);
    await saveLocation(repoDir, { place: "Tampa, FL", searchRadiusMiles: 25, remotePreference: "any" });
    now = new Date("2026-11-25T12:00:00Z");
    runs = [];
    // A stand-in for the job seeker's agent CLI, which the test finishes when it's ready.
    const runAgent = (options: AgentRunOptions) =>
      new Promise<AgentRunResult>((finish) => runs.push({ options, finish }));
    server = createApp(repoDir, { now: () => now, runAgent }).listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(tempDir, { recursive: true, force: true });
  });

  async function evaluation() {
    return (await fetch(`${baseUrl}/api/evaluation`)).json();
  }

  async function startRun() {
    return fetch(`${baseUrl}/api/discovery/${kind}`, { method: "POST" });
  }

  async function runStatus() {
    return (await fetch(`${baseUrl}/api/discovery/${kind}`)).json();
  }

  /** Waits until the server has started the agent: it checks the location first. */
  async function agentStarted() {
    while (runs.length === 0) await new Promise((resolve) => setTimeout(resolve, 5));
    return runs[0];
  }

  /** Polls, as the dashboard does, until the run is no longer running. */
  async function finishedStatus() {
    for (;;) {
      const status = await runStatus();
      if (status.state !== "running") return status;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }

  it(`reminds the job seeker to find ${name}s when discovery has never run`, async () => {
    expect((await evaluation())[evaluationKey]).toEqual({ lastRunAt: null, isStale: true });
    expect(await runStatus()).toEqual({ state: "idle" });
  });

  it(`runs the agent with /${skill} in the job-hunt repo, and records when it last ran`, async () => {
    const response = await startRun();

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ state: "running", startedAt: "2026-11-25T12:00:00.000Z" });
    const run = await agentStarted();
    expect(run.options.cwd).toBe(repoDir);
    expect(run.options.prompt).toContain(skill);

    now = new Date("2026-11-25T12:03:00Z");
    run.finish({ ok: true, cli: "claude" });

    expect(await finishedStatus()).toEqual({ state: "succeeded", finishedAt: "2026-11-25T12:03:00.000Z" });
    expect((await evaluation())[evaluationKey]).toEqual({ lastRunAt: "2026-11-25T12:03:00.000Z", isStale: false });
  });

  it("shows the agent's error when a run fails, leaving when discovery last ran alone", async () => {
    await startRun();
    (await agentStarted()).finish({ ok: false, error: "Claude Code isn't logged in. Run `claude` once in a terminal and log in, then try again." });

    expect(await finishedStatus()).toEqual({
      state: "failed",
      finishedAt: "2026-11-25T12:00:00.000Z",
      error: "Claude Code isn't logged in. Run `claude` once in a terminal and log in, then try again.",
    });
    expect((await evaluation())[evaluationKey].lastRunAt).toBeNull();
  });

  it("asks for a location instead of running the agent when none is saved", async () => {
    const path = join(repoDir, "data", "settings.json");
    const { location: _, ...settings } = JSON.parse(await readFile(path, "utf8"));
    await writeFile(path, JSON.stringify(settings));

    await startRun();

    expect(await finishedStatus()).toMatchObject({ state: "failed", error: expect.stringMatching(/^Set your location/) });
    expect(runs).toHaveLength(0);
    expect((await evaluation())[evaluationKey].lastRunAt).toBeNull();
  });

  it("doesn't start a second run while one is running", async () => {
    await startRun();
    await agentStarted();
    const second = await startRun();

    expect(second.status).toBe(202);
    expect((await second.json()).state).toBe("running");
    expect(runs).toHaveLength(1);
  });

  it(`shows when the /${skill} slash command last ran, from ${file}`, async () => {
    const path = join(repoDir, "data", file);
    const contents = JSON.parse(await readFile(path, "utf8"));
    await writeFile(path, JSON.stringify({ ...contents, lastDiscoveredAt: "2026-11-10T09:00:00Z" }));

    expect((await evaluation())[evaluationKey]).toEqual({ lastRunAt: "2026-11-10T09:00:00Z", isStale: true });
  });
});
