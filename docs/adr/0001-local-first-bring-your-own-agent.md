# Local-first with the user's own AI agent, no hosted backend

Jobif.ai has no server and never calls an AI API itself. Every AI feature (event discovery, job discovery, and later mock interviews and resume tailoring) is a skill that runs in the user's own Claude Code or Codex session, driven by `AGENTS.md`/`CLAUDE.md`. All state is JSON files in the user's private GitHub repo. A scheduled GitHub Action handles the only background work: nudges posted to a GitHub Issue. This keeps the tool free to share with bootcamp students. This version is a deliberately throwaway proof of concept for the author and their students. If it proves useful and popular, a commercial version would be rebuilt from the ground up, so nothing here is designed for future scale, hosting, or migration. That's also why users being short-lived is fine: someone who lands a job is meant to stop using it.

## Considered Options

- **Hosted web app + Claude API**: rejected because the cost per user conflicts with keeping it free.
- **Hosted web app + user's agent via API/MCP**: rejected because of hosting costs and per-student accounts.
- **Claude scheduled agents for nudges**: rejected because they use up the user's Claude plan and exclude Codex users; GitHub Actions are free.

## Consequences

- Discovery only runs when the user invokes a skill. The dashboard and nudges remind the user when discovery results go stale.
- A dashboard button can't trigger the agent, so "add to calendar" uses Google Calendar template links instead of the user's Google connector.
- Skills must work in both Claude Code and Codex, because cohorts vary in which tool they use.
