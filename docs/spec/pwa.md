# Spec: the Jobif.ai PWA

The rebuild of Jobif.ai as a hosted PWA. Terms follow [GLOSSARY.md](../../GLOSSARY.md). The why is in [ADR 0004](../adr/0004-hosted-pwa-on-supabase.md) (hosted PWA on Supabase) and [ADR 0005](../adr/0005-mantine-for-ui-components.md) (Mantine). Screens are in [the wireframe brief](../wireframe-brief.md) and `assets/brand-wireframes.pdf`; brand tokens are in `assets/jobif-brand-kit/`.

The local-first version is tagged `local-first` (commit `8218d15`). Anything deleted below can be read or restored from there.

## How we build it

- **Vertical slices.** Each issue is one slice: its migration, row-level security (RLS) policies, `core/` changes and screen, together. The schema below is a draft to think with, not a contract: each slice builds and corrects the tables it needs.
- **Walking skeleton first.** The first slice proves every layer works together before any feature exists.
- **Two GitHub milestones.**
  1. **PWA: solo**: the whole game loop for one job seeker, with shared Public Events.
  2. **PWA: Friends + AI**: everything social, and everything that uses the job seeker's AI key.
- **`core/` is adapted as slices need it**, not refactored up front.
- **Tests.** vitest for `core/`. Every table gets an RLS test (`supabase test db`) proving another job seeker can't read or change rows they shouldn't. UI tests only where a slice puts logic in a component.

## Repo layout

```
src/          React app: components/, pages/, api.ts, thin App.tsx
core/         pure rules, shared by the app and Supabase functions
supabase/     migrations/, functions/ (Deno), tests/, seed.sql
public/       manifest, app icons
docs/         ADRs, this spec, wireframe brief
```

One `package.json`, one `tsconfig.json`, one `vite.config.ts` (React + PWA plugin, no proxy: the browser talks to Supabase directly).

## Environments

- **Local:** OrbStack (Docker) and the Supabase CLI run a local Supabase. Migrations live in `supabase/migrations/` and are reviewed like any code.
- **Production:** a free Supabase cloud project, and the frontend on Vercel. Every PR gets a Vercel preview link, which is how a slice gets tried on a phone.

## Cleanup

Delete:

- `cli/`, `server/`, `client/`, `template/` (including `jobHuntRepo.ts` and `agentFiles.ts`), `github/`
- `vite.config.ts`, `client/tsconfig.json` and the root `tsconfig.json` (rewritten in the walking skeleton)
- `express`, `open` and `bin` in `package.json`
- `docs/v1-build-plan.md`, `docs/figma-prompt.md`, `docs/figma-hifi-prompt.md`

Before deleting `template/agentFiles.ts`, copy its `find-events` skill to `docs/find-events-skill.md`, for adding starter Events by hand. Read `github/pushDays.ts` again from the tag when building the Push-days slice.

Keep: `core/`, ADRs 0001–0003 (already marked superseded), `docs/achievements.md`, `docs/wireframe-brief.md`, `assets/`.

## User stories

Each story names the ticket that delivers it.

### Signing in and getting started

