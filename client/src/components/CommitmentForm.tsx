import { useState } from "react";
import type { TrackSummary } from "../../../core/evaluate.ts";

/**
 * Sets or changes a weekly Commitment's target. `current` is null until one is set.
 * A change waits for the next Period, so the form says when it takes over.
 */
export function CommitmentForm({
  current,
  upcoming,
  onSave,
}: {
  current: number | null;
  // `TrackSummary["upcomingCommitment"]` is the type of that field on TrackSummary.
  upcoming: TrackSummary["upcomingCommitment"];
  onSave: (target: number) => void;
}) {
  // The latest saved target: a change waiting for next week, otherwise the current one.
  const latest = upcoming?.target ?? current;
  const [target, setTarget] = useState(String(latest ?? 5));
  const parsed = Number(target);
  const valid = Number.isInteger(parsed) && parsed >= 1;

  return (
    <form
      className="commitment-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSave(parsed);
      }}
    >
      <label>
        <input type="number" min={1} step={1} value={target} onChange={(e) => setTarget(e.target.value)} />{" "}
        problems per week
      </label>
      <button type="submit" disabled={!valid || parsed === latest}>
        {current === null ? "Set Commitment" : "Update"}
      </button>
      {upcoming && (
        <p className="upcoming">
          Changes to {upcoming.target} per {upcoming.period} from {formatDate(upcoming.startsOn)}
        </p>
      )}
    </form>
  );
}

/** "2026-11-30" as "Mon 30 Nov". */
function formatDate(date: string): string {
  // Reading and formatting in UTC keeps the calendar date from shifting in the browser's time zone.
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
