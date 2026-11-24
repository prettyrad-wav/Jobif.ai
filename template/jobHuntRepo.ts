// The job-hunt repo's file format. This is a public contract between package
// versions (ADR 0002): changing a file's shape needs a new schemaVersion and a migration.

import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Commitment, JobHuntState, SolvedProblem } from "../core/evaluate.ts";
import type { Milestone, Onboarding } from "../core/onboarding.ts";

// Still 1 while each v1 slice adds the fields it needs (onboarding added settings' onboardedAt,
// projectRepo and location, monthly Commitments and the Milestones). Nothing has been published
// to npm yet, so no job-hunt repo needs migrating; from the first release, a shape change bumps this.
const SCHEMA_VERSION = 1;

/** Each data file and the empty contents `jobif init` writes into it. */
const DATA_FILES: Record<string, object> = {
  "settings.json": {},
  "commitments.json": { commitments: [] },
  "milestones.json": { milestones: [] },
  "events.json": { events: [] },
  "contacts.json": { contacts: [] },
  "conversations.json": { conversations: [] },
  "job-leads.json": { jobLeads: [] },
  "applications.json": { applications: [] },
  "interview-prep.json": { solvedProblems: [] },
};

/** Git-ignored file that holds the GitHub token. Onboarding writes it; the Project Track (Slice 5) reads it. */
const TOKEN_ENV_FILE = ".env";

const AGENTS_MD = `# My job hunt

This repo holds my Jobif.ai data. Run \`npx jobif\` here to open the dashboard.

<!-- Instructions describing the data files for your agent will be added here. -->
`;

// Claude Code reads CLAUDE.md; "@AGENTS.md" pulls in AGENTS.md so both agents share one file.
const CLAUDE_MD = `@AGENTS.md
`;

const GITIGNORE = `${TOKEN_ENV_FILE}
node_modules/
`;

