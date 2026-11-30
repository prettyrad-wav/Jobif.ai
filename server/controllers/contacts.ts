import type { Request, Response } from "express";
import { parseContactDetails, reachedOutError, type Contact } from "../../core/contacts.ts";
import { addContacts, deleteContact, editContact, readJobHuntState, setReachedOut } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/** POST /api/contacts with `{ name, email, linkedIn, whereMet }`: adds a Contact by hand. */
export async function postContact(req: Request, res: Response): Promise<void> {
  const result = parseContactDetails(req.body);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  await addContacts(repoDirOf(req), [result.details], null);
  await sendEvaluation(req, res);
}

/** PUT /api/contacts/:id with `{ name, email, linkedIn, whereMet }`: edits a Contact's details. */
export async function putContact(req: Request, res: Response): Promise<void> {
  const contact = await findContact(req, res);
  if (!contact) return;
  const result = parseContactDetails(req.body);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  await editContact(repoDirOf(req), contact.id, result.details);
  await sendEvaluation(req, res);
}

/** PUT /api/contacts/:id/reached-out with `{ reachedOut }`: checks or unchecks whether they've reached out to the job seeker. */
export async function putReachedOut(req: Request, res: Response): Promise<void> {
  const contact = await findContact(req, res);
  if (!contact) return;
  const error = reachedOutError(req.body?.reachedOut);
  if (error) {
    res.status(400).json({ errors: [error] });
    return;
  }
  await setReachedOut(repoDirOf(req), contact.id, req.body.reachedOut);
  await sendEvaluation(req, res);
}

/** DELETE /api/contacts/:id: deletes a Contact. */
export async function removeContact(req: Request, res: Response): Promise<void> {
  const contact = await findContact(req, res);
  if (!contact) return;
  await deleteContact(repoDirOf(req), contact.id);
  await sendEvaluation(req, res);
}

/** The Contact named in the URL. If there's no such Contact, answers 404 and returns undefined, so the caller just stops. */
async function findContact(req: Request, res: Response): Promise<Contact | undefined> {
  const { contacts } = await readJobHuntState(repoDirOf(req), nowOf(req));
  const contact = contacts.find((c) => c.id === String(req.params.id));
  if (!contact) res.status(404).json({ error: "There's no such Contact. It may have been removed." });
  return contact;
}
