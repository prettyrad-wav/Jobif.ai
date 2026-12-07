// Discovery runs started from the dashboard's buttons. A run takes minutes, longer than a request
// should stay open, so starting one answers straight away and the dashboard polls its status.
// Each kind of discovery is one entry in DISCOVERIES.

import type { DiscoveryKind, RunStatus } from "../core/discovery.ts";
import { readSettings, recordEventDiscovery, recordJobDiscovery } from "../template/jobHuntRepo.ts";
import type { AgentRunOptions, AgentRunResult } from "./agentRunner.ts";

/** What one kind of discovery asks the agent to do, and how a finished run is recorded. */
interface Discovery {
  prompt: string;
  /**
   * What the job seeker must fix before the agent can run, or null if nothing. Checked here, because
   * an agent that gives up early still exits normally and would look like a successful run.
   */
  blocker: (repoDir: string, now: Date) => Promise<string | null>;
  record: (repoDir: string, at: Date) => Promise<void>;
}

/**
 * The prompt points at the skill file rather than the slash command, so it works the same in
 * Claude Code and Codex. There's no one watching a headless run to answer questions.
 */
function skillPrompt(skill: string): string {
  return (
    `Run the ${skill} skill: follow the instructions in .agents/skills/${skill}/SKILL.md in this repo. ` +
    "You're running unattended, so don't ask questions: make sensible choices and finish the whole job."
  );
}

/** A blocker for discovery that needs the job seeker's saved location to know where to look for `what`. */
function needsLocation(what: string): Discovery["blocker"] {
  return async (repoDir, now) =>
    (await readSettings(repoDir, now)).location === null
      ? `Set your location on the Settings page first, so your agent knows where to look for ${what}.`
      : null;
}

const DISCOVERIES: Record<DiscoveryKind, Discovery> = {
  events: { prompt: skillPrompt("find-events"), blocker: needsLocation("events"), record: recordEventDiscovery },
  jobs: { prompt: skillPrompt("find-jobs"), blocker: needsLocation("jobs"), record: recordJobDiscovery },
};

// `value is DiscoveryKind` means: when this returns true, TypeScript treats `value` as a DiscoveryKind.
export function isDiscoveryKind(value: string): value is DiscoveryKind {
  return Object.hasOwn(DISCOVERIES, value);
}

/** The shape of agentRunner's `runAgent`, so tests can pass a stand-in with the same shape. */
export type RunAgent = (options: AgentRunOptions) => Promise<AgentRunResult>;

export interface DiscoveryRunner {
  status: (kind: DiscoveryKind) => RunStatus;
  /** Starts a run, unless one is already running, and returns its status either way. */
  start: (kind: DiscoveryKind) => RunStatus;
}

export function createDiscoveryRunner(repoDir: string, now: () => Date, runAgent: RunAgent): DiscoveryRunner {
  // Statuses live in memory: a run belongs to this `jobif` process, and dies with it.
  const statuses = new Map<DiscoveryKind, RunStatus>();
  const status = (kind: DiscoveryKind): RunStatus => statuses.get(kind) ?? { state: "idle" };

  /** Marks the run of `kind` failed with `error`, shown on the dashboard. */
  function fail(kind: DiscoveryKind, error: string) {
    statuses.set(kind, { state: "failed", finishedAt: now().toISOString(), error });
  }

  async function run(kind: DiscoveryKind): Promise<void> {
    const discovery = DISCOVERIES[kind];
    const blocker = await discovery.blocker(repoDir, now());
    if (blocker) {
      fail(kind, blocker);
      return;
    }
    const result = await runAgent({ cwd: repoDir, prompt: discovery.prompt });
    if (!result.ok) {
      fail(kind, result.error);
      return;
    }
    const finishedAt = now();
    try {
      await discovery.record(repoDir, finishedAt);
      statuses.set(kind, { state: "succeeded", finishedAt: finishedAt.toISOString() });
    } catch (error) {
      // Most likely the agent left a data file that isn't valid JSON. `error as Error` tells
      // TypeScript to treat the caught value (which could be anything) as an Error with a message.
      fail(kind, `The agent finished, but its changes couldn't be read back: ${(error as Error).message}`);
    }
  }

  return {
    status,
    start(kind) {
      if (status(kind).state === "running") return status(kind);
      statuses.set(kind, { state: "running", startedAt: now().toISOString() });
      // The run starts without being awaited: the request answers now, and the dashboard polls.
      // A failure that isn't the agent's, such as an unreadable settings.json, still ends the run.
      run(kind).catch((error: Error) => fail(kind, `Couldn't run discovery: ${error.message}`));
      return status(kind);
    },
  };
}
