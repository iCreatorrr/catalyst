#!/usr/bin/env bash
#
# install-category.sh — Install skills and create cron jobs for a Catalyst category.
#
# Usage: install-category.sh <category-id> [--tz <timezone>]
#
# Categories: morning-briefing, crypto-markets, content-social, research-intel
#
# Requires: clawhub, openclaw, jq

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CATALYST_DIR="$(dirname "$SCRIPT_DIR")"
ALLOWLIST="$CATALYST_DIR/security/allowlist.json"

# --- Argument parsing ---

CATEGORY="${1:-}"
TZ="${3:-}"

if [[ -z "$CATEGORY" ]]; then
  echo "Usage: install-category.sh <category-id> [--tz <timezone>]" >&2
  echo "Categories: morning-briefing, crypto-markets, content-social, research-intel" >&2
  exit 1
fi

# Auto-detect timezone if not provided
if [[ -z "$TZ" ]]; then
  TZ="$(cat /etc/timezone 2>/dev/null || timedatectl show -p Timezone --value 2>/dev/null || echo 'UTC')"
fi

# --- Helpers ---

log()  { echo "[catalyst] $*"; }
warn() { echo "[catalyst] WARNING: $*" >&2; }
fail() { echo "[catalyst] ERROR: $*" >&2; }

install_skill() {
  local slug="$1"
  log "Installing skill: $slug"
  # First try normal install, then --force for allowlisted skills flagged by VirusTotal
  if clawhub install "$slug" 2>&1; then
    log "  OK: $slug installed"
    return 0
  elif clawhub install "$slug" --force 2>&1; then
    log "  OK: $slug installed (--force, allowlisted)"
    return 0
  else
    fail "  FAILED: $slug — clawhub install returned non-zero"
    return 1
  fi
}

create_cron() {
  local name="$1"
  local schedule="$2"
  local message="$3"
  local announce="${4:-true}"

  log "Creating cron job: $name ($schedule)"

  local args=(
    --name "$name"
    --cron "$schedule"
    --session isolated
    --message "$message"
    --tz "$TZ"
  )

  if [[ "$announce" == "true" ]]; then
    args+=(--announce)
  fi

  if openclaw cron add "${args[@]}" 2>&1; then
    log "  OK: cron job $name created"
    return 0
  else
    fail "  FAILED: cron job $name"
    return 1
  fi
}

# --- Verify allowlist exists ---

if [[ ! -f "$ALLOWLIST" ]]; then
  fail "Allowlist not found at $ALLOWLIST"
  exit 1
fi

# --- JSON query helper (uses jq if available, falls back to node) ---

json_query() {
  local file="$1"
  local expr="$2"
  if command -v jq &>/dev/null; then
    jq -r "$expr" "$file"
  else
    node -e "const d=JSON.parse(require('fs').readFileSync('$file','utf8')); const r=(function(data){return $expr})(d); if(Array.isArray(r)){console.log(JSON.stringify(r))}else{console.log(r)}" 2>/dev/null
  fi
}

# --- Extract skills for category from allowlist ---

