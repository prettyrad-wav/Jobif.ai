// Conversations: one-on-one networking chats outside an Event, such as a coffee chat or a short
// call, always with a Contact. Each one counts toward the Networking Commitment like an attended
// Event. Pure, like the rest of core.

import { parseContactDetails, type Contact, type ContactDetails } from "./contacts.ts";
import { optionalText } from "./formFields.ts";
import { isLocalDate, type LocalDate } from "./period.ts";

/** A saved Conversation. */
export interface Conversation {
  id: string;
  /** The Contact it was with. Their name is looked up, never copied here, so deleting a Contact erases it. */
  contactId: string;
  /** The day it happened, in the job seeker's time zone. It counts toward that day's Period. */
  date: LocalDate;
  notes: string;
}

/**
 * Who a new Conversation is with. A new Contact has no id until it's saved, so core returns their
 * details: the caller saves the Contact first, then the Conversation with the id that comes back.
 */
export type ConversationContact = { kind: "existing"; id: string } | { kind: "new"; details: ContactDetails };

/** A Conversation the job seeker logs, checked and ready to save. */
export interface NewConversation {
  contact: ConversationContact;
  date: LocalDate;
  notes: string;
}

export type NewConversationResult = { ok: true; conversation: NewConversation } | { ok: false; errors: string[] };

/**
 * Checks a Conversation form. It's with an existing Contact (`contactId`) or a new one
 * (`newContact`), and can't be dated after `today`.
 */
export function parseNewConversation(body: any, contacts: readonly Contact[], today: LocalDate): NewConversationResult {
  const errors: string[] = [];
  const contact = parseContact(body, contacts, errors);

  const date = body?.date;
  if (!isLocalDate(date)) errors.push("Enter the date of the Conversation.");
  else if (date > today) errors.push("Log a Conversation once it has happened, not before.");

  // `contact` is null only when there's an error, but checking it here tells TypeScript so.
  if (contact === null || errors.length > 0) return { ok: false, errors };
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  return { ok: true, conversation: { contact, date, notes } };
}

/** Works out who the Conversation is with, or adds the problems to `errors` and returns null. */
function parseContact(body: any, contacts: readonly Contact[], errors: string[]): ConversationContact | null {
  const id = optionalText(body?.contactId);

  if (body?.newContact != null) {
    if (id !== null) errors.push("Pick a Contact or add a new one, not both.");
    const result = parseContactDetails(body.newContact);
    if (result.ok) return { kind: "new", details: result.details };
    errors.push(...result.errors);
    return null;
  }
  if (id === null) {
    errors.push("Pick the Contact you talked to, or add a new one.");
    return null;
  }
  if (!contacts.some((c) => c.id === id)) {
    errors.push("That Contact doesn't exist. It may have been removed.");
    return null;
  }
  return { kind: "existing", id };
}
