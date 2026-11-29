import { useState, type FormEvent } from "react";
import type { Contact } from "../../../core/contacts.ts";
import type { Evaluation } from "../../../core/evaluate.ts";
import type { LocalDate } from "../../../core/period.ts";
import { errorMessages, logConversation, type ContactInput, type ConversationForm } from "../api.ts";
import { EMPTY_CONTACT } from "../contactInput.ts";
import { ContactFields } from "./ContactFields.tsx";
import { FormErrors } from "./FormErrors.tsx";

const NOT_A_CONTACT = "";
const NEW_CONTACT = "new";

/** Logs a Conversation with an existing Contact, a new one, or someone who isn't a Contact. */
export function LogConversationForm({
  contacts,
  today,
  onSaved,
}: {
  contacts: Contact[];
  today: LocalDate;
  onSaved: (evaluation: Evaluation) => void;
}) {
  /** NOT_A_CONTACT, NEW_CONTACT or a Contact's id. */
  const [withWhom, setWithWhom] = useState(NOT_A_CONTACT);
  const [who, setWho] = useState("");
  const [newContact, setNewContact] = useState<ContactInput>(EMPTY_CONTACT);
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  function form(): ConversationForm {
    if (withWhom === NEW_CONTACT) return { newContact, date, notes };
    if (withWhom === NOT_A_CONTACT) return { who, date, notes };
    return { contactId: withWhom, date, notes };
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(await logConversation(form()));
      setWithWhom(NOT_A_CONTACT);
      setWho("");
      setNewContact(EMPTY_CONTACT);
      setDate(today);
      setNotes("");
      setErrors([]);
    } catch (error) {
      setErrors(errorMessages(error));
    }
    setSaving(false);
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <h3>Log a Conversation</h3>
      <p className="hint">A coffee chat or a call outside an Event. It counts toward your Networking Commitment.</p>
      <label>
        With{" "}
        <select value={withWhom} onChange={(e) => setWithWhom(e.target.value)}>
          <option value={NOT_A_CONTACT}>Someone who isn't a Contact</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value={NEW_CONTACT}>+ New Contact</option>
        </select>
      </label>
      {withWhom === NOT_A_CONTACT && (
        <label>
          Name <input type="text" value={who} onChange={(e) => setWho(e.target.value)} required />
        </label>
      )}
      {withWhom === NEW_CONTACT && <ContactFields value={newContact} onChange={setNewContact} />}
      <label>
        When <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label>
        Notes on the Conversation <span className="optional">(optional)</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </label>
      <FormErrors errors={errors} />
      <button type="submit" disabled={saving}>
        {saving ? "Logging…" : "Log Conversation"}
      </button>
    </form>
  );
}
