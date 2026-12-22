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