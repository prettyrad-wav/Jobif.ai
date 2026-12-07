import type { Contact } from "../../../core/contacts.ts";
import type { Evaluation, ListedContact } from "../../../core/evaluate.ts";
import { ContactForm } from "./ContactForm.tsx";
import { ContactItem } from "./ContactItem.tsx";

/** The people the job seeker met while networking, and a form to add one by hand. */
export function ContactsSection({
  contacts,
  onChangeReachedOut,
  onDelete,
  onSaved,
}: {
  contacts: ListedContact[];
  onChangeReachedOut: (contact: Contact, reachedOut: boolean) => void;
  onDelete: (contact: Contact) => void;
  onSaved: (evaluation: Evaluation) => void;
}) {
  return (
    <section className="contacts-section">
      <h2>Contacts</h2>
      {contacts.length > 0 ? (
        <ul className="events">
          {contacts.map((contact) => (
            <ContactItem
              key={contact.id}
              contact={contact}
              onChangeReachedOut={(reachedOut) => onChangeReachedOut(contact, reachedOut)}
              onDelete={() => onDelete(contact)}
              onSaved={onSaved}
            />
          ))}
        </ul>
      ) : (
        <p className="hint">No Contacts yet. People you meet at Events can be added in the Event Debrief, or add someone below.</p>
      )}
      <ContactForm onSaved={onSaved} />
    </section>
  );
}
