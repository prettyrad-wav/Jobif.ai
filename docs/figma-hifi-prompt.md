# Figma prompt: hi-fi pass

The app will be built with Mantine, but Figma has no Mantine library, so this prompt doesn't ask for one. Figma designs with standard components styled from the brand tokens, and Mantine's theme is then set to match the design. Component names in the prompt (Tabs, SegmentedControl, Drawer…) are Mantine's names for each pattern. They're there so the design and the code use the same patterns.

Turns the greyscale wireframes (`assets/greyscale-wireframes.pdf`, 35 frames) into the detailed design, using the brand kit in `assets/jobif-brand-kit/`. Before prompting, upload `wordmark.svg` and the three icons from `jobif-inter-icons/` to the Figma file. Paste the **Shared context** and **Content fixes** with one or two **Screens** at a time.

---

## Shared context

Refactor the existing greyscale wireframes in this file into high-fidelity mobile designs for Jobif.ai, a phone-first app that turns the job hunt into a game for new developers. **Keep every wireframe's layout, structure and flow exactly as it is.** This pass adds the visual design. The only content changes are the ones listed under "Content fixes." Keep the 390 × 844 frames and use light mode only.

**Components:** don't apply a preset design system or UI kit. Draw clean, standard web components (tabs, segmented controls, cards, badges, inputs, drawers, modals, menus, tables, accordions, simple bar charts), styled only with the tokens below. Stick to common patterns and avoid custom one-off widgets, because the app will be built with a React component library themed to match this design. Use Tabler icons (outline style, 1.5px stroke), replacing the wireframe icons one for one.

**Brand: confident and supportive, minimalist, quietly playful.** Tagline: "Build your next chapter. One commitment at a time."

**Colors** (create these as Figma variables):

| Token | Hex | Use |
|---|---|---|
| Ink | #191919 | Text, **primary buttons** (filled, white text) |
| Ink hover | #333333 | Primary button hover and pressed |
| White / Surface | #FFFFFF | Cards, sheets, modals, header, bottom nav |
| Canvas / Background | #F5F6F4 | Page background |
| Growth (primary) | #287553 | Progress bars, Streak flames, active tab underlines, the active segment's text, checked checkboxes, switches turned on, unread dots, the wordmark's dot |
| Growth hover | #205E43 | Hover and pressed states of green elements |
| Tint | #E7F3EC | Light backgrounds behind green: the active bottom-nav pill, Streak pills, "AI" badges, earned trophy circles, "Why this fits you" callouts, unread notification rows |
| Text secondary | #666666 | Captions, meta text, placeholders |
| Border | #E0E0E0 | Card borders, dividers, input borders |

