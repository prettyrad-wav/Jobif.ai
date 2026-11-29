// Events: in-person networking events the job seeker may go to, and the Event Debrief that
// follows one they were going to. Pure, like the rest of core: no files, no network.

import { parseContactDetails, type Contact, type ContactDetails } from "./contacts.ts";
import { isWebLink, optionalText } from "./formFields.ts";
import { isLocalDate, type LocalDate } from "./period.ts";

/** The job seeker's answers in an Event Debrief. */
export interface EventDebrief {
  /** Only Events attended count toward the Networking Commitment. */
  attended: boolean;
  /** How many people they talked to. 0 if they didn't attend. */
  peopleTalkedTo: number;
  /** Whether they swapped contact info with anyone. */
  exchangedContactInfo: boolean;
  /** Whether a job lead or an offer came out of it. */
  leadsOrOffers: boolean;
  notes: string;
  /** When the Debrief was last saved, as an ISO timestamp. It can be edited after it's first filled in. */
  completedAt: string;
}

/**
 * A wall-clock time written "YYYY-MM-DDTHH:mm", such as "2026-12-03T18:30". Like LocalDate, it's
 * a plain string with a name that says what format to expect.
 */
export type LocalDateTime = string;

/** One entry in events.json. */
export interface Event {
  /** Stable, so the dashboard and the agent skills can refer to the same Event. */
  id: string;
  name: string;
  /**
   * When it starts, in the job seeker's time zone. There's no UTC offset: "18:30" means 18:30
   * wherever the job seeker lives, like on an event page.
   */
  startsAt: LocalDateTime;
  location: string | null;
  /** The Event's page, such as a Meetup or Luma link. */
  url: string | null;
  status: "notGoing" | "going";
  /** Null until the Event Debrief is filled in. */
  debrief: EventDebrief | null;
}

/** The calendar date an Event happens on. */
export function eventDate(event: Event): LocalDate {
  return event.startsAt.slice(0, 10);
}

/** Whether the Event's date is over, which is when its Event Debrief is due. */
export function isPast(event: Event, today: LocalDate): boolean {
  return eventDate(event) < today;
}

/** Whether the Event can take an Event Debrief, new or edited: they were going and its date has passed. */
export function canDebrief(event: Event, today: LocalDate): boolean {
  return event.status === "going" && isPast(event, today);
}

/** Whether the job seeker owes an Event Debrief: one is due and it isn't filled in yet. */
export function isDebriefPending(event: Event, today: LocalDate): boolean {
  return canDebrief(event, today) && event.debrief === null;
}

/**
 * Checks a change to whether the job seeker is going, which comes from the dashboard as untrusted
 * JSON. Returns the problem to show them, or null if the change is fine. A past Event can be
 * marked going, so one added afterwards can still be debriefed, but never back to not going:
 * that would make its Event Debrief disappear without being filled in.
 */
export function goingError(event: Event, going: unknown, today: LocalDate): string | null {
  if (typeof going !== "boolean") return "Say whether you're going with true or false.";
  if (!going && isPast(event, today)) {
    return "This Event has passed, so it can't be changed to not going. Say whether you went in its Event Debrief.";
  }
  return null;
}

/** Whether the job seeker confirmed in an Event Debrief that they went. Only these count toward the Networking Commitment. */
export function isAttended(event: Event): boolean {
  return event.debrief?.attended === true;
}

/**
 * Events don't say when they end, so the calendar entry runs this long. The job seeker can
 * change it in Google Calendar before saving.
 */
const CALENDAR_HOURS = 2;

/**
 * A Google Calendar "add event" link prefilled with the Event's details. Opening it shows
 * Google's own form, so there's no Google login or API here: the job seeker just clicks Save.
 * `ctz` tells Google the times are in the job seeker's time zone.
 */
export function googleCalendarUrl(event: Event, timeZone: string): string {
  // Reading the wall-clock time as if it were UTC makes adding hours plain arithmetic,
  // and rolls over to the next day when it needs to.
  const start = new Date(`${event.startsAt}:00Z`);
  const end = new Date(start.getTime() + CALENDAR_HOURS * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.name,
    dates: `${calendarTime(start)}/${calendarTime(end)}`,
    ctz: timeZone,
  });
  if (event.location) params.set("location", event.location);
  if (event.url) params.set("details", event.url);
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** A time as Google Calendar writes it: 2026-12-03 18:30 is "20261203T183000". */
function calendarTime(time: Date): string {
  // "2026-12-03T18:30:00.000Z" with the dashes, colons and milliseconds taken out.
  return time.toISOString().slice(0, 19).replace(/[-:]/g, "");
}

/**
 * An Event the job seeker adds by hand: everything but the id, which the server gives it, and the status.
 * `Pick<Event, "name" | …>` is Event with only the fields named, the opposite of `Omit`.
 */
export type NewEvent = Pick<Event, "name" | "startsAt" | "location" | "url">;

// Like OnboardingResult: check `result.ok` to know which shape you have.
export type NewEventResult = { ok: true; event: NewEvent } | { ok: false; errors: string[] };

