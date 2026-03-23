# Catalyst Launch — OpenClaw Discord Post

## Post

**Catalyst — The first skill you install after OpenClaw**

I've been building this for the past few weeks and it's ready for testing.

**What it is:** An OpenClaw skill that solves the cold-start problem. Interviews you once, installs security-audited skills, sets up automated workflows, monitors your agent 24/7, and self-improves every week.

**What it includes:**
- 5-minute onboarding interview (conversational, not a form)
- 18 verified skills across 6 categories (morning briefing, crypto, content, research, email, calendar)
- Always-on monitoring ("the cockroach") — auto-restarts gateway crashes, backs up workspace, sends Telegram alerts. Zero token cost.
- Outcome-based scorecard — measures correction rate, cron engagement, and actual utility, not just skill count
- SOUL.md evolution — learns from your corrections and proposes agent improvements with evidence
- Workflow composition — detects when skills should chain together
- Daily proactive suggestions — based on your calendar, observation patterns, and pending tasks

**Security:**
- Every skill individually audited (clawhub inspect + VirusTotal + install test)
- 5 skills removed during audit (hidden charges, zero-day, Chinese-only, etc.)
- Full audit trail in allowlist.json
- Three-tier trust model

**Technical:**
- Zero npm dependencies in the monitoring process (Node stdlib only)
- Works without jq (uses node for JSON parsing)
- Graceful degradation when local model unavailable
- All data stays local, no telemetry

**Install:**
```
clawhub install catalyst
```

Then talk to your agent: `/catalyst`

**GitHub:** github.com/dankoff/catalyst
**License:** MIT-0 (no attribution required)

Looking for feedback, especially from:
- People who've struggled with the OpenClaw cold-start
- Crypto traders who want 24/7 monitoring
- Content creators who want automated pipelines
- Anyone who cares about agent reliability

PRs welcome. The CONTRIBUTING.md has the structure and rules.
