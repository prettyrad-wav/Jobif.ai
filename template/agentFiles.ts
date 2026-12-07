// The files in a job-hunt repo that the job seeker's agent reads: AGENTS.md (and CLAUDE.md, which
// points at it) explains the data files, and each skill is one discovery job. The skill files
// belong to jobif, so `jobif` refreshes them every time it starts; AGENTS.md belongs to the job
// seeker once it's written, so only a data-files section an older jobif wrote, unchanged, is replaced.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/** Mark where AGENTS.md's description of the data files starts and ends. */
const DATA_FILES_MARKER = "<!-- jobif:data-files -->";
const DATA_FILES_END_MARKER = "<!-- /jobif:data-files -->";

export const AGENTS_MD = `# My job hunt

This repo holds my Jobif.ai data. Run \`npx jobif\` here to open the dashboard.

${DATA_FILES_MARKER}
## The data files

Everything lives in JSON files in \`data/\`. The Jobif.ai dashboard reads and writes them too, so:

- Keep every file valid JSON, formatted with 2-space indents.
- Never change or remove \`schemaVersion\`. It tells jobif how to read the file.
- Only add or change what you were asked to. Never delete my entries or rewrite ones I made.
- Dates are \`YYYY-MM-DD\`. Timestamps are ISO, such as \`2026-11-25T12:00:00.000Z\`. Event times
  are \`YYYY-MM-DDTHH:mm\` in my local time zone (the \`timeZone\` in \`settings.json\`), with no offset.
- \`.env\` holds my GitHub token. Never print it, copy it or commit it.

| File | What's in it |
| --- | --- |
| \`settings.json\` | \`timeZone\`, \`onboardedAt\`, \`projectRepo\` (\`{ owner, name }\` or null), and \`location\`: \`{ place, searchRadiusMiles, remotePreference }\`, where \`place\` is a city such as "Tampa, FL" and \`remotePreference\` is \`onsite\`, \`hybrid\`, \`remote\` or \`any\`. |
| \`commitments.json\` | \`commitments\`: every Commitment each Track has had, \`{ track, target, period, startsOn }\`. Change these on the dashboard, not here. |
| \`milestones.json\` | \`milestones\`: \`{ kind, targetDate, reschedules, hitOn }\`. Change these on the dashboard, not here. |
| \`events.json\` | \`events\`: in-person tech networking Events (see below), and \`lastDiscoveredAt\`, when Events were last searched for. |
| \`job-leads.json\` | \`jobLeads\`: jobs I haven't applied to yet (see below), and \`lastDiscoveredAt\`, when Job Leads were last searched for. |
| \`applications.json\` | \`applications\`: jobs I've applied to, \`{ id, company, role, url, appliedOn, status, statusChangedOn, offerAccepted, referralContactId }\`, where \`referralContactId\` is the id of the Contact who referred me, or null. Change these on the dashboard, not here. |
| \`interview-prep.json\` | \`solvedProblems\`: Blind 75 problems checked off, \`{ slug, solvedAt }\`. |
| \`achievements.json\` | \`achievements\`: Achievements earned, \`{ id, earnedAt }\`. Only jobif writes these. |
| \`contacts.json\`, \`conversations.json\` | The people I've met and talked to. Change these on the dashboard, not here. |

### Events

Each Event in \`events.json\` looks like this:

\`\`\`json
{
  "id": "found-2026-12-03-tampa-js-meetup",
  "name": "Tampa JS Meetup",
  "startsAt": "2026-12-03T18:30",
  "location": "Embarc Collective, 802 E Whiting St, Tampa, FL",
  "url": "https://www.meetup.com/tampa-js/events/123456789/",
  "status": "notGoing",
  "debrief": null
}
\`\`\`

\`location\` and \`url\` may be null. \`status\` (\`going\` or \`notGoing\`) and \`debrief\` are mine: I set
them on the dashboard, so never change them.

### Job Leads

Each Job Lead in \`job-leads.json\` looks like this:

\`\`\`json
{
  "id": "found-acme-junior-frontend-developer",
  "company": "Acme",
  "role": "Junior Frontend Developer",
  "url": "https://jobs.acme.example/123"
}
\`\`\`

\`url\` may be null. When I hit "Applied" on the dashboard, jobif moves the Job Lead to
\`applications.json\`.

## Skills

- **find-events**: finds local tech Events and adds them to \`events.json\`. Its instructions are in
  \`.agents/skills/find-events/SKILL.md\`. If I ask you to find events, follow that file.
- **find-jobs**: finds jobs I can get without a degree and adds them to \`job-leads.json\`. Its
  instructions are in \`.agents/skills/find-jobs/SKILL.md\`. If I ask you to find jobs, follow that file.
${DATA_FILES_END_MARKER}
`;

