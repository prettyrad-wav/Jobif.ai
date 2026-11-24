import { describe, expect, it } from "vitest";
// `type JobHuntState` inside the braces imports just that name as a type, next to the normal `evaluate` import.
import { evaluate, type JobHuntState } from "./evaluate.ts";

// `Partial<JobHuntState>` is a JobHuntState where every field is optional, so a test passes only what it cares about.
function jobHunt(overrides: Partial<JobHuntState> = {}): JobHuntState {
  return {
    settings: { timeZone: "UTC", onboardedAt: null },
    commitments: [],
    solvedProblems: [],
    ...overrides,
  };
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

  describe("Commitments on Tracks that don't count actions yet", () => {
    it("shows the Commitment without progress", () => {
      const state = jobHunt({ commitments: [{ track: "project", target: 4, period: "week" }] });

      const project = evaluate(state, new Date("2026-11-26T12:00:00Z")).tracks.find((t) => t.track === "project");
      expect(project).toEqual({
        track: "project",
        commitment: { track: "project", target: 4, period: "week" },
        progress: null,
      });
    });
  });

  describe("Interview Prep Commitment progress", () => {
    it("counts problems solved in the current weekly Period against the target", () => {
      const state = jobHunt({
        commitments: [{ track: "interviewPrep", target: 5, period: "week" }],
        solvedProblems: [
          { slug: "two-integer-sum", solvedAt: "2026-11-23T09:00:00Z" }, // Monday
          { slug: "is-anagram", solvedAt: "2026-11-25T18:00:00Z" }, // Wednesday
          { slug: "duplicate-integer", solvedAt: "2026-11-20T10:00:00Z" }, // last Friday
        ],
      });

      // Wednesday 26 November 2026
      expect(interviewPrep(state, "2026-11-26T12:00:00Z").progress).toEqual({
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
        commitments: [{ track: "interviewPrep", target: 3, period: "week" }],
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
      const commitments = [{ track: "interviewPrep" as const, target: 3, period: "week" as const }];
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
        commitments: [{ track: "interviewPrep", target: 12, period: "month" }],
        solvedProblems: [
          { slug: "two-integer-sum", solvedAt: "2026-12-01T05:00:00Z" }, // 00:00 on 1 December in New York
          { slug: "is-anagram", solvedAt: "2026-12-31T23:00:00Z" }, // 18:00 on 31 December in New York
          { slug: "duplicate-integer", solvedAt: "2026-12-01T04:59:00Z" }, // 23:59 on 30 November in New York
          { slug: "anagram-groups", solvedAt: "2027-01-01T05:00:00Z" }, // 00:00 on 1 January in New York
        ],
      });

      expect(interviewPrep(state, "2026-12-15T12:00:00Z").progress).toEqual({
        periodStart: "2026-12-01",
        periodEnd: "2026-12-31",
        done: 2,
        target: 12,
        status: "inProgress",
      });
    });

    it("ends February on its last day, including in leap years", () => {
      const commitments = [{ track: "interviewPrep" as const, target: 4, period: "month" as const }];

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
      const commitments = [{ track: "interviewPrep" as const, target: 1, period: "week" as const }];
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
});
