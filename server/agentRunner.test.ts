import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runAgent } from "./agentRunner.ts";

// Each test puts fake `claude` or `codex` scripts in a folder and makes that folder the whole PATH,
// so runAgent spawns them exactly as it would the real CLIs.
describe("running the job seeker's agent headlessly", () => {
  let tempDir: string;
  let binDir: string;
  let repoDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "jobif-agent-"));
    binDir = join(tempDir, "bin");
    repoDir = join(tempDir, "repo");
    await mkdir(binDir);
    await mkdir(repoDir);
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  /** A fake CLI: a shell script that runs `body`. Its arguments are saved to <name>-args.txt in the repo. */
  async function fakeCli(name: string, body: string) {
    const path = join(binDir, name);
    await writeFile(path, `#!/bin/sh\nprintf '%s\\n' "$@" > ${name}-args.txt\n${body}\n`);
    await chmod(path, 0o755);
  }

  function run(timeoutMs = 5000) {
    return runAgent({ cwd: repoDir, prompt: "Find some events", timeoutMs, env: { PATH: binDir } });
  }

  it("runs Claude Code in the job-hunt repo with the prompt", async () => {
    await fakeCli("claude", "echo done");

    expect(await run()).toEqual({ ok: true, cli: "claude" });
    const args = await readFile(join(repoDir, "claude-args.txt"), "utf8");
    expect(args).toContain("-p");
    expect(args).toContain("Find some events");
  });

  it("runs Codex when Claude Code isn't installed", async () => {
    await fakeCli("codex", "echo done");

    expect(await run()).toEqual({ ok: true, cli: "codex" });
    const args = await readFile(join(repoDir, "codex-args.txt"), "utf8");
    expect(args).toContain("exec");
    expect(args).toContain("Find some events");
  });

  it("says how to install an agent when neither CLI is installed", async () => {
    const result = await run();

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/Neither Claude Code nor Codex is installed/);
  });

  it("says how to log in when Claude Code is logged out", async () => {
    await fakeCli("claude", "echo 'Invalid API key · Please run /login'; exit 1");

    expect(await run()).toEqual({ ok: false, error: "Claude Code isn't logged in. Run `claude` once in a terminal and log in, then try again." });
  });

  it("says how to log in when Codex is logged out", async () => {
    await fakeCli("codex", "echo 'Not logged in. Run codex login' >&2; exit 1");

    expect(await run()).toEqual({ ok: false, error: "Codex isn't logged in. Run `codex login` in a terminal, then try again." });
  });

  it("stops a run that takes too long", async () => {
    await fakeCli("claude", "exec /bin/sleep 5");

    const result = await run(200);

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Claude Code took too long and was stopped\./);
  });

  it("shows the end of the output when a run fails", async () => {
    await fakeCli("claude", "echo 'Something broke: disk full' >&2; exit 2");

    const result = await run();

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Claude Code stopped with an error: Something broke: disk full/);
  });
});
