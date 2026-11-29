// Turning saved Contacts into form values and back.

import type { Contact } from "../../core/contacts.ts";
import type { ContactInput } from "./api.ts";

export const EMPTY_CONTACT: ContactInput = { name: "", email: "", linkedIn: "", phone: "", website: "", whereMet: "", notes: "" };

/** A saved Contact's details as form values, with blanks for what's missing. */
export function toContactInput(contact: Contact): ContactInput {
  return {
    name: contact.name,
    email: contact.email ?? "",
    linkedIn: contact.linkedIn ?? "",
    phone: contact.phone ?? "",
    website: contact.website ?? "",
    whereMet: contact.whereMet ?? "",
    notes: contact.notes,
  };
}
