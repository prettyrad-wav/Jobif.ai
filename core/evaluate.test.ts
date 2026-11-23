import { describe, expect, it } from "vitest";
import { evaluate } from "./evaluate.ts";

describe("evaluate", () => {
  it("returns the four Tracks for an empty job hunt", () => {
    const result = evaluate({}, new Date("2026-11-18T12:00:00Z"));

    expect(result.tracks.map((t) => t.track)).toEqual([
      "project",
      "networking",
      "application",
      "interviewPrep",
    ]);
  });
});
