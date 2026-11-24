import type { PeriodKind } from "../../../core/period.ts";
import { TRACK_ACTIONS, type Track } from "../../../core/tracks.ts";

/**
 * The target and Period inputs for one Track's Commitment, as in "[4] Push-days per [week]".
 * The parent holds the values, so onboarding and the Track card can both use it.
 * `target` is the raw text in the box, so a half-typed number doesn't jump around.
 */
export function CommitmentInputs({
  track,
  target,
  period,
  onChange,
}: {
  track: Track;
  target: string;
  period: PeriodKind;
  onChange: (target: string, period: PeriodKind) => void;
}) {
  return (
    <span className="commitment-inputs">
      <input
        type="number"
        min={1}
        step={1}
        aria-label="Target"
        value={target}
        onChange={(e) => onChange(e.target.value, period)}
      />{" "}
      {TRACK_ACTIONS[track]} per{" "}
      <select
        aria-label="Period"
        value={period}
        // A <select> gives back a plain string; `as PeriodKind` is safe because the only options are below.
        onChange={(e) => onChange(target, e.target.value as PeriodKind)}
      >
        <option value="week">week</option>
        <option value="month">month</option>
      </select>
    </span>
  );
}

/** The whole number a target box holds, or null if it isn't a valid target yet. */
export function parseTarget(target: string): number | null {
  const parsed = Number(target);
  return target.trim() !== "" && Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}
