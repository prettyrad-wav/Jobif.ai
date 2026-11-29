import type { Request, Response } from "express";
import { isSetStatus, offerAcceptedError, type Application } from "../../core/applications.ts";
import { localDate, type LocalDate } from "../../core/period.ts";
import { readJobHuntState, setApplicationStatus, setOfferAccepted } from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf, sendEvaluation } from "./shared.ts";

/**
 * PUT /api/applications/:id/status with `{ status }`: sets it to applied, interviewing, offer or
 * rejected, which restarts the 30 days before No Response.
 */
export async function putStatus(req: Request, res: Response): Promise<void> {
  const found = await findApplication(req, res);
  if (!found) return;
  const status = req.body?.status;
  if (!isSetStatus(status)) {
    res.status(400).json({ errors: ["Set the status to Applied, Interviewing, Offer or Rejected."] });
    return;
  }
  await setApplicationStatus(repoDirOf(req), found.application.id, status, found.today);
  await sendEvaluation(req, res);
}

/** PUT /api/applications/:id/offer-accepted with `{ accepted }`: marks the Offer accepted (true) or not (false). */
export async function putOfferAccepted(req: Request, res: Response): Promise<void> {
  const found = await findApplication(req, res);
  if (!found) return;
  const error = offerAcceptedError(found.application, req.body?.accepted);
  if (error) {
    res.status(400).json({ errors: [error] });
    return;
  }
  await setOfferAccepted(repoDirOf(req), found.application.id, req.body.accepted);
  await sendEvaluation(req, res);
}

/**
 * The Application named in the URL, and today's date in the job seeker's time zone. If there's
 * no such Application, answers 404 and returns undefined, so the caller just stops.
 */
async function findApplication(
  req: Request,
  res: Response,
): Promise<{ application: Application; today: LocalDate } | undefined> {
  const now = nowOf(req);
  const { applications, settings } = await readJobHuntState(repoDirOf(req), now);
  const application = applications.find((a) => a.id === String(req.params.id));
  if (!application) {
    res.status(404).json({ error: "There's no such Application. It may have been removed." });
    return undefined;
  }
  return { application, today: localDate(now, settings.timeZone) };
}
