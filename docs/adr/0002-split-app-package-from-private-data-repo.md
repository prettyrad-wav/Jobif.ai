# Split the public app package from each user's private job-hunt repo

The dashboard, skills and nudge logic ship from this public repo as an npm package. Each user's data lives in a separate private "job-hunt repo" created by `npx jobif init`. GitHub doesn't allow a fork of a public repo to be private, and a repo made from a template can't easily pull later fixes. Splitting the two lets users keep contacts and applications private while still getting updates by bumping a version.

## Consequences

- The job-hunt repo's file format is a public contract between package versions. Changing it needs a migration, not just an edit.
- The job-hunt repo's workflow file needs a token secret to read commits from a private linked project repo.
