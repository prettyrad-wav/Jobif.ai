// Conversations: one-on-one networking chats outside an Event, such as a coffee chat or a short
// call. Each one counts toward the Networking Commitment like an attended Event. Pure, like the rest of core.

import { parseContactDetails, type Contact, type ContactDetails } from "./contacts.ts";
import { optionalText } from "./formFields.ts";
import { isLocalDate, type LocalDate } from "./period.ts";

/** One entry in conversations.json. */
export interface Conversation {
  /** Stable, so the dashboard and the agent skills can refer to the same Conversation. */
  id: string;
  /** Who it was with, by name. */
  who: string;
  /** The day it happened, in the job seeker's time zone. It counts toward that day's Period. */
  date: LocalDate;
  notes: string;
  /** The Contact it was with, or null for someone who isn't a Contact. */
  contactId: string | null;
}

/** A Conversation as the job seeker logs it: everything but the id, which the server gives it. */
export type NewConversation = Omit<Conversation, "id">;

/** A Conversation to log, and a new Contact to add and link it to, if one was entered. */
export type NewConversationResult =
  | { ok: true; conversation: NewConversation; newContact: ContactDetails | null }
  | { ok: false; errors: string[] };

/**
 * Checks a Conversation the dashboard sends. It's with an existing Contact (`contactId`), a new
 * one (`newContact`), or someone who isn't a Contact (`who`). It can't be dated after `today`.
 */
export function parseNewConversation(body: any, contacts: readonly Contact[], today: LocalDate): NewConversationResult {
  const errors: string[] = [];

  let who: string | null = null;
  let contactId: string | null = null;
  let newContact: ContactDetails | null = null;
  const linkedId = optionalText(body?.contactId);
  if (body?.newContact != null) {
    if (linkedId !== null) errors.push("Pick a Contact or add a new one, not both.");
    const result = parseContactDetails(body.newContact);
    if (result.ok) {
      newContact = result.details;
      who = newContact.name;
    } else {
      errors.push(...result.errors);
    }
  } else if (linkedId !== null) {
    const contact = contacts.find((c) => c.id === linkedId);
    if (contact) {
      contactId = contact.id;
      who = contact.name;
    } else {
      errors.push("That Contact doesn't exist. It may have been removed.");
    }
  } else {
    who = optionalText(body?.who);
    if (who === null) errors.push("Say who the Conversation was with.");
  }

  const date = body?.date;
  if (!isLocalDate(date)) errors.push("Enter the date of the Conversation.");
  else if (date > today) errors.push("Log a Conversation once it has happened, not before.");

  if (errors.length > 0) return { ok: false, errors };
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  return { ok: true, conversation: { who: who!, date, notes, contactId }, newContact };
}
