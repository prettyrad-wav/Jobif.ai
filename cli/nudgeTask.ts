// The Nudge task's macOS side: a launchd job that runs `jobif nudge` once a day, and the desktop
// notification it shows. Checked by hand on a Mac, not by automated tests (ADR 0003).

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir, userInfo } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

const LABEL = "ai.jobif.nudge";
const PLIST_PATH = join(homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);
const LOG_PATH = join(homedir(), "Library", "Logs", "jobif-nudge.log");
/** Holds the last date a notification was shown, so there's never more than one a day. */
const NOTIFIED_ON_PATH = join(homedir(), "Library", "Application Support", "jobif", "nudged-on");

/** The local time the task runs each day. A Mac asleep then runs it when it wakes. */
const RUN_AT = { hour: 9, minute: 0 };

export const isMac = process.platform === "darwin";

/**
 * Installs the daily task for the job-hunt repo at `repoDir`, replacing one for another repo, since
 * Jobif.ai has one job hunt per user. It runs this copy of jobif, so it's rewritten whenever a newer
 * jobif starts. It also runs at login, which covers days the Mac was off at the set time.
 */
export async function installNudgeTask(repoDir: string): Promise<void> {
  const plist = launchAgentPlist(repoDir);
  const current = existsSync(PLIST_PATH) ? await readFile(PLIST_PATH, "utf8") : null;
  // Reloading runs the task straight away, so an unchanged task is left alone.
  if (current === plist) return;

  await mkdir(join(homedir(), "Library", "LaunchAgents"), { recursive: true });
  await writeFile(PLIST_PATH, plist);
  const domain = `gui/${userInfo().uid}`;
  // Unloads the old version first. It fails when there's none loaded, which is fine.
  await run("launchctl", ["bootout", `${domain}/${LABEL}`]).catch(() => {});
  await run("launchctl", ["bootstrap", domain, PLIST_PATH]);
}

/** The launchd job: run this jobif's `nudge` command in the job-hunt repo, at load and every day. */
function launchAgentPlist(repoDir: string): string {
  // This file sits next to the CLI's entry point, in dist/cli/.
  const args = [process.execPath, join(import.meta.dirname, "index.js"), "nudge"];
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
${args.map((arg) => `    <string>${xml(arg)}</string>`).join("\n")}
  </array>
  <key>WorkingDirectory</key>
  <string>${xml(repoDir)}</string>
  <key>RunAtLoad</key>
  <true/>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>${RUN_AT.hour}</integer>
    <key>Minute</key>
    <integer>${RUN_AT.minute}</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>${xml(LOG_PATH)}</string>
  <key>StandardErrorPath</key>
  <string>${xml(LOG_PATH)}</string>
</dict>
</plist>
`;
}

function xml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Whether a notification was already shown on `today`, the job seeker's local date. */
export async function notifiedOn(today: string): Promise<boolean> {
  return existsSync(NOTIFIED_ON_PATH) && (await readFile(NOTIFIED_ON_PATH, "utf8")).trim() === today;
}

/** Shows a macOS notification, and records `today` as the day one was shown. */
export async function showNotification(today: string, subtitle: string, message: string): Promise<void> {
  // The text goes in as arguments rather than inside the script, so quotes in it can't break the script.
  await run("osascript", [
    "-e", "on run argv",
    "-e", 'display notification (item 2 of argv) with title "Jobif.ai" subtitle (item 1 of argv)',
    "-e", "end run",
    subtitle,
    message,
  ]);
  await mkdir(join(NOTIFIED_ON_PATH, ".."), { recursive: true });
  await writeFile(NOTIFIED_ON_PATH, today);
}
