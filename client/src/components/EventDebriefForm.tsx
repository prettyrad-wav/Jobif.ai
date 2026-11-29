import { useState, type FormEvent } from "react";
import type { Evaluation, ListedEvent } from "../../../core/evaluate.ts";
import { completeDebrief, errorMessages, type PersonMet } from "../api.ts";
import { toContactInput } from "../contactInput.ts";
import { formatEventTime } from "../formatEventTime.ts";
import { FormErrors } from "./FormErrors.tsx";
import { PeopleMetFields } from "./PeopleMetFields.tsx";

/**
 * The Event Debrief for one Event the job seeker was going to. A pending one blocks the dashboard
 * until they say whether they went, which can't change afterwards. The other answers, and the
 * people met, can be edited later in this same form.
 * @param waiting how many Event Debriefs are pending, this one included (0 when editing)
 * @param onCancel closes the form when editing. A pending Debrief has no cancel: it must be filled in.
 */
export function EventDebriefForm({
  event,
  waiting = 0,
  onSaved,
  onCancel,
}: {
  event: ListedEvent;
  waiting?: number;
  onSaved: (evaluation: Evaluation) => void;
  onCancel?: () => void;
}) {
  const saved = event.debrief;
  // `boolean | null`: null until they pick yes or no, so neither is chosen for them on a new Debrief.
  const [attended, setAttended] = useState<boolean | null>(saved?.attended ?? null);
  const [peopleTalkedTo, setPeopleTalkedTo] = useState(String(saved?.peopleTalkedTo ?? 0));
  const [exchangedContactInfo, setExchangedContactInfo] = useState(saved?.exchangedContactInfo ?? false);
  const [leadsOrOffers, setLeadsOrOffers] = useState(saved?.leadsOrOffers ?? false);
  const [notes, setNotes] = useState(saved?.notes ?? "");
  const [people, setPeople] = useState<PersonMet[]>(() =>
    event.contactsMet.map((contact) => {
      const { whereMet, ...input } = toContactInput(contact);
      return { id: contact.id, ...input };
    }),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    // The Save button is disabled until they answer, and this check also tells TypeScript that
    // below here `attended` is a boolean, not null.
    if (attended === null) return;
    setSaving(true);
    try {
      onSaved(
        await completeDebrief(event.id, {
          attended,
          // A blank box counts as no one.
          peopleTalkedTo: peopleTalkedTo === "" ? 0 : Number(peopleTalkedTo),
          exchangedContactInfo,
          leadsOrOffers,
          notes,
          contacts: attended ? people : undefined,
        }),
      );
      onCancel?.();
    } catch (error) {
      setErrors(errorMessages(error));
      setSaving(false);
    }
  }

  return (
    <form className="debrief" onSubmit={submit}>
      <h2>{saved ? "Edit Event Debrief" : "Event Debrief"}</h2>
      <p>
        How did <strong>{event.name}</strong> go? ({formatEventTime(event.startsAt)})
        {waiting > 1 && <span className="hint"> · {waiting - 1} more after this one</span>}
      </p>

      {!saved && (
        <fieldset>
          <legend>Did you go?</legend>
          <label>
            <input type="radio" name={`attended-${event.id}`} checked={attended === true} onChange={() => setAttended(true)} />{" "}
            Yes, I went
          </label>
          <label>
            <input type="radio" name={`attended-${event.id}`} checked={attended === false} onChange={() => setAttended(false)} />{" "}
            No, I didn't make it
          </label>
        </fieldset>
      )}

      {attended && (
        <>
          <p className="hint">The rest is optional. You can come back and fill it in later.</p>
          <label>
            How many people did you talk to?{" "}
            <input type="number" min={0} step={1} value={peopleTalkedTo} onChange={(e) => setPeopleTalkedTo(e.target.value)} />
          </label>
          <label>
            <input type="checkbox" checked={exchangedContactInfo} onChange={(e) => setExchangedContactInfo(e.target.checked)} />{" "}
            I exchanged contact info with someone
          </label>
          <PeopleMetFields people={people} onChange={setPeople} />
          <label>
            <input type="checkbox" checked={leadsOrOffers} onChange={(e) => setLeadsOrOffers(e.target.checked)} /> I got a job
            lead or an offer out of it
          </label>
        </>
      )}

      <label>
        Notes <span className="optional">(optional)</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </label>

      <FormErrors errors={errors} />
      <div className="debrief-actions">
        <button type="submit" className="primary" disabled={saving || attended === null}>
          {saving ? "Saving…" : "Save Debrief"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
