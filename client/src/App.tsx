import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import type { Evaluation } from "../../core/evaluate.ts";
import { getEvaluation } from "./api.ts";
import { NavBar } from "./components/NavBar.tsx";
import type { JobHuntContext } from "./hooks/useJobHunt.ts";
import { OnboardingPage } from "./pages/OnboardingPage.tsx";

/** The layout around every page: loads the job hunt, and shares it with the page that's showing. Routes are in main.tsx. */
export function App() {
  // `useState<Evaluation | null>` says this holds an Evaluation, or null until it has loaded.
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { pathname } = useLocation();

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

  // Loads the Evaluation on the first visit, and again on every move to another page, so each
  // page starts up to date. A change made in Settings (a new repo's Push-days, say) shows straight away.
  useEffect(() => {
    void update(getEvaluation);
  }, [pathname]);

  return (
    <main>
      <h1>Jobif.ai</h1>
      {error && <p className="error">Couldn't reach your job hunt: {error}</p>}
      {!evaluation && !error && <p>Loading…</p>}
      {/* Onboarding comes first on a new job hunt, whatever the URL; once it's done, the pages show instead. */}
      {evaluation && !evaluation.onboarded && <OnboardingPage evaluation={evaluation} onDone={setEvaluation} />}
      {evaluation?.onboarded && (
        <>
          <NavBar />
          {/* The page whose route matches the URL goes here. Pages read `context` with useJobHunt().
              `satisfies JobHuntContext` has TypeScript check the object has that shape, without changing it. */}
          <Outlet context={{ evaluation, update, show } satisfies JobHuntContext} />
        </>
      )}
    </main>
  );
}
