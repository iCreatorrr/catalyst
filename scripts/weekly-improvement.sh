#!/usr/bin/env bash
#
# weekly-improvement.sh — Catalyst weekly improvement brief.
#
# Runs scorecard, checks for new relevant skills on ClawHub,
# compares installed vs recommended, and outputs an improvement brief.
#
# Usage: weekly-improvement.sh [--json]
#
# Requires: node, clawhub, openclaw

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CATALYST_DIR="$(dirname "$SCRIPT_DIR")"
ALLOWLIST="$CATALYST_DIR/security/allowlist.json"
WORKSPACE="${OPENCLAW_WORKSPACE:-$HOME}"
PROFILE="$WORKSPACE/catalyst-profile.json"
HISTORY_FILE="$WORKSPACE/catalyst-weekly-history.json"

JSON_OUTPUT=false
if [[ "${1:-}" == "--json" ]]; then
  JSON_OUTPUT=true
fi

# --- Get current scorecard ---

SCORECARD_JSON=$(bash "$SCRIPT_DIR/generate-scorecard.sh" --json 2>/dev/null || echo '{"score":0,"level":1}')
CURRENT_SCORE=$(echo "$SCORECARD_JSON" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).score||0))")
CURRENT_LEVEL=$(echo "$SCORECARD_JSON" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).level||1))")

# --- Get previous score from history ---

