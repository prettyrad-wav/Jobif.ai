import type { CommitmentChange } from "../../../core/commitments.ts";
import type { ChecklistProblem, Evaluation, ListedEvent } from "../../../core/evaluate.ts";
import { changeCommitment, checkOffProblem, setGoing, uncheckProblem } from "../api.ts";
import { Blind75Checklist } from "../components/Blind75Checklist.tsx";
import { EventDebriefForm } from "../components/EventDebriefForm.tsx";
import { EventsSection } from "../components/EventsSection.tsx";
import { TrackCard } from "../components/TrackCard.tsx";
import { TrophyShelf } from "../components/TrophyShelf.tsx";

/**
 * The Track cards, Events, the trophy shelf and the Blind 75 checklist, or a pending Event Debrief,
 * which blocks everything else until it's filled in. `update` runs a request and redraws from the answer.
 */
export function DashboardPage({
  evaluation,
  update,
  show,
}: {
  evaluation: Evaluation;
  update: (request: () => Promise<Evaluation>) => Promise<void>;
  /** Redraws from an Evaluation a form already got, for forms that send their own request so they can show its errors. */
  show: (evaluation: Evaluation) => void;
}) {
  function toggleProblem(problem: ChecklistProblem) {
    void update(() => (problem.solvedAt ? uncheckProblem(problem.slug) : checkOffProblem(problem.slug)));
  }

  function saveCommitment(change: CommitmentChange) {
    void update(() => changeCommitment(change));
  }

  function changeGoing(event: ListedEvent, going: boolean) {
    void update(() => setGoing(event.id, going));
  }

  const [pending] = evaluation.pendingDebriefs;
  if (pending) {
    return (
      <EventDebriefForm
        // A new key for each Event starts the form empty again for the next pending Debrief.
        key={pending.id}
        event={pending}
        waiting={evaluation.pendingDebriefs.length}
        onSaved={show}
      />
    );
  }

  return (
    <>
      <section className="tracks">
        {evaluation.tracks.map((summary) => (
          <TrackCard key={summary.track} summary={summary} onSaveCommitment={saveCommitment} />
        ))}
      </section>
      <EventsSection events={evaluation.events} onChangeGoing={changeGoing} onSaved={show} />
      <TrophyShelf achievements={evaluation.achievements} />
      <Blind75Checklist categories={evaluation.blind75.categories} onToggle={toggleProblem} />
    </>
  );
}
