#!/usr/bin/env node

/**
 * Catalyst Diagnostic Playbook — Failure detection and auto-fix engine.
 * Each diagnostic is a pattern with detection logic, severity, and fix script.
 * Used by the cockroach for continuous monitoring and by CLI for manual checks.
 *
 * Usage:
 *   node diagnostic-playbook.js              # Run all diagnostics
 *   node diagnostic-playbook.js --fix        # Run diagnostics and auto-fix
 *   node diagnostic-playbook.js --json       # JSON output
 *   node diagnostic-playbook.js --check NAME # Run single diagnostic
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os = require('os');

const HOME = os.homedir();
const OPENCLAW_DIR = process.env.OPENCLAW_STATE_DIR || path.join(HOME, '.openclaw');
const WORKSPACE = process.env.OPENCLAW_WORKSPACE || path.join(OPENCLAW_DIR, 'workspace');
const CATALYST_DATA = path.join(WORKSPACE, 'catalyst-data');
const BACKUP_DIR = path.join(OPENCLAW_DIR, 'catalyst-backups');
const SESSIONS_DIR = path.join(OPENCLAW_DIR, 'agents', 'main', 'sessions');
const DIAG_FILE = path.join(CATALYST_DATA, 'catalyst-diagnostics.md');

const DO_FIX = process.argv.includes('--fix');
const JSON_OUTPUT = process.argv.includes('--json');
const CHECK_IDX = process.argv.indexOf('--check');
const CHECK_NAME = CHECK_IDX >= 0 ? process.argv[CHECK_IDX + 1] : null;

function safeExec(cmd, timeout = 10000) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch { return ''; }
}

// ── Diagnostic definitions ─────────────────────────────────────────

const DIAGNOSTICS = [
  {
    name: 'gateway-alive',
    description: 'OpenClaw gateway process is running',
    severity: 'critical',
    requiresApproval: false,
    detect() {
      const ps = safeExec('ps aux');
      const running = ps.includes('openclaw-gateway');
      return running ? null : { issue: 'Gateway process not found' };
    },
    fix() {
      safeExec('nohup openclaw gateway > /dev/null 2>&1 &', 15000);
      // Wait briefly and recheck
      const ps = safeExec('ps aux');
      return ps.includes('openclaw-gateway')
        ? { fixed: true, message: 'Gateway restarted successfully' }
        : { fixed: false, message: 'Gateway restart failed — manual intervention needed' };
    },
    userMessage: 'Your gateway was down. I attempted a restart.'
  },

  {
    name: 'gateway-port',
    description: 'Gateway port is not blocked by orphan process',
    severity: 'high',
    requiresApproval: false,
    detect() {
      const ps = safeExec('ps aux');
      if (ps.includes('openclaw-gateway')) return null; // gateway running is fine
      // Check if port 19000 is in use
      const lsof = safeExec('lsof -i :19000 2>/dev/null || ss -tlnp 2>/dev/null | grep 19000');
      if (lsof && !lsof.includes('openclaw')) {
        return { issue: 'Port 19000 blocked by orphan process', detail: lsof.slice(0, 200) };
      }
      return null;
    },
    fix() {
      // Kill whatever is on port 19000
      safeExec('fuser -k 19000/tcp 2>/dev/null');
      return { fixed: true, message: 'Cleared port 19000. Gateway can restart.' };
    },
    userMessage: 'Port 19000 was blocked by an orphan process. I cleared it.'
  },

  {
    name: 'soul-integrity',
    description: 'SOUL.md exists and has meaningful content',
    severity: 'high',
    requiresApproval: false,
    detect() {
      const soulPath = path.join(WORKSPACE, 'SOUL.md');
      if (!fs.existsSync(soulPath)) {
        return { issue: 'SOUL.md is missing' };
      }
      const content = fs.readFileSync(soulPath, 'utf8');
      if (content.trim().length < 50) {
        return { issue: 'SOUL.md is empty or corrupted', detail: `Only ${content.trim().length} chars` };
      }
      return null;
    },
    fix() {
      return restoreFromBackup('SOUL.md');
    },
    userMessage: 'SOUL.md was corrupted. I restored it from the last backup.'
  },

  {
    name: 'user-integrity',
    description: 'USER.md exists and has meaningful content',
    severity: 'medium',
    requiresApproval: false,
    detect() {
      const userPath = path.join(WORKSPACE, 'USER.md');
      if (!fs.existsSync(userPath)) {
        return { issue: 'USER.md is missing' };
      }
      const content = fs.readFileSync(userPath, 'utf8');
      if (content.trim().length < 30) {
        return { issue: 'USER.md is empty or corrupted' };
      }
      return null;
    },
    fix() {
      return restoreFromBackup('USER.md');
    },
    userMessage: 'USER.md was missing or corrupted. I restored it from backup.'
  },

  {
    name: 'agents-integrity',
    description: 'AGENTS.md exists',
    severity: 'medium',
    requiresApproval: false,
    detect() {
      const agentsPath = path.join(WORKSPACE, 'AGENTS.md');
      if (!fs.existsSync(agentsPath)) {
        return { issue: 'AGENTS.md is missing' };
      }
      return null;
    },
    fix() {
      return restoreFromBackup('AGENTS.md');
    },
    userMessage: 'AGENTS.md was missing. I restored it from backup.'
  },

  {
    name: 'memory-size',
    description: 'MEMORY.md is not excessively large',
    severity: 'low',
    requiresApproval: true,
    detect() {
      const memPath = path.join(WORKSPACE, 'MEMORY.md');
      if (!fs.existsSync(memPath)) return null;
      const content = fs.readFileSync(memPath, 'utf8');
      const words = content.split(/\s+/).length;
      if (words > 15000) {
        return { issue: `MEMORY.md has ${words} words — may cause context bloat`, detail: `${words} words, ${(content.length / 1024).toFixed(0)}KB` };
      }
      return null;
    },
    fix() {
      // Archive old entries — keep last 30 days, summarize the rest
      const memPath = path.join(WORKSPACE, 'MEMORY.md');
      const content = fs.readFileSync(memPath, 'utf8');
      const archivePath = path.join(WORKSPACE, 'MEMORY-archive.md');

      // Simple strategy: keep last 50% of the file, archive the rest
      const lines = content.split('\n');
      const midpoint = Math.floor(lines.length / 2);
      const archiveContent = lines.slice(0, midpoint).join('\n');
      const keepContent = `# Memory\n\n_Older entries archived to MEMORY-archive.md on ${new Date().toISOString().split('T')[0]}_\n\n` +
        lines.slice(midpoint).join('\n');

      // Append to archive
      const existingArchive = fs.existsSync(archivePath) ? fs.readFileSync(archivePath, 'utf8') : '';
      fs.writeFileSync(archivePath, existingArchive + '\n\n---\n\n' + archiveContent);
      fs.writeFileSync(memPath, keepContent);

      return { fixed: true, message: `Archived ${midpoint} lines. MEMORY.md reduced by ~50%.` };
    },
    userMessage: 'MEMORY.md was getting large. I archived older entries to MEMORY-archive.md.'
  },

  {
    name: 'session-size',
    description: 'Active sessions are not excessively large',
    severity: 'low',
    requiresApproval: true,
    detect() {
      try {
        const files = fs.readdirSync(SESSIONS_DIR)
          .filter(f => f.endsWith('.jsonl') && !f.includes('.reset.') && !f.includes('.deleted.'));

        const large = [];
        for (const f of files) {
          const stat = fs.statSync(path.join(SESSIONS_DIR, f));
          if (stat.size > 5 * 1024 * 1024) {
            large.push({ file: f, sizeMB: (stat.size / 1024 / 1024).toFixed(1) });
          }
        }

        if (large.length > 0) {
          return {
            issue: `${large.length} session(s) over 5MB`,
            detail: large.map(l => `${l.file}: ${l.sizeMB}MB`).join(', ')
          };
        }
      } catch { /* skip */ }
      return null;
    },
    fix() {
      return { fixed: false, message: 'Consider starting new sessions for large conversations. Use /reset in OpenClaw.' };
    },
    userMessage: 'Some session files are very large. Consider starting a new session.'
  },

  {
    name: 'disk-space',
    description: 'Sufficient disk space available',
    severity: 'critical',
    requiresApproval: false,
    detect() {
      const df = safeExec('df -BG /home 2>/dev/null || df -BG / 2>/dev/null');
      const lines = df.split('\n');
      if (lines.length < 2) return null;
      const parts = lines[1].split(/\s+/);
      const avail = parseInt((parts[3] || '').replace('G', ''), 10);
      if (isNaN(avail)) return null;
      if (avail < 2) {
        return { issue: `Disk space critically low: ${avail}GB available` };
      }
      if (avail < 5) {
        return { issue: `Disk space low: ${avail}GB available` };
      }
      return null;
    },
    fix() {
      // Archive old session resets
      let cleaned = 0;
      try {
        const files = fs.readdirSync(SESSIONS_DIR)
          .filter(f => f.includes('.reset.') || f.includes('.deleted.'));
        for (const f of files) {
          fs.unlinkSync(path.join(SESSIONS_DIR, f));
          cleaned++;
        }
      } catch { /* skip */ }
      return {
        fixed: cleaned > 0,
        message: cleaned > 0
          ? `Removed ${cleaned} old session files.`
          : 'Could not free space automatically. Remove unused files manually.'
      };
    },
    userMessage: 'Disk space was low. I cleaned up old session files.'
  },

  {
    name: 'api-errors',
    description: 'No recent API authentication errors',
    severity: 'high',
    requiresApproval: false,
    detect() {
      // Check recent observations for patterns suggesting auth failures
      const obsPath = path.join(CATALYST_DATA, 'catalyst-observations.log');
      if (!fs.existsSync(obsPath)) return null;

      const content = fs.readFileSync(obsPath, 'utf8');
      const lines = content.trim().split('\n').slice(-50); // Last 50 entries
      let authErrors = 0;

      for (const line of lines) {
        try {
          const obs = JSON.parse(line);
          // Check for consecutive zero-token responses (suggests auth failure)
          if (obs.tokens_output === 0 && obs.tokens_input === 0 && obs.cost === 0) {
            authErrors++;
          }
        } catch { /* skip */ }
      }

      if (authErrors > 10) {
        return { issue: `${authErrors} potential API auth failures in recent observations` };
      }
      return null;
    },
    fix() {
      return { fixed: false, message: 'Check your API key configuration. Run: openclaw config get models' };
    },
    userMessage: 'Multiple API errors detected. Your API key may need renewal.'
  },

  {
    name: 'cron-health',
    description: 'Cron jobs are executing successfully',
    severity: 'medium',
    requiresApproval: false,
    detect() {
      const cronList = safeExec('openclaw cron list 2>/dev/null');
      if (!cronList) return null;

      const failedJobs = [];
      const lines = cronList.split('\n');
      for (const line of lines) {
        if (line.includes('error') || line.includes('fail')) {
          const parts = line.split(/\s+/);
          failedJobs.push(parts[1] || 'unknown');
        }
      }

      if (failedJobs.length > 0) {
        return { issue: `${failedJobs.length} cron job(s) in error state: ${failedJobs.join(', ')}` };
      }
      return null;
    },
    fix() {
      return { fixed: false, message: 'Check cron job logs: openclaw cron runs --id <job-id>' };
    },
    userMessage: 'Some cron jobs are failing. Check the logs for details.'
  },

  {
    name: 'backup-age',
    description: 'Workspace backup is recent',
    severity: 'medium',
    requiresApproval: false,
    detect() {
      if (!fs.existsSync(BACKUP_DIR)) {
        return { issue: 'No backups found. Cockroach may not be running.' };
      }
      const dirs = fs.readdirSync(BACKUP_DIR)
        .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort();
      if (dirs.length === 0) {
        return { issue: 'No dated backups found.' };
      }
      const latest = dirs[dirs.length - 1];
      const latestDate = new Date(latest);
      const daysOld = (Date.now() - latestDate.getTime()) / (24 * 60 * 60 * 1000);
      if (daysOld > 3) {
        return { issue: `Last backup is ${Math.round(daysOld)} days old (${latest})` };
      }
      return null;
    },
    fix() {
      // Trigger a backup now
      try {
        const date = new Date().toISOString().split('T')[0];
        const backupSubdir = path.join(BACKUP_DIR, date);
        fs.mkdirSync(backupSubdir, { recursive: true });
        const files = ['SOUL.md', 'USER.md', 'AGENTS.md', 'TOOLS.md', 'MEMORY.md'];
        for (const file of files) {
          const src = path.join(WORKSPACE, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, path.join(backupSubdir, file));
          }
        }
        return { fixed: true, message: `Backup created at ${backupSubdir}` };
      } catch (e) {
        return { fixed: false, message: `Backup failed: ${e.message}` };
      }
    },
    userMessage: 'Workspace backup was overdue. I created a fresh backup.'
  }
];

