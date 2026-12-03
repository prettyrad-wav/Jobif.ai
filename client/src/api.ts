// Talks to the local jobif server. Each request the dashboard makes has its own function here,
// so components never build URLs or request bodies themselves. Game endpoints answer with a
// fresh Evaluation, so after any change the dashboard can redraw from what comes back.
// Settings endpoints answer with the saved settings instead, since they don't change the game.

// `import type` brings in only the types: none of core's code ends up in the browser bundle from these lines.
import type { NewJobLead, SetStatus } from "../../core/applications.ts";
import type { CommitmentChange } from "../../core/commitments.ts";
import type { DiscoveryKind, RunStatus } from "../../core/discovery.ts";
import type { ContactDetails } from "../../core/contacts.ts";
import type { Evaluation } from "../../core/evaluate.ts";
import type { EventDebrief, NewEvent } from "../../core/events.ts";
import type { MilestoneKind } from "../../core/milestones.ts";
import type { Location } from "../../core/onboarding.ts";
import type { SettingsView } from "../../core/settings.ts";

/**
 * The onboarding form as the dashboard sends it. The server checks every field, so the values
 * are the raw answers: empty strings and nulls are fine, and core turns them into real data.
 */
export interface OnboardingForm {
  /** "owner/name" or a GitHub URL, or null without a project. */
  projectRepo: string | null;
  githubToken: string | null;
  milestones: { mvp: string; firstUser: string; pivotCheckpoint: string | null };
  commitments: CommitmentChange[];
  location: Location;
}

export function getEvaluation(): Promise<Evaluation> {
  return requestEvaluation("GET", "/api/evaluation");
}

export function completeOnboarding(form: OnboardingForm): Promise<Evaluation> {
  return requestEvaluation("POST", "/api/onboarding", form);
}

/** Sets a Track's Commitment, or changes it from the next Period. */
export function changeCommitment({ track, target, period }: CommitmentChange): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/commitments/${track}`, { target, period });
}

/** Marks a Milestone hit today. */
export function hitMilestone(kind: MilestoneKind): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/milestones/${kind}/hit`);
}

/** Moves a Milestone to a new date, with an optional note on why. Earlier dates stay in its history. */
export function rescheduleMilestone(kind: MilestoneKind, date: string, note: string): Promise<Evaluation> {
  return requestEvaluation("POST", `/api/milestones/${kind}/reschedules`, { date, note });
}

export function checkOffProblem(slug: string): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/interview-prep/solved/${slug}`);
}

export function uncheckProblem(slug: string): Promise<Evaluation> {
  return requestEvaluation("DELETE", `/api/interview-prep/solved/${slug}`);
}

/** Adds an Event by hand. The server checks it, so a blank location or link can be sent as "". */
export function addEvent(event: NewEvent): Promise<Evaluation> {
  return requestEvaluation("POST", "/api/events", event);
}

/** Marks an Event going or not going. */
export function setGoing(eventId: string, going: boolean): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/events/${encodeURIComponent(eventId)}/going`, { going });
}

/** A Contact's details as typed into a form: blank boxes are sent as "". */
export type ContactInput = Record<keyof ContactDetails, string>;

/** A row in the Event Debrief's people met: an existing Contact has an id, a new one doesn't. */
export type PersonMet = Omit<ContactInput, "whereMet"> & { id?: string };

/** The Event Debrief answers. `contacts` is the full list of people met, left out if they didn't go. */
export type DebriefAnswers = Omit<EventDebrief, "completedAt"> & { contacts?: PersonMet[] };

export function completeDebrief(eventId: string, answers: DebriefAnswers): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/events/${encodeURIComponent(eventId)}/debrief`, answers);
}

/** Where the latest headless discovery run of `kind` is up to. */
export function getDiscoveryStatus(kind: DiscoveryKind): Promise<RunStatus> {
  return request("GET", `/api/discovery/${kind}`);
}

/** Starts the job seeker's agent discovering `kind` in the background. Poll getDiscoveryStatus until it finishes. */
export function startDiscovery(kind: DiscoveryKind): Promise<RunStatus> {
  return request("POST", `/api/discovery/${kind}`);
}

export function addContact(details: ContactInput): Promise<Evaluation> {
  return requestEvaluation("POST", "/api/contacts", details);
}

export function editContact(contactId: string, details: ContactInput): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/contacts/${encodeURIComponent(contactId)}`, details);
}

