// Applications: jobs the job seeker has applied to, and the Job Leads they haven't applied to yet.
// Pure, like the rest of core: no files, no network.

import { isWebLink, optionalText } from "./formFields.ts";
import { addDays, type LocalDate } from "./period.ts";

/**
 * The statuses the job seeker sets. No Response isn't one of them: it's calculated from how long
 * the status has gone unchanged, so it's never saved (see `applicationStatus`).
 */
export type SetStatus = "applied" | "interviewing" | "offer" | "rejected";

/** Every status an Application can show, No Response included. */
export type ApplicationStatus = SetStatus | "noResponse";

/** One entry in applications.json. */
export interface Application {
  /** Stable, so the dashboard and the agent skills can refer to the same Application. */
  id: string;
  company: string;
  role: string;
  /** The job posting, if there's a link to it. */
  url: string | null;
  /** The day it was applied, in the job seeker's time zone. This is what counts toward the Application Commitment. */
  appliedOn: LocalDate;
  status: SetStatus;
  /**
   * The day the job seeker last picked a status, which starts as the day it was applied. No
   * Response is counted from here, so picking a status, even the same one again, restarts the 30 days.
   */
  statusChangedOn: LocalDate;
  /** Whether the job seeker accepted the Offer. Only an Application at Offer can be accepted. */
  offerAccepted: boolean;
  /** The id of the Contact who led to it, its Referral, or null if no one did. */
  referralContactId: string | null;
}

/** One entry in job-leads.json: a job the job seeker hasn't applied to yet. */
export interface JobLead {
  /** Stable, so the dashboard and the discovery skill can refer to the same Job Lead. */
  id: string;
  company: string;
  role: string;
  url: string | null;
}

/** An Application whose status goes unchanged for this many days becomes No Response. */
export const NO_RESPONSE_DAYS = 30;

/**
 * The status an Application shows on `today`. An Application still at Applied or Interviewing
 * shows No Response once 30 days have passed since its status last changed. Offer and Rejected
 * are already an answer, so they're never replaced.
 */
export function applicationStatus(application: Application, today: LocalDate): ApplicationStatus {
  const waiting = application.status === "applied" || application.status === "interviewing";
  return waiting && addDays(application.statusChangedOn, NO_RESPONSE_DAYS) <= today ? "noResponse" : application.status;
}

/**
 * The Application after the job seeker picks `status` on `today`. That restarts the 30 days
 * before No Response. Moving off Offer takes back an accepted Offer, since only an Offer can be accepted.
 */
export function withStatus(application: Application, status: SetStatus, today: LocalDate): Application {
  return { ...application, status, statusChangedOn: today, offerAccepted: status === "offer" && application.offerAccepted };
}

/** The Application a Job Lead becomes when the job seeker applies to it on `today`: Applied, as of today. */
export function applicationFromJobLead(lead: JobLead, id: string, today: LocalDate): Application {
  const { company, role, url } = lead;
  return { id, company, role, url, appliedOn: today, status: "applied", statusChangedOn: today, offerAccepted: false, referralContactId: null };
}

/** The statuses the job seeker can pick, in the order an Application usually moves through them. */
export const SET_STATUSES: readonly SetStatus[] = ["applied", "interviewing", "offer", "rejected"];

/** `value is SetStatus` tells TypeScript that after a `true` answer, `value` is one of the four. */
export function isSetStatus(value: unknown): value is SetStatus {
  // `as SetStatus` lets `includes` accept any value; it's only a question, so nothing is assumed.
  return SET_STATUSES.includes(value as SetStatus);
}

/**
 * Why the job seeker can't mark `application`'s Offer accepted (or not), or null if they can.
 * @param accepted from the request body: untrusted JSON
 */
export function offerAcceptedError(application: Application, accepted: unknown): string | null {
  if (typeof accepted !== "boolean") return "Say whether you accepted the Offer with true or false.";
  if (application.status !== "offer") return "Only an Application at Offer can be accepted.";
  return null;
}

/**
 * Why `contactId` can't be an Application's Referral, or null if it can. Null clears the Referral.
 * @param contactId from the request body: untrusted JSON
 */
export function referralError(contactId: unknown, contacts: readonly { id: string }[]): string | null {
  if (contactId === null) return null;
  if (typeof contactId !== "string") return "Choose a Contact as the Referral, or none.";
  if (!contacts.some((c) => c.id === contactId)) return "There's no such Contact. They may have been removed.";
  return null;
}

/** A Job Lead the job seeker adds by hand: everything but the id, which the server gives it. */
export type NewJobLead = Omit<JobLead, "id">;

// Like NewEventResult: check `result.ok` to know which shape you have.
export type NewJobLeadResult = { ok: true; jobLead: NewJobLead } | { ok: false; errors: string[] };

/**
 * Checks a Job Lead the dashboard sends. The company and role are required; the link is optional.
 * @param body the request body: untrusted JSON, so every field is checked
 */
export function parseNewJobLead(body: any): NewJobLeadResult {
  const errors: string[] = [];
  const company = optionalText(body?.company) ?? "";
  if (company === "") errors.push("Enter the company.");
  const role = optionalText(body?.role) ?? "";
  if (role === "") errors.push("Enter the role.");
  let url = optionalText(body?.url);
  if (url !== null && !isWebLink(url)) {
    errors.push("The job's link must be a web address starting with http:// or https://.");
    url = null;
  }
  return errors.length === 0 ? { ok: true, jobLead: { company, role, url } } : { ok: false, errors };
}