PREVIOUS_SCORE=0
if [[ -f "$HISTORY_FILE" ]]; then
  PREVIOUS_SCORE=$(node -e "
    const d=JSON.parse(require('fs').readFileSync('$HISTORY_FILE','utf8'));
    const entries=d.entries||[];
    if(entries.length>0) console.log(entries[entries.length-1].score||0);
    else console.log(0);
  " 2>/dev/null || echo "0")
fi

SCORE_DELTA=$(( CURRENT_SCORE - PREVIOUS_SCORE ))

# --- Get user's selected categories from profile ---

CATEGORIES=""
if [[ -f "$PROFILE" ]]; then
  CATEGORIES=$(node -e "
    const d=JSON.parse(require('fs').readFileSync('$PROFILE','utf8'));
    (d.selected_categories||[]).forEach(c=>console.log(c));
  " 2>/dev/null || echo "")
fi

# --- Get installed skill slugs ---

INSTALLED_SLUGS=$(ls "$WORKSPACE/skills/" 2>/dev/null | sort)

# --- Get allowlisted skill slugs ---

ALLOWLISTED_SLUGS=$(node -e "
  const d=JSON.parse(require('fs').readFileSync('$ALLOWLIST','utf8'));
  const cats=d.categories;
  const slugs=new Set();
  for(const[k,v] of Object.entries(cats)){
    if(k==='coming-soon') continue;
    if(v.skills) v.skills.forEach(s=>slugs.add(s.slug));
  }
  [...slugs].sort().forEach(s=>console.log(s));
" 2>/dev/null || echo "")

# --- Find not-yet-installed allowlisted skills ---

NOT_INSTALLED=()
while IFS= read -r slug; do
  [[ -z "$slug" ]] && continue
  if ! echo "$INSTALLED_SLUGS" | grep -qx "$slug"; then
    NOT_INSTALLED+=("$slug")
  fi
done <<< "$ALLOWLISTED_SLUGS"

# --- Search ClawHub for new skills in user's categories ---

NEW_DISCOVERIES=()
SEARCH_TERMS=("morning brief" "email triage" "calendar" "crypto portfolio" "content schedule" "market research" "trading signal" "task manager")

for term in "${SEARCH_TERMS[@]}"; do
  TOP_RESULT=$(clawhub search "$term" --limit 1 2>/dev/null | grep -v 'Searching' | head -1 | awk '{print $1}')
  if [[ -n "$TOP_RESULT" ]] && ! echo "$INSTALLED_SLUGS" | grep -qx "$TOP_RESULT" && ! echo "$ALLOWLISTED_SLUGS" | grep -qx "$TOP_RESULT"; then
    NEW_DISCOVERIES+=("$TOP_RESULT")
  fi
done

# Remove duplicates
if [[ ${#NEW_DISCOVERIES[@]} -gt 0 ]]; then
  NEW_DISCOVERIES=($(printf '%s\n' "${NEW_DISCOVERIES[@]}" | sort -u))
fi

# --- Read observation analysis (if available) ---

ANALYSIS_FILE="$WORKSPACE/catalyst-data/catalyst-analysis.json"
CORRECTION_RATE="n/a"
CRON_ENGAGE_RATE="n/a"
CAPABILITY_GAPS=""

if [[ -f "$ANALYSIS_FILE" ]]; then
  # Run fresh analysis first
  node "$SCRIPT_DIR/../src/observer-analyze.js" --json > /dev/null 2>&1 || true

  _AP=$(mktemp /tmp/catalyst-wa-XXXXXX.cjs)
  cat > "$_AP" << WAJS
const fs = require('fs');
const a = JSON.parse(fs.readFileSync('$ANALYSIS_FILE', 'utf8'));
console.log(a.correction_rate !== undefined ? a.correction_rate : 'n/a');
console.log(a.cron_engagement && a.cron_engagement.rate !== undefined ? a.cron_engagement.rate : 'n/a');
const gaps = (a.capability_gaps || []).map(g => g.tool).join(',');
console.log(gaps || 'none');
WAJS
  {
    read -r CORRECTION_RATE
    read -r CRON_ENGAGE_RATE
    read -r CAPABILITY_GAPS
  } < <(node "$_AP" 2>/dev/null || printf 'n/a\nn/a\nnone\n')
  rm -f "$_AP"
fi

# --- Build recommendations ---

RECOMMENDATIONS=()

# Observation-based recommendations (highest priority)
if [[ "$CORRECTION_RATE" != "n/a" ]]; then
  CR_PCT=$(node -e "console.log(Math.round($CORRECTION_RATE * 100))" 2>/dev/null || echo "0")
  if [[ "$CR_PCT" -gt 15 ]]; then
    RECOMMENDATIONS+=("Correction rate is ${CR_PCT}% -- agent is being corrected too often. Review SOUL.md instructions.")
  fi
fi

if [[ "$CRON_ENGAGE_RATE" != "n/a" ]]; then
  CE_PCT=$(node -e "console.log(Math.round($CRON_ENGAGE_RATE * 100))" 2>/dev/null || echo "0")
  if [[ "$CE_PCT" -lt 30 ]]; then
    RECOMMENDATIONS+=("Cron engagement is ${CE_PCT}% -- automated outputs may not be useful. Consider adjusting schedules or content.")
  fi
fi

if [[ "$CAPABILITY_GAPS" != "none" && -n "$CAPABILITY_GAPS" ]]; then
  RECOMMENDATIONS+=("Capability gaps detected: $CAPABILITY_GAPS -- these tools are failing frequently.")
fi

# Recommend un-installed allowlisted skills
if [[ ${#NOT_INSTALLED[@]} -gt 0 ]]; then
  for slug in "${NOT_INSTALLED[@]:0:2}"; do
    RECOMMENDATIONS+=("Install '$slug' from your curated allowlist")
  done
fi

# Recommend new discoveries (capped at 1)
if [[ ${#NEW_DISCOVERIES[@]} -gt 0 ]]; then
  RECOMMENDATIONS+=("New on ClawHub: '${NEW_DISCOVERIES[0]}' -- run 'clawhub inspect ${NEW_DISCOVERIES[0]}' to review")
fi

# Ensure at least one recommendation
if [[ ${#RECOMMENDATIONS[@]} -eq 0 ]]; then
  RECOMMENDATIONS+=("Your agent is running well. Consider adding a new category to expand capabilities.")
fi

# --- Save to history ---

TODAY=$(date -u +%Y-%m-%dT%H:%M:%SZ)

if [[ -f "$HISTORY_FILE" ]]; then
  node -e "
    const fs=require('fs');
    const d=JSON.parse(fs.readFileSync('$HISTORY_FILE','utf8'));
    d.entries.push({date:'$TODAY',score:$CURRENT_SCORE,level:$CURRENT_LEVEL});
    // Keep last 52 weeks
    if(d.entries.length>52) d.entries=d.entries.slice(-52);
    fs.writeFileSync('$HISTORY_FILE',JSON.stringify(d,null,2));
  " 2>/dev/null
else
  node -e "
    const fs=require('fs');
    const d={entries:[{date:'$TODAY',score:$CURRENT_SCORE,level:$CURRENT_LEVEL}]};
    fs.writeFileSync('$HISTORY_FILE',JSON.stringify(d,null,2));
  " 2>/dev/null
fi

# --- Output ---

REC_TEXT=""
for i in "${!RECOMMENDATIONS[@]}"; do
  REC_TEXT="${REC_TEXT}$(( i + 1 )). ${RECOMMENDATIONS[$i]}\n"
done

if [[ "$JSON_OUTPUT" == "true" ]]; then
  NOT_INST_JSON=$(printf '%s\n' "${NOT_INSTALLED[@]}" | node -e "const l=require('fs').readFileSync('/dev/stdin','utf8').trim().split('\n').filter(Boolean);console.log(JSON.stringify(l))" 2>/dev/null || echo '[]')
  DISC_JSON=$(printf '%s\n' "${NEW_DISCOVERIES[@]}" | node -e "const l=require('fs').readFileSync('/dev/stdin','utf8').trim().split('\n').filter(Boolean);console.log(JSON.stringify(l))" 2>/dev/null || echo '[]')
  REC_JSON=$(printf '%s\n' "${RECOMMENDATIONS[@]}" | node -e "const l=require('fs').readFileSync('/dev/stdin','utf8').trim().split('\n').filter(Boolean);console.log(JSON.stringify(l))" 2>/dev/null || echo '[]')

  cat <<ENDJSON
{
  "date": "$TODAY",
  "current_score": $CURRENT_SCORE,
  "previous_score": $PREVIOUS_SCORE,
  "score_delta": $SCORE_DELTA,
  "level": $CURRENT_LEVEL,
  "not_installed_from_allowlist": $NOT_INST_JSON,
  "new_discoveries": $DISC_JSON,
  "recommendations": $REC_JSON
}
ENDJSON
  exit 0
fi

# --- Human-readable output ---

DELTA_SYMBOL="="
if [[ $SCORE_DELTA -gt 0 ]]; then DELTA_SYMBOL="+${SCORE_DELTA}"; fi
if [[ $SCORE_DELTA -lt 0 ]]; then DELTA_SYMBOL="${SCORE_DELTA}"; fi

cat <<EOF

CATALYST WEEKLY IMPROVEMENT BRIEF
==================================
Date: $(date +%Y-%m-%d)

Score: $CURRENT_SCORE/100 (Level $CURRENT_LEVEL)  [$DELTA_SYMBOL since last week]

Recommendations:
$(echo -e "$REC_TEXT")
EOF

if [[ ${#NOT_INSTALLED[@]} -gt 0 ]]; then
  echo "Allowlisted skills not yet installed:"
  for slug in "${NOT_INSTALLED[@]}"; do
    echo "  - $slug"
  done
  echo ""
fi

if [[ ${#NEW_DISCOVERIES[@]} -gt 0 ]]; then
  echo "New skills discovered on ClawHub:"
  for slug in "${NEW_DISCOVERIES[@]}"; do
    echo "  - $slug (run 'clawhub inspect $slug' to review)"
  done
  echo ""
fi
