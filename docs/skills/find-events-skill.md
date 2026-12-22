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