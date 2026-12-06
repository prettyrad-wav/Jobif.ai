# v1 Build Plan

v1 is built as vertical slices. Each slice is one feature built through every layer that feature needs: its data file in the job-hunt repo, its rules in `core`'s `evaluate`, its server endpoint and its dashboard UI. Each slice ends with something you can run and try yourself.

Each slice is one GitHub issue under the spec, #1. The issue holds the full acceptance criteria. This plan gives the order, a summary of each slice and its "done when" check. Terms follow [GLOSSARY.md](../GLOSSARY.md). The architecture follows [ADR 0001](adr/0001-local-first-bring-your-own-agent.md) and [ADR 0002](adr/0002-split-app-package-from-private-data-repo.md).

**Stack.** TypeScript throughout, React and Vite for the dashboard, Express for the local server and Vitest for tests. The package is called `jobif`, and your private job-hunt repo is `my-job-hunt`.

**Data files.** `jobif init` creates every data file empty: `settings.json`, `commitments.json`, `milestones.json`, `events.json`, `contacts.json`, `conversations.json`, `job-leads.json`, `applications.json`, `interview-prep.json` and `achievements.json`. Every file has a `schemaVersion`. Each slice defines the contents of the files it uses. The server and the agent skills read and write the same files, so the format is shared by both.

**Tests.** Slices that add game rules write their `core` tests first, through `evaluate`. Slices that change what's saved add a server test against a temporary job-hunt repo.

---

## Slice 0: Walking skeleton (#2)

