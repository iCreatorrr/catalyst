#!/usr/bin/env node

/**
 * Catalyst Workflow Composer — Detects opportunities to chain installed
 * skills and cron jobs based on observation data and cron schedules.
 *
 * Reads catalyst-analysis.json, cron job list, and installed skills.
 * Outputs proposals to catalyst-workflow-proposals.md.
 *
 * Usage:
 *   node workflow-composer.js          # Analyze and propose workflows
 *   node workflow-composer.js --json   # JSON output
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

const HOME = os.homedir();
const WORKSPACE = process.env.OPENCLAW_WORKSPACE || path.join(HOME, '.openclaw', 'workspace');
const CATALYST_DATA = path.join(WORKSPACE, 'catalyst-data');
const ANALYSIS_FILE = path.join(CATALYST_DATA, 'catalyst-analysis.json');
const PROPOSALS_FILE = path.join(CATALYST_DATA, 'catalyst-workflow-proposals.md');
const PROFILE_PATH = path.join(WORKSPACE, 'catalyst-profile.json');
const SKILLS_DIR = path.join(WORKSPACE, 'skills');

const JSON_OUTPUT = process.argv.includes('--json');

function safeExec(cmd, timeout = 10000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch { return ''; }
}

// ── Data collection ────────────────────────────────────────────────

function getInstalledSkills() {
  try {
    return fs.readdirSync(SKILLS_DIR).filter(f => {
      const stat = fs.statSync(path.join(SKILLS_DIR, f));
      return stat.isDirectory();
    });
  } catch { return []; }
}

function getCronJobs() {
  const raw = safeExec('openclaw cron list 2>/dev/null');
  if (!raw) return [];

  const jobs = [];
  for (const line of raw.split('\n')) {
    const match = line.match(/^([0-9a-f]{8}-[^ ]+)\s+(\S+.*?)\s+(cron\s+\S+|at\s+\S+)/);
    if (match) {
      jobs.push({ id: match[1], name: match[2].trim(), schedule: match[3].trim() });
    }
  }
  return jobs;
}

function getProfile() {
  try {
    return JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf8'));
  } catch { return {}; }
}

function getAnalysis() {
  try {
    return JSON.parse(fs.readFileSync(ANALYSIS_FILE, 'utf8'));
  } catch { return {}; }
}

// ── Workflow detection rules ───────────────────────────────────────

function detectWorkflows(skills, cronJobs, profile, analysis) {
  const proposals = [];

  // Rule 1: Same-time cron jobs that could be merged
  const cronByHour = new Map();
  for (const job of cronJobs) {
    const hourMatch = job.schedule.match(/cron\s+\d+\s+(\d+)/);
    if (hourMatch) {
      const hour = parseInt(hourMatch[1], 10);
      if (!cronByHour.has(hour)) cronByHour.set(hour, []);
      cronByHour.get(hour).push(job);
    }
  }

  for (const [hour, jobs] of cronByHour) {
    if (jobs.length >= 3) {
      proposals.push({
        type: 'merge-crons',
        title: `Merge ${jobs.length} cron jobs at ${hour}:00`,
        description: `You have ${jobs.length} cron jobs scheduled at ${hour}:00: ${jobs.map(j => j.name).join(', ')}. These could be merged into a single "morning operations" job that runs all tasks in sequence, reducing session overhead and producing a unified output.`,
        jobs_involved: jobs.map(j => j.name),
        estimated_benefit: 'Fewer isolated sessions, single consolidated output, lower token usage',
        implementation: `openclaw cron add --name "morning-ops-${hour}am" --cron "0 ${hour} * * *" --session isolated --announce --message "Run consolidated morning operations: ${jobs.map(j => j.name).join(', ')}. Present results in a single unified brief."`,
        priority: 'medium'
      });
    }
  }

  // Rule 2: Research → Content pipeline
  const hasResearch = skills.some(s => s.includes('research') || s.includes('news'));
  const hasContent = skills.some(s => s.includes('content') || s.includes('social'));
  const researchCategory = (profile.selected_categories || []).includes('research-intel');
  const contentCategory = (profile.selected_categories || []).includes('content-social');

  if (hasResearch && hasContent && researchCategory && contentCategory) {
    proposals.push({
      type: 'chain-research-content',
      title: 'Research → Content pipeline',
      description: 'Your research intelligence outputs could feed directly into content creation. When the daily research brief surfaces a trending topic in your industry, automatically draft a content piece about it.',
      skills_involved: skills.filter(s => s.includes('research') || s.includes('content') || s.includes('trend') || s.includes('news')),
      estimated_benefit: '2-3 hours/week saved on content ideation. Research insights become content within hours, not days.',
      implementation: `openclaw cron add --name "research-to-content" --cron "0 11 * * 1,3,5" --tz "America/New_York" --session isolated --announce --message "Review today's research brief. Pick the most shareable insight. Draft a Twitter thread and a LinkedIn post about it. Include data points and a clear takeaway. Save drafts for review."`,
      priority: 'high'
    });
  }

  // Rule 3: Crypto → Morning Brief integration
  const hasCrypto = skills.some(s => s.includes('crypto') || s.includes('portfolio'));
  const hasMorningBrief = skills.some(s => s.includes('morning') || s.includes('brief'));
  const cryptoCategory = (profile.selected_categories || []).includes('crypto-markets');
  const morningCategory = (profile.selected_categories || []).includes('morning-briefing');

  if (hasCrypto && hasMorningBrief && cryptoCategory && morningCategory) {
    proposals.push({
      type: 'chain-crypto-morning',
      title: 'Crypto overnight → Morning brief integration',
      description: 'Your crypto portfolio check runs every 4 hours and your morning brief runs at 7 AM. The morning brief could include overnight crypto performance automatically, instead of running as separate outputs.',
      skills_involved: skills.filter(s => s.includes('crypto') || s.includes('morning') || s.includes('portfolio') || s.includes('sentiment')),
      estimated_benefit: 'Single unified morning briefing instead of 2 separate messages. Crypto context informs daily priorities.',
      implementation: 'Update the morning-brief-daily cron message to include: "Include overnight crypto portfolio performance, significant price moves, and any sentiment shifts."',
      priority: 'high'
    });
  }

  // Rule 4: Email → Calendar integration
  const hasEmail = skills.some(s => s.includes('email') || s.includes('mail'));
  const hasCalendar = skills.some(s => s.includes('calendar') || s.includes('meeting'));

  if (hasEmail && hasCalendar) {
    proposals.push({
      type: 'chain-email-calendar',
      title: 'Email → Meeting prep pipeline',
      description: 'Email threads often contain context relevant to upcoming meetings. The morning email rollup could cross-reference today\'s calendar and surface relevant email threads for each meeting.',
      skills_involved: skills.filter(s => s.includes('email') || s.includes('calendar') || s.includes('meeting') || s.includes('mail')),
      estimated_benefit: 'Walk into every meeting with relevant email context. No more scrambling to find the thread.',
      implementation: 'Update the email-morning-rollup cron message to include: "Cross-reference emails with today\'s calendar. For each meeting, surface relevant email threads with participants."',
      priority: 'medium'
    });
  }

  // Rule 5: Low-engagement cron jobs — suggest timing changes
  const cronEngagement = analysis.cron_engagement?.by_job || {};
  for (const [name, data] of Object.entries(cronEngagement)) {
    if (data.runs >= 3 && data.rate < 0.1) {
      proposals.push({
        type: 'reschedule-cron',
        title: `Reschedule low-engagement: ${name}`,
        description: `The "${name}" cron job has run ${data.runs} times with ${(data.rate * 100).toFixed(0)}% engagement. Consider moving it to a time when you're more active, changing the output format, or merging it with another job.`,
        jobs_involved: [name],
        estimated_benefit: 'Higher engagement with automated outputs means the agent learns faster from feedback.',
        implementation: analysis.peak_hour
          ? `Consider rescheduling to ${analysis.peak_hour}:00 (your peak activity hour) or changing to announce delivery so it appears in your active chat.`
          : 'Review the timing and format of this cron job output.',
        priority: 'low'
      });
    }
  }

  // Rule 6: Weekend gap detection
  const hourDist = analysis.hour_distribution || [];
  const hasWeekendActivity = hourDist.length > 0; // Simplified — would need day-of-week data
  const weekdayOnlyCrons = cronJobs.filter(j => j.schedule.includes('1-5'));
  const dailyCrons = cronJobs.filter(j => j.schedule.match(/cron\s+\d+\s+\d+\s+\*\s+\*\s+\*/));

  if (dailyCrons.length > 0 && weekdayOnlyCrons.length === 0) {
    proposals.push({
      type: 'weekend-optimization',
      title: 'Add weekend-specific automation',
      description: `All your cron jobs run daily. Consider adding a weekend-specific workflow: lighter briefs on Saturday, weekly review + planning on Sunday afternoon.`,
      estimated_benefit: 'Weekend briefs can be shorter and more reflective. Sunday planning sets up the week.',
      implementation: `openclaw cron add --name "sunday-week-plan" --cron "0 16 * * 0" --tz "America/New_York" --session isolated --announce --message "Sunday planning: 1) Review this week's accomplishments 2) Preview next week's calendar 3) Identify top 3 priorities 4) Draft any outreach needed 5) Content ideas for the week."`,
      priority: 'medium'
    });
  }

  return proposals;
}

