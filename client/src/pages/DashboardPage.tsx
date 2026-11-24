import type { ChecklistProblem, Evaluation, PeriodKind, Track } from "../../../core/evaluate.ts";
import { Blind75Checklist } from "../components/Blind75Checklist.tsx";
import { TrackCard } from "../components/TrackCard.tsx";

/** The Track cards and the Blind 75 checklist. `request` sends a change and redraws from the answer. */
export function DashboardPage({
  evaluation,
  request,
}: {
  evaluation: Evaluation;
  request: (method: string, path: string, body?: unknown) => Promise<void>;
}) {
  function toggleProblem(problem: ChecklistProblem) {
    const method = problem.solvedAt ? "DELETE" : "PUT";
    void request(method, `/api/interview-prep/solved/${problem.slug}`);
  }

  function saveCommitment(track: Track, target: number, period: PeriodKind) {
    void request("PUT", `/api/commitments/${track}`, { target, period });
  }

  return (
    <>
      <section className="tracks">
        {evaluation.tracks.map((summary) => (
          <TrackCard key={summary.track} summary={summary} onSaveCommitment={saveCommitment} />
        ))}
      </section>
      <Blind75Checklist categories={evaluation.blind75.categories} onToggle={toggleProblem} />
    </>
  );
}
