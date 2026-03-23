#!/usr/bin/env bash
#
# generate-scorecard.sh — Catalyst Agent Scorecard (outcome-based).
#
# Combines infrastructure state (skills, crons, channels) with
# behavioral outcomes (correction rate, cron engagement, uptime)
# from catalyst-analysis.json when available.
#
# Usage: generate-scorecard.sh [--json]
#
# Requires: openclaw, node

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

JSON_OUTPUT=false
if [[ "${1:-}" == "--json" ]]; then
  JSON_OUTPUT=true
fi

MAX_SCORE=100
WORKSPACE="${OPENCLAW_WORKSPACE:-$HOME/.openclaw/workspace}"
CATALYST_DATA="$WORKSPACE/catalyst-data"
ANALYSIS_FILE="$CATALYST_DATA/catalyst-analysis.json"

# ── Infrastructure metrics (always available) ──────────────────────

# Skills
SKILL_COUNT=0
if command -v openclaw &>/dev/null; then
  SKILL_RAW="$(openclaw skills list 2>/dev/null || true)"
  if [[ -n "$SKILL_RAW" ]]; then
    SKILL_COUNT=$(echo "$SKILL_RAW" | grep -c '✓' || true)
    if [[ "$SKILL_COUNT" -eq 0 ]]; then
      SKILL_COUNT=$(echo "$SKILL_RAW" | grep -ci 'ready' || true)
    fi
  fi
fi

# Cron jobs
CRON_COUNT=0
if command -v openclaw &>/dev/null; then
  CRON_RAW="$(openclaw cron list 2>/dev/null || true)"
  if [[ -n "$CRON_RAW" ]]; then
    CRON_COUNT=$(echo "$CRON_RAW" | grep -cE '^[0-9a-f]{8}-' || true)
  fi
fi

# Channels
CHANNEL_COUNT=0
if command -v openclaw &>/dev/null; then
  CHANNEL_RAW="$(openclaw channels list 2>/dev/null || true)"
  if [[ -n "$CHANNEL_RAW" ]]; then
    CHANNEL_COUNT=$(echo "$CHANNEL_RAW" | grep -ci 'configured' || true)
  fi
  [[ "$CHANNEL_COUNT" -eq 0 ]] && CHANNEL_COUNT=1
fi

# Workspace files
HAS_USER_MD=0; HAS_SOUL_MD=0; HAS_AGENTS_MD=0
[[ -f "$WORKSPACE/USER.md" ]] && HAS_USER_MD=1
[[ -f "$WORKSPACE/SOUL.md" ]] && HAS_SOUL_MD=1
[[ -f "$WORKSPACE/AGENTS.md" ]] && HAS_AGENTS_MD=1
WORKSPACE_FILES=$(( HAS_USER_MD + HAS_SOUL_MD + HAS_AGENTS_MD ))

# Profile
HAS_PROFILE=0
[[ -f "$WORKSPACE/catalyst-profile.json" ]] && HAS_PROFILE=1

# Cockroach
HAS_COCKROACH=0
if pgrep -f "node.*cockroach.js" > /dev/null 2>&1 || systemctl --user is-active --quiet catalyst-cockroach 2>/dev/null; then
  HAS_COCKROACH=1
fi

# ── Outcome metrics (from analysis, if available) ──────────────────

CORRECTION_RATE="n/a"
CRON_ENGAGE_RATE="n/a"
TOTAL_INTERACTIONS=0
WEEKLY_COST="n/a"
HAS_ANALYSIS=0

if [[ -f "$ANALYSIS_FILE" ]]; then
  HAS_ANALYSIS=1
  # Parse analysis JSON with node — use .cjs extension for node v22 compat
  _PARSE_SCRIPT=$(mktemp /tmp/catalyst-parse-XXXXXX.cjs)
  cat > "$_PARSE_SCRIPT" << PARSEJS
const fs = require('fs');
const a = JSON.parse(fs.readFileSync('$ANALYSIS_FILE', 'utf8'));
const cr = a.correction_rate !== undefined ? a.correction_rate : 'n/a';
const ce = a.cron_engagement && a.cron_engagement.rate !== undefined ? a.cron_engagement.rate : 'n/a';
const ti = a.total_interactions || 0;
const wc = a.cost && a.cost.total !== undefined ? a.cost.total : 'n/a';
console.log([cr, ce, ti, wc].join(' '));
PARSEJS
  read -r CORRECTION_RATE CRON_ENGAGE_RATE TOTAL_INTERACTIONS WEEKLY_COST < <(
    node "$_PARSE_SCRIPT" 2>/dev/null || echo "n/a n/a 0 n/a"
  )
  rm -f "$_PARSE_SCRIPT"
fi

