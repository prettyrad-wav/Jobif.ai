import { useState, type FormEvent } from "react";
import type { Evaluation } from "../../../core/evaluate.ts";
import { addEvent, errorMessages } from "../api.ts";
import { FormErrors } from "./FormErrors.tsx";

/** Adds an Event the job seeker heard about somewhere, by hand. */
export function AddEventForm({ onSaved }: { onSaved: (evaluation: Evaluation) => void }) {
  const [name, setName] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [url, setUrl] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(await addEvent({ name, startsAt, location, url }));
      setName("");
      setStartsAt("");
      setLocation("");
      setUrl("");
      setErrors([]);
    } catch (error) {
      setErrors(errorMessages(error));
    }
    setSaving(false);
  }

  return (
    <form className="add-event" onSubmit={submit}>
      <h3>Add an Event</h3>
      <label>
        Name <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label>
        {/* datetime-local sends "2026-12-03T18:30" in the computer's own time, which is what the server saves. */}
        Starts <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
      </label>
      <label>
        Location <span className="optional">(optional)</span>{" "}
        <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} />
      </label>
      <label>
        Link <span className="optional">(optional)</span>{" "}
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
      </label>
      <FormErrors errors={errors} />
      <button type="submit" disabled={saving}>
        {saving ? "Adding…" : "Add Event"}
      </button>
    </form>
  );
}
