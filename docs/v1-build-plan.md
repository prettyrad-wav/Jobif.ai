# v1 Build Plan

v1 is built in order, as slices you can use one at a time. Each slice ends with something you can run and try yourself. Terms follow [GLOSSARY.md](../GLOSSARY.md); the architecture follows [ADR 0001](adr/0001-local-first-bring-your-own-agent.md) and [ADR 0002](adr/0002-split-app-package-from-private-data-repo.md).

**Assumptions** (change any of them before Slice 0 starts):
- TypeScript throughout. Type checking matters most in the Streak and Milestone logic.
- Vitest for tests and Express for the local server.
- The package is called `jobif`; your private job-hunt repo is `my-job-hunt`.

---

## Slice 0: Scaffold

- Set up this repo as the `jobif` package: a `client/` folder (React + Vite), `server/` (Express), `core/` (pure Streak and Achievement logic) and `cli/`.
- `jobif init <dir>` creates a job-hunt repo with an empty `data/` folder, `AGENTS.md`, `CLAUDE.md` and a `.gitignore`.
- `jobif` starts the server and opens the dashboard.

**Done when:** `npx jobif init ../my-job-hunt && npx jobif` opens an empty dashboard.

## Slice 1: Core logic (test-first, no UI)

Pure functions in `core/`, written test-first:
- **Periods:** Monday-to-Sunday weeks and calendar months, in the user's time zone. A Period is judged only after it ends; the current one is "in progress."
- **Commitments:** a change takes effect from the next Period, and the Streak carries over.
- **Streaks and Streak Freezes:** earn one Freeze every 4 Periods met in a row, bank at most 2, and use one automatically on a missed Period.
- **Milestones:** hit, or rescheduled with an optional note. The full date history is kept.
- **Achievements:** given the full state, return what's earned, using every rule in [achievements.md](achievements.md). Weekly and monthly Streak thresholds differ.

**Done when:** the tests cover every rule above, including edge cases such as a missed Period with no Freeze banked, or lowering a Commitment mid-Period.

## Slice 2: Data files and server

- JSON files in `data/`, one per concept: `commitments.json`, `milestones.json`, `events.json`, `contacts.json`, `conversations.json`, `job-leads.json`, `applications.json`, `interview-prep.json` and `settings.json`. Every file has a `schemaVersion`.
- Express endpoints read and write these files through `core/`. The agent skills (Slice 8) write the same files directly, so the file format is shared by both.

**Done when:** you can edit the files through the API and the server recalculates Streaks and Achievements.

## Slice 3: Onboarding and the dashboard

- First-run onboarding: link your project repo, set MVP and First User Milestone dates, set a Commitment per Track, enter your location and search radius, and optionally set a Pivot Checkpoint.
- The Duolingo-style dashboard: a card per Track showing a progress bar for this Period, a flame and count for the Streak, and banked Streak Freezes. A trophy shelf shows Achievements, with an unlock animation.

**Done when:** you've onboarded yourself and the dashboard shows four empty Tracks.

## Slice 4: Interview Prep Track

- A Blind 75 checklist grouped by category, with each problem linking out to NeetCode, and a problems-per-week Commitment.
- This is the simplest Track, so it's the first to run all the way through: check a problem → progress bar → Streak → Achievement.

**Done when:** checking off problems moves the bar and unlocks First Solve.

## Slice 5: Project Track

- Read Push-days from the GitHub API for the linked repo, using a fine-grained token in a git-ignored `.env`.
- The MVP Milestone and First User Milestone get a check-in when their date arrives: mark it hit, or set a new date with an optional note.

**Done when:** your Fair-Schedule commits show up as Push-days and count toward the Streak.

## Slice 6: Networking Track (manual)

- Add Events by hand for now (Slice 8 adds discovery). Clicking "Going" opens a prefilled Google Calendar link.
- After a Going Event's date passes, an Event Debrief blocks the dashboard until you fill it in.
- Contacts (with a "reached out" checkbox) and Conversations.
- The Networking Commitment counts attended Events plus Conversations.

**Done when:** you've filled in an Event Debrief for a real event and it counts toward your Networking Commitment.

## Slice 7: Application Track (manual)

- Log Applications with status Applied → Interviewing → Offer, or Rejected / No Response. An Application with no update for 30 days becomes No Response automatically, and you can override it.
- An optional Referral picks a Contact from Slice 6.
- Job Leads can be added by hand and turned into an Application in one click.

**Done when:** your real applications are logged and Warm Intro, Callback and Thick Skin can unlock.

## Slice 8: Discovery skills

- `/find-events` and `/find-jobs` skills that use the saved location, radius and remote preference, skip results already in the files, and write to `events.json` and `job-leads.json`.
- `/find-jobs` favors "or equivalent experience" wording and small companies.
- `AGENTS.md` and `CLAUDE.md` explain the data files to the agent.
- The dashboard shows when discovery was last run, with a reminder after 7 days.

**Done when:** running `/find-events` in Claude Code fills the dashboard with real Tampa Bay events.

## Slice 9: Nudges

- A daily GitHub Action in the job-hunt repo updates a single "This week" Issue when there's something to act on: behind pace, an Event Debrief waiting, a Milestone due, discovery stale, or the Monday weekly summary.
- Monthly Commitments also get the halfway check-in, whether you're on track or behind, in the playful, roasty tone.
- The Action reuses `core/` logic, needs a token secret for a private project repo, and sends at most one notification a day.

**Done when:** your phone gets a GitHub notification with a real Nudge.

---

## Before sharing with students

- Test both skills and `AGENTS.md` in Codex, because some cohorts mostly use Codex.
- Publish `jobif` to npm and write a 5-minute setup guide (init, token, Action secret).
- Run it yourself for a few weeks first.
