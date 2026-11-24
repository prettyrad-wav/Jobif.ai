import type { Track, TrackSummary } from "../../../core/evaluate.ts";
// A plain `import` (not `import type`) because this is a value, but it's only a small array.
import { COUNTED_TRACKS } from "../../../core/evaluate.ts";
import { CommitmentForm } from "./CommitmentForm.tsx";
import { ProgressBar } from "./ProgressBar.tsx";
import { StreakFlame } from "./StreakFlame.tsx";

const TRACK_NAMES: Record<Track, string> = {
  project: "Project",
  networking: "Networking",
  application: "Application",
  interviewPrep: "Interview Prep",
};

// `{ summary: TrackSummary; ... }` describes the props this component takes.
// `(track: Track, target: number) => void` is the type of a function that takes those two
// arguments and returns nothing.
export function TrackCard({
  summary,
  onSaveCommitment,
}: {
  summary: TrackSummary;
  onSaveCommitment: (track: Track, target: number) => void;
}) {
  const canSetCommitment = COUNTED_TRACKS.includes(summary.track);

  return (
    <article className="track-card">
      <header className="track-card-header">
        <h2>{TRACK_NAMES[summary.track]} Track</h2>
        {summary.streak && <StreakFlame streak={summary.streak} />}
      </header>
      {summary.progress && <ProgressBar progress={summary.progress} />}
      {canSetCommitment && (
        <CommitmentForm
          current={summary.progress?.target ?? null}
          upcoming={summary.upcomingCommitment}
          onSave={(target) => onSaveCommitment(summary.track, target)}
        />
      )}
    </article>
  );
}
