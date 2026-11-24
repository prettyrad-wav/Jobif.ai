import { useEffect, useState } from "react";
import type { ChecklistProblem, Evaluation, Track } from "../../core/evaluate.ts";
import { requestEvaluation } from "./api.ts";
import { Blind75Checklist } from "./components/Blind75Checklist.tsx";
import { TrackCard } from "./components/TrackCard.tsx";

export function App() {
  // `useState<Evaluation | null>` says this holds an Evaluation, or null until it has loaded.
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Sends a request and shows the Evaluation the server answers with, or the error. */
  async function request(method: string, path: string, body?: unknown) {
    try {
      setEvaluation(await requestEvaluation(method, path, body));
      setError(null);
    } catch (e) {
      // TypeScript types `e` as `unknown`, because JavaScript can throw any value, not only Errors.
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  useEffect(() => {
    void request("GET", "/api/evaluation");
  }, []);

  function toggleProblem(problem: ChecklistProblem) {
    const method = problem.solvedAt ? "DELETE" : "PUT";
    void request(method, `/api/interview-prep/solved/${problem.slug}`);
  }

  function saveCommitment(track: Track, target: number) {
    void request("PUT", `/api/commitments/${track}`, { target });
  }

  return (
    <main>
      <h1>Jobif.ai</h1>
      {error && <p className="error">Couldn't reach your job hunt: {error}</p>}
      {!evaluation && !error && <p>Loading…</p>}
      {evaluation && (
        <>
          <section className="tracks">
            {evaluation.tracks.map((summary) => (
              <TrackCard key={summary.track} summary={summary} onSaveCommitment={saveCommitment} />
            ))}
          </section>
          <Blind75Checklist categories={evaluation.blind75.categories} onToggle={toggleProblem} />
        </>
      )}
    </main>
  );
}
