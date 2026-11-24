// Talks to the local jobif server. Every endpoint answers with a fresh Evaluation,
// so after any change the dashboard can redraw from what comes back.

// `import type` brings in only the types: none of core's code ends up in the browser bundle from this line.
import type { Evaluation } from "../../core/evaluate.ts";

/** A request the server refused, with the error messages it sent, ready to show the job seeker. */
export class ApiError extends Error {
  readonly errors: string[];

  constructor(status: number, errors: string[]) {
    super(errors.length > 0 ? errors.join(" ") : `Server returned ${status}`);
    this.errors = errors;
  }
}

/** Sends a request to the server and returns the Evaluation it answers with. Throws an ApiError if the server refuses it. */
export async function requestEvaluation(method: string, path: string, body?: unknown): Promise<Evaluation> {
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
