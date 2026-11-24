import type { Progress } from "../../../core/evaluate.ts";

/** Done/target for the current Period, which is always shown as in progress, never failed. */
export function ProgressBar({ progress }: { progress: Progress }) {
  const percent = Math.min(100, (progress.done / progress.target) * 100);
  return (
    <div className="progress">
      <div className="progress-bar" role="progressbar" aria-valuenow={progress.done} aria-valuemax={progress.target}>
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <p className="progress-label">
        {progress.done}/{progress.target} this {progress.period} · <span className="in-progress">in progress</span>
      </p>
    </div>
  );
}
