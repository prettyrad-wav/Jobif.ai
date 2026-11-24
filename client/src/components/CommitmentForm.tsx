import { useState } from "react";
import type { Commitment, PeriodKind, Track } from "../../../core/evaluate.ts";
import { CommitmentInputs, parseTarget } from "./CommitmentInputs.tsx";

/** Sets or updates a Track's Commitment from its card. `current` is null until one is set. */
export function CommitmentForm({
  track,
  current,
  onSave,
}: {
  track: Track;
  current: Commitment | null;
  onSave: (target: number, period: PeriodKind) => void;
}) {
  const [target, setTarget] = useState(String(current?.target ?? 5));
  const [period, setPeriod] = useState<PeriodKind>(current?.period ?? "week");
  const parsed = parseTarget(target);
  const unchanged = parsed === current?.target && period === current?.period;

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
    </form>
  );
}
