import { useEffect, useState } from "react";
import type { Evaluation } from "../../core/evaluate.ts";
import { requestEvaluation } from "./api.ts";
import { DashboardPage } from "./pages/DashboardPage.tsx";
import { OnboardingPage } from "./pages/OnboardingPage.tsx";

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

  return (
    <main>
      <h1>Jobif.ai</h1>
      {error && <p className="error">Couldn't reach your job hunt: {error}</p>}
      {!evaluation && !error && <p>Loading…</p>}
      {/* Onboarding comes first on a new job hunt; once it's done, the dashboard shows instead. */}
      {evaluation && !evaluation.onboarded && <OnboardingPage evaluation={evaluation} onDone={setEvaluation} />}
      {evaluation?.onboarded && <DashboardPage evaluation={evaluation} request={request} />}
    </main>
  );
}
