import { describe, expect, it } from "vitest";
import { commitmentError, withCommitmentChange } from "./commitments.ts";

// Thursday: the week began on Monday 23 November, and the month on Sunday the 1st.
const today = "2026-11-26";

describe("withCommitmentChange", () => {
  it("starts a Track's first Commitment in the current Period: a month for Networking, a week for the others", () => {
    expect(withCommitmentChange([], { track: "networking", target: 2 }, today)).toEqual([
      { track: "networking", target: 2, startsOn: "2026-11-01" },
    ]);
    for (const track of ["project", "jobSearch", "interviewPrep"] as const) {
      expect(withCommitmentChange([], { track, target: 2 }, today)).toEqual([{ track, target: 2, startsOn: "2026-11-23" }]);
    }
  });

  it("starts a change in the Track's next Period, keeping the current Commitment", () => {
    const networking = { track: "networking" as const, target: 2, startsOn: "2026-10-01" };
    const jobSearch = { track: "jobSearch" as const, target: 7, startsOn: "2026-11-02" };

    expect(withCommitmentChange([networking], { track: "networking", target: 3 }, today)).toEqual([
      networking,
      { track: "networking", target: 3, startsOn: "2026-12-01" },
    ]);
    expect(withCommitmentChange([jobSearch], { track: "jobSearch", target: 5 }, today)).toEqual([
      jobSearch,
      { track: "jobSearch", target: 5, startsOn: "2026-11-30" },
    ]);
  });

  it("replaces a change that hasn't started, and drops it when the target goes back to the current one", () => {
    const current = { track: "jobSearch" as const, target: 7, startsOn: "2026-11-02" };
    const waiting = { track: "jobSearch" as const, target: 5, startsOn: "2026-11-30" };

    expect(withCommitmentChange([current, waiting], { track: "jobSearch", target: 9 }, today)).toEqual([
      current,
      { track: "jobSearch", target: 9, startsOn: "2026-11-30" },
    ]);
    expect(withCommitmentChange([current, waiting], { track: "jobSearch", target: 7 }, today)).toEqual([current]);
  });
});

describe("commitmentError", () => {
  it("caps the Project Track at the 7 days in a week", () => {
    expect(commitmentError("project", 7)).toBeNull();
    expect(commitmentError("project", 8)).toBe("The Project Track's Commitment can be at most 7 Push-days per week.");
    expect(commitmentError("jobSearch", 8)).toBeNull();
  });
});
