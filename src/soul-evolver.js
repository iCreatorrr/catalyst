#!/usr/bin/env node

/**
 * Catalyst Soul Evolver — Generates SOUL.md improvement proposals
 * based on observation patterns and Layer 1 insights.
 *
 * Reads catalyst-analysis.json and catalyst-insights.json.
 * Outputs proposals to catalyst-soul-proposals.md.
 * For autonomy C/D: auto-applies non-breaking additions.
 * For autonomy A/B: writes proposals for user review.
 *
 * Usage:
 *   node soul-evolver.js              # Analyze and generate proposals
 *   node soul-evolver.js --apply      # Apply approved proposals (autonomy C/D)
 *   node soul-evolver.js --dry        # Show what would be proposed
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const HOME = os.homedir();
const WORKSPACE = process.env.OPENCLAW_WORKSPACE || path.join(HOME, '.openclaw', 'workspace');
const CATALYST_DATA = path.join(WORKSPACE, 'catalyst-data');
const ANALYSIS_FILE = path.join(CATALYST_DATA, 'catalyst-analysis.json');
const INSIGHTS_FILE = path.join(CATALYST_DATA, 'catalyst-insights.json');
const PROPOSALS_FILE = path.join(CATALYST_DATA, 'catalyst-soul-proposals.md');
const SOUL_PATH = path.join(WORKSPACE, 'SOUL.md');
const PROFILE_PATH = path.join(WORKSPACE, 'catalyst-profile.json');

const DRY_RUN = process.argv.includes('--dry');
const AUTO_APPLY = process.argv.includes('--apply');

// ── Pattern detection rules ────────────────────────────────────────

const RULES = [
  {
    id: 'conciseness',
    name: 'Response too verbose',
    detect: (analysis, insights) => {
      // If avg response length is high AND rapid followups are common
      if (analysis.avg_response_length > 400 && analysis.rapid_followup_rate > 0.15) {
        return {
          confidence: 'medium',
          evidence: `Avg response: ${analysis.avg_response_length} chars, ${(analysis.rapid_followup_rate * 100).toFixed(0)}% rapid followups`,
          instruction: 'Default to concise responses (2-3 paragraphs max). Expand only when the task explicitly requires depth or the user asks for detail.'
        };
      }
      return null;
    },
    section: 'Voice & Style'
  },
  {
    id: 'correction-rate-high',
    name: 'High correction rate',
    detect: (analysis) => {
      if (analysis.correction_rate > 0.15) {
        return {
          confidence: 'high',
          evidence: `Correction rate: ${(analysis.correction_rate * 100).toFixed(1)}% (${analysis.corrections_detected} corrections out of ${analysis.total_interactions} interactions)`,
          instruction: 'Before responding, re-read the user\'s message carefully. Confirm understanding of ambiguous requests before executing. When corrected, acknowledge immediately and adjust without repeating the error.'
        };
      }
      return null;
    },
    section: 'Operating Rules'
  },
  {
    id: 'tool-failures',
    name: 'Frequent tool failures',
    detect: (analysis) => {
      const gaps = analysis.capability_gaps || [];
      if (gaps.length > 0) {
        const toolNames = gaps.map(g => `${g.tool} (${(g.rate * 100).toFixed(0)}% failure)`).join(', ');
        return {
          confidence: 'high',
          evidence: `Tools with high failure rates: ${toolNames}`,
          instruction: `Before using these tools, verify the target exists: ${gaps.map(g => g.tool).join(', ')}. For file reads, check the path first. For exec commands, verify the binary is available.`
        };
      }
      return null;
    },
    section: 'Operating Rules'
  },
  {
    id: 'cron-engagement-low',
    name: 'Low cron job engagement',
    detect: (analysis) => {
      const cronData = analysis.cron_engagement || {};
      if (cronData.total_runs > 3 && cronData.rate < 0.2) {
        // Find which crons are least engaged
        const byJob = cronData.by_job || {};
        const worstJobs = Object.entries(byJob)
          .filter(([, d]) => d.runs >= 2 && d.rate < 0.1)
          .map(([name]) => name)
          .slice(0, 3);

        if (worstJobs.length > 0) {
          return {
            confidence: 'medium',
            evidence: `Cron engagement: ${(cronData.rate * 100).toFixed(0)}%. Low-engagement jobs: ${worstJobs.join(', ')}`,
            instruction: 'When generating automated outputs (cron briefs, reports), lead with the single most actionable item. Keep automated messages under 200 words. End with a specific question or decision point to invite engagement.'
          };
        }
      }
      return null;
    },
    section: 'Output Modes'
  },
  {
    id: 'peak-hours',
    name: 'Activity pattern detected',
    detect: (analysis) => {
      const hours = analysis.hour_distribution || [];
      if (hours.length < 24) return null;
      const total = hours.reduce((a, b) => a + b, 0);
      if (total < 20) return null;

      // Find peak and quiet hours
      const peak = hours.indexOf(Math.max(...hours));
      const quietHours = hours
        .map((count, hour) => ({ hour, count }))
        .filter(h => h.count === 0)
        .map(h => h.hour);

      if (quietHours.length > 6) {
        return {
          confidence: 'low',
          evidence: `Peak activity: ${peak}:00. Quiet hours: ${quietHours.length} hours with zero activity.`,
          instruction: `User is most active around ${peak}:00. Schedule proactive suggestions and briefs to arrive just before peak hours. Avoid notifications during quiet periods.`
        };
      }
      return null;
    },
    section: 'Improvement Focus'
  },
  {
    id: 'model-cost-optimization',
    name: 'Cost optimization opportunity',
    detect: (analysis) => {
      const cost = analysis.cost || {};
      if (cost.tokens_cache_read > 0 && cost.tokens_input > 0) {
        const cacheRatio = cost.tokens_cache_read / (cost.tokens_input + cost.tokens_cache_read);
        if (cacheRatio < 0.3 && analysis.total_interactions > 50) {
          return {
            confidence: 'low',
            evidence: `Cache hit ratio: ${(cacheRatio * 100).toFixed(0)}%. Higher caching would reduce costs.`,
            instruction: 'Structure conversations to reuse context. Reference previous results by name rather than regenerating. Use MEMORY.md to store reusable research and analysis.'
          };
        }
      }
      return null;
    },
    section: 'Operating Rules'
  }
];

// ── Layer 1 insight processing ─────────────────────────────────────

function processInsights(insights) {
  const proposals = [];
  if (!insights?.entries?.length) return proposals;

  // Look at the most recent classification
  const latest = insights.entries[insights.entries.length - 1];
  if (!latest?.insights?.length) return proposals;

  for (const insight of latest.insights) {
    if (insight.soul_instruction && insight.issue_type) {
      proposals.push({
        id: `layer1-${insight.index || 0}`,
        name: `Layer 1: ${insight.issue_type}`,
        confidence: 'medium',
        evidence: insight.what_went_wrong || 'Classified by local model',
        instruction: insight.soul_instruction,
        section: 'Operating Rules',
        source: 'layer1'
      });
    }
  }

  return proposals;
}

// ── Check what's already in SOUL.md ────────────────────────────────

function loadCurrentSoul() {
  if (!fs.existsSync(SOUL_PATH)) return '';
  return fs.readFileSync(SOUL_PATH, 'utf8');
}

function instructionAlreadyExists(soul, instruction) {
  // Fuzzy check — if >60% of the instruction's keywords are in SOUL.md
  const keywords = instruction.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 4);

  if (keywords.length === 0) return false;

  const soulLower = soul.toLowerCase();
  const matches = keywords.filter(kw => soulLower.includes(kw));
  return matches.length / keywords.length > 0.6;
}

// ── Get autonomy level ─────────────────────────────────────────────

function getAutonomyLevel() {
  try {
    if (fs.existsSync(PROFILE_PATH)) {
      const profile = JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf8'));
      return (profile.autonomy || 'B').toUpperCase();
    }
  } catch { /* default */ }
  return 'B';
}

