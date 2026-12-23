import { describe, expect, it } from "vitest";
import type { Contact } from "./contacts.ts";
import { parseNewConversation } from "./conversations.ts";

const today = "2026-11-26";

const ada: Contact = {
  id: "ada",
  name: "Ada Lovelace",
  email: "ada@example.com",
  linkedIn: null,
  phone: null,
  website: null,
  whereMet: null,
  notes: "",
  eventId: null,
  reachedOut: false,
};

/** Checks a Conversation form, with Ada as the only saved Contact. */
function parse(body: unknown) {
  return parseNewConversation(body, [ada], today);
}

describe("parseNewConversation", () => {
  it("accepts a Conversation with an existing Contact", () => {
    expect(parse({ contactId: "ada", date: "2026-11-25", notes: " Talked about React. " })).toEqual({
      ok: true,
      conversation: { contact: { kind: "existing", id: "ada" }, date: "2026-11-25", notes: "Talked about React." },
    });
  });

  it("accepts a Conversation with a new Contact, returning their details to save first", () => {
    expect(parse({ newContact: { name: "Grace Hopper", email: "grace@example.com" }, date: today })).toEqual({
      ok: true,
      conversation: {
        contact: {
          kind: "new",
          details: {
            name: "Grace Hopper",
            email: "grace@example.com",
            linkedIn: null,
            phone: null,
            website: null,
            whereMet: null,
            notes: "",
          },
        },
        date: today,
        notes: "",
      },
    });
  });

  it("requires a Contact: a name alone isn't enough", () => {
    const errors = ["Pick the Contact you talked to, or add a new one."];

    expect(parse({ date: today })).toEqual({ ok: false, errors });
    expect(parse({ who: "Grace Hopper", date: today })).toEqual({ ok: false, errors });
  });

  it("rejects an existing Contact and a new one together", () => {
    expect(parse({ contactId: "ada", newContact: { name: "Grace Hopper", email: "grace@example.com" }, date: today })).toEqual({
      ok: false,
      errors: ["Pick a Contact or add a new one, not both."],
    });
  });

  it("rejects a Contact that doesn't exist", () => {
    expect(parse({ contactId: "nobody", date: today })).toEqual({
      ok: false,
      errors: ["That Contact doesn't exist. It may have been removed."],
    });
  });

  it("reports a new Contact's problems along with the date's", () => {
    expect(parse({ newContact: { name: "Grace Hopper" }, date: "2026-11-27" })).toEqual({
      ok: false,
      errors: [
        "Add an email, LinkedIn, phone number or website, so you can reach them.",
        "Log a Conversation once it has happened, not before.",
      ],
    });
  });
});
