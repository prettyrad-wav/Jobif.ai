# Figma prompt: low-fi wireframes

Made from [wireframe-brief.md](wireframe-brief.md) for the first, low-fi pass. Paste the **Shared context** and then one or two **Screens** at a time: AI design tools lose detail on long, many-screen prompts.

---

## Shared context

Design low-fidelity mobile wireframes for Jobif.ai, a phone-first progressive web app that turns the job hunt into a game for new developers just out of a coding bootcamp. Users work on four parallel Tracks (Networking, Job Search, Interview Prep, Project). Each Track has a weekly or monthly Commitment (for example "apply to 7 jobs per week"), a progress bar for the current week or month, and a Streak counted in weeks or months met in a row, shown as a flame with a number.

Style: grayscale wireframes only, no brand colors, no imagery beyond simple placeholders. Use a 390 × 844 phone frame. Use standard mobile UI patterns: tab bars, segmented controls, cards, lists, modals, bottom sheets. Use realistic placeholder content, not lorem ipsum.

Every screen has:
- **Header:** "Jobif.ai" logo on the left. On the right, a "+" button and a notification bell with an unread badge.
- **Bottom navigation** with five items: Home, Networking, Jobs, Prep, Project.
- On the Networking, Jobs, Prep and Project pages, a **Track bar** directly below the header that stays visible on every sub-tab: the Track's progress bar ("4 of 7 this week") and its Streak flame with a count.

---

## Screens

### 1. Home

- A large circular avatar at the top with the user's name below it.
- Below the name, tabs: Tracks (selected), Friends, Achievements, Settings.
- **Tracks tab:** four Track cards (Networking, Job Search, Interview Prep, Project), each with a progress bar and Streak flame. Show one card in a "Set up" state with a button instead of progress.
- Also draw the **Friends tab**: a "Share invite link" button, a username search field, and a list of Friends (avatar and name).
- Also draw the **Achievements tab**, with two sub-tabs: "Trophy Shelf" (a grid of earned trophies) and "Achievements" (all trophies, with unearned ones shown locked or faded, each with its name and how to earn it).

### 2. Networking → Events

- Sub-tabs: Events (selected), Contacts, Conversations.
- Under Events: a row showing the city and a radius ("Denver · within 15 mi") that can be edited.
- Segmented control: All (selected), Going, Invites, AI Search.
- **All:** a list of Event cards with date, time, title, venue, distance, and "Sam and 2 friends are going." One card has a small "AI" tag.
- Also draw **Invites**: Event cards with "Invited by Sam" and Accept and Decline buttons, soonest first.
- Also draw **AI Search**: a "New AI Event Search" button, a notice saying "These results are from a search 9 days ago and may be stale. Search again for fresh results.", and a list of results.

### 3. Event detail

- Title, date, time, venue with a small map placeholder, and description.
- A "Going" toggle button and the avatars of Friends who are going.
- An "Invite a Friend" button that opens a bottom sheet listing Friends.
- A "Report" link at the bottom.
- Also draw the **Event Debrief** state, shown after the Event ends: "Did you attend?", "Who did you meet?" (add Contacts) and "What came of it?"

### 4. Networking → Contacts and Conversations

- **Contacts:** a searchable list with name, where you met, and how to reach them.
- **Conversations:** a list with the Contact's name, date and a short note. Each Conversation belongs to a Contact.

### 5. Jobs → Leads

- The Pivot Checkpoint date at the top ("Pivot Checkpoint: Jun 1").
- Sub-tabs: Leads (selected), Applications.
- Segmented control: All (selected), Shared, AI Search.
- **All:** an "AI sort" button, and a list of job cards with title, company, location, job type, salary range and a "Mark applied" button. One card has an "AI" tag. When sorted, cards show a one-line "Why this fits you."
- Also draw **Shared:** job cards marked "From Sam."

### 6. Jobs → Applications

- **At a glance** section at the top:
  - Two stat cards: Total Applications and Active Applications.
  - A bar chart of the pipeline: Interviewing, Offer, Rejected.
  - A bar chart of job types: In-person, Remote, Travel, Hybrid.
- Below it, an applications table that scrolls sideways on the phone. Columns: Company, Position, Location, Job type, Date applied, Status (Applied, Interviewing, Offer, Rejected, No Response), Follow-up date, Follow-up Contact, Referral (checkbox), Salary (min to max), Link, Notes.
- Tapping a Contact name opens a modal with that Contact's details.

### 7. Prep

- A filter: All, Solved, Unsolved.
- The NeetCode 150 problems grouped by category (Arrays & Hashing, Two Pointers, and so on) in collapsible sections. Each category shows "6 of 9 solved." Each problem row has a checkbox, the problem name, a difficulty tag, and an external-link icon (it opens in LeetCode).

### 8. Project

- A dropdown at the top for choosing a Project ("Budget Buddy (Active)").
- Project details: name, repo link, a status badge (Active, Deferred, Launched, Abandoned), MVP and First User Milestones with their dates, and a description covering what it is, what problem it solves and who its users are.
- Also draw the state for viewing a Deferred Project: the Track bar's progress and Streak are greyed out, and there's a "Make active" button.

### 9. The "+" menu and forms

- Tapping "+" opens a small menu: Add Contact, Add Event, Log Conversation, Log Application.
- Draw each form as a full-screen sheet. Mark the required fields with an asterisk, and put a Save button at the bottom.
  - **Add Event:** title*, date and time*, venue* (address autocomplete), description.
  - **Log Conversation:** Contact* (pick an existing Contact or "+ New contact" inline), date*, notes.
  - **Add Contact:** name*, how to reach them, where you met.
  - **Log Application:** company*, position*, date applied*, plus the other table fields, which are optional.

### 10. Notifications

- A list opened from the bell, most recent first. Each row has an icon for its kind (Reminder, Achievement, Friend, Discovery), a message and a relative time. Examples: "You're 3 applications behind this week," "Sam invited you to JS Meetup," "Debrief last night's event."

### 11. Settings (Home → Settings tab)

- **Notifications:** a switch for each kind: Reminders, Achievements, Friends, Discovery.
- **AI:** an API key field (Claude or OpenAI), an "AI Search" switch, an "Auto AI sort" switch, and a resume upload.
- **Job Goals:** target titles, location and distance, job types, minimum salary.
- **Account:** "Connect GitHub," "Export my data" and "Delete my account" (styled as destructive).

### 12. Onboarding

Draw these steps in order:
1. Sign in with GitHub or Google.
2. Enter your city.
3. On iPhone, an "Add to Home Screen" guide with share-sheet steps.
4. An "Allow notifications" prompt.

Also draw a one-time pop-up for the first visit to an AI Search tab. It introduces the AI tools and has two buttons: "Connect an AI key" and "Not now."