/** "2026-12-03T18:30", which is what a datetime-local input sends. */
const WALL_CLOCK_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Checks an Event the dashboard sends. The name and start are required; the location and
 * link are optional, since an Event heard about by word of mouth may have neither.
 * @param body the request body: untrusted JSON, so every field is checked
 */
export function parseNewEvent(body: any): NewEventResult {
  const errors: string[] = [];

  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (name === "") errors.push("Give the Event a name.");

  const startsAt = typeof body?.startsAt === "string" ? body.startsAt : "";
  const match = WALL_CLOCK_TIME.exec(startsAt);
  if (!match || !isLocalDate(match[1])) errors.push("Enter when the Event starts, with a date and a time.");

  const location = optionalText(body?.location);

  let url = optionalText(body?.url);
  if (url !== null && !isWebLink(url)) {
    errors.push("The Event's link must be a web address starting with http:// or https://.");
    url = null;
  }

  return errors.length === 0 ? { ok: true, event: { name, startsAt, location, url } } : { ok: false, errors };
}

/** The Contacts an Event Debrief adds, edits and deletes among the people met at its Event. */
export interface DebriefContactChanges {
  added: ContactDetails[];
  edited: { id: string; details: ContactDetails }[];
  removedIds: string[];
}

export type DebriefResult =
  | { ok: true; debrief: EventDebrief; contactChanges: DebriefContactChanges | null }
  | { ok: false; errors: string[] };

/**
 * Checks the Event Debrief the dashboard sends for `event`. Only whether they went is required,
 * and once saved it can't change. Meeting people means they went.
 *
 * `contacts`, when sent, is the full list of people met at the Event: rows with an `id` edit
 * that Contact, rows without one add a Contact, and Contacts from this Event left out are
 * removed. Leaving `contacts` out keeps them as they are.
 * @param eventContacts the Contacts already met at `event`
 */
export function parseDebrief(body: any, event: Event, eventContacts: readonly Contact[], now: Date): DebriefResult {
  const errors: string[] = [];
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  const completedAt = now.toISOString();
  const people = body?.contacts;

  const attended = body?.attended;
  if (typeof attended !== "boolean") {
    errors.push("Say whether you went to the Event.");
  } else if (event.debrief && attended !== event.debrief.attended) {
    errors.push("You've already said whether you went to this Event, and that can't change.");
  } else if (!attended) {
    if (Array.isArray(people) && people.length > 0) {
      return { ok: false, errors: ["You met people at this Event, so you went to it."] };
    }
    return {
      ok: true,
      debrief: { attended, peopleTalkedTo: 0, exchangedContactInfo: false, leadsOrOffers: false, notes, completedAt },
      contactChanges: null,
    };
  }

  const peopleTalkedTo = body?.peopleTalkedTo ?? 0;
  const saidExchanged = body?.exchangedContactInfo ?? false;
  const leadsOrOffers = body?.leadsOrOffers ?? false;
  if (!Number.isInteger(peopleTalkedTo) || peopleTalkedTo < 0) {
    errors.push("The number of people you talked to must be a whole number, 0 or more.");
  }
  if (typeof saidExchanged !== "boolean") {
    errors.push("Say whether you exchanged contact info with anyone with true or false.");
  }
  if (typeof leadsOrOffers !== "boolean") errors.push("Say whether any leads or offers came out of it with true or false.");

  const contactChanges = people === undefined ? null : parsePeopleMet(people, event, eventContacts, errors);
  const contactsAfter = contactChanges
    ? contactChanges.added.length + contactChanges.edited.length
    : eventContacts.length;
  const exchangedContactInfo = contactsAfter > 0 || saidExchanged;

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    debrief: { attended: true, peopleTalkedTo, exchangedContactInfo, leadsOrOffers, notes, completedAt },
    contactChanges,
  };
}

/** Works out the Contact changes from the Debrief's list of people met, adding any problems to `errors`. */
function parsePeopleMet(
  people: unknown,
  event: Event,
  eventContacts: readonly Contact[],
  errors: string[],
): DebriefContactChanges {
  const changes: DebriefContactChanges = { added: [], edited: [], removedIds: [] };
  if (!Array.isArray(people)) {
    errors.push("Send the people you met as a list.");
    return changes;
  }
  people.forEach((person, i) => {
    const label = `Person ${i + 1}`;
    if (person?.id === undefined || person?.id === null) {
      const result = parseContactDetails({ whereMet: event.name, ...person });
      if (result.ok) changes.added.push(result.details);
      else errors.push(...result.errors.map((error) => `${label}: ${error}`));
      return;
    }
    const existing = eventContacts.find((c) => c.id === person.id);
    if (!existing) {
      errors.push(`${label}: That Contact isn't one you met at this Event.`);
      return;
    }
    // Fields left out keep their saved values.
    const result = parseContactDetails({ ...existing, ...person });
    if (result.ok) changes.edited.push({ id: existing.id, details: result.details });
    else errors.push(...result.errors.map((error) => `${label}: ${error}`));
  });
  const keptIds = new Set(changes.edited.map((e) => e.id));
  changes.removedIds = eventContacts.filter((c) => !keptIds.has(c.id)).map((c) => c.id);
  return changes;
}
