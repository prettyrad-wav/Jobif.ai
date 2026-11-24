// Talks to the local jobif server. Every endpoint answers with a fresh Evaluation,
// so after any change the dashboard can redraw from what comes back.

// `import type` brings in only the types: none of core's code ends up in the browser bundle from this line.
import type { Evaluation } from "../../core/evaluate.ts";

/** Sends a request to the server and returns the Evaluation it answers with. Throws if the server reports an error. */
export async function requestEvaluation(method: string, path: string, body?: unknown): Promise<Evaluation> {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Server returned ${response.status}`);
  return (await response.json()) as Evaluation;
}
