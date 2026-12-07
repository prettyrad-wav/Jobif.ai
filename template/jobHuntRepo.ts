// The job-hunt repo's file format. This is a public contract between package
// versions (ADR 0002): changing a file's shape needs a new schemaVersion and a migration.

import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { AGENTS_MD, SKILL_FILES } from "./agentFiles.ts";
import type { EarnedAchievement } from "../core/achievements.ts";
import {
  applicationFromJobLead,
  withStatus,
  type Application,
  type JobLead,
  type NewJobLead,
  type SetStatus,
} from "../core/applications.ts";
import { withCommitmentChange, type CommitmentChange } from "../core/commitments.ts";
import type { Contact, ContactDetails } from "../core/contacts.ts";
import type { Conversation, NewConversation } from "../core/conversations.ts";
import type { JobHuntState, SolvedProblem } from "../core/evaluate.ts";
import type { DebriefContactChanges, Event, EventDebrief, NewEvent } from "../core/events.ts";
import type { Milestone, MilestoneKind, Reschedule } from "../core/milestones.ts";
import type { Location, Onboarding, RepoRef } from "../core/onboarding.ts";
import type { SavedSettings } from "../core/settings.ts";
import { localDate, weekContaining, type LocalDate } from "../core/period.ts";

// Bump this, and add a step to MIGRATIONS below, when files saved by an older jobif would be
// misread by this one. Adding a field that older files can simply lack doesn't need a bump:
// onboarding's settings fields (onboardedAt, projectRepo, location) and Milestones are like that,
// since a file without them just means onboarding hasn't happened yet. Adding a whole new data
// file doesn't need one either: a repo that lacks it gets it created empty when it's next read.
const SCHEMA_VERSION = 3;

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
  "achievements.json": { achievements: [] },
};

