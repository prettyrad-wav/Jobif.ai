import { useState, type FormEvent } from "react";
import type { Contact } from "../../../core/contacts.ts";
import type { Evaluation } from "../../../core/evaluate.ts";
import { addContact, editContact, errorMessages, type ContactInput } from "../api.ts";
import { EMPTY_CONTACT, toContactInput } from "../contactInput.ts";
import { ContactFields } from "./ContactFields.tsx";
import { FormErrors } from "./FormErrors.tsx";

/** Adds a Contact by hand, or edits `contact` when given. */
export function ContactForm({
  contact,
  onSaved,
  onCancel,
}: {
  contact?: Contact;
  onSaved: (evaluation: Evaluation) => void;
  onCancel?: () => void;
}) {
  const [details, setDetails] = useState<ContactInput>(contact ? toContactInput(contact) : EMPTY_CONTACT);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(await (contact ? editContact(contact.id, details) : addContact(details)));
      if (contact) {
        onCancel?.();
        return;
      }
      setDetails(EMPTY_CONTACT);
      setErrors([]);
    } catch (error) {
      setErrors(errorMessages(error));
    }
    setSaving(false);
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <h3>{contact ? "Edit Contact" : "Add a Contact"}</h3>
      <ContactFields value={details} onChange={setDetails} />
      <FormErrors errors={errors} />
      <div className="debrief-actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : contact ? "Save Contact" : "Add Contact"}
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
