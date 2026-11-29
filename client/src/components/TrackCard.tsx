import { Link } from "react-router";
import type { CommitmentChange } from "../../../core/commitments.ts";
import type { TrackSummary } from "../../../core/evaluate.ts";
// A plain `import` (not `import type`) because these are values, but they're only small lookups.
import { COUNTED_TRACKS, TRACK_NAMES } from "../../../core/tracks.ts";
import { CommitmentForm } from "./CommitmentForm.tsx";
import { ProgressBar } from "./ProgressBar.tsx";
import { StreakFlame } from "./StreakFlame.tsx";

// `{ summary: TrackSummary; ... }` describes the props this component takes.
// `(change: CommitmentChange) => void` is the type of a function that takes a Commitment change
// and returns nothing. `problem?:` means the prop can be left out.
export function TrackCard({
  summary,
  problem,
  onSaveCommitment,
}: {
  summary: TrackSummary;
  /** Why this Track's actions couldn't be counted, such as the Project Track with no repo linked. */
  problem?: string | null;
  onSaveCommitment: (change: CommitmentChange) => void;
}) {
  const { track, commitment, progress, streak, upcomingCommitment } = summary;

  return (
    <article className="track-card">
      <header className="track-card-header">
        <h2>{TRACK_NAMES[track]} Track</h2>
        {streak && <StreakFlame streak={streak} />}
      </header>
      {progress && <ProgressBar progress={progress} />}
      {commitment && problem && (
        <p className="track-problem">
          {problem} <Link to="/settings">Open Settings</Link>
        </p>
      )}
      {commitment && !COUNTED_TRACKS.includes(track) && (
        <p className="not-counted">Progress tracking for this Track is coming soon.</p>
      )}
      <CommitmentForm
        // Remount the form when the saved Commitments change, so its boxes show the new values.
        key={JSON.stringify([commitment, upcomingCommitment])}
        track={track}
        current={commitment}
        upcoming={upcomingCommitment}
        onSave={(target, period) => onSaveCommitment({ track, target, period })}
      />
    </article>
  );
}
