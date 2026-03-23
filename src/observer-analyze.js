#!/usr/bin/env node

/**
 * Catalyst Observer Analyzer — Pure computation metrics from observation data.
 * Zero LLM cost. Reads catalyst-observations.log and produces catalyst-analysis.json.
 *
 * Usage:
 *   node observer-analyze.js           # Full analysis
 *   node observer-analyze.js --json    # JSON only to stdout
 *   node observer-analyze.js --period 7  # Last N days only (default: 7)
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const WORKSPACE = process.env.OPENCLAW_WORKSPACE ||
  path.join(os.homedir(), '.openclaw', 'workspace');
const CATALYST_DATA = path.join(WORKSPACE, 'catalyst-data');
const OBS_LOG = path.join(CATALYST_DATA, 'catalyst-observations.log');
const ANALYSIS_OUT = path.join(CATALYST_DATA, 'catalyst-analysis.json');
const SESSIONS_DIR = path.join(os.homedir(), '.openclaw', 'agents', 'main', 'sessions');

const args = process.argv.slice(2);
const JSON_ONLY = args.includes('--json');
const PERIOD_IDX = args.indexOf('--period');
const PERIOD_DAYS = PERIOD_IDX >= 0 ? parseInt(args[PERIOD_IDX + 1], 10) || 7 : 7;

// ── Load observations ──────────────────────────────────────────────

function loadObservations() {
  if (!fs.existsSync(OBS_LOG)) return [];
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - PERIOD_DAYS);
  const cutoffStr = cutoff.toISOString();

  const lines = fs.readFileSync(OBS_LOG, 'utf8').trim().split('\n');
  const obs = [];
  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      if (entry._ts >= cutoffStr) obs.push(entry);
    } catch { /* skip malformed */ }
  }
  return obs;
}

// ── Detect cron-triggered interactions ─────────────────────────────

function detectCronSessions() {
  // Scan session files for messages with [cron: prefix in user content
  const cronRuns = [];
  const engagements = [];

  try {
    const files = fs.readdirSync(SESSIONS_DIR)
      .filter(f => f.endsWith('.jsonl') && !f.includes('.reset.') && !f.includes('.deleted.'));

    for (const file of files) {
      const filepath = path.join(SESSIONS_DIR, file);
      let content;
      try { content = fs.readFileSync(filepath, 'utf8'); } catch { continue; }

      const lines = content.trim().split('\n');
      const messages = [];
      for (const line of lines) {
        try {
          const entry = JSON.parse(line);
          if (entry.type === 'message') messages.push(entry);
        } catch { /* skip */ }
      }

      for (let i = 0; i < messages.length; i++) {
        const msg = messages[i];
        if (msg.message?.role !== 'user') continue;
        const text = extractText(msg.message.content);
        if (!text.startsWith('[cron:')) continue;

        // This is a cron-triggered message
        const cronMatch = text.match(/\[cron:([^\]]+)\]/);
        const cronName = cronMatch ? cronMatch[1].trim() : 'unknown';
        const ts = msg.timestamp;

        cronRuns.push({ cronName, timestamp: ts, session: file });

        // Check if user engaged with the output (sent a message within 2 hours in the same session)
        // For isolated sessions, any user message after the cron output counts
        for (let j = i + 1; j < messages.length; j++) {
          if (messages[j].message?.role === 'user') {
            const nextText = extractText(messages[j].message.content);
            if (!nextText.startsWith('[cron:')) {
              engagements.push({ cronName, timestamp: ts });
              break;
            }
          }
        }
      }
    }
  } catch { /* skip */ }

  return { cronRuns, engagements };
}

function extractText(content) {
  if (!content) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.filter(c => c.type === 'text').map(c => c.text || '').join(' ');
  }
  return '';
}

// ── Compute metrics ────────────────────────────────────────────────

