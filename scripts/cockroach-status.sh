#!/usr/bin/env bash
#
# cockroach-status.sh — Show Catalyst cockroach health and status.

set -euo pipefail

CATALYST_DATA="${OPENCLAW_WORKSPACE:-$HOME/.openclaw/workspace}/catalyst-data"
SERVICE_NAME="catalyst-cockroach"

echo ""
echo "CATALYST COCKROACH STATUS"
echo "========================="
echo ""

# Service status
if systemctl --user is-active --quiet "$SERVICE_NAME" 2>/dev/null; then
  UPTIME=$(systemctl --user show "$SERVICE_NAME" --property=ActiveEnterTimestamp --value 2>/dev/null || echo "unknown")
  echo "Service:    RUNNING (since $UPTIME)"
else
  # Check if running as foreground process
  if pgrep -f "node.*cockroach.js" > /dev/null 2>&1; then
    PID=$(pgrep -f "node.*cockroach.js" | head -1)
    echo "Service:    RUNNING as PID $PID (foreground)"
  else
    echo "Service:    STOPPED"
  fi
fi

# State file
STATE_FILE="$CATALYST_DATA/cockroach-state.json"
if [[ -f "$STATE_FILE" ]]; then
  LAST_SCAN=$(node -e "const d=JSON.parse(require('fs').readFileSync('$STATE_FILE','utf8')); const t=d.lastSessionScan||0; console.log(t?new Date(t).toISOString():'never')" 2>/dev/null || echo "unknown")
  LAST_BACKUP=$(node -e "const d=JSON.parse(require('fs').readFileSync('$STATE_FILE','utf8')); const t=d.lastBackup||0; console.log(t?new Date(t).toISOString():'never')" 2>/dev/null || echo "unknown")
  GW_FAILS=$(node -e "const d=JSON.parse(require('fs').readFileSync('$STATE_FILE','utf8')); console.log(d.gatewayFailCount||0)" 2>/dev/null || echo "?")
  echo "Last scan:  $LAST_SCAN"
  echo "Last backup: $LAST_BACKUP"
  echo "GW failures: $GW_FAILS consecutive"
else
  echo "State:      No state file (cockroach may not have run yet)"
fi

echo ""

# Observation log
OBS_LOG="$CATALYST_DATA/catalyst-observations.log"
if [[ -f "$OBS_LOG" ]]; then
  OBS_COUNT=$(wc -l < "$OBS_LOG")
  OBS_SIZE=$(du -h "$OBS_LOG" | cut -f1)
  LAST_OBS=$(tail -1 "$OBS_LOG" 2>/dev/null | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{try{console.log(JSON.parse(d)._ts||'?')}catch{console.log('?')}})" 2>/dev/null || echo "?")
  echo "Observations: $OBS_COUNT entries ($OBS_SIZE)"
  echo "Last entry:   $LAST_OBS"
else
  echo "Observations: none yet"
fi

# Health log
HEALTH_LOG="$CATALYST_DATA/catalyst-health.log"
if [[ -f "$HEALTH_LOG" ]]; then
  HEALTH_COUNT=$(wc -l < "$HEALTH_LOG")
  ERROR_COUNT=$(grep -c '"error"' "$HEALTH_LOG" 2>/dev/null || echo "0")
  echo "Health log:   $HEALTH_COUNT entries ($ERROR_COUNT errors)"
else
  echo "Health log:   none yet"
fi

# Gateway status
if ps aux | grep -q '[o]penclaw-gateway'; then
  GW_PID=$(ps aux | grep '[o]penclaw-gateway' | awk '{print $2}')
  echo "Gateway:      RUNNING (PID $GW_PID)"
else
  echo "Gateway:      DOWN"
fi

# Diagnostics
DIAG_FILE="$CATALYST_DATA/catalyst-diagnostics.md"
if [[ -f "$DIAG_FILE" ]]; then
  echo ""
  echo "Active diagnostics:"
  grep -E '^\- ' "$DIAG_FILE" 2>/dev/null || echo "  (none)"
fi

echo ""
