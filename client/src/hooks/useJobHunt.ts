import { useOutletContext } from "react-router";
import type { Evaluation } from "../../../core/evaluate.ts";

/** What App, the layout around every page, shares with the page that's showing. */
export interface JobHuntContext {
  evaluation: Evaluation;
  /** Runs a request from api.ts and redraws every page from the Evaluation it answers with. */
  update: (request: () => Promise<Evaluation>) => Promise<void>;
}

/**
 * The Evaluation and `update`, for any page inside App's <Outlet />.
 * `useOutletContext` can't know what App passed, so `<JobHuntContext>` tells TypeScript the shape.
 */
export function useJobHunt(): JobHuntContext {
  return useOutletContext<JobHuntContext>();
}
