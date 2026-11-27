import type { MilestoneKind, MilestoneStatus } from "../../../core/milestones.ts";
import { MilestoneCard } from "./MilestoneCard.tsx";

/** Every Milestone, with the ones waiting for a check-in first so they're seen straight away. */
export function MilestoneList({
  milestones,
  today,
  onHit,
  onReschedule,
}: {
  milestones: MilestoneStatus[];
  /** The job seeker's local date, from the server. */
  today: string;
  onHit: (kind: MilestoneKind) => void;
  onReschedule: (kind: MilestoneKind, date: string, note: string) => void;
}) {
  if (milestones.length === 0) return null;
  // `toSorted` returns a sorted copy. Sorting on a true/false difference puts the due ones first.
  const ordered = milestones.toSorted((a, b) => Number(b.due) - Number(a.due));
  const dueCount = milestones.filter((m) => m.due).length;

  return (
    <section className="milestones">
      <h2>
        Milestones
        {dueCount > 0 && <span className="due-count"> · {dueCount} waiting for a check-in</span>}
      </h2>
      <p className="hint">Missing a Milestone never breaks a Streak. Just set a new date.</p>
      <div className="milestone-cards">
        {ordered.map((milestone) => (
          <MilestoneCard
            key={milestone.kind}
            milestone={milestone}
            today={today}
            onHit={() => onHit(milestone.kind)}
            onReschedule={(date, note) => onReschedule(milestone.kind, date, note)}
          />
        ))}
      </div>
    </section>
  );
}
