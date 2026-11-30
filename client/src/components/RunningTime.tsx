import { useEffect, useState } from "react";
import { formatElapsed } from "../dates.ts";

/** How long a headless discovery run has been going, ticking every second. */
export function RunningTime({ startedAt }: { startedAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return (
    <p className="hint">
      Your agent is searching the web. This usually takes a few minutes. ({formatElapsed(seconds)})
    </p>
  );
}
