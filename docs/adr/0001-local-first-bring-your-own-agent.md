---
status: superseded by ADR 0004
---

# Local-first with the user's own AI agent, no hosted backend

Jobif.ai has no server and never calls an AI API itself. Every AI feature (event discovery, job discovery, and later mock interviews and resume tailoring) is a skill that runs in the user's own Claude Code or Codex session, driven by `AGENTS.md`/`CLAUDE.md`. All state is JSON files in the user's private GitHub repo. The only background work is Nudges, shown as desktop notifications by a daily task on the user's computer (see ADR 0003, which replaced the GitHub Action first planned here). This keeps the tool free to share with bootcamp students. This version is a deliberately throwaway proof of concept for the author and their students. If it proves useful and popular, a commercial version would be rebuilt from the ground up, so nothing here is designed for future scale, hosting, or migration. That's also why users being short-lived is fine: someone who lands a job is meant to stop using it.

## Considered Options

- **Hosted web app + Claude API**: rejected because the cost per user conflicts with keeping it free.
- **Hosted web app + user's agent via API/MCP**: rejected because of hosting costs and per-student accounts.
- **Claude scheduled agents for nudges**: rejected because they use up the user's Claude plan and exclude Codex users.

## Consequences

- The app must be self-contained: users shouldn't have to switch between the dashboard and a chat. Discovery buttons on the dashboard run the user's installed agent headlessly (`claude -p` / `codex exec`) using their existing subscription. The slash commands remain a fallback. Discovery still only runs when the user triggers it, so the dashboard and Nudges remind them when results go stale.
- Headless agent runs take a minute and can fail when the CLI is logged out or misconfigured, so they suit occasional jobs like discovery, with clear error messages. "Add to calendar" needs to be instant and work for everyone, so it uses Google Calendar template links instead of the agent's Google connector.
- An optional "paste an API key" mode was deferred, not rejected: it fits the polished rebuild better. The discovery instructions live in one place so any provider could reuse them.
- Skills must work in both Claude Code and Codex, because cohorts vary in which tool they use.
