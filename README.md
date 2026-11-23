# Jobif.ai
Gamify the job hunt for new developers fresh out of a coding bootcamp 

## Use it

```sh
npx jobif init ../my-job-hunt   # create your private job-hunt repo
cd ../my-job-hunt && npx jobif  # open the dashboard
```

## Develop

```sh
npm install
npm test            # Vitest
npm run typecheck   # tsc for the Node side and the dashboard
npm run build       # compile to dist/ (needed before running the CLI)
node dist/cli/index.js init /tmp/my-job-hunt
cd /tmp/my-job-hunt && node <this repo>/dist/cli/index.js
```

For dashboard work with hot reload, run `jobif` in a job-hunt repo and `npm run dev:client` here.