// ── Backup restore helper ──────────────────────────────────────────

function restoreFromBackup(filename) {
  if (!fs.existsSync(BACKUP_DIR)) {
    return { fixed: false, message: `No backup directory found at ${BACKUP_DIR}` };
  }
  const dirs = fs.readdirSync(BACKUP_DIR)
    .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .reverse();

  for (const dir of dirs) {
    const backupFile = path.join(BACKUP_DIR, dir, filename);
    if (fs.existsSync(backupFile)) {
      const content = fs.readFileSync(backupFile, 'utf8');
      if (content.trim().length > 50) {
        fs.writeFileSync(path.join(WORKSPACE, filename), content);
        return { fixed: true, message: `Restored ${filename} from backup (${dir})` };
      }
    }
  }

  return { fixed: false, message: `No valid backup found for ${filename}` };
}

// ── Run diagnostics ────────────────────────────────────────────────

function runAll() {
  const results = [];
  const toRun = CHECK_NAME
    ? DIAGNOSTICS.filter(d => d.name === CHECK_NAME)
    : DIAGNOSTICS;

  if (CHECK_NAME && toRun.length === 0) {
    process.stderr.write(`Unknown diagnostic: ${CHECK_NAME}\n`);
    process.stderr.write(`Available: ${DIAGNOSTICS.map(d => d.name).join(', ')}\n`);
    process.exit(1);
  }

  for (const diag of toRun) {
    const result = {
      name: diag.name,
      description: diag.description,
      severity: diag.severity,
      status: 'ok',
      issue: null,
      fix_result: null
    };

    try {
      const detected = diag.detect();
      if (detected) {
        result.status = 'issue';
        result.issue = detected.issue;
        result.detail = detected.detail || null;

        if (DO_FIX && !diag.requiresApproval) {
          try {
            result.fix_result = diag.fix();
            if (result.fix_result?.fixed) {
              result.status = 'fixed';
            }
          } catch (e) {
            result.fix_result = { fixed: false, message: `Fix error: ${e.message}` };
          }
        }
      }
    } catch (e) {
      result.status = 'error';
      result.issue = `Diagnostic check failed: ${e.message}`;
    }

    results.push(result);
  }

  return results;
}

