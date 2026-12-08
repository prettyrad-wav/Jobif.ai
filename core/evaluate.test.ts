import { describe, expect, it } from "vitest";
// `type JobHuntState` inside the braces imports just that name as a type, next to the normal `evaluate` import.
import { evaluate, type JobHuntState } from "./evaluate.ts";
import type { Contact } from "./contacts.ts";
import type { Conversation } from "./conversations.ts";
import type { Application } from "./applications.ts";
import type { Event, EventDebrief } from "./events.ts";
import { addDays } from "./period.ts";

// `Partial<JobHuntState>` is a JobHuntState where every field is optional, so a test passes only what it cares about.
function jobHunt(overrides: Partial<JobHuntState> = {}): JobHuntState {
  return {
    settings: { timeZone: "UTC", onboardedAt: null },
    commitments: [],
    solvedProblems: [],
    milestones: [],
    events: [],
    eventsLastDiscoveredAt: null,
    jobsLastDiscoveredAt: null,
    contacts: [],
    conversations: [],
    applications: [],
    jobLeads: [],
    achievements: [],
    pushDays: { ok: true, dates: [] },
    ...overrides,
  };
}

/** An Application, Applied on 20 November and unchanged since, unless `overrides` says otherwise. */
function application(overrides: Partial<Application> = {}): Application {
  return {
    id: "acme",
    company: "Acme",
    role: "Junior Developer",
    url: "https://acme.example/jobs/1",
    appliedOn: "2026-11-20",
    status: "applied",
    statusChangedOn: "2026-11-20",
    offerAccepted: false,
    referralContactId: null,
    ...overrides,
  };
}

/** An Event the job seeker added by hand, not going and not debriefed, unless `overrides` says otherwise. */
function event(overrides: Partial<Event> = {}): Event {
  return {
    id: "tampa-js",
    name: "Tampa JS Meetup",
    startsAt: "2026-11-24T18:30",
    location: "Embarc Collective, Tampa",
    url: "https://www.meetup.com/tampa-js/events/1",
    status: "notGoing",
    debrief: null,
    ...overrides,
  };
}

/** A filled-in Event Debrief, attended unless `overrides` says otherwise. */
function debrief(overrides: Partial<EventDebrief> = {}): EventDebrief {
  return {
    attended: true,
    peopleTalkedTo: 3,
    exchangedContactInfo: true,
    leadsOrOffers: false,
    notes: "",
    completedAt: "2026-11-25T09:00:00Z",
    ...overrides,
  };
}

/** A Contact added by hand, who hasn't reached out yet, unless `overrides` says otherwise. */
function contact(overrides: Partial<Contact> = {}): Contact {
  return {
    id: "ada",
    name: "Ada Lovelace",
    email: "ada@example.com",
    linkedIn: null,
    phone: null,
    website: null,
    whereMet: "Tampa JS Meetup",
    notes: "",
    eventId: null,
    reachedOut: false,
    ...overrides,
  };
}

/** A Conversation with no Contact linked, unless `overrides` says otherwise. */
function conversation(overrides: Partial<Conversation> = {}): Conversation {
  return { id: "coffee", who: "Grace Hopper", date: "2026-11-20", notes: "", contactId: null, ...overrides };
}

/** The Achievement with `id`, as `evaluate` reports it at `now`. */
function achievement(state: JobHuntState, now: string, id: string) {
  return evaluate(state, new Date(now)).achievements.find((a) => a.id === id)!;
}

function interviewPrep(state: JobHuntState, now: string) {
  // The `!` tells TypeScript that `find` can't come back undefined here: there's always an Interview Prep Track.
  return evaluate(state, new Date(now)).tracks.find((t) => t.track === "interviewPrep")!;
}

