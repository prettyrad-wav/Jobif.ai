import type { CommitmentChange } from "../../../core/commitments.ts";
import type { ChecklistProblem } from "../../../core/evaluate.ts";
import { changeCommitment, checkOffProblem, hitMilestone, rescheduleMilestone, uncheckProblem } from "../api.ts";
import { Blind75Checklist } from "../components/Blind75Checklist.tsx";
import { MilestoneList } from "../components/MilestoneList.tsx";
import { TrackCard } from "../components/TrackCard.tsx";
import { TrophyShelf } from "../components/TrophyShelf.tsx";
import { useJobHunt } from "../hooks/useJobHunt.ts";

/** The Milestones, the Track cards, the trophy shelf and the Blind 75 checklist. `update` runs a request and redraws from the answer. */
export function DashboardPage() {
  const { evaluation, update } = useJobHunt();

  function toggleProblem(problem: ChecklistProblem) {
    void update(() => (problem.solvedAt ? uncheckProblem(problem.slug) : checkOffProblem(problem.slug)));
  }

  function saveCommitment(change: CommitmentChange) {
    void update(() => changeCommitment(change));
  }

  return (
    <>
      <MilestoneList
        milestones={evaluation.milestones}
        today={evaluation.today}
        onHit={(kind) => void update(() => hitMilestone(kind))}
        onReschedule={(kind, date, note) => void update(() => rescheduleMilestone(kind, date, note))}
      />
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
