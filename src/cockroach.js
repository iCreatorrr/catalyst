#!/usr/bin/env node

/**
 * Catalyst Cockroach — Always-on monitoring and observation process.
 * Zero npm dependencies. Node.js stdlib only.
 *
 * Survives gateway crashes, API outages, and internet loss.
 * Monitors the OpenClaw gateway, parses session transcripts,
 * detects failures, and sends emergency Telegram alerts.
 *
 * Usage:
 *   node cockroach.js           # Run in foreground
 *   node cockroach.js --once    # Run one cycle and exit (for testing)
 */

const fs = require('fs');
const path = require('path');
const { execSync, exec } = require('child_process');
const os = require('os');

// ── Paths ──────────────────────────────────────────────────────────

const HOME = os.homedir();
const OPENCLAW_DIR = process.env.OPENCLAW_STATE_DIR || path.join(HOME, '.openclaw');
const WORKSPACE = process.env.OPENCLAW_WORKSPACE || path.join(OPENCLAW_DIR, 'workspace');
const SESSIONS_DIR = path.join(OPENCLAW_DIR, 'agents', 'main', 'sessions');
const CATALYST_DIR = path.join(WORKSPACE, 'catalyst-data');
const BACKUP_DIR = path.join(OPENCLAW_DIR, 'catalyst-backups');

const OBS_LOG = path.join(CATALYST_DIR, 'catalyst-observations.log');
const HEALTH_LOG = path.join(CATALYST_DIR, 'catalyst-health.log');
const DIAG_FILE = path.join(CATALYST_DIR, 'catalyst-diagnostics.md');
const STATE_FILE = path.join(CATALYST_DIR, 'cockroach-state.json');
const PROFILE_PATH = path.join(WORKSPACE, 'catalyst-profile.json');

const WORKSPACE_FILES = ['SOUL.md', 'USER.md', 'AGENTS.md', 'TOOLS.md', 'MEMORY.md'];

// ── State ──────────────────────────────────────────────────────────

let state = {
  lastSessionScan: 0,       // timestamp of last session JSONL scan
  lastHealthCheck: 0,
  lastBackup: 0,
  lastDiskCheck: 0,
  gatewayFailCount: 0,
  sessionOffsets: {},        // { filename: bytesRead }
  startedAt: Date.now()
};

const ONCE_MODE = process.argv.includes('--once');

// ── Helpers ────────────────────────────────────────────────────────

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function safeExec(cmd, timeout = 10000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch { return ''; }
}

function appendLog(file, entry) {
  const line = JSON.stringify({ ...entry, _ts: new Date().toISOString() }) + '\n';
  fs.appendFileSync(file, line);
}

function logHealth(level, event, detail) {
  appendLog(HEALTH_LOG, { level, event, detail });
  if (level === 'error') {
    process.stderr.write(`[cockroach] ERROR: ${event} — ${detail}\n`);
  }
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      state = { ...state, ...JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) };
    }
  } catch { /* fresh state */ }
}

function saveState() {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
  } catch (e) {
    process.stderr.write(`[cockroach] state save failed: ${e.message}\n`);
  }
}

// ── Telegram Alert (inline, no require of external module) ─────────

function sendAlert(text) {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(OPENCLAW_DIR, 'openclaw.json'), 'utf8'));
    const botToken = config.channels?.telegram?.botToken;
    const chatId = config.channels?.telegram?.allowFrom?.[0];
    if (!botToken || !chatId) return;

    const https = require('https');
    const payload = JSON.stringify({
      chat_id: chatId,
      text: `*Catalyst Alert*\n${text}`,
      parse_mode: 'Markdown',
      disable_web_page_preview: true
    });

    const req = https.request({
      hostname: 'api.telegram.org',
      port: 443,
      path: `/bot${botToken}/sendMessage`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
    });
    req.on('error', () => {}); // silent fail — we tried
    req.setTimeout(15000, () => req.destroy());
    req.write(payload);
    req.end();
  } catch { /* alert delivery failed, but cockroach continues */ }
}