Rules:
- **Primary buttons stay black, never green.** Green is only for progress and active states: the brand's signature forest-green period.
- Secondary buttons (Decline, Invite, Set up, Upload, AI sort) are white with a Border outline.
- Use a standard red (#E03131) only for "Report" and "Delete my account."
- Where lighter or darker greens are needed, create them as tints and shades of #287553, from #E7F3EC up to #205E43.

**Typography:** Inter throughout.
- Page titles: 700–800 weight, −0.02em letter-spacing.
- Section headings: 600.
- Body text: 400 at 16px.
- Captions and meta text: 400 at 13–14px in Text secondary.
- Numbers in stats and Streak counts: 700, tabular figures.

**Shape and spacing:** Inputs and buttons use an 8px radius. Cards, sheets and modals use 12px. Avatars are round. Badges and pills are fully rounded. Spacing steps: 4, 8, 12, 16, 20, 32. Page padding is 16px. Cards are white with a 1px Border and at most a very soft shadow.

**App shell (every signed-in screen):**
- **Header:** the `wordmark.svg` replaces the text logo on the left. On the right, a search ActionIcon (it opens a search for other Jobif.ai users by name or username, to add them as Friends), an ActionIcon "+" and a bell ActionIcon wrapped in an Indicator, a small Growth dot for unread.
- **Bottom navigation:** keep the five items. The active item has a Growth icon and label on a Tint pill. Inactive items are Text secondary.
- **Track bar** (Networking, Jobs, Prep, Project): keep the wireframe's layout. The Track name and "2 of 3 this week" sit above a Growth progress bar. On the right is a Streak pill (Tint background, Growth flame, "2 wks" in 700 weight). Add one small snowflake icon per banked Streak Freeze beside the flame.

**Component mapping, used everywhere:**
- Main tabs (Tracks / Friends / …, Events / Contacts / Conversations, Leads / Applications): tabs with a Growth underline.
- Pill selectors (All / Going / Invites / AI Search, Trophy Shelf / Achievements, All / Solved / Unsolved): a segmented control. The active segment is white with Growth text.
- "AI" tags: a light Badge with Tint background, Growth text and a small sparkle icon.
- Info notices (stale results): a Alert, light gray variant.
- Bottom sheets (Invite a Friend, Event location): a Drawer from the bottom with a drag handle and radius `lg` on the top corners.
- Contact details: a centered Modal.
- Forms: full-screen pages with a close button, as in the wireframes.

---

## Content fixes

The wireframes' placeholder text contradicts the app's rules in a few places. Use this content instead:

- **Header:** show the search icon on every signed-in screen, including the Track pages, where the wireframes leave it out. Also draw the search screen it opens: a search field for name or username, and user rows with an initials Avatar, name, @username and an outline "Add friend" button that becomes "Requested" once tapped.
- **Onboarding:** hide the header and bottom navigation on the four onboarding steps, because the user isn't signed in yet. Put the wordmark at the top of each step instead.
- **Networking Commitment:** the subtitle on Home's Networking card is "Attend 3 events or conversations per week," not "Reach out to 3 people."
- **Interview Prep Commitment:** the subtitle on Home's Interview Prep card is "Solve 5 problems per week," not mock interviews. The Prep Track bar reads "3 of 5 this week."
- **Project setup card:** "Set your weekly Push-day goal" instead of "Set a monthly project goal." The Project Commitment is weekly, so the Project Track bar reads "2 of 4 this week" and its Streak pill shows weeks ("3 wks"), not months.
- **Achievements:** use real Achievement names.
  - Trophy Shelf (4 earned): Shot Taken, Showed Up, First Solve, First Push.
  - All Achievements list: those four, plus locked "Hello, World — Meet your first Contact at an Event or in a Conversation" and "Callback — An Application moves to Interviewing."
  - In Notifications, "You earned the Shot Taken Achievement," not "badge."
- **Log Application → Referral:** a Checkbox labeled "They referred me." When checked, a "Referred by" contact picker appears beneath it. Draw both states.

---

## Screens

### 1. Home (Tracks, Friends, Achievements, Settings)
- The avatar gets a 3px Growth ring. The name is in 700 weight.
- The Track cards' Progress bars are Growth, with the Streak pill on the right.
- The Project "Set up" card has a dashed Border and an outline "Set up" button.
- Friends: a black "Share invite link" button, a search TextInput, and Friend rows with initials Avatars (a Tint background with Growth initials).
- Trophy Shelf: each earned trophy icon sits in a Tint circle with a Growth icon. In the Achievements list, earned rows have a Growth trophy and locked rows a gray lock at reduced opacity.
- Settings: Switches in Growth. The API key is a PasswordInput with a Select for Claude or OpenAI. Resume is an outline "Upload" button. Continue the page below the AI card with **Job Goals** (TagsInput for titles, a distance Select, Chips for job types, NumberInput for minimum salary) and **Account** ("Connect GitHub" with the GitHub icon, "Export my data," and "Delete my account" in red outline).

### 2. Networking → Events (All, Going, Invites, AI Search)
- The "Denver · within 15 mi" row is a white card with a location icon and "Edit ›."
- On Event cards, the date block uses Tint with the month in Growth and the day in 700 weight. The friends line has a small Avatar.Group.
- Invites: a black "Accept" button and an outline "Decline."
- AI Search: a black "New AI Event Search" button with a sparkle icon in place of the "+." The stale notice is an Alert.

### 3. Event detail, Invite a Friend, Event location
- The map preview is a muted map placeholder with radius `md`.
- "Your RSVP" card: when going, the "Going" button is Tint with Growth text and a check icon. The friends line has an Avatar.Group.
- "Invite a Friend" is black. "Report" is small red text with a flag icon.
- Invite sheet: rows with an outline "Invite" button that becomes "Invited ✓" in Growth once tapped, and a black "Done" button.
- Event location sheet: a city TextInput, a radius Select and a black "Apply location" button.

### 4. Event Debrief
- The "Event ended" card has a small uppercase label in Text secondary.
- "Did you attend?" is a SegmentedControl (Yes / No), with Yes selected in Growth.
- The met-contact row is a Pill with an avatar. "Add Contacts" is an outline button.
- "Save debrief" is a black button.

### 5. Networking → Contacts and Conversations
- Contacts: a search TextInput and a single card list with initials Avatars, "Met at …" in Text secondary, and the contact method with a small icon (LinkedIn, GitHub, mail, Discord).
- Conversations: cards with the name in 600 weight, the date on the right in Text secondary, and the note.

### 6. Jobs → Leads (All, AI sorted, Shared, AI Search)
- The Pivot Checkpoint strip has a calendar icon.
- Job cards: title in 700 weight, job type as a small light Badge, and a black "Mark applied" button.
- "AI sort" is an outline button with a sparkle icon. Its active state, "AI sorted · Clear," is Tint with Growth text. Each "Why this fits you" callout is Tint.
- "From Sam" is a light Badge with Sam's avatar.

### 7. Jobs → Applications and the Contact modal
- Stat cards have large 700-weight numbers.
- Pipeline and Job types become small horizontal bar charts. Growth is used for Interviewing, Offer and every job type, with a muted red for Rejected.
- Table: a Table in a horizontal ScrollArea, the Company column in 600 weight, a gray header row and striped rows. Status cells are Badges: Applied gray, Interviewing blue-gray, Offer Growth, Rejected muted red, No Response light gray. Also draw a frame scrolled right to show Status, Follow-up date and Follow-up Contact (shown as a link).
- Contact modal: as in the wireframe, with an initials Avatar and labels in Text secondary.

### 8. Prep
- The "23 of 150 solved" line has a small RingProgress in Growth.
- Categories are a Accordion.
- Problem rows: a Checkbox (Growth when checked), the name, a difficulty Badge (Easy green-light, Medium yellow-light, Hard red-light) and an external-link icon.

### 9. Project (Active and Deferred)
- "Choose project" is a Select.
- The status Badge is Growth light when Active and gray when Deferred.
- Milestones: a completed Milestone gets a Growth check circle. Upcoming ones get a calendar icon in Text secondary.
- Deferred: the Track bar's progress and Streak pill are gray at reduced opacity. The "Progress and streak are paused" card keeps its black "Make active" button.

### 10. The "+" menu and forms
- The "+" opens a Menu with icons, as in the wireframe.
- Forms keep their full-screen layout.
  - Inputs: TextInput, DatePickerInput, TimeInput, Autocomplete for the venue (with suggestion rows), Select, Textarea.
  - Contact pickers are a searchable Combobox with a "+ New contact" option.
  - Salary is two NumberInputs (min and max) side by side.
- Required fields have a red asterisk after the label. The black "Save" button stays pinned at the bottom.

### 11. Notifications
- Grouped "Today" and "Earlier" cards.
- Each row has a light ThemeIcon by kind: Reminder (clock, gray), Friend (user, blue-gray), Achievement (trophy, Growth), Discovery (compass, gray).
- Unread rows have a Tint background, bold text and a Growth dot.

### 12. Onboarding and the AI pop-up
- Each step has the wordmark at the top. The four-segment progress bar uses Growth for completed and current steps and Border for the rest.
- Sign in: "Continue with GitHub" as a black button, "Continue with Google" as white with a Border.
- City: a TextInput with a location icon. The Add to Home Screen steps have numbered circles in Tint with Growth numbers.
- Allow notifications: the bell ThemeIcon on Tint.
- AI Search pop-up: a Modal with a sparkle ThemeIcon on Tint instead of the key icon, a black "Connect an AI key" button and an outline "Not now."
