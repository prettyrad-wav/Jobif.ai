import type { DiscoveryStatus } from "../../../core/discovery.ts";
import type { Evaluation, ListedEvent } from "../../../core/evaluate.ts";
import { AddEventForm } from "./AddEventForm.tsx";
import { DiscoveryPanel } from "./DiscoveryPanel.tsx";
import { EventItem } from "./EventItem.tsx";

/**
 * The Networking Track's Events: a button to find more, what's coming up, what's past, and a form to
 * add one. `onDiscovered` reloads the dashboard once the job seeker's agent has found more.
 */
export function EventsSection({
  events,
  discovery,
  onChangeGoing,
  onSaved,
  onDiscovered,
}: {
  events: ListedEvent[];
  discovery: DiscoveryStatus;
  onChangeGoing: (event: ListedEvent, going: boolean) => void;
  onSaved: (evaluation: Evaluation) => void;
  onDiscovered: () => void;
}) {
  // Core decides which Events are past, in the job seeker's saved time zone, so this list always
  // agrees with when an Event Debrief comes due. Past ones show most recent first.
  const upcoming = events.filter((e) => !e.isPast);
  // Events the Debrief says they skipped are left out: there's nothing more to do with them.
  const past = events.filter((e) => e.isPast && e.debrief?.attended !== false).reverse();

  const list = (shown: ListedEvent[]) => (
    <ul className="events">
      {shown.map((event) => (
        <EventItem key={event.id} event={event} onChangeGoing={(going) => onChangeGoing(event, going)} onSaved={onSaved} />
      ))}
    </ul>
  );

  return (
    <section className="events-section">
      <h2>Events</h2>
      <DiscoveryPanel
        kind="events"
        buttonLabel="Find events"
        runningLabel="Finding events…"
        noun="events"
        slashCommand="/find-events"
        lastRun={discovery}
        onFinished={onDiscovered}
      />
      {upcoming.length > 0 ? (
        list(upcoming)
      ) : (
        <p className="hint">No upcoming Events yet. Find some, or add one you've heard about below.</p>
      )}
      {past.length > 0 && (
        <details>
          <summary>Past Events ({past.length})</summary>
          {list(past)}
        </details>
      )}
      <AddEventForm onSaved={onSaved} />
    </section>
  );
}
