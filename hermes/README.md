# Groundwork on Hermes — one command

Installs a **dedicated Hermes agent** for this repository: its own Hermes home
(the config, memory, sessions, skills and cron jobs of a single agent), wired to
this repo's `AGENTS.md`, its six skills, and the two MCP servers that connect
real accounts.

```powershell
powershell -ExecutionPolicy Bypass -File hermes/bootstrap.ps1
```

## What it does

1. Downloads the official Hermes installer and installs Hermes into an isolated
   home — `$env:LOCALAPPDATA\hermes-groundwork` by default — so it never shares
   state with any other Hermes agent on the machine.
2. Clones this repository into `$HermesHome/workspace/groundwork` (the checkout
   the agent actually works in; it is a separate clone from your development
   checkout).
3. Copies `hermes/SOUL.md` → `$HermesHome/SOUL.md`.
4. Writes `$HermesHome/.env` from `hermes/.env.example` if it does not exist.
   **Put your `GEMINI_API_KEY` in it.** Without a key the agent installs and
   configures fine but cannot run a turn.
5. Applies every setting in `hermes/config.yaml` with `hermes config set`.
   The file is the documented reference for what is set; the values are applied
   key by key so Hermes' own seeded `config.yaml` keeps its schema version and
   full default set.
6. Sets `GROUNDWORK_HOME` (user-level) so `skills.external_dirs` resolves.
7. Registers a named Hermes project `groundwork` pointing at the checkout and
   makes it active, so the agent's working directory — and with it the
   `AGENTS.md` it reads — is this repository.
8. Publishes a `hermes-groundwork` command next to `hermes` in `$HermesHome\bin`
   — the launcher pins `HERMES_HOME`, so it always talks to the Groundwork
   agent and never to another Hermes on the machine.

## What it deliberately does not do

- It does not merge anything into `main`, open a PR, or touch `clients/`.
- It does not put a credential in the repo. `.env` lives in the Hermes home.
- It does not start a gateway service. Start one explicitly when you want it:
  `hermes-groundwork gateway start` — and note that overnight routines will
  refuse dangerous commands regardless (`approvals.cron_mode: deny`).

## After it finishes

```powershell
$env:Path += ";$env:LOCALAPPDATA\hermes-groundwork\bin"   # new shells pick this up
hermes-groundwork doctor                                  # health check
hermes-groundwork chat                                    # talk to the agent
```
The agent reads `AGENTS.md` from the checkout it runs in, so the project rules —
no unapproved consequential actions, no fabricated facts, no legal or tax
assertions, no PII in logs — travel with the agent rather than living in a
prompt you have to remember to paste.

## Connect real accounts

The two MCP servers authenticate with OAuth, so a browser sign-in is the whole
process; no secrets are pasted into chat.

```powershell
hermes-groundwork mcp list      # what is configured and connected
hermes-groundwork mcp auth firecrawl
hermes-groundwork mcp auth rube
```

- **Firecrawl** (`https://mcp.firecrawl.dev/v2/mcp`) — web search, scrape,
  crawl. Read-only.
- **Rube / Composio** (`https://rube.app/mcp`) — 500+ app connections (Gmail,
  Google Workspace, HubSpot, Stripe, LinkedIn). Configured `trust: untrusted`,
  so every tool call asks for approval before it runs. That is the point.

## If the clone stalls

The Hermes installer fetches the runtime with a partial clone, which can stall
on a throttled link. If the install hangs at "Cloning", fetch the runtime
yourself first and re-run:

```powershell
git clone --depth 1 --single-branch https://github.com/NousResearch/hermes-agent.git `
  "$env:LOCALAPPDATA\hermes-groundwork\hermes-agent"
```

then re-run the installer with the stages you still need (`-Stage venv`,
`-Stage python-deps`, `-Stage config`, `-Stage products`).