1. As a job seeker, I want to sign in with GitHub or Google, so that I don't need another password. (#40)
2. As a job seeker, I want to sign out, so that I can use Jobif.ai safely on a shared computer. (#40, #70)
3. As a job seeker, I want to use the same screens on my phone and my laptop, so that I can work from wherever I am. (#40)
4. As a new job seeker, I want to enter my city and how far I'll travel, so that I only see Events I can get to. (#41)
5. As an iPhone user, I want to be shown how to add Jobif.ai to my home screen, so that it works like an app and can send me notifications. (#41, #68)
6. As a job seeker, I want to change my display name, so that Jobif.ai shows the name I go by. (#70)
7. As a job seeker, I want to change my city and radius later, so that Events stay relevant if I move or will travel farther. (#70)
8. As a job seeker, I want one Settings tab for my profile, notifications, Job Goals and account, so that I know where to change things. (#70; #45, #51, #57 and #58 add their sections)

### Tracks, Commitments and Streaks

9. As a job seeker, I want to set a Commitment the first time I open a Track, so that I start each Track with a target that fits my week. (#42)
10. As a job seeker, I want to change a Commitment later, so that I can raise or lower it as my situation changes, starting from the next Period. (#42)
11. As a job seeker, I want to see all four Tracks' progress and Streaks on Home, so that I know at a glance where I'm behind. (#42)
12. As a job seeker, I want each Track page to show that Track's progress and Streak at the top, so that I see the effect of what I log there. (#42)
13. As a job seeker, I want to see the Streak Freezes I've banked, so that I know whether a missed Period will break my Streak. (#42)
14. As a job seeker, I want a Reminder when I'm falling behind a Commitment, so that I can catch up before the Period ends. (#56)
15. As a job seeker, I want a halfway check-in on my monthly Networking Commitment, so that the month doesn't slip by. (#56)

### Interview Prep

16. As a job seeker, I want to check off NeetCode 150 problems, each linking to LeetCode (or to NeetCode's free version when LeetCode's needs a subscription), so that I can practise on my phone and track what's done. (#43)
17. As a job seeker, I want to filter problems by solved and unsolved, so that I can pick what to do next. (#43)
18. As a job seeker, I want solved problems to count toward my Interview Prep Commitment, so that practice keeps my Streak alive. (#43)

### Project

19. As a job seeker, I want to set up a Project with its repo, problem, users and Milestone dates, so that the Project Track measures real progress. (#44)
20. As a job seeker, I want to edit a Project's details later, so that its description and links stay current. (#44)
21. As a job seeker, I want to keep several Projects and choose which is Active, so that I can defer one without losing it. (#44)
22. As a job seeker, I want to hit or reschedule a Milestone when it's due, so that a missed date becomes a new plan instead of a failure. (#44)
23. As a job seeker, I want to connect my repo read-only, so that the days I push count without me logging them. (#45)
24. As a job seeker, I want to set a Pivot Checkpoint, so that I decide in advance when to widen my search. (#54)

### Networking

25. As a job seeker, I want to keep my Contacts in one place with how to reach them, so that I can follow up with people I meet. (#46)
26. As a job seeker, I want to add a new Contact wherever I'm picking one, so that I never leave a form to do it. (#46)
27. As a job seeker, I want to delete a Contact, so that I don't keep someone's details after they ask me not to. (#46)
28. As a job seeker, I want to log a Conversation with a Contact, so that coffee chats count toward my Networking Commitment. (#47)
29. As a job seeker, I want to edit or delete a Conversation, so that I can fix a mistake. (#47)
30. As a job seeker, I want to add an Event I've found, so that I and other job seekers nearby can go. (#48)
31. As a job seeker, I want to see every Event within my radius and mark the ones I'm going to, so that I can plan my month. (#48)
32. As a job seeker, I want to un-mark an Event I'm no longer going to, so that my Going list stays true. (#48)
33. As a job seeker, I want to add an Event I'm going to to my calendar, so that I don't forget it. (#48)
34. As a job seeker with few Events nearby, I want to see the nearest ones beyond my radius, so that the list is never empty. (#69)
35. As a job seeker adding an Event, I want to be told if it's already listed, so that the pool doesn't fill with duplicates. (#69)
36. As the job seeker who added an Event, I want to edit or cancel it, so that the people going have the right details. (#49)
37. As a job seeker, I want to Report a bad Event, so that spam and online events don't clutter everyone's list. (#49)
38. As a job seeker going to an Event, I want to be told if it's cancelled, so that I don't show up to nothing. (#49)
39. As a job seeker, I want to debrief after an Event, saving the people I met as Contacts, so that attending counts and the contacts aren't lost. (#50)
40. As a job seeker, I want a Reminder while a Debrief is waiting, so that I fill it in while I still remember. (#50)

### Jobs

41. As a job seeker, I want to log an Application with only Company, Position and date required, so that logging takes seconds. (#52)
42. As a job seeker, I want to set a Follow-up date and Contact and get a Reminder that day, so that I actually follow up. (#52)
43. As a job seeker, I want to record who referred me, so that I remember who helped. (#52)
44. As a job seeker, I want to update an Application's status, so that my pipeline stays accurate. (#52)
45. As a job seeker, I want an Application with no news for 30 days to show No Response, so that I stop waiting on it. (#52)
46. As a job seeker, I want to edit or delete an Application, so that I can fix mistakes. (#52)
47. As a job seeker, I want to mark an Offer as accepted, so that I earn the Hired Achievement. (#52)
48. As a job seeker, I want totals, a pipeline graph and a job type graph above my Applications table, so that I see how my search is going. (#53)
49. As a job seeker, I want to set Job Goals, so that Discovery finds jobs that fit me. (#51)
50. As a job seeker, I want new Job Leads found for me every day, so that I don't trawl job boards. (#51)
51. As a job seeker, I want to dismiss Leads I don't want, so that they never come back. (#51)
52. As a job seeker, I want to mark a Lead as applied and have its Application filled in, so that I don't type it twice. (#51)

### Notifications and Achievements

53. As a job seeker, I want a bell listing my Notifications, newest first, with unread ones marked, so that nothing is missed. (#56)
54. As a job seeker, I want push notifications on my phone and desktop for the kinds I choose, so that Jobif.ai reaches me without nagging. (#57)
55. As a job seeker, I want to earn Achievements and see them on a Trophy Shelf, so that progress feels rewarded. (#55)
56. As a job seeker, I want to see every Achievement I could earn, so that I have something to aim for. (#55)

### Privacy

57. As a job seeker, I want my data visible only to me, so that I can trust Jobif.ai with my job hunt and my Contacts. (every ticket, through row-level security tests)
58. As a job seeker, I want to read a privacy policy, so that I know what's kept and why. (#58)
59. As a job seeker, I want to export all my data, so that I can leave with it. (#58)
60. As a job seeker, I want to delete my account and everything private to me, so that nothing is left behind. (#58)

### Friends + AI

61. As a job seeker, I want a username and profile photo, so that Friends can find and recognise me. (#59)
62. As a job seeker, I want to find other job seekers and share a Friend Invite Link, so that my classmates join me. (#60)
63. As a job seeker, I want to see which Friends are going to an Event and invite them, so that I don't go alone. (#61)
64. As a job seeker, I want to send a Job Lead to a Friend, so that we help each other. (#62)
65. As a job seeker, I want to add my own AI key, kept encrypted, so that I can use the AI tools without the author paying. (#63)
66. As a job seeker, I want my Job Leads ranked by fit with a reason for each, so that I apply to the best ones first. (#64)
67. As a job seeker, I want to run an AI web search for jobs or Events by hand, so that I find what Discovery misses. (#65, #66)

## Decisions

### Tracks and Commitments

- The Networking Commitment is **monthly**. Project, Job Search and Interview Prep are **weekly**. The job seeker never picks the Period, so the Commitment form is just a number.
- The halfway check-in Reminder on the Networking Commitment stays for now. Reminder timing will be revisited once the PWA is in real use.
- `core/` renames the `application` Track to `jobSearch`, and Blind 75 to the NeetCode 150 (see `docs/achievements.md`).
- Correction to the wireframes: the Home Networking card reads "Attend 3 events or conversations per month · 2 of 3 this month". The PDF is not being redone.

### Events

- Each job seeker has a city and a radius in miles. Every Events list shows the Events inside the radius, then a section headed **"Events from farther away"**: the nearest 10 beyond the radius, within 100 miles.
- Every Event added by hand is a **Public Event**. AI Search results are **Private Events** until marked going (PWA: Friends + AI).
- Only the job seeker who added an Event can edit it. Once anyone else is going, it can be **cancelled** but not deleted, and everyone going gets a Reminder.
- Anyone can **Report** a Public Event. Past Events drop out of lists.
- Adding an Event that looks like one already listed (same date, similar name, same venue) asks "Is this the same event?"
- A job seeker going to an Event can add it to Google Calendar.
- Starter Events: before inviting anyone, the author adds local Events by hand, possibly using the old `find-events` skill offline. This isn't part of the app.

### Jobs

- Discovery for jobs uses **Adzuna** only, called daily with the author's key, searching each job seeker's Job Goals. Other sources can be added later.
- A Job Lead can be **dismissed** and never comes back. Leads not dismissed or applied to drop out after **30 days**.
- Marking a Lead as applied creates its Application, filled in from the Lead.
- Application fields: Company, Position and Date applied (default today) are required; Status defaults to Applied. Optional: Location, Job type (in-person, remote, hybrid, travel), Follow-up date and Follow-up Contact, Referral (a Contact picker; empty means none), Salary min and max (whole dollars per year), Link, Notes.
- Deleting a Contact erases their details, but Conversations with them stay as a nameless "deleted Contact" and still count, so past Periods and Streaks don't change. Follow-up and Referral links on Applications are cleared.
- Conversations are always with a Contact (the glossary's rule). `core/conversations.ts` currently allows someone who isn't a Contact; that changes.

### Accounts and privacy

- Sign in with GitHub or Google. In PWA: solo the profile is a display name (from sign-in, editable) and an initials avatar. Usernames and photo upload come with Friends.
- Deleting an account deletes everything private to the job seeker. Their Public Events stay, shown as "added by a former member", and can no longer be edited.
- Export my data downloads everything private to the job seeker as JSON.
- No import from the local-first version.

## Draft schema

Postgres in Supabase. Every table has RLS on. Unless noted, a table has `user_id` referencing `auth.users` with `on delete cascade`, and its policy is "a job seeker reads and writes only their own rows". `id`s are UUIDs; `created_at` is on every table and not listed.

### PWA: solo

| Table | Columns | Notes |
|---|---|---|
| `profiles` | `user_id` (PK), `display_name`, `time_zone`, `place`, `location` (point), `event_radius_miles`, `onboarded_at`, `push_reminders`, `push_achievements`, `push_discovery` (default off) | Created on first sign-in. |
| `commitments` | `track`, `target`, `starts_on` | Every Commitment a Track has had, as `core/commitments.ts` keeps it. The Period comes from the Track. |
| `projects` | `name`, `description`, `problem`, `users`, `repo_owner`, `repo_name`, `status` (active, deferred, launched, abandoned) | Unique index: at most one `active` per job seeker. |
| `milestones` | `project_id` (null for the Pivot Checkpoint), `kind` (mvp, firstUser, pivotCheckpoint), `target_date`, `hit_on` | |
| `milestone_reschedules` | `milestone_id`, `date`, plus the fields of `core`'s `Reschedule` | |
| `github_connections` | `installation_id`, `project_id` | The GitHub App's install for one repo. No token stored. |
| `push_days` | `project_id`, `day` | Filled by a scheduled function from the GitHub App. |
| `solved_problems` | `slug`, `solved_on` | NeetCode 150. |
| `contacts` | `name`, `email`, `linkedin`, `phone`, `website`, `where_met`, `notes`, `event_id`, `reached_out` | At least one way to reach them (as in `core/contacts.ts`). |
| `conversations` | `contact_id` (required), `date`, `notes` | |
| `events` | `added_by` (nullable, `on delete set null`), `visibility` (public, private), `source` (manual, ai), `name`, `starts_at` (timestamptz), `venue_name`, `address`, `location` (point), `url`, `cancelled_at` | **Shared.** Read: Public Events, or your own Private ones. Insert: as yourself. Update: only `added_by = you`. Delete: only yours, and only if nobody else is going. |
| `event_attendance` | `event_id`, `user_id` | "Going". Your own rows only; a count of who's going comes from a function, so other job seekers' rows stay hidden. |
| `event_debriefs` | `event_id`, `attended`, `people_talked_to`, `exchanged_contact_info`, `leads_or_offers`, `notes`, `completed_at` | |
| `event_reports` | `event_id`, `reason` | Insert only. |
| `job_goals` | `user_id` (PK), `titles` (text[]), `place`, `location` (point), `radius_miles`, `job_types` (text[]), `min_salary` | |
| `job_leads` | `source`, `external_id`, `company`, `role`, `location_text`, `job_type`, `salary_min`, `salary_max`, `url`, `posted_on`, `found_at`, `dismissed_at` | Unique on (`user_id`, `source`, `external_id`), so daily Discovery doesn't duplicate. |
| `applications` | `job_lead_id`, `company`, `position`, `location_text`, `job_type`, `applied_on`, `status` (applied, interviewing, offer, rejected), `status_changed_on`, `offer_accepted`, `follow_up_on`, `follow_up_contact_id`, `referral_contact_id`, `salary_min`, `salary_max`, `url`, `notes` | No Response is worked out by `core/`, never stored. |
| `achievements` | `achievement_id`, `earned_at` | Unique on (`user_id`, `achievement_id`). |
| `notifications` | `kind` (reminder, achievement, friends, discovery), `title`, `body`, `link`, `read_at` | Written by functions, read by the bell. |
| `push_subscriptions` | `endpoint`, `p256dh`, `auth` | One per device. |

Distances use PostGIS (`location` columns), which Supabase supports.

### PWA: Friends + AI

| Table / change | Notes |
|---|---|
| `profiles.username`, `profiles.avatar_path` | Avatar in Supabase Storage. |
| `friendships` | A request and whether it was accepted. Friends can see each other's `event_attendance`. |
| `friend_invite_links` | One per job seeker. |
| `event_invites` | An Event sent to a Friend; accepted or declined. |
| `job_leads.shared_by` | Shared Job Leads are a copy in the Friend's Job Leads. |
| `ai_settings` | Provider, the key in Supabase Vault (never returned to the browser), auto AI Ranking flag, resume. |
| `job_leads.ai_rank`, `job_leads.ai_reason` | AI Ranking. |
| `ai_searches` | When each AI Search ran, for the "may be stale" message. AI-found Events are Private Events in `events`. |

## Scheduled work

Supabase cron calling Deno functions that import `core/`:

- **Daily Discovery:** Adzuna for each job seeker's Job Goals, into `job_leads`; new Public Events near them. Then a Discovery Notification.
- **Daily evaluation:** `core/`'s rules for each job seeker → Reminders and Achievements written to `notifications` and `achievements`, then sent as push where allowed.
- **Push-days:** read commits from each connected repo through the GitHub App.
- **Clean-up:** drop Job Leads after 30 days.

The browser also runs `core/` to show progress, Streaks and Milestones instantly. Recording Achievements happens only on the server, so they're earned once.

## Slices

Each slice is a GitHub issue; the blocked-by links on GitHub are the source of truth for order.

### Milestone: PWA: solo

1. #39 Delete the local-first code
2. #67 Adapt the shared rules to the PWA glossary (prefactor)
3. #40 App shell with sign-in
4. #68 Deployed, installable PWA
5. #41 Onboarding: city, radius, Add to Home Screen
6. #70 Settings tab and profile
7. #42 Commitments and Track cards
8. #56 Notifications and the daily evaluation (later slices each add their own Reminder)
9. #43 Prep: NeetCode 150
10. #44 Projects and Milestones
11. #45 Push-days via a GitHub App
12. #54 Pivot Checkpoint
13. #46 Contacts
14. #47 Conversations
15. #48 Add and browse Events
16. #69 Events from farther away and the duplicate check
17. #49 Edit, cancel and report Events
18. #50 Event Debrief
19. #52 Log an Application
20. #53 Applications at a glance
21. #51 Job Goals and Discovery (includes marking a Lead as applied)
22. #55 Achievements
23. #57 Push notifications
24. #58 Privacy: policy, export, delete account (last, so export covers every table)

The **+** menu gets each entry in the slice that builds its form.

### Milestone: PWA: Friends + AI

25. #59 Usernames and profile photos
26. #60 Friends: requests, invite link, search
27. #61 Events with Friends: who's going and Invites
28. #62 Shared Job Leads
29. #63 AI key setup
30. #64 AI Ranking
31. #65 AI Search for Job Leads
32. #66 AI Search for Events

## Open questions

To settle in the slice that needs them:

- **Address autocomplete and geocoding** (slices 3, 10, 13): which service turns an address or city into a point? Free options include Geoapify, Mapbox and OpenStreetMap's Nominatim.
- **One location or two?** Job Goals have their own location and distance, and Events use the profile's city and radius. Should they be the same place with two radii?
- **When does a reported Event get hidden?** For example, after 3 Reports, pending the author's review.
- **Event time zones**: `starts_at` is stored as a timestamp, shown in the venue's local time.

## Later ideas

- Organizers post Events, as on Facebook Events, rather than any job seeker adding them.
- A paid events API, or an AI events search on the author's key available to everyone, as part of a subscription.
- More job sources: JSearch, and Greenhouse/Lever/Ashby boards for companies the job seeker picks.
- A calendar brief (ADR 0004).
- Learning resources on the Prep page.
