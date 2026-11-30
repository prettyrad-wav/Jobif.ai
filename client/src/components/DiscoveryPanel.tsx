import type { DiscoveryKind, DiscoveryStatus } from "../../../core/discovery.ts";
import { daysAgo } from "../dates.ts";
import { useDiscovery } from "../hooks/useDiscovery.ts";
import { RunningTime } from "./RunningTime.tsx";

/**
 * A discovery button, such as "Find events": runs the job seeker's agent headlessly, shows how long
 * it's been running, then any error. Also says when discovery last ran, with a reminder once it's stale.
 */
export function DiscoveryPanel({
  kind,
  buttonLabel,
  runningLabel,
  noun,
  slashCommand,
  lastRun,
  onFinished,
}: {
  kind: DiscoveryKind;
  buttonLabel: string;
  runningLabel: string;
  /** What's discovered, plural and lowercase, such as "events". */
  noun: string;
  /** The skill's slash command, offered when a headless run fails. */
  slashCommand: string;
  lastRun: DiscoveryStatus;
  onFinished: () => void;
}) {
  const { status, requestError, start } = useDiscovery(kind, onFinished);
  const running = status.state === "running";

  return (
    <div className="discovery">
      <p className={lastRun.isStale ? "discovery-stale" : "hint"}>
        {lastRun.lastRunAt === null
          ? `You haven't looked for ${noun} yet.`
          : `Last looked for ${noun} ${daysAgo(lastRun.lastRunAt)}.`}
        {lastRun.lastRunAt !== null && lastRun.isStale && " It's been over a week, so there may be new ones."}
      </p>
      <button type="button" className="primary" onClick={() => void start()} disabled={running}>
        {running ? runningLabel : buttonLabel}
      </button>
      {status.state === "running" && <RunningTime startedAt={status.startedAt} />}
      {(status.state === "failed" || requestError) && (
        <p className="error">
          {status.state === "failed" ? status.error : requestError} You can also run <code>{slashCommand}</code> in
          Claude Code or Codex in your job-hunt repo.
        </p>
      )}
    </div>
  );
}