/**
 * SHA-256 hashes of the data-files sections older jobifs wrote into AGENTS.md, from DATA_FILES_MARKER
 * to DATA_FILES_END_MARKER. A section that still matches one is jobif's to replace; one the job
 * seeker has edited won't match, so it's left alone. Add the current section's hash here whenever
 * AGENTS_MD's section changes.
 */
const OLD_DATA_FILES_HASHES = new Set([
  // Before Job Leads: Events and /find-events only.
  "250f053eaefbc3baef0780ada2b9a965471d24fd89844a4df8d808562ce10bbb",
]);

/** What `jobif init` wrote into AGENTS.md before the data files were described. */
const OLD_AGENTS_PLACEHOLDER = "<!-- Instructions describing the data files for your agent will be added here. -->\n";

export const FIND_EVENTS_SKILL = `---
name: find-events
description: Find upcoming in-person tech networking events near me and add new ones to data/events.json. Use when I ask to find, discover or refresh events.
---

<!-- Written by jobif, which replaces this file each time it starts. Your changes here will be lost. -->

# Find events

Find in-person tech networking events near me and add the new ones to \`data/events.json\`.
Read \`AGENTS.md\` first: it explains the data files and their rules.

1. **Where to look.** Read \`location\` in \`data/settings.json\`: search within
   \`searchRadiusMiles\` of \`place\`. If there's no location saved, stop and tell me to set one on
   the dashboard's Settings page.

2. **What to look for.** Events in the next 30 days that a new developer can walk into and meet
   people in tech: meetups, user groups, hack nights, demo days, tech talks, coworking or startup
   community events, and free or cheap conferences. Skip online-only events, paid trainings,
   recruiting pitches and events that have already started.

3. **Where to search.** Use web search across public event sources, such as Meetup, Luma,
   Eventbrite, the city's tech community calendars and Slack/Discord-linked event pages, local
   coworking spaces and startup hubs, and universities' public events. Open each event's page to
   check its date, time and place: search snippets are often out of date.

4. **Skip Events already listed.** Read \`data/events.json\` first. An event is already listed if an
   Event has the same \`url\`, or the same name (ignoring case) on the same date. Don't add it again,
   and don't change the Events already there.

5. **Add each new Event** to the end of \`events\`, shaped as in \`AGENTS.md\`:
   - \`id\`: \`found-\` plus its date and a short slug of its name, such as
     \`found-2026-12-03-tampa-js-meetup\`. Make sure no other Event has the same id.
   - \`name\`: the event's own title.
   - \`startsAt\`: \`YYYY-MM-DDTHH:mm\`, as the event's page shows it. Events are near me, so that's my
     local time. No offset.
   - \`location\`: the venue and address, or null if the page doesn't say.
   - \`url\`: the event's own page (not a search results page), or null.
   - \`status\`: \`"notGoing"\`. \`debrief\`: \`null\`.

6. **Record the run.** Set \`lastDiscoveredAt\` at the top level of \`data/events.json\` to the current
   time as an ISO timestamp, such as \`2026-11-25T12:00:00.000Z\`, even if you found nothing new.
   Keep \`schemaVersion\` as it is.

7. **Tell me** how many Events you added and list them, one line each with the date and name.
`;