// ── Check 1: Gateway Health (every 60s) ────────────────────────────

function checkGateway() {
  const ps = safeExec('ps aux');
  const gatewayRunning = ps.includes('openclaw-gateway') || ps.includes('openclaw gateway');

  if (gatewayRunning) {
    if (state.gatewayFailCount > 0) {
      logHealth('info', 'gateway-recovered', `Gateway back after ${state.gatewayFailCount} failed checks`);
      state.gatewayFailCount = 0;
    }
    return true;
  }

  state.gatewayFailCount++;
  logHealth('error', 'gateway-down', `Attempt ${state.gatewayFailCount}`);

  if (state.gatewayFailCount <= 3) {
    // Attempt restart
    logHealth('info', 'gateway-restart-attempt', `Attempt ${state.gatewayFailCount}`);
    exec('openclaw gateway &', { stdio: 'ignore', detached: true }).unref?.();
  }

  if (state.gatewayFailCount === 3) {
    sendAlert('Gateway is down and 3 restart attempts failed. Manual intervention needed.');
  }

  return false;
}

// ── Check 2: Session JSONL Parsing (every 5 min) ──────────────────

const CORRECTION_KEYWORDS = [
  'no,', 'no.', 'wrong', 'i meant', 'actually', 'not what i',
  'that\'s not', "that's not", 'incorrect', 'try again',
  'not quite', 'i said', 'i asked', 'misunderstood'
];

function parseNewSessions() {
  let files;
  try {
    files = fs.readdirSync(SESSIONS_DIR)
      .filter(f => f.endsWith('.jsonl') && !f.includes('.reset.') && !f.includes('.deleted.'))
      .map(f => path.join(SESSIONS_DIR, f));
  } catch { return; }

  for (const filepath of files) {
    const filename = path.basename(filepath);
    let stat;
    try { stat = fs.statSync(filepath); } catch { continue; }

    const prevOffset = state.sessionOffsets[filename] || 0;
    if (stat.size <= prevOffset) continue; // no new data

    let newData;
    try {
      const fd = fs.openSync(filepath, 'r');
      const buf = Buffer.alloc(stat.size - prevOffset);
      fs.readSync(fd, buf, 0, buf.length, prevOffset);
      fs.closeSync(fd);
      newData = buf.toString('utf8');
    } catch { continue; }

    state.sessionOffsets[filename] = stat.size;

    const lines = newData.split('\n').filter(Boolean);
    const messages = [];

    for (const line of lines) {
      try {
        const entry = JSON.parse(line);
        if (entry.type === 'message' && entry.message) {
          messages.push(entry);
        }
      } catch { /* skip malformed lines */ }
    }

    // Process message pairs (user → assistant)
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.message.role !== 'assistant') continue;

      // Find the preceding user message
      let userMsg = null;
      for (let j = i - 1; j >= 0; j--) {
        if (messages[j].message.role === 'user') { userMsg = messages[j]; break; }
      }

      // Find the next user message (for correction/followup detection)
      let nextUserMsg = null;
      for (let j = i + 1; j < messages.length; j++) {
        if (messages[j].message.role === 'user') { nextUserMsg = messages[j]; break; }
      }

      // Extract text content
      const userText = extractText(userMsg?.message?.content);
      const assistantText = extractText(msg.message.content);
      const nextUserText = extractText(nextUserMsg?.message?.content);

      // Extract tool calls
      const toolCalls = extractToolCalls(msg.message.content);
      const toolResults = [];
      // Look ahead for tool results
      for (let j = i + 1; j < messages.length; j++) {
        if (messages[j].message.role === 'toolResult') {
          toolResults.push({
            name: messages[j].message.toolName || 'unknown',
            success: !extractText(messages[j].message.content).toLowerCase().includes('error')
          });
        } else if (messages[j].message.role === 'user' || messages[j].message.role === 'assistant') {
          break;
        }
      }

      // Timing analysis
      const assistantTs = new Date(msg.timestamp).getTime();
      const nextUserTs = nextUserMsg ? new Date(nextUserMsg.timestamp).getTime() : 0;
      const timeDelta = nextUserTs > 0 ? (nextUserTs - assistantTs) / 1000 : -1;
      const rapidFollowup = timeDelta > 0 && timeDelta < 60;

      // Correction detection
      const correctionDetected = rapidFollowup && nextUserText &&
        CORRECTION_KEYWORDS.some(kw => nextUserText.toLowerCase().includes(kw));

      // Topic shift detection (simple keyword overlap)
      const topicShift = userText && nextUserText ?
        keywordOverlap(userText, nextUserText) < 0.2 : false;

      // Usage stats
      const usage = msg.message.usage || {};

      const observation = {
        session: filename,
        timestamp: msg.timestamp,
        user_message_length: userText ? userText.length : 0,
        agent_response_length: assistantText ? assistantText.length : 0,
        tools_used: toolCalls,
        tool_results: toolResults,
        tokens_input: usage.input || 0,
        tokens_output: usage.output || 0,
        tokens_cache_read: usage.cacheRead || 0,
        cost: usage.cost?.total || 0,
        model: msg.message.model || 'unknown',
        provider: msg.message.provider || 'unknown',
        correction_detected: correctionDetected,
        rapid_followup: rapidFollowup,
        topic_shift: topicShift
      };

      appendLog(OBS_LOG, observation);
    }
  }
}

