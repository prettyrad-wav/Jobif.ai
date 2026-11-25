import { useState } from "react";
import { checkInError, MILESTONE_NAMES, type MilestoneStatus } from "../../../core/milestones.ts";
import { addDays } from "../../../core/period.ts";
import { formatDate } from "../dates.ts";
import { RescheduleForm } from "./RescheduleForm.tsx";

/**
 * One Milestone: its date and the dates it had before. Once its date arrives it asks for a check-in:
 * hit it, or reschedule it. The project Milestones can also be marked hit early. Which buttons show
 * comes from core's `checkInError`, the same rule the server enforces.
 */
export function MilestoneCard({
  milestone,
  today,
  onHit,
  onReschedule,
}: {
  milestone: MilestoneStatus;
  /** The job seeker's local date, from the server. */
  today: string;
  onHit: () => void;
  onReschedule: (date: string, note: string) => void;
}) {
  const [rescheduling, setRescheduling] = useState(false);
  const { kind, date, originalDate, reschedules, hitOn, due } = milestone;
  const isPivot = kind === "pivotCheckpoint";
  const canHit = checkInError(milestone, "hit") === null;
  const canReschedule = checkInError(milestone, "reschedule") === null;

  return (
    <article className={due ? "milestone-card due" : "milestone-card"}>
      <h3>{MILESTONE_NAMES[kind]}</h3>
      {hitOn ? (
        <p className="milestone-hit">✅ {isPivot ? "Reached" : "Hit"} on {formatDate(hitOn)}</p>
      ) : (
        <p>
          {due ? "Was due" : "Due"} {formatDate(date)}
        </p>
      )}

      {due && !rescheduling && (
        <p className="check-in-question">
          {isPivot
            ? "Your Pivot Checkpoint is here. Time to widen your search to adjacent roles, or move the date?"
            : "The date's here. Did you hit it?"}
        </p>
      )}

      {(canHit || canReschedule) && !rescheduling && (
        <p className="milestone-actions">
          {canHit && (
            <button type="button" className={due ? "primary" : undefined} onClick={onHit}>
              {isPivot ? "Widen my search" : due ? "Yes, I hit it!" : "Mark hit"}
            </button>
          )}
          {canReschedule && (
            <button type="button" onClick={() => setRescheduling(true)}>
              {isPivot ? "Move the date" : "Not yet: reschedule"}
            </button>
          )}
        </p>
      )}

      {rescheduling && (
        <RescheduleForm
          earliest={addDays(today, 1)}
          onCancel={() => setRescheduling(false)}
          onSave={(newDate, note) => {
            setRescheduling(false);
            onReschedule(newDate, note);
          }}
        />
      )}

      {reschedules.length > 0 && (
        <details className="date-history">
          <summary>
            Rescheduled {reschedules.length} {reschedules.length === 1 ? "time" : "times"}
          </summary>
          <ol>
            <li>Set for {formatDate(originalDate)}</li>
            {reschedules.map((r, i) => (
              <li key={i}>
                Moved to {formatDate(r.date)} on {formatDate(r.rescheduledOn)}
                {r.note && <q>{r.note}</q>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}
