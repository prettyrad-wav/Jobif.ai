// The job-hunt repo's file format. This is a public contract between package
// versions (ADR 0002): changing a file's shape needs a new schemaVersion and a migration.

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { JobHuntState } from "../core/evaluate.ts";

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

/** Git-ignored file that will hold the GitHub token (Slice 5). */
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
  for (const name of Object.keys(DATA_FILES)) {
    const json = JSON.parse(await readFile(join(dir, "data", name), "utf8"));
    if (json.schemaVersion !== SCHEMA_VERSION) {
      throw new Error(
        `data/${name} has schemaVersion ${json.schemaVersion}, but this version of jobif expects ${SCHEMA_VERSION}.`,
      );
    }
  }
  return {};
}
