import { useState } from "react";

/** Sets or updates a weekly Commitment's target. `current` is null until one is set. */
export function CommitmentForm({ current, onSave }: { current: number | null; onSave: (target: number) => void }) {
  const [target, setTarget] = useState(String(current ?? 5));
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
      <button type="submit" disabled={!valid || parsed === current}>
        {current === null ? "Set Commitment" : "Update"}
      </button>
    </form>
  );
}
