---
status: superseded by ADR 0004
---

# Nudges are local desktop notifications, not a GitHub Action

Nudges are shown as macOS desktop notifications by a daily background task on the job seeker's own computer, and in a "This week" panel on the dashboard. This replaces the scheduled GitHub Action that ADR 0001 planned. The Action could only see data that had been pushed to GitHub, so every Nudge would have been stale unless the job seeker pushed by hand after each change. Pushing automatically fails without a stored git login, which bootcamp students often don't have. The daily task runs where the data already lives, so it needs no syncing, no token secret and no extra app. v1 supports macOS only.

## Considered Options

- **GitHub Action posting to a "This week" Issue**: rejected because its data is only as fresh as the last push, and GitHub's notifications come through the GitHub app or email, not as Jobif.ai.
- **The GitHub Action plus auto-push from the dashboard**: rejected because a background push can't ask for a password, and it can fail or be rejected (offline, no remote, GitHub ahead of the laptop) without the job seeker noticing.
- **Phone push through a service such as ntfy**: rejected because every job seeker would have to install another app.
- **A hosted database and web app, with push notifications to a phone home-screen app**: deferred, not rejected. It would give accurate data and notifications on both phone and laptop, but it needs a backend, accounts and a way to run discovery without the job seeker's local agent. That is the ground-up rebuild ADR 0001 expects if Jobif.ai proves useful.

## Consequences

- Nudges only fire while the computer is on. A day missed while it's asleep runs the next time it wakes, and there are no Nudges on a phone.
- `jobif` installs the daily task itself, so the job seeker sets nothing up. It reads the job-hunt repo's files and fresh Push-days using the token already in `.env`.
- A job-hunt repo doesn't need to be pushed to GitHub for Nudges to work. Pushing it is still the job seeker's backup.
- The Nudge rules stay in `core`'s `evaluate`, so a later hosted version can reuse them unchanged.