/** Checks or unchecks whether a Contact has reached out to the job seeker. */
export function setReachedOut(contactId: string, reachedOut: boolean): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/contacts/${encodeURIComponent(contactId)}/reached-out`, { reachedOut });
}

export function deleteContact(contactId: string): Promise<Evaluation> {
  return requestEvaluation("DELETE", `/api/contacts/${encodeURIComponent(contactId)}`);
}

/** A Conversation to log: with an existing Contact, a new one, or someone named in `who`. */
export type ConversationForm = { date: string; notes: string } & (
  | { contactId: string }
  | { newContact: ContactInput }
  | { who: string }
);

export function logConversation(conversation: ConversationForm): Promise<Evaluation> {
  return requestEvaluation("POST", "/api/conversations", conversation);
}

/** Sets an Application's status, which restarts its 30 days before No Response. */
export function setApplicationStatus(applicationId: string, status: SetStatus): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/applications/${encodeURIComponent(applicationId)}/status`, { status });
}

/** Names the Contact who led to an Application as its Referral, or clears it with null. */
export function setReferral(applicationId: string, contactId: string | null): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/applications/${encodeURIComponent(applicationId)}/referral`, { contactId });
}

/** Marks the Offer on an Application accepted, or takes that back. */
export function setOfferAccepted(applicationId: string, accepted: boolean): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/applications/${encodeURIComponent(applicationId)}/offer-accepted`, { accepted });
}

/** Adds a Job Lead by hand. */
export function addJobLead(jobLead: NewJobLead): Promise<Evaluation> {
  return requestEvaluation("POST", "/api/job-leads", jobLead);
}

/** The job seeker applied to a Job Lead: it becomes an Application dated today. */
export function applyToJobLead(jobLeadId: string): Promise<Evaluation> {
  return requestEvaluation("POST", `/api/job-leads/${encodeURIComponent(jobLeadId)}/apply`);
}

export function getSettings(): Promise<SettingsView> {
  return request("GET", "/api/settings");
}

/** Links a project repo, from "owner/name" or a pasted GitHub URL. */
export function linkProjectRepo(projectRepo: string): Promise<SettingsView> {
  return request("PUT", "/api/settings/project-repo", { projectRepo });
}

export function unlinkProjectRepo(): Promise<SettingsView> {
  return request("DELETE", "/api/settings/project-repo");
}

export function replaceGitHubToken(githubToken: string): Promise<SettingsView> {
  return request("PUT", "/api/settings/github-token", { githubToken });
}

export function removeGitHubToken(): Promise<SettingsView> {
  return request("DELETE", "/api/settings/github-token");
}

export function changeLocation(location: Location): Promise<SettingsView> {
  return request("PUT", "/api/settings/location", location);
}

/** A request the server refused, with the error messages it sent, ready to show the job seeker. */
export class ApiError extends Error {
  readonly errors: string[];

  constructor(status: number, errors: string[]) {
    super(errors.length > 0 ? errors.join(" ") : `Server returned ${status}`);
    this.errors = errors;
  }
}

/** The messages to show for a failed request: the server's own, or the error itself. */
export function errorMessages(error: unknown): string[] {
  return error instanceof ApiError && error.errors.length > 0 ? error.errors : [String(error)];
}

function requestEvaluation(method: string, path: string, body?: unknown): Promise<Evaluation> {
  return request<Evaluation>(method, path, body);
}

/**
 * Sends a request to the server and returns what it answers with. Throws an ApiError if the server refuses it.
 * `<T>` makes this "generic": the caller names the type of the answer, like `request<Evaluation>(…)`.
 */
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    // Error answers look like { error: "…" } or { errors: ["…", "…"] }. Anything else gets the status code.
    let answer: { error?: string; errors?: string[] } = {};
    try {
      answer = await response.json();
    } catch {
      // Not JSON (Express's default 404 page, say): fall back to the status code below.
    }
    throw new ApiError(response.status, answer.errors ?? (answer.error ? [answer.error] : []));
  }
  return (await response.json()) as T;
}
