# Catalyst

**The first skill you install after OpenClaw.**

Catalyst transforms your AI agent from a static chatbot into a self-improving autonomous operator. It interviews you once, configures your agent, installs verified skills, monitors everything 24/7, and gets smarter every week — automatically.

```bash
clawhub install catalyst
```

Then talk to your agent: `/catalyst`

---

## What It Does

### 5-Minute Onboarding
A conversational interview understands who you are, what tools you use, and what you need automated. Five questions. No forms.

### Skill Installation
Installs verified, security-reviewed skills from ClawHub across 6 categories. Every skill has been individually tested — no VirusTotal flags, no hidden charges, no Chinese-only tools mislabeled as English.

### 24/7 Monitoring (The Cockroach)
A background process that survives gateway crashes, API outages, and internet loss. Zero LLM cost. Parses session transcripts, monitors health, auto-restarts failures, backs up your workspace daily, and sends Telegram alerts when something needs attention.

### Outcome-Based Scorecard
Measures performance, not configuration. You can't reach Level 5 by installing skills — the agent has to demonstrate competence through low correction rates, high cron engagement, and actual utility.

### Continuous Self-Improvement
Learns from your corrections, detects capability gaps, proposes SOUL.md improvements with evidence, chains skills into workflows, and surfaces proactive suggestions. Gets measurably better every week.

---

## Architecture

Three computational layers, designed around one principle: **maximize value while minimizing token cost.**

```
Layer 0: The Cockroach     [shell + node, zero tokens, always running]
    Session parsing, health monitoring, observation logging,
    auto-fix, Telegram alerts, workspace backups

Layer 1: The Analyst       [local LLM, effectively zero cost]
    Interaction classification, pattern detection,
    SOUL.md improvement proposals

Layer 2: The Strategist    [cloud LLM, ~$0.004/week]
    Complex reasoning, workflow composition,
    proactive intelligence
```

### Five Systems

| System | Purpose |
|--------|---------|
| **Identity Engine** | Builds and evolves SOUL.md, USER.md, AGENTS.md from interview + observation data |
| **Capability Orchestrator** | Discovers, installs, secures, and composes skills into workflows |
| **Observation Loop** | Captures behavioral signals at zero cost, classifies patterns, drives improvement |
| **Diagnostic Engine** | 11 failure checks with auto-fix. Detects issues before you notice them |
| **Proactive Intelligence** | Acts without being asked. Surfaces opportunities, flags risks, prepares context |

---

## Golden Path Categories

| Category | Skills | Automation |
|----------|--------|------------|
| **Morning Briefing** | market-morning-brief, morning-briefing, calendar | Daily 7 AM digest |
| **Crypto & Markets** | portfolio-watcher, market-sentiment-pulse, market-morning-brief | 4-hour portfolio check, daily brief |
| **Content & Social** | social-media-scheduler, content-repurpose-pro, trend-watcher | Daily trends, weekly performance |
| **Research & Intelligence** | market-research-agent, ai-researcher, news-summary | Daily brief, weekly deep dive |
| **Email Manager** | porteden-email, email-summary, morning-email-rollup | Morning rollup, afternoon triage |
| **Calendar & Tasks** | calendar, meeting-prep, task-manager | Daily review, EOD planning |

All 18 skills verified clean via `clawhub inspect` + VirusTotal + install test. See `security/allowlist.json` for full audit trail.

---

## Scorecard

The scorecard measures outcomes, not inputs.

```
AGENT SCORECARD -- Level 3 (Integrated)
[============================....................] 56/100

Infrastructure (35 pts):
  Skills:       12 installed       (+15)
  Cron jobs:    7 active            (+15)
  Channels:     1 connected       (+3)
  Cockroach:    running             (+4)

Outcomes (21 pts):
  Correction rate:    8.2%        (+10)
  Cron engagement:    45.0%       (+6)
  Interactions:       156              (+5)

Next: Reduce correction rate below 5% to reach Level 4
```

### Levels

| Level | Score | Requirements |
|-------|-------|-------------|
| 1 Setup | 0-20 | Profile exists, basic chat works |
| 2 Useful | 21-40 | 2+ automations AND user engages with output |
| 3 Integrated | 41-60 | 3+ domains AND correction rate < 20% |
| 4 Operating | 61-80 | Proactive actions accepted AND correction rate < 10% |
| 5 Autonomous | 81-100 | Proactive > reactive AND correction rate < 5% |