/** Git-ignored file that holds the GitHub token. Onboarding and Settings write it; the server reads it to count Push-days. */
const TOKEN_ENV_FILE = ".env";
const TOKEN_ENV_PREFIX = "GITHUB_TOKEN=";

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
    ...Object.entries(SKILL_FILES),
  ];
  for (const [name, contents] of Object.entries(DATA_FILES)) {
    const json = emptyDataFile(contents);
    if (name === "settings.json") {
      // Periods run in the job seeker's time zone. Saving it here means the dashboard and the Nudge
      // task count the same weeks, even if the computer's time zone changes later.
      Object.assign(json, { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    }
    files.push([join("data", name), JSON.stringify(json, null, 2) + "\n"]);
  }

  const existing = files.map(([path]) => path).filter((path) => existsSync(join(dir, path)));
  if (existing.length > 0) {
    throw new JobHuntRepoExistsError(dir, existing);
  }

  for (const [path, contents] of files) {
    await mkdir(dirname(join(dir, path)), { recursive: true });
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

/**
 * Reads every data file in the job-hunt repo at `dir`, first upgrading any saved by an older
 * jobif. `now` is when this happens, which some upgrades need. Push-days aren't in the repo:
 * they come from GitHub, so the result is a JobHuntState without them (`Omit` leaves a field out).
 */
export async function readJobHuntState(dir: string, now: Date): Promise<Omit<JobHuntState, "pushDays">> {
  await upgradeDataFiles(dir, now);
  // `any` switches type checking off for a value. JSON from disk has no type until we check
  // its schemaVersion, and each function in this file knows the shape of the files it touches.
  const files: Record<string, any> = {};
  for (const name of Object.keys(DATA_FILES)) {
    files[name] = await readDataFile(dir, name);
  }
  return {
    settings: {
      timeZone: timeZoneOf(files["settings.json"]),
      onboardedAt: files["settings.json"].onboardedAt ?? null,
    },
    commitments: files["commitments.json"].commitments,
    solvedProblems: files["interview-prep.json"].solvedProblems,
    milestones: files["milestones.json"].milestones,
    events: files["events.json"].events,
    contacts: files["contacts.json"].contacts,
    conversations: files["conversations.json"].conversations,
    applications: files["applications.json"].applications,
    jobLeads: files["job-leads.json"].jobLeads,
    achievements: files["achievements.json"].achievements,
    // Older files lack these, which just means discovery hasn't run yet.
    eventsLastDiscoveredAt: files["events.json"].lastDiscoveredAt ?? null,
    jobsLastDiscoveredAt: files["job-leads.json"].lastDiscoveredAt ?? null,
  };
}

/**
 * Records newly earned Achievements, so they stay earned and are only reported new once.
 * One already recorded keeps its first date: two requests can both see the same one as new.
 */
export async function recordAchievements(dir: string, earned: EarnedAchievement[]): Promise<void> {
  await updateDataFile(dir, "achievements.json", (file) => {
    const recorded = new Set(file.achievements.map((a: EarnedAchievement) => a.id));
    const unrecorded = earned.filter((a) => !recorded.has(a.id));
    if (unrecorded.length === 0) return file;
    return { ...file, achievements: [...file.achievements, ...unrecorded] };
  });
}

/**
 * Saves a change to a Track's Commitment, made at `now`. Core decides which Period it starts
 * in, using the time zone in settings.json, so every Commitment the Track has had is kept.
 */
export async function changeCommitment(dir: string, change: CommitmentChange, now: Date): Promise<void> {
  const { timeZone } = (await readJobHuntState(dir, now)).settings;
  await updateDataFile(dir, "commitments.json", (file) => ({
    ...file,
    commitments: withCommitmentChange(file.commitments, change, localDate(now, timeZone)),
  }));
}

/**
 * Saves a completed onboarding form. Settings are written last, because `onboardedAt` is what
 * marks onboarding as done: if anything before it fails, the job seeker can just submit again.
 */
export async function completeOnboarding(dir: string, onboarding: Onboarding, now: Date): Promise<void> {
  // Each Commitment goes through the same rule as a change on the dashboard: on a Track with
  // none yet it starts this Period, and on a job hunt that already had one it waits for the next.
  const today = localDate(now, (await readJobHuntState(dir, now)).settings.timeZone);
  await updateDataFile(dir, "commitments.json", (file) => {
    let commitments = file.commitments;
    for (const change of onboarding.commitments) {
      commitments = withCommitmentChange(commitments, change, today);
    }
    return { ...file, commitments };
  });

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

/** Reads the settings the job seeker can change after onboarding, including the token from .env. */
export async function readSettings(dir: string, now: Date): Promise<SavedSettings> {
  await upgradeDataFiles(dir, now);
  const settings = await readDataFile(dir, "settings.json");
  return {
    projectRepo: settings.projectRepo ?? null,
    githubToken: await readGitHubToken(dir),
    location: settings.location ?? null,
  };
}

/** Saves a new location, search radius and remote preference. */
export async function saveLocation(dir: string, location: Location): Promise<void> {
  await updateDataFile(dir, "settings.json", (file) => ({ ...file, location }));
}

/** Links a project repo, or unlinks it with null. */
export async function saveProjectRepo(dir: string, projectRepo: RepoRef | null): Promise<void> {
  await updateDataFile(dir, "settings.json", (file) => ({ ...file, projectRepo }));
}

/** The GITHUB_TOKEN saved in the git-ignored .env file, or null if there's none. */
async function readGitHubToken(dir: string): Promise<string | null> {
  const line = (await readEnvLines(dir)).find((line) => line.startsWith(TOKEN_ENV_PREFIX));
  return line ? line.slice(TOKEN_ENV_PREFIX.length) : null;
}

/** Sets GITHUB_TOKEN in the git-ignored .env file, keeping any other lines already in it. */
export async function saveGitHubToken(dir: string, token: string): Promise<void> {
  const otherLines = await readEnvLinesWithoutToken(dir);
  const contents = [...otherLines, `${TOKEN_ENV_PREFIX}${token}`].join("\n") + "\n";
  const path = join(dir, TOKEN_ENV_FILE);
  // Mode 0o600 means only your user account can read the file, as is usual for secrets.
  // `mode` only applies when the file is created, so chmod covers a .env that already existed.
  await writeFile(path, contents, { mode: 0o600 });
  await chmod(path, 0o600);
}

/** Removes GITHUB_TOKEN from .env, keeping its other lines. Deletes .env if nothing else is left. */
export async function removeGitHubToken(dir: string): Promise<void> {
  const otherLines = await readEnvLinesWithoutToken(dir);
  const path = join(dir, TOKEN_ENV_FILE);
  if (otherLines.length > 0) {
    await writeFile(path, otherLines.join("\n") + "\n");
  } else {
    // `force: true` makes this a no-op when there's no .env at all.
    await rm(path, { force: true });
  }
}

/** The non-empty lines of .env, or none if there's no .env. */
async function readEnvLines(dir: string): Promise<string[]> {
  const path = join(dir, TOKEN_ENV_FILE);
  const contents = existsSync(path) ? await readFile(path, "utf8") : "";
  return contents.split("\n").filter((line) => line !== "");
}

/** The lines of .env other than GITHUB_TOKEN, which saving or removing the token keeps. */
async function readEnvLinesWithoutToken(dir: string): Promise<string[]> {
  return (await readEnvLines(dir)).filter((line) => !line.startsWith(TOKEN_ENV_PREFIX));
}

/** Marks a Milestone hit on `hitOn`. One already hit keeps its first date: two quick clicks can both get here. */
export async function hitMilestone(dir: string, kind: MilestoneKind, hitOn: LocalDate): Promise<void> {
  await updateMilestone(dir, kind, (milestone) => ({ ...milestone, hitOn }));
}

/** Adds a reschedule to the end of a Milestone's date history. A Milestone already hit is left alone. */
export async function rescheduleMilestone(dir: string, kind: MilestoneKind, reschedule: Reschedule): Promise<void> {
  await updateMilestone(dir, kind, (milestone) => ({
    ...milestone,
    reschedules: [...(milestone.reschedules ?? []), reschedule],
  }));
}

/** Changes the Milestone of `kind`, unless it's been hit, after which it never changes. */
async function updateMilestone(dir: string, kind: MilestoneKind, change: (milestone: Milestone) => Milestone): Promise<void> {
  await updateDataFile(dir, "milestones.json", (file) => ({
    ...file,
    milestones: file.milestones.map((m: Milestone) => (m.kind === kind && !m.hitOn ? change(m) : m)),
  }));
}

/** Adds an Event the job seeker entered by hand, not going yet. */
export async function addEvent(dir: string, newEvent: NewEvent): Promise<void> {
  // A random id, so Events added here and by the discovery skill never clash.
  const event: Event = { id: randomUUID(), ...newEvent, status: "notGoing", debrief: null };
  await updateDataFile(dir, "events.json", (file) => ({ ...file, events: [...file.events, event] }));
}

/**
 * Records that Event discovery ran at `at`. The /find-events skill records this itself; a headless
 * run from the dashboard records it again once the agent finishes, in case the agent didn't.
 */
export async function recordEventDiscovery(dir: string, at: Date): Promise<void> {
  await updateDataFile(dir, "events.json", (file) => ({ ...file, lastDiscoveredAt: at.toISOString() }));
}

/** Records that Job Lead discovery ran at `at`, the same way recordEventDiscovery does for Events. */
export async function recordJobDiscovery(dir: string, at: Date): Promise<void> {
  await updateDataFile(dir, "job-leads.json", (file) => ({ ...file, lastDiscoveredAt: at.toISOString() }));
}

/** Saves whether the job seeker is going to the Event with `id`. */
export async function setGoing(dir: string, id: string, going: boolean): Promise<void> {
  await updateEvent(dir, id, (event) => ({ ...event, status: going ? "going" : "notGoing" }));
}

/** Saves the Event Debrief for the Event with `id`, replacing any earlier one. */
export async function saveDebrief(dir: string, id: string, debrief: EventDebrief): Promise<void> {
  await updateEvent(dir, id, (event) => ({ ...event, debrief }));
}

/** Changes the Event with `id` in events.json, leaving the others as they are. */
async function updateEvent(dir: string, id: string, change: (event: Event) => Event): Promise<void> {
  await updateDataFile(dir, "events.json", (file) => ({
    ...file,
    events: file.events.map((e: Event) => (e.id === id ? change(e) : e)),
  }));
}

/** Adds Contacts, who haven't reached out yet, and returns them. `eventId` is the Event they were met at, if any. */
export async function addContacts(dir: string, details: ContactDetails[], eventId: string | null): Promise<Contact[]> {
  const added: Contact[] = details.map((d) => ({ id: randomUUID(), ...d, eventId, reachedOut: false }));
  await updateDataFile(dir, "contacts.json", (file) => ({ ...file, contacts: [...file.contacts, ...added] }));
  return added;
}

/** Applies an Event Debrief's changes to the Contacts met at the Event with `eventId`. */
export async function applyDebriefContactChanges(dir: string, eventId: string, changes: DebriefContactChanges): Promise<void> {
  const edits = new Map(changes.edited.map((e) => [e.id, e.details]));
  const added: Contact[] = changes.added.map((d) => ({ id: randomUUID(), ...d, eventId, reachedOut: false }));
  await updateDataFile(dir, "contacts.json", (file) => ({
    ...file,
    contacts: [
      ...file.contacts
        .filter((c: Contact) => !changes.removedIds.includes(c.id))
        .map((c: Contact) => (edits.has(c.id) ? { ...c, ...edits.get(c.id) } : c)),
      ...added,
    ],
  }));
  await unlinkContacts(dir, changes.removedIds);
}

/**
 * Deletes the Contact with `id`. Conversations with them keep their name but lose the link, and
 * Applications they led to lose their Referral.
 */
export async function deleteContact(dir: string, id: string): Promise<void> {
  await updateDataFile(dir, "contacts.json", (file) => ({
    ...file,
    contacts: file.contacts.filter((c: Contact) => c.id !== id),
  }));
  await unlinkContacts(dir, [id]);
}

/** Removes every link to the deleted Contacts with `contactIds`, from Conversations and Referrals. */
async function unlinkContacts(dir: string, contactIds: string[]): Promise<void> {
  if (contactIds.length === 0) return;
  await updateDataFile(dir, "conversations.json", (file) => ({
    ...file,
    conversations: file.conversations.map((c: Conversation) =>
      c.contactId !== null && contactIds.includes(c.contactId) ? { ...c, contactId: null } : c,
    ),
  }));
  await updateDataFile(dir, "applications.json", (file) => ({
    ...file,
    applications: file.applications.map((a: Application) =>
      a.referralContactId !== null && contactIds.includes(a.referralContactId) ? { ...a, referralContactId: null } : a,
    ),
  }));
}

/** Replaces the details of the Contact with `id`, keeping where they met and whether they've reached out. */
export async function editContact(dir: string, id: string, details: ContactDetails): Promise<void> {
  await updateContact(dir, id, (contact) => ({ ...contact, ...details }));
}

/** Saves whether the Contact with `id` has reached out to the job seeker. */
export async function setReachedOut(dir: string, id: string, reachedOut: boolean): Promise<void> {
  await updateContact(dir, id, (contact) => ({ ...contact, reachedOut }));
}

/** Changes the Contact with `id` in contacts.json, leaving the others as they are. */
async function updateContact(dir: string, id: string, change: (contact: Contact) => Contact): Promise<void> {
  await updateDataFile(dir, "contacts.json", (file) => ({
    ...file,
    contacts: file.contacts.map((c: Contact) => (c.id === id ? change(c) : c)),
  }));
}

/** Logs a Conversation. */
export async function addConversation(dir: string, newConversation: NewConversation): Promise<void> {
  const conversation: Conversation = { id: randomUUID(), ...newConversation };
  await updateDataFile(dir, "conversations.json", (file) => ({ ...file, conversations: [...file.conversations, conversation] }));
}

/** Sets the status of the Application with `id` on `today`, which restarts its 30 days before No Response. */
export async function setApplicationStatus(dir: string, id: string, status: SetStatus, today: LocalDate): Promise<void> {
  await updateApplication(dir, id, (application) => withStatus(application, status, today));
}

/** Saves whether the job seeker accepted the Offer on the Application with `id`. */
export async function setOfferAccepted(dir: string, id: string, offerAccepted: boolean): Promise<void> {
  await updateApplication(dir, id, (application) => ({ ...application, offerAccepted }));
}

/** Names the Contact with `contactId` as the Referral of the Application with `id`, or clears it with null. */
export async function setReferral(dir: string, id: string, contactId: string | null): Promise<void> {
  await updateApplication(dir, id, (application) => ({ ...application, referralContactId: contactId }));
}

/** Changes the Application with `id` in applications.json, leaving the others as they are. */
async function updateApplication(dir: string, id: string, change: (application: Application) => Application): Promise<void> {
  await updateDataFile(dir, "applications.json", (file) => ({
    ...file,
    applications: file.applications.map((a: Application) => (a.id === id ? change(a) : a)),
  }));
}

/** Adds a Job Lead the job seeker entered by hand. */
export async function addJobLead(dir: string, newJobLead: NewJobLead): Promise<void> {
  const jobLead: JobLead = { id: randomUUID(), ...newJobLead };
  await updateDataFile(dir, "job-leads.json", (file) => ({ ...file, jobLeads: [...file.jobLeads, jobLead] }));
}

/**
 * Turns the Job Lead with `id` into an Application dated `today`, removing the Job Lead, since a
 * Job Lead is one not applied to yet. Returns false if there's no such Job Lead.
 */
export async function applyToJobLead(dir: string, id: string, today: LocalDate): Promise<boolean> {
  let lead: JobLead | undefined;
  // Finding and removing it in one queued update means two quick clicks can't both turn it into an
  // Application: the second finds it already gone.
  await updateDataFile(dir, "job-leads.json", (file) => {
    lead = file.jobLeads.find((l: JobLead) => l.id === id);
    return { ...file, jobLeads: file.jobLeads.filter((l: JobLead) => l.id !== id) };
  });
  if (!lead) return false;
  const application = applicationFromJobLead(lead, randomUUID(), today);
  await updateDataFile(dir, "applications.json", (file) => ({ ...file, applications: [...file.applications, application] }));
  return true;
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

function timeZoneOf(settings: any): string {
  // `jobif init` saves this computer's time zone. Repos made before it did fall back to the current one.
  return settings.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
}

// Migrations: how each data file is upgraded from one schemaVersion to the next.
// `MIGRATIONS[1]` turns a version 1 file into version 2, and so on. A repo several versions
// behind runs each step in turn. Files a step doesn't list just get the new schemaVersion.

/** What a migration may need to know besides the file itself. */
interface MigrationContext {
  timeZone: string;
  now: Date;
}

type Migration = Partial<Record<string, (file: any, context: MigrationContext) => any>>;

const MIGRATIONS: Record<number, Migration> = {
  // Version 2 keeps every Commitment a Track has had, each starting on its `startsOn` date.
  // Version 1 kept one weekly Commitment per Track with no start date, so it starts this week.
  1: {
    "commitments.json": (file, { timeZone, now }) => ({
      ...file,
      commitments: file.commitments.map((c: object) => ({
        ...c,
        startsOn: weekContaining(localDate(now, timeZone)).start,
      })),
    }),
  },
  // Version 3 adds each Application's Referral. None were recorded before, so every one has none.
  2: {
    "applications.json": (file) => ({
      ...file,
      applications: file.applications.map((a: object) => ({ ...a, referralContactId: null })),
    }),
  },
};

/**
 * Creates any data file the repo is missing, because an older jobif didn't have it, then
 * upgrades, and saves, every data file whose schemaVersion is older than this jobif's.
 */
async function upgradeDataFiles(dir: string, now: Date): Promise<void> {
  for (const [name, contents] of Object.entries(DATA_FILES)) {
    const path = join(dir, "data", name);
    if (existsSync(path)) continue;
    try {
      // "wx" fails if another request created the file in the meantime, which is fine.
      await writeFile(path, JSON.stringify(emptyDataFile(contents), null, 2) + "\n", { flag: "wx" });
    } catch (error) {
      // `(error as NodeJS.ErrnoException).code` reads Node's error code, such as "EEXIST".
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  }

  const timeZone = timeZoneOf(await readJson(dir, "settings.json"));
  for (const name of Object.keys(DATA_FILES)) {
    const { schemaVersion } = await readJson(dir, name);
    if (schemaVersion >= SCHEMA_VERSION) continue;
    // The check above is repeated inside the queued update: another request may have
    // upgraded this file while this one waited its turn, and it mustn't be upgraded twice.
    await queueUpdate(dir, name, readJson, (file) => {
      while (file.schemaVersion < SCHEMA_VERSION) {
        const migrate = MIGRATIONS[file.schemaVersion]?.[name] ?? ((same) => same);
        file = { ...migrate(file, { timeZone, now }), schemaVersion: file.schemaVersion + 1 };
      }
      return file;
    });
  }
}

/** A data file with no data yet, at this jobif's schemaVersion. */
function emptyDataFile(contents: object): Record<string, unknown> {
  return { schemaVersion: SCHEMA_VERSION, ...contents };
}

async function readJson(dir: string, name: string): Promise<any> {
  return JSON.parse(await readFile(join(dir, "data", name), "utf8"));
}

async function readDataFile(dir: string, name: string): Promise<any> {
  const json = await readJson(dir, name);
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
  return queueUpdate(dir, name, readDataFile, change);
}

/** Like `updateDataFile`, but `read` decides how the file is read: upgrades skip the version check. */
function queueUpdate(
  dir: string,
  name: string,
  read: (dir: string, name: string) => Promise<any>,
  change: (file: any) => any,
): Promise<void> {
  const previous = pendingUpdates;
  const update = (async () => {
    // Wait for the update before this one, whether it succeeded or failed.
    await previous.catch(() => {});
    const path = join(dir, "data", name);
    const updated = change(await read(dir, name));
    // Write a temporary file, then rename it over the real one, so a crash mid-write
    // can never leave a half-written data file behind.
    await writeFile(`${path}.tmp`, JSON.stringify(updated, null, 2) + "\n");
    await rename(`${path}.tmp`, path);
  })();
  pendingUpdates = update;
  return update;
}
