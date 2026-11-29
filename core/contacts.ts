// Contacts: people the job seeker met while networking, with how to reach them and where they
// met. Pure, like the rest of core: no files, no network.

import { isWebLink, optionalText } from "./formFields.ts";

/** One entry in contacts.json. */
export interface Contact {
  id: string;
  name: string;
  /** At least one of email, linkedIn, phone and website is set, so there's always a way to reach them. */
  email: string | null;
  linkedIn: string | null;
  phone: string | null;
  website: string | null;
  whereMet: string | null;
  notes: string;
  /** The Event they met at, for a Contact added in that Event's Debrief. */
  eventId: string | null;
  /** Whether they've reached out to the job seeker since. Ticked by hand. */
  reachedOut: boolean;
}

/** What the job seeker can enter or edit about a Contact. */
export type ContactDetails = Pick<Contact, "name" | "email" | "linkedIn" | "phone" | "website" | "whereMet" | "notes">;

export type ContactDetailsResult = { ok: true; details: ContactDetails } | { ok: false; errors: string[] };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]+$/;

/** Checks a Contact's details from the dashboard: a name and at least one way to reach them. */
export function parseContactDetails(body: any): ContactDetailsResult {
  const errors: string[] = [];

  const name = optionalText(body?.name);
  if (name === null) errors.push("Give the Contact a name.");

  const email = optionalText(body?.email);
  if (email !== null && !EMAIL.test(email)) errors.push("The email address doesn't look right.");

  const linkedIn = optionalText(body?.linkedIn);
  if (linkedIn !== null && !isWebLink(linkedIn)) {
    errors.push("The LinkedIn link must be a web address starting with http:// or https://.");
  }

  const phone = optionalText(body?.phone);
  if (phone !== null && !(PHONE.test(phone) && phone.replace(/\D/g, "").length >= 7)) {
    errors.push("The phone number doesn't look right.");
  }

  const website = optionalText(body?.website);
  if (website !== null && !isWebLink(website)) {
    errors.push("The website must be a web address starting with http:// or https://.");
  }

  if ([email, linkedIn, phone, website].every((way) => way === null)) {
    errors.push("Add an email, LinkedIn, phone number or website, so you can reach them.");
  }

  if (errors.length > 0) return { ok: false, errors };
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  return { ok: true, details: { name: name!, email, linkedIn, phone, website, whereMet: optionalText(body?.whereMet), notes } };
}

/** Checks a "reached out" answer from the dashboard. Returns the problem to show, or null if it's fine. */
export function reachedOutError(reachedOut: unknown): string | null {
  return typeof reachedOut === "boolean" ? null : "Say whether they've reached out with true or false.";
}
