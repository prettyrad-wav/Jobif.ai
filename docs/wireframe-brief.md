# Wireframe Brief

The UI decisions for the rebuild, to work from when making wireframes. Terms follow [GLOSSARY.md](../GLOSSARY.md). The architecture is in [ADR 0004](adr/0004-hosted-pwa-on-supabase.md).

## Approach

- **Phone first.** Most job seekers will use Jobif.ai on their phones, and the whole app must work there. Desktop gets the same screens, with the bottom nav becoming a left sidebar.
- **Two passes in Figma (free plan).**
  1. Low-fi: every screen as boxes and labels, to settle layout and flows. Keep it short, so no time goes into polishing a screen that later gets cut.
  2. Hi-fi: the core screens plus a small style guide (colors, type, spacing, radius). Core screens: Home, Networking → Events, Jobs → Applications, Project, and the + forms. Other screens reuse the style guide.
- **Design with standard components, built later in Mantine.** Figma has no Mantine library, so designs use common component patterns styled from the brand tokens, and Mantine's theme is set to match the design (with `@mantine/charts` for graphs).
- **Assets to collect:** logo, default avatar, Achievement trophy art.
- **Forms:** full forms, but only the essential fields are required. Save once those are filled. Everything else can be edited later.

## Header (every screen)

- Jobif.ai logo on the left.
- Search icon on the right: find other Jobif.ai users by name or username to add them as Friends.
- **+** on the right: a small menu with Add Contact, Add Event, Log Conversation, Log Application. Each opens its full form.
- 🔔 notification bell on the right: all Notifications, most recent first.

## Bottom nav

Home · Networking · Jobs · Prep · Project

Every Track page (Networking, Jobs, Prep, Project) has that Track's progress bar and Streak at the top, just below the header, visible on every sub-tab.

## Home

- Circular avatar at the top (custom photo optional), the job seeker's name below it.
- Tabs below the name: **Tracks** (default), **Friends**, **Achievements**, **Settings**.
  - **Tracks:** the four Track cards, each with its Streak and progress bar. A Track not set up yet shows "Set up."
  - **Friends:** a list of Friends. Includes the Friend Invite Link to share and a username search.
  - **Achievements:** two tabs, **Trophy Shelf** (earned) and **Achievements** (all possible).
  - **Settings:** see below.

## Networking

Sub-tabs: **Events**, **Contacts**, **Conversations**.

**Events**
- The job seeker's city and a radius in miles for how far away Events can be.
- Four sub-tabs:
  - **All** (default): every Event within the radius. AI-found Events carry an "AI" tag.
  - **Going:** Events marked as going, soonest first.
  - **Invites:** Events Friends have invited you to, soonest first. Accept (marks you as going) or decline.
  - **AI Search:** results of the last AI Search and a "New AI Event Search" button. After a week, a message says the results are from a search N days ago and may be stale.
- An Event shows which Friends are going ("Sam is going"), an Invite a Friend action, a Report action, and the Event Debrief after it ends.
- Adding an Event needs a title, date and time, and a venue picked by address autocomplete. In person only. If the new Event looks like one already listed (same date, similar title, same venue), ask "Is this the same event?"

**Contacts**
- Everyone met at Events (from Event Debriefs) and in Conversations as well as contacts for job applications.

**Conversations**
- The log of Conversations. Each is with a Contact: pick an existing one, or add a new one in the same form.

## Jobs

Pivot Checkpoint date at the top. Sub-tabs: **Leads**, **Applications**.

**Leads**
- **All:** every Job Lead. AI-found ones clearly labeled. An **AI sort** button runs AI Ranking (by resume and Job Goals). Marking a Lead as applied creates its Application, pre-filled.
- **Shared:** Shared Job Leads from Friends, marked with who sent them.
- **AI Search:** like Networking's, but for jobs. Stale message after about a month.

**Applications**
- **At a glance** section:
  - Total Applications.
  - Active Applications (Applied, Interviewing, Offer).
  - Pipeline bar graph: Interviewing, Offer, Rejected.
  - Job type bar graph: in-person, remote, travel, hybrid.
- Below it, a table the graphs are built from. Columns (types still open):

  | Column | Type |
  |---|---|
  | Company | string |
  | Position | string |
  | Location | string |
  | Job type | in-person, remote, travel, hybrid |
  | Date applied | date |
  | Status | Applied, Interviewing, Offer, Rejected, No Response |
  | Follow-up date | date (sends a Reminder that day) |
  | Follow-up Contact | optional link to a Contact |
  | Referral | checkbox; when checked, pick the referring Contact |
  | Salary | optional min and max |
  | Link | URL |
  | Notes | text |

- Tapping a Contact opens a modal with their details from Contacts. Anywhere a Contact is picked, a new one can be added on the spot and is saved to Contacts.

## Prep

- The NeetCode 150, with each problem linking to LeetCode (which has a mobile app, so the Track works fully on a phone).
- Filter: All, Solved, Unsolved. Sub-tabs or filter chips, to be decided in the wireframes.
- Room for learning resources (DSA, system design explainers) later.

## Project

- Dropdown at the top to choose which Project to view. Defaults to the Active Project.
- Shows the Project's name, repo link, MVP and First User Milestone dates, and a short description: what it is, what problem it solves, who its users will be.
- Status: Active, Deferred, Launched, Abandoned. Only one Project is Active. Making another Active defers the current one.
- When viewing a Project that isn't Active, the progress bar and Streak are greyed out.

## Settings

- **Notifications:** push on/off for each kind: Reminders, Achievements, Friends, Discovery (off by default). Everything still appears under the bell.
- **AI:** add a Claude or OpenAI key, turn AI Search on (with a one-time explanation of the risks), auto AI Ranking (off by default), resume upload.
- **Job Goals:** target titles, location and distance, job types, minimum salary.
- **Account:** connect GitHub (for the Project Track), export my data, delete my account.

## Onboarding and first visits

- Onboarding: sign in (GitHub or Google), enter your city, then on iPhone "Add to Home Screen" and allow notifications.
- Each Track sets itself up the first time its page is opened: the Commitment, plus for Project the repo connection and Milestone dates, and for Job Search the Job Goals.
- The first time on a page with AI Search, a pop-up introduces the AI tools and encourages connecting an AI key.  
