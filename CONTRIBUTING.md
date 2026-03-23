# Contributing to Catalyst

Catalyst is open source and welcomes contributions. Here's how to help.

## Quick Start

```bash
git clone https://github.com/dankoff/catalyst.git
cd catalyst
npm test
```

## Project Structure

```
catalyst/
  skill/SKILL.md           # The product — LLM reads this to run Catalyst
  src/
    cockroach.js            # Always-on monitor (zero LLM cost, systemd service)
    telegram-alert.js       # Standalone Telegram sender (bypasses gateway)
    hardware-detector.js    # System hardware detection
    observer-analyze.js     # Observation metrics (pure computation)
    layer1-classify.js      # Local LLM interaction classifier (optional)
    soul-evolver.js         # SOUL.md improvement proposal generator
    diagnostic-playbook.js  # Failure detection and auto-fix
    workflow-composer.js     # Skill chaining and workflow proposals
    proactive-scheduler.js  # Daily proactive action generator
  scripts/
    install-category.sh     # Install skills + cron jobs for a category
    generate-scorecard.sh   # Agent scorecard (outcome-based)
    weekly-improvement.sh   # Weekly improvement brief
    cockroach-install.sh    # Install cockroach as systemd service
    cockroach-status.sh     # Cockroach health check
  security/
    allowlist.json          # Curated, verified ClawHub skills only
  templates/
    USER.md, SOUL.md, AGENTS.md  # Workspace file templates
```

## How to Contribute

### Add a Golden Path Category
1. Search ClawHub for 3 skills that fit the category
2. Verify each skill installs clean (no VirusTotal flags)
3. Run `clawhub inspect <slug>` and document in `security/allowlist.json`
4. Add cron job definitions to `scripts/install-category.sh`
5. Add golden path config to `skill/SKILL.md`
6. Test the full install on a real OpenClaw setup

### Add a Diagnostic Check
1. Add a pattern to `src/diagnostic-playbook.js`
2. Include: `name`, `description`, `severity`, `detect()`, `fix()`, `userMessage`
3. Test detection and auto-fix

### Improve the Observation Loop
1. Add new behavioral signals to `src/cockroach.js` (session JSONL parsing)
2. Add analysis rules to `src/observer-analyze.js`
3. Add SOUL.md evolution rules to `src/soul-evolver.js`

## Rules

- **Zero npm dependencies** in `src/cockroach.js` and `src/telegram-alert.js`. Node.js stdlib only.
- **All shell scripts must work without jq.** Use `node` for JSON parsing.
- **Every skill in `allowlist.json` must be verified** via `clawhub search` + `clawhub inspect` + clean install test.
- **Test on a real OpenClaw installation** before submitting.
- **No telemetry, no phoning home.** All data stays local.

## License

MIT-0 (No Attribution). See LICENSE.
