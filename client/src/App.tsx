import { useEffect, useState } from "react";
import type { Evaluation } from "../../core/evaluate.ts";
import { getEvaluation } from "./api.ts";
import { DashboardPage } from "./pages/DashboardPage.tsx";
import { OnboardingPage } from "./pages/OnboardingPage.tsx";

export function App() {
  // `useState<Evaluation | null>` says this holds an Evaluation, or null until it has loaded.
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Shows an Evaluation the server answered with, clearing any earlier error. */
  function show(answer: Evaluation) {
    setEvaluation(answer);
    setError(null);
  }

  /**
   * Runs a request from api.ts and shows the Evaluation the server answers with, or the error.
   * `() => Promise<Evaluation>` is the type of a function that takes nothing and returns that promise.
   */
  async function update(request: () => Promise<Evaluation>) {
    try {
      show(await request());
    } catch (e) {
      // TypeScript types `e` as `unknown`, because JavaScript can throw any value, not only Errors.
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  useEffect(() => {
    void update(getEvaluation);
  }, []);

  return (
    <main>
      <h1>Jobif.ai</h1>
      {error && <p className="error">Couldn't reach your job hunt: {error}</p>}
      {!evaluation && !error && <p>Loading…</p>}
      {/* Onboarding comes first on a new job hunt; once it's done, the dashboard shows instead. */}
      {evaluation && !evaluation.onboarded && <OnboardingPage evaluation={evaluation} onDone={setEvaluation} />}
      {evaluation?.onboarded && <DashboardPage evaluation={evaluation} update={update} show={show} />}
    </main>
  );
}
