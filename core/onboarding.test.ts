import { describe, expect, it } from "vitest";
import { parseOnboarding } from "./onboarding.ts";

const today = "2026-11-23";

/** A complete, valid onboarding form, as the dashboard sends it. Tests override one part at a time. */
function answers(overrides: Record<string, unknown> = {}) {
  return {
    projectRepo: "prettyrad-wav/fair-schedule",
    githubToken: "github_pat_abc123",
    milestones: { mvp: "2027-01-31", firstUser: "2027-03-15", pivotCheckpoint: "2027-11-23" },
    commitments: [
      { track: "project", target: 4, period: "week" },
      { track: "networking", target: 2, period: "month" },
      { track: "application", target: 7, period: "week" },
      { track: "interviewPrep", target: 5, period: "week" },
    ],
    location: { place: "Tampa, FL", searchRadiusMiles: 25, remotePreference: "any" },
    ...overrides,
  };
}

describe("parseOnboarding", () => {
  it("accepts a complete form", () => {
    expect(parseOnboarding(answers(), today)).toEqual({
      ok: true,
      onboarding: {
        projectRepo: { owner: "prettyrad-wav", name: "fair-schedule" },
        githubToken: "github_pat_abc123",
        milestones: { mvp: "2027-01-31", firstUser: "2027-03-15", pivotCheckpoint: "2027-11-23" },
        commitments: [
          { track: "project", target: 4, period: "week" },
          { track: "networking", target: 2, period: "month" },
          { track: "application", target: 7, period: "week" },
          { track: "interviewPrep", target: 5, period: "week" },
        ],
        location: { place: "Tampa, FL", searchRadiusMiles: 25, remotePreference: "any" },
      },
    });
  });

  describe("project repo", () => {
    function projectRepo(value: unknown) {
      const result = parseOnboarding(answers({ projectRepo: value }), today);
      return result.ok ? result.onboarding.projectRepo : result.errors;
    }

    it("is optional for job seekers without a project yet", () => {
      expect(projectRepo(null)).toBeNull();
      expect(projectRepo("")).toBeNull();
      expect(projectRepo("   ")).toBeNull();
    });

    it("accepts a pasted GitHub URL as well as owner/name", () => {
      const expected = { owner: "prettyrad-wav", name: "fair-schedule" };
      expect(projectRepo(" prettyrad-wav/fair-schedule ")).toEqual(expected);
      expect(projectRepo("https://github.com/prettyrad-wav/fair-schedule")).toEqual(expected);
      expect(projectRepo("https://github.com/prettyrad-wav/fair-schedule.git")).toEqual(expected);
      expect(projectRepo("github.com/prettyrad-wav/fair-schedule/")).toEqual(expected);
    });

    it("rejects anything that isn't a GitHub owner/name", () => {
      for (const value of ["fair-schedule", "a/b/c", "owner/", "/name", "own er/name", "https://gitlab.com/a/b", 42]) {
        expect(projectRepo(value)).toEqual([expect.stringContaining("owner/name")]);
      }
    });
  });

  describe("Milestones", () => {
    function milestones(value: Record<string, unknown>) {
      const result = parseOnboarding(answers({ milestones: { ...answers().milestones, ...value } }), today);
      return result.ok ? result.onboarding.milestones : result.errors;
    }

    it("requires the MVP Milestone and First User Milestone dates", () => {
      expect(milestones({ mvp: undefined })).toEqual(["Set a date for the MVP Milestone."]);
      expect(milestones({ firstUser: "" })).toEqual(["Set a date for the First User Milestone."]);
    });

    it("makes the Pivot Checkpoint optional", () => {
      expect(milestones({ pivotCheckpoint: null })).toMatchObject({ pivotCheckpoint: null });
      expect(milestones({ pivotCheckpoint: "" })).toMatchObject({ pivotCheckpoint: null });
      expect(milestones({ pivotCheckpoint: undefined })).toMatchObject({ pivotCheckpoint: null });
    });

    it("rejects dates that aren't real calendar dates", () => {
      expect(milestones({ mvp: "2027-02-30" })).toEqual(["The MVP Milestone date isn't a valid date."]);
      expect(milestones({ firstUser: "next March" })).toEqual(["The First User Milestone date isn't a valid date."]);
      expect(milestones({ pivotCheckpoint: 20271123 })).toEqual(["The Pivot Checkpoint date isn't a valid date."]);
    });

    it("requires the First User Milestone to come after the MVP Milestone", () => {
      const error = "The First User Milestone has to come after the MVP Milestone.";
      expect(milestones({ mvp: "2027-03-15", firstUser: "2027-01-31" })).toEqual([error]);
      expect(milestones({ mvp: "2027-03-15", firstUser: "2027-03-15" })).toEqual([error]);
      expect(milestones({ mvp: "2027-03-15", firstUser: "2027-03-16" })).toMatchObject({ firstUser: "2027-03-16" });
    });

    it("rejects dates in the past, but allows today", () => {
      expect(milestones({ mvp: "2026-11-22" })).toEqual(["The MVP Milestone date can't be in the past."]);
      expect(milestones({ pivotCheckpoint: "2026-01-01" })).toEqual(["The Pivot Checkpoint date can't be in the past."]);
      expect(milestones({ mvp: today })).toMatchObject({ mvp: today });
    });
  });

  describe("Commitments", () => {
    function commitments(value: unknown) {
      const result = parseOnboarding(answers({ commitments: value }), today);
      return result.ok ? result.onboarding.commitments : result.errors;
    }
    const [project, networking, application, interviewPrep] = answers().commitments;

    it("requires a Commitment on every Track", () => {
      expect(commitments([project, networking, interviewPrep])).toEqual([
        "Set a Commitment for the Application Track.",
      ]);
      expect(commitments(undefined)).toHaveLength(4);
    });

    it("lists the Commitments in Track order, whatever order they arrive in", () => {
      expect(commitments([interviewPrep, application, networking, project])).toEqual([
        project,
        networking,
        application,
        interviewPrep,
      ]);
    });

    it("rejects a target that isn't a whole number of at least 1", () => {
      for (const target of [0, -1, 2.5, "3", null]) {
        expect(commitments([{ ...project, target }, networking, application, interviewPrep])).toEqual([
          "The Project Track's Commitment must be a whole number of at least 1.",
        ]);
      }
    });

    it("rejects a Period other than a week or a month", () => {
      expect(commitments([project, { ...networking, period: "fortnight" }, application, interviewPrep])).toEqual([
        "The Networking Track's Period must be a week or a month.",
      ]);
    });

    it("rejects an unknown Track or the same Track twice", () => {
      expect(commitments([project, networking, application, interviewPrep, { ...project, track: "cooking" }])).toEqual([
        'There\'s no "cooking" Track.',
      ]);
      expect(commitments([project, networking, application, interviewPrep, { ...project, target: 9 }])).toEqual([
        "The Project Track has more than one Commitment.",
      ]);
    });
  });

  describe("location", () => {
    function location(value: Record<string, unknown>) {
      const result = parseOnboarding(answers({ location: { ...answers().location, ...value } }), today);
      return result.ok ? result.onboarding.location : result.errors;
    }

    it("trims the place, and requires one even for remote job seekers, since Events are in person", () => {
      expect(location({ place: "  St. Petersburg, FL " })).toMatchObject({ place: "St. Petersburg, FL" });
      expect(location({ place: "   ", remotePreference: "remote" })).toEqual(["Enter your city or area."]);
    });

    it("requires a search radius of 1 to 500 whole miles", () => {
      expect(location({ searchRadiusMiles: 500 })).toMatchObject({ searchRadiusMiles: 500 });
      for (const searchRadiusMiles of [0, 501, 10.5, "25", undefined]) {
        expect(location({ searchRadiusMiles })).toEqual(["The search radius must be a whole number of miles from 1 to 500."]);
      }
    });

    it("accepts onsite, hybrid, remote or any as the remote preference", () => {
      for (const remotePreference of ["onsite", "hybrid", "remote", "any"]) {
        expect(location({ remotePreference })).toMatchObject({ remotePreference });
      }
      expect(location({ remotePreference: "mars" })).toEqual(["Choose a remote preference."]);
    });
  });

  describe("GitHub token", () => {
    function githubToken(value: unknown) {
      const result = parseOnboarding(answers({ githubToken: value }), today);
      return result.ok ? result.onboarding.githubToken : result.errors;
    }

    it("is optional, and trimmed when given", () => {
      expect(githubToken(undefined)).toBeNull();
      expect(githubToken("  ")).toBeNull();
      expect(githubToken(" github_pat_abc123\n")).toBe("github_pat_abc123");
    });

    it("rejects a token with spaces inside, which would break the .env file", () => {
      expect(githubToken("github_pat abc\nEVIL=1")).toEqual(["That doesn't look like a GitHub token. Paste just the token."]);
    });
  });

  it("reports every problem at once", () => {
    const result = parseOnboarding({}, today);

    expect(result.ok).toBe(false);
    expect(result.ok === false && result.errors).toEqual([
      "Set a date for the MVP Milestone.",
      "Set a date for the First User Milestone.",
      "Set a Commitment for the Project Track.",
      "Set a Commitment for the Networking Track.",
      "Set a Commitment for the Application Track.",
      "Set a Commitment for the Interview Prep Track.",
      "Enter your city or area.",
      "The search radius must be a whole number of miles from 1 to 500.",
      "Choose a remote preference.",
    ]);
  });
});