function analyze(obs) {
  const total = obs.length;
  if (total === 0) {
    return {
      period_days: PERIOD_DAYS,
      total_interactions: 0,
      generated_at: new Date().toISOString(),
      message: 'No observations in period'
    };
  }

  // 1. Correction rate
  const corrections = obs.filter(o => o.correction_detected).length;
  const correctionRate = total > 0 ? corrections / total : 0;

  // 2. Rapid followup rate
  const rapidFollowups = obs.filter(o => o.rapid_followup).length;
  const rapidFollowupRate = total > 0 ? rapidFollowups / total : 0;

  // 3. Cron engagement
  const { cronRuns, engagements } = detectCronSessions();
  const cronEngagementRate = cronRuns.length > 0
    ? engagements.length / cronRuns.length : 0;

  // Cron engagement by job name
  const cronByName = new Map();
  for (const run of cronRuns) {
    if (!cronByName.has(run.cronName)) {
      cronByName.set(run.cronName, { runs: 0, engaged: 0 });
    }
    cronByName.get(run.cronName).runs++;
  }
  for (const eng of engagements) {
    if (cronByName.has(eng.cronName)) {
      cronByName.get(eng.cronName).engaged++;
    }
  }
  const cronEngagementByJob = {};
  for (const [name, data] of cronByName) {
    cronEngagementByJob[name] = {
      runs: data.runs,
      engaged: data.engaged,
      rate: data.runs > 0 ? data.engaged / data.runs : 0
    };
  }

  // 4. Tool success/failure rates
  const toolStats = new Map();
  for (const o of obs) {
    for (const result of (o.tool_results || [])) {
      const name = result.name || 'unknown';
      if (!toolStats.has(name)) toolStats.set(name, { calls: 0, failures: 0 });
      toolStats.get(name).calls++;
      if (!result.success) toolStats.get(name).failures++;
    }
  }
  const toolFailureRates = {};
  for (const [name, stats] of toolStats) {
    toolFailureRates[name] = {
      calls: stats.calls,
      failures: stats.failures,
      rate: stats.calls > 0 ? stats.failures / stats.calls : 0
    };
  }

  // 5. Tool usage frequency
  const toolUsage = new Map();
  for (const o of obs) {
    for (const tool of (o.tools_used || [])) {
      toolUsage.set(tool, (toolUsage.get(tool) || 0) + 1);
    }
  }
  const topTools = [...toolUsage.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([name, count]) => ({ name, count }));

  // 6. Token cost trends
  let totalCost = 0, totalInput = 0, totalOutput = 0, totalCacheRead = 0;
  for (const o of obs) {
    totalCost += o.cost || 0;
    totalInput += o.tokens_input || 0;
    totalOutput += o.tokens_output || 0;
    totalCacheRead += o.tokens_cache_read || 0;
  }

  // Cost by day
  const costByDay = new Map();
  for (const o of obs) {
    const day = (o._ts || '').split('T')[0];
    if (!day) continue;
    if (!costByDay.has(day)) costByDay.set(day, { cost: 0, interactions: 0, tokens: 0 });
    const d = costByDay.get(day);
    d.cost += o.cost || 0;
    d.interactions++;
    d.tokens += (o.tokens_input || 0) + (o.tokens_output || 0);
  }
  const dailyCosts = {};
  for (const [day, data] of [...costByDay.entries()].sort()) {
    dailyCosts[day] = {
      cost: parseFloat(data.cost.toFixed(8)),
      interactions: data.interactions,
      tokens: data.tokens
    };
  }

  // 7. Peak usage hours
  const hourCounts = new Array(24).fill(0);
  for (const o of obs) {
    const ts = o._ts || o.timestamp;
    if (ts) {
      const hour = new Date(ts).getHours();
      hourCounts[hour]++;
    }
  }
  const peakHour = hourCounts.indexOf(Math.max(...hourCounts));

  // 8. Model distribution
  const modelCounts = new Map();
  for (const o of obs) {
    const m = o.model || 'unknown';
    modelCounts.set(m, (modelCounts.get(m) || 0) + 1);
  }

  // 9. Session distribution
  const sessionCounts = new Map();
  for (const o of obs) {
    const s = o.session || 'unknown';
    sessionCounts.set(s, (sessionCounts.get(s) || 0) + 1);
  }

  // 10. Response length stats
  const responseLens = obs.map(o => o.agent_response_length).filter(l => l > 0);
  const avgResponseLen = responseLens.length > 0
    ? Math.round(responseLens.reduce((a, b) => a + b, 0) / responseLens.length) : 0;

  // 11. Capability gaps — tools that failed repeatedly
  const capabilityGaps = [];
  for (const [name, stats] of toolStats) {
    if (stats.failures >= 3 && stats.failures / stats.calls > 0.3) {
      capabilityGaps.push({
        tool: name,
        failures: stats.failures,
        total: stats.calls,
        rate: parseFloat((stats.failures / stats.calls).toFixed(2))
      });
    }
  }

  // ── Assemble analysis ──────────────────────────────────────────

  const analysis = {
    generated_at: new Date().toISOString(),
    period_days: PERIOD_DAYS,
    total_interactions: total,

    // Core outcome metrics
    correction_rate: parseFloat(correctionRate.toFixed(3)),
    corrections_detected: corrections,
    rapid_followup_rate: parseFloat(rapidFollowupRate.toFixed(3)),
    rapid_followups: rapidFollowups,

    // Cron engagement
    cron_engagement: {
      total_runs: cronRuns.length,
      total_engaged: engagements.length,
      rate: parseFloat(cronEngagementRate.toFixed(3)),
      by_job: cronEngagementByJob
    },

    // Tool performance
    top_tools: topTools,
    tool_failure_rates: toolFailureRates,
    capability_gaps: capabilityGaps,

    // Cost tracking
    cost: {
      total: parseFloat(totalCost.toFixed(8)),
      tokens_input: totalInput,
      tokens_output: totalOutput,
      tokens_cache_read: totalCacheRead,
      daily: dailyCosts
    },

    // Usage patterns
    peak_hour: peakHour,
    hour_distribution: hourCounts,
    avg_response_length: avgResponseLen,
    sessions_active: sessionCounts.size,
    models_used: Object.fromEntries(modelCounts)
  };

  return analysis;
}

