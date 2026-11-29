import { useState } from "react";
import type { Evaluation, ListedEvent } from "../../../core/evaluate.ts";
import { formatEventTime } from "../formatEventTime.ts";
import { EventDebriefForm } from "./EventDebriefForm.tsx";

/**
 * One Event in the list. Before it happens: "Going", or undoing it. Afterwards: how it went, with
 * its Event Debrief open to edits, or "I went" for one that was never marked going.
 */
export function EventItem({
  event,
  onChangeGoing,
  onSaved,
}: {
  event: ListedEvent;
  onChangeGoing: (going: boolean) => void;
  onSaved: (evaluation: Evaluation) => void;
}) {
  const [editingDebrief, setEditingDebrief] = useState(false);

  function clickGoing() {
    // Browsers only allow a pop-up during the click itself, so the calendar opens here, before
    // the save request. Google Calendar shows the Event filled in, and the job seeker clicks Save.
    window.open(event.calendarUrl, "_blank", "noopener");
    onChangeGoing(true);
  }

  if (editingDebrief) {
    return (
      <li className="event">
        <EventDebriefForm event={event} onSaved={onSaved} onCancel={() => setEditingDebrief(false)} />
      </li>
    );
  }

  return (
    <li className={`event ${event.status}`}>
      <div className="event-details">
        <strong>{event.url ? <a href={event.url} target="_blank" rel="noreferrer">{event.name}</a> : event.name}</strong>
        <span>{formatEventTime(event.startsAt)}</span>
        {event.location && <span>{event.location}</span>}
      </div>
      {actions()}
    </li>
  );

  /**
   * The buttons and status on the right of the Event, which depend on where it is in its life.
   * A plain function called as `{actions()}`, not a component, so it needs no file of its own.
   */
  function actions() {
    if (event.debrief) {
      const met = event.contactsMet.length;
      return (
        <span className="event-actions">
          <span className="event-outcome">
            ✅ Went, talked to {event.debrief.peopleTalkedTo}
            {met > 0 && ` · ${met} ${met === 1 ? "Contact" : "Contacts"}`}
          </span>{" "}
          <button type="button" className="link-button" onClick={() => setEditingDebrief(true)}>
            Edit Debrief
          </button>
        </span>
      );
    }
    if (event.isPast) {
      // A going Event past its date has a pending Debrief, which blocks the dashboard, so only
      // Events never marked going get here. Marking one going brings up its Debrief straight away.
      return (
        <button type="button" onClick={() => onChangeGoing(true)}>
          I went
        </button>
      );
    }
    if (event.status === "going") {
      return (
        <span className="event-actions">
          ✅ Going{" "}
          <a href={event.calendarUrl} target="_blank" rel="noreferrer">
            Calendar ↗
          </a>{" "}
          <button type="button" className="link-button" onClick={() => onChangeGoing(false)}>
            Not going
          </button>
        </span>
      );
    }
    return (
      <button type="button" onClick={clickGoing}>
        Going
      </button>
    );
  }
}
