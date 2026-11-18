import { useEffect, useState } from "react";
// `import type` brings in only the types: none of core's code ends up in the browser bundle from this line.
import type { Evaluation, Track } from "../../core/evaluate.ts";

const TRACK_NAMES: Record<Track, string> = {
  project: "Project",
  networking: "Networking",
  application: "Application",
  interviewPrep: "Interview Prep",
};

export function App() {
  // `useState<Evaluation | null>` says this holds an Evaluation, or null until it has loaded.
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/evaluation")
      .then((response) => {
        if (!response.ok) throw new Error(`Server returned ${response.status}`);
        return response.json() as Promise<Evaluation>;
      })
      .then(setEvaluation)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <main>
      <h1>Jobif.ai</h1>
      {error && <p className="error">Couldn't load your job hunt: {error}</p>}
      {!evaluation && !error && <p>Loading…</p>}
      {evaluation && (
        <section className="tracks">
          {evaluation.tracks.map((summary) => (
            <article key={summary.track} className="track-card">
              <h2>{TRACK_NAMES[summary.track]} Track</h2>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
