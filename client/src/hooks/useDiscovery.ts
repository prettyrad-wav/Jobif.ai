import { useEffect, useRef, useState } from "react";
import type { DiscoveryKind, RunStatus } from "../../../core/discovery.ts";
import { errorMessages, getDiscoveryStatus, startDiscovery } from "../api.ts";

/** How often to ask the server whether a run has finished. */
const POLL_MS = 2000;

/**
 * Runs headless discovery of `kind` and follows it until it finishes. Picks up a run that's already
 * going, such as after a page refresh. `onFinished` is called once a run succeeds, to reload what it found.
 */
export function useDiscovery(kind: DiscoveryKind, onFinished: () => void) {
  const [status, setStatus] = useState<RunStatus>({ state: "idle" });
  const [requestError, setRequestError] = useState<string | null>(null);
  // `useRef` holds the latest onFinished without restarting the polling below each time the page redraws.
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  /** Fetches the status, telling the page when a run it was following has just succeeded. */
  async function refresh(wasRunning: boolean) {
    try {
      const next = await getDiscoveryStatus(kind);
      setStatus(next);
      setRequestError(null);
      if (wasRunning && next.state === "succeeded") onFinishedRef.current();
    } catch (error) {
      setRequestError(errorMessages(error).join(" "));
    }
  }

  // Once, when the page opens: a run may already be going.
  useEffect(() => {
    void refresh(false);
  }, [kind]);

  // While a run is going, poll until it isn't. The cleanup function stops polling when it ends.
  useEffect(() => {
    if (status.state !== "running") return;
    const timer = setInterval(() => void refresh(true), POLL_MS);
    return () => clearInterval(timer);
  }, [kind, status.state]);

  async function start() {
    try {
      setStatus(await startDiscovery(kind));
      setRequestError(null);
    } catch (error) {
      setRequestError(errorMessages(error).join(" "));
    }
  }

  return { status, requestError, start };
}
