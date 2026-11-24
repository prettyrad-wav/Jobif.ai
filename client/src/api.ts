// Talks to the local jobif server. Each request the dashboard makes has its own function here,
// so components never build URLs or request bodies themselves. Every endpoint answers with a
// fresh Evaluation, so after any change the dashboard can redraw from what comes back.

// `import type` brings in only the types: none of core's code ends up in the browser bundle from these lines.
import type { CommitmentChange } from "../../core/commitments.ts";
import type { Evaluation } from "../../core/evaluate.ts";
import type { Location } from "../../core/onboarding.ts";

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

export function checkOffProblem(slug: string): Promise<Evaluation> {
  return requestEvaluation("PUT", `/api/interview-prep/solved/${slug}`);
}

export function uncheckProblem(slug: string): Promise<Evaluation> {
  return requestEvaluation("DELETE", `/api/interview-prep/solved/${slug}`);
}

/** A request the server refused, with the error messages it sent, ready to show the job seeker. */
export class ApiError extends Error {
  readonly errors: string[];

  constructor(status: number, errors: string[]) {
    super(errors.length > 0 ? errors.join(" ") : `Server returned ${status}`);
    this.errors = errors;
  }
}

/** Sends a request to the server and returns the Evaluation it answers with. Throws an ApiError if the server refuses it. */
async function requestEvaluation(method: string, path: string, body?: unknown): Promise<Evaluation> {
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
  return (await response.json()) as Evaluation;
}