// ── Write diagnostics file ─────────────────────────────────────────

function writeDiagFile(results) {
  const issues = results.filter(r => r.status !== 'ok');

  let content = `# Catalyst Diagnostics\n`;
  content += `_Last run: ${new Date().toISOString()}_\n`;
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

  if (!fs.existsSync(CATALYST_DATA)) fs.mkdirSync(CATALYST_DATA, { recursive: true });
  fs.writeFileSync(DIAG_FILE, content);
}

// ── Output ─────────────────────────────────────────────────────────

function main() {
  const results = runAll();

  writeDiagFile(results);

  if (JSON_OUTPUT) {
    process.stdout.write(JSON.stringify({ diagnostics: results, timestamp: new Date().toISOString() }, null, 2) + '\n');
    return;
  }

  // Human-readable
  const issues = results.filter(r => r.status !== 'ok');
  const ok = results.filter(r => r.status === 'ok');

  process.stdout.write('\nCATALYST DIAGNOSTICS\n');
  process.stdout.write('====================\n\n');

  if (issues.length === 0) {
    process.stdout.write(`All ${results.length} checks passed.\n\n`);
    return;
  }

  for (const r of issues) {
    const icon = { critical: '!!!', high: '!!', medium: '!', low: '.' }[r.severity] || '?';
    const status = r.status === 'fixed' ? ' [FIXED]' : '';
    process.stdout.write(`  ${icon} ${r.name}: ${r.issue}${status}\n`);
    if (r.fix_result?.message) {
      process.stdout.write(`     -> ${r.fix_result.message}\n`);
    }
  }

  process.stdout.write(`\n  ${ok.length}/${results.length} checks passed, ${issues.length} issue(s)\n\n`);

  if (!DO_FIX && issues.some(r => r.status === 'issue')) {
    process.stdout.write('  Run with --fix to auto-fix where possible.\n\n');
  }
}

// Export for use by cockroach
module.exports = { DIAGNOSTICS, runAll };

if (require.main === module) {
  main();
}