// ── Generate proposals ─────────────────────────────────────────────

function generateProposals() {
  let analysis = {};
  let insights = {};

  if (fs.existsSync(ANALYSIS_FILE)) {
    try { analysis = JSON.parse(fs.readFileSync(ANALYSIS_FILE, 'utf8')); } catch { /* empty */ }
  }
  if (fs.existsSync(INSIGHTS_FILE)) {
    try { insights = JSON.parse(fs.readFileSync(INSIGHTS_FILE, 'utf8')); } catch { /* empty */ }
  }

  if (!analysis.total_interactions && !insights.entries?.length) {
    process.stdout.write('[soul-evolver] No analysis or insights data available yet.\n');
    return [];
  }

  const soul = loadCurrentSoul();
  const proposals = [];

  // Run rule-based detection
  for (const rule of RULES) {
    const result = rule.detect(analysis, insights);
    if (result && !instructionAlreadyExists(soul, result.instruction)) {
      proposals.push({
        id: rule.id,
        name: rule.name,
        section: rule.section,
        ...result,
        source: 'rules'
      });
    }
  }

  // Add Layer 1 insights
  const insightProposals = processInsights(insights);
  for (const p of insightProposals) {
    if (!instructionAlreadyExists(soul, p.instruction)) {
      proposals.push(p);
    }
  }

  return proposals;
}