// ── Output ─────────────────────────────────────────────────────────

function writeProposals(proposals) {
  let content = `# Catalyst Workflow Proposals\n`;
  content += `_Generated: ${new Date().toISOString()}_\n`;
  content += `_Proposals: ${proposals.length}_\n\n`;

  if (proposals.length === 0) {
    content += 'No workflow improvements detected at this time.\n';
  } else {
    // Sort by priority
    const order = { high: 0, medium: 1, low: 2 };
    proposals.sort((a, b) => (order[a.priority] || 9) - (order[b.priority] || 9));

    for (const p of proposals) {
      content += `## ${p.title}\n`;
      content += `**Priority**: ${p.priority} | **Type**: ${p.type}\n\n`;
      content += `${p.description}\n\n`;
      if (p.skills_involved) {
        content += `**Skills involved**: ${p.skills_involved.join(', ')}\n\n`;
      }
      if (p.jobs_involved) {
        content += `**Jobs involved**: ${p.jobs_involved.join(', ')}\n\n`;
      }
      content += `**Expected benefit**: ${p.estimated_benefit}\n\n`;
      content += `**Implementation**:\n\`\`\`\n${p.implementation}\n\`\`\`\n\n---\n\n`;
    }
  }

  if (!fs.existsSync(CATALYST_DATA)) fs.mkdirSync(CATALYST_DATA, { recursive: true });
  fs.writeFileSync(PROPOSALS_FILE, content);
}

function main() {
  const skills = getInstalledSkills();
  const cronJobs = getCronJobs();
  const profile = getProfile();
  const analysis = getAnalysis();

  process.stdout.write(`[workflow] Skills: ${skills.length}, Cron jobs: ${cronJobs.length}, Categories: ${(profile.selected_categories || []).length}\n`);

  const proposals = detectWorkflows(skills, cronJobs, profile, analysis);

  process.stdout.write(`[workflow] Generated ${proposals.length} proposal(s)\n`);

  if (JSON_OUTPUT) {
    process.stdout.write(JSON.stringify({ proposals, generated_at: new Date().toISOString() }, null, 2) + '\n');
    return;
  }

  for (const p of proposals) {
    process.stdout.write(`  [${p.priority}] ${p.title}\n`);
  }

  writeProposals(proposals);
  process.stdout.write(`\nProposals written to ${PROPOSALS_FILE}\n`);
}

main();