export const FIND_JOBS_SKILL = `---
name: find-jobs
description: Find entry-level developer jobs I can get without a CS degree and add new ones to data/job-leads.json. Use when I ask to find, discover or refresh jobs or Job Leads.
---

<!-- Written by jobif, which replaces this file each time it starts. Your changes here will be lost. -->

# Find jobs

I'm a new developer without a CS degree. Find open jobs I have a real shot at and add the new ones
to \`data/job-leads.json\` as Job Leads. Read \`AGENTS.md\` first: it explains the data files and their rules.

1. **Where to look.** Read \`location\` in \`data/settings.json\`. If there's no location saved, stop
   and tell me to set one on the dashboard's Settings page. Then follow \`remotePreference\`:
   - \`onsite\`: onsite jobs within \`searchRadiusMiles\` of \`place\`.
   - \`hybrid\`: onsite or hybrid jobs within \`searchRadiusMiles\` of \`place\`.
   - \`remote\`: fully remote jobs open to someone living in \`place\` (check the country and any
     state or time zone limits).
   - \`any\`: all of the above.

2. **What to look for.** Junior, entry-level, associate and apprentice software jobs: developer,
   engineer, frontend, backend, full stack, QA/test automation, support engineer, and similar.
   Only jobs posted in the last 30 days and still open. Skip senior, lead, staff and principal
   roles, jobs asking for more than 2 years of experience, unpaid internships, contract-to-hire
   agencies' reposts, and anything that requires a degree with no alternative.

3. **What to favor.** Put these first, and spend most of your search on them:
   - Postings that say "or equivalent experience", "degree not required", "bootcamp grads welcome",
     or that ask for skills and projects rather than a degree.
   - Small companies and startups (roughly under 200 people), where a portfolio counts for more
     and fewer applicants compete. Big companies are fine when the posting itself has
     equivalent-experience wording.

4. **Where to search.** Use web search across public job sources, such as the companies' own careers
   pages, Wellfound, Y Combinator's Work at a Startup, Built In, LinkedIn and Indeed listings,
   We Work Remotely and Remote OK (for remote jobs), and local tech community job boards. Open each
   posting to check it's still open and to read its requirements: search snippets are often out of date.

5. **Skip jobs already listed.** Read \`data/job-leads.json\` and \`data/applications.json\` first. A
   job is already listed if a Job Lead or an Application has the same \`url\`, or the same \`company\`
   and \`role\` (ignoring case). Don't add it again, and don't change or remove anything already there.

6. **Add each new Job Lead** to the end of \`jobLeads\`, shaped as in \`AGENTS.md\`:
   - \`id\`: \`found-\` plus a short slug of the company and role, such as
     \`found-acme-junior-frontend-developer\`. Make sure no other Job Lead has the same id.
   - \`company\`: the company's name.
   - \`role\`: the job title, as the posting shows it.
   - \`url\`: the posting's own page (not a search results page), or null.
   Aim for 5 to 15 good Job Leads rather than as many as possible.

7. **Record the run.** Set \`lastDiscoveredAt\` at the top level of \`data/job-leads.json\` to the
   current time as an ISO timestamp, such as \`2026-11-25T12:00:00.000Z\`, even if you found nothing
   new. Keep \`schemaVersion\` as it is.

8. **Tell me** how many Job Leads you added and list them, one line each with the company, role,
   whether it's onsite, hybrid or remote, and why it suits me (such as "or equivalent experience",
   or a 30-person startup).
`;

/**
 * Skill files by their path in the repo. Claude Code finds skills in .claude/skills; Codex and
 * other agents in .agents/skills. Both get the same file, so there's one set of instructions.
 */
export const SKILL_FILES: Record<string, string> = {
  ".agents/skills/find-events/SKILL.md": FIND_EVENTS_SKILL,
  ".claude/skills/find-events/SKILL.md": FIND_EVENTS_SKILL,
  ".agents/skills/find-jobs/SKILL.md": FIND_JOBS_SKILL,
  ".claude/skills/find-jobs/SKILL.md": FIND_JOBS_SKILL,
};

/**
 * Brings the agent files in a job-hunt repo up to date with this jobif: rewrites the skill files,
 * and describes the data files in an AGENTS.md written by an older jobif, whether it had no
 * description yet or an older one. A description the job seeker has changed is left alone.
 */
export async function updateAgentFiles(dir: string): Promise<void> {
  for (const [path, contents] of Object.entries(SKILL_FILES)) {
    const fullPath = join(dir, path);
    const current = existsSync(fullPath) ? await readFile(fullPath, "utf8") : null;
    if (current === contents) continue;
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, contents);
  }

  const agentsPath = join(dir, "AGENTS.md");
  if (!existsSync(agentsPath)) return;
  const agents = await readFile(agentsPath, "utf8");
  const dataFiles = dataFilesSection(AGENTS_MD)!;
  if (agents.includes(OLD_AGENTS_PLACEHOLDER)) {
    await writeFile(agentsPath, agents.replace(OLD_AGENTS_PLACEHOLDER, dataFiles + "\n"));
    return;
  }
  const current = dataFilesSection(agents);
  if (current !== null && OLD_DATA_FILES_HASHES.has(sha256(current))) {
    await writeFile(agentsPath, agents.replace(current, dataFiles));
  }
}

/** AGENTS.md's description of the data files, both markers included, or null if it has none. */
function dataFilesSection(agents: string): string | null {
  const start = agents.indexOf(DATA_FILES_MARKER);
  const end = agents.indexOf(DATA_FILES_END_MARKER);
  if (start === -1 || end < start) return null;
  return agents.slice(start, end + DATA_FILES_END_MARKER.length);
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}