---

## Security Model

### Three-Tier Trust

| Tier | Action | Examples |
|------|--------|---------|
| **Auto-apply** | No confirmation | Workspace file updates, cron jobs for approved categories |
| **Confirm first** | One-tap approve | New skill installs from allowlist, channel connections |
| **Full review** | Detailed audit | Non-allowlisted skills, financial API access |

### Skill Allowlist

Every recommended skill has been:
1. Found via `clawhub search` with relevance score > 1.0
2. Inspected via `clawhub inspect` for description, author, age, permissions
3. Tested for clean install (no VirusTotal flags, no `--force` required)
4. Reviewed for English language, general-purpose utility, no hidden costs

Skills that failed audit during development:
- `market-sentiment` — hidden 0.001 USDT/call charge
- `crypto-price-alert` — created same day, zero track record
- `crypto-portfolio-tracker` — Chinese-only, TRON/ETH/BSC only
- `content-rewriter` — Chinese social media only
- `news-aggregator` — Chinese news only

---

## Installation

### Quick Start

```bash
# Install from ClawHub
clawhub install catalyst

# Start the interview
/catalyst
```

### Requirements

- OpenClaw v2026.3.13 or later
- Node.js 18+
- ClawHub CLI (`npm install -g clawhub`)

### Development

```bash
git clone https://github.com/dankoff/catalyst.git
cd catalyst
npm test

# Copy to OpenClaw workspace for local testing
cp -r skill/ ~/.openclaw/workspace/skills/catalyst/

# Run individual components
node src/hardware-detector.js        # Hardware detection
node src/cockroach.js --once         # Single monitoring cycle
node src/observer-analyze.js         # Observation analysis
node src/diagnostic-playbook.js      # Run all diagnostics
node src/workflow-composer.js        # Generate workflow proposals
node src/proactive-scheduler.js      # Generate proactive actions
node src/soul-evolver.js --dry       # Preview SOUL.md proposals
node src/telegram-alert.js --test    # Test Telegram alert
bash scripts/generate-scorecard.sh   # Agent scorecard
bash scripts/cockroach-status.sh     # Monitor status
```

---

## Design Principles

1. **Zero-token default.** Layer 0 consumes no tokens ever. Observation, monitoring, and diagnostics run on file parsing and shell scripts.
2. **The cockroach survives everything.** Zero dependency on gateway, cloud APIs, or internet. If the OS is running, the cockroach is alive.
3. **Privacy first.** No telemetry, no phoning home. All data stays on your machine in plain text files you can read and edit.
4. **No lock-in.** Uninstalling Catalyst leaves your agent fully functional. All configurations remain.
5. **Earn personality through competence.** Show value through results, not words.
6. **Security first.** Only recommend skills from the curated allowlist. Three-tier trust model.

---

## Project Structure

```
catalyst/
  skill/SKILL.md              # The product (LLM reads this)
  src/
    cockroach.js              # Always-on monitor (0 dependencies, 0 tokens)
    telegram-alert.js         # Direct Telegram sender
    hardware-detector.js      # System detection
    observer-analyze.js       # Behavioral metrics
    layer1-classify.js        # Local LLM classifier (optional)
    soul-evolver.js           # SOUL.md evolution engine
    diagnostic-playbook.js    # 11 auto-fix diagnostics
    workflow-composer.js       # Skill chaining proposals
    proactive-scheduler.js    # Daily proactive actions
  scripts/
    install-category.sh       # Category skill installer
    generate-scorecard.sh     # Outcome-based scorecard
    weekly-improvement.sh     # Weekly brief with observation data
    cockroach-install.sh      # Systemd service installer
    cockroach-status.sh       # Monitor health check
  security/
    allowlist.json            # 18 verified skills, full audit trail
  templates/
    USER.md, SOUL.md, AGENTS.md
```

---

## License

MIT-0 (No Attribution). See [LICENSE](LICENSE).

## Author

Dan Koff ([@dankoff](https://github.com/dankoff))

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