- Set up this repo as the `jobif` package, with `client/` (React + Vite), `server/` (Express), `core/` (pure game logic), `cli/` and `template/` (the job-hunt repo's file format).
- `jobif init <dir>` creates a job-hunt repo with the empty data files, `AGENTS.md`, `CLAUDE.md` and a `.gitignore`.
- `jobif`, run inside a job-hunt repo, starts the server and opens the dashboard with four empty Track cards.

**Done when:** `npx jobif init ../my-job-hunt && cd ../my-job-hunt && npx jobif` opens a dashboard with four empty Track cards.

## Slice 1: Interview Prep Track (#3)

- A Blind 75 checklist grouped by category, with each problem linking out to NeetCode. Checking a problem off records the date.
- A problems-per-week Commitment on the Interview Prep Track.
- `core` gains Periods: Monday-to-Sunday weeks in the user's time zone. The current Period is shown as "in progress", never as failed.
- This is the simplest Track, so it's the first to run all the way through: check a problem, then the progress bar fills.

**Done when:** checking off problems moves the Interview Prep progress bar for this week.

## Slice 2: Streaks and Streak Freezes (#4)

- A Period is judged only after it ends. A met Period extends the Streak.
- Earn one Streak Freeze every 4 Periods met in a row and bank at most 2. A missed Period uses one automatically. With none banked, the Streak resets to 0.
- A Commitment change takes effect from the next Period, and the Streak carries over.
- Monthly Periods, which are calendar months, work alongside weekly ones.
- The Track card shows a flame with the Streak count and the banked Streak Freezes.

**Done when:** the tests cover every rule above, including a missed Period with no Freeze banked and lowering a Commitment mid-Period, and the Interview Prep card shows its Streak.

## Slice 3: Achievements and the trophy shelf (#5)

- `evaluate` returns earned Achievements and marks the newly earned ones, using the rules in [achievements.md](achievements.md).
- A trophy shelf shows earned and unearned Achievements, with an unlock animation.
- This slice adds the Interview Prep and Streak Achievements. Weekly and monthly Streak thresholds differ: 4/8/16 weekly Periods, or 2/4/6 monthly Periods.

**Done when:** checking off your first problem unlocks First Solve with its animation.

## Slice 4: Onboarding (#6)

- A first-run flow: link your project repo, set the MVP Milestone and First User Milestone dates, set a Commitment per Track, enter your location and search radius, and optionally set a Pivot Checkpoint.

**Done when:** you've onboarded yourself, and the dashboard shows your Commitments.

## Slice 5: Project Track (#7)

- Read Push-days from the GitHub API for the linked repo, using a fine-grained token in the git-ignored `.env`.
- Push-days count toward the Project Track Commitment and Streak, and the first one earns First Push.

**Done when:** your Fair-Schedule commits show up as Push-days and count toward the Streak.

## Slice 6: Milestone check-ins (#8)

- The MVP Milestone, First User Milestone and Pivot Checkpoint get a check-in when their date arrives. Mark it hit, or set a new date with an optional note. The full date history is kept.
- Missing a Milestone never changes a Streak.

**Done when:** a due Milestone asks for a check-in, and hitting it earns its Achievement.

## Slice 7: Networking Track, Events and Event Debrief (#9)

- Add Events by hand. Slice 11 adds discovery. Clicking "Going" opens a prefilled Google Calendar link.
- After a Going Event's date passes, an Event Debrief blocks the dashboard until you fill it in.
- Events marked attended in the Event Debrief count toward the Networking Commitment.

**Done when:** you've filled in an Event Debrief for a real event, and it counts toward your Networking Commitment.

## Slice 8: Contacts and Conversations (#10)

- The Event Debrief can create Contacts. Contacts can also be added by hand, and each has a "reached out" checkbox.
- Conversations count toward the Networking Commitment like attended Events.

**Done when:** logging a coffee chat as a Conversation moves the Networking progress bar.

## Slice 9: Application Track, Applications and Job Leads (#11)

- Job Leads can be added by hand and turned into an Application in one click.
- Applications have status Applied, Interviewing, Offer or Rejected.
- An Application whose status hasn't changed for 30 days shows No Response automatically. Setting its status again starts the 30 days over.

**Done when:** your real applications are logged, and Callback and Thick Skin can unlock.

## Slice 10: Referrals (#12)

- An Application can name one Contact as its Referral.

**Done when:** an Application with a Referral unlocks Warm Intro.

## Slice 11: /find-events and discovery staleness (#13)

- `AGENTS.md` and `CLAUDE.md` explain the data files to the agent.
- A `/find-events` skill uses the saved location and radius, skips Events already in the file, and writes to `events.json`.
- A "Find events" button runs the user's agent headlessly, with a specific error message when the agent CLI is missing or logged out. The slash command still works as a fallback.
- The dashboard shows when discovery last ran, with a reminder after 7 days.

**Done when:** the "Find events" button fills the dashboard with real Tampa Bay events.

## Slice 12: /find-jobs (#14)

- A `/find-jobs` skill and "Find jobs" button. It favors "or equivalent experience" wording and small companies, and writes to `job-leads.json`.

**Done when:** the "Find jobs" button fills the dashboard with real Job Leads.

## Slice 13: Commitment Nudges (#15)

- A daily background task on your Mac shows a desktop notification when you're behind pace, at the halfway point of a monthly Commitment, and every Monday with a weekly summary. A "This week" panel on the dashboard shows the same Nudges.
- The task reuses `core`, is installed by `jobif` itself, and sends at most one notification a day. The tone is playful and a little roasty. See ADR 0003.

**Done when:** your Mac shows a real Nudge without you pushing anything to GitHub.

## Slice 14: The other Nudges (#16)

- Nudges for a pending Event Debrief, a due Milestone and discovery older than 7 days, in the same daily notification and "This week" panel.

**Done when:** a pending Event Debrief shows up in the daily notification and the "This week" panel.

## Slice 15: Full House (#17)

- Full House is earned for meeting every weekly Commitment in the same week. Monthly Commitments are left out of the check.

**Done when:** a week where you meet every weekly Commitment unlocks Full House.

---

## Before sharing with students (#18)

- Test both skills and `AGENTS.md` in Codex, because some cohorts mostly use Codex.
- Publish `jobif` to npm and write a 5-minute setup guide covering init, the token and the first discovery run.
- Run it yourself for a few weeks first.
