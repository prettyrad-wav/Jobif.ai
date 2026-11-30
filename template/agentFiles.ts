// The files in a job-hunt repo that the job seeker's agent reads: AGENTS.md (and CLAUDE.md, which
// points at it) explains the data files, and each skill is one discovery job. The skill files
// belong to jobif, so `jobif` refreshes them every time it starts; AGENTS.md belongs to the job
// seeker once it's written, so it's only ever created, never overwritten.

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/** Marks where AGENTS.md's description of the data files starts. */
const DATA_FILES_MARKER = "<!-- jobif:data-files -->";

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
| \`interview-prep.json\` | \`solvedProblems\`: Blind 75 problems checked off, \`{ slug, solvedAt }\`. |
| \`achievements.json\` | \`achievements\`: Achievements earned, \`{ id, earnedAt }\`. Only jobif writes these. |
| \`contacts.json\`, \`conversations.json\`, \`job-leads.json\`, \`applications.json\` | Not used yet. Leave them alone. |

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

## Skills

- **find-events**: finds local tech Events and adds them to \`events.json\`. Its instructions are in
  \`.agents/skills/find-events/SKILL.md\`. If I ask you to find events, follow that file.
<!-- /jobif:data-files -->
`;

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

/**
 * Skill files by their path in the repo. Claude Code finds skills in .claude/skills; Codex and
 * other agents in .agents/skills. Both get the same file, so there's one set of instructions.
 */
export const SKILL_FILES: Record<string, string> = {
  ".agents/skills/find-events/SKILL.md": FIND_EVENTS_SKILL,
  ".claude/skills/find-events/SKILL.md": FIND_EVENTS_SKILL,
};

/**
 * Brings the agent files in a job-hunt repo up to date with this jobif: rewrites the skill files,
 * and describes the data files in an AGENTS.md written by a jobif from before they were described.
 * An AGENTS.md the job seeker has changed is left alone.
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
  if (agents.includes(OLD_AGENTS_PLACEHOLDER)) {
    const dataFiles = AGENTS_MD.slice(AGENTS_MD.indexOf(DATA_FILES_MARKER));
    await writeFile(agentsPath, agents.replace(OLD_AGENTS_PLACEHOLDER, dataFiles));
  }
}
