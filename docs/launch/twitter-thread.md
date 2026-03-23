# Catalyst Launch — Twitter/X Thread

## Thread

**1/**
I built an OpenClaw skill that transforms your AI agent from a chatbot into an autonomous operator.

It interviews you once, installs verified skills, monitors your agent 24/7, and gets measurably smarter every week.

It's called Catalyst. It's open source. Here's what it does:

**2/**
The cold-start problem in OpenClaw is real.

3,286 skills on ClawHub. 341 were malicious (ClawHavoc). No guidance on which ones to install.

Catalyst fixes this: 5-minute interview, 18 security-audited skills, 6 automated workflows running in 10 minutes.

**3/**
The architecture has three layers:

Layer 0 (The Cockroach): Always-on monitoring. Zero tokens. Parses session logs, auto-restarts the gateway, backs up your workspace, sends Telegram alerts. Survives everything.

Layer 1: Local LLM analysis. Classifies interaction patterns. Effectively free.

Layer 2: Cloud reasoning. ~$0.004/week.

**4/**
The scorecard measures outcomes, not configuration.

You can't reach Level 5 by installing skills. The agent has to demonstrate:
- Low correction rate
- High cron engagement
- Proactive value

It's the first honest metric for agent quality.

**5/**
What Catalyst learns automatically:

- Your response format preferences (from correction patterns)
- Which automations you actually use (from engagement data)
- What capabilities are missing (from tool failure rates)
- When you're most active (from session timestamps)

All at zero token cost.

**6/**
The security model:

Every skill in the allowlist was:
- Found via clawhub search
- Inspected for permissions and author
- Tested for clean install (no VirusTotal flags)
- Verified English, general-purpose, no hidden charges

5 skills were removed during audit. Full notes in allowlist.json.

**7/**
Open source. MIT-0. No telemetry. No phoning home.

All your data stays on your machine in plain text files you can read and edit.

Uninstalling Catalyst leaves your agent fully functional. Zero lock-in.

**8/**
Install:
```
clawhub install catalyst
```

Then: `/catalyst`

GitHub: github.com/dankoff/catalyst

Built for the OpenClaw community. PRs welcome.
