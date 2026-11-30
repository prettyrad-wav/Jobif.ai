// Runs the job seeker's own agent CLI headlessly in their job-hunt repo, on their existing
// subscription with no API key (ADR 0001). Any discovery button can use it: pass the prompt that
// tells the agent which skill to follow. Claude Code is tried first, then Codex.

import { spawn } from "node:child_process";

export type AgentCli = "claude" | "codex";

export interface AgentRunOptions {
  /** The job-hunt repo, where the agent reads AGENTS.md and the skills and writes the data files. */
  cwd: string;
  prompt: string;
  /** The run is stopped after this long. Searching the web takes minutes, so the default is generous. */
  timeoutMs?: number;
  /** The environment the CLI runs in, including the PATH it's looked up on. Tests pass their own. */
  env?: NodeJS.ProcessEnv;
}

// Like the other results here: check `result.ok` to know which shape you have.
export type AgentRunResult = { ok: true; cli: AgentCli } | { ok: false; error: string };

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;

/** Everything runAgent needs to know about one CLI. */
interface CliDetails {
  /** How the job seeker knows it, for error messages. */
  name: string;
  args: (prompt: string) => string[];
  /** Output that means the CLI isn't logged in. */
  loggedOut: RegExp;
  loginHelp: string;
}

const CLIS: Record<AgentCli, CliDetails> = {
  claude: {
    name: "Claude Code",
    // `-p` runs one prompt and exits. There's no one to approve tool use, so the tools discovery
    // needs are allowed up front: reading and editing files in the repo, and searching the web.
    args: (prompt) => ["-p", prompt, "--permission-mode", "acceptEdits", "--allowedTools", "Read,Edit,Write,WebSearch,WebFetch"],
    loggedOut: /\/login|not logged in|invalid api key/i,
    loginHelp: "Claude Code isn't logged in. Run `claude` once in a terminal and log in, then try again.",
  },
  codex: {
    name: "Codex",
    // `exec` runs one prompt and exits; `--full-auto` lets it edit files in the repo without asking.
    args: (prompt) => ["exec", "--full-auto", "-c", "tools.web_search=true", prompt],
    loggedOut: /not logged in|codex login|unauthorized/i,
    loginHelp: "Codex isn't logged in. Run `codex login` in a terminal, then try again.",
  },
};

/** Runs the first installed agent CLI with `prompt`, and explains what to do if it can't. */
export async function runAgent(options: AgentRunOptions): Promise<AgentRunResult> {
  // `Object.keys` is typed as plain strings; `as AgentCli[]` tells TypeScript they're CLIS's own keys.
  for (const cli of Object.keys(CLIS) as AgentCli[]) {
    const result = await runCli(cli, options);
    if (result !== "notInstalled") return result;
  }
  return {
    ok: false,
    error:
      "Neither Claude Code nor Codex is installed. Install one (https://claude.com/claude-code or https://developers.openai.com/codex), log in, then try again.",
  };
}

/** Only this much of the end of the output is kept, which is where the error is. */
const MAX_OUTPUT_CHARS = 4000;

function runCli(cli: AgentCli, { cwd, prompt, timeoutMs = DEFAULT_TIMEOUT_MS, env = process.env }: AgentRunOptions) {
  const details = CLIS[cli];
  // `new Promise<…>(resolve => …)` wraps the child process's events in a promise we can await.
  return new Promise<AgentRunResult | "notInstalled">((resolve) => {
    // Claude Code refuses to start inside another Claude Code session, which it detects from
    // CLAUDECODE. That's set when `jobif` itself was started from one, so it's left out.
    const { CLAUDECODE: _, ...childEnv } = env;
    // stdin is "ignore" so the CLI never waits for typed input that will never come.
    const child = spawn(cli, details.args(prompt), { cwd, env: childEnv, stdio: ["ignore", "pipe", "pipe"] });

    let output = "";
    const collect = (chunk: Buffer) => {
      output = (output + chunk.toString()).slice(-MAX_OUTPUT_CHARS);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    // `NodeJS.ErrnoException` is Node's Error type with a `code`, such as "ENOENT" for "no such program".
    child.on("error", (error: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      if (error.code === "ENOENT") {
        resolve("notInstalled");
      } else {
        resolve({ ok: false, error: `Couldn't start ${details.name}: ${error.message}` });
      }
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        const minutes = Math.round(timeoutMs / 60000);
        const after = minutes >= 1 ? ` after ${minutes} minute${minutes === 1 ? "" : "s"}` : "";
        resolve({ ok: false, error: `${details.name} took too long and was stopped${after}. Try again.` });
      } else if (code === 0) {
        resolve({ ok: true, cli });
      } else if (details.loggedOut.test(output)) {
        resolve({ ok: false, error: details.loginHelp });
      } else {
        resolve({ ok: false, error: `${details.name} stopped with an error: ${lastLines(output) || `exit code ${code}`}` });
      }
    });
  });
}

/** The last few non-empty lines of the output, short enough to show on the dashboard. */
function lastLines(output: string): string {
  const lines = output.split("\n").map((line) => line.trim()).filter((line) => line !== "");
  return lines.slice(-3).join(" ").slice(-300);
}
