import type { Request, Response } from "express";
import { parseNewConversation } from "../../core/conversations.ts";
import { localDate } from "../../core/period.ts";
import { addContacts, addConversation, readJobHuntState } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/** POST /api/conversations with `{ who | contactId | newContact, date, notes }`: logs a Conversation. */
export async function postConversation(req: Request, res: Response): Promise<void> {
  const now = nowOf(req);
  const { contacts, settings } = await readJobHuntState(repoDirOf(req), now);
  const result = parseNewConversation(req.body, contacts, localDate(now, settings.timeZone));
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  let { conversation } = result;
  if (result.newContact) {
    const [added] = await addContacts(repoDirOf(req), [result.newContact], null);
    conversation = { ...conversation, contactId: added.id };
  }
  await addConversation(repoDirOf(req), conversation);
  await sendEvaluation(req, res);
}