/** Creates a new job-hunt repo in `dir`. Fails without overwriting if any of its files already exist. */
export async function createJobHuntRepo(dir: string): Promise<void> {
  const files: [string, string][] = [
    ["AGENTS.md", AGENTS_MD],
    ["CLAUDE.md", CLAUDE_MD],
    [".gitignore", GITIGNORE],
  ];
  for (const [name, contents] of Object.entries(DATA_FILES)) {
    const json = { schemaVersion: SCHEMA_VERSION, ...contents };
    if (name === "settings.json") {
      // Periods run in the job seeker's time zone. Saving it here means the Nudge Action,
      // which runs on GitHub's servers in UTC, still counts the same weeks.
      Object.assign(json, { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    }
    files.push([join("data", name), JSON.stringify(json, null, 2) + "\n"]);
  }

  const existing = files.map(([path]) => path).filter((path) => existsSync(join(dir, path)));
  if (existing.length > 0) {
    throw new JobHuntRepoExistsError(dir, existing);
  }

  await mkdir(join(dir, "data"), { recursive: true });

  for (const [path, contents] of files) {
    // "wx" means "create, but fail if the file already exists": a last guard against overwriting data.
    await writeFile(join(dir, path), contents, { flag: "wx" });
  }
}

export class JobHuntRepoExistsError extends Error {
  // `readonly` means this field can be set here but never changed afterwards.
  readonly existing: string[];

  constructor(dir: string, existing: string[]) {
    super(`${dir} already contains ${existing.join(", ")}`);
    this.existing = existing;
  }
}

/** Whether `dir` looks like a job-hunt repo made by `jobif init`. */
export function isJobHuntRepo(dir: string): boolean {
  return existsSync(join(dir, "data"));
}

/** Reads every data file in the job-hunt repo at `dir`. */
export async function readJobHuntState(dir: string): Promise<JobHuntState> {
  // `any` switches type checking off for a value. JSON from disk has no type until we check
  // its schemaVersion, and each function in this file knows the shape of the files it touches.
  const files: Record<string, any> = {};
  for (const name of Object.keys(DATA_FILES)) {
    files[name] = await readDataFile(dir, name);
  }
  return {
    settings: {
      // `jobif init` saves this computer's time zone. Repos made before it did fall back to the current one.
      timeZone: files["settings.json"].timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      onboardedAt: files["settings.json"].onboardedAt ?? null,
    },
    commitments: files["commitments.json"].commitments,
    solvedProblems: files["interview-prep.json"].solvedProblems,
  };
}

/** Sets `commitment` as its Track's Commitment, replacing any earlier one. */
export async function setCommitment(dir: string, commitment: Commitment): Promise<void> {
  await updateDataFile(dir, "commitments.json", (file) => {
    const others = file.commitments.filter((c: Commitment) => c.track !== commitment.track);
    return { ...file, commitments: [...others, commitment] };
  });
}

/**
 * Saves a completed onboarding form. Settings are written last, because `onboardedAt` is what
 * marks onboarding as done: if anything before it fails, the job seeker can just submit again.
 */
export async function completeOnboarding(dir: string, onboarding: Onboarding, now: Date): Promise<void> {
  await updateDataFile(dir, "commitments.json", (file) => ({ ...file, commitments: onboarding.commitments }));

  const { mvp, firstUser, pivotCheckpoint } = onboarding.milestones;
  const milestones: Milestone[] = [
    { kind: "mvp", targetDate: mvp },
    { kind: "firstUser", targetDate: firstUser },
  ];
  if (pivotCheckpoint) milestones.push({ kind: "pivotCheckpoint", targetDate: pivotCheckpoint });
  await updateDataFile(dir, "milestones.json", (file) => ({ ...file, milestones }));

  if (onboarding.githubToken) {
    await saveGitHubToken(dir, onboarding.githubToken);
  }

  await updateDataFile(dir, "settings.json", (file) => ({
    ...file,
    onboardedAt: now.toISOString(),
    projectRepo: onboarding.projectRepo,
    location: onboarding.location,
  }));
}

/** Sets GITHUB_TOKEN in the git-ignored .env file, keeping any other lines already in it. */
async function saveGitHubToken(dir: string, token: string): Promise<void> {
  const path = join(dir, TOKEN_ENV_FILE);
  const existing = existsSync(path) ? await readFile(path, "utf8") : "";
  const otherLines = existing.split("\n").filter((line) => line !== "" && !line.startsWith("GITHUB_TOKEN="));
  const contents = [...otherLines, `GITHUB_TOKEN=${token}`].join("\n") + "\n";
  // Mode 0o600 means only your user account can read the file, as is usual for secrets.
  // `mode` only applies when the file is created, so chmod covers a .env that already existed.
  await writeFile(path, contents, { mode: 0o600 });
  await chmod(path, 0o600);
}

/** Checks off a Blind 75 problem. Checking it off again keeps the original date. */
export async function addSolvedProblem(dir: string, problem: SolvedProblem): Promise<void> {
  await updateDataFile(dir, "interview-prep.json", (file) => {
    if (file.solvedProblems.some((p: SolvedProblem) => p.slug === problem.slug)) return file;
    return { ...file, solvedProblems: [...file.solvedProblems, problem] };
  });
}

/** Unchecks a Blind 75 problem, forgetting when it was solved. */
export async function removeSolvedProblem(dir: string, slug: string): Promise<void> {
  await updateDataFile(dir, "interview-prep.json", (file) => ({
    ...file,
    solvedProblems: file.solvedProblems.filter((p: SolvedProblem) => p.slug !== slug),
  }));
}

async function readDataFile(dir: string, name: string): Promise<any> {
  const json = JSON.parse(await readFile(join(dir, "data", name), "utf8"));
  if (json.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(
      `data/${name} has schemaVersion ${json.schemaVersion}, but this version of jobif expects ${SCHEMA_VERSION}.`,
    );
  }
  return json;
}

// Updates run one at a time. Without this, two quick clicks could both read the file
// before either writes it, and the second write would silently drop the first change.
let pendingUpdates: Promise<unknown> = Promise.resolve();

// `change: (file: any) => any` says `change` is a function that takes a file's JSON and returns the new JSON.
function updateDataFile(dir: string, name: string, change: (file: any) => any): Promise<void> {
  const previous = pendingUpdates;
  const update = (async () => {
    // Wait for the update before this one, whether it succeeded or failed.
    await previous.catch(() => {});
    const path = join(dir, "data", name);
    const updated = change(await readDataFile(dir, name));
    // Write a temporary file, then rename it over the real one, so a crash mid-write
    // can never leave a half-written data file behind.
    await writeFile(`${path}.tmp`, JSON.stringify(updated, null, 2) + "\n");
    await rename(`${path}.tmp`, path);
  })();
  pendingUpdates = update;
  return update;
}