function extractText(content) {
  if (!content) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .filter(c => c.type === 'text')
      .map(c => c.text || '')
      .join(' ')
      .slice(0, 500); // cap for memory
  }
  return '';
}

function extractToolCalls(content) {
  if (!Array.isArray(content)) return [];
  return content
    .filter(c => c.type === 'toolCall')
    .map(c => c.name || 'unknown');
}

function keywordOverlap(text1, text2) {
  const words = (t) => new Set(
    t.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3)
  );
  const a = words(text1);
  const b = words(text2);
  if (a.size === 0 || b.size === 0) return 0;
  let overlap = 0;
  for (const w of a) { if (b.has(w)) overlap++; }
  return overlap / Math.max(a.size, b.size);
}

// ── Check 3: Gateway Log Errors (every 5 min) ─────────────────────

function checkGatewayLogs() {
  const today = new Date().toISOString().split('T')[0];
  const logFile = `/tmp/openclaw/openclaw-${today}.log`;
  if (!fs.existsSync(logFile)) return;

  let stat;
  try { stat = fs.statSync(logFile); } catch { return; }

  const key = `log:${today}`;
  const prevOffset = state.sessionOffsets[key] || 0;
  if (stat.size <= prevOffset) return;

  let newData;
  try {
    const fd = fs.openSync(logFile, 'r');
    const buf = Buffer.alloc(Math.min(stat.size - prevOffset, 100000)); // cap at 100KB per scan
    fs.readSync(fd, buf, 0, buf.length, prevOffset);
    fs.closeSync(fd);
    newData = buf.toString('utf8');
  } catch { return; }

  state.sessionOffsets[key] = stat.size;

  const lines = newData.split('\n').filter(Boolean);
  let errorCount = 0;

  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      if (entry._meta?.logLevelName === 'ERROR') {
        errorCount++;
        const text = entry['0'] || '';
        // Only log novel errors (not repeated file-not-found)
        if (!text.includes('ENOENT') && !text.includes('tasks/todo.md')) {
          logHealth('warn', 'gateway-log-error', text.slice(0, 300));
        }
      }
    } catch { /* skip malformed */ }
  }
}

// ── Check 4: Disk and Resource Health (every hour) ─────────────────