// ── Compute outcome-based scorecard inputs ─────────────────────────

function computeScorecardInputs(analysis) {
  // These feed into the updated generate-scorecard.sh
  const inputs = {
    correction_rate: analysis.correction_rate,
    cron_engagement_rate: analysis.cron_engagement?.rate || 0,
    active_domains: 0, // Will be computed by scorecard from installed skills
    capability_gaps: analysis.capability_gaps?.length || 0,
    total_cost_week: analysis.cost?.total || 0
  };
  return inputs;
}

// ── Main ───────────────────────────────────────────────────────────

function main() {
  const obs = loadObservations();
  const analysis = analyze(obs);
  analysis.scorecard_inputs = computeScorecardInputs(analysis);

  // Write analysis file
  if (!fs.existsSync(CATALYST_DATA)) fs.mkdirSync(CATALYST_DATA, { recursive: true });
  fs.writeFileSync(ANALYSIS_OUT, JSON.stringify(analysis, null, 2));

  if (JSON_ONLY) {
    process.stdout.write(JSON.stringify(analysis, null, 2) + '\n');
    return;
  }

  // Human-readable summary to stdout
  const a = analysis;

  if (a.message) {
    // No data case
    process.stdout.write(`\n${a.message}\n\n`);
    return;
  }

  const ce = a.cron_engagement || {};
  const cost = a.cost || {};
  const lines = [
    '',
    'CATALYST OBSERVATION ANALYSIS',
    '=============================',
    `Period: last ${a.period_days || 7} days | Generated: ${(a.generated_at || '').split('T')[0]}`,
    `Total interactions: ${a.total_interactions || 0}`,
    '',
    '--- Outcome Metrics ---',
    `Correction rate:     ${((a.correction_rate || 0) * 100).toFixed(1)}% (${a.corrections_detected || 0} corrections)`,
    `Rapid followup rate: ${((a.rapid_followup_rate || 0) * 100).toFixed(1)}% (${a.rapid_followups || 0} rapid)`,
    `Cron engagement:     ${((ce.rate || 0) * 100).toFixed(1)}% (${ce.total_engaged || 0}/${ce.total_runs || 0} runs)`,
    '',
    '--- Cost ---',
    `Total cost:      $${(cost.total || 0).toFixed(6)}`,
    `Tokens (in/out): ${(cost.tokens_input || 0).toLocaleString()} / ${(cost.tokens_output || 0).toLocaleString()}`,
    `Cache reads:     ${(cost.tokens_cache_read || 0).toLocaleString()}`,
    '',
    '--- Top Tools ---',
    ...(a.top_tools || []).slice(0, 8).map(t => `  ${t.name}: ${t.count} calls`),
    '',
    '--- Usage Pattern ---',
    `Peak hour:            ${a.peak_hour != null ? a.peak_hour + ':00' : 'n/a'}`,
    `Avg response length:  ${a.avg_response_length || 0} chars`,
    `Active sessions:      ${a.sessions_active || 0}`,
    `Models:               ${Object.entries(a.models_used || {}).map(([k, v]) => `${k}(${v})`).join(', ') || 'n/a'}`,
  ];

  if ((a.capability_gaps || []).length > 0) {
    lines.push('', '--- Capability Gaps (high failure tools) ---');
    for (const gap of a.capability_gaps) {
      lines.push(`  ${gap.tool}: ${gap.failures}/${gap.total} failures (${(gap.rate * 100).toFixed(0)}%)`);
    }
  }

  if (ce.by_job && Object.keys(ce.by_job).length > 0) {
    lines.push('', '--- Cron Job Engagement ---');
    for (const [name, data] of Object.entries(ce.by_job)) {
      const rate = (data.rate * 100).toFixed(0);
      lines.push(`  ${name}: ${data.engaged}/${data.runs} engaged (${rate}%)`);
    }
  }

  lines.push('');
  process.stdout.write(lines.join('\n') + '\n');
}

main();