# ── Compute score ──────────────────────────────────────────────────
# Hybrid scoring: infrastructure provides the baseline,
# outcome metrics provide the multiplier.
#
# Infrastructure (max 50 points):
#   Skills installed: min(skill_count * 2, 15)
#   Cron jobs active: min(cron_count * 3, 15)
#   Channels: min(channel_count * 3, 6)
#   Workspace files: workspace_files * 2 (max 6)
#   Profile + cockroach: 4 each (max 8)
#
# Outcomes (max 50 points):
#   Low correction rate: 0-20 points (0% = 20, 5% = 15, 10% = 10, 20% = 5, >20% = 0)
#   Cron engagement: 0-15 points (engagement_rate * 15)
#   Interaction volume: 0-10 points (min(interactions/20, 10))
#   Cockroach uptime: 0-5 points (running = 5)

# Infrastructure
INFRA_SKILLS=$(( SKILL_COUNT * 2 ))
[[ $INFRA_SKILLS -gt 15 ]] && INFRA_SKILLS=15
INFRA_CRONS=$(( CRON_COUNT * 3 ))
[[ $INFRA_CRONS -gt 15 ]] && INFRA_CRONS=15
INFRA_CHANNELS=$(( CHANNEL_COUNT * 3 ))
[[ $INFRA_CHANNELS -gt 6 ]] && INFRA_CHANNELS=6
INFRA_WS=$(( WORKSPACE_FILES * 2 ))
INFRA_PROFILE=$(( HAS_PROFILE * 4 ))
INFRA_COCKROACH=$(( HAS_COCKROACH * 4 ))
INFRA_TOTAL=$(( INFRA_SKILLS + INFRA_CRONS + INFRA_CHANNELS + INFRA_WS + INFRA_PROFILE + INFRA_COCKROACH ))
[[ $INFRA_TOTAL -gt 50 ]] && INFRA_TOTAL=50

# Outcomes
OUTCOME_CORRECTION=0
OUTCOME_CRON_ENGAGE=0
OUTCOME_VOLUME=0
OUTCOME_UPTIME=$(( HAS_COCKROACH * 5 ))