SKILL_SLUGS_RAW=$(node -e "
  const d=JSON.parse(require('fs').readFileSync('$ALLOWLIST','utf8'));
  const cat=d.categories['$CATEGORY'];
  if(!cat||!cat.skills){process.exit(1)}
  cat.skills.forEach(s=>console.log(s.slug));
" 2>/dev/null)

if [[ -z "$SKILL_SLUGS_RAW" ]]; then
  fail "Category '$CATEGORY' not found in allowlist or has no skills."
  echo "Available categories:" >&2
  node -e "const d=JSON.parse(require('fs').readFileSync('$ALLOWLIST','utf8')); Object.keys(d.categories).filter(k=>k!=='coming-soon').forEach(k=>console.log('  '+k));" >&2
  exit 1
fi

# --- Install skills ---

INSTALLED=0
FAILED=0
SKILL_SLUGS=()

while IFS= read -r slug; do
  [[ -z "$slug" ]] && continue
  SKILL_SLUGS+=("$slug")
  if install_skill "$slug"; then
    INSTALLED=$(( INSTALLED + 1 ))
  else
    FAILED=$(( FAILED + 1 ))
  fi
done <<< "$SKILL_SLUGS_RAW"

SKILL_COUNT=${#SKILL_SLUGS[@]}

# --- Create cron jobs per category ---

CRONS_CREATED=0

case "$CATEGORY" in
  morning-briefing)
    create_cron "morning-brief-daily" "0 7 * * *" \
      "Generate morning brief: 1) Weather if location known 2) Today's calendar events 3) Top 3 priorities 4) News relevant to user industry 5) One actionable recommendation for today. Keep it concise." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))
    ;;

  crypto-markets)
    create_cron "crypto-portfolio-check" "0 */4 * * *" \
      "Check crypto portfolio across connected exchanges. Report total value, 24h change, per-asset performance. Alert via announce ONLY if portfolio moves more than 5% or a single asset moves more than 10%." \
      "false" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))

    create_cron "crypto-daily-brief" "0 8 * * *" \
      "Generate crypto market daily brief: 1) Overnight market summary 2) Portfolio performance 3) Top movers 4) Market sentiment 5) Today's watchlist. Keep it actionable." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))
    ;;

  content-social)
    create_cron "content-trend-scan" "0 9 * * *" \
      "Scan trending topics in user's niche. Identify 3 content opportunities. Check competitor content. Suggest post ideas with platform-specific angles." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))

    create_cron "content-performance-weekly" "0 10 * * 1" \
      "Analyze last week's content performance across platforms. Top performing content, engagement metrics, audience growth. Recommend 3 content themes for this week." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))
    ;;

  research-intel)
    create_cron "research-daily-brief" "0 8 * * *" \
      "Generate daily intelligence brief: 1) Overnight developments in monitored sectors 2) Competitor activity 3) Market sentiment shifts 4) Key metrics changes 5) One actionable insight." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))

    create_cron "research-weekly-report" "0 10 * * 1" \
      "Generate weekly intelligence report: 1) Week-over-week trend analysis 2) Competitor performance 3) Market share changes 4) Emerging opportunities 5) Strategic recommendations." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))
    ;;

  email-manager)
    create_cron "email-morning-rollup" "0 7 * * *" \
      "Generate daily email rollup: 1) Unread email count and top senders 2) Urgent emails requiring response 3) Summary of important threads 4) Calendar events with email context. Keep it to 2 minutes of reading." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))

    create_cron "email-afternoon-triage" "0 17 * * 1-5" \
      "End-of-day email triage: 1) Emails still needing response 2) Follow-ups for tomorrow 3) Threads to archive 4) Draft replies for routine messages. Prioritize by urgency and sender importance." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))
    ;;

  calendar-tasks)
    create_cron "calendar-daily-review" "0 8 * * *" \
      "Daily schedule review: 1) Today's calendar events with times and participants 2) Meeting prep notes for each meeting 3) Open tasks sorted by priority 4) Suggested time blocks for deep work. Flag any scheduling conflicts." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))

    create_cron "calendar-eod-planning" "0 18 * * 1-5" \
      "End-of-day planning: 1) Review completed tasks, mark done 2) Carry forward unfinished tasks 3) Preview tomorrow's calendar 4) Prep notes for tomorrow's first meeting. Add any new tasks surfaced during the day." \
      "true" && CRONS_CREATED=$(( CRONS_CREATED + 1 ))
    ;;

  *)
    warn "No cron job configuration defined for category: $CATEGORY"
    ;;
esac

# --- Summary ---

echo ""
log "=== Category: $CATEGORY ==="
log "Skills installed: $INSTALLED / $SKILL_COUNT"
if [[ $FAILED -gt 0 ]]; then
  log "Skills failed:    $FAILED"
fi
log "Cron jobs created: $CRONS_CREATED"
log "Skills: ${SKILL_SLUGS[*]}"
echo ""

# --- JSON summary to stdout for programmatic use ---

SLUGS_JSON=$(printf '%s\n' "${SKILL_SLUGS[@]}" | node -e "const lines=require('fs').readFileSync('/dev/stdin','utf8').trim().split('\n');console.log(JSON.stringify(lines))" 2>/dev/null || echo '[]')

cat <<ENDJSON
{
  "category": "$CATEGORY",
  "skills_installed": $INSTALLED,
  "skills_failed": $FAILED,
  "skills_total": $SKILL_COUNT,
  "cron_jobs_created": $CRONS_CREATED,
  "skill_slugs": $SLUGS_JSON
}
ENDJSON