describe("evaluate", () => {
  it("returns the four Tracks for an empty job hunt", () => {
    const result = evaluate(jobHunt(), new Date("2026-11-18T12:00:00Z"));

    expect(result.tracks.map((t) => t.track)).toEqual([
      "project",
      "networking",
      "application",
      "interviewPrep",
    ]);
  });

  describe("onboarding", () => {
    const now = new Date("2026-11-26T12:00:00Z");

    it("isn't done for a fresh job hunt", () => {
      expect(evaluate(jobHunt(), now).onboarded).toBe(false);
    });

    it("is done once it has been completed", () => {
      const state = jobHunt({ settings: { timeZone: "UTC", onboardedAt: "2026-11-23T09:00:00Z" } });

      expect(evaluate(state, now).onboarded).toBe(true);
    });
  });

  describe("Milestones", () => {
    function milestone(state: JobHuntState, now: string, kind: string) {
      return evaluate(state, new Date(now)).milestones.find((m) => m.kind === kind)!;
    }

    it("asks for a check-in once a Milestone's date arrives", () => {
      const state = jobHunt({ milestones: [{ kind: "mvp", targetDate: "2026-11-26" }] });

      expect(milestone(state, "2026-11-25T12:00:00Z", "mvp")).toMatchObject({ date: "2026-11-26", due: false });
      expect(milestone(state, "2026-11-26T00:30:00Z", "mvp")).toMatchObject({ date: "2026-11-26", due: true });
      expect(milestone(state, "2026-12-03T12:00:00Z", "mvp")).toMatchObject({ due: true });
    });

    it("reports today's date in the job seeker's time zone, for the dashboard's date pickers", () => {
      const state = jobHunt({ settings: { timeZone: "America/Los_Angeles", onboardedAt: null } });

      expect(evaluate(state, new Date("2026-11-26T03:00:00Z")).today).toBe("2026-11-25");
    });

    it("checks for the date arriving in the job seeker's time zone", () => {
      const state = jobHunt({
        settings: { timeZone: "America/Los_Angeles", onboardedAt: null },
        milestones: [{ kind: "mvp", targetDate: "2026-11-26" }],
      });

      // 03:00 UTC on the 26th is still the evening of the 25th in Los Angeles.
      expect(milestone(state, "2026-11-26T03:00:00Z", "mvp")).toMatchObject({ due: false });
    });

    it("stops asking once a Milestone is hit, keeping the day it was hit", () => {
      const state = jobHunt({ milestones: [{ kind: "mvp", targetDate: "2026-11-20", hitOn: "2026-11-22" }] });

      expect(milestone(state, "2026-11-26T12:00:00Z", "mvp")).toMatchObject({ hitOn: "2026-11-22", due: false });
    });

    it("moves the check-in to the latest rescheduled date, keeping every earlier date", () => {
      const reschedules = [
        { date: "2026-12-10", note: "Auth took longer than planned", rescheduledOn: "2026-11-20" },
        { date: "2026-12-31", note: null, rescheduledOn: "2026-12-10" },
      ];
      const state = jobHunt({ milestones: [{ kind: "mvp", targetDate: "2026-11-20", reschedules }] });

      expect(milestone(state, "2026-12-15T12:00:00Z", "mvp")).toEqual({
        kind: "mvp",
        originalDate: "2026-11-20",
        date: "2026-12-31",
        reschedules,
        hitOn: null,
        due: false,
      });
      expect(milestone(state, "2026-12-31T12:00:00Z", "mvp")).toMatchObject({ due: true });
    });

    describe("Achievements", () => {
      const now = "2026-12-15T12:00:00Z";
      const moved = [{ date: "2026-12-10", note: null, rescheduledOn: "2026-11-30" }];
      const earned = (state: JobHuntState) =>
        evaluate(state, new Date(now)).achievements.filter((a) => a.earnedAt !== null).map((a) => a.id);

      it("earns none for Milestones that haven't been hit", () => {
        const state = jobHunt({
          milestones: [
            { kind: "mvp", targetDate: "2026-12-01" },
            { kind: "firstUser", targetDate: "2026-12-05", reschedules: moved },
          ],
        });

        expect(earned(state)).toEqual([]);
      });

      it("earns MVP Shipped and Right On Time for hitting the MVP Milestone on its original date", () => {
        const state = jobHunt({ milestones: [{ kind: "mvp", targetDate: "2026-12-01", hitOn: "2026-12-01" }] });

        expect(earned(state)).toEqual(["mvpShipped", "rightOnTime"]);
        expect(achievement(state, now, "mvpShipped")).toMatchObject({ name: "MVP Shipped", track: "project", isNew: true });
      });

      it("earns First Real User and Comeback for hitting the First User Milestone after a reschedule", () => {
        const state = jobHunt({
          milestones: [{ kind: "firstUser", targetDate: "2026-12-01", reschedules: moved, hitOn: "2026-12-10" }],
        });

        expect(earned(state)).toEqual(["firstRealUser", "comeback"]);
        expect(achievement(state, now, "firstRealUser")).toMatchObject({ name: "First Real User", track: "project" });
        expect(achievement(state, now, "comeback")).toMatchObject({ name: "Comeback", track: "project" });
      });

      it("earns Right On Time for a Milestone hit before its original date", () => {
        const state = jobHunt({ milestones: [{ kind: "mvp", targetDate: "2026-12-01", hitOn: "2026-11-28" }] });

        expect(earned(state)).toEqual(["mvpShipped", "rightOnTime"]);
      });

      it("doesn't earn Right On Time for a Milestone hit after its original date, but still earns MVP Shipped", () => {
        const state = jobHunt({ milestones: [{ kind: "mvp", targetDate: "2026-12-01", hitOn: "2026-12-04" }] });

        expect(earned(state)).toEqual(["mvpShipped"]);
      });

      it("earns nothing for the Pivot Checkpoint, rescheduled or not", () => {
        const state = jobHunt({
          milestones: [
            { kind: "pivotCheckpoint", targetDate: "2026-12-01", hitOn: "2026-12-01" },
            { kind: "pivotCheckpoint", targetDate: "2026-12-01", reschedules: moved, hitOn: "2026-12-10" },
          ],
        });

        expect(earned(state)).toEqual([]);
      });
    });

    it("never changes a Streak, even when a Milestone is long past due", () => {
      const commitments = [{ track: "interviewPrep" as const, target: 1, period: "week" as const, startsOn: "2026-11-02" }];
      const solvedProblems = [
        { slug: "two-integer-sum", solvedAt: "2026-11-03T09:00:00Z" },
        { slug: "is-anagram", solvedAt: "2026-11-10T09:00:00Z" },
      ];
      const missedMilestones = [
        { kind: "mvp" as const, targetDate: "2026-11-05" },
        { kind: "firstUser" as const, targetDate: "2026-11-09", reschedules: [{ date: "2026-11-12", note: null, rescheduledOn: "2026-11-09" }] },
      ];
      const now = "2026-11-18T12:00:00Z";

      const without = interviewPrep(jobHunt({ commitments, solvedProblems }), now);
      const withMissed = interviewPrep(jobHunt({ commitments, solvedProblems, milestones: missedMilestones }), now);

      expect(withMissed.streak).toEqual({ count: 2, freezes: 0 });
      expect(withMissed).toEqual(without);
    });

    it("hasn't been hit for a Milestone saved before check-ins existed", () => {
      const state = jobHunt({ milestones: [{ kind: "firstUser", targetDate: "2027-01-10" }] });

      expect(milestone(state, "2026-11-26T12:00:00Z", "firstUser")).toEqual({
        kind: "firstUser",
        originalDate: "2027-01-10",
        date: "2027-01-10",
        reschedules: [],
        hitOn: null,
        due: false,
      });
    });
  });

  describe("Commitments whose actions can't be counted", () => {
    it("still shows a Commitment change waiting for the next Period", () => {
      const state = jobHunt({
        commitments: [
          { track: "project", target: 2, period: "week", startsOn: "2026-11-02" },
          { track: "project", target: 3, period: "week", startsOn: "2026-11-30" },
        ],
        pushDays: { ok: false, problem: "Link your project repo in Settings to count your Push-days." },
      });

      const project = evaluate(state, new Date("2026-11-26T12:00:00Z")).tracks.find((t) => t.track === "project");
      expect(project).toMatchObject({
        commitment: { target: 2, period: "week" },
        progress: null,
        streak: null,
        upcomingCommitment: { target: 3, period: "week", startsOn: "2026-11-30" },
      });
    });
  });

  describe("Interview Prep Commitment progress", () => {
    it("counts problems solved in the current weekly Period against the target", () => {
      const state = jobHunt({
        commitments: [{ track: "interviewPrep", target: 5, period: "week", startsOn: "2026-11-23" }],
        solvedProblems: [
          { slug: "two-integer-sum", solvedAt: "2026-11-23T09:00:00Z" }, // Monday
          { slug: "is-anagram", solvedAt: "2026-11-25T18:00:00Z" }, // Wednesday
          { slug: "duplicate-integer", solvedAt: "2026-11-20T10:00:00Z" }, // last Friday
        ],
      });

      // Wednesday 26 November 2026
      expect(interviewPrep(state, "2026-11-26T12:00:00Z").progress).toEqual({
        period: "week",
        periodStart: "2026-11-23",
        periodEnd: "2026-11-29",
        done: 2,
        target: 5,
        status: "inProgress",
      });
    });

    it("has no progress until a Commitment is set", () => {
      const state = jobHunt({
        solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-23T09:00:00Z" }],
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").progress).toBeNull();
    });

    it("starts a fresh Period at midnight between Sunday and Monday", () => {
      const state = jobHunt({
        settings: { timeZone: "America/New_York", onboardedAt: null },
        commitments: [{ track: "interviewPrep", target: 3, period: "week", startsOn: "2026-11-23" }],
        // 23:59 on Sunday 29 November in New York
        solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-30T04:59:00Z" }],
      });

      // Still Sunday 23:59:30 in New York: the solve counts this week.
      const sunday = interviewPrep(state, "2026-11-30T04:59:30Z").progress;
      expect(sunday).toMatchObject({ periodStart: "2026-11-23", periodEnd: "2026-11-29", done: 1 });

      // 00:00 on Monday 30 November in New York: a new week, nothing done yet.
      const monday = interviewPrep(state, "2026-11-30T05:00:00Z").progress;
      expect(monday).toMatchObject({ periodStart: "2026-11-30", periodEnd: "2026-12-06", done: 0 });
    });

    it("places Periods and solves in the user's time zone, not UTC", () => {
      // 01:00 UTC on Monday 30 November is still Sunday evening in Los Angeles,
      // and already Monday morning in Tokyo.
      const solvedProblems = [{ slug: "two-integer-sum", solvedAt: "2026-11-30T01:00:00Z" }];
      // `as const` keeps "interviewPrep" as that exact value instead of widening it to any string,
      // which is what the Commitment type needs.
      const commitments = [{ track: "interviewPrep" as const, target: 3, period: "week" as const, startsOn: "2026-11-23" }];
      const now = "2026-11-30T02:00:00Z";

      const losAngeles = jobHunt({ settings: { timeZone: "America/Los_Angeles", onboardedAt: null }, commitments, solvedProblems });
      expect(interviewPrep(losAngeles, now).progress).toMatchObject({ periodStart: "2026-11-23", done: 1 });

      const tokyo = jobHunt({ settings: { timeZone: "Asia/Tokyo", onboardedAt: null }, commitments, solvedProblems });
      expect(interviewPrep(tokyo, now).progress).toMatchObject({ periodStart: "2026-11-30", done: 1 });

      // A solve late Sunday in Tokyo belongs to last week there, even though it's Sunday morning in UTC too.
      const lateSunday = jobHunt({
        settings: { timeZone: "Asia/Tokyo", onboardedAt: null },
        commitments,
        solvedProblems: [{ slug: "is-anagram", solvedAt: "2026-11-29T14:30:00Z" }], // 23:30 Sunday in Tokyo
      });
      expect(interviewPrep(lateSunday, now).progress).toMatchObject({ periodStart: "2026-11-30", done: 0 });
    });

    it("counts a monthly Commitment over the calendar month in the user's time zone", () => {
      const state = jobHunt({
        settings: { timeZone: "America/New_York", onboardedAt: null },
        commitments: [{ track: "interviewPrep", target: 12, period: "month", startsOn: "2026-11-01" }],
        solvedProblems: [
          { slug: "two-integer-sum", solvedAt: "2026-12-01T05:00:00Z" }, // 00:00 on 1 December in New York
          { slug: "is-anagram", solvedAt: "2026-12-31T23:00:00Z" }, // 18:00 on 31 December in New York
          { slug: "duplicate-integer", solvedAt: "2026-12-01T04:59:00Z" }, // 23:59 on 30 November in New York
          { slug: "anagram-groups", solvedAt: "2027-01-01T05:00:00Z" }, // 00:00 on 1 January in New York
        ],
      });

      expect(interviewPrep(state, "2026-12-15T12:00:00Z").progress).toEqual({
        period: "month",
        periodStart: "2026-12-01",
        periodEnd: "2026-12-31",
        done: 2,
        target: 12,
        status: "inProgress",
      });
    });

    it("ends February on its last day, including in leap years", () => {
      const commitments = [{ track: "interviewPrep" as const, target: 4, period: "month" as const, startsOn: "2027-01-01" }];

      expect(interviewPrep(jobHunt({ commitments }), "2027-02-10T12:00:00Z").progress).toMatchObject({
        periodStart: "2027-02-01",
        periodEnd: "2027-02-28",
      });
      expect(interviewPrep(jobHunt({ commitments }), "2028-02-10T12:00:00Z").progress).toMatchObject({
        periodStart: "2028-02-01",
        periodEnd: "2028-02-29",
      });
    });

    it("keeps the Period in progress even when the target is already met or can't be met", () => {
      const commitments = [{ track: "interviewPrep" as const, target: 1, period: "week" as const, startsOn: "2026-11-23" }];
      const met = jobHunt({
        commitments,
        solvedProblems: [
          { slug: "two-integer-sum", solvedAt: "2026-11-23T09:00:00Z" },
          { slug: "is-anagram", solvedAt: "2026-11-24T09:00:00Z" },
        ],
      });
      expect(interviewPrep(met, "2026-11-25T12:00:00Z").progress).toMatchObject({ done: 2, status: "inProgress" });

      // Sunday night with nothing done: still in progress, never failed.
      const behind = jobHunt({ commitments });
      expect(interviewPrep(behind, "2026-11-29T23:59:00Z").progress).toMatchObject({ done: 0, status: "inProgress" });
    });
  });

  describe("Streaks", () => {
    /** A weekly Interview Prep Commitment of `target`, starting on the Monday `startsOn`. */
    function weekly(target: number, startsOn: string) {
      return { track: "interviewPrep" as const, target, period: "week" as const, startsOn };
    }

    /** One solved problem per date, each at noon UTC. */
    function solvesOn(...dates: string[]) {
      return dates.map((date, i) => ({ slug: `problem-${i}`, solvedAt: `${date}T12:00:00Z` }));
    }

    it("extends the Streak for each ended Period that met its Commitment, but not the current one", () => {
      const state = jobHunt({
        commitments: [weekly(1, "2026-11-02")],
        // Weeks of 2 Nov, 9 Nov and 16 Nov met; this week (23 Nov) met too, but it hasn't ended.
        solvedProblems: solvesOn("2026-11-03", "2026-11-10", "2026-11-17", "2026-11-23"),
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 3, freezes: 0 });
    });

    it("resets the Streak to 0 on a missed Period with no Streak Freeze banked", () => {
      const state = jobHunt({
        commitments: [weekly(1, "2026-11-02")],
        // Weeks of 2 Nov and 9 Nov met, 16 Nov missed.
        solvedProblems: solvesOn("2026-11-03", "2026-11-10"),
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 0, freezes: 0 });
    });

    it("earns a Streak Freeze for every 4 Periods met in a row", () => {
      const state = jobHunt({
        commitments: [weekly(1, "2026-10-05")],
        // Seven weeks met, 5 Oct to 16 Nov: one Freeze at week 4, the second not yet.
        solvedProblems: solvesOn("2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16"),
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 7, freezes: 1 });
    });

    it("uses a banked Streak Freeze automatically on a missed Period, keeping the Streak", () => {
      const state = jobHunt({
        commitments: [weekly(1, "2026-10-19")],
        // Four weeks met (19 Oct to 9 Nov) earn a Freeze; 16 Nov is missed and uses it.
        solvedProblems: solvesOn("2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09"),
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 4, freezes: 0 });
    });

    it("resets the Streak on a second miss once the only Freeze is used up", () => {
      const state = jobHunt({
        commitments: [weekly(1, "2026-10-12")],
        // Four weeks met (12 Oct to 2 Nov) earn a Freeze; 9 Nov uses it, 16 Nov has none left.
        solvedProblems: solvesOn("2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02"),
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 0, freezes: 0 });
    });

    it("starts counting toward the next Freeze again after a Freeze saves a miss", () => {
      const state = jobHunt({
        commitments: [weekly(1, "2026-09-21")],
        solvedProblems: solvesOn(
          "2026-09-21", "2026-09-28", "2026-10-05", "2026-10-12", // 4 met: Freeze earned
          // week of 19 Oct missed: the Freeze is used
          "2026-10-26", "2026-11-02", "2026-11-09", // 3 met since the miss: not enough for another
        ),
      });

      expect(interviewPrep(state, "2026-11-19T12:00:00Z").streak).toEqual({ count: 7, freezes: 0 });
    });

    it("banks at most 2 Streak Freezes", () => {
      // Twelve weeks met in a row, 31 Aug to 16 Nov, would earn 3 Freezes without the cap.
      const twelveWeeks = Array.from({ length: 12 }, (_, i) => {
        const day = new Date(Date.UTC(2026, 7, 31 + i * 7));
        return day.toISOString().slice(0, 10);
      });
      const state = jobHunt({
        commitments: [weekly(1, "2026-08-31")],
        solvedProblems: solvesOn(...twelveWeeks),
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 12, freezes: 2 });
    });

    it("judges the Period a Commitment was lowered in against the old target", () => {
      const state = jobHunt({
        // Lowered from 3 to 1 during the week of 9 Nov, so 1 applies from 16 Nov.
        commitments: [weekly(3, "2026-11-02"), weekly(1, "2026-11-16")],
        solvedProblems: solvesOn(
          "2026-11-02", "2026-11-03", "2026-11-04", // week of 2 Nov: 3 of 3, met
          "2026-11-10", // week of 9 Nov: 1 of 3, missed
          "2026-11-17", // week of 16 Nov: 1 of 1, met
        ),
      });

      const summary = interviewPrep(state, "2026-11-26T12:00:00Z");
      expect(summary.streak).toEqual({ count: 1, freezes: 0 });
      expect(summary.progress).toMatchObject({ target: 1 });
    });

    it("carries the Streak on through a Commitment change", () => {
      const state = jobHunt({
        commitments: [weekly(1, "2026-11-02"), weekly(2, "2026-11-16")],
        solvedProblems: solvesOn("2026-11-03", "2026-11-10", "2026-11-17", "2026-11-18"),
      });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 3, freezes: 0 });
    });

    it("shows the current Commitment's progress while a change waits for the next Period", () => {
      const state = jobHunt({
        commitments: [weekly(3, "2026-11-16"), weekly(1, "2026-11-30")],
        solvedProblems: solvesOn("2026-11-24"),
      });

      const summary = interviewPrep(state, "2026-11-26T12:00:00Z");
      expect(summary.progress).toMatchObject({ done: 1, target: 3 });
      expect(summary.upcomingCommitment).toEqual({ target: 1, period: "week", startsOn: "2026-11-30" });
    });

    it("has no upcoming Commitment once a change takes effect", () => {
      const state = jobHunt({ commitments: [weekly(3, "2026-11-16"), weekly(1, "2026-11-23")] });

      expect(interviewPrep(state, "2026-11-26T12:00:00Z").upcomingCommitment).toBeNull();
    });

    it("judges monthly Commitments over calendar months", () => {
      const state = jobHunt({
        commitments: [{ track: "interviewPrep", target: 2, period: "month", startsOn: "2026-09-01" }],
        solvedProblems: solvesOn(
          "2026-09-01", "2026-09-30", // September: 2 of 2, met
          "2026-10-01", "2026-10-31", // October: 2 of 2, met
          "2026-11-01", // November: still in progress
        ),
      });

      const summary = interviewPrep(state, "2026-11-30T12:00:00Z");
      expect(summary.streak).toEqual({ count: 2, freezes: 0 });
      expect(summary.progress).toEqual({
        period: "month",
        periodStart: "2026-11-01",
        periodEnd: "2026-11-30",
        done: 1,
        target: 2,
        status: "inProgress",
      });
    });

    it("judges February and month ends in the user's time zone", () => {
      const state = jobHunt({
        settings: { timeZone: "America/New_York", onboardedAt: null },
        commitments: [{ track: "interviewPrep", target: 1, period: "month", startsOn: "2027-02-01" }],
        // 23:30 on Sunday 28 February in New York, though it's already March in UTC.
        solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2027-03-01T04:30:00Z" }],
      });

      // 1 March in New York: February has ended and was met.
      expect(interviewPrep(state, "2027-03-01T05:00:00Z").streak).toEqual({ count: 1, freezes: 0 });
      // Still 28 February in New York: February isn't judged yet.
      expect(interviewPrep(state, "2027-03-01T04:45:00Z").streak).toEqual({ count: 0, freezes: 0 });
    });

    describe("Streak Achievements", () => {
      // Thursday 26 November 2026: the week of 23 Nov and the month of November are in progress.
      const now = "2026-11-26T12:00:00Z";

      /** A weekly Commitment of 1 met in each of the `n` weeks before this one. */
      function weeksMet(n: number) {
        const firstMonday = addDays("2026-11-23", -7 * n);
        const mondays = Array.from({ length: n }, (_, i) => addDays(firstMonday, 7 * i));
        return jobHunt({ commitments: [weekly(1, firstMonday)], solvedProblems: solvesOn(...mondays) });
      }

      /** A monthly Commitment of 1 met in each of the `n` months before this one. */
      function monthsMet(n: number) {
        // Month 10 is November, since Date.UTC counts months from 0; day 2 is the 2nd of each month.
        const seconds = Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 10 - n + i, 2)).toISOString().slice(0, 10));
        const firstMonth = `${seconds[0].slice(0, 7)}-01`;
        return jobHunt({
          commitments: [{ track: "interviewPrep", target: 1, period: "month", startsOn: firstMonth }],
          solvedProblems: solvesOn(...seconds),
        });
      }

      // `it.each` runs the same test once per row, filling in the name from each row's values.
      it.each([
        { id: "onFire", periods: "weekly", needed: 4, met: weeksMet },
        { id: "unstoppable", periods: "weekly", needed: 8, met: weeksMet },
        { id: "habitFormed", periods: "weekly", needed: 16, met: weeksMet },
        { id: "onFire", periods: "monthly", needed: 2, met: monthsMet },
        { id: "unstoppable", periods: "monthly", needed: 4, met: monthsMet },
        { id: "habitFormed", periods: "monthly", needed: 6, met: monthsMet },
      ])("earns $id at $needed $periods Periods in a row, not one fewer", ({ id, needed, met }) => {
        expect(achievement(met(needed - 1), now, id).earnedAt).toBeNull();
        expect(achievement(met(needed), now, id).isNew).toBe(true);
      });

      it("needs fewer monthly Periods than weekly ones: 2 months earn On Fire, 2 weeks don't", () => {
        expect(achievement(weeksMet(2), now, "onFire").earnedAt).toBeNull();
        expect(achievement(monthsMet(2), now, "onFire").isNew).toBe(true);
      });

      it("names the Streak Achievements", () => {
        const names = evaluate(jobHunt(), new Date(now)).achievements.map((a) => a.name);

        expect(names).toEqual(expect.arrayContaining(["On Fire", "Unstoppable", "Habit Formed", "Insured"]));
      });

      it("earns a Streak Achievement once the Streak reaches it, even if the Streak has since reset", () => {
        const state = jobHunt({
          commitments: [weekly(1, "2026-10-05")],
          // Four weeks met (5 Oct to 26 Oct) earn a Freeze; 2 Nov uses it, 9 Nov resets the Streak.
          solvedProblems: solvesOn("2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26"),
        });

        expect(interviewPrep(state, now).streak).toEqual({ count: 0, freezes: 0 });
        expect(achievement(state, now, "onFire").isNew).toBe(true);
      });

      it("counts a Streak kept alive by a Streak Freeze toward the thresholds", () => {
        const state = jobHunt({
          commitments: [weekly(1, "2026-09-28")],
          solvedProblems: solvesOn(
            "2026-09-28", "2026-10-05", "2026-10-12", "2026-10-19", // 4 met: Freeze earned
            // week of 26 Oct missed: the Freeze keeps the Streak at 4
            "2026-11-02", "2026-11-09", "2026-11-16", // 3 more met: Streak of 7
          ),
        });

        expect(achievement(state, now, "unstoppable").earnedAt).toBeNull();
        expect(achievement(state, now, "onFire").isNew).toBe(true);
      });

      it("judges each Period against its own kind's threshold after switching from weekly to monthly", () => {
        const state = jobHunt({
          commitments: [
            weekly(1, "2026-08-31"),
            { track: "interviewPrep", target: 1, period: "month", startsOn: "2026-10-01" },
          ],
          // Weeks of 31 Aug, 7, 14 and 21 Sep met (the week of 28 Sep straddles the switch and
          // isn't judged), then October met: a Streak of 5, judged monthly at the end. 5 isn't
          // 8 weekly Periods, but it is past the monthly 4.
          solvedProblems: solvesOn("2026-08-31", "2026-09-07", "2026-09-14", "2026-09-21", "2026-10-02"),
        });

        expect(interviewPrep(state, now).streak).toEqual({ count: 5, freezes: 1 });
        expect(achievement(state, now, "unstoppable").isNew).toBe(true);
      });

      it("earns Insured with the first Streak Freeze, not before", () => {
        expect(achievement(weeksMet(3), now, "insured").earnedAt).toBeNull();
        expect(achievement(weeksMet(4), now, "insured").isNew).toBe(true);
        expect(achievement(monthsMet(4), now, "insured").isNew).toBe(true);
      });

      it("doesn't judge the current Period toward a Streak Achievement", () => {
        // Three weeks met, plus this week already met but not yet ended.
        const state = weeksMet(3);
        state.solvedProblems.push({ slug: "this-week", solvedAt: "2026-11-24T12:00:00Z" });

        expect(achievement(state, now, "onFire").earnedAt).toBeNull();
      });

      describe("Full House", () => {
        /** A weekly Project Commitment of 1 Push-day from 2 November. */
        const weeklyProject = { track: "project" as const, target: 1, period: "week" as const, startsOn: "2026-11-02" };

        it("is earned when every weekly Commitment is met in the same week", () => {
          const state = jobHunt({
            commitments: [weeklyProject, weekly(1, "2026-11-02")],
            // Both met in the week of 16 Nov.
            pushDays: { ok: true, dates: ["2026-11-17"] },
            solvedProblems: solvesOn("2026-11-18"),
          });

          expect(achievement(state, now, "fullHouse").isNew).toBe(true);
        });

        it("isn't earned when each weekly Commitment is met, but in different weeks", () => {
          const state = jobHunt({
            commitments: [weeklyProject, weekly(1, "2026-11-02")],
            pushDays: { ok: true, dates: ["2026-11-03"] },
            solvedProblems: solvesOn("2026-11-10"),
          });

          expect(achievement(state, now, "fullHouse").earnedAt).toBeNull();
        });

        it("leaves a monthly Commitment out of the check, even one that's behind", () => {
          const state = jobHunt({
            commitments: [
              weeklyProject,
              weekly(1, "2026-11-02"),
              { track: "networking", target: 5, period: "month", startsOn: "2026-11-01" },
            ],
            // Both weekly Commitments met in the week of 16 Nov; no Events or Conversations at all.
            pushDays: { ok: true, dates: ["2026-11-17"] },
            solvedProblems: solvesOn("2026-11-18"),
          });

          expect(achievement(state, now, "fullHouse").isNew).toBe(true);
        });

        it("needs at least two weekly Commitments, so one alone met doesn't earn it", () => {
          const state = jobHunt({
            commitments: [
              weeklyProject,
              { track: "interviewPrep", target: 1, period: "month", startsOn: "2026-11-01" },
            ],
            // The weekly Project Commitment and the monthly one both met.
            pushDays: { ok: true, dates: ["2026-11-17"] },
            solvedProblems: solvesOn("2026-11-18"),
          });

          expect(achievement(state, now, "fullHouse").earnedAt).toBeNull();
        });

        it("doesn't judge the current week", () => {
          const state = jobHunt({
            commitments: [weeklyProject, weekly(1, "2026-11-02")],
            // Both met this week, which hasn't ended.
            pushDays: { ok: true, dates: ["2026-11-24"] },
            solvedProblems: solvesOn("2026-11-24"),
          });

          expect(achievement(state, now, "fullHouse").earnedAt).toBeNull();
        });

        it("isn't earned while the Project Track's Push-days can't be read", () => {
          const state = jobHunt({
            commitments: [weeklyProject, weekly(1, "2026-11-02")],
            pushDays: { ok: false, problem: "No project repo is linked." },
            solvedProblems: solvesOn("2026-11-03", "2026-11-10", "2026-11-17"),
          });

          expect(achievement(state, now, "fullHouse").earnedAt).toBeNull();
        });

        it("isn't earned without any weekly Commitment", () => {
          const state = jobHunt({
            commitments: [{ track: "interviewPrep", target: 1, period: "month", startsOn: "2026-10-01" }],
            solvedProblems: solvesOn("2026-10-02"),
          });

          expect(achievement(state, now, "fullHouse").earnedAt).toBeNull();
        });
      });
    });
  });

  describe("Blind 75 checklist", () => {
    const now = new Date("2026-11-26T12:00:00Z");

    it("lists all 75 problems grouped by NeetCode category, each linking to NeetCode", () => {
      const { categories } = evaluate(jobHunt(), now).blind75;
      const problems = categories.flatMap((c) => c.problems);

      expect(problems).toHaveLength(75);
      expect(new Set(problems.map((p) => p.slug)).size).toBe(75);
      expect(categories.map((c) => c.name)).toEqual([
        "Arrays & Hashing",
        "Two Pointers",
        "Sliding Window",
        "Stack",
        "Binary Search",
        "Linked List",
        "Trees",
        "Heap / Priority Queue",
        "Backtracking",
        "Tries",
        "Graphs",
        "Advanced Graphs",
        "1-D Dynamic Programming",
        "2-D Dynamic Programming",
        "Greedy",
        "Intervals",
        "Math & Geometry",
        "Bit Manipulation",
      ]);
      expect(categories[0].problems[0]).toEqual({
        slug: "duplicate-integer",
        title: "Contains Duplicate",
        url: "https://neetcode.io/problems/duplicate-integer/question",
        solvedAt: null,
      });
      for (const problem of problems) {
        expect(problem.url).toBe(`https://neetcode.io/problems/${problem.slug}/question`);
      }
    });

    it("marks checked-off problems with when they were solved", () => {
      const state = jobHunt({
        solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-23T09:00:00Z" }],
      });

      const problems = evaluate(state, now).blind75.categories.flatMap((c) => c.problems);
      expect(problems.find((p) => p.slug === "two-integer-sum")?.solvedAt).toBe("2026-11-23T09:00:00Z");
      expect(problems.filter((p) => p.solvedAt !== null)).toHaveLength(1);
    });
  });

  describe("Project Commitment progress", () => {
    function project(state: JobHuntState, now: string) {
      return evaluate(state, new Date(now)).tracks.find((t) => t.track === "project")!;
    }

    it("counts Push-days in the current weekly Period against the target", () => {
      const state = jobHunt({
        commitments: [{ track: "project", target: 4, period: "week", startsOn: "2026-11-16" }],
        // Last Sunday, then Monday and Wednesday of this week.
        pushDays: { ok: true, dates: ["2026-11-22", "2026-11-23", "2026-11-25"] },
      });

      expect(project(state, "2026-11-26T12:00:00Z").progress).toEqual({
        period: "week",
        periodStart: "2026-11-23",
        periodEnd: "2026-11-29",
        done: 2,
        target: 4,
        status: "inProgress",
      });
    });

    it("builds a Streak, and earns a Streak Freeze, from weeks with enough Push-days", () => {
      const state = jobHunt({
        commitments: [{ track: "project", target: 2, period: "week", startsOn: "2026-10-26" }],
        pushDays: {
          ok: true,
          // Two Push-days in each of the four weeks from 26 October to 22 November.
          dates: ["2026-10-26", "2026-10-28", "2026-11-03", "2026-11-08", "2026-11-09", "2026-11-10", "2026-11-20", "2026-11-22"],
        },
      });

      expect(project(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 4, freezes: 1 });
    });

    it("shows no progress or Streak, and says why, when the Push-days couldn't be read", () => {
      const state = jobHunt({
        commitments: [{ track: "project", target: 2, period: "week", startsOn: "2026-10-26" }],
        pushDays: { ok: false, problem: "Link your project repo in Settings to count your Push-days." },
      });

      // Counting nothing would make every week look missed and reset the Streak.
      const result = evaluate(state, new Date("2026-11-26T12:00:00Z"));
      expect(result.tracks.find((t) => t.track === "project")).toMatchObject({ progress: null, streak: null });
      expect(result.pushDaysProblem).toBe("Link your project repo in Settings to count your Push-days.");
    });

    it("has no Push-days problem when they were read", () => {
      expect(evaluate(jobHunt(), new Date("2026-11-26T12:00:00Z")).pushDaysProblem).toBeNull();
    });
  });

  describe("Networking Commitment progress", () => {
    function networking(state: JobHuntState, now: string) {
      return evaluate(state, new Date(now)).tracks.find((t) => t.track === "networking")!;
    }

    it("counts only Events confirmed as attended in an Event Debrief, on the Event's date", () => {
      const state = jobHunt({
        commitments: [{ track: "networking", target: 2, period: "month", startsOn: "2026-11-01" }],
        events: [
          event({ id: "attended", startsAt: "2026-11-10T18:30", status: "going", debrief: debrief({ attended: true }) }),
          event({ id: "skipped", startsAt: "2026-11-12T18:30", status: "going", debrief: debrief({ attended: false }) }),
          // Marked going but not debriefed yet: going isn't showing up.
          event({ id: "going", startsAt: "2026-11-20T18:30", status: "going" }),
          event({ id: "not-going", startsAt: "2026-11-21T18:30" }),
          // Attended, but last month.
          event({ id: "october", startsAt: "2026-10-30T18:30", status: "going", debrief: debrief({ attended: true }) }),
        ],
      });

      expect(networking(state, "2026-11-26T12:00:00Z").progress).toMatchObject({
        periodStart: "2026-11-01",
        periodEnd: "2026-11-30",
        done: 1,
        target: 2,
      });
    });

    it("builds a Streak from attended Events", () => {
      const state = jobHunt({
        commitments: [{ track: "networking", target: 1, period: "week", startsOn: "2026-11-09" }],
        events: [
          event({ id: "week-1", startsAt: "2026-11-10T18:30", status: "going", debrief: debrief() }),
          event({ id: "week-2", startsAt: "2026-11-19T18:30", status: "going", debrief: debrief() }),
        ],
      });

      expect(networking(state, "2026-11-26T12:00:00Z").streak).toEqual({ count: 2, freezes: 0 });
    });

    it("counts Conversations on the day they happened, alongside attended Events", () => {
      const state = jobHunt({
        commitments: [{ track: "networking", target: 3, period: "week", startsOn: "2026-11-23" }],
        events: [event({ startsAt: "2026-11-24T18:30", status: "going", debrief: debrief() })],
        conversations: [
          conversation({ id: "monday", date: "2026-11-23" }),
          conversation({ id: "wednesday", date: "2026-11-25" }),
          // Last week.
          conversation({ id: "sunday", date: "2026-11-22" }),
        ],
      });

      expect(networking(state, "2026-11-26T12:00:00Z").progress).toMatchObject({ done: 3, target: 3 });
    });
  });

  describe("Application Commitment progress", () => {
    function applicationTrack(state: JobHuntState, now: string) {
      return evaluate(state, new Date(now)).tracks.find((t) => t.track === "application")!;
    }

    it("counts Applications by the date they were applied", () => {
      const state = jobHunt({
        commitments: [{ track: "application", target: 5, period: "week", startsOn: "2026-11-02" }],
        applications: [
          application({ id: "monday", appliedOn: "2026-11-23" }),
          // Its status doesn't matter: a rejected Application was still sent.
          application({ id: "wednesday", appliedOn: "2026-11-25", status: "rejected" }),
          application({ id: "last-week", appliedOn: "2026-11-22" }),
        ],
      });

      expect(applicationTrack(state, "2026-11-26T12:00:00Z").progress).toMatchObject({
        periodStart: "2026-11-23",
        periodEnd: "2026-11-29",
        done: 2,
        target: 5,
      });
    });
  });

  describe("No Response", () => {
    /** The Application with `id` as the dashboard is shown it at `now`. */
    function listed(state: JobHuntState, now: string, id = "acme") {
      return evaluate(state, new Date(now)).applications.find((a) => a.id === id)!;
    }

    it("is the status of an Application left at Applied for 30 days", () => {
      const state = jobHunt({ applications: [application({ appliedOn: "2026-10-27", statusChangedOn: "2026-10-27" })] });

      // 29 days after 27 October is 25 November; 30 days is 26 November.
      expect(listed(state, "2026-11-25T12:00:00Z").status).toBe("applied");
      expect(listed(state, "2026-11-26T12:00:00Z").status).toBe("noResponse");
    });

    it("counts the 30 days from the last status change, so Interviewing goes quiet too", () => {
      const state = jobHunt({
        applications: [application({ appliedOn: "2026-09-01", status: "interviewing", statusChangedOn: "2026-10-27" })],
      });

      expect(listed(state, "2026-11-25T12:00:00Z").status).toBe("interviewing");
      expect(listed(state, "2026-11-26T12:00:00Z").status).toBe("noResponse");
    });

    it("never replaces Offer or Rejected, which are already an answer", () => {
      const state = jobHunt({
        applications: [
          application({ id: "offer", appliedOn: "2026-09-01", status: "offer", statusChangedOn: "2026-09-02" }),
          application({ id: "rejected", appliedOn: "2026-09-01", status: "rejected", statusChangedOn: "2026-09-02" }),
        ],
      });

      expect(listed(state, "2026-11-26T12:00:00Z", "offer").status).toBe("offer");
      expect(listed(state, "2026-11-26T12:00:00Z", "rejected").status).toBe("rejected");
    });
  });

  describe("Events", () => {
    it("lists Events soonest first", () => {
      const state = jobHunt({
        events: [event({ id: "later", startsAt: "2026-12-03T18:00" }), event({ id: "sooner", startsAt: "2026-12-01T09:30" })],
      });

      expect(evaluate(state, new Date("2026-11-26T12:00:00Z")).events.map((e) => e.id)).toEqual(["sooner", "later"]);
    });

    it("gives each Event a Google Calendar link prefilled with its details, in the job seeker's time zone", () => {
      const state = jobHunt({
        settings: { timeZone: "America/New_York", onboardedAt: null },
        events: [
          event({
            name: "Tampa JS & Friends",
            startsAt: "2026-12-03T18:30",
            location: "Embarc Collective, Tampa",
            url: "https://www.meetup.com/tampa-js/events/1",
          }),
        ],
      });

      const [listed] = evaluate(state, new Date("2026-11-26T12:00:00Z")).events;
      const link = new URL(listed.calendarUrl);
      expect(link.origin + link.pathname).toBe("https://calendar.google.com/calendar/render");
      expect(Object.fromEntries(link.searchParams)).toEqual({
        action: "TEMPLATE",
        text: "Tampa JS & Friends",
        // Two hours from the start, since Events don't say when they end.
        dates: "20261203T183000/20261203T203000",
        ctz: "America/New_York",
        location: "Embarc Collective, Tampa",
        details: "https://www.meetup.com/tampa-js/events/1",
      });
    });

    it("marks Events whose date has passed in the job seeker's time zone as past", () => {
      const state = jobHunt({
        settings: { timeZone: "America/New_York", onboardedAt: null },
        events: [event({ id: "yesterday", startsAt: "2026-11-24T18:30" }), event({ id: "today", startsAt: "2026-11-25T08:00" })],
      });

      // 23:00 on 25 November in New York, though it's already the 26th in UTC.
      const listed = evaluate(state, new Date("2026-11-26T04:00:00Z")).events;
      expect(listed.map((e) => [e.id, e.isPast])).toEqual([
        ["yesterday", true],
        ["today", false],
      ]);
    });

    it("leaves the location and details out of the calendar link when the Event has none", () => {
      const state = jobHunt({ events: [event({ startsAt: "2026-12-31T23:00", location: null, url: null })] });

      const link = new URL(evaluate(state, new Date("2026-11-26T12:00:00Z")).events[0].calendarUrl);
      // An Event late in the evening ends the next day.
      expect(link.searchParams.get("dates")).toBe("20261231T230000/20270101T010000");
      expect(link.searchParams.has("location")).toBe(false);
      expect(link.searchParams.has("details")).toBe(false);
    });
  });

  describe("Contacts and Conversations", () => {
    const now = new Date("2026-11-26T12:00:00Z");

    it("lists Contacts by name, ignoring case", () => {
      const state = jobHunt({
        contacts: [contact({ id: "grace", name: "Grace Hopper" }), contact({ id: "ada", name: "ada Lovelace" })],
      });

      expect(evaluate(state, now).contacts.map((c) => c.id)).toEqual(["ada", "grace"]);
    });

    it("lists the Contacts met at each Event with it", () => {
      const state = jobHunt({
        events: [event({ id: "tampa-js" }), event({ id: "other", startsAt: "2026-11-25T18:30" })],
        contacts: [contact({ id: "ada", eventId: "tampa-js" }), contact({ id: "by-hand", eventId: null })],
      });

      const events = evaluate(state, now).events;
      expect(events.map((e) => [e.id, e.contactsMet.map((c) => c.id)])).toEqual([
        ["tampa-js", ["ada"]],
        ["other", []],
      ]);
    });

    it("shows each Application's Referral, and the Applications each Contact led to", () => {
      const state = jobHunt({
        contacts: [contact({ id: "ada" }), contact({ id: "grace", name: "Grace Hopper" })],
        applications: [
          application({ id: "acme", appliedOn: "2026-11-20", referralContactId: "ada" }),
          application({ id: "globex", company: "Globex", appliedOn: "2026-11-24", referralContactId: "ada" }),
          application({ id: "initech", company: "Initech", appliedOn: "2026-11-25" }),
        ],
      });

      const { applications, contacts } = evaluate(state, now);
      expect(applications.map((a) => [a.id, a.referral?.name ?? null])).toEqual([
        ["initech", null],
        ["globex", "Ada Lovelace"],
        ["acme", "Ada Lovelace"],
      ]);
      expect(contacts.map((c) => [c.id, c.applicationsLedTo.map((a) => a.company)])).toEqual([
        ["ada", ["Globex", "Acme"]],
        ["grace", []],
      ]);
    });

    it("lists Conversations most recent first", () => {
      const state = jobHunt({
        conversations: [
          conversation({ id: "older", date: "2026-11-10" }),
          conversation({ id: "newest", date: "2026-11-25" }),
          conversation({ id: "middle", date: "2026-11-18" }),
        ],
      });

      expect(evaluate(state, now).conversations.map((c) => c.id)).toEqual(["newest", "middle", "older"]);
    });
  });

  describe("Event Debriefs", () => {
    function pendingDebriefs(state: JobHuntState, now: string) {
      return evaluate(state, new Date(now)).pendingDebriefs.map((e) => e.id);
    }

    it("is pending for a going Event once its date has passed", () => {
      const state = jobHunt({ events: [event({ startsAt: "2026-11-24T18:30", status: "going" })] });

      expect(pendingDebriefs(state, "2026-11-25T09:00:00Z")).toEqual(["tampa-js"]);
    });

    it("isn't pending until the Event's date has passed in the job seeker's time zone", () => {
      const state = jobHunt({
        settings: { timeZone: "America/New_York", onboardedAt: null },
        events: [event({ startsAt: "2026-11-24T18:30", status: "going" })],
      });

      // 23:59 on the Event's day in New York, though it's already the next day in UTC.
      expect(pendingDebriefs(state, "2026-11-25T04:59:00Z")).toEqual([]);
      // Midnight in New York: the Event's date has passed.
      expect(pendingDebriefs(state, "2026-11-25T05:00:00Z")).toEqual(["tampa-js"]);
    });

    it("isn't pending for an Event the job seeker wasn't going to", () => {
      const state = jobHunt({ events: [event({ startsAt: "2026-11-24T18:30", status: "notGoing" })] });

      expect(pendingDebriefs(state, "2026-11-25T09:00:00Z")).toEqual([]);
    });

    it("isn't pending once the Event Debrief is filled in", () => {
      const state = jobHunt({ events: [event({ startsAt: "2026-11-24T18:30", status: "going", debrief: debrief() })] });

      expect(pendingDebriefs(state, "2026-11-25T09:00:00Z")).toEqual([]);
    });
  });

  describe("Achievements", () => {
    const now = "2026-11-26T12:00:00Z";

    it("hasn't earned First Solve before any problem is checked off", () => {
      expect(achievement(jobHunt(), now, "firstSolve")).toMatchObject({
        name: "First Solve",
        earnedAt: null,
        isNew: false,
      });
    });

    it("newly earns First Solve when the first problem is checked off", () => {
      const state = jobHunt({ solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-25T09:00:00Z" }] });

      expect(achievement(state, now, "firstSolve")).toMatchObject({ earnedAt: "2026-11-26T12:00:00.000Z", isNew: true });
    });

    it("lists each Track's Achievements under it and the Streak ones under no Track", () => {
      const achievements = evaluate(jobHunt(), new Date(now)).achievements;
      const trackOf = (id: string) => achievements.find((a) => a.id === id)?.track;

      // First Push, 4 Milestone, 7 Networking, 10 Application, First Solve, 18 Category Cleared, Halfway There, Blind 75, 4 Streak, Full House
      expect(achievements).toHaveLength(48);
      expect(["firstPush", "mvpShipped", "firstRealUser", "rightOnTime", "comeback"].map(trackOf)).toEqual(Array(5).fill("project"));
      expect(["showedUp", "helloWorld", "inTheWild", "theyWroteBack", "regular5", "regular10", "regular25"].map(trackOf)).toEqual(
        Array(7).fill("networking"),
      );
      const application = ["shotTaken", "volume10", "volume25", "volume50", "volume100", "warmIntro", "callback", "thickSkin", "offer", "hired"];
      expect(application.map(trackOf)).toEqual(Array(10).fill("application"));
      expect(["firstSolve", "categoryCleared:stack", "halfwayThere", "blind75"].map(trackOf)).toEqual(Array(4).fill("interviewPrep"));
      expect(["onFire", "unstoppable", "habitFormed", "insured", "fullHouse"].map(trackOf)).toEqual(Array(5).fill(null));
    });

    it("keeps a recorded Achievement earned, and no longer new, even after its problem is unchecked", () => {
      const recorded = [{ id: "firstSolve", earnedAt: "2026-11-25T09:00:05.000Z" }];

      const stillSolved = jobHunt({
        solvedProblems: [{ slug: "two-integer-sum", solvedAt: "2026-11-25T09:00:00Z" }],
        achievements: recorded,
      });
      expect(achievement(stillSolved, now, "firstSolve")).toMatchObject({ earnedAt: "2026-11-25T09:00:05.000Z", isNew: false });

      const unchecked = jobHunt({ achievements: recorded });
      expect(achievement(unchecked, now, "firstSolve")).toMatchObject({ earnedAt: "2026-11-25T09:00:05.000Z", isNew: false });
    });

    describe("Push-days", () => {
      it("hasn't earned First Push before any Push-day", () => {
        expect(achievement(jobHunt(), now, "firstPush")).toMatchObject({ name: "First Push", track: "project", earnedAt: null });
      });

      it("newly earns First Push on the first Push-day", () => {
        const state = jobHunt({ pushDays: { ok: true, dates: ["2026-11-25"] } });

        expect(achievement(state, now, "firstPush")).toMatchObject({ earnedAt: "2026-11-26T12:00:00.000Z", isNew: true });
      });
    });

    describe("Events attended", () => {
      /** `count` attended Events, all debriefed before `now`. */
      function attended(count: number) {
        return jobHunt({
          events: Array.from({ length: count }, (_, i) =>
            event({ id: `event-${i}`, startsAt: "2026-11-20T18:30", status: "going", debrief: debrief() }),
          ),
        });
      }

      it("earns Showed Up for the first Event attended", () => {
        expect(achievement(attended(0), now, "showedUp")).toMatchObject({ name: "Showed Up", track: "networking", earnedAt: null });
        expect(achievement(attended(1), now, "showedUp").isNew).toBe(true);
      });

      it("doesn't earn Showed Up for an Event the Event Debrief says was skipped", () => {
        const state = jobHunt({
          events: [event({ startsAt: "2026-11-20T18:30", status: "going", debrief: debrief({ attended: false }) })],
        });

        expect(achievement(state, now, "showedUp").earnedAt).toBeNull();
      });

      it("earns Regular (5), (10) and (25) at exactly 5, 10 and 25 Events attended", () => {
        for (const [id, needed] of [["regular5", 5], ["regular10", 10], ["regular25", 25]] as const) {
          expect(achievement(attended(needed - 1), now, id).earnedAt).toBeNull();
          expect(achievement(attended(needed), now, id)).toMatchObject({ name: `Regular (${needed})`, track: "networking", isNew: true });
        }
      });
    });

    describe("Contacts and Conversations", () => {
      it("earns Hello, World for the first Contact", () => {
        expect(achievement(jobHunt(), now, "helloWorld")).toMatchObject({ name: "Hello, World", track: "networking", earnedAt: null });
        expect(achievement(jobHunt({ contacts: [contact()] }), now, "helloWorld").isNew).toBe(true);
      });

      it("earns In The Wild for the first Conversation", () => {
        expect(achievement(jobHunt(), now, "inTheWild")).toMatchObject({ name: "In The Wild", track: "networking", earnedAt: null });
        expect(achievement(jobHunt({ conversations: [conversation()] }), now, "inTheWild").isNew).toBe(true);
      });

      it("earns They Wrote Back only once a Contact is marked reached out", () => {
        const notYet = jobHunt({ contacts: [contact({ reachedOut: false })] });
        expect(achievement(notYet, now, "theyWroteBack")).toMatchObject({ name: "They Wrote Back", track: "networking", earnedAt: null });

        const reachedOut = jobHunt({ contacts: [contact({ id: "ada" }), contact({ id: "grace", reachedOut: true })] });
        expect(achievement(reachedOut, now, "theyWroteBack").isNew).toBe(true);
      });
    });

    describe("Applications", () => {
      /** `count` Applications, each set to `status`. `Application["status"]` is the type of that field. */
      function applications(count: number, status: Application["status"] = "applied") {
        return Array.from({ length: count }, (_, i) => application({ id: `application-${i}`, status }));
      }

      it("earns Shot Taken for the first Application", () => {
        expect(achievement(jobHunt(), now, "shotTaken")).toMatchObject({ name: "Shot Taken", track: "application", earnedAt: null });
        expect(achievement(jobHunt({ applications: applications(1) }), now, "shotTaken").isNew).toBe(true);
      });

      it("earns Volume (10), (25), (50) and (100) at exactly that many Applications, whatever their status", () => {
        for (const needed of [10, 25, 50, 100]) {
          const id = `volume${needed}`;
          expect(achievement(jobHunt({ applications: applications(needed - 1) }), now, id).earnedAt).toBeNull();
          expect(achievement(jobHunt({ applications: applications(needed, "rejected") }), now, id)).toMatchObject({
            name: `Volume (${needed})`,
            track: "application",
            isNew: true,
          });
        }
      });

      it("earns Warm Intro for the first Application with a Referral", () => {
        expect(achievement(jobHunt({ applications: applications(3) }), now, "warmIntro")).toMatchObject({
          name: "Warm Intro",
          track: "application",
          earnedAt: null,
        });
        const referred = jobHunt({ contacts: [contact()], applications: [application({ referralContactId: "ada" })] });
        expect(achievement(referred, now, "warmIntro").isNew).toBe(true);
      });

      it("earns Callback when an Application moves to Interviewing, or straight to an Offer", () => {
        expect(achievement(jobHunt({ applications: applications(3) }), now, "callback")).toMatchObject({ name: "Callback", earnedAt: null });
        expect(achievement(jobHunt({ applications: applications(1, "interviewing") }), now, "callback").isNew).toBe(true);
        expect(achievement(jobHunt({ applications: applications(1, "offer") }), now, "callback").isNew).toBe(true);
      });

      it("earns Thick Skin at 10 Applications marked Rejected, not 9", () => {
        const nine = jobHunt({ applications: [...applications(9, "rejected"), application({ id: "waiting" })] });
        expect(achievement(nine, now, "thickSkin")).toMatchObject({ name: "Thick Skin", earnedAt: null });
        expect(achievement(jobHunt({ applications: applications(10, "rejected") }), now, "thickSkin").isNew).toBe(true);
      });

      it("doesn't count an Application gone No Response as Rejected toward Thick Skin", () => {
        const quiet = Array.from({ length: 10 }, (_, i) => application({ id: `quiet-${i}`, appliedOn: "2026-08-01", statusChangedOn: "2026-08-01" }));
        expect(achievement(jobHunt({ applications: quiet }), now, "thickSkin").earnedAt).toBeNull();
      });

      it("earns Offer! when an Application reaches Offer", () => {
        expect(achievement(jobHunt({ applications: applications(1, "interviewing") }), now, "offer")).toMatchObject({ name: "Offer!", earnedAt: null });
        expect(achievement(jobHunt({ applications: applications(1, "offer") }), now, "offer").isNew).toBe(true);
      });

      it("earns Hired only once an Offer is accepted", () => {
        expect(achievement(jobHunt({ applications: applications(1, "offer") }), now, "hired")).toMatchObject({ name: "Hired", earnedAt: null });
        const accepted = jobHunt({ applications: [application({ status: "offer", offerAccepted: true })] });
        expect(achievement(accepted, now, "hired").isNew).toBe(true);
      });
    });

    describe("Blind 75 progress", () => {
      /** Checks off the given problems, all solved the day before `now`. */
      function solved(...slugs: string[]) {
        return jobHunt({ solvedProblems: slugs.map((slug) => ({ slug, solvedAt: "2026-11-25T09:00:00Z" })) });
      }

      const twoPointers = ["is-palindrome", "three-integer-sum", "max-water-container"];

      it("earns Category Cleared for a category only once every problem in it is done", () => {
        expect(achievement(solved("is-palindrome", "three-integer-sum"), now, "categoryCleared:two-pointers")).toMatchObject({
          name: "Category Cleared: Two Pointers",
          earnedAt: null,
        });

        const state = solved(...twoPointers);
        expect(achievement(state, now, "categoryCleared:two-pointers").isNew).toBe(true);
        // Clearing one category doesn't clear another.
        expect(achievement(state, now, "categoryCleared:sliding-window").earnedAt).toBeNull();
      });

      it("has a separate Category Cleared for each of the 18 Blind 75 categories", () => {
        const ids = evaluate(jobHunt(), new Date(now)).achievements.map((a) => a.id).filter((id) => id.startsWith("categoryCleared:"));

        expect(ids).toHaveLength(18);
        expect(ids).toContain("categoryCleared:arrays-and-hashing");
        expect(ids).toContain("categoryCleared:heap-priority-queue");
        expect(ids).toContain("categoryCleared:1-d-dynamic-programming");
      });

      // Every Blind 75 slug, in checklist order, from the checklist `evaluate` returns.
      const allSlugs = evaluate(jobHunt(), new Date(now)).blind75.categories.flatMap((c) => c.problems.map((p) => p.slug));

      it("earns Halfway There at 38 of the 75 problems, not 37", () => {
        expect(achievement(solved(...allSlugs.slice(0, 37)), now, "halfwayThere").earnedAt).toBeNull();
        expect(achievement(solved(...allSlugs.slice(0, 38)), now, "halfwayThere").isNew).toBe(true);
      });

      it("earns Blind 75 only when all 75 are done", () => {
        expect(achievement(solved(...allSlugs.slice(0, 74)), now, "blind75").earnedAt).toBeNull();
        expect(achievement(solved(...allSlugs), now, "blind75").isNew).toBe(true);
      });

      it("counts only problems on the Blind 75 list", () => {
        const state = solved(...allSlugs.slice(0, 37), "not-a-blind-75-problem");

        expect(achievement(state, now, "halfwayThere").earnedAt).toBeNull();
      });
    });
  });

  describe("Nudges", () => {
    // The week of Monday 30 November to Sunday 6 December 2026.
    const applyFourAWeek = { track: "application" as const, target: 4, period: "week" as const, startsOn: "2026-11-23" };

    /** Applications sent on each of `dates`. */
    function appliedOn(...dates: string[]): Application[] {
      return dates.map((date, i) => application({ id: `app-${i}`, appliedOn: date, statusChangedOn: date }));
    }

    /** Discovery that a test leaves at never run counts as run at `instant`, so only the discovery tests see its Nudges. */
    function nudgesOn(state: JobHuntState, instant: string) {
      const discovered = {
        eventsLastDiscoveredAt: state.eventsLastDiscoveredAt ?? instant,
        jobsLastDiscoveredAt: state.jobsLastDiscoveredAt ?? instant,
      };
      return evaluate({ ...state, ...discovered }, new Date(instant)).nudges;
    }

    describe("behind pace", () => {
      it("nudges when a Commitment is behind pace mid-Period", () => {
        // Thursday: three days of the week are over, and 4 a week is about 1.7 by now.
        const nudges = nudgesOn(jobHunt({ commitments: [applyFourAWeek] }), "2026-12-03T12:00:00Z");

        expect(nudges).toEqual([expect.objectContaining({ kind: "behindPace", track: "application" })]);
      });

      it("says how far along the Commitment is and how many days are left", () => {
        const state = jobHunt({ commitments: [applyFourAWeek], applications: appliedOn("2026-12-01") });

        // Friday, with Friday, Saturday and Sunday still to go.
        const [nudge] = nudgesOn(state, "2026-12-04T12:00:00Z");

        expect(nudge.message).toContain("1 of 4 applications");
        expect(nudge.message).toContain("3 days left");
      });

      it("doesn't nudge while the Commitment is on pace", () => {
        const state = jobHunt({ commitments: [applyFourAWeek], applications: appliedOn("2026-12-01", "2026-12-02") });

        expect(nudgesOn(state, "2026-12-04T12:00:00Z")).toEqual([]);
      });

      it("doesn't count today against the job seeker", () => {
        // Monday: nothing is expected before the week's first day is over.
        const nudges = nudgesOn(jobHunt({ commitments: [applyFourAWeek] }), "2026-11-30T23:00:00Z");

        expect(nudges.filter((n) => n.kind === "behindPace")).toEqual([]);
      });

      it("doesn't nudge once the Commitment is met", () => {
        const state = jobHunt({
          commitments: [applyFourAWeek],
          applications: appliedOn("2026-11-30", "2026-11-30", "2026-11-30", "2026-11-30"),
        });

        expect(nudgesOn(state, "2026-12-06T12:00:00Z")).toEqual([]);
      });
    });

    describe("halfway check-in", () => {
      // December 2026 has 31 days, so its halfway point is 16 December.
      const networkFourAMonth = { track: "networking" as const, target: 4, period: "month" as const, startsOn: "2026-11-01" };

      /** Conversations had on each of `dates`. */
      function talkedOn(...dates: string[]): Conversation[] {
        return dates.map((date, i) => conversation({ id: `chat-${i}`, date }));
      }

      it("checks in halfway through a monthly Commitment that's on track", () => {
        const state = jobHunt({ commitments: [networkFourAMonth], conversations: talkedOn("2026-12-03", "2026-12-10") });

        const nudges = nudgesOn(state, "2026-12-16T12:00:00Z");

        expect(nudges).toEqual([expect.objectContaining({ kind: "halfway", track: "networking" })]);
        expect(nudges[0].message).toContain("2 of 4 Events or Conversations");
      });

      it("checks in halfway instead of a behind-pace Nudge when it's behind", () => {
        const nudges = nudgesOn(jobHunt({ commitments: [networkFourAMonth] }), "2026-12-16T12:00:00Z");

        expect(nudges).toEqual([expect.objectContaining({ kind: "halfway", track: "networking" })]);
        expect(nudges[0].message).toContain("0 of 4 Events or Conversations");
      });

      it("checks in only on the halfway day", () => {
        const state = jobHunt({ commitments: [networkFourAMonth], conversations: talkedOn("2026-12-03", "2026-12-10") });

        expect(nudgesOn(state, "2026-12-15T12:00:00Z")).toEqual([]);
        expect(nudgesOn(state, "2026-12-17T12:00:00Z")).toEqual([]);
      });

      it("finds the halfway day of a short month", () => {
        // February 2027 has 28 days, so its halfway point is the 15th.
        const nudges = nudgesOn(jobHunt({ commitments: [networkFourAMonth] }), "2027-02-15T12:00:00Z");

        expect(nudges).toContainEqual(expect.objectContaining({ kind: "halfway", track: "networking" }));
      });

      it("doesn't check in halfway through a weekly Commitment", () => {
        const state = jobHunt({ commitments: [applyFourAWeek], applications: appliedOn("2026-11-30", "2026-12-01") });

        // Thursday is the middle of the week, and 2 of 4 is on pace.
        expect(nudgesOn(state, "2026-12-03T12:00:00Z")).toEqual([]);
      });
    });

    describe("Monday summary", () => {
      // Monday 30 November 2026 sums up the week of 23 to 29 November.
      const monday = "2026-11-30T12:00:00Z";
      const solveTwoAWeek = { track: "interviewPrep" as const, target: 2, period: "week" as const, startsOn: "2026-11-23" };

      function summaryOn(state: JobHuntState, instant: string) {
        return nudgesOn(state, instant).find((n) => n.kind === "weeklySummary");
      }

      it("sums up the past week every Monday, Track by Track", () => {
        const state = jobHunt({
          commitments: [applyFourAWeek, solveTwoAWeek],
          applications: appliedOn("2026-11-23", "2026-11-25", "2026-11-29"),
          solvedProblems: [
            { slug: "two-integer-sum", solvedAt: "2026-11-24T10:00:00Z" },
            { slug: "valid-anagram", solvedAt: "2026-11-26T10:00:00Z" },
          ],
        });

        const summary = summaryOn(state, monday);

        expect(summary).toEqual(expect.objectContaining({ kind: "weeklySummary", track: null }));
        expect(summary!.message).toContain("3 of 4 applications");
        expect(summary!.message).toContain("2 of 2 problems");
      });

      it("counts only the past week, not this one or the one before", () => {
        const state = jobHunt({
          commitments: [applyFourAWeek],
          applications: appliedOn("2026-11-22", "2026-11-24", "2026-11-30"),
        });

        expect(summaryOn(state, monday)!.message).toContain("1 of 4 applications");
      });

      it("counts a monthly Commitment's actions in the past week", () => {
        const networkFourAMonth = { track: "networking" as const, target: 4, period: "month" as const, startsOn: "2026-11-01" };
        const state = jobHunt({
          commitments: [networkFourAMonth],
          conversations: [conversation({ id: "a", date: "2026-11-24" }), conversation({ id: "b", date: "2026-11-27" })],
        });

        expect(summaryOn(state, monday)!.message).toContain("2 Events or Conversations last week");
      });

      it("goes by the job seeker's day, not UTC's", () => {
        // 03:00 UTC on Tuesday is still Monday evening in New York.
        const state = jobHunt({
          settings: { timeZone: "America/New_York", onboardedAt: null },
          commitments: [applyFourAWeek],
          applications: appliedOn("2026-11-24"),
        });

        expect(summaryOn(state, "2026-12-01T03:00:00Z")).toBeDefined();
        expect(summaryOn(state, "2026-11-30T03:00:00Z")).toBeUndefined();
      });

      it("comes before the Commitment Nudges", () => {
        const networkFourAMonth = { track: "networking" as const, target: 4, period: "month" as const, startsOn: "2026-11-01" };
        const state = jobHunt({ commitments: [applyFourAWeek, networkFourAMonth], applications: appliedOn("2026-11-24") });

        // 30 November is also late in the month, with nothing done on the Networking Track.
        const kinds = nudgesOn(state, monday).map((n) => n.kind);

        expect(kinds).toEqual(["weeklySummary", "behindPace"]);
      });

      it("isn't sent on other days", () => {
        const state = jobHunt({ commitments: [applyFourAWeek], applications: appliedOn("2026-11-24") });

        expect(summaryOn(state, "2026-12-01T12:00:00Z")).toBeUndefined();
      });

      it("isn't sent before any Commitment has had a full week", () => {
        const startedToday = { ...applyFourAWeek, startsOn: "2026-11-30" };

        expect(summaryOn(jobHunt({ commitments: [startedToday] }), monday)).toBeUndefined();
      });
    });

    describe("pending Event Debrief", () => {
      // Tuesday 1 December 2026: the Event on 24 November is over.
      const tuesday = "2026-12-01T12:00:00Z";

      it("nudges when an Event the job seeker was going to needs its Event Debrief", () => {
        const state = jobHunt({ events: [event({ status: "going" })] });

        const nudges = nudgesOn(state, tuesday);

        expect(nudges).toEqual([expect.objectContaining({ kind: "debriefPending", track: "networking" })]);
        expect(nudges[0].message).toContain("Tampa JS Meetup");
      });

      it("rolls several pending Event Debriefs into one Nudge that names each", () => {
        const state = jobHunt({
          events: [
            event({ status: "going" }),
            event({ id: "pydata", name: "PyData Tampa", startsAt: "2026-11-25T18:00", status: "going" }),
            event({ id: "devs", name: "Devs Who Brunch", startsAt: "2026-11-28T11:00", status: "going" }),
          ],
        });

        const nudges = nudgesOn(state, tuesday);

        expect(nudges).toHaveLength(1);
        expect(nudges[0].message).toContain("Tampa JS Meetup, PyData Tampa and Devs Who Brunch");
      });

      it("doesn't nudge once the Event Debrief is filled in, or for an Event that isn't over", () => {
        const state = jobHunt({
          events: [
            event({ status: "going", debrief: debrief() }),
            event({ id: "later", startsAt: "2026-12-01T18:30", status: "going" }),
          ],
        });

        expect(nudgesOn(state, tuesday)).toEqual([]);
      });
    });

    describe("due Milestone", () => {
      // Tuesday 1 December 2026.
      const tuesday = "2026-12-01T12:00:00Z";

      it("nudges on the day a Milestone is due", () => {
        const state = jobHunt({ milestones: [{ kind: "mvp", targetDate: "2026-12-01" }] });

        const nudges = nudgesOn(state, tuesday);

        expect(nudges).toEqual([expect.objectContaining({ kind: "milestoneDue", track: null })]);
        expect(nudges[0].message).toContain("MVP Milestone");
        expect(nudges[0].message).toContain("today");
      });

      it("keeps nudging, in one Nudge, about Milestones past due", () => {
        const state = jobHunt({
          milestones: [
            { kind: "mvp", targetDate: "2026-11-20", reschedules: [{ date: "2026-11-28", note: null, rescheduledOn: "2026-11-20" }] },
            { kind: "pivotCheckpoint", targetDate: "2026-11-30" },
          ],
        });

        const nudges = nudgesOn(state, tuesday);

        expect(nudges).toHaveLength(1);
        expect(nudges[0].message).toContain("MVP Milestone** was due 3 days ago");
        expect(nudges[0].message).toContain("Pivot Checkpoint** was due 1 day ago");
      });

      it("doesn't nudge about a Milestone that's hit or not due yet", () => {
        const state = jobHunt({
          milestones: [
            { kind: "mvp", targetDate: "2026-11-20", hitOn: "2026-11-22" },
            { kind: "firstUser", targetDate: "2026-12-02" },
          ],
        });

        expect(nudgesOn(state, tuesday)).toEqual([]);
      });
    });

    describe("stale discovery", () => {
      // Tuesday 1 December 2026, 12:00 UTC.
      const tuesday = "2026-12-01T12:00:00Z";

      it("nudges when Event discovery last ran more than 7 days ago", () => {
        const state = jobHunt({ eventsLastDiscoveredAt: "2026-11-23T09:00:00Z", jobsLastDiscoveredAt: tuesday });

        const nudges = nudgesOn(state, tuesday);

        expect(nudges).toEqual([expect.objectContaining({ kind: "staleDiscovery", track: "networking" })]);
        expect(nudges[0].message).toContain("Find events");
      });

      it("nudges when Job Lead discovery last ran more than 7 days ago", () => {
        const state = jobHunt({ eventsLastDiscoveredAt: tuesday, jobsLastDiscoveredAt: "2026-11-20T09:00:00Z" });

        const nudges = nudgesOn(state, tuesday);

        expect(nudges).toEqual([expect.objectContaining({ kind: "staleDiscovery", track: "application" })]);
        expect(nudges[0].message).toContain("Find jobs");
      });

      it("doesn't nudge about discovery that ran within the past 7 days", () => {
        const state = jobHunt({
          eventsLastDiscoveredAt: "2026-11-24T13:00:00Z",
          jobsLastDiscoveredAt: "2026-11-30T09:00:00Z",
        });

        expect(nudgesOn(state, tuesday)).toEqual([]);
      });

      it("nudges about discovery that has never run", () => {
        const nudges = evaluate(jobHunt(), new Date(tuesday)).nudges;

        expect(nudges).toEqual([
          expect.objectContaining({ kind: "staleDiscovery", track: "networking" }),
          expect.objectContaining({ kind: "staleDiscovery", track: "application" }),
        ]);
        expect(nudges[0].message).toContain("haven't looked for events yet");
        expect(nudges[1].message).toContain("haven't looked for Job Leads yet");
      });
    });

    describe("all together", () => {
      it("sends every rule's Nudges in one list, pending Event Debriefs first and stale discovery last", () => {
        // Monday 30 November 2026, with something for every rule. Late in the month, with no Networking done.
        const networkFourAMonth = { track: "networking" as const, target: 4, period: "month" as const, startsOn: "2026-11-01" };
        const state = jobHunt({
          commitments: [applyFourAWeek, networkFourAMonth],
          applications: appliedOn("2026-11-24"),
          events: [event({ status: "going" })],
          milestones: [{ kind: "mvp", targetDate: "2026-11-30" }],
          eventsLastDiscoveredAt: "2026-11-01T09:00:00Z",
          jobsLastDiscoveredAt: "2026-11-01T09:00:00Z",
        });

        const kinds = nudgesOn(state, "2026-11-30T12:00:00Z").map((n) => `${n.kind}:${n.track}`);

        expect(kinds).toEqual([
          "debriefPending:networking",
          "weeklySummary:null",
          "milestoneDue:null",
          "behindPace:networking",
          "staleDiscovery:networking",
          "staleDiscovery:application",
        ]);
      });
    });
  });
});