function checkDiskHealth() {
  // Disk space
  const dfOutput = safeExec('df -BG /home 2>/dev/null || df -BG / 2>/dev/null');
  const dfLines = dfOutput.split('\n');
  if (dfLines.length > 1) {
    const parts = dfLines[1].split(/\s+/);
    const availStr = parts[3];
    if (availStr) {
      const availGB = parseInt(availStr.replace('G', ''), 10);
      if (!isNaN(availGB) && availGB < 2) {
        logHealth('error', 'disk-low', `Only ${availGB}GB available`);
        sendAlert(`Disk space critically low: ${availGB}GB remaining`);
      } else if (!isNaN(availGB) && availGB < 5) {
        logHealth('warn', 'disk-warning', `${availGB}GB available`);
      }
    }
  }

  // MEMORY.md size check
  const memoryPath = path.join(WORKSPACE, 'MEMORY.md');
  if (fs.existsSync(memoryPath)) {
    const memStat = fs.statSync(memoryPath);
    const memWords = fs.readFileSync(memoryPath, 'utf8').split(/\s+/).length;
    if (memWords > 15000) {
      logHealth('warn', 'memory-large', `MEMORY.md has ${memWords} words — consider archiving`);
    }
  }

  // Session file sizes
  try {
    const sessionFiles = fs.readdirSync(SESSIONS_DIR)
      .filter(f => f.endsWith('.jsonl') && !f.includes('.reset.') && !f.includes('.deleted.'));
    for (const f of sessionFiles) {
      const fstat = fs.statSync(path.join(SESSIONS_DIR, f));
      if (fstat.size > 5 * 1024 * 1024) { // 5MB
        logHealth('warn', 'session-large', `${f} is ${(fstat.size / 1024 / 1024).toFixed(1)}MB`);
      }
    }
  } catch { /* skip */ }

  state.lastDiskCheck = Date.now();
}

// ── Check 5: Workspace Backup (every 24h) ──────────────────────────

function backupWorkspace() {
  ensureDir(BACKUP_DIR);
  const date = new Date().toISOString().split('T')[0];
  const backupSubdir = path.join(BACKUP_DIR, date);

  // Skip if already backed up today
  if (fs.existsSync(backupSubdir)) return;

  try {
    fs.mkdirSync(backupSubdir, { recursive: true });
    for (const file of WORKSPACE_FILES) {
      const src = path.join(WORKSPACE, file);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(backupSubdir, file));
      }
    }
    // Also backup catalyst-profile.json
    if (fs.existsSync(PROFILE_PATH)) {
      fs.copyFileSync(PROFILE_PATH, path.join(backupSubdir, 'catalyst-profile.json'));
    }
    logHealth('info', 'backup-complete', `Backed up ${WORKSPACE_FILES.length} files to ${backupSubdir}`);

    // Clean old backups (keep last 14 days)
    const dirs = fs.readdirSync(BACKUP_DIR).sort();
    while (dirs.length > 14) {
      const old = dirs.shift();
      const oldPath = path.join(BACKUP_DIR, old);
      try {
        const files = fs.readdirSync(oldPath);
        for (const f of files) fs.unlinkSync(path.join(oldPath, f));
        fs.rmdirSync(oldPath);
      } catch { /* skip */ }
    }
  } catch (e) {
    logHealth('error', 'backup-failed', e.message);
  }

  state.lastBackup = Date.now();
}

// ── Diagnostic Playbook (delegates to diagnostic-playbook.js) ──────

