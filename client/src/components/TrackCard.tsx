import type { PeriodKind, Track, TrackSummary } from "../../../core/evaluate.ts";
// A plain `import` (not `import type`) because these are values, but they're only small lookups.
import { COUNTED_TRACKS, TRACK_NAMES } from "../../../core/evaluate.ts";
import { CommitmentForm } from "./CommitmentForm.tsx";
import { ProgressBar } from "./ProgressBar.tsx";

// `{ summary: TrackSummary; ... }` describes the props this component takes.
// `(track: Track, target: number, period: PeriodKind) => void` is the type of a function that
// takes those three arguments and returns nothing.
export function TrackCard({
  summary,
  onSaveCommitment,
}: {
  summary: TrackSummary;
  onSaveCommitment: (track: Track, target: number, period: PeriodKind) => void;
}) {
  const { track, commitment, progress } = summary;

  return (
    <article className="track-card">
      <h2>{TRACK_NAMES[track]} Track</h2>
      {commitment && progress && <ProgressBar progress={progress} period={commitment.period} />}
      {commitment && !COUNTED_TRACKS.includes(track) && (
        <p className="not-counted">Progress tracking for this Track is coming soon.</p>
      )}
      <CommitmentForm
        // Remount the form when the saved Commitment changes, so its boxes show the new values.
        key={`${commitment?.target}-${commitment?.period}`}
        track={track}
        current={commitment}
        onSave={(target, period) => onSaveCommitment(track, target, period)}
      />
    </article>
  );
}
