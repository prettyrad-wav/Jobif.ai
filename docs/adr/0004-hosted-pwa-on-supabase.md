---
status: accepted
supersedes: ADR 0001, ADR 0003, and ADR 0002's private job-hunt repo
---

# Hosted PWA on Supabase, with AI optional and paid by the user's own key

The local-first skeleton proved the game rules work, but its setup (a terminal, a private GitHub repo, a pasted token, a Mac-only background task) and its UI meant nobody, not even bootcamp students, would use it. Job seekers will mostly use Jobif.ai on their phones: browsing Events and jobs, adding a Contact or logging a Conversation in the moment. So Jobif.ai becomes an app strangers can sign up for: a PWA backed by Supabase (Postgres, auth, row-level security, scheduled functions), with push notifications on phone and desktop. Small hosting costs on free tiers are accepted. AI costs stay off the author's bill: Discovery runs daily without AI, and AI Ranking and AI Search use the job seeker's own Claude or OpenAI key, which is optional.

## Considered Options

- **Keep local-first (ADR 0001)**: rejected because the setup alone stops people from trying it, and nothing works on a phone.
- **React Native / Expo app**: rejected because of app-store fees and review. The app needs a desktop version so nothing is lost by building react first and if the app is successful it can be adapted for the app store. The cost is that iPhone users only get push notifications after adding the app to their home screen.
- **Custom Express server with Neon and hand-built auth**: deferred. Supabase gives GitHub and Google sign-in and per-user row security almost for free. Its database is plain Postgres, so a later move is possible.
- **AI web-browsing Discovery as the default**: rejected because of prompt-injection risk, cost and invented listings. Discovery uses job APIs (such as Adzuna, JSearch, and Greenhouse/Lever/Ashby boards) instead. AI web search is offered only as a manual AI Search, explained once when the job seeker turns it on.
- **The author pays for the AI API**: deferred until there's a reason for a paid subscription.

## Consequences

- `core/` is kept and adapted: its rules are pure TypeScript and run in Supabase functions or the browser. Its domain modules change to match the new glossary (such as the NeetCode 150, Projects and Reminders) as each piece of the rebuild needs them. The local server, CLI, job-hunt repo template, `.env` token and macOS task are retired.
- Push-days come from a GitHub App that the job seeker connects to one repo, read-only, instead of a pasted fine-grained token. This works whether they signed in with GitHub or Google.
- There's no good free events API, so Events are a shared pool, added by job seekers. AI-found Events join it only once someone marks them as going. Reports hide bad Events and past Events drop out.
- The author now holds strangers' personal data, including Contacts, who are third parties. v1 needs a privacy policy, delete-my-account, export-my-data and row-level security on every table. API keys are encrypted (Supabase Vault) and never returned to the browser.
- Auto AI Ranking is off by default. When on, it runs only on new Job Leads for job seekers active in the last 7 days, so an abandoned account doesn't spend their money.
- Reading Gmail is a restricted Google scope that needs a paid security assessment, so an email brief is shelved. A calendar brief is possible later.
