import type { CommitmentChange } from "../../../core/commitments.ts";
import type { ChecklistProblem, Evaluation } from "../../../core/evaluate.ts";
import { changeCommitment, checkOffProblem, uncheckProblem } from "../api.ts";
import { Blind75Checklist } from "../components/Blind75Checklist.tsx";
import { TrackCard } from "../components/TrackCard.tsx";
import { TrophyShelf } from "../components/TrophyShelf.tsx";

/** The Track cards, the trophy shelf and the Blind 75 checklist. `update` runs a request and redraws from the answer. */
export function DashboardPage({
  evaluation,
  update,
}: {
  evaluation: Evaluation;
  update: (request: () => Promise<Evaluation>) => Promise<void>;
}) {
  function toggleProblem(problem: ChecklistProblem) {
    void update(() => (problem.solvedAt ? uncheckProblem(problem.slug) : checkOffProblem(problem.slug)));
  }

  function saveCommitment(change: CommitmentChange) {
    void update(() => changeCommitment(change));
  }

  return (
    <>
      <section className="tracks">
        {evaluation.tracks.map((summary) => (
          <TrackCard key={summary.track} summary={summary} onSaveCommitment={saveCommitment} />
        ))}
      </section>
      <TrophyShelf achievements={evaluation.achievements} />
      <Blind75Checklist categories={evaluation.blind75.categories} onToggle={toggleProblem} />
    </>
  );
}
