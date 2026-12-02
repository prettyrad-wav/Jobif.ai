import { useState } from "react";
import type { Evaluation, ListedContact } from "../../../core/evaluate.ts";
import { ContactForm } from "./ContactForm.tsx";

/**
 * One Contact in the list: ways to reach them, where they met, notes, the Applications they led
 * to, and whether they've reached out.
 */
export function ContactItem({
  contact,
  onChangeReachedOut,
  onDelete,
  onSaved,
}: {
  contact: ListedContact;
  onChangeReachedOut: (reachedOut: boolean) => void;
  onDelete: () => void;
  onSaved: (evaluation: Evaluation) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="event">
        <ContactForm contact={contact} onSaved={onSaved} onCancel={() => setEditing(false)} />
      </li>
    );
  }

  function confirmDelete() {
    const referralWarning = contact.applicationsLedTo.length > 0 ? " The Applications they led to lose their Referral." : "";
    if (window.confirm(`Delete ${contact.name}? Conversations with them stay logged.${referralWarning}`)) onDelete();
  }

  const ways = [
    contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>,
    contact.phone && <a href={`tel:${contact.phone}`}>{contact.phone}</a>,
    contact.linkedIn && (
      <a href={contact.linkedIn} target="_blank" rel="noreferrer">
        LinkedIn ↗
      </a>
    ),
    contact.website && (
      <a href={contact.website} target="_blank" rel="noreferrer">
        Website ↗
      </a>
    ),
  ].filter(Boolean);

  return (
    <li className="event">
      <div className="event-details">
        <strong>{contact.name}</strong>
        <span className="contact-ways">
          {ways.map((way, i) => (
            <span key={i}>{way}</span>
          ))}
        </span>
        {contact.whereMet && <span>Met at {contact.whereMet}</span>}
        {contact.notes && <span>{contact.notes}</span>}
        {contact.applicationsLedTo.length > 0 && (
          <span>Led to {contact.applicationsLedTo.map((a) => `${a.role} at ${a.company}`).join(", ")}</span>
        )}
      </div>
      <span className="event-actions">
        <label>
          <input type="checkbox" checked={contact.reachedOut} onChange={(e) => onChangeReachedOut(e.target.checked)} /> They reached out
        </label>
        <button type="button" className="link-button" onClick={() => setEditing(true)}>
          Edit
        </button>
        <button type="button" className="link-button" onClick={confirmDelete}>
          Delete
        </button>
      </span>
    </li>
  );
}