function runDiagnostics() {
  try {
    const playbookPath = path.join(__dirname, 'diagnostic-playbook.js');
    if (!fs.existsSync(playbookPath)) {
      // Fallback: basic checks only
      return runBasicDiagnostics();
    }

    const { runAll } = require(playbookPath);
    const results = runAll();

    // Auto-fix critical issues that don't require approval
    for (const r of results) {
      if (r.status === 'issue' && (r.severity === 'critical' || r.severity === 'high')) {
        // Find the diagnostic definition and run its fix
        const { DIAGNOSTICS } = require(playbookPath);
        const diag = DIAGNOSTICS.find(d => d.name === r.name);
        if (diag && !diag.requiresApproval) {
          try {
            const fixResult = diag.fix();
            if (fixResult?.fixed) {
              r.status = 'fixed';
              r.fix_result = fixResult;
              logHealth('info', `diag-fixed-${r.name}`, fixResult.message);
              if (diag.severity === 'critical') {
                sendAlert(`Auto-fixed: ${r.name} — ${fixResult.message}`);
              }
            }
          } catch (e) {
            logHealth('error', `diag-fix-failed-${r.name}`, e.message);
          }
        }

        // Alert on unfixed critical issues
        if (r.status === 'issue' && r.severity === 'critical') {
          sendAlert(`CRITICAL: ${r.name} — ${r.issue}`);
        }
      }
    }

    // Write diagnostics file
    const issues = results.filter(r => r.status !== 'ok');
    let content = `# Catalyst Diagnostics\n_Last run: ${new Date().toISOString()}_\n`;
    content += `_Checks: ${results.length} | Issues: ${issues.length}_\n\n`;
    if (issues.length === 0) {
      content += 'All systems healthy.\n';
    } else {
      for (const r of issues) {
        const icon = r.status === 'fixed' ? 'FIXED' : r.severity.toUpperCase();
        content += `- **${icon}** [${r.name}] ${r.issue}`;
        if (r.fix_result?.message) content += ` — ${r.fix_result.message}`;
        content += '\n';
      }
    }
    fs.writeFileSync(DIAG_FILE, content);

    return issues;
  } catch (e) {
    logHealth('error', 'diagnostics-error', e.message);
    return runBasicDiagnostics();
  }
}

function runBasicDiagnostics() {
  // Minimal fallback if playbook can't load
  const issues = [];
  const soulPath = path.join(WORKSPACE, 'SOUL.md');
  if (fs.existsSync(soulPath)) {
    const content = fs.readFileSync(soulPath, 'utf8');
    if (content.trim().length < 50) {
      issues.push({ severity: 'error', issue: 'SOUL.md is empty/corrupted' });
    }
  }
  return issues;
}

// ── Main Loop ──────────────────────────────────────────────────────

function runCycle(now) {
  const elapsed = (target) => now - (state[target] || 0);

  // Every 60s: gateway health
  checkGateway();

  // Every 5 min: session parsing + log errors
  if (elapsed('lastSessionScan') > 5 * 60 * 1000) {
    parseNewSessions();
    checkGatewayLogs();
    state.lastSessionScan = now;
  }

  // Every hour: disk health + diagnostics
  if (elapsed('lastDiskCheck') > 60 * 60 * 1000) {
    checkDiskHealth();
    runDiagnostics();
    state.lastDiskCheck = now;
  }

  // Every 24h: workspace backup
  if (elapsed('lastBackup') > 24 * 60 * 60 * 1000) {
    backupWorkspace();
    state.lastBackup = now;
  }

  saveState();
}

// ── Entry Point ────────────────────────────────────────────────────

function main() {
  ensureDir(CATALYST_DIR);
  loadState();

  process.stdout.write(`[cockroach] started at ${new Date().toISOString()}\n`);
  process.stdout.write(`[cockroach] workspace: ${WORKSPACE}\n`);
  process.stdout.write(`[cockroach] sessions: ${SESSIONS_DIR}\n`);
  process.stdout.write(`[cockroach] data dir: ${CATALYST_DIR}\n`);

  if (ONCE_MODE) {
    process.stdout.write('[cockroach] running single cycle (--once mode)\n');
    // Force all checks to run
    state.lastSessionScan = 0;
    state.lastDiskCheck = 0;
    state.lastBackup = 0;
    runCycle(Date.now());
    process.stdout.write('[cockroach] cycle complete\n');
    return;
  }

  // Run initial cycle immediately
  runCycle(Date.now());

  // Main loop: check every 60 seconds
  setInterval(() => {
    try {
      runCycle(Date.now());
    } catch (e) {
      process.stderr.write(`[cockroach] cycle error: ${e.message}\n`);
      logHealth('error', 'cycle-error', e.message);
    }
  }, 60 * 1000);

  // Graceful shutdown
  process.on('SIGTERM', () => {
    process.stdout.write('[cockroach] received SIGTERM, shutting down\n');
    saveState();
    process.exit(0);
  });
  process.on('SIGINT', () => {
    process.stdout.write('[cockroach] received SIGINT, shutting down\n');
    saveState();
    process.exit(0);
  });
}

main();
