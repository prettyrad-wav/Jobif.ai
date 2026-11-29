import type { Request, Response } from "express";
import type { Contact } from "../../core/contacts.ts";
import { canDebrief, goingError, parseDebrief, parseNewEvent, type Event } from "../../core/events.ts";
import { localDate, type LocalDate } from "../../core/period.ts";
import { addEvent, applyDebriefContactChanges, readJobHuntState, saveDebrief, setGoing } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/** POST /api/events with `{ name, startsAt, location, url }`: adds an Event by hand. */
export async function postEvent(req: Request, res: Response): Promise<void> {
  const result = parseNewEvent(req.body);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  await addEvent(repoDirOf(req), result.event);
  await sendEvaluation(req, res);
}

/**
 * PUT /api/events/:id/going with `{ going }`: marks the Event going (true) or not going (false).
 * The dashboard opens the Event's Google Calendar link itself; nothing here talks to Google.
 */
export async function putGoing(req: Request, res: Response): Promise<void> {
  const found = await findEvent(req, res);
  if (!found) return;
  const error = goingError(found.event, req.body?.going, found.today);
  if (error) {
    res.status(400).json({ errors: [error] });
    return;
  }
  await setGoing(repoDirOf(req), found.event.id, req.body.going);
  await sendEvaluation(req, res);
}

/**
 * PUT /api/events/:id/debrief with `{ attended, peopleTalkedTo, exchangedContactInfo, leadsOrOffers, notes, contacts }`:
 * fills in the Event Debrief, or edits it. `contacts` is the full list of people met there.
 * Only a going Event whose date has passed can take one.
 */
export async function putDebrief(req: Request, res: Response): Promise<void> {
  const found = await findEvent(req, res);
  if (!found) return;
  if (!canDebrief(found.event, found.today)) {
    res.status(409).json({ error: "An Event Debrief is for an Event you were going to, once it has happened." });
    return;
  }
  const result = parseDebrief(req.body, found.event, found.eventContacts, nowOf(req));
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  // Contacts first: a saved Debrief ends the dashboard block, so a failure here still leaves the form to retry.
  if (result.contactChanges) await applyDebriefContactChanges(repoDirOf(req), found.event.id, result.contactChanges);
  await saveDebrief(repoDirOf(req), found.event.id, result.debrief);
  await sendEvaluation(req, res);
}

/**
 * The Event named in the URL, and today's date in the job seeker's time zone, which the Event
 * rules need. If there's no such Event, answers 404 and returns undefined, so the caller just stops.
 * `{ … } | undefined` means it returns one or the other.
 */
async function findEvent(
  req: Request,
  res: Response,
): Promise<{ event: Event; today: LocalDate; eventContacts: Contact[] } | undefined> {
  const now = nowOf(req);
  const { events, contacts, settings } = await readJobHuntState(repoDirOf(req), now);
  const event = events.find((e) => e.id === String(req.params.id));
  if (!event) {
    res.status(404).json({ error: "There's no such Event. It may have been removed." });
    return undefined;
  }
  return { event, today: localDate(now, settings.timeZone), eventContacts: contacts.filter((c) => c.eventId === event.id) };
}