// ── Write proposals file ───────────────────────────────────────────

function writeProposals(proposals) {
  const autonomy = getAutonomyLevel();

  let content = `# Catalyst SOUL.md Improvement Proposals\n`;
  content += `_Generated: ${new Date().toISOString()}_\n`;
  content += `_Autonomy level: ${autonomy}_\n\n`;

  if (proposals.length === 0) {
    content += 'No improvements needed at this time. Agent is performing well.\n';
    fs.writeFileSync(PROPOSALS_FILE, content);
    return;
  }

  content += `Found ${proposals.length} improvement(s):\n\n`;

  for (const p of proposals) {
    const autoApply = (autonomy === 'C' || autonomy === 'D') && p.confidence !== 'low';
    content += `## ${p.name}\n`;
    content += `- **Section**: ${p.section}\n`;
    content += `- **Confidence**: ${p.confidence}\n`;
    content += `- **Evidence**: ${p.evidence}\n`;
    content += `- **Status**: ${autoApply ? 'AUTO-APPLIED' : 'PENDING REVIEW'}\n`;
    content += `- **Source**: ${p.source}\n\n`;
    content += `**Proposed instruction:**\n`;
    content += `> ${p.instruction}\n\n`;
    content += `---\n\n`;
  }

  fs.writeFileSync(PROPOSALS_FILE, content);
}

// ── Apply proposals to SOUL.md ─────────────────────────────────────

function applyProposals(proposals) {
  const autonomy = getAutonomyLevel();
  let soul = loadCurrentSoul();
  let applied = 0;

  for (const p of proposals) {
    const canAutoApply = (autonomy === 'C' || autonomy === 'D') && p.confidence !== 'low';
    if (!canAutoApply && !AUTO_APPLY) continue;

    // Additions only — never delete existing content
    const marker = `\n\n<!-- catalyst:${p.id} -->\n`;
    if (soul.includes(`catalyst:${p.id}`)) continue; // already applied

    // Find the section or append to end
    const sectionHeader = `# ${p.section}`;
    const sectionIdx = soul.indexOf(sectionHeader);

    const addition = `${marker}### ${p.name} (Catalyst)\n${p.instruction}\n`;

    if (sectionIdx >= 0) {
      // Find end of section (next # header or end of file)
      const nextSection = soul.indexOf('\n# ', sectionIdx + 1);
      const insertAt = nextSection >= 0 ? nextSection : soul.length;
      soul = soul.slice(0, insertAt) + addition + soul.slice(insertAt);
    } else {
      soul += addition;
    }

    applied++;
  }

  if (applied > 0) {
    fs.writeFileSync(SOUL_PATH, soul);
    process.stdout.write(`[soul-evolver] Applied ${applied} changes to SOUL.md\n`);
  }

  return applied;
}

// ── Main ───────────────────────────────────────────────────────────

function main() {
  const proposals = generateProposals();

  process.stdout.write(`[soul-evolver] Generated ${proposals.length} proposal(s)\n`);

  if (proposals.length === 0) {
    process.stdout.write('[soul-evolver] No improvements needed. Agent is performing well.\n');
    writeProposals(proposals);
    return;
  }

  for (const p of proposals) {
    process.stdout.write(`  - [${p.confidence}] ${p.name}: ${p.evidence.slice(0, 100)}\n`);
  }

  if (DRY_RUN) {
    process.stdout.write('[soul-evolver] Dry run — no files written.\n');
    return;
  }

  writeProposals(proposals);
  process.stdout.write(`[soul-evolver] Proposals written to ${PROPOSALS_FILE}\n`);

  const autonomy = getAutonomyLevel();
  if (autonomy === 'C' || autonomy === 'D' || AUTO_APPLY) {
    const applied = applyProposals(proposals);
    if (applied === 0) {
      process.stdout.write('[soul-evolver] No auto-applicable proposals (autonomy level or low confidence).\n');
    }
  } else {
    process.stdout.write(`[soul-evolver] Autonomy ${autonomy}: proposals saved for review. Run with --apply to apply.\n`);
  }
}

main();