if [[ "$HAS_ANALYSIS" -eq 1 && "$CORRECTION_RATE" != "n/a" ]]; then
  # Correction rate scoring: lower is better
  # Use node for floating point
  OUTCOME_CORRECTION=$(node -e "
    const cr=$CORRECTION_RATE;
    if(cr<=0) console.log(20);
    else if(cr<=0.05) console.log(15);
    else if(cr<=0.10) console.log(10);
    else if(cr<=0.20) console.log(5);
    else console.log(0);
  " 2>/dev/null || echo "0")
fi

if [[ "$HAS_ANALYSIS" -eq 1 && "$CRON_ENGAGE_RATE" != "n/a" ]]; then
  OUTCOME_CRON_ENGAGE=$(node -e "console.log(Math.round($CRON_ENGAGE_RATE * 15))" 2>/dev/null || echo "0")
fi

if [[ "$TOTAL_INTERACTIONS" -gt 0 ]]; then
  OUTCOME_VOLUME=$(node -e "console.log(Math.min(Math.floor($TOTAL_INTERACTIONS / 20), 10))" 2>/dev/null || echo "0")
fi

OUTCOME_TOTAL=$(( OUTCOME_CORRECTION + OUTCOME_CRON_ENGAGE + OUTCOME_VOLUME + OUTCOME_UPTIME ))
[[ $OUTCOME_TOTAL -gt 50 ]] && OUTCOME_TOTAL=50

SCORE=$(( INFRA_TOTAL + OUTCOME_TOTAL ))
[[ $SCORE -gt $MAX_SCORE ]] && SCORE=$MAX_SCORE

# ── Determine level (outcome-gated) ───────────────────────────────

if [[ $SCORE -le 20 ]]; then
  LEVEL=1; LEVEL_NAME="Setup"
elif [[ $SCORE -le 40 ]]; then
  LEVEL=2; LEVEL_NAME="Useful"
elif [[ $SCORE -le 60 ]]; then
  LEVEL=3; LEVEL_NAME="Integrated"
elif [[ $SCORE -le 80 ]]; then
  LEVEL=4; LEVEL_NAME="Operating"
else
  LEVEL=5; LEVEL_NAME="Autonomous"
fi

# ── Progress bar ───────────────────────────────────────────────────

BAR_WIDTH=50
FILLED=$(( SCORE * BAR_WIDTH / MAX_SCORE ))
EMPTY=$(( BAR_WIDTH - FILLED ))
BAR=""; BAR_EMPTY=""
for (( i=0; i<FILLED; i++ )); do BAR="${BAR}="; done
for (( i=0; i<EMPTY; i++ )); do BAR_EMPTY="${BAR_EMPTY}."; done

# ── Next suggestion ────────────────────────────────────────────────

SUGGESTIONS=()
if [[ $HAS_PROFILE -eq 0 ]]; then
  SUGGESTIONS+=("Run the Catalyst interview to create your profile")
fi
if [[ $HAS_COCKROACH -eq 0 ]]; then
  SUGGESTIONS+=("Install the cockroach monitor (npm run cockroach:install)")
fi
if [[ "$HAS_ANALYSIS" -eq 0 ]]; then
  SUGGESTIONS+=("Run observation analysis (node src/observer-analyze.js) to unlock outcome scoring")
fi
if [[ "$CORRECTION_RATE" != "n/a" ]]; then
  CR_PCT=$(node -e "console.log(Math.round($CORRECTION_RATE * 100))" 2>/dev/null || echo "?")
  if [[ "$CR_PCT" -gt 10 ]]; then
    SUGGESTIONS+=("Reduce correction rate (currently ${CR_PCT}%) below 10% to reach Level 4")
  fi
fi
if [[ $CRON_COUNT -lt 2 ]]; then
  SUGGESTIONS+=("Add automated cron jobs to increase score")
fi
if [[ $CHANNEL_COUNT -lt 2 ]]; then
  SUGGESTIONS+=("Connect Telegram or Discord for alerts")
fi
NEXT_SUGGESTION="${SUGGESTIONS[0]:-Agent is performing well. Keep going!}"

# ── Format outcome display values ──────────────────────────────────

if [[ "$CORRECTION_RATE" != "n/a" ]]; then
  CR_DISPLAY=$(node -e "console.log((${CORRECTION_RATE}*100).toFixed(1)+'%')" 2>/dev/null || echo "n/a")
else
  CR_DISPLAY="n/a (run observer-analyze.js)"
fi

if [[ "$CRON_ENGAGE_RATE" != "n/a" ]]; then
  CE_DISPLAY=$(node -e "console.log((${CRON_ENGAGE_RATE}*100).toFixed(1)+'%')" 2>/dev/null || echo "n/a")
else
  CE_DISPLAY="n/a"
fi

if [[ "$WEEKLY_COST" != "n/a" ]]; then
  COST_DISPLAY=$(node -e "console.log('$'+Number($WEEKLY_COST).toFixed(4))" 2>/dev/null || echo "n/a")
else
  COST_DISPLAY="n/a"
fi

# ── JSON output ────────────────────────────────────────────────────

if [[ "$JSON_OUTPUT" == "true" ]]; then
  cat <<ENDJSON
{
  "level": $LEVEL,
  "level_name": "$LEVEL_NAME",
  "score": $SCORE,
  "max_score": $MAX_SCORE,
  "infrastructure": {
    "skills": $SKILL_COUNT,
    "cron_jobs": $CRON_COUNT,
    "channels": $CHANNEL_COUNT,
    "workspace_files": $WORKSPACE_FILES,
    "profile": $HAS_PROFILE,
    "cockroach": $HAS_COCKROACH,
    "infra_points": $INFRA_TOTAL
  },
  "outcomes": {
    "correction_rate": "$CORRECTION_RATE",
    "cron_engagement_rate": "$CRON_ENGAGE_RATE",
    "total_interactions": $TOTAL_INTERACTIONS,
    "weekly_cost": "$WEEKLY_COST",
    "outcome_points": $OUTCOME_TOTAL
  },
  "breakdown": {
    "infra_skills": $INFRA_SKILLS,
    "infra_crons": $INFRA_CRONS,
    "infra_channels": $INFRA_CHANNELS,
    "infra_workspace": $INFRA_WS,
    "infra_profile": $INFRA_PROFILE,
    "infra_cockroach": $INFRA_COCKROACH,
    "outcome_correction": $OUTCOME_CORRECTION,
    "outcome_cron_engage": $OUTCOME_CRON_ENGAGE,
    "outcome_volume": $OUTCOME_VOLUME,
    "outcome_uptime": $OUTCOME_UPTIME
  },
  "next_suggestion": "$NEXT_SUGGESTION"
}
ENDJSON
  exit 0
fi

# ── Human-readable output ──────────────────────────────────────────

cat <<EOF

AGENT SCORECARD -- Level $LEVEL ($LEVEL_NAME)
[$BAR$BAR_EMPTY] $SCORE/$MAX_SCORE

Infrastructure ($INFRA_TOTAL pts):
  Skills:       $SKILL_COUNT installed       (+$INFRA_SKILLS)
  Cron jobs:    $CRON_COUNT active            (+$INFRA_CRONS)
  Channels:     $CHANNEL_COUNT connected       (+$INFRA_CHANNELS)
  Workspace:    $WORKSPACE_FILES/3 files        (+$INFRA_WS)
  Profile:      $(if [[ $HAS_PROFILE -eq 1 ]]; then echo "yes"; else echo "no"; fi)                (+$INFRA_PROFILE)
  Cockroach:    $(if [[ $HAS_COCKROACH -eq 1 ]]; then echo "running"; else echo "off"; fi)             (+$INFRA_COCKROACH)

Outcomes ($OUTCOME_TOTAL pts):
  Correction rate:    $CR_DISPLAY       (+$OUTCOME_CORRECTION)
  Cron engagement:    $CE_DISPLAY       (+$OUTCOME_CRON_ENGAGE)
  Interactions:       $TOTAL_INTERACTIONS              (+$OUTCOME_VOLUME)
  Monitor uptime:     $(if [[ $HAS_COCKROACH -eq 1 ]]; then echo "yes"; else echo "no"; fi)                (+$OUTCOME_UPTIME)

Cost this period:     $COST_DISPLAY

Next: $NEXT_SUGGESTION

EOF
