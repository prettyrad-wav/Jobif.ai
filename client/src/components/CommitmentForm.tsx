import { useState } from "react";
import type { Commitment } from "../../../core/commitments.ts";
import type { TrackSummary } from "../../../core/evaluate.ts";
import type { PeriodKind } from "../../../core/period.ts";
import { TRACK_ACTIONS, type Track } from "../../../core/tracks.ts";
import { CommitmentInputs, parseTarget } from "./CommitmentInputs.tsx";

/**
 * Sets or changes a Track's Commitment from its card. `current` is null until one is set.
 * A change waits for the next Period, so the form says when it takes over.
 */
export function CommitmentForm({
  track,
  current,
  upcoming,
  onSave,
}: {
  track: Track;
  current: Commitment | null;
  // `TrackSummary["upcomingCommitment"]` is the type of that field on TrackSummary.
  upcoming: TrackSummary["upcomingCommitment"];
  onSave: (target: number, period: PeriodKind) => void;
}) {
  // The latest saved Commitment: a change waiting for the next Period, otherwise the current one.
  const latest = upcoming ?? current;
  const [target, setTarget] = useState(String(latest?.target ?? 5));
  const [period, setPeriod] = useState<PeriodKind>(latest?.period ?? "week");
  const parsed = parseTarget(target);
  const unchanged = parsed === latest?.target && period === latest?.period;

  return (
    <form
      className="commitment-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (parsed !== null) onSave(parsed, period);
      }}
    >
      <CommitmentInputs
        track={track}
        target={target}
        period={period}
        onChange={(newTarget, newPeriod) => {
          setTarget(newTarget);
          setPeriod(newPeriod);
        }}
      />
      <button type="submit" disabled={parsed === null || unchanged}>
        {current === null ? "Set Commitment" : "Update"}
      </button>
      {upcoming && (
        <p className="upcoming">
          Changes to {upcoming.target} {TRACK_ACTIONS[track]} per {upcoming.period} from {formatDate(upcoming.startsOn)}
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
