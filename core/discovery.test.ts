import { describe, expect, it } from "vitest";
import { discoveryStatus } from "./discovery.ts";

describe("discovery staleness", () => {
  const now = new Date("2026-11-25T12:00:00Z");

  it("is stale when discovery has never run", () => {
    expect(discoveryStatus(null, now)).toEqual({ lastRunAt: null, isStale: true });
  });

  it("is fresh within 7 days of the last run", () => {
    expect(discoveryStatus("2026-11-18T12:00:01Z", now)).toEqual({ lastRunAt: "2026-11-18T12:00:01Z", isStale: false });
  });

  it("is stale once 7 days have passed since the last run", () => {
    expect(discoveryStatus("2026-11-18T12:00:00Z", now).isStale).toBe(true);
  });
});
