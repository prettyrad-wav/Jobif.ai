# Jobif.ai
Gamify the job hunt for new developers fresh out of a coding bootcamp 

## Use it

Once `jobif` is published to npm (not yet: until then, use the Develop steps below):

```sh
npx jobif init ../my-job-hunt   # create your private job-hunt repo
cd ../my-job-hunt && npx jobif  # open the dashboard
```

### Nudges

On a Mac, `jobif` sets up a daily background task (at 9:00, or when the Mac next wakes or logs in)
that shows a desktop notification when there's something to act on, at most once a day. The
dashboard's "This week" panel shows the same Nudges. Nothing needs pushing to GitHub. Run
`npx jobif nudge` in your job-hunt repo to see today's Nudges in the terminal. The task's log is
`~/Library/Logs/jobif-nudge.log`, and `launchctl bootout gui/$(id -u)/ai.jobif.nudge` turns it off.

## Develop

```sh
npm install
npm test            # Vitest
npm run typecheck   # tsc for the Node side and the dashboard
npm run build       # compile to dist/ (needed before running the CLI)
```

### Run the dashboard against a test job-hunt repo

Link once, so the `jobif` command works from any folder. `npm link` installs this repo
globally as a shortcut back to this folder, so `jobif` always runs your latest `dist/` build.
Undo it with `npm unlink -g jobif`.

```sh
npm run build
npm link
```

Make a test job-hunt repo once (anywhere outside this repo):

```sh
jobif init ~/Desktop/test-hunt
```

Then, to see the dashboard:

```sh
cd ~/Desktop/test-hunt && jobif   # starts the server and opens http://localhost:4321
```

After changing code: run `npm run build` here, then stop `jobif` (Ctrl+C) and start it again.

### Without linking

`node <file>` runs a JavaScript file directly. The `jobif` command is just `node dist/cli/index.js`.

```sh
# Create a test job-hunt repo at /tmp/my-job-hunt, using the CLI you just built
node dist/cli/index.js init /tmp/my-job-hunt
# Go into it and start the dashboard (same as running `jobif` there)
cd /tmp/my-job-hunt && node <this repo>/dist/cli/index.js
```

### Dashboard work with hot reload

Only needed while editing `client/`. Use two terminals:

```sh
# Terminal 1, in your test job-hunt repo: the server that reads and saves its data
cd ~/Desktop/test-hunt && jobif
# Terminal 2, in this repo: the dashboard, which reloads as you edit client/
npm run dev:client   # open the URL it prints (http://localhost:5173)
```

Edits to `client/` show up straight away. Edits to `core/`, `server/` or `template/` still need
`npm run build` and a restart of `jobif`.
