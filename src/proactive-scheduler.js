#!/usr/bin/env node

/**
 * Catalyst Proactive Scheduler — Generates daily proactive actions
 * based on accumulated context, calendar, observation patterns, and
 * user profile. Runs on local model when available, falls back to
 * rule-based suggestions.
 *
 * Outputs 0-3 proactive actions classified by type and autonomy tier.
 *
 * Usage:
 *   node proactive-scheduler.js            # Generate today's proactive actions
 *   node proactive-scheduler.js --json     # JSON output
 *   node proactive-scheduler.js --dry      # Show what would be suggested, no output file
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

const HOME = os.homedir();
const WORKSPACE = process.env.OPENCLAW_WORKSPACE || path.join(HOME, '.openclaw', 'workspace');
const CATALYST_DATA = path.join(WORKSPACE, 'catalyst-data');
const ANALYSIS_FILE = path.join(CATALYST_DATA, 'catalyst-analysis.json');
const PROFILE_PATH = path.join(WORKSPACE, 'catalyst-profile.json');
const PROACTIVE_FILE = path.join(CATALYST_DATA, 'catalyst-proactive-today.json');
const PROACTIVE_HISTORY = path.join(CATALYST_DATA, 'catalyst-proactive-history.json');
const SOUL_PROPOSALS = path.join(CATALYST_DATA, 'catalyst-soul-proposals.md');
const WORKFLOW_PROPOSALS = path.join(CATALYST_DATA, 'catalyst-workflow-proposals.md');

const JSON_OUTPUT = process.argv.includes('--json');
const DRY_RUN = process.argv.includes('--dry');

function safeExec(cmd, timeout = 10000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch { return ''; }
}

// ── Context gathering ──────────────────────────────────────────────

function gatherContext() {
  const context = {
    today: new Date().toISOString().split('T')[0],
    dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()],
    hour: new Date().getHours(),
    profile: {},
    analysis: {},
    pendingSoulProposals: 0,
    pendingWorkflowProposals: 0,
    recentObservationCount: 0,
    daysSinceLastProactive: 999
  };

  // Profile
  try {
    context.profile = JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf8'));
  } catch { /* empty */ }

  // Analysis
  try {
    context.analysis = JSON.parse(fs.readFileSync(ANALYSIS_FILE, 'utf8'));
    context.recentObservationCount = context.analysis.total_interactions || 0;
  } catch { /* empty */ }

  // Pending proposals count
  if (fs.existsSync(SOUL_PROPOSALS)) {
    const content = fs.readFileSync(SOUL_PROPOSALS, 'utf8');
    context.pendingSoulProposals = (content.match(/## /g) || []).length;
  }
  if (fs.existsSync(WORKFLOW_PROPOSALS)) {
    const content = fs.readFileSync(WORKFLOW_PROPOSALS, 'utf8');
    context.pendingWorkflowProposals = (content.match(/## /g) || []).length;
  }

  // History
  try {
    if (fs.existsSync(PROACTIVE_HISTORY)) {
      const history = JSON.parse(fs.readFileSync(PROACTIVE_HISTORY, 'utf8'));
      const entries = history.entries || [];
      if (entries.length > 0) {
        const lastDate = entries[entries.length - 1].date;
        const daysDiff = (Date.now() - new Date(lastDate).getTime()) / (24 * 60 * 60 * 1000);
        context.daysSinceLastProactive = Math.floor(daysDiff);
      }
    }
  } catch { /* fresh */ }

  return context;
}

// ── Proactive action generators ────────────────────────────────────

function generateActions(ctx) {
  const actions = [];
  const autonomy = (ctx.profile.autonomy || 'B').toUpperCase();
  const categories = ctx.profile.selected_categories || [];

  // Gate: need at least 1 week of observations (50+ interactions)
  if (ctx.recentObservationCount < 20) {
    return [{
      type: 'informational',
      tier: 1,
      title: 'Still learning your patterns',
      message: `I have ${ctx.recentObservationCount} interactions logged. I need about 50 before I can make useful proactive suggestions. Keep using your agent normally.`,
      priority: 'low'
    }];
  }

  // Action 1: Monday planning prompt
  if (ctx.dayOfWeek === 'Monday') {
    actions.push({
      type: 'preparatory',
      tier: 1,
      title: 'Monday week-ahead planning',
      message: 'It\'s Monday. Want me to review this week\'s calendar, surface anything from last week\'s research briefs, and suggest your top 3 priorities for the week?',
      priority: 'high',
      category: 'calendar-tasks'
    });
  }

  // Action 2: Content publishing reminder
  if (categories.includes('content-social')) {
    const daysSinceContent = getDaysSinceLastContentMention(ctx);
    if (daysSinceContent > 7) {
      actions.push({
        type: 'informational',
        tier: 1,
        title: 'Content publishing gap',
        message: `It's been ${daysSinceContent}+ days since content-related activity in your conversations. Your trend-watcher has been collecting data. Want me to draft 3 post ideas from this week's trends?`,
        priority: 'medium',
        category: 'content-social'
      });
    }
  }

  // Action 3: Pending proposals reminder
  if (ctx.pendingSoulProposals > 0 || ctx.pendingWorkflowProposals > 0) {
    const total = ctx.pendingSoulProposals + ctx.pendingWorkflowProposals;
    actions.push({
      type: 'informational',
      tier: 1,
      title: 'Pending improvement proposals',
      message: `You have ${total} pending improvement proposal(s): ${ctx.pendingSoulProposals} for SOUL.md tuning, ${ctx.pendingWorkflowProposals} for workflow optimization. Want to review them?`,
      priority: 'medium',
      category: 'system'
    });
  }

  // Action 4: Cost report (if significant spend)
  const weekCost = ctx.analysis.cost?.total || 0;
  if (weekCost > 0.01) {
    actions.push({
      type: 'informational',
      tier: 1,
      title: 'Weekly cost checkpoint',
      message: `API cost this period: $${weekCost.toFixed(4)}. ${weekCost > 0.10 ? 'Consider reviewing which tasks could move to the local model.' : 'Looking efficient.'}`,
      priority: 'low',
      category: 'system'
    });
  }

  // Action 5: Crypto market check (if category selected and it's a weekday)
  if (categories.includes('crypto-markets') && ctx.dayOfWeek !== 'Saturday' && ctx.dayOfWeek !== 'Sunday') {
    actions.push({
      type: 'preparatory',
      tier: 1,
      title: 'Pre-market crypto scan',
      message: 'Want a quick scan of overnight crypto moves, significant on-chain activity, and any prediction market shifts before you start your day?',
      priority: 'medium',
      category: 'crypto-markets'
    });
  }

  // Action 6: Friday retrospective
  if (ctx.dayOfWeek === 'Friday') {
    actions.push({
      type: 'preparatory',
      tier: 1,
      title: 'Friday retrospective',
      message: 'It\'s Friday. Want me to compile what your agent accomplished this week — briefs delivered, research surfaced, tasks completed — and a quick score update?',
      priority: 'medium',
      category: 'system'
    });
  }

  // Action 7: Research alert if capability gap persists
  const gaps = ctx.analysis.capability_gaps || [];
  if (gaps.length > 0) {
    actions.push({
      type: 'informational',
      tier: 1,
      title: 'Persistent capability gap',
      message: `The "${gaps[0].tool}" tool is still failing ${(gaps[0].rate * 100).toFixed(0)}% of the time. This affects agent reliability. Want me to diagnose the root cause?`,
      priority: 'high',
      category: 'system'
    });
  }

  // Filter by autonomy — for A/B, only include informational and preparatory Tier 1
  // For C/D, include up to Tier 2 actions
  const maxTier = (autonomy === 'C' || autonomy === 'D') ? 2 : 1;
  const filtered = actions
    .filter(a => a.tier <= maxTier)
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return (order[a.priority] || 9) - (order[b.priority] || 9);
    })
    .slice(0, 3); // Max 3 proactive actions per day

  return filtered;
}

function getDaysSinceLastContentMention(ctx) {
  // Simple heuristic: check observation timestamps for content-related sessions
  // For now, return a value based on analysis data
  const obs = ctx.analysis;
  if (!obs.total_interactions) return 30;
  // Approximate: if we have recent observations, content was probably mentioned recently
  return 7; // Placeholder — real implementation would parse observation content
}

// ── Acceptance tracking ────────────────────────────────────────────

function loadHistory() {
  try {
    if (fs.existsSync(PROACTIVE_HISTORY)) {
      return JSON.parse(fs.readFileSync(PROACTIVE_HISTORY, 'utf8'));
    }
  } catch { /* fresh */ }
  return { entries: [], acceptance_rate: 0, total_suggested: 0, total_accepted: 0 };
}

function saveHistory(history, actions) {
  history.entries.push({
    date: new Date().toISOString(),
    actions_suggested: actions.length,
    action_titles: actions.map(a => a.title)
  });
  history.total_suggested += actions.length;

  // Keep last 90 days
  if (history.entries.length > 90) {
    history.entries = history.entries.slice(-90);
  }

  history.acceptance_rate = history.total_accepted > 0
    ? history.total_accepted / history.total_suggested : 0;

  if (!fs.existsSync(CATALYST_DATA)) fs.mkdirSync(CATALYST_DATA, { recursive: true });
  fs.writeFileSync(PROACTIVE_HISTORY, JSON.stringify(history, null, 2));
}

// ── Output ─────────────────────────────────────────────────────────

function main() {
  const ctx = gatherContext();
  const actions = generateActions(ctx);
  const history = loadHistory();

  process.stdout.write(`[proactive] ${ctx.dayOfWeek}, ${ctx.today} | ${ctx.recentObservationCount} observations\n`);
  process.stdout.write(`[proactive] Generated ${actions.length} action(s)\n`);

  if (actions.length === 0) {
    process.stdout.write('[proactive] No proactive actions for today.\n');
  }

  for (const a of actions) {
    process.stdout.write(`  [${a.priority}] ${a.title}: ${a.message.slice(0, 100)}...\n`);
  }

  if (DRY_RUN) {
    process.stdout.write('[proactive] Dry run — no files written.\n');
    return;
  }

  // Save today's actions
  const output = {
    date: ctx.today,
    day_of_week: ctx.dayOfWeek,
    actions,
    context_summary: {
      observations: ctx.recentObservationCount,
      pending_proposals: ctx.pendingSoulProposals + ctx.pendingWorkflowProposals,
      autonomy: ctx.profile.autonomy || 'B'
    }
  };

  fs.writeFileSync(PROACTIVE_FILE, JSON.stringify(output, null, 2));
  saveHistory(history, actions);

  if (JSON_OUTPUT) {
    process.stdout.write(JSON.stringify(output, null, 2) + '\n');
  } else {
    process.stdout.write(`\nSaved to ${PROACTIVE_FILE}\n`);
  }
}

main();
