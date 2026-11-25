import { useState } from "react";

/** A new date for a Milestone, and an optional note on why it moved. */
export function RescheduleForm({
  earliest,
  onSave,
  onCancel,
}: {
  /** The first date the picker offers: the day after the server's today. */
  earliest: string;
  onSave: (date: string, note: string) => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");

  return (
    <form
      className="reschedule-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (date) onSave(date, note);
      }}
    >
      <label>
        New date <input type="date" min={earliest} value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label>
        What changed? <span className="optional">(optional)</span>
        <textarea value={note} maxLength={500} rows={2} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p className="milestone-actions">
        <button type="submit" className="primary" disabled={!date}>
          Save new date
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </p>
    </form>
  );
}
